from __future__ import annotations

import argparse
import json
import mimetypes
import sys
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, quote, urlparse

ROOT_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT_DIR))

from backend.agent_platform.confirmation import ConfirmationError
from backend.agent_platform.control import ControlError
from backend.agent_platform.database import DatabaseError
from backend.agent_platform.knowledge import KnowledgeError
from backend.agent_platform.permissions import PermissionError
from backend.agent_platform.registry import ManifestError, public_sites
from backend.agent_platform.run_trace import RunTraceError
from backend.agent_platform.schemas import ConversationRequest, PageContext
from backend.agent_platform.service import PlatformServices


STATIC_DIR = ROOT_DIR / "static"


class AgentPlatformHandler(BaseHTTPRequestHandler):
    services = PlatformServices(ROOT_DIR)

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        if parsed.path == "/api/sites":
            self._json(HTTPStatus.OK, public_sites(self.services.registry.list_sites()))
            return
        if parsed.path == "/api/agent-instances":
            self._agent_instances()
            return
        if parsed.path.startswith("/api/agent-instances/"):
            self._agent_instance_detail(parsed.path.removeprefix("/api/agent-instances/"))
            return
        if parsed.path == "/api/task-runs":
            self._task_runs(parsed.query)
            return
        if parsed.path == "/api/runs":
            self._runs(parsed.query)
            return
        if parsed.path.startswith("/api/runs/"):
            self._run_route(parsed.path.removeprefix("/api/runs/"))
            return
        if parsed.path == "/api/dashboard/summary":
            self._dashboard_summary()
            return
        if parsed.path == "/api/tools":
            self._tools(parsed.query)
            return
        if parsed.path == "/api/knowledge":
            self._knowledge()
            return
        if parsed.path.startswith("/api/knowledge/documents/") and parsed.path.endswith("/download"):
            document_id = parsed.path.removeprefix("/api/knowledge/documents/").removesuffix("/download").strip("/")
            self._download_knowledge_document(document_id)
            return
        if parsed.path == "/api/permissions":
            self._permissions()
            return
        if parsed.path.startswith("/api/database/"):
            self._database_get(parsed.path, parsed.query)
            return
        if parsed.path == "/api/agent-messages":
            self._agent_messages(parsed.query)
            return
        if parsed.path == "/api/site-commands":
            self._site_commands(parsed.query)
            return
        if parsed.path.startswith("/api/sites/"):
            self._site_detail(parsed.path.removeprefix("/api/sites/"))
            return
        if parsed.path == "/api/audit":
            params = parse_qs(parsed.query)
            limit = int(params.get("limit", ["50"])[0])
            self._json(HTTPStatus.OK, self.services.audit_log.tail(limit=limit))
            return
        self._static(parsed.path)

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        if parsed.path == "/api/sites":
            self._register_site()
            return
        if parsed.path == "/api/agent-instances":
            self._create_agent_instance()
            return
        if parsed.path == "/api/boss/plan":
            self._boss_plan()
            return
        if parsed.path == "/api/agent-messages":
            self._create_agent_message()
            return
        if parsed.path == "/api/knowledge/folders":
            self._create_knowledge_folder()
            return
        if parsed.path == "/api/knowledge/documents":
            self._create_knowledge_document()
            return
        if parsed.path.startswith("/api/database/"):
            self._database_post(parsed.path)
            return
        if parsed.path.startswith("/api/agent-instances/") and parsed.path.endswith("/tasks"):
            instance_id = parsed.path.removeprefix("/api/agent-instances/").removesuffix("/tasks").strip("/")
            self._dispatch_agent_task(instance_id)
            return
        if parsed.path == "/api/conversations":
            self._conversation()
            return
        if parsed.path == "/api/action-confirmations":
            self._confirm_action()
            return
        if parsed.path.startswith("/api/site-commands/") and parsed.path.endswith("/complete"):
            command_id = parsed.path.removeprefix("/api/site-commands/").removesuffix("/complete").strip("/")
            self._complete_site_command(command_id)
            return
        if parsed.path == "/api/events":
            self._event()
            return
        self._json(HTTPStatus.NOT_FOUND, {"error": "Not found"})

    def do_PATCH(self) -> None:
        parsed = urlparse(self.path)
        if parsed.path.startswith("/api/sites/") and parsed.path.endswith("/status"):
            site_id = parsed.path.removeprefix("/api/sites/").removesuffix("/status").strip("/")
            self._set_site_status(site_id)
            return
        if parsed.path.startswith("/api/agent-instances/") and parsed.path.endswith("/status"):
            instance_id = parsed.path.removeprefix("/api/agent-instances/").removesuffix("/status").strip("/")
            self._set_agent_instance_status(instance_id)
            return
        if parsed.path.startswith("/api/permissions/roles/") and parsed.path.endswith("/status"):
            role_id = parsed.path.removeprefix("/api/permissions/roles/").removesuffix("/status").strip("/")
            self._set_permission_role_status(role_id)
            return
        if parsed.path.startswith("/api/permissions/") and parsed.path.endswith("/status"):
            permission_id = parsed.path.removeprefix("/api/permissions/").removesuffix("/status").strip("/")
            self._set_permission_status(permission_id)
            return
        self._json(HTTPStatus.NOT_FOUND, {"error": "Not found"})

    def do_OPTIONS(self) -> None:
        self.send_response(HTTPStatus.NO_CONTENT)
        self._send_cors_headers()
        self.end_headers()

    def log_message(self, format: str, *args: object) -> None:
        return

    def _conversation(self) -> None:
        try:
            request = ConversationRequest.from_dict(self._read_json())
            response = self.services.orchestrator.handle(request)
            self._json(HTTPStatus.OK, response.payload)
        except KeyError as exc:
            self._json(HTTPStatus.BAD_REQUEST, {"error": f"Missing field: {exc}"})
        except ManifestError as exc:
            self._json(HTTPStatus.BAD_REQUEST, {"error": str(exc)})
        except json.JSONDecodeError:
            self._json(HTTPStatus.BAD_REQUEST, {"error": "Invalid JSON"})

    def _agent_instances(self) -> None:
        self._json(
            HTTPStatus.OK,
            [item.to_dict() for item in self.services.control.list_instances()],
        )

    def _agent_instance_detail(self, instance_id: str) -> None:
        try:
            instance = self.services.control.get_instance(instance_id)
        except ControlError as exc:
            self._json(HTTPStatus.NOT_FOUND, {"error": str(exc)})
            return
        self._json(HTTPStatus.OK, instance.to_dict())

    def _create_agent_instance(self) -> None:
        try:
            payload = self._read_json()
            instance = self.services.control.create_instance(
                site_id=str(payload.get("site_id", "")),
                operator=str(payload.get("operator", "current-user")),
                control_mode=str(payload.get("control_mode", "sdk")),
                current_page=str(payload.get("current_page", "/")),
            )
        except (ControlError, ManifestError) as exc:
            self._json(HTTPStatus.BAD_REQUEST, {"error": str(exc)})
            return
        except json.JSONDecodeError:
            self._json(HTTPStatus.BAD_REQUEST, {"error": "Invalid JSON"})
            return
        self._json(HTTPStatus.CREATED, instance.to_dict())

    def _set_agent_instance_status(self, instance_id: str) -> None:
        try:
            payload = self._read_json()
            instance = self.services.control.set_status(
                instance_id,
                str(payload.get("status", "")),
            )
        except ControlError as exc:
            self._json(HTTPStatus.BAD_REQUEST, {"error": str(exc)})
            return
        except json.JSONDecodeError:
            self._json(HTTPStatus.BAD_REQUEST, {"error": "Invalid JSON"})
            return
        self._json(HTTPStatus.OK, instance.to_dict())

    def _dispatch_agent_task(self, instance_id: str) -> None:
        try:
            payload = self._read_json()
            run = self.services.control.dispatch_task(
                instance_id=instance_id,
                objective=str(payload.get("objective", "")),
                page_context=PageContext.from_dict(payload.get("page_context", {})),
                user_id=str(payload.get("user_id", "current-user")),
            )
        except (ControlError, ManifestError) as exc:
            self._json(HTTPStatus.BAD_REQUEST, {"error": str(exc)})
            return
        except json.JSONDecodeError:
            self._json(HTTPStatus.BAD_REQUEST, {"error": "Invalid JSON"})
            return
        self._json(HTTPStatus.CREATED, run.to_dict())

    def _task_runs(self, query: str) -> None:
        params = parse_qs(query)
        instance_id = params.get("instance_id", [""])[0] or None
        self._json(
            HTTPStatus.OK,
            [item.to_dict() for item in self.services.control.list_runs(instance_id)],
        )

    def _runs(self, query: str) -> None:
        params = parse_qs(query)
        try:
            runs = self.services.run_trace.list_runs(
                site_id=params.get("site_id", [""])[0],
                status=params.get("status", [""])[0],
                limit=int(params.get("limit", ["50"])[0]),
            )
        except ValueError as exc:
            self._json(HTTPStatus.BAD_REQUEST, {"error": str(exc)})
            return
        self._json(HTTPStatus.OK, [item.to_dict() for item in runs])

    def _run_route(self, route: str) -> None:
        run_id = route.removesuffix("/trace").strip("/")
        try:
            if route.endswith("/trace"):
                self._json(HTTPStatus.OK, self.services.run_trace.get_trace(run_id).to_dict())
                return
            self._json(HTTPStatus.OK, self.services.run_trace.get_run(run_id).to_dict())
        except RunTraceError as exc:
            self._json(HTTPStatus.NOT_FOUND, {"error": str(exc)})

    def _dashboard_summary(self) -> None:
        self._json(HTTPStatus.OK, self.services.run_trace.dashboard_summary().to_dict())

    def _tools(self, query: str) -> None:
        params = parse_qs(query)
        tools = self.services.run_trace.list_tools(site_id=params.get("site_id", [""])[0])
        self._json(HTTPStatus.OK, [item.to_dict() for item in tools])

    def _knowledge(self) -> None:
        self._json(HTTPStatus.OK, self.services.knowledge.get_center())

    def _create_knowledge_folder(self) -> None:
        try:
            payload = self._read_json()
            name = str(payload.get("name", ""))
            center = self.services.knowledge.create_folder(name)
            self.services.audit_log.record("knowledge_folder_created", {"name": name.strip()})
            self._json(
                HTTPStatus.CREATED,
                center,
            )
        except KnowledgeError as exc:
            self._json(HTTPStatus.BAD_REQUEST, {"error": str(exc)})
        except json.JSONDecodeError:
            self._json(HTTPStatus.BAD_REQUEST, {"error": "Invalid JSON"})

    def _create_knowledge_document(self) -> None:
        try:
            payload = self._read_json()
            result = self.services.knowledge.create_document(payload)
        except (KnowledgeError, ValueError) as exc:
            self._json(HTTPStatus.BAD_REQUEST, {"error": str(exc)})
            return
        except json.JSONDecodeError:
            self._json(HTTPStatus.BAD_REQUEST, {"error": "Invalid JSON"})
            return

        self.services.audit_log.record(
            "knowledge_document_uploaded",
            {
                "document_id": result["document"]["id"],
                "name": result["document"]["name"],
                "category": result["document"]["category"],
                "uploader": result["document"]["uploader"],
            },
        )
        self._json(HTTPStatus.CREATED, result)

    def _download_knowledge_document(self, document_id: str) -> None:
        try:
            filename, content = self.services.knowledge.get_document_file(document_id)
        except KnowledgeError as exc:
            self._json(HTTPStatus.NOT_FOUND, {"error": str(exc)})
            return

        content_type = mimetypes.guess_type(filename)[0] or "application/octet-stream"
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(content)))
        self.send_header("Content-Disposition", f"attachment; filename*=UTF-8''{quote(filename, safe='')}")
        self._send_cors_headers()
        self.end_headers()
        self.wfile.write(content)

    def _permissions(self) -> None:
        self._json(HTTPStatus.OK, self.services.permissions.overview())

    def _database_get(self, path: str, query: str) -> None:
        try:
            if path == "/api/database/stats":
                self._json(HTTPStatus.OK, self.services.database.stats())
                return
            if path == "/api/database/connections":
                self._json(HTTPStatus.OK, self.services.database.list_connections())
                return
            if path == "/api/database/sync-logs":
                self._json(HTTPStatus.OK, self.services.database.sync_logs())
                return
            if path == "/api/database/agent-bindings":
                self._json(HTTPStatus.OK, self.services.database.agent_bindings())
                return
            route = path.removeprefix("/api/database/connections/").strip("/")
            parts = route.split("/") if route else []
            if len(parts) == 1 and parts[0]:
                self._json(HTTPStatus.OK, self.services.database.get_connection(parts[0]))
                return
            if len(parts) == 2 and parts[1] == "schema":
                self._json(HTTPStatus.OK, self.services.database.schema(parts[0]))
                return
            if len(parts) == 4 and parts[1] == "tables" and parts[3] == "columns":
                self._json(HTTPStatus.OK, self.services.database.columns(parts[0], parts[2]))
                return
            if len(parts) == 4 and parts[1] == "tables" and parts[3] == "preview":
                params = parse_qs(query)
                limit = int(params.get("limit", ["20"])[0])
                self._json(HTTPStatus.OK, self.services.database.preview(parts[0], parts[2], limit))
                return
        except (DatabaseError, ValueError) as exc:
            self._json(HTTPStatus.BAD_REQUEST, {"error": str(exc)})
            return
        self._json(HTTPStatus.NOT_FOUND, {"error": "Not found"})

    def _database_post(self, path: str) -> None:
        try:
            payload = self._read_json()
            if path == "/api/database/connections":
                self._json(HTTPStatus.CREATED, self.services.database.create_connection(payload))
                return
            if path == "/api/database/connections/test":
                self._json(HTTPStatus.OK, self.services.database.test_connection(payload))
                return
            if path == "/api/database/query":
                self._json(HTTPStatus.OK, self.services.database.query(payload))
                return
            if path == "/api/database/agent-bindings":
                self._json(HTTPStatus.OK, self.services.database.save_agent_bindings(payload))
                return
            if path.startswith("/api/database/connections/") and path.endswith("/sync-schema"):
                connection_id = path.removeprefix("/api/database/connections/").removesuffix("/sync-schema").strip("/")
                self._json(HTTPStatus.OK, self.services.database.sync_schema(connection_id))
                return
        except DatabaseError as exc:
            self._json(HTTPStatus.BAD_REQUEST, {"error": str(exc)})
            return
        except json.JSONDecodeError:
            self._json(HTTPStatus.BAD_REQUEST, {"error": "Invalid JSON"})
            return
        self._json(HTTPStatus.NOT_FOUND, {"error": "Not found"})

    def _set_permission_status(self, permission_id: str) -> None:
        try:
            payload = self._read_json()
            permission = self.services.permissions.set_permission_status(
                permission_id,
                str(payload.get("status", "")),
            )
        except PermissionError as exc:
            self._json(HTTPStatus.BAD_REQUEST, {"error": str(exc)})
            return
        except json.JSONDecodeError:
            self._json(HTTPStatus.BAD_REQUEST, {"error": "Invalid JSON"})
            return
        self._json(HTTPStatus.OK, permission.to_dict())

    def _set_permission_role_status(self, role_id: str) -> None:
        try:
            payload = self._read_json()
            role = self.services.permissions.set_role_status(
                role_id,
                str(payload.get("status", "")),
            )
        except PermissionError as exc:
            self._json(HTTPStatus.BAD_REQUEST, {"error": str(exc)})
            return
        except json.JSONDecodeError:
            self._json(HTTPStatus.BAD_REQUEST, {"error": "Invalid JSON"})
            return
        self._json(HTTPStatus.OK, role.to_dict())

    def _boss_plan(self) -> None:
        try:
            payload = self._read_json()
            plan = self.services.team.build_plan(
                objective=str(payload.get("objective", "")),
                payload=payload,
            )
        except (ManifestError, TypeError) as exc:
            self._json(HTTPStatus.BAD_REQUEST, {"error": str(exc)})
            return
        except json.JSONDecodeError:
            self._json(HTTPStatus.BAD_REQUEST, {"error": "Invalid JSON"})
            return
        self._json(HTTPStatus.OK, plan)

    def _agent_messages(self, query: str) -> None:
        params = parse_qs(query)
        messages = self.services.control.list_agent_messages(
            site_id=params.get("site_id", [""])[0],
            instance_id=params.get("instance_id", [""])[0],
        )
        self._json(HTTPStatus.OK, [item.to_dict() for item in messages])

    def _create_agent_message(self) -> None:
        try:
            payload = self._read_json()
            message = self.services.control.create_agent_message(
                from_instance_id=str(payload.get("from_instance_id", "")),
                from_site_id=str(payload.get("from_site_id", "")),
                to_instance_id=str(payload.get("to_instance_id", "")),
                to_site_id=str(payload.get("to_site_id", "")),
                channel=str(payload.get("channel", "handoff")),
                content=str(payload.get("content", "")),
                payload=dict(payload.get("payload", {})),
            )
        except (ControlError, TypeError) as exc:
            self._json(HTTPStatus.BAD_REQUEST, {"error": str(exc)})
            return
        except json.JSONDecodeError:
            self._json(HTTPStatus.BAD_REQUEST, {"error": "Invalid JSON"})
            return
        self._json(HTTPStatus.CREATED, message.to_dict())

    def _site_commands(self, query: str) -> None:
        params = parse_qs(query)
        try:
            commands = self.services.control.poll_commands(
                site_id=params.get("site_id", [""])[0],
                user_id=params.get("user_id", [""])[0],
                instance_id=params.get("instance_id", [""])[0],
                limit=int(params.get("limit", ["5"])[0]),
            )
        except (ControlError, ValueError) as exc:
            self._json(HTTPStatus.BAD_REQUEST, {"error": str(exc)})
            return
        self._json(HTTPStatus.OK, [item.to_dict() for item in commands])

    def _complete_site_command(self, command_id: str) -> None:
        try:
            payload = self._read_json()
            command = self.services.control.complete_command(
                command_id=command_id,
                status=str(payload.get("status", "completed")),
                result=dict(payload.get("result", {})),
            )
        except ControlError as exc:
            self._json(HTTPStatus.BAD_REQUEST, {"error": str(exc)})
            return
        except (TypeError, json.JSONDecodeError):
            self._json(HTTPStatus.BAD_REQUEST, {"error": "Invalid JSON"})
            return
        self._json(HTTPStatus.OK, command.to_dict())

    def _register_site(self) -> None:
        try:
            site = self.services.registry.register_site(self._read_json())
        except (KeyError, ManifestError, TypeError) as exc:
            self._json(HTTPStatus.BAD_REQUEST, {"error": str(exc)})
            return
        except json.JSONDecodeError:
            self._json(HTTPStatus.BAD_REQUEST, {"error": "Invalid JSON"})
            return

        self.services.audit_log.record(
            "site_registered",
            {"site_id": site.site_id, "owner": site.owner, "status": site.status},
        )
        self._json(HTTPStatus.CREATED, site.to_public_dict())

    def _set_site_status(self, site_id: str) -> None:
        try:
            payload = self._read_json()
            site = self.services.registry.set_status(site_id, str(payload.get("status", "")))
        except ManifestError as exc:
            self._json(HTTPStatus.BAD_REQUEST, {"error": str(exc)})
            return
        except json.JSONDecodeError:
            self._json(HTTPStatus.BAD_REQUEST, {"error": "Invalid JSON"})
            return

        self.services.audit_log.record(
            "site_status_changed",
            {"site_id": site.site_id, "status": site.status},
        )
        self._json(HTTPStatus.OK, site.to_public_dict())

    def _confirm_action(self) -> None:
        try:
            payload = self._read_json()
            item = self.services.confirmations.confirm(
                token=str(payload.get("confirmation_token", "")),
                site_id=str(payload.get("site_id", "")),
                action_id=str(payload.get("action_id", "")),
                conversation_id=str(payload.get("conversation_id", "")),
                user_id=str(payload.get("user_id", "current-user")),
            )
        except ConfirmationError as exc:
            self._json(HTTPStatus.BAD_REQUEST, {"error": str(exc)})
            return
        except json.JSONDecodeError:
            self._json(HTTPStatus.BAD_REQUEST, {"error": "Invalid JSON"})
            return

        entry = self.services.audit_log.record(
            "action_confirmed",
            {
                "site_id": item.site_id,
                "action_id": item.action_id,
                "conversation_id": item.conversation_id,
                "user_id": item.user_id,
            },
        )
        self._json(HTTPStatus.OK, {"status": "confirmed", "audit_event_id": entry["event_id"]})

    def _event(self) -> None:
        try:
            body = self._read_json()
            event_type = str(body.get("event_type", "frontend_event"))
            payload = dict(body.get("payload", {}))
            self._validate_frontend_event(event_type, payload)
            entry = self.services.audit_log.record(event_type, payload)
        except (ConfirmationError, ManifestError) as exc:
            self._json(HTTPStatus.BAD_REQUEST, {"error": str(exc)})
            return
        except json.JSONDecodeError:
            self._json(HTTPStatus.BAD_REQUEST, {"error": "Invalid JSON"})
            return
        self._json(HTTPStatus.CREATED, entry)

    def _validate_frontend_event(self, event_type: str, payload: dict) -> None:
        if event_type != "action_executed":
            return
        site_id = str(payload.get("site_id", ""))
        action_id = str(payload.get("action_id", ""))
        action = self.services.registry.get_action(site_id, action_id)
        if action.requires_confirm:
            self.services.confirmations.require_confirmed(
                token=str(payload.get("confirmation_token", "")),
                site_id=site_id,
                action_id=action_id,
            )

    def _site_detail(self, site_id: str) -> None:
        try:
            site = self.services.registry.get_site(site_id)
        except ManifestError as exc:
            self._json(HTTPStatus.NOT_FOUND, {"error": str(exc)})
            return
        self._json(HTTPStatus.OK, site.to_public_dict())

    def _static(self, request_path: str) -> None:
        path = request_path if request_path != "/" else "/index.html"
        target = (STATIC_DIR / path.lstrip("/")).resolve()
        if not str(target).startswith(str(STATIC_DIR.resolve())):
            self._json(HTTPStatus.FORBIDDEN, {"error": "Forbidden"})
            return
        if not target.exists() or not target.is_file():
            self._json(HTTPStatus.NOT_FOUND, {"error": "Not found"})
            return
        content_type = mimetypes.guess_type(target.name)[0] or "application/octet-stream"
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", content_type)
        self._send_cors_headers()
        self.end_headers()
        self.wfile.write(target.read_bytes())

    def _read_json(self) -> dict:
        length = int(self.headers.get("Content-Length", "0"))
        raw_body = self.rfile.read(length).decode("utf-8")
        return json.loads(raw_body or "{}")

    def _json(self, status: HTTPStatus, payload: object) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self._send_cors_headers()
        self.end_headers()
        self.wfile.write(body)

    def _send_cors_headers(self) -> None:
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")


def run(host: str = "127.0.0.1", port: int = 8080) -> None:
    server = ThreadingHTTPServer((host, port), AgentPlatformHandler)
    print(f"Agent platform running at http://{host}:{port}")
    server.serve_forever()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Run the internal site agent platform.")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", default=8080, type=int)
    args = parser.parse_args()
    run(host=args.host, port=args.port)
