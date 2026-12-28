"""Offline importer regressions: python3 -B -m unittest scripts.test_promptlayer_to_langfuse"""

import io
import json
import os
import tempfile
import unittest
import urllib.error
import zipfile
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path
from unittest.mock import patch
from urllib.parse import unquote

from public.scripts import promptlayer_to_langfuse as importer


def version(prompt_id, number, **template):
    return {
        "id": f"{prompt_id}-{number}",
        "prompt_id": prompt_id,
        "number": number,
        "prompt_template": template,
    }


class ImporterTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path = Path(tmp.name) / "export.zip"
        self.state = self.path.with_suffix(".json")
        self.files = {
            "manifest.json": {},
            importer.REGISTRY: [{"id": 1, "workspace_id": 7, "prompt_name": "route"}],
            importer.VERSIONS: [version(1, 1, template="Route {text}")],
            importer.LOGS: [
                {
                    "id": 42,
                    "workspace_id": 7,
                    "prompt_id": 1,
                    "prompt_version_number": 1,
                    "request_start_time": "2026-11-01T00:00:00.123456Z",
                    "request_end_time": "2026-11-01T00:00:01Z",
                    "score": 0,
                }
            ],
            "request-logs/payloads/id:000000000042.json": {
                "function_kwargs": {"prompt": "Route invoice", "temperature": 0},
                "request_response": {"choices": [], "usage": {"prompt_tokens": 9}},
            },
            "request-logs/request_score_v2.json": [
                {
                    "request_id": 42,
                    "name": "quality",
                    "score": 95,
                    "created_at": "2026-11-02",
                }
            ],
        }
        self.prompts = {}
        self.datasets = {}
        self.items = []
        self.spans = []
        self.scores = []
        self.project = "project-1"
        env = patch.dict(
            os.environ,
            {
                "LANGFUSE_PUBLIC_KEY": self.project,
                "LANGFUSE_SECRET_KEY": "test",
                "LANGFUSE_BASE_URL": "https://langfuse.invalid",
            },
            clear=True,
        )
        env.start()
        self.addCleanup(env.stop)
        http = patch("urllib.request.OpenerDirector.open", side_effect=self.respond)
        self.http = http.start()
        self.addCleanup(http.stop)

    def run_cli(self, *args):
        with zipfile.ZipFile(self.path, "w") as archive:
            for name, data in self.files.items():
                archive.writestr(f"export/{name}", json.dumps(data))
        self.output = io.StringIO()
        with redirect_stdout(self.output), redirect_stderr(self.output):
            return importer.main(
                [str(self.path), "--state-file", str(self.state), *args]
            )

    def respond(self, req, timeout):
        """Stub only the HTTP transport. Exercise real serialization, errors and checkpoints."""
        path = unquote(req.selector.split("?")[0]).removeprefix("/api/public/")
        data = json.loads(req.data) if req.data else None
        result = None
        if path == "projects":
            result = {"data": [{"id": self.project}]}
        elif path.startswith("v2/prompts/"):
            result = self.prompts.get(path.removeprefix("v2/prompts/"))
        elif path == "v2/prompts":
            name = data["name"]
            number = self.prompts.get(name, {}).get("version", 0) + 1
            self.prompts[name] = result = {**data, "version": number}
        elif path.startswith("v2/datasets/"):
            result = self.datasets.get(path.removeprefix("v2/datasets/"))
        elif path == "v2/datasets":
            self.assertNotIn(data["name"], self.datasets)
            self.datasets[data["name"]] = result = data
        elif path == "dataset-items":
            self.items.append(data)
            result = {"id": data["id"]}
        elif path == "otel/v1/traces":
            self.assertEqual(req.get_header("X-langfuse-ingestion-version"), "4")
            self.spans.extend(data["resourceSpans"][0]["scopeSpans"][0]["spans"])
            result = {"partialSuccess": {}}
        elif path == "scores":
            (score,) = data
            self.scores.append(score)
            result = {"message": "Accepted"}
            if len(self.scores) == 2:
                # HTTP 207: the server does not identify the rejected score.
                result = {
                    "accepted": 0,
                    "rejected": 1,
                    "errors": [{"message": "rejected"}],
                }
        else:
            self.fail(f"Unexpected request {req.method} {path}")
        if result is None:
            raise urllib.error.HTTPError(
                req.full_url, 404, "Not found", {}, io.BytesIO()
            )
        return io.BytesIO(json.dumps(result).encode())

    def test_offline_preview_and_opt_in_history(self):
        with patch.dict(os.environ, {}, clear=True):
            self.assertEqual(self.run_cli("--dry-run"), 0)
        self.http.assert_not_called()
        self.assertFalse(self.state.exists())
        self.assertEqual(self.run_cli(), 0)
        self.assertEqual(self.prompts["route"]["prompt"], "Route {{text}}")
        self.assertFalse(self.spans or self.scores)
        with self.assertRaises(SystemExit):
            self.run_cli("--limit", "10")

    def test_variables_are_local_to_the_message_or_content_part(self):
        self.files[importer.VERSIONS] = [
            version(
                1,
                1,
                type="chat",
                input_variables=[],
                messages=[
                    {
                        "role": "system",
                        "content": "{% if x %}{{ x }}{% endif %}",
                        "template_format": "jinja2",
                    },
                    {"role": "placeholder", "name": "history"},
                    {
                        "role": "user",
                        "input_variables": ["a"],
                        "content": '{{"key":"{a}"}}',
                    },
                    {
                        "role": "user",
                        "input_variables": ["b"],
                        "content": [
                            {"text": "{b} {c}", "input_variables": ["c"]},
                        ],
                    },
                    {
                        "role": "user",
                        "prompt": {"template": "{d}", "input_variables": ["d"]},
                    },
                ],
            )
        ]
        self.assertEqual(self.run_cli(), 0)
        messages = self.prompts["route"]["prompt"]
        self.assertEqual(messages[0]["content"], "{% if x %}{{ x }}{% endif %}")
        self.assertEqual(messages[1], {"type": "placeholder", "name": "history"})
        self.assertEqual(
            [m["content"] for m in messages[2:]],
            ['{"key":"{{a}}"}', "{{b}} {{c}}", "{{d}}"],
        )

    def test_snippets_and_pins_follow_the_destination_versions(self):
        self.files[importer.SNIPPETS] = [
            {"id": 3, "name": "hello", "content": "Hi {name}"}
        ]
        self.files[importer.REGISTRY].append({"id": 2, "prompt_name": "tone"})
        self.files[importer.VERSIONS] = [
            version(
                1,
                1,
                template="@@@hello@@@ @@@tone@version_number:2@@@ @@@tone@label:prod@@@ @@@tone@version_number:1@@@",
            ),
            {**version(2, 1, template="Archived"), "archived": True},
            version(2, 2, template="Be kind"),
        ]
        self.files["prompts/prompt_labels.json"] = [
            {"name": "prod", "prompt_version_id": "2-2"}
        ]
        self.assertEqual(self.run_cli(), 0)
        self.assertEqual(self.prompts["hello"]["prompt"], "Hi {{name}}")
        self.assertEqual(self.prompts["tone"]["labels"], ["production"])
        self.assertEqual(
            self.prompts["route"]["prompt"],
            "@@@langfusePrompt:name=hello|label=latest@@@ @@@langfusePrompt:name=tone|version=1@@@ "
            "@@@langfusePrompt:name=tone|label=production@@@ @@@tone@version_number:1@@@",
        )
        self.assertIn("unresolved snippet", self.output.getvalue())

    def test_workspace_and_project_are_explicit_on_resume(self):
        self.files["identity/workspaces.json"] = [
            {"id": 7, "name": "Production"},
            {"id": 8, "name": "Other"},
        ]
        self.files[importer.REGISTRY].append(
            {"id": 2, "workspace_id": 8, "prompt_name": "route"}
        )
        self.files[importer.VERSIONS].append(version(2, 1, template="Other"))
        self.assertEqual(self.run_cli(), 1)
        self.http.assert_not_called()
        self.assertEqual(self.run_cli("--workspace", "Production"), 0)
        self.assertEqual(self.run_cli("--workspace", "8"), 1)
        self.project = os.environ["LANGFUSE_PUBLIC_KEY"] = "project-2"
        self.assertEqual(self.run_cli("--workspace", "7"), 1)
        self.assertIn("different workspace or Langfuse project", self.output.getvalue())
        self.assertEqual(self.prompts["route"]["version"], 1)

    def test_folder_name_collisions_and_log_links(self):
        self.files["prompts/folders.json"] = [
            {"id": 1, "location": "/a/"},
            {"id": 2, "location": "/b/"},
        ]
        self.files[importer.REGISTRY] = [
            {"prompt_name": "route", "folder_id": i, "id": i, "workspace_id": 7}
            for i in (1, 2)
        ]
        self.files[importer.VERSIONS].append(version(2, 1, template="Second"))
        self.files[importer.LOGS].append(
            {
                "id": 43,
                "workspace_id": 7,
                "prompt_id": 2,
                "prompt_version_number": 1,
                "created_at": "2026-11-02",
            }
        )
        self.assertEqual(self.run_cli(), 1)
        self.assertFalse(self.prompts)
        self.assertEqual(self.run_cli("--preserve-folders"), 0)
        self.assertEqual(set(self.prompts), {"a/route", "b/route"})
        self.files["request-logs/request_score_v2.json"] = []
        self.assertEqual(self.run_cli("--only", "logs"), 0)
        self.assertEqual(
            [
                attributes(span)["langfuse.observation.prompt.name"]
                for span in self.spans
            ],
            ["a/route", "b/route"],
        )

    def test_dataset_upserts_keep_targets_out_of_inputs(self):
        self.files[importer.GROUPS] = [{"id": 1, "name": "cases", "workspace_id": 7}]
        self.files["datasets/datasets.json"] = [
            {"id": i, "dataset_group_id": 1, "version_number": i} for i in (1, 2)
        ]
        self.files["datasets/dataset_rows.json"] = [
            {"dataset_id": 1, "id": 11, "variables": {"text": "old"}},
            {
                "dataset_id": 2,
                "id": 22,
                "variables": {"text": "invoice", "expected_output": "billing"},
            },
        ]
        self.assertEqual(self.run_cli(), 0)
        self.assertEqual(self.items[0]["input"], {"text": "invoice"})
        self.assertEqual(self.items[0]["expectedOutput"], "billing")
        self.assertEqual(self.run_cli("--all-dataset-versions"), 0)
        self.assertEqual(set(self.datasets), {"cases", "cases (v1)"})
        self.assertEqual(self.items[0], self.items[2])
        self.assertEqual(self.prompts["route"]["version"], 1)

    def test_retry_only_rejected_scores_even_after_the_last_batch(self):
        args = ("--only", "logs", "--since", "2026-11-01", "--until", "2026-11-02")
        self.assertEqual(self.run_cli(*args), 1)
        self.assertEqual(len(json.loads(self.state.read_text())["scores"]), 1)
        self.assertEqual(self.run_cli(*args), 0)
        self.assertEqual(self.run_cli(*args), 0)
        self.assertEqual(len(self.spans), 1)
        span = self.spans[0]
        self.assertEqual(span["startTimeUnixNano"], "1793491200123456000")
        self.assertEqual(
            json.loads(attributes(span)["langfuse.observation.input"]),
            {"prompt": "Route invoice"},
        )
        self.assertEqual([s["value"] for s in self.scores], [0, 95, 95])
        self.assertEqual(self.scores[1], self.scores[2])
        self.assertEqual(self.scores[0]["timestamp"], "2026-11-01T00:00:01Z")
        self.assertEqual(self.scores[1]["timestamp"], "2026-11-02T00:00:00Z")
        self.assertEqual(self.scores[1]["observationId"], span["spanId"])

    def test_score_recovery_after_interrupt_between_span_and_score(self):
        with (
            patch.object(
                importer.LangfuseHttpClient, "send_score", side_effect=KeyboardInterrupt
            ),
            self.assertRaises(KeyboardInterrupt),
        ):
            self.run_cli("--only", "logs")
        self.assertEqual(self.run_cli("--only", "logs", "--limit", "0"), 1)
        self.assertEqual(self.run_cli("--only", "logs", "--limit", "0"), 0)
        self.assertEqual(len(self.spans), 1)
        self.assertEqual([s["value"] for s in self.scores], [0, 95, 95])

    def test_recover_written_prompt_when_response_is_lost(self):
        def drop_reply(req, timeout):
            response = self.respond(req, timeout)
            if req.method == "POST":
                raise urllib.error.URLError("connection reset")
            return response

        self.http.side_effect = drop_reply
        self.assertEqual(self.run_cli(), 1)
        self.http.side_effect = self.respond
        self.assertEqual(self.run_cli(), 0)
        self.assertEqual(self.prompts["route"]["version"], 1)
        saved = json.loads(self.state.read_text())["prompts"]["1-1"]
        self.assertEqual(saved, {"name": "route", "version": 1})

    def test_no_blind_retries_after_ambiguous_post_failures(self):
        client = importer.LangfuseHttpClient(
            "https://langfuse.invalid", "test", "project-1"
        )
        for path in ("/api/public/otel/v1/traces", "/api/public/v2/prompts"):
            for error in (
                urllib.error.URLError("timeout"),
                urllib.error.HTTPError(path, 502, "Bad gateway", {}, io.BytesIO()),
            ):
                self.http.reset_mock()
                self.http.side_effect = error
                with self.assertRaises(RuntimeError):
                    client.request("POST", path, {})
                self.http.assert_called_once()


def attributes(span):
    return {a["key"]: next(iter(a["value"].values())) for a in span["attributes"]}
