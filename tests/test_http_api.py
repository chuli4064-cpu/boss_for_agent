from __future__ import annotations

import json
import tempfile
import threading
import unittest
from http.server import ThreadingHTTPServer
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from backend.app import AgentPlatformHandler
from backend.agent_platform.database import DatabaseIntegrationService


class HttpApiTestCase(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.temp_dir = tempfile.TemporaryDirectory()
        AgentPlatformHandler.services.database = DatabaseIntegrationService(
            Path(cls.temp_dir.name) / "database-store.json",
            AgentPlatformHandler.services.audit_log,
        )
        cls.server = ThreadingHTTPServer(("127.0.0.1", 0), AgentPlatformHandler)
        cls.port = cls.server.server_address[1]
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls) -> None:
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join(timeout=5)
        cls.temp_dir.cleanup()

    def url(self, path: str) -> str:
        return f"http://127.0.0.1:{self.port}{path}"

    def get_json(self, path: str) -> object:
        with urlopen(self.url(path), timeout=5) as response:
            self.assertEqual(response.status, 200)
            return json.loads(response.read().decode("utf-8"))

    def post_json(self, path: str, payload: dict) -> tuple[int, object]:
        body = json.dumps(payload).encode("utf-8")
        request = Request(
            self.url(path),
            data=body,
            method="POST",
            headers={"Content-Type": "application/json"},
        )
        try:
            with urlopen(request, timeout=5) as response:
                return response.status, json.loads(response.read().decode("utf-8"))
        except HTTPError as exc:
            return exc.code, json.loads(exc.read().decode("utf-8"))

    def patch_json(self, path: str, payload: dict) -> tuple[int, object]:
        body = json.dumps(payload).encode("utf-8")
        request = Request(
            self.url(path),
            data=body,
            method="PATCH",
            headers={"Content-Type": "application/json"},
        )
        try:
            with urlopen(request, timeout=5) as response:
                return response.status, json.loads(response.read().decode("utf-8"))
        except HTTPError as exc:
            return exc.code, json.loads(exc.read().decode("utf-8"))

    def test_high_risk_http_confirmation_flow(self) -> None:
        sites = self.get_json("/api/sites")
        self.assertTrue(any(site["site_id"] == "expense-system" for site in sites))

        status, plan = self.post_json(
            "/api/conversations",
            {
                "site_id": "hr-task-portal",
                "user_id": "tester",
                "message": "发布公告",
                "page_context": {
                    "url": "http://127.0.0.1:8004/",
                    "title": "人事任务台",
                    "path": "/",
                    "visible_fields": {"notice_title": "测试通知", "notice_body": "请全员关注测试安排。"},
                    "permissions": ["hr_task.read", "hr_task.announce"],
                },
            },
        )
        self.assertEqual(status, 200)
        self.assertEqual(plan["type"], "action_request")
        self.assertTrue(plan["confirmation_token"])

        status, _ = self.post_json(
            "/api/events",
            {
                "event_type": "action_executed",
                "payload": {
                    "site_id": "hr-task-portal",
                    "action_id": "publish_notice",
                    "conversation_id": plan["conversation_id"],
                },
            },
        )
        self.assertEqual(status, 400)

        status, confirmed = self.post_json(
            "/api/action-confirmations",
            {
                "site_id": "hr-task-portal",
                "action_id": "publish_notice",
                "conversation_id": plan["conversation_id"],
                "confirmation_token": plan["confirmation_token"],
                "user_id": "tester",
            },
        )
        self.assertEqual(status, 200)
        self.assertEqual(confirmed["status"], "confirmed")

        status, event = self.post_json(
            "/api/events",
            {
                "event_type": "action_executed",
                "payload": {
                    "site_id": "hr-task-portal",
                    "action_id": "publish_notice",
                    "conversation_id": plan["conversation_id"],
                    "confirmation_token": plan["confirmation_token"],
                },
            },
        )
        self.assertEqual(status, 201)
        self.assertEqual(event["event_type"], "action_executed")

    def test_agent_instance_http_control_flow(self) -> None:
        status, instance = self.post_json(
            "/api/agent-instances",
            {
                "site_id": "hr-task-portal",
                "operator": "tester",
                "control_mode": "sdk",
                "current_page": "/",
            },
        )
        self.assertEqual(status, 201)
        self.assertEqual(instance["status"], "idle")

        status, run = self.post_json(
            f"/api/agent-instances/{instance['instance_id']}/tasks",
            {
                "objective": "发布公告",
                "user_id": "tester",
                "page_context": {
                    "url": "http://127.0.0.1:8004/",
                    "title": "人事任务台",
                    "path": "/",
                    "visible_fields": {"notice_title": "测试通知", "notice_body": "请全员关注测试安排。"},
                    "permissions": ["hr_task.read", "hr_task.announce"],
                },
            },
        )
        self.assertEqual(status, 201)
        self.assertEqual(run["status"], "waiting_confirmation")
        self.assertEqual(run["steps"][0]["action_id"], "publish_notice")

        commands = self.get_json("/api/site-commands?site_id=hr-task-portal&user_id=tester")
        self.assertEqual(len(commands), 1)
        self.assertEqual(commands[0]["status"], "dispatched")
        self.assertEqual(commands[0]["payload"]["action"]["action_id"], "publish_notice")

        status, completed = self.post_json(
            f"/api/site-commands/{commands[0]['command_id']}/complete",
            {
                "status": "completed",
                "result": {"message": "页面执行完成"},
            },
        )
        self.assertEqual(status, 200)
        self.assertEqual(completed["status"], "completed")

    def test_boss_plan_http_and_agent_message_flow(self) -> None:
        status, plan = self.post_json(
            "/api/boss/plan",
            {
                "objective": "请资料源专员在8003新建资料集，资料集名称是客户资料，文档名是访谈.txt，资料内容是：客户关注交付周期。然后让人事任务台专员为李雷创建跟进待办。",
                "urls": {
                    "fill-agent-workbench": "http://127.0.0.1:8003/",
                    "hr-task-portal": "http://127.0.0.1:8004/",
                },
            },
        )
        self.assertEqual(status, 200)
        self.assertEqual(plan["type"], "boss_plan")
        self.assertEqual(
            [item["site_id"] for item in plan["assignments"]],
            ["fill-agent-workbench", "hr-task-portal"],
        )

        status, fill_agent = self.post_json(
            "/api/agent-instances",
            {
                "site_id": "fill-agent-workbench",
                "operator": "tester",
                "control_mode": "sdk",
                "current_page": "/",
            },
        )
        self.assertEqual(status, 201)
        status, hr_agent = self.post_json(
            "/api/agent-instances",
            {
                "site_id": "hr-task-portal",
                "operator": "tester",
                "control_mode": "sdk",
                "current_page": "/",
            },
        )
        self.assertEqual(status, 201)

        handoff = plan["handoffs"][0]
        status, message = self.post_json(
            "/api/agent-messages",
            {
                "from_instance_id": fill_agent["instance_id"],
                "from_site_id": handoff["from_site_id"],
                "to_instance_id": hr_agent["instance_id"],
                "to_site_id": handoff["to_site_id"],
                "channel": handoff["channel"],
                "content": handoff["content"],
                "payload": handoff["payload"],
            },
        )
        self.assertEqual(status, 201)
        self.assertEqual(message["to_site_id"], "hr-task-portal")

        messages = self.get_json("/api/agent-messages?site_id=hr-task-portal")
        self.assertTrue(any(item["message_id"] == message["message_id"] for item in messages))

    def test_run_trace_http_endpoints(self) -> None:
        status, instance = self.post_json(
            "/api/agent-instances",
            {
                "site_id": "hr-task-portal",
                "operator": "tester",
                "control_mode": "sdk",
                "current_page": "/",
            },
        )
        self.assertEqual(status, 201)
        status, run = self.post_json(
            f"/api/agent-instances/{instance['instance_id']}/tasks",
            {
                "objective": "创建人事待办",
                "user_id": "tester",
                "page_context": {
                    "url": "http://127.0.0.1:8004/",
                    "title": "人事任务台",
                    "path": "/",
                    "visible_fields": {
                        "employee_name": "李雷",
                        "task_title": "跟进资料包",
                        "source_material": "客户关注交付周期。",
                    },
                    "permissions": ["hr_task.read", "hr_task.write"],
                },
            },
        )
        self.assertEqual(status, 201)
        self.assertEqual(run["status"], "planned")

        runs = self.get_json("/api/runs?site_id=hr-task-portal&status=planned&limit=20")
        self.assertTrue(any(item["run_id"] == run["run_id"] for item in runs))

        detail = self.get_json(f"/api/runs/{run['run_id']}")
        self.assertEqual(detail["run_id"], run["run_id"])
        self.assertEqual(detail["action_ids"], ["create_onboarding_task"])
        self.assertTrue(detail["waiting_for_target"])

        trace = self.get_json(f"/api/runs/{run['run_id']}/trace")
        self.assertEqual(trace["run"]["run_id"], run["run_id"])
        self.assertEqual(trace["tool_invocations"][0]["action_id"], "create_onboarding_task")
        self.assertTrue(
            any(item["message"] == "任务已入队，等待目标网页领取" for item in trace["timeline"])
        )

        dashboard = self.get_json("/api/dashboard/summary")
        self.assertGreaterEqual(dashboard["enabled_sites"], 2)
        self.assertGreaterEqual(dashboard["running_tasks"], 1)
        self.assertIsNone(dashboard["cost_total"])
        self.assertIsNone(dashboard["token_total"])
        self.assertTrue(any(item["title"] == "待执行任务" for item in dashboard["metric_cards"]))
        self.assertTrue(any(item["label"] == "运行中" for item in dashboard["agent_statuses"]))
        self.assertTrue(any(item["label"] == "本地存储使用" for item in dashboard["resource_usage"]))
        self.assertEqual(len(dashboard["task_trend"]["values"]), 7)

        tools = self.get_json("/api/tools?site_id=hr-task-portal")
        self.assertTrue(any(item["action_id"] == "create_onboarding_task" for item in tools))

        with self.assertRaises(HTTPError) as context:
            urlopen(self.url("/api/runs/not-found"), timeout=5)
        self.assertEqual(context.exception.code, 404)

    def test_database_http_metadata_and_sql_guard(self) -> None:
        stats = self.get_json("/api/database/stats")
        self.assertIn("totalConnections", stats)

        status, connection = self.post_json(
            "/api/database/connections",
            {
                "name": "HTTP 测试库",
                "type": "mysql",
                "host": "127.0.0.1",
                "port": 3306,
                "database": "business_db",
                "username": "readonly_user",
                "password": "secret-password",
                "sslEnabled": False,
                "poolSize": 2,
                "timeout": 1,
                "description": "HTTP 测试连接",
            },
        )
        self.assertEqual(status, 201)
        self.assertEqual(connection["name"], "HTTP 测试库")
        self.assertNotIn("password", connection)
        self.assertNotIn("encrypted_password", connection)

        connections = self.get_json("/api/database/connections")
        self.assertTrue(any(item["id"] == connection["id"] for item in connections))

        detail = self.get_json(f"/api/database/connections/{connection['id']}")
        self.assertEqual(detail["username"], "readonly_user")
        self.assertNotIn("password", detail)

        status, error = self.post_json(
            "/api/database/query",
            {
                "connectionId": connection["id"],
                "sql": "DROP TABLE customers",
            },
        )
        self.assertEqual(status, 400)
        self.assertIn("只允许执行 SELECT", error["error"])

        bindings = self.get_json("/api/database/agent-bindings")
        self.assertTrue(any(item["agentId"] == "agent_analysis" for item in bindings))

    def test_knowledge_http_overview(self) -> None:
        overview = self.get_json("/api/knowledge")
        self.assertTrue(any(item["title"] == "资料总数" for item in overview["stats"]))
        self.assertTrue(any(item["name"] == "全部资料" for item in overview["folders"]))
        self.assertTrue(any(item["name"] == "企业介绍手册.pdf" for item in overview["documents"]))
        self.assertTrue(overview["selectedDocumentId"])

    def test_permission_management_http_endpoints(self) -> None:
        overview = self.get_json("/api/permissions")
        self.assertEqual(overview["stats"][0]["title"], "角色总数")
        self.assertEqual(overview["stats"][1]["value"], "42")
        self.assertTrue(any(role["id"] == "super_admin" for role in overview["roles"]))
        self.assertTrue(any(item["id"] == "audit_log_view" for item in overview["permissions"]))
        self.assertIn("super_admin", overview["members"])

        status, permission = self.patch_json(
            "/api/permissions/audit_log_view/status",
            {"status": "disabled"},
        )
        self.assertEqual(status, 200)
        self.assertEqual(permission["status"], "disabled")
        updated = self.get_json("/api/permissions")
        audit_permission = next(item for item in updated["permissions"] if item["id"] == "audit_log_view")
        self.assertEqual(audit_permission["status"], "disabled")

        status, role = self.patch_json(
            "/api/permissions/roles/guest/status",
            {"status": "enabled"},
        )
        self.assertEqual(status, 200)
        self.assertEqual(role["status"], "enabled")

        status, error = self.patch_json(
            "/api/permissions/audit_log_view/status",
            {"status": "archived"},
        )
        self.assertEqual(status, 400)
        self.assertIn("权限状态必须是", error["error"])


if __name__ == "__main__":
    unittest.main()
