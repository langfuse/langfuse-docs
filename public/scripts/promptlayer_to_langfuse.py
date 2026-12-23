#!/usr/bin/env python3
# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Import a PromptLayer account export into Langfuse.

Uses only the Python standard library (Python 3.10+) so you can audit every
line and run it directly without installing extra packages:

    python3 promptlayer_to_langfuse.py promptlayer-export.zip --dry-run
    python3 promptlayer_to_langfuse.py promptlayer-export.zip --only prompts,datasets
    python3 promptlayer_to_langfuse.py promptlayer-export.zip --only logs --since 2026-10-01

Reads the PromptLayer export zip directly (or an extracted folder) and sends:

    prompts + snippets + versions  -> Langfuse Prompt Management (/api/public/v2/prompts)
    datasets + rows                -> Langfuse Datasets (/api/public/v2/datasets, /api/public/dataset-items)
    request logs (optional)        -> Langfuse OTLP v4 (/api/public/otel/v1/traces) with original timestamps
    request scores (optional)      -> Langfuse Scores (/api/public/scores) with original timestamps

Credentials come from environment variables:

    LANGFUSE_SECRET_KEY   (sk-lf-...)
    LANGFUSE_PUBLIC_KEY   (<your-project-id> or pk-lf-...)
    LANGFUSE_BASE_URL     (defaults to https://cloud.langfuse.com; also honors LANGFUSE_HOST)

Progress is checkpointed in a local state file (.promptlayer-to-langfuse-state.json)
so interrupted runs can resume without creating duplicate prompt versions or
duplicate v4 observations.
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
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Iterable, Optional

SECTIONS = ("prompts", "datasets", "logs")
PAYLOAD_NAME = re.compile(r"request-logs/payloads/id\D*0*(\d+)\.json$")
SNIPPET_REF_RE = re.compile(
    r"@@@([A-Za-z0-9_.\-/ ]+?)(?:@(version_number|label):([^@]+?))?@@@"
)
IDENT_RE = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*$")
LABEL_SANITIZE_RE = re.compile(r"[^a-z0-9_.-]+")

# Provider call kwargs that represent model input rather than generation settings.
INPUT_KEYS = {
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
}

OTLP_BATCH_SIZE = 50
SCORE_BATCH_SIZE = 100
MAX_RETRIES = 4


# --------------------------------------------------------------------------
# Reading the PromptLayer export
# --------------------------------------------------------------------------


class Export:
    """Read a PromptLayer account export from a zip archive or extracted folder.

    Reading directly from the zip avoids extraction failures on Windows, where
    request payload filenames contain colons (for example `id:000000000101.json`).
    """

    def __init__(self, path: Path) -> None:
        self.path = path
        self._zip: Optional[zipfile.ZipFile] = None
        if path.is_dir():
            names = [
                p.relative_to(path).as_posix() for p in path.rglob("*") if p.is_file()
            ]
        elif zipfile.is_zipfile(path):
            self._zip = zipfile.ZipFile(path)
            names = [n for n in self._zip.namelist() if not n.endswith("/")]
        else:
            sys.exit(f"Error: {path} is neither a directory nor a zip file.")

        manifests = sorted((n for n in names if n.endswith("manifest.json")), key=len)
        if not manifests:
            sys.exit(f"Error: no manifest.json found in {path}. Is this a PromptLayer export?")

        self.root = manifests[0][: -len("manifest.json")]
        self.names = {
            n[len(self.root) :]: n for n in names if n.startswith(self.root)
        }
        self.payloads: dict[int, str] = {}
        for rel, full in self.names.items():
            match = PAYLOAD_NAME.search(rel)
            if match:
                self.payloads[int(match.group(1))] = full

    def close(self) -> None:
        if self._zip is not None:
            self._zip.close()
            self._zip = None

    def _read_json(self, full_name: str) -> Any:
        if self._zip is not None:
            with self._zip.open(full_name) as handle:
                return json.load(handle)
        with open(self.path / full_name, encoding="utf-8") as handle:
            return json.load(handle)

    def manifest(self) -> dict[str, Any]:
        data = self._read_json(self.names["manifest.json"])
        return data if isinstance(data, dict) else {}

    def table(self, rel: str) -> list[dict[str, Any]]:
        full = self.names.get(rel)
        if full is None:
            return []
        data = self._read_json(full)
        return data if isinstance(data, list) else []

    def payload(self, request_id: Any) -> Optional[dict[str, Any]]:
        try:
            key = int(request_id)
        except (TypeError, ValueError):
            return None
        full = self.payloads.get(key)
        if full is None:
            return None
        data = self._read_json(full)
        return data if isinstance(data, dict) else None


# --------------------------------------------------------------------------
# Resumable state file and reporting
# --------------------------------------------------------------------------


class StateStore:
    """Persist imported source IDs locally so reruns resume without duplicating."""

    def __init__(self, path: Path) -> None:
        self.path = path
        self.data: dict[str, Any] = {
            "prompts": {},  # str(pl_version_id) -> {"name": str, "version": int}
            "prompt_versions_by_key": {},  # "pl_name:pl_num" -> {"name": str, "version": int}
            "logs": {},  # str(request_id) -> trace_id
            "scores": {},  # score_id -> True
        }
        if path.exists():
            try:
                loaded = json.loads(path.read_text(encoding="utf-8"))
                if isinstance(loaded, dict):
                    for key in self.data:
                        if isinstance(loaded.get(key), dict):
                            self.data[key] = loaded[key]
            except (OSError, json.JSONDecodeError) as exc:
                sys.exit(f"Error: could not read state file {path}: {exc}")

    def save(self) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        tmp_path = self.path.with_suffix(self.path.suffix + ".tmp")
        tmp_path.write_text(
            json.dumps(self.data, indent=2, sort_keys=True) + "\n", encoding="utf-8"
        )
        os.replace(tmp_path, self.path)


class Report:
    def __init__(self) -> None:
        self.counts: Counter[str] = Counter()
        self.warnings: list[str] = []

    def warn(self, message: str) -> None:
        if message not in self.warnings:
            self.warnings.append(message)
            print(f"  warning: {message}", file=sys.stderr)


# --------------------------------------------------------------------------
# Minimal Langfuse HTTP client (stdlib only)
# --------------------------------------------------------------------------


class LangfuseHttpError(RuntimeError):
    def __init__(self, status: int, body: str) -> None:
        self.status = status
        self.body = body
        super().__init__(f"HTTP {status}: {body[:300]}")


class LangfuseHttpClient:
    """Thin HTTP client for Langfuse Public API and OTLP v4 endpoints."""

    def __init__(
        self,
        base_url: str,
        secret_key: str,
        public_key: str,
        timeout: float = 60.0,
    ) -> None:
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout
        self._headers: dict[str, str] = {
            "Accept": "application/json",
            "User-Agent": "promptlayer-to-langfuse/1.0",
        }
        # Support both project ID + Bearer auth (Langfuse v4 default) and
        # classic pk-lf-/sk-lf- project key pairs via HTTP Basic auth.
        if public_key.startswith("pk-lf-"):
            token = base64.b64encode(f"{public_key}:{secret_key}".encode("utf-8")).decode(
                "ascii"
            )
            self._headers["Authorization"] = f"Basic {token}"
        else:
            self._headers["Authorization"] = f"Bearer {secret_key}"
            self._headers["langfuse-project-id"] = public_key

    def request(
        self,
        method: str,
        path: str,
        payload: Any = None,
        extra_headers: Optional[dict[str, str]] = None,
    ) -> Any:
        url = f"{self.base_url}{path}"
        headers = dict(self._headers)
        if extra_headers:
            headers.update(extra_headers)

        body_bytes: Optional[bytes] = None
        if payload is not None:
            body_bytes = json.dumps(payload, ensure_ascii=False).encode("utf-8")
            headers["Content-Type"] = "application/json"

        for attempt in range(MAX_RETRIES + 1):
            req = urllib.request.Request(
                url, data=body_bytes, headers=headers, method=method
            )
            try:
                with urllib.request.urlopen(req, timeout=self.timeout) as resp:
                    raw = resp.read().decode("utf-8")
                    if not raw.strip():
                        return {}
                    try:
                        return json.loads(raw)
                    except json.JSONDecodeError:
                        return {"raw": raw}
            except urllib.error.HTTPError as exc:
                raw_err = exc.read().decode("utf-8", errors="replace")
                if exc.code in (429, 500, 502, 503, 504) and attempt < MAX_RETRIES:
                    retry_after = exc.headers.get("Retry-After")
                    delay = (
                        float(retry_after)
                        if retry_after and retry_after.isdigit()
                        else 2.0 * (2**attempt)
                    )
                    time.sleep(min(delay, 30.0))
                    continue
                raise LangfuseHttpError(exc.code, raw_err) from exc
            except urllib.error.URLError as exc:
                if attempt < MAX_RETRIES:
                    time.sleep(2.0 * (2**attempt))
                    continue
                raise RuntimeError(f"Network error calling {path}: {exc.reason}") from exc

        raise RuntimeError(f"Request to {path} exhausted retries.")

    def check_auth(self) -> dict[str, Any]:
        return self.request("GET", "/api/public/projects")

    def create_prompt(self, body: dict[str, Any]) -> dict[str, Any]:
        return self.request("POST", "/api/public/v2/prompts", payload=body)

    def create_dataset(self, body: dict[str, Any]) -> dict[str, Any]:
        return self.request("POST", "/api/public/v2/datasets", payload=body)

    def get_dataset(self, name: str) -> dict[str, Any]:
        encoded = urllib.parse.quote(name, safe="")
        return self.request("GET", f"/api/public/v2/datasets/{encoded}")

    def create_dataset_item(self, body: dict[str, Any]) -> dict[str, Any]:
        return self.request("POST", "/api/public/dataset-items", payload=body)

    def send_otlp_spans(self, spans: list[dict[str, Any]]) -> dict[str, Any]:
        otlp_payload = {
            "resourceSpans": [
                {
                    "resource": {
                        "attributes": [
                            {
                                "key": "service.name",
                                "value": {"stringValue": "promptlayer-to-langfuse"},
                            }
                        ]
                    },
                    "scopeSpans": [
                        {
                            "scope": {
                                "name": "promptlayer-to-langfuse",
                                "version": "1.0",
                            },
                            "spans": spans,
                        }
                    ],
                }
            ]
        }
        return self.request(
            "POST",
            "/api/public/otel/v1/traces",
            payload=otlp_payload,
            extra_headers={"x-langfuse-ingestion-version": "4"},
        )

    def create_scores(self, scores: list[dict[str, Any]]) -> dict[str, Any]:
        return self.request("POST", "/api/public/scores", payload=scores)


# --------------------------------------------------------------------------
# Helpers: timestamps, IDs, labels, variable and snippet rewrites
# --------------------------------------------------------------------------


def parse_time(value: Any) -> Optional[datetime]:
    """Parse PromptLayer timestamps, treating timezone-naive values as UTC."""
    if not value:
        return None
    if isinstance(value, (int, float)):
        # Handle seconds or milliseconds Unix timestamps if present.
        ts = value / 1000.0 if value > 1e12 else float(value)
        return datetime.fromtimestamp(ts, tz=timezone.utc)
    try:
        parsed = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    except ValueError:
        return None
    return parsed if parsed.tzinfo else parsed.replace(tzinfo=timezone.utc)


def to_unix_nano_str(dt_value: datetime) -> str:
    if dt_value.tzinfo is None:
        dt_value = dt_value.replace(tzinfo=timezone.utc)
    return str(int(dt_value.timestamp() * 1_000_000_000))


def to_iso_utc(dt_value: datetime) -> str:
    if dt_value.tzinfo is None:
        dt_value = dt_value.replace(tzinfo=timezone.utc)
    return dt_value.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")


def deterministic_hex_id(namespace: str, length: int) -> str:
    digest = hashlib.sha256(namespace.encode("utf-8")).hexdigest()[:length]
    # OTel forbids all-zero trace/span IDs.
    if set(digest) == {"0"}:
        return "1" + digest[1:]
    return digest


def drop_empty(mapping: dict[str, Any]) -> dict[str, Any]:
    return {k: v for k, v in mapping.items() if v not in (None, "", [], {})}


def normalize_label(label: str, keep_prod_label: bool) -> Optional[str]:
    cleaned = label.strip().lower()
    if not cleaned or cleaned == "latest":
        return None
    if cleaned == "prod" and not keep_prod_label:
        return "production"
    sanitized = LABEL_SANITIZE_RE.sub("-", cleaned).strip("-")
    if not sanitized or sanitized == "latest":
        return None
    return sanitized[:36]


def normalize_folder_path(location: Optional[str]) -> str:
    if not location:
        return ""
    parts = [p.strip() for p in str(location).replace("\\", "/").split("/") if p.strip()]
    return "/".join(parts)


def convert_fstring_to_langfuse(
    text: str, declared_variables: Optional[Iterable[str]]
) -> str:
    """Convert PromptLayer f-string templates to Langfuse {{variable}} syntax.

    Handles the common f-string brace trap:
    - Literal JSON braces written doubled in f-strings (`{{"key": "val"}}`) are
      unescaped to single braces (`{"key": "val"}`) so Langfuse does not treat
      them as variables.
    - Declared variables written `{var}` become `{{var}}`.
    - Already-doubled declared variables (`{{var}}`) stay `{{var}}`.
    - Single braces around non-variables (for example `{"a": 1}`) are left alone.
    """
    var_set: Optional[set[str]] = None
    if declared_variables is not None:
        var_set = {str(v).strip() for v in declared_variables if str(v).strip()}

    out: list[str] = []
    i = 0
    n = len(text)
    while i < n:
        ch = text[i]
        if ch == "{":
            # Check for `{{...}}`
            if i + 1 < n and text[i + 1] == "{":
                close_double = text.find("}}", i + 2)
                if close_double != -1:
                    inner = text[i + 2 : close_double].strip()
                    if (
                        var_set is not None
                        and inner in var_set
                        and "{" not in inner
                        and "}" not in inner
                    ):
                        out.append("{{" + inner + "}}")
                        i = close_double + 2
                        continue
                # Escaped literal brace in f-string (`{{` -> `{`)
                out.append("{")
                i += 2
                continue

            # Single `{...}`
            close_single = text.find("}", i + 1)
            if close_single != -1:
                inner = text[i + 1 : close_single].strip()
                is_var = False
                if "{" not in inner and "\n" not in inner:
                    if var_set is not None:
                        is_var = inner in var_set
                    else:
                        is_var = bool(IDENT_RE.match(inner))
                if is_var:
                    out.append("{{" + inner + "}}")
                    i = close_single + 1
                    continue

            out.append("{")
            i += 1
        elif ch == "}":
            if i + 1 < n and text[i + 1] == "}":
                # Escaped literal brace in f-string (`}}` -> `}`)
                out.append("}")
                i += 2
                continue
            out.append("}")
            i += 1
        else:
            out.append(ch)
            i += 1

    return "".join(out)


def extract_snippet_dependencies(template: dict[str, Any]) -> set[str]:
    """Return PromptLayer prompt names referenced via @@@...@@@ inside a template."""
    deps: set[str] = set()
    raw = json.dumps(template, ensure_ascii=False)
    for match in SNIPPET_REF_RE.finditer(raw):
        ref_name = match.group(1).strip()
        if ref_name:
            deps.add(ref_name)
    return deps


def rewrite_snippet_references(
    text: str,
    prompt_name_map: dict[str, str],
    version_map: dict[tuple[str, int], int],
    keep_prod_label: bool,
    report: Report,
    parent_name: str,
) -> tuple[str, int]:
    """Convert PromptLayer @@@snippet@@@ references to Langfuse composability tags."""
    replaced_count = 0

    def _replace(match: re.Match[str]) -> str:
        nonlocal replaced_count
        raw_name = match.group(1).strip()
        qualifier_kind = match.group(2)
        qualifier_val = match.group(3).strip() if match.group(3) else None

        if raw_name.startswith("langfusePrompt:"):
            return match.group(0)

        target_name = prompt_name_map.get(raw_name)
        if qualifier_kind == "version_number" and qualifier_val is not None:
            try:
                pl_ver = int(qualifier_val)
            except ValueError:
                pl_ver = -1
            if target_name is None or (raw_name, pl_ver) not in version_map:
                report.warn(
                    f"prompt {parent_name!r} pins snippet {raw_name!r} version {qualifier_val!r}, "
                    "which was not imported (archived, missing, or failed). Kept the original "
                    "reference text so it does not resolve to the wrong Langfuse version."
                )
                report.counts["snippet references unresolved (missing version)"] += 1
                return match.group(0)
            lf_ver = version_map[(raw_name, pl_ver)]
            replaced_count += 1
            return f"@@@langfusePrompt:name={target_name}|version={lf_ver}@@@"

        if target_name is None:
            report.warn(
                f"prompt {parent_name!r} references snippet {raw_name!r}, which was not found "
                "in the export. Converted the reference syntax anyway; verify it exists in Langfuse."
            )
            target_name = raw_name

        replaced_count += 1
        if qualifier_kind == "label" and qualifier_val is not None:
            norm = normalize_label(qualifier_val, keep_prod_label) or "latest"
            return f"@@@langfusePrompt:name={target_name}|label={norm}@@@"

        # PromptLayer's bare @@@name@@@ resolves to the latest version.
        return f"@@@langfusePrompt:name={target_name}|label=latest@@@"

    rewritten = SNIPPET_REF_RE.sub(_replace, text)
    return rewritten, replaced_count


def extract_placeholder_name(message: dict[str, Any]) -> str:
    for key in ("name", "variable_name", "placeholder_name"):
        val = message.get(key)
        if isinstance(val, str) and val.strip():
            return val.strip()

    raw: Optional[str] = None
    prompt_obj = message.get("prompt")
    if isinstance(prompt_obj, dict) and isinstance(prompt_obj.get("template"), str):
        raw = prompt_obj["template"]
    elif isinstance(message.get("content"), str):
        raw = message["content"]
    elif isinstance(message.get("content"), list):
        raw = "".join(
            str(p.get("text", ""))
            for p in message["content"]
            if isinstance(p, dict) and isinstance(p.get("text"), str)
        )

    if raw:
        cleaned = raw.strip().lstrip("{").rstrip("}").strip()
        if cleaned:
            return cleaned
    return "messages"


def convert_template_for_langfuse(
    template: dict[str, Any],
    prompt_name: str,
    prompt_name_map: dict[str, str],
    version_map: dict[tuple[str, int], int],
    keep_prod_label: bool,
    report: Report,
) -> tuple[str, Any, str, int, list[dict[str, Any]]]:
    """Convert a PromptLayer template dict into Langfuse prompt fields.

    Returns (prompt_type, body, template_format, snippet_ref_count, multimodal_extras).
    prompt_type is "chat" or "text".
    """
    fmt = "jinja2" if template.get("template_format") == "jinja2" else "f-string"
    top_vars = template.get("input_variables")
    has_top_vars = isinstance(top_vars, list)
    base_vars = [str(v) for v in top_vars] if has_top_vars else []
    snippet_refs = 0
    multimodal_extras: list[dict[str, Any]] = []

    def transform_text(value: str, local_vars: Optional[list[str]] = None) -> str:
        nonlocal snippet_refs
        rewritten, count = rewrite_snippet_references(
            value,
            prompt_name_map,
            version_map,
            keep_prod_label,
            report,
            prompt_name,
        )
        snippet_refs += count
        if fmt == "jinja2":
            return rewritten
        if local_vars is not None:
            combined = [*base_vars, *local_vars]
            return convert_fstring_to_langfuse(rewritten, combined)
        return convert_fstring_to_langfuse(rewritten, base_vars if has_top_vars else None)

    kind = template.get("type") or template.get("_type")
    if kind != "chat" and "messages" not in template:
        body = template.get("template")
        if body is None and isinstance(template.get("content"), list):
            body = "".join(
                p.get("text", "") for p in template["content"] if isinstance(p, dict)
            )
        return "text", transform_text(str(body or "")), fmt, snippet_refs, multimodal_extras

    messages: list[dict[str, Any]] = []
    for idx, message in enumerate(template.get("messages") or []):
        if not isinstance(message, dict):
            continue
        if message.get("template_format") == "jinja2":
            fmt = "jinja2"

        role = str(message.get("role") or "user")
        if role.lower() == "placeholder":
            messages.append(
                {"type": "placeholder", "name": extract_placeholder_name(message)}
            )
            continue

        msg_prompt = message.get("prompt")
        content = message.get("content")
        if isinstance(msg_prompt, dict) and "template" in msg_prompt:
            local_vars = msg_prompt.get("input_variables")
            text_content = transform_text(
                str(msg_prompt["template"]),
                [str(v) for v in local_vars] if isinstance(local_vars, list) else None,
            )
        elif isinstance(content, str):
            text_content = transform_text(content)
        elif isinstance(content, list):
            text_parts: list[str] = []
            non_text_parts: list[Any] = []
            for part in content:
                if isinstance(part, dict) and isinstance(part.get("text"), str):
                    text_parts.append(transform_text(part["text"]))
                else:
                    non_text_parts.append(part)
            if non_text_parts:
                multimodal_extras.append(
                    {"message_index": idx, "role": role, "parts": non_text_parts}
                )
                report.warn(
                    f"prompt {prompt_name!r} has multimodal message parts; Langfuse chat "
                    "prompt message content must be text. Text parts were imported and "
                    "raw media references were saved in config.promptlayer.multimodal_messages. "
                    "Use Langfuse message placeholders for runtime images or files."
                )
            text_content = "".join(text_parts)
            if not text_content and non_text_parts:
                text_content = json.dumps(non_text_parts, ensure_ascii=False)
        else:
            report.warn(
                f"prompt {prompt_name!r} message #{idx} ({role}) had an unrecognized shape; "
                "imported as JSON text."
            )
            text_content = json.dumps(message, ensure_ascii=False)

        messages.append({"role": role, "content": text_content})

    return "chat", messages, fmt, snippet_refs, multimodal_extras


def topological_sort_prompts(
    prompts: list[dict[str, Any]],
    versions_by_prompt: dict[Any, list[dict[str, Any]]],
) -> list[dict[str, Any]]:
    """Order leaf snippets before parent prompts that reference them."""
    by_name: dict[str, dict[str, Any]] = {}
    for prompt in prompts:
        name = prompt.get("prompt_name")
        if name:
            by_name[str(name)] = prompt

    deps_by_name: dict[str, set[str]] = {}
    for prompt in prompts:
        name = str(prompt.get("prompt_name") or "")
        deps: set[str] = set()
        for version in versions_by_prompt.get(prompt.get("id"), []):
            tpl = version.get("prompt_template")
            if isinstance(tpl, dict):
                deps |= extract_snippet_dependencies(tpl)
        deps_by_name[name] = {d for d in deps if d in by_name and d != name}

    ordered: list[dict[str, Any]] = []
    visited: set[str] = set()
    visiting: set[str] = set()

    def visit(name: str) -> None:
        if name in visited or name in visiting:
            return
        visiting.add(name)
        for dep in sorted(deps_by_name.get(name, set())):
            visit(dep)
        visiting.discard(name)
        visited.add(name)
        if name in by_name:
            ordered.append(by_name[name])

    # Visit standalone text/snippet templates first when there are no explicit edges.
    for prompt in sorted(
        prompts, key=lambda p: (not bool(p.get("is_snippet")), str(p.get("prompt_name") or ""))
    ):
        name = str(prompt.get("prompt_name") or "")
        if name:
            visit(name)

    return ordered


# --------------------------------------------------------------------------
# Section 1: Prompts & Snippets
# --------------------------------------------------------------------------


def import_prompts(
    export: Export,
    client: Optional[LangfuseHttpClient],
    state: StateStore,
    report: Report,
    dry_run: bool,
    workspace_filter: Optional[set[Any]],
    keep_prod_label: bool,
    preserve_folders: bool,
) -> None:
    registry = export.table("prompts/prompt_registry.json")
    versions_by_prompt: dict[Any, list[dict[str, Any]]] = defaultdict(list)
    for version in export.table("prompts/prompt_versions.json"):
        versions_by_prompt[version.get("prompt_id")].append(version)

    labels_by_version: dict[Any, list[str]] = defaultdict(list)
    for label in export.table("prompts/prompt_labels.json"):
        if label.get("name"):
            labels_by_version[label.get("prompt_version_id")].append(str(label["name"]))

    folders = {
        f.get("id"): normalize_folder_path(f.get("location"))
        for f in export.table("prompts/folders.json")
    }

    # Include any standalone entries from snippets/snippets.json that are not
    # already represented in prompt_registry.json.
    known_prompt_ids = {p.get("id") for p in registry}
    known_prompt_names = {p.get("prompt_name") for p in registry}
    for snippet in export.table("snippets/snippets.json"):
        sid = snippet.get("prompt_id") or snippet.get("id")
        sname = snippet.get("prompt_name") or snippet.get("name")
        if sid in known_prompt_ids or sname in known_prompt_names:
            continue
        if sname and snippet.get("content") is not None:
            synthetic_id = f"snippet:{sid or sname}"
            registry.append(
                {
                    "id": synthetic_id,
                    "prompt_name": sname,
                    "workspace_id": snippet.get("workspace_id"),
                    "is_snippet": True,
                    "tags": snippet.get("tags") or [],
                }
            )
            versions_by_prompt[synthetic_id].append(
                {
                    "id": f"snippet-v1:{sid or sname}",
                    "prompt_id": synthetic_id,
                    "number": 1,
                    "prompt_template": {
                        "type": "completion",
                        "template": str(snippet.get("content") or ""),
                        "input_variables": snippet.get("input_variables") or [],
                    },
                    "commit_message": snippet.get("commit_message")
                    or "Imported PromptLayer snippet",
                    "created_at": snippet.get("created_at"),
                }
            )

    eligible_prompts: list[dict[str, Any]] = []
    for prompt in registry:
        if workspace_filter is not None and prompt.get("workspace_id") not in workspace_filter:
            continue
        if prompt.get("deleted"):
            report.counts["prompts skipped (deleted)"] += 1
            continue
        eligible_prompts.append(prompt)

    ordered_prompts = topological_sort_prompts(eligible_prompts, versions_by_prompt)

    # Map original PromptLayer prompt_name -> target Langfuse prompt name.
    prompt_name_map: dict[str, str] = {}
    for prompt in ordered_prompts:
        orig_name = str(prompt.get("prompt_name") or "").strip()
        if not orig_name:
            continue
        folder_prefix = folders.get(prompt.get("folder_id"), "") if preserve_folders else ""
        target_name = f"{folder_prefix}/{orig_name}" if folder_prefix else orig_name
        prompt_name_map[orig_name] = target_name[:255]

    # Seed version_map from state file for resumed runs.
    version_map: dict[tuple[str, int], int] = {}
    for key, entry in state.data["prompt_versions_by_key"].items():
        if ":" in key and isinstance(entry, dict) and isinstance(entry.get("version"), int):
            p_name, p_num = key.rsplit(":", 1)
            if p_num.isdigit():
                version_map[(p_name, int(p_num))] = entry["version"]

    for prompt in ordered_prompts:
        orig_name = str(prompt.get("prompt_name") or "").strip()
        if not orig_name:
            report.counts["prompts skipped (unnamed)"] += 1
            continue
        lf_name = prompt_name_map[orig_name]

        versions = sorted(
            versions_by_prompt.get(prompt.get("id"), []),
            key=lambda v: v.get("number") or 0,
        )
        versions = [v for v in versions if not v.get("archived")]
        if not versions:
            report.counts["prompts skipped (no active versions)"] += 1
            continue

        report.counts["prompts"] += 1
        expected_type: Optional[str] = None
        prompt_tags = [str(t) for t in (prompt.get("tags") or []) if str(t).strip()]
        dry_run_next_version = 0

        for version in versions:
            pl_version_id = str(version.get("id"))
            pl_version_num = int(version.get("number") or 0)
            template = version.get("prompt_template") or {}

            if pl_version_id in state.data["prompts"]:
                saved = state.data["prompts"][pl_version_id]
                if isinstance(saved, dict) and isinstance(saved.get("version"), int):
                    version_map[(orig_name, pl_version_num)] = saved["version"]
                if expected_type is None:
                    kind = template.get("type") or template.get("_type")
                    expected_type = (
                        "chat" if (kind == "chat" or "messages" in template) else "text"
                    )
                report.counts["prompt versions already imported (skipped)"] += 1
                continue

            prompt_type, body, fmt, snippet_refs, multimodal_extras = (
                convert_template_for_langfuse(
                    template=template,
                    prompt_name=lf_name,
                    prompt_name_map=prompt_name_map,
                    version_map=version_map,
                    keep_prod_label=keep_prod_label,
                    report=report,
                )
            )
            if snippet_refs:
                report.counts["snippet references converted"] += snippet_refs
            if fmt == "jinja2":
                report.warn(
                    f"prompt {lf_name!r} uses Jinja2 templating. Imported unchanged; render "
                    "`prompt.prompt` with Jinja2 in application code "
                    "(see https://langfuse.com/faq/all/using-external-templating-libraries)."
                )

            if expected_type is None:
                expected_type = prompt_type
            elif prompt_type != expected_type:
                report.warn(
                    f"prompt {lf_name!r} switches between chat and text across versions; "
                    f"version {pl_version_num} ({prompt_type}) was skipped because Langfuse "
                    f"locks prompt type per name ({expected_type})."
                )
                report.counts["prompt versions skipped (type mismatch)"] += 1
                continue

            raw_labels = labels_by_version.get(version.get("id"), [])
            lf_labels: list[str] = []
            for raw_label in raw_labels:
                norm = normalize_label(raw_label, keep_prod_label)
                if norm and norm not in lf_labels:
                    lf_labels.append(norm)
                    if norm != raw_label:
                        report.counts["labels normalized"] += 1

            if dry_run:
                dry_run_next_version += 1
                report.counts["prompt versions"] += 1
                report.counts["prompt labels"] += len(lf_labels)
                version_map[(orig_name, pl_version_num)] = dry_run_next_version
                continue

            version_meta = version.get("metadata") or {}
            model_meta = (
                version_meta.get("model")
                if isinstance(version_meta.get("model"), dict)
                else {}
            )
            model_params = (
                model_meta.get("parameters")
                if isinstance(model_meta.get("parameters"), dict)
                else {}
            )
            config = drop_empty(
                {
                    **model_params,
                    "provider": model_meta.get("provider"),
                    "model": model_meta.get("name"),
                    "tools": template.get("tools"),
                    "functions": template.get("functions"),
                    "function_call": template.get("function_call"),
                    "tool_choice": template.get("tool_choice"),
                    "response_format": template.get("response_format"),
                    "promptlayer": drop_empty(
                        {
                            "prompt_id": prompt.get("id"),
                            "version_id": version.get("id"),
                            "version_number": pl_version_num,
                            "created_at": version.get("created_at"),
                            "template_format": fmt,
                            "folder": folders.get(prompt.get("folder_id")),
                            "original_labels": raw_labels,
                            "multimodal_messages": multimodal_extras or None,
                        }
                    ),
                }
            )

            commit_message = (version.get("commit_message") or "").strip()
            if not commit_message:
                commit_message = f"Migrated from PromptLayer v{pl_version_num}"

            request_body: dict[str, Any] = {
                "name": lf_name,
                "type": prompt_type,
                "prompt": body,
                "commitMessage": commit_message,
            }
            if config:
                request_body["config"] = config
            if lf_labels:
                request_body["labels"] = lf_labels
            if prompt_tags:
                request_body["tags"] = prompt_tags

            assert client is not None
            try:
                created = client.create_prompt(request_body)
                lf_version = int(created.get("version") or pl_version_num or 1)
                state.data["prompts"][pl_version_id] = {
                    "name": lf_name,
                    "version": lf_version,
                }
                state.data["prompt_versions_by_key"][f"{orig_name}:{pl_version_num}"] = {
                    "name": lf_name,
                    "version": lf_version,
                }
                state.save()
                version_map[(orig_name, pl_version_num)] = lf_version
                report.counts["prompt versions"] += 1
                report.counts["prompt labels"] += len(lf_labels)
            except Exception as exc:
                report.warn(
                    f"prompt {lf_name!r} v{pl_version_num} failed: {exc}"
                )
                report.counts["prompt versions failed"] += 1


# --------------------------------------------------------------------------
# Section 2: Datasets
# --------------------------------------------------------------------------


def import_datasets(
    export: Export,
    client: Optional[LangfuseHttpClient],
    report: Report,
    dry_run: bool,
    workspace_filter: Optional[set[Any]],
    all_versions: bool,
) -> None:
    rows_by_dataset: dict[Any, list[dict[str, Any]]] = defaultdict(list)
    for row in export.table("datasets/dataset_rows.json"):
        rows_by_dataset[row.get("dataset_id")].append(row)

    versions_by_group: dict[Any, list[dict[str, Any]]] = defaultdict(list)
    for dataset in export.table("datasets/datasets.json"):
        if not dataset.get("is_deleted"):
            versions_by_group[dataset.get("dataset_group_id")].append(dataset)

    for group in export.table("datasets/dataset_groups.json"):
        if workspace_filter is not None and group.get("workspace_id") not in workspace_filter:
            continue
        if group.get("is_deleted"):
            report.counts["datasets skipped (deleted)"] += 1
            continue

        versions = sorted(
            versions_by_group.get(group.get("id"), []),
            key=lambda d: d.get("version_number") or 0,
        )
        versions = [v for v in versions if rows_by_dataset.get(v.get("id"))]
        if not versions:
            report.counts["datasets skipped (no rows)"] += 1
            continue

        if not all_versions:
            if len(versions) > 1:
                report.warn(
                    f"dataset {group.get('name')!r} has {len(versions)} versions; only "
                    "the latest was imported. Pass --all-dataset-versions to import older versions."
                )
            versions = versions[-1:]

        for version in versions:
            base_name = group.get("name") or f"promptlayer-dataset-{group.get('id')}"
            ds_name = (
                f"{base_name} (v{version.get('version_number')})"
                if all_versions and len(versions) > 1
                else base_name
            )
            rows = rows_by_dataset[version.get("id")]

            if dry_run:
                report.counts["datasets"] += 1
                report.counts["dataset items"] += len(rows)
                continue

            assert client is not None
            dataset_ready = False
            try:
                client.create_dataset(
                    {
                        "name": ds_name,
                        "description": (
                            f"Imported from PromptLayer (dataset {version.get('id')}, "
                            f"version {version.get('version_number')})"
                        ),
                        "metadata": drop_empty(
                            {
                                "migrated_from": "promptlayer",
                                "promptlayer_dataset_group_id": group.get("id"),
                                "promptlayer_dataset_id": version.get("id"),
                                "promptlayer_version_number": version.get(
                                    "version_number"
                                ),
                                "promptlayer_workspace_id": group.get("workspace_id"),
                            }
                        ),
                    }
                )
                dataset_ready = True
                report.counts["datasets"] += 1
            except Exception as exc:
                # On reruns or pre-existing datasets, create_dataset may fail (for example
                # HTTP 409). Verify if the dataset already exists so deterministic item
                # upserts still run for remaining rows.
                try:
                    client.get_dataset(ds_name)
                    dataset_ready = True
                    report.counts["datasets existing (reused)"] += 1
                except Exception:
                    report.warn(f"dataset {ds_name!r} creation failed: {exc}")
                    report.counts["datasets failed"] += 1

            if not dataset_ready:
                continue

            for idx, row in enumerate(rows):
                variables = row.get("variables")
                item_input = (
                    variables if isinstance(variables, dict) else {"value": variables}
                )
                expected_output = row.get("expected_output")
                if expected_output is None and isinstance(variables, dict):
                    for candidate in ("expected_output", "expected", "ground_truth"):
                        if candidate in variables:
                            expected_output = variables[candidate]
                            break

                row_key = row.get("id") if row.get("id") is not None else idx
                item_id = "pl-ds-" + deterministic_hex_id(
                    f"promptlayer:dataset-item:{group.get('workspace_id')}:{version.get('id')}:{row_key}",
                    32,
                )
                item_body: dict[str, Any] = {
                    "datasetName": ds_name,
                    "id": item_id,
                    "input": item_input,
                    "metadata": drop_empty(
                        {
                            "migrated_from": "promptlayer",
                            "promptlayer_dataset_id": version.get("id"),
                            "promptlayer_row_id": row.get("id"),
                        }
                    ),
                }
                if expected_output is not None:
                    item_body["expectedOutput"] = expected_output

                try:
                    client.create_dataset_item(item_body)
                    report.counts["dataset items"] += 1
                except Exception as exc:
                    report.warn(
                        f"dataset {ds_name!r} row {row_key} failed: {exc}"
                    )
                    report.counts["dataset items failed"] += 1


# --------------------------------------------------------------------------
# Section 3: Historical Request Logs (OTLP v4) and Scores
# --------------------------------------------------------------------------


def _otel_attr(key: str, value: Any) -> Optional[dict[str, Any]]:
    if value is None:
        return None
    if isinstance(value, bool):
        return {"key": key, "value": {"boolValue": value}}
    if isinstance(value, int):
        return {"key": key, "value": {"intValue": value}}
    if isinstance(value, float):
        return {"key": key, "value": {"doubleValue": value}}
    if isinstance(value, list):
        return {
            "key": key,
            "value": {
                "arrayValue": {
                    "values": [{"stringValue": str(v)} for v in value]
                }
            },
        }
    return {"key": key, "value": {"stringValue": str(value)}}


def _normalize_usage(
    log: dict[str, Any], response: Any
) -> dict[str, int]:
    usage: dict[str, int] = {}
    if isinstance(log.get("input_tokens"), int):
        usage["input"] = log["input_tokens"]
    if isinstance(log.get("output_tokens"), int):
        usage["output"] = log["output_tokens"]
    if isinstance(log.get("tokens"), int):
        usage["total"] = log["tokens"]

    if not usage and isinstance(response, dict) and isinstance(response.get("usage"), dict):
        raw = response["usage"]
        inp = raw.get("prompt_tokens") or raw.get("input_tokens")
        out = raw.get("completion_tokens") or raw.get("output_tokens")
        tot = raw.get("total_tokens")
        if isinstance(inp, int):
            usage["input"] = inp
        if isinstance(out, int):
            usage["output"] = out
        if isinstance(tot, int):
            usage["total"] = tot

    if "total" not in usage and "input" in usage and "output" in usage:
        usage["total"] = usage["input"] + usage["output"]
    return usage


def import_logs(
    export: Export,
    client: Optional[LangfuseHttpClient],
    state: StateStore,
    report: Report,
    dry_run: bool,
    workspace_filter: Optional[set[Any]],
    since: Optional[datetime],
    until: Optional[datetime],
    limit: Optional[int],
    environment: str,
) -> None:
    prompt_names = {
        p.get("id"): p.get("prompt_name")
        for p in export.table("prompts/prompt_registry.json")
    }
    tag_names = {
        t.get("id"): t.get("name") for t in export.table("request-logs/tags.json")
    }
    tags_by_request: dict[Any, list[str]] = defaultdict(list)
    for link in export.table("request-logs/requests_tags_v2.json"):
        tag = tag_names.get(link.get("tag_id"))
        if tag:
            tags_by_request[link.get("request_id")].append(str(tag))

    field_names = {
        f.get("id"): f.get("name")
        for f in export.table("request-logs/metadata_field.json")
    }
    metadata_by_request: dict[Any, dict[str, Any]] = defaultdict(dict)
    for val in export.table("request-logs/metadata_value_v2_v2.json"):
        field = field_names.get(val.get("metadata_field_id"))
        if field:
            metadata_by_request[val.get("request_id")][str(field)] = val.get("value")

    scores_by_request: dict[Any, list[dict[str, Any]]] = defaultdict(list)
    for score in export.table("request-logs/request_score_v2.json"):
        scores_by_request[score.get("request_id")].append(score)

    if not dry_run:
        print(
            "  note: reingested historical request logs count as new Langfuse ingestion.",
            file=sys.stderr,
        )

    pending_spans: list[tuple[str, str, dict[str, Any], list[dict[str, Any]]]] = []
    pending_scores: list[dict[str, Any]] = []
    processed = 0

    def flush_scores(force: bool = False) -> None:
        assert client is not None
        while pending_scores and (force or len(pending_scores) >= SCORE_BATCH_SIZE):
            batch = pending_scores[:SCORE_BATCH_SIZE]
            del pending_scores[:SCORE_BATCH_SIZE]
            try:
                resp = client.create_scores(batch)
                rejected_count = (
                    int(resp.get("rejected") or 0) if isinstance(resp, dict) else 0
                )
                if rejected_count > 0:
                    rejected_ids: set[str] = set()
                    for err in resp.get("errors") or []:
                        if isinstance(err, dict) and err.get("id"):
                            rejected_ids.add(str(err["id"]))
                    report.warn(
                        f"score batch had {rejected_count} rejected score(s): "
                        f"{str(resp.get('errors'))[:200]}"
                    )
                    if rejected_ids:
                        accepted_in_batch = 0
                        for score_obj in batch:
                            sid = score_obj.get("id")
                            if sid and sid not in rejected_ids:
                                state.data["scores"][sid] = True
                                accepted_in_batch += 1
                        state.save()
                        report.counts["scores"] += accepted_in_batch
                        report.counts["scores failed"] += len(batch) - accepted_in_batch
                    else:
                        report.counts["scores failed"] += rejected_count
                else:
                    for score_obj in batch:
                        if score_obj.get("id"):
                            state.data["scores"][score_obj["id"]] = True
                    state.save()
                    report.counts["scores"] += len(batch)
            except Exception as exc:
                report.warn(f"score batch of {len(batch)} failed: {exc}")
                report.counts["scores failed"] += len(batch)

    def flush_spans() -> None:
        if not pending_spans:
            return
        assert client is not None
        spans_only = [item[2] for item in pending_spans]
        try:
            client.send_otlp_spans(spans_only)
            for req_key, trace_id, span_obj, span_scores in pending_spans:
                state.data["logs"][req_key] = {
                    "trace_id": trace_id,
                    "span_id": span_obj["spanId"],
                }
                pending_scores.extend(span_scores)
            state.save()
            report.counts["request logs"] += len(pending_spans)
        except Exception as exc:
            report.warn(f"OTLP batch of {len(pending_spans)} spans failed: {exc}")
            report.counts["request logs failed"] += len(pending_spans)
        finally:
            pending_spans.clear()
        flush_scores(force=False)

    def build_unsent_scores(
        log: dict[str, Any],
        request_id: Any,
        workspace_id: Any,
        trace_id: str,
        span_id: str,
        end: datetime,
    ) -> list[dict[str, Any]]:
        dedup_scores: dict[str, float] = {}
        if isinstance(log.get("score"), (int, float)):
            dedup_scores["promptlayer_score"] = float(log["score"])
        for score_row in scores_by_request.get(request_id, []):
            raw_val = score_row.get("score", score_row.get("value"))
            if isinstance(raw_val, (int, float)):
                s_name = str(score_row.get("name") or "promptlayer_score")
                dedup_scores[s_name] = float(raw_val)

        result: list[dict[str, Any]] = []
        for s_name, s_val in dedup_scores.items():
            score_id = "pl-sc-" + deterministic_hex_id(
                f"promptlayer:score:{workspace_id}:{request_id}:{s_name}", 32
            )
            if score_id in state.data["scores"]:
                continue
            result.append(
                {
                    "id": score_id,
                    "traceId": trace_id,
                    "observationId": span_id,
                    "name": s_name,
                    "value": s_val,
                    "dataType": "NUMERIC",
                    "timestamp": to_iso_utc(end),
                    "environment": environment,
                }
            )
        return result

    for log in export.table("request-logs/request_logs_v2.json"):
        if workspace_filter is not None and log.get("workspace_id") not in workspace_filter:
            continue

        request_id = log.get("id")
        req_key = str(request_id)
        start = parse_time(log.get("request_start_time")) or parse_time(
            log.get("created_at")
        )
        if start is None:
            report.counts["request logs skipped (no timestamp)"] += 1
            continue
        if (since and start < since) or (until and start >= until):
            report.counts["request logs outside date range"] += 1
            continue

        end = parse_time(log.get("request_end_time")) or start
        if end < start:
            end = start

        if req_key in state.data["logs"]:
            report.counts["request logs already imported (skipped)"] += 1
            # Still retry any attached scores that failed or were interrupted
            # after the OTLP span batch was already committed.
            saved_log = state.data["logs"][req_key]
            ws_id = log.get("workspace_id")
            if isinstance(saved_log, dict):
                saved_trace_id = str(saved_log.get("trace_id") or "")
                saved_span_id = str(saved_log.get("span_id") or "")
            else:
                saved_trace_id = str(saved_log)
                saved_span_id = deterministic_hex_id(
                    f"promptlayer:span:{ws_id}:{request_id}", 16
                )
            if not saved_trace_id:
                saved_trace_id = deterministic_hex_id(
                    f"promptlayer:trace:{ws_id}:{request_id}", 32
                )
            if not saved_span_id:
                saved_span_id = deterministic_hex_id(
                    f"promptlayer:span:{ws_id}:{request_id}", 16
                )
            unsent_scores = build_unsent_scores(
                log=log,
                request_id=request_id,
                workspace_id=ws_id,
                trace_id=saved_trace_id,
                span_id=saved_span_id,
                end=end,
            )
            if unsent_scores:
                if dry_run:
                    report.counts["scores"] += len(unsent_scores)
                else:
                    pending_scores.extend(unsent_scores)
                    flush_scores(force=False)
            continue

        if limit is not None and processed >= limit:
            report.counts["request logs past --limit"] += 1
            continue
        processed += 1

        payload = export.payload(request_id)
        if payload is None:
            report.counts["request logs without payload file (previews used)"] += 1

        if dry_run:
            report.counts["request logs"] += 1
            ws_id = log.get("workspace_id")
            dry_scores = build_unsent_scores(
                log=log,
                request_id=request_id,
                workspace_id=ws_id,
                trace_id=deterministic_hex_id(f"promptlayer:trace:{ws_id}:{request_id}", 32),
                span_id=deterministic_hex_id(f"promptlayer:span:{ws_id}:{request_id}", 16),
                end=end,
            )
            if dry_scores:
                report.counts["scores"] += len(dry_scores)
            continue

        row = {**log, **(payload or {})}
        workspace_id = row.get("workspace_id")
        pl_prompt_name = prompt_names.get(row.get("prompt_id")) or row.get("prompt_name")
        pl_prompt_version = row.get("prompt_version_number")
        function_name = row.get("function_name") or "llm-call"
        span_name = str(pl_prompt_name or function_name)

        call_kwargs = row.get("function_kwargs")
        if isinstance(call_kwargs, dict):
            call_input = {
                k: v for k, v in call_kwargs.items() if k in INPUT_KEYS
            } or call_kwargs
            parameters = {
                k: v for k, v in call_kwargs.items() if k not in INPUT_KEYS
            }
        else:
            call_input = drop_empty(
                {
                    "prompt": log.get("prompt_preview"),
                    "variables": log.get("prompt_input_variables_preview"),
                }
            )
            parameters = {}

        response = row.get("request_response")
        if isinstance(response, dict):
            output: Any = response
        elif response is not None:
            output = {"output": response}
        else:
            output = drop_empty({"output": log.get("request_response_preview")})

        trace_id = deterministic_hex_id(
            f"promptlayer:trace:{workspace_id}:{request_id}", 32
        )
        span_id = deterministic_hex_id(
            f"promptlayer:span:{workspace_id}:{request_id}", 16
        )

        req_meta: dict[str, Any] = {}
        if isinstance(row.get("metadata"), dict):
            req_meta.update(row["metadata"])
        req_meta.update(metadata_by_request.get(request_id, {}))
        user_id = req_meta.get("user_id") or req_meta.get("userId")
        group = row.get("request_group_id") or row.get("group_id")
        session_id = (
            req_meta.get("session_id")
            or req_meta.get("sessionId")
            or (f"promptlayer-group-{group}" if group else None)
        )
        tags = sorted(set(tags_by_request.get(request_id, [])))

        model_name = row.get("engine") or (
            call_kwargs.get("model") if isinstance(call_kwargs, dict) else None
        )
        usage = _normalize_usage(log, response)
        price = row.get("price")

        is_error = (
            row.get("status") not in (None, "SUCCESS")
            or bool(row.get("error_type"))
            or bool(row.get("error_message"))
        )
        error_msg = str(
            row.get("error_message")
            or row.get("error_type")
            or (row.get("status") if is_error else "")
        )

        attrs: list[dict[str, Any]] = []

        def add_attr(key: str, value: Any) -> None:
            item = _otel_attr(key, value)
            if item is not None:
                attrs.append(item)

        add_attr("langfuse.observation.type", "generation")
        add_attr("langfuse.trace.name", span_name)
        add_attr("langfuse.environment", environment)
        if call_input:
            add_attr(
                "langfuse.observation.input",
                json.dumps(call_input, ensure_ascii=False),
            )
        if output:
            add_attr(
                "langfuse.observation.output",
                json.dumps(output, ensure_ascii=False),
            )
        if model_name:
            add_attr("langfuse.observation.model.name", str(model_name))
        if parameters:
            add_attr(
                "langfuse.observation.model.parameters",
                json.dumps(parameters, ensure_ascii=False),
            )
        if usage:
            add_attr(
                "langfuse.observation.usage_details",
                json.dumps(usage, ensure_ascii=False),
            )
        if isinstance(price, (int, float)):
            add_attr(
                "langfuse.observation.cost_details",
                json.dumps({"total": float(price)}),
            )
        if user_id is not None and str(user_id).strip():
            add_attr("langfuse.user.id", str(user_id))
        if session_id is not None and str(session_id).strip():
            add_attr("langfuse.session.id", str(session_id))
        if tags:
            add_attr("langfuse.trace.tags", tags)

        # Link to migrated Langfuse prompt version if known.
        if pl_prompt_name:
            mapped_entry = state.data["prompt_versions_by_key"].get(
                f"{pl_prompt_name}:{pl_prompt_version}"
            )
            if isinstance(mapped_entry, dict):
                add_attr("langfuse.observation.prompt.name", mapped_entry["name"])
                add_attr(
                    "langfuse.observation.prompt.version", int(mapped_entry["version"])
                )
            else:
                add_attr("langfuse.trace.metadata.promptlayer_prompt_name", str(pl_prompt_name))
                if pl_prompt_version is not None:
                    add_attr(
                        "langfuse.trace.metadata.promptlayer_prompt_version",
                        str(pl_prompt_version),
                    )

        # Trace metadata (flat keys for Langfuse filtering).
        add_attr("langfuse.trace.metadata.migrated_from", "promptlayer")
        add_attr("langfuse.trace.metadata.promptlayer_request_id", req_key)
        if row.get("provider_type"):
            add_attr(
                "langfuse.trace.metadata.promptlayer_provider",
                str(row["provider_type"]),
            )
        for meta_key, meta_val in req_meta.items():
            safe_key = re.sub(r"[^A-Za-z0-9_.-]+", "_", meta_key)
            if safe_key in ("__proto__", "constructor", "prototype"):
                continue
            val_str = (
                meta_val
                if isinstance(meta_val, str)
                else json.dumps(meta_val, ensure_ascii=False)
            )
            add_attr(f"langfuse.trace.metadata.{safe_key}", val_str)

        if is_error:
            add_attr("langfuse.observation.level", "ERROR")
            if error_msg:
                add_attr("langfuse.observation.status_message", error_msg)

        span_obj: dict[str, Any] = {
            "traceId": trace_id,
            "spanId": span_id,
            "name": span_name,
            "kind": 3,
            "startTimeUnixNano": to_unix_nano_str(start),
            "endTimeUnixNano": to_unix_nano_str(end),
            "attributes": attrs,
            "status": (
                {"code": 2, "message": error_msg} if is_error else {"code": 1}
            ),
        }
        span_scores = build_unsent_scores(
            log=log,
            request_id=request_id,
            workspace_id=workspace_id,
            trace_id=trace_id,
            span_id=span_id,
            end=end,
        )

        pending_spans.append((req_key, trace_id, span_obj, span_scores))

        if len(pending_spans) >= OTLP_BATCH_SIZE:
            flush_spans()
            print(
                f"  {report.counts['request logs']} request logs sent...",
                file=sys.stderr,
            )

    if not dry_run:
        flush_spans()
        flush_scores(force=True)

    if export.table("request-logs/media_refs.json"):
        report.warn(
            "the export lists media files by URL in request-logs/media_refs.json but does not "
            "bundle the binary files. Media binaries were not uploaded."
        )


# --------------------------------------------------------------------------
# CLI entry point
# --------------------------------------------------------------------------


def parse_date_arg(value: str) -> datetime:
    parsed = parse_time(value)
    if parsed is None:
        raise argparse.ArgumentTypeError(
            f"{value!r} is not a valid ISO date (for example 2026-10-01)"
        )
    return parsed


def resolve_workspace_filter(
    export: Export, workspace_arg: Optional[str], report: Report
) -> Optional[set[Any]]:
    workspaces = export.table("identity/workspaces.json")
    if workspace_arg is None:
        if len(workspaces) > 1:
            names = ", ".join(
                f"{w.get('name')} (id={w.get('id')})" for w in workspaces
            )
            report.warn(
                f"export contains {len(workspaces)} PromptLayer workspaces ({names}). "
                "All will be imported into this Langfuse project. Pass --workspace <name-or-id> "
                "to migrate each workspace into a separate Langfuse project."
            )
        return None

    matched: set[Any] = set()
    needle = workspace_arg.strip().lower()
    for ws in workspaces:
        ws_id = ws.get("id")
        ws_name = str(ws.get("name") or "").strip().lower()
        if str(ws_id).lower() == needle or ws_name == needle:
            matched.add(ws_id)

    if not matched:
        available = ", ".join(
            f"{w.get('name')} ({w.get('id')})" for w in workspaces
        ) or "(none listed)"
        sys.exit(
            f"Error: workspace {workspace_arg!r} not found. Available workspaces: {available}"
        )
    return matched


def main(argv: Optional[list[str]] = None) -> int:
    parser = argparse.ArgumentParser(
        description="Import a PromptLayer account export zip into Langfuse.",
        epilog=(
            "Reads LANGFUSE_SECRET_KEY, LANGFUSE_PUBLIC_KEY (project ID or pk-lf-...), "
            "and LANGFUSE_BASE_URL (default https://cloud.langfuse.com) from the environment."
        ),
    )
    parser.add_argument(
        "export",
        type=Path,
        help="Path to the PromptLayer export .zip file (or extracted folder).",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Parse and validate the export without writing anything to Langfuse.",
    )
    parser.add_argument(
        "--only",
        default=",".join(SECTIONS),
        help="Comma-separated sections to import: prompts,datasets,logs (default: all).",
    )
    parser.add_argument(
        "--workspace",
        help="Import only one PromptLayer workspace (by workspace name or ID).",
    )
    parser.add_argument(
        "--since",
        type=parse_date_arg,
        help="Import request logs from this UTC date/time onward (e.g. 2026-10-01).",
    )
    parser.add_argument(
        "--until",
        type=parse_date_arg,
        help="Import request logs strictly before this UTC date/time.",
    )
    parser.add_argument(
        "--limit",
        type=int,
        help="Import at most this many request logs (useful for a sample run first).",
    )
    parser.add_argument(
        "--all-dataset-versions",
        action="store_true",
        help="Import every version of each dataset instead of only the latest.",
    )
    parser.add_argument(
        "--keep-prod-label",
        action="store_true",
        help="Keep PromptLayer's 'prod' label as 'prod' instead of normalizing to 'production'.",
    )
    parser.add_argument(
        "--preserve-folders",
        action="store_true",
        help="Prefix Langfuse prompt names with their PromptLayer folder path (folder/name).",
    )
    parser.add_argument(
        "--environment",
        default="default",
        help="Langfuse environment name for reingested request logs (default: default).",
    )
    parser.add_argument(
        "--base-url",
        help="Override LANGFUSE_BASE_URL (e.g. https://us.cloud.langfuse.com or self-hosted URL).",
    )
    parser.add_argument(
        "--state-file",
        type=Path,
        default=Path(".promptlayer-to-langfuse-state.json"),
        help="Path to the local resume state file (default: .promptlayer-to-langfuse-state.json).",
    )
    args = parser.parse_args(argv)

    sections = [s.strip() for s in args.only.split(",") if s.strip()]
    unknown = set(sections) - set(SECTIONS)
    if unknown:
        parser.error(f"unknown section(s): {', '.join(sorted(unknown))}")

    export = Export(args.export)
    try:
        manifest = export.manifest()
        report = Report()
        workspace_filter = resolve_workspace_filter(export, args.workspace, report)

        print(
            f"PromptLayer export for {manifest.get('email', 'unknown account')}, "
            f"exported {manifest.get('exported_at_utc', 'at an unknown time')}"
        )
        missing_payloads = (manifest.get("counts") or {}).get(
            "request_log_payloads_missing"
        )
        if missing_payloads:
            print(
                f"  export manifest reports {missing_payloads} request logs without payload files"
            )

        client: Optional[LangfuseHttpClient] = None
        if not args.dry_run:
            secret_key = os.environ.get("LANGFUSE_SECRET_KEY", "").strip()
            public_key = (
                os.environ.get("LANGFUSE_PUBLIC_KEY")
                or os.environ.get("LANGFUSE_PROJECT_ID")
                or ""
            ).strip()
            base_url = (
                args.base_url
                or os.environ.get("LANGFUSE_BASE_URL")
                or os.environ.get("LANGFUSE_HOST")
                or "https://cloud.langfuse.com"
            ).strip()

            if not secret_key or not public_key:
                sys.exit(
                    "Error: set LANGFUSE_SECRET_KEY and LANGFUSE_PUBLIC_KEY "
                    "(your project ID or pk-lf-... key) before running without --dry-run."
                )

            client = LangfuseHttpClient(
                base_url=base_url, secret_key=secret_key, public_key=public_key
            )
            try:
                client.check_auth()
            except Exception as exc:
                sys.exit(
                    f"Error: could not authenticate with Langfuse at {base_url}: {exc}\n"
                    "Check LANGFUSE_SECRET_KEY, LANGFUSE_PUBLIC_KEY, and LANGFUSE_BASE_URL."
                )

        state = StateStore(args.state_file)

        if "prompts" in sections:
            print("Prompts...")
            import_prompts(
                export=export,
                client=client,
                state=state,
                report=report,
                dry_run=args.dry_run,
                workspace_filter=workspace_filter,
                keep_prod_label=args.keep_prod_label,
                preserve_folders=args.preserve_folders,
            )

        if "datasets" in sections:
            print("Datasets...")
            import_datasets(
                export=export,
                client=client,
                report=report,
                dry_run=args.dry_run,
                workspace_filter=workspace_filter,
                all_versions=args.all_dataset_versions,
            )

        if "logs" in sections:
            print("Request logs...")
            import_logs(
                export=export,
                client=client,
                state=state,
                report=report,
                dry_run=args.dry_run,
                workspace_filter=workspace_filter,
                since=args.since,
                until=args.until,
                limit=args.limit,
                environment=args.environment,
            )

        header = (
            "\nDry run (nothing was written). Summary:"
            if args.dry_run
            else "\nImport complete. Summary:"
        )
        print(header)
        if report.counts:
            for label, count in report.counts.items():
                print(f"  {count:>8}  {label}")
        else:
            print("  nothing to import")

        if report.warnings:
            print(f"\n{len(report.warnings)} warning(s) reported above.")
        if not args.dry_run:
            print(f"\nResume state saved to: {args.state_file}")
    finally:
        export.close()

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
