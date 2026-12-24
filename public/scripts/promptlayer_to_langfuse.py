# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Import a PromptLayer account export into Langfuse (Python 3.10+, stdlib only).

    python3 promptlayer_to_langfuse.py promptlayer-export.zip --dry-run
    python3 promptlayer_to_langfuse.py promptlayer-export.zip
    python3 promptlayer_to_langfuse.py promptlayer-export.zip --only logs --limit 10

Use a new Langfuse project per workspace. Set LANGFUSE_BASE_URL, LANGFUSE_PUBLIC_KEY
(project ID or pk-lf-...) and LANGFUSE_SECRET_KEY before importing. The dry run is
offline. Historical requests and scores are opt-in and count as new ingestion.

Keep the state file between runs. It records acknowledged writes, not data still
in flight. Check the destination before repeating an interrupted prompt/span POST.
"""

from __future__ import annotations

import argparse
import base64
import hashlib
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import zipfile
from collections import Counter, defaultdict
from collections.abc import Iterable
from contextlib import closing
from datetime import datetime, timedelta, timezone
from graphlib import CycleError, TopologicalSorter
from http.client import HTTPException
from pathlib import Path
from typing import Any

Row = dict[str, Any]
REGISTRY = "prompts/prompt_registry.json"
VERSIONS = "prompts/prompt_versions.json"
SNIPPETS = "snippets/snippets.json"
GROUPS = "datasets/dataset_groups.json"
LOGS = "request-logs/request_logs_v2.json"
SECTIONS = {"prompts": (REGISTRY, SNIPPETS), "datasets": (GROUPS,), "logs": (LOGS,)}
PAYLOAD_NAME = re.compile(r"request-logs/payloads/id\D*(\d+)\.json$")
SNIPPET_REF = re.compile(r"@@@([^@\n]+?)(?:@(version_number|label):([^@\n]+))?@@@")
OTLP_BATCH_SIZE = 50
MAX_RETRIES = 4


class Report:
    def __init__(self):
        self.counts: Counter[str] = Counter()
        self.warnings: set[str] = set()
        self.failed = False

    def warn(self, message: str):
        if message not in self.warnings:
            self.warnings.add(message)
            print(f"  warning: {message}", file=sys.stderr)

    def fail(self, kind: str, message: str):
        self.failed = True
        self.counts[f"{kind} failed"] += 1
        print(f"  error: {message}", file=sys.stderr)


def source_id(row: Row, kind: str) -> str:
    if row.get("id") in (None, ""):
        raise ValueError(f"Missing {kind} ID in export.")
    return str(row["id"])


class Export:
    """Read the JSON tables in place. Payload names can contain colons on Windows."""

    def __init__(self, path: Path):
        self.path = path
        self.archive = None
        if path.is_dir():
            names = [
                p.relative_to(path).as_posix() for p in path.rglob("*") if p.is_file()
            ]
        elif zipfile.is_zipfile(path):
            self.archive = zipfile.ZipFile(path)
            names = self.archive.namelist()
        else:
            raise ValueError(
                f"{path} is not a ZIP file or an extracted export directory."
            )

        manifests = [
            n for n in names if n == "manifest.json" or n.endswith("/manifest.json")
        ]
        if len(manifests) != 1:
            self.close()
            raise ValueError(
                "Expected one manifest.json. Select a single PromptLayer account export."
            )
        self.root = manifests[0].removesuffix("manifest.json")
        self.names = {n[len(self.root) :] for n in names if n.startswith(self.root)}
        self.workspace: str | None = None
        self.multiple = False

    def close(self):
        if self.archive:
            self.archive.close()

    def read(self, name: str) -> Any:
        path = self.root + name
        try:
            if self.archive:
                with self.archive.open(path) as handle:
                    return json.load(handle)
            with (self.path / path).open(encoding="utf-8-sig") as handle:
                return json.load(handle)
        except json.JSONDecodeError as exc:
            raise ValueError(f"Invalid JSON in {name}: {exc}") from exc

    def table(self, name: str) -> list[Row]:
        if name not in self.names:
            return []
        rows = self.read(name)
        if not isinstance(rows, list) or not all(isinstance(r, dict) for r in rows):
            raise ValueError(f"Expected a JSON array of objects in {name}.")
        return rows

    def select_workspace(self, sections: set[str], selection: str | None):
        roots = {name for section in sections for name in SECTIONS[section]}
        if not roots.intersection(self.names):
            raise ValueError(
                f"No selected data found. Expected one of: {', '.join(sorted(roots))}."
            )
        spaces = {
            source_id(w, "workspace"): str(w.get("name") or "")
            for w in self.table("identity/workspaces.json")
        }
        # Some partial exports omit the identity table.
        if not spaces:
            for name in roots:
                for row in self.table(name):
                    if row.get("workspace_id") is not None:
                        spaces.setdefault(str(row["workspace_id"]), "")
        self.multiple = len(spaces) > 1
        if selection is None and not self.multiple:
            self.workspace = next(iter(spaces), None)
            return
        if selection in spaces:
            self.workspace = selection
            return
        matches = [
            key
            for key, name in spaces.items()
            if selection and name.casefold() == selection.casefold()
        ]
        if len(matches) != 1:
            choices = ", ".join(f"{name} (id={key})" for key, name in spaces.items())
            raise ValueError(
                f"Select one workspace with --workspace ID. Choices: {choices or 'none listed'}."
            )
        self.workspace = matches[0]

    def rows(self, name: str) -> Iterable[Row]:
        """Filter parent records only; child tables are joined by their foreign keys."""
        for row in self.table(name):
            key = row.get("workspace_id")
            if key is None:
                if self.multiple:
                    raise ValueError(
                        f"Cannot determine the workspace for a row in {name}."
                    )
            elif self.workspace is not None and str(key) != self.workspace:
                continue
            yield row


class StateStore:
    """Key prompt versions by the source version row ID, never the display name."""

    def __init__(self, path: Path):
        self.path = path
        self.data = (
            json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
        )
        if not isinstance(self.data, dict) or (
            path.exists() and "prompts" not in self.data
        ):
            raise ValueError(f"{path} is not an importer state file.")
        for kind in ("prompts", "logs", "scores"):
            if not isinstance(self.data.setdefault(kind, {}), dict):
                raise TypeError(f"Invalid {kind} checkpoint in {path}.")
        self.prompts = self.data["prompts"]
        self.logs = self.data["logs"]
        self.scores = self.data["scores"]

    def check_settings(self, workspace: str | None, sections: set[str], args):
        if self.data.get("scope", {}).get("workspace", workspace) != workspace:
            raise ValueError(
                f"{self.path} belongs to a different workspace. Use a separate --state-file."
            )
        if "prompts" in sections:
            options = {
                "folders": args.preserve_folders,
                "keep_prod": args.keep_prod_label,
            }
            if self.prompts and self.data.get("prompt_options", options) != options:
                raise ValueError(
                    "Resume with the original --preserve-folders and --keep-prod-label settings."
                )
            self.data["prompt_options"] = options
        if "logs" in sections:
            if (
                self.logs
                and self.data.get("environment", args.environment) != args.environment
            ):
                raise ValueError("Resume with the original --environment setting.")
            self.data["environment"] = args.environment

    def bind(self, workspace: str | None, url: str, project_id: str):
        scope = {"workspace": workspace, "base_url": url, "project_id": project_id}
        if self.data.setdefault("scope", scope) != scope:
            raise ValueError(
                f"{self.path} belongs to a different workspace or Langfuse project. "
                "Check your credentials or choose a separate --state-file."
            )
        self.save()  # Check writability before the first remote write.

    def save(self):
        self.path.parent.mkdir(parents=True, exist_ok=True)
        tmp = self.path.with_suffix(self.path.suffix + ".tmp")
        tmp.write_text(json.dumps(self.data) + "\n", encoding="utf-8")
        os.replace(tmp, self.path)


class LangfuseHttpError(RuntimeError):
    def __init__(self, status: int, body: str):
        self.status = status
        super().__init__(f"HTTP {status}: {body[:300]}")


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        # Never forward project credentials or export data to a redirect target.
        return None


class LangfuseHttpClient:
    def __init__(self, base_url: str, secret_key: str, public_key: str):
        self.base_url = base_url.rstrip("/")
        url = urllib.parse.urlsplit(self.base_url)
        if (
            url.scheme not in ("http", "https")
            or not url.hostname
            or url.username
            or url.query
            or url.fragment
        ):
            raise ValueError(
                "Set LANGFUSE_BASE_URL to the base URL of your Langfuse instance."
            )
        self.opener = urllib.request.build_opener(NoRedirect)
        self.headers = {
            "Accept": "application/json",
            "Content-Type": "application/json",
        }
        if public_key.startswith("pk-lf-"):
            token = base64.b64encode(f"{public_key}:{secret_key}".encode()).decode()
            self.headers["Authorization"] = f"Basic {token}"
        else:
            self.headers["Authorization"] = f"Bearer {secret_key}"
            self.headers["langfuse-project-id"] = public_key

    def request(self, method: str, path: str, payload: Any = None, **headers) -> Row:
        data = (
            None if payload is None else json.dumps(payload, allow_nan=False).encode()
        )
        req = urllib.request.Request(
            self.base_url + path, data, {**self.headers, **headers}, method=method
        )
        # A dropped response does not mean a prompt or span was not written.
        retry_safe = method == "GET" or path in (
            "/api/public/dataset-items",
            "/api/public/scores",
        )
        for attempt in range(MAX_RETRIES + 1):
            delay = 2**attempt
            try:
                with self.opener.open(req, timeout=60) as resp:
                    result = json.loads(resp.read() or b"{}")
                    if not isinstance(result, dict):
                        raise TypeError(f"Unexpected response from {path}.")
                    return result
            except urllib.error.HTTPError as exc:
                limited = exc.code == 429
                if attempt == MAX_RETRIES or not (
                    limited or (retry_safe and exc.code in (500, 502, 503, 504))
                ):
                    raise LangfuseHttpError(
                        exc.code, exc.read().decode(errors="replace")
                    ) from exc
                after = exc.headers.get("Retry-After", "")
                if after.isdigit():
                    delay = int(after)
                exc.close()
            except (OSError, HTTPException) as exc:
                if not retry_safe or attempt == MAX_RETRIES:
                    raise RuntimeError(f"Network error calling {path}: {exc}") from exc
            time.sleep(min(delay, 30))
        raise RuntimeError(f"Retry limit reached for {path}.")

    def existing(self, kind: str, name: str) -> Row | None:
        path = f"/api/public/v2/{kind}/{urllib.parse.quote(name, safe='')}"
        if kind == "prompts":
            path += "?label=latest&resolve=false"
        try:
            return self.request("GET", path)
        except LangfuseHttpError as exc:
            if exc.status != 404:
                raise
            return None

    def send_spans(self, spans: list[Row]):
        scope = {"name": "promptlayer-to-langfuse"}
        resource = {"attributes": [otel_attr("service.name", scope["name"])]}
        result = self.request(
            "POST",
            "/api/public/otel/v1/traces",
            {
                "resourceSpans": [
                    {
                        "resource": resource,
                        "scopeSpans": [{"scope": scope, "spans": spans}],
                    }
                ]
            },
            **{"x-langfuse-ingestion-version": "4"},
        )
        partial = result.get("partialSuccess") or {}
        if int(partial.get("rejectedSpans", 0)) or result.get("error"):
            raise RuntimeError(f"OTLP ingestion rejected spans: {result}")

    def send_score(self, score: Row):
        # HTTP 207 returns counts and messages, not rejected IDs. A one-item
        # array gives us an unambiguous checkpoint without replaying a batch.
        result = self.request("POST", "/api/public/scores", [score])
        if result.get("rejected") or result.get("errors"):
            raise RuntimeError(f"Score rejected: {result.get('errors')}")
        if result.get("message") != "Accepted" and result.get("accepted") != 1:
            raise RuntimeError(f"Unexpected score response: {result}")


def deterministic_hex_id(namespace: str, length: int) -> str:
    value = hashlib.sha256(namespace.encode()).hexdigest()[:length]
    return value if int(value, 16) else "1" + value[1:]  # OTLP forbids all zeros.


def drop_empty(values: Row) -> Row:
    return {k: v for k, v in values.items() if v not in (None, "", [], {})}


def parse_time(value: Any) -> datetime | None:
    """PromptLayer timestamps without an offset are UTC."""
    try:
        if isinstance(value, (float, int)):
            return datetime.fromtimestamp(
                value / 1000 if value > 1e12 else value, timezone.utc
            )
        parsed = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
        return parsed if parsed.tzinfo else parsed.replace(tzinfo=timezone.utc)
    except (ValueError, OSError, OverflowError):
        return None


def to_unix_nano_str(value: datetime) -> str:
    delta = value - datetime(1970, 1, 1, tzinfo=timezone.utc)
    return str((delta // timedelta(microseconds=1)) * 1000)


# Prompt templates, versions and references


def normalize_label(label: str, keep_prod: bool) -> str:
    cleaned = re.sub(r"[^a-z0-9_.-]+", "-", label.strip().lower()).strip("-")[:36]
    return "production" if cleaned == "prod" and not keep_prod else cleaned


def convert_fstring_to_langfuse(
    text: str, declared_variables: Iterable[str] | None
) -> str:
    """Preserve JSON examples, unescape doubled braces, and convert {variables}."""
    names = None if declared_variables is None else set(declared_variables)
    escaped = 0

    def replace(match: re.Match) -> str:
        nonlocal escaped
        token = match[0]
        if token == "{{":
            escaped += 1
            return "{"
        if token == "}}" and escaped:
            escaped -= 1
            return "}"
        if match[1] is not None:
            # Some templates already double a declared variable.
            return token if names and match[1].strip() in names else token[1:-1]
        if match[2] is not None:
            name = match[2].strip()
            is_variable = name in names if names is not None else name.isidentifier()
            if is_variable:
                return "{{" + name + "}}"
        return token

    return re.sub(r"{{([^{}\n]+)}}|{{|}}|{([^{}\n]+)}", replace, text)


class Prompt:
    """A single source prompt, including the real versions assigned by Langfuse."""

    def __init__(self, row: Row, folder: str, preserve_folders: bool):
        self.id = source_id(row, "prompt")
        self.source_name = str(row.get("prompt_name") or "").strip()
        self.folder = folder
        self.path = f"{folder}/{self.source_name}" if folder else self.source_name
        self.name = self.path if preserve_folders else self.source_name
        self.tags = [str(tag) for tag in row.get("tags") or []]
        self.versions: list[Row] = []
        self.numbers: dict[int, int] = {}
        self.labels: set[str] = set()
        self.kind: str | None = None


def collect_prompts(export: Export, preserve_folders: bool, report: Report):
    folders = {
        f["id"]: "/".join(
            p.strip()
            for p in (f.get("location") or "").replace("\\", "/").split("/")
            if p.strip()
        )
        for f in export.table("prompts/folders.json")
    }
    prompts: dict[str, Prompt] = {}
    for row in export.rows(REGISTRY):
        if row.get("deleted"):
            report.counts["deleted prompts skipped"] += 1
            continue
        prompt = Prompt(row, folders.get(row.get("folder_id"), ""), preserve_folders)
        if prompt.id in prompts:
            raise ValueError(f"Duplicate prompt ID {prompt.id}.")
        prompts[prompt.id] = prompt
    if prompts and VERSIONS not in export.names:
        raise ValueError(f"Missing {VERSIONS}.")
    for version in export.table(VERSIONS):
        prompt = prompts.get(str(version["prompt_id"]))
        if not prompt:
            continue
        if version.get("archived"):
            report.counts["archived versions skipped"] += 1
        else:
            prompt.versions.append(version)

    # Snippets are normally completion prompts in the registry. Some exports
    # also include standalone snippet content without a prompt version row.
    for snippet in export.rows(SNIPPETS):
        name = snippet.get("prompt_name") or snippet.get("name")
        registered = prompts.get(str(snippet.get("prompt_id") or snippet.get("id")))
        if registered and (snippet.get("prompt_id") or registered.source_name == name):
            continue
        if not name or not isinstance(snippet.get("content"), str):
            report.warn(
                "A standalone snippet has no name or text. Check snippets/snippets.json."
            )
            continue
        key = f"snippet:{snippet.get('id') or name}"
        if key in prompts:
            raise ValueError(f"Duplicate snippet ID {key}.")
        prompt = Prompt(
            {**snippet, "prompt_name": name, "id": key},
            folders.get(snippet.get("folder_id"), ""),
            preserve_folders,
        )
        prompt.versions.append(
            {
                "id": f"snippet-v1:{snippet.get('id') or name}",
                "number": 1,
                "created_at": snippet.get("created_at"),
                "commit_message": snippet.get("commit_message"),
                "prompt_template": {
                    "type": "completion",
                    "template": snippet["content"],
                    "input_variables": snippet.get("input_variables"),
                    "template_format": snippet.get("template_format"),
                },
            }
        )
        prompts[key] = prompt

    targets: set[str] = set()
    version_ids: set[str] = set()
    candidates: dict[str, set[Prompt]] = defaultdict(set)
    for prompt in prompts.values():
        if not prompt.versions:
            report.counts["prompts without active versions skipped"] += 1
            continue
        if not prompt.source_name or len(prompt.name) > 255 or "|" in prompt.name:
            raise ValueError(
                f"Invalid Langfuse prompt name {prompt.name!r} (source ID {prompt.id})."
            )
        if prompt.name in targets:
            raise ValueError(
                f"Multiple prompts would be named {prompt.name!r}. Use --preserve-folders or rename them in a copy of the export."
            )
        targets.add(prompt.name)
        candidates[prompt.source_name].add(prompt)
        candidates[prompt.path].add(prompt)
        prompt.versions.sort(key=lambda v: int(v["number"]))
        numbers = set()
        for version in prompt.versions:
            key = source_id(version, "prompt version")
            number = int(version["number"])
            if key in version_ids or number in numbers:
                raise ValueError(
                    f"Duplicate prompt version: {prompt.name!r} v{number} (ID {key})."
                )
            version_ids.add(key)
            numbers.add(number)

    # Only resolve names with a single target. Same-named prompts in different
    # folders still have independent graph nodes and version maps.
    aliases = {
        key: next(iter(values))
        for key, values in candidates.items()
        if len(values) == 1
    }
    graph = TopologicalSorter()
    for prompt in prompts.values():
        if not prompt.versions:
            continue
        deps = {
            aliases[m[1].strip()]
            for v in prompt.versions
            for m in SNIPPET_REF.finditer(
                json.dumps(v["prompt_template"], ensure_ascii=False)
            )
            if m[1].strip() in aliases
        }
        graph.add(prompt, *deps)
    try:
        return list(graph.static_order()), aliases
    except CycleError as exc:
        chain = " -> ".join(p.name for p in exc.args[1])
        raise ValueError(f"Circular snippet references: {chain}.") from exc


def convert_template(
    template: Row,
    name: str,
    aliases: dict[str, Prompt],
    keep_prod: bool,
    report: Report,
):
    extras = []
    uses_jinja = False

    def reference(match: re.Match) -> str:
        ref = match[1].strip()
        if ref.startswith("langfusePrompt:"):
            return match[0]
        target = aliases.get(ref)
        selector = None
        if target and target.kind == "text" and target.numbers:
            if match[2] == "version_number":
                pin = match[3].strip()
                if pin.isdigit() and int(pin) in target.numbers:
                    selector = f"version={target.numbers[int(pin)]}"
            else:
                label = normalize_label(match[3] or "latest", keep_prod)
                if label == "latest" or label in target.labels:
                    selector = f"label={label}"
        if not selector:
            report.warn(
                f"Prompt {name!r}: unresolved snippet {match[0]!r}. Left as text; fix it before use."
            )
            report.counts["unresolved snippet references"] += 1
            return match[0]
        report.counts["snippet references converted"] += 1
        return f"@@@langfusePrompt:name={target.name}|{selector}@@@"

    def transform(value: str, *levels: Row) -> str:
        nonlocal uses_jinja
        fmt = "f-string"
        variables = None
        for level in (template, *levels):
            fmt = level.get("template_format") or fmt
            if isinstance(level.get("input_variables"), list):
                variables = [*(variables or []), *level["input_variables"]]
        text = SNIPPET_REF.sub(reference, value)
        if fmt == "jinja2":
            uses_jinja = True
            return text
        return convert_fstring_to_langfuse(text, variables)

    def content(row: Row, index: int | None = None) -> str:
        nested = row.get("prompt")
        if isinstance(nested, dict) and isinstance(nested.get("template"), str):
            return transform(nested["template"], row, nested)
        value = row.get("template")
        if value is None:
            value = row.get("content")
        if value is None and (row.get("tool_calls") or row.get("function_call")):
            return ""
        if isinstance(value, str):
            return transform(value, row)
        if not isinstance(value, list):
            raise TypeError(
                f"Prompt {name!r}: expected text or a list of content parts."
            )
        texts, other = [], []
        for part in value:
            if isinstance(part, dict) and isinstance(part.get("text"), str):
                texts.append(transform(part["text"], row, part))
            else:
                other.append(part)
        if other:
            extras.append({"message_index": index, "parts": other})
            report.warn(
                f"Prompt {name!r}: non-text parts saved in config.promptlayer.multimodal_messages. Restore them in your application."
            )
        return "".join(texts)

    is_chat = (
        template.get("type", template.get("_type")) == "chat" or "messages" in template
    )
    if is_chat:
        body = []
        for i, message in enumerate(template["messages"]):
            role = message["role"]
            if (
                role in ("tool", "function")
                or message.get("tool_calls")
                or message.get("function_call")
            ):
                report.warn(
                    f"Prompt {name!r}: recreate tool interactions in your application. Only message roles and text transfer."
                )
            if role == "placeholder":
                placeholder = (
                    message.get("name")
                    or message.get("variable_name")
                    or message.get("placeholder_name")
                )
                if not placeholder:
                    placeholder = content(message, i).strip("{} ")
                if not placeholder:
                    raise ValueError(
                        f"Prompt {name!r}: message {i} has no placeholder name."
                    )
                body.append({"type": "placeholder", "name": placeholder})
            else:
                body.append({"role": role, "content": content(message, i)})
        if not body:
            raise ValueError(f"Prompt {name!r} has no chat messages.")
    else:
        body = content(template)
    if uses_jinja:
        report.warn(
            f"Prompt {name!r} uses Jinja2. Render the raw prompt with Jinja2 in your application."
        )
    return (
        ("chat" if is_chat else "text"),
        body,
        ("jinja2" if uses_jinja else "f-string"),
        extras,
    )


def prompt_body(
    prompt: Prompt, version: Row, labels: list[str], raw_labels: list[str], converted
) -> Row:
    kind, body, fmt, extras = converted
    template = version["prompt_template"]
    model = (version.get("metadata") or {}).get("model") or version.get("model") or {}
    if isinstance(model, str):
        model = {"name": model}
    config = dict(model.get("parameters") or {})
    for field in ("api_key", "authorization", "headers", "extra_headers"):
        config.pop(field, None)
    config.update(
        drop_empty({"model": model.get("name"), "provider": model.get("provider")})
    )
    for field in (
        "tools",
        "functions",
        "function_call",
        "tool_choice",
        "response_format",
    ):
        if template.get(field) is not None:
            config[field] = template[field]
    config["promptlayer"] = drop_empty(
        {
            "prompt_id": prompt.id,
            "version_id": version["id"],
            "version_number": int(version["number"]),
            "created_at": version.get("created_at"),
            "template_format": fmt,
            "folder": prompt.folder,
            "original_labels": raw_labels,
            "multimodal_messages": extras,
        }
    )
    message = (
        version.get("commit_message")
        or f"Migrated from PromptLayer v{version['number']}"
    )
    if len(message) > 500:
        config["promptlayer"]["commit_message"] = message
    return {
        "name": prompt.name,
        "type": kind,
        "prompt": body,
        "config": config,
        "commitMessage": message[:500],
        "labels": labels,
        "tags": prompt.tags,
    }


def check_latest(client, prompt: Prompt, state: StateStore, key: str) -> Row | None:
    """Check the destination once per prompt, before writing the first missing version."""
    latest = client.existing("prompts", prompt.name)
    if not latest:
        if prompt.numbers:
            raise ValueError(
                f"Cannot find the checkpointed prompt {prompt.name!r} in Langfuse."
            )
        return None
    config = latest.get("config")
    origin = config.get("promptlayer", {}) if isinstance(config, dict) else {}
    latest_key = str(origin.get("version_id"))
    if latest_key == key and str(origin.get("prompt_id")) == prompt.id:
        # The previous POST succeeded but its reply or checkpoint was lost.
        return latest
    expected = {"name": prompt.name, "version": latest["version"]}
    if not prompt.numbers or state.prompts.get(latest_key) != expected:
        raise ValueError(
            f"Prompt {prompt.name!r} already exists outside this import. Use an empty project or the original state file."
        )
    return None


def import_prompts(export: Export, client, state: StateStore, report: Report, args):
    labels_by_version = defaultdict(list)
    for label in export.table("prompts/prompt_labels.json"):
        if label.get("name"):
            labels_by_version[str(label["prompt_version_id"])].append(label["name"])

    ordered, aliases = collect_prompts(export, args.preserve_folders, report)
    for prompt in ordered:
        report.counts["prompts"] += 1
        checked_target = False
        for version in prompt.versions:
            key = str(version["id"])
            number = int(version["number"])
            raw = labels_by_version[key]
            labels = set()
            for original in raw:
                label = normalize_label(original, args.keep_prod_label)
                if not label or label == "latest":
                    report.warn(
                        f"Prompt {prompt.name!r}: label {original!r} skipped. Langfuse manages 'latest' automatically."
                    )
                    continue
                if label != original and original != "prod":
                    report.warn(
                        f"Prompt {prompt.name!r}: label {original!r} becomes {label!r}."
                    )
                labels.add(label)
            conflicts = labels & prompt.labels
            if conflicts:
                raise ValueError(
                    f"Prompt {prompt.name!r}: labels {sorted(conflicts)} would point to multiple versions. Check --keep-prod-label."
                )
            converted = convert_template(
                version["prompt_template"],
                prompt.name,
                aliases,
                args.keep_prod_label,
                report,
            )
            kind = converted[0]
            if prompt.kind and prompt.kind != kind:
                report.fail(
                    "prompt versions",
                    f"{prompt.name!r} v{number} changes type from {prompt.kind} to {kind}. Use a separate prompt name.",
                )
                continue
            prompt.kind = kind
            body = prompt_body(prompt, version, sorted(labels), raw, converted)
            saved = state.prompts.get(key)
            if saved:
                if saved["name"] != prompt.name:
                    raise ValueError(
                        f"Prompt version {key} was saved as {saved['name']!r}. Check --preserve-folders and --state-file."
                    )
                lf_number = saved["version"]
                report.counts["prompt versions already imported"] += 1
            elif client is None:
                lf_number = max(prompt.numbers.values(), default=0) + 1
                report.counts["prompt versions"] += 1
            else:
                created = None
                if not checked_target:
                    created = check_latest(client, prompt, state, key)
                    checked_target = True
                if created is None:
                    try:
                        created = client.request("POST", "/api/public/v2/prompts", body)
                    except (TypeError, ValueError, RuntimeError) as exc:
                        raise RuntimeError(
                            f"Prompt {prompt.name!r} v{number}: {exc}. Check the destination before retrying."
                        ) from exc
                lf_number = created.get("version")
                if not isinstance(lf_number, int) or lf_number < 1:
                    raise ValueError(
                        f"Missing Langfuse version for {prompt.name!r}. Check the destination before retrying."
                    )
                state.prompts[key] = {"name": prompt.name, "version": lf_number}
                state.save()
                report.counts["prompt versions"] += 1
            prompt.numbers[number] = lf_number
            prompt.labels.update(labels)
            report.counts["prompt labels"] += len(labels)
        if "production" not in prompt.labels:
            report.counts["prompts without a production label"] += 1


# Datasets


def ensure_dataset(client: LangfuseHttpClient, name: str, group: Row, version: Row):
    existing = client.existing("datasets", name)
    if not existing:
        try:
            client.request(
                "POST",
                "/api/public/v2/datasets",
                {
                    "name": name,
                    "description": f"Imported from PromptLayer (version {version['version_number']})",
                    "metadata": {
                        "migrated_from": "promptlayer",
                        "promptlayer_dataset_group_id": group["id"],
                        "promptlayer_dataset_id": version["id"],
                        "promptlayer_version_number": version["version_number"],
                        "promptlayer_workspace_id": group.get("workspace_id"),
                    },
                },
            )
            return
        except LangfuseHttpError as exc:
            if exc.status != 409:
                raise
            existing = client.existing("datasets", name)
            if not existing:
                raise
    origin = (existing.get("metadata") or {}).get("promptlayer_dataset_id")
    if origin is not None and str(origin) != str(version["id"]):
        raise ValueError(f"Dataset {name!r} belongs to a different import.")


def import_datasets(export: Export, client, report: Report, all_versions: bool):
    groups = [group for group in export.rows(GROUPS) if not group.get("is_deleted")]
    if not groups:
        return
    for table in ("datasets/datasets.json", "datasets/dataset_rows.json"):
        if table not in export.names:
            raise ValueError(f"Missing {table}.")
    rows = defaultdict(list)
    for row in export.table("datasets/dataset_rows.json"):
        rows[str(row["dataset_id"])].append(row)
    versions = defaultdict(list)
    for version in export.table("datasets/datasets.json"):
        if not version.get("is_deleted"):
            versions[str(version["dataset_group_id"])].append(version)

    names = set()
    for group in groups:
        group_id = source_id(group, "dataset group")
        available = sorted(versions[group_id], key=lambda v: int(v["version_number"]))
        if not available:
            report.warn(f"Dataset group {group_id} has no active versions.")
            continue
        selected = available if all_versions else available[-1:]
        for version in selected:
            version_id = source_id(version, "dataset")
            name = group.get("name") or f"promptlayer-dataset-{group_id}"
            # Keep the latest name and item IDs stable when adding older versions later.
            if version is not available[-1]:
                name += f" (v{version['version_number']})"
            if name in names:
                raise ValueError(
                    f"Multiple datasets would be named {name!r}. Rename them in a copy of the export."
                )
            names.add(name)
            if client:
                ensure_dataset(client, name, group, version)
            report.counts["datasets"] += 1
            item_keys = set()
            for index, row in enumerate(rows[version_id]):
                variables = row.get("variables")
                item_input = (
                    dict(variables)
                    if isinstance(variables, dict)
                    else {"value": variables}
                )
                expected = row.get("expected_output")
                for field in ("expected_output", "expected", "ground_truth"):
                    if field in item_input:
                        target = item_input.pop(field)
                        if expected is None:
                            expected = target
                        elif target != expected:
                            raise ValueError(
                                f"Dataset {name!r} row {index + 1} has conflicting expected outputs."
                            )
                key = str(row["id"]) if row.get("id") is not None else str(index)
                if key in item_keys:
                    raise ValueError(f"Dataset {name!r} has duplicate row ID {key}.")
                item_keys.add(key)
                item_id = deterministic_hex_id(
                    f"promptlayer:dataset-item:{group.get('workspace_id')}:{version_id}:{key}",
                    32,
                )
                item = {
                    "datasetName": name,
                    "id": "pl-ds-" + item_id,
                    "input": item_input,
                    "metadata": {
                        "migrated_from": "promptlayer",
                        "promptlayer_dataset_id": version["id"],
                        "promptlayer_row_id": row.get("id"),
                    },
                }
                if expected is not None:
                    item["expectedOutput"] = expected
                if client:
                    try:
                        client.request("POST", "/api/public/dataset-items", item)
                    except (TypeError, ValueError, RuntimeError) as exc:
                        report.fail(
                            "dataset items", f"Dataset {name!r} row {key}: {exc}"
                        )
                        continue
                report.counts["dataset items"] += 1


# Historical requests and scores


def otel_attr(key: str, value: Any) -> Row:
    if isinstance(value, list):
        encoded = {"arrayValue": {"values": [{"stringValue": str(v)} for v in value]}}
    elif isinstance(value, int):
        encoded = {"intValue": value}
    else:
        encoded = {
            "stringValue": value
            if isinstance(value, str)
            else json.dumps(value, ensure_ascii=False)
        }
    return {"key": key, "value": encoded}


def usage_details(row: Row, response: Any) -> Row:
    raw = response.get("usage") if isinstance(response, dict) else None
    raw = raw if isinstance(raw, dict) else {}
    usage = {}
    for key, values in {
        "input": (
            row.get("input_tokens"),
            raw.get("prompt_tokens"),
            raw.get("input_tokens"),
        ),
        "output": (
            row.get("output_tokens"),
            raw.get("completion_tokens"),
            raw.get("output_tokens"),
        ),
        "total": (row.get("tokens"), raw.get("total_tokens")),
    }.items():
        for count in values:
            if isinstance(count, int):
                usage[key] = count
                break
    if "input" in usage and "output" in usage:
        usage.setdefault("total", usage["input"] + usage["output"])
    return usage


class LogIndex:
    """Join the export's side tables without resolving ambiguous prompt names."""

    def __init__(self, export: Export, state: StateStore):
        self.payloads = {
            int(match[1]): name
            for name in export.names
            if (match := PAYLOAD_NAME.fullmatch(name))
        }
        self.prompt_names = {}
        self.prompt_ids = defaultdict(set)
        for row in export.rows(REGISTRY):
            key = source_id(row, "prompt")
            self.prompt_names[key] = row["prompt_name"]
            self.prompt_ids[row["prompt_name"]].add(key)
        self.versions = {
            (str(v["prompt_id"]), str(v["number"])): state.prompts[str(v["id"])]
            for v in export.table(VERSIONS)
            if str(v["id"]) in state.prompts
        }
        self.tags = defaultdict(set)
        tag_names = {t["id"]: t["name"] for t in export.table("request-logs/tags.json")}
        for link in export.table("request-logs/requests_tags_v2.json"):
            tag = tag_names.get(link["tag_id"])
            if tag:
                self.tags[str(link["request_id"])].add(tag)
        self.metadata = defaultdict(dict)
        fields = {
            f["id"]: f["name"] for f in export.table("request-logs/metadata_field.json")
        }
        for value in export.table("request-logs/metadata_value_v2_v2.json"):
            name = fields.get(value["metadata_field_id"])
            if name:
                self.metadata[str(value["request_id"])][name] = value.get("value")
        self.scores = defaultdict(list)
        for score in export.table("request-logs/request_score_v2.json"):
            self.scores[str(score["request_id"])].append(score)


def build_span(
    row: Row,
    key: str,
    index: LogIndex,
    start: datetime,
    end: datetime,
    trace_id: str,
    span_id: str,
    environment: str,
) -> Row:
    prompt_id = str(row.get("prompt_id"))
    prompt_name = index.prompt_names.get(prompt_id) or row.get("prompt_name")
    if row.get("prompt_id") is None and len(index.prompt_ids[prompt_name]) == 1:
        prompt_id = next(iter(index.prompt_ids[prompt_name]))
    version = row.get("prompt_version_number")
    linked = index.versions.get((prompt_id, str(version)))
    name = prompt_name or row.get("function_name") or "llm-call"
    kwargs = row.get("function_kwargs")
    kwargs = kwargs if isinstance(kwargs, dict) else {}
    inputs = {
        k: kwargs[k]
        for k in (
            "messages",
            "prompt",
            "system",
            "input",
            "contents",
            "tools",
            "functions",
            "tool_choice",
            "function_call",
            "response_format",
        )
        if k in kwargs
    }
    if not inputs:
        inputs = drop_empty(
            {
                "prompt": row.get("prompt_preview"),
                "variables": row.get("prompt_input_variables")
                or row.get("prompt_input_variables_preview"),
            }
        )
    # Don't copy arbitrary connection options (e.g. auth headers) as model parameters.
    params = {
        k: kwargs[k]
        for k in (
            "temperature",
            "max_tokens",
            "max_completion_tokens",
            "top_p",
            "top_k",
            "seed",
            "stop",
            "frequency_penalty",
            "presence_penalty",
            "reasoning_effort",
        )
        if k in kwargs
    }
    output = row.get("request_response")
    if output is None:
        output = row.get("request_response_preview")
    metadata = dict(row["metadata"]) if isinstance(row.get("metadata"), dict) else {}
    metadata.update(index.metadata[key])
    group = row.get("request_group_id") or row.get("group_id")
    user = metadata.get("user_id") or metadata.get("userId")
    session = (
        metadata.get("session_id")
        or metadata.get("sessionId")
        or (f"promptlayer-group-{group}" if group else None)
    )
    price = row.get("price")
    attrs = drop_empty(
        {
            "langfuse.observation.type": "generation",
            "langfuse.trace.name": name,
            "langfuse.environment": environment,
            "langfuse.observation.input": inputs,
            "langfuse.observation.model.name": row.get("engine") or kwargs.get("model"),
            "langfuse.observation.model.parameters": params,
            "langfuse.observation.usage_details": usage_details(row, output),
            "langfuse.observation.cost_details": {"total": price}
            if isinstance(price, (float, int))
            else None,
            "langfuse.user.id": str(user) if user is not None else None,
            "langfuse.session.id": str(session) if session is not None else None,
            "langfuse.trace.tags": sorted(index.tags[key]),
        }
    )
    if output is not None:
        attrs["langfuse.observation.output"] = json.dumps(output, ensure_ascii=False)
    if linked:
        attrs["langfuse.observation.prompt.name"] = linked["name"]
        attrs["langfuse.observation.prompt.version"] = linked["version"]
    elif prompt_name:
        metadata.update(
            drop_empty(
                {
                    "promptlayer_prompt_name": prompt_name,
                    "promptlayer_prompt_version": version,
                }
            )
        )
    metadata.update({"migrated_from": "promptlayer", "promptlayer_request_id": key})
    if row.get("provider_type"):
        metadata["promptlayer_provider"] = row["provider_type"]
    for field, value in metadata.items():
        field = re.sub(r"[^A-Za-z0-9_.-]+", "_", field)
        if field and not {"__proto__", "constructor", "prototype"}.intersection(
            field.split(".")
        ):
            attrs[f"langfuse.trace.metadata.{field}"] = (
                value if isinstance(value, str) else json.dumps(value)
            )

    error = row.get("error_message") or row.get("error_type")
    if not error and row.get("status") not in (None, "SUCCESS"):
        error = row["status"]
    if error:
        attrs["langfuse.observation.level"] = "ERROR"
        attrs["langfuse.observation.status_message"] = str(error)
    return {
        "traceId": trace_id,
        "spanId": span_id,
        "name": name,
        "kind": 3,
        "startTimeUnixNano": to_unix_nano_str(start),
        "endTimeUnixNano": to_unix_nano_str(end),
        "attributes": [otel_attr(k, v) for k, v in attrs.items()],
        "status": {"code": 2, "message": str(error)} if error else {"code": 1},
    }


def request_scores(
    log: Row,
    rows: list[Row],
    trace_id: str,
    span_id: str,
    end: datetime,
    environment: str,
):
    # PromptLayer can store the same default rating on the request and in the score table.
    by_name = {}
    for row in [log, *rows]:
        value = row.get("score") if row is log else row.get("score", row.get("value"))
        if not isinstance(value, (int, float)):
            continue
        name = (
            "promptlayer_score"
            if row is log
            else (row.get("name") or row.get("score_name") or "promptlayer_score")
        )
        timestamp = (
            None
            if row is log
            else parse_time(row.get("created_at") or row.get("timestamp"))
        )
        digest = deterministic_hex_id(
            f"promptlayer:score:{log.get('workspace_id')}:{log['id']}:{name}", 32
        )
        by_name[name] = {
            "id": "pl-sc-" + digest,
            "traceId": trace_id,
            "observationId": span_id,
            "name": name,
            "value": float(value),
            "dataType": "NUMERIC",
            "timestamp": (timestamp or end)
            .astimezone(timezone.utc)
            .isoformat()
            .replace("+00:00", "Z"),
            "environment": environment,
        }
    return by_name.values()


def import_logs(export: Export, client, state: StateStore, report: Report, args):
    index = LogIndex(export, state)
    pending = []
    processed = 0
    if client:
        print(
            "Historical logs and scores count as new Langfuse ingestion.",
            file=sys.stderr,
        )

    def send_scores(scores):
        for score in scores:
            if score["id"] in state.scores:
                continue
            if client:
                try:
                    client.send_score(score)
                except (TypeError, ValueError, RuntimeError) as exc:
                    report.fail(
                        "scores",
                        f"Score {score['name']!r} on trace {score['traceId']}: {exc}",
                    )
                    continue
                state.scores[score["id"]] = True
            report.counts["scores"] += 1

    def flush():
        if not pending:
            return
        if client:
            try:
                client.send_spans([span for _, span, _ in pending])
            except (TypeError, ValueError, RuntimeError) as exc:
                ids = ", ".join(key for key, _, _ in pending)
                raise RuntimeError(
                    f"Request IDs {ids}: {exc}. Check these traces before retrying."
                ) from exc
            for key, span, _ in pending:
                state.logs[key] = {
                    "trace_id": span["traceId"],
                    "span_id": span["spanId"],
                }
            state.save()  # Never replay an accepted span just because its score failed.
        report.counts["request logs"] += len(pending)
        for _, _, scores in pending:
            send_scores(scores)
        if client:
            state.save()
            print(
                f"  {report.counts['request logs']} request logs sent", file=sys.stderr
            )
        pending.clear()

    seen = set()
    for log in export.rows(LOGS):
        key = source_id(log, "request")
        if key in seen:
            raise ValueError(f"Duplicate request ID {key}.")
        seen.add(key)
        start = parse_time(log.get("request_start_time")) or parse_time(
            log.get("created_at")
        )
        if start is None:
            report.fail("request logs", f"Request {key} has no valid timestamp.")
            continue
        if (args.since and start < args.since) or (args.until and start >= args.until):
            report.counts["request logs outside date range"] += 1
            continue
        end = max(start, parse_time(log.get("request_end_time")) or start)
        suffix = f"{log.get('workspace_id')}:{key}"
        saved = state.logs.get(key)
        if isinstance(saved, str):  # Original checkpoints stored only the trace ID.
            saved = {"trace_id": saved}
        trace_id = (saved or {}).get("trace_id") or deterministic_hex_id(
            "promptlayer:trace:" + suffix, 32
        )
        span_id = (saved or {}).get("span_id") or deterministic_hex_id(
            "promptlayer:span:" + suffix, 16
        )
        scores = request_scores(
            log, index.scores[key], trace_id, span_id, end, args.environment
        )
        if saved:
            report.counts["request logs already imported"] += 1
            send_scores(scores)
            continue
        if args.limit is not None and processed >= args.limit:
            report.counts["request logs past --limit"] += 1
            continue
        processed += 1
        payload = index.payloads.get(int(key)) if key.isdigit() else None
        if payload:
            log = {**log, **export.read(payload)}
        else:
            report.counts["request logs without payload (previews used)"] += 1
        span = build_span(
            log, key, index, start, end, trace_id, span_id, args.environment
        )
        if processed <= 10:
            target = trace_id
            if client:
                project = state.data["scope"]["project_id"]
                target = f"{client.base_url}/project/{project}/traces/{trace_id}"
            print(f"  request {key} -> {target}")
        pending.append((key, span, scores))
        if len(pending) >= OTLP_BATCH_SIZE:
            flush()
    flush()
    if client:
        state.save()  # Includes score-only retries when no new spans were uploaded.
    if export.table("request-logs/media_refs.json"):
        report.warn("Media URLs are references only. No media files were uploaded.")


def date_arg(value: str) -> datetime:
    parsed = parse_time(value)
    if not parsed:
        raise argparse.ArgumentTypeError(f"{value!r} is not an ISO date or timestamp.")
    return parsed


def connect(args, export: Export, state: StateStore) -> LangfuseHttpClient:
    public = (
        os.getenv("LANGFUSE_PUBLIC_KEY") or os.getenv("LANGFUSE_PROJECT_ID") or ""
    ).strip()
    secret = os.getenv("LANGFUSE_SECRET_KEY", "").strip()
    url = (
        args.base_url
        or os.getenv("LANGFUSE_BASE_URL")
        or os.getenv("LANGFUSE_HOST")
        or "https://cloud.langfuse.com"
    )
    if not public or not secret:
        raise ValueError(
            "Set LANGFUSE_SECRET_KEY and LANGFUSE_PUBLIC_KEY (project ID or pk-lf-...) or use --dry-run."
        )
    client = LangfuseHttpClient(url.strip(), secret, public)
    projects = client.request("GET", "/api/public/projects").get("data")
    if not projects or len(projects) != 1 or not projects[0].get("id"):
        raise ValueError("Expected one Langfuse project. Use a project-scoped API key.")
    project_id = projects[0]["id"]
    if not public.startswith("pk-lf-") and project_id != public:
        raise ValueError(
            "The authenticated project does not match LANGFUSE_PUBLIC_KEY."
        )
    state.bind(export.workspace, client.base_url, project_id)
    print(f"Destination: {client.base_url}, project {project_id}")
    return client


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Import a PromptLayer account export into Langfuse Cloud or self-hosted Langfuse v4.59.0+.",
        epilog="Set LANGFUSE_SECRET_KEY, LANGFUSE_PUBLIC_KEY (project ID or pk-lf-...) and LANGFUSE_BASE_URL. Historical logs and scores count as new ingestion.",
    )
    parser.add_argument(
        "export",
        type=Path,
        help="PromptLayer account export ZIP or extracted directory",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Preview locally without network calls or writes",
    )
    parser.add_argument(
        "--only",
        default="prompts,datasets",
        help="Comma-separated sections: prompts,datasets,logs (default: prompts,datasets)",
    )
    parser.add_argument(
        "--workspace",
        help="PromptLayer workspace ID or name (required for multiple workspaces)",
    )
    parser.add_argument(
        "--preserve-folders",
        action="store_true",
        help="Prefix prompt names with folder paths",
    )
    parser.add_argument(
        "--keep-prod-label",
        action="store_true",
        help="Keep prod instead of renaming it to production",
    )
    parser.add_argument(
        "--all-dataset-versions",
        action="store_true",
        help="Create separate datasets for older versions too",
    )
    parser.add_argument(
        "--since",
        type=date_arg,
        help="Include logs starting at this ISO date/time (UTC by default)",
    )
    parser.add_argument(
        "--until", type=date_arg, help="Only include logs before this ISO date/time"
    )
    parser.add_argument(
        "--limit",
        type=int,
        help="Maximum number of new logs to send, e.g. 10 for a sample",
    )
    parser.add_argument(
        "--environment",
        help="Langfuse environment for historical logs and scores (default: default)",
    )
    parser.add_argument(
        "--base-url",
        help="Override LANGFUSE_BASE_URL (default: https://cloud.langfuse.com)",
    )
    parser.add_argument(
        "--state-file",
        type=Path,
        default=Path(".promptlayer-to-langfuse-state.json"),
        help="Resume checkpoint (default: %(default)s)",
    )
    args = parser.parse_args(argv)
    sections = {s.strip() for s in args.only.split(",")}
    if sections - SECTIONS.keys():
        parser.error("--only accepts prompts, datasets and logs, separated by commas.")
    if "logs" not in sections and any(
        v is not None for v in (args.since, args.until, args.limit, args.environment)
    ):
        parser.error(
            "Log options require an explicit --only logs (or --only prompts,datasets,logs)."
        )
    if args.since and args.until and args.since >= args.until:
        parser.error("--since must be earlier than --until.")
    if args.limit is not None and args.limit < 0:
        parser.error("--limit cannot be negative.")
    args.environment = args.environment or "default"
    if not re.fullmatch(r"(?!langfuse)[a-z0-9_-]{1,40}", args.environment):
        parser.error(
            "Use 1-40 lowercase letters, numbers, hyphens or underscores; do not start with 'langfuse'."
        )

    report = Report()
    try:
        with closing(Export(args.export)) as export:
            if not isinstance(export.read("manifest.json"), dict):
                raise TypeError("Expected a JSON object in manifest.json.")
            export.select_workspace(sections, args.workspace)
            if export.workspace:
                print(f"PromptLayer workspace: {export.workspace}")
            state = StateStore(args.state_file)
            state.check_settings(export.workspace, sections, args)
            client = None if args.dry_run else connect(args, export, state)
            if "prompts" in sections:
                import_prompts(export, client, state, report, args)
            if "datasets" in sections:
                import_datasets(export, client, report, args.all_dataset_versions)
            if "logs" in sections:
                import_logs(export, client, state, report, args)
    except (
        OSError,
        RuntimeError,
        ValueError,
        zipfile.BadZipFile,
        KeyError,
        TypeError,
        AttributeError,
    ) as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1

    if args.dry_run:
        print("\nDry run (nothing was written):")
    else:
        print("\nImport incomplete:" if report.failed else "\nImport complete:")
    for label, count in report.counts.items():
        print(f"  {count:>8}  {label}")
    if not report.counts:
        print("  Nothing to import for this workspace and selection.")
    if report.warnings:
        print(
            f"Review the {len(report.warnings)} warning(s) above before using the imported data."
        )
    if not args.dry_run:
        print(f"Resume state: {args.state_file}")
    return int(report.failed)


if __name__ == "__main__":
    raise SystemExit(main())
