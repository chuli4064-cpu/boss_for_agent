from __future__ import annotations

import argparse
import base64
import importlib.util
import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from backend.agent_platform.audit import AuditLogService
from backend.agent_platform.confirmation import ConfirmationError, ConfirmationService
from backend.agent_platform.control import AgentControlService, ControlError
from backend.agent_platform.database import DatabaseError, DatabaseIntegrationService
from backend.agent_platform.knowledge import KnowledgeError, KnowledgeService
from backend.agent_platform.model_gateway import AgentScopeModelGateway, RuleBasedModelGateway
from backend.agent_platform.orchestrator import AgentOrchestrator
from backend.agent_platform.policy import PolicyService
from backend.agent_platform.registry import ActionRegistry, ManifestError
from backend.agent_platform.run_trace import RunTraceService
from backend.agent_platform.schemas import ConversationRequest, SiteAgent
from backend.agent_platform.team import AgentTeamCoordinator
from scripts.probe_agentscope_fit import build_external_tool_specs
from scripts.scaffold_site_agent import build_manifest


ROOT_DIR = Path(__file__).resolve().parents[1]


class PlatformTestCase(unittest.TestCase):
    def setUp(self) -> None:
        self.registry = ActionRegistry(ROOT_DIR / "data" / "manifests")
        self.temp_dir = tempfile.TemporaryDirectory()
        self.audit = AuditLogService(Path(self.temp_dir.name) / "audit.jsonl")
        self.confirmations = ConfirmationService()
        self.orchestrator = AgentOrchestrator(
            registry=self.registry,
            policy=PolicyService(),
            model_gateway=RuleBasedModelGateway(),
            audit_log=self.audit,
            confirmations=self.confirmations,
        )

    def tearDown(self) -> None:
        self.temp_dir.cleanup()

    def request(self, message: str, permissions: list[str]) -> ConversationRequest:
        return ConversationRequest.from_dict(
            {
                "site_id": "expense-system",
                "message": message,
                "user_id": "tester",
                "page_context": {
                    "url": "http://127.0.0.1:8080/",
                    "title": "报销系统",
                    "path": "/",
                    "visible_fields": {"amount": "1200", "category": "差旅"},
                    "permissions": permissions,
                    "business_object_id": "EXP-1",
                },
            }
        )

    def hr_request(
        self,
        message: str,
        permissions: list[str],
        visible_fields: dict[str, str] | None = None,
    ) -> ConversationRequest:
        return ConversationRequest.from_dict(
            {
                "site_id": "hr-task-portal",
                "message": message,
                "user_id": "tester",
                "page_context": {
                    "url": "http://127.0.0.1:8004/",
                    "title": "人事任务台",
                    "path": "/",
                    "visible_fields": visible_fields or {},
                    "permissions": permissions,
                },
            }
        )

    def test_manifest_loads(self) -> None:
        site = self.registry.get_site("expense-system")
        self.assertEqual(site.status, "disabled")
        self.assertEqual(len(site.actions), 3)

    def test_high_risk_submit_requires_confirmation(self) -> None:
        response = self.orchestrator.handle(
            self.hr_request(
                "发布公告",
                ["hr_task.read", "hr_task.announce"],
                {"notice_title": "测试通知", "notice_body": "请全员关注测试安排。"},
            )
        ).payload
        self.assertEqual(response["type"], "action_request")
        self.assertEqual(response["action"]["action_id"], "publish_notice")
        self.assertTrue(response["requires_confirm"])
        self.assertTrue(response["confirmation_token"])
        self.assertIn("确认执行", response["confirm_text"])

    def test_confirmation_token_must_match_action(self) -> None:
        response = self.orchestrator.handle(
            self.hr_request(
                "发布公告",
                ["hr_task.read", "hr_task.announce"],
                {"notice_title": "测试通知", "notice_body": "请全员关注测试安排。"},
            )
        ).payload
        with self.assertRaises(ConfirmationError):
            self.confirmations.require_confirmed(
                token=response["confirmation_token"],
                site_id="hr-task-portal",
                action_id="publish_notice",
            )

        self.confirmations.confirm(
            token=response["confirmation_token"],
            site_id="hr-task-portal",
            action_id="publish_notice",
            conversation_id=response["conversation_id"],
            user_id="tester",
        )
        self.confirmations.require_confirmed(
            token=response["confirmation_token"],
            site_id="hr-task-portal",
            action_id="publish_notice",
        )

    def test_missing_permission_denies_action(self) -> None:
        response = self.orchestrator.handle(
            self.hr_request(
                "发布公告",
                ["hr_task.read"],
                {"notice_title": "测试通知", "notice_body": "请全员关注测试安排。"},
            )
        ).payload
        self.assertEqual(response["type"], "assistant_message")
        self.assertEqual(response["severity"], "error")
        self.assertIn("缺少权限", response["message"])

    def test_unknown_goal_does_not_escape_manifest(self) -> None:
        response = self.orchestrator.handle(
            self.hr_request(
                "帮我打开合同系统并删除合同",
                ["hr_task.read", "hr_task.write", "hr_task.announce"],
            )
        ).payload
        self.assertEqual(response["type"], "assistant_message")
        self.assertIn("没有匹配", response["message"])

    def test_high_risk_action_without_confirm_is_invalid(self) -> None:
        manifest_path = ROOT_DIR / "data" / "manifests" / "expense-system.json"
        payload = json.loads(manifest_path.read_text(encoding="utf-8"))
        payload["actions"][2]["requires_confirm"] = False
        site = SiteAgent.from_dict(payload)
        with self.assertRaises(ManifestError):
            ActionRegistry.validate_site(site)

    def test_scaffold_generates_disabled_manifest(self) -> None:
        args = argparse.Namespace(
            site_id="hr portal",
            name="人事系统助手",
            base_url="https://hr.company.com",
            owner="人事系统组",
            description="人事内部网站智能体",
        )
        manifest = build_manifest(args)
        self.assertEqual(manifest["site_id"], "hr-portal")
        self.assertEqual(manifest["status"], "disabled")
        self.assertTrue(manifest["actions"][1]["requires_confirm"])

    def test_registry_register_and_toggle_site(self) -> None:
        manifest_dir = Path(self.temp_dir.name) / "manifests"
        registry = ActionRegistry(manifest_dir)
        args = argparse.Namespace(
            site_id="it portal",
            name="IT 系统助手",
            base_url="https://it.company.com",
            owner="IT 系统组",
            description="IT 内部网站智能体",
        )
        site = registry.register_site(build_manifest(args))
        self.assertEqual(site.status, "disabled")
        self.assertTrue((manifest_dir / "it-portal.json").exists())

        updated = registry.set_status("it-portal", "enabled")
        self.assertEqual(updated.status, "enabled")

    def test_agent_instance_dispatches_task_run(self) -> None:
        control = AgentControlService(
            registry=self.registry,
            orchestrator=self.orchestrator,
            audit_log=self.audit,
        )
        instance = control.create_instance(
            site_id="hr-task-portal",
            operator="tester",
            current_page="/",
        )
        run = control.dispatch_task(
            instance_id=instance.instance_id,
            objective="发布公告",
            page_context=self.hr_request(
                "unused",
                ["hr_task.read", "hr_task.announce"],
                {"notice_title": "测试通知", "notice_body": "请全员关注测试安排。"},
            ).page_context,
            user_id="tester",
        )
        self.assertEqual(run.status, "waiting_confirmation")
        self.assertEqual(run.steps[0]["action_id"], "publish_notice")
        self.assertEqual(control.get_instance(instance.instance_id).status, "running")

        commands = control.poll_commands("hr-task-portal", user_id="tester")
        self.assertEqual(len(commands), 1)
        self.assertEqual(commands[0].status, "dispatched")
        self.assertEqual(commands[0].payload["action"]["action_id"], "publish_notice")

        completed = control.complete_command(
            commands[0].command_id,
            "completed",
            {"message": "页面执行完成"},
        )
        self.assertEqual(completed.status, "completed")
        self.assertEqual(control.list_runs(instance.instance_id)[0].status, "completed")
        self.assertEqual(control.get_instance(instance.instance_id).status, "idle")

        paused = control.set_status(instance.instance_id, "paused")
        self.assertEqual(paused.status, "paused")

    def test_run_trace_service_aggregates_real_backend_state(self) -> None:
        control = AgentControlService(
            registry=self.registry,
            orchestrator=self.orchestrator,
            audit_log=self.audit,
        )
        run_trace = RunTraceService(self.registry, control, self.audit)
        fill_agent = control.create_instance("fill-agent-workbench", "tester")
        hr_agent = control.create_instance("hr-task-portal", "tester")
        control.create_agent_message(
            from_instance_id=fill_agent.instance_id,
            from_site_id=fill_agent.site_id,
            to_instance_id=hr_agent.instance_id,
            to_site_id=hr_agent.site_id,
            channel="material_packet",
            content="资料包已准备，请创建人事待办。",
            payload={"employee_name": "李雷"},
        )
        run = control.dispatch_task(
            instance_id=hr_agent.instance_id,
            objective="创建人事待办",
            page_context=self.hr_request(
                "unused",
                ["hr_task.read", "hr_task.write"],
                {
                    "employee_name": "李雷",
                    "task_title": "跟进资料包",
                    "source_material": "客户关注交付周期。",
                },
            ).page_context,
            user_id="tester",
        )
        self.audit.record(
            "action_executed",
            {
                "site_id": "hr-task-portal",
                "action_id": "create_onboarding_task",
                "duration_ms": 321,
            },
        )

        runs = run_trace.list_runs(site_id="hr-task-portal", status="planned", limit=5)
        self.assertEqual(runs[0].run_id, run.run_id)
        self.assertTrue(runs[0].waiting_for_target)

        detail = run_trace.get_run(run.run_id).to_dict()
        self.assertEqual(detail["action_ids"], ["create_onboarding_task"])
        self.assertEqual(detail["execution_result"], {})

        trace = run_trace.get_trace(run.run_id).to_dict()
        self.assertTrue(
            any(item["message"] == "任务已入队，等待目标网页领取" for item in trace["timeline"])
        )
        self.assertEqual(trace["tool_invocations"][0]["action_id"], "create_onboarding_task")
        self.assertEqual(trace["tool_invocations"][0]["duration_ms"], 321)
        self.assertEqual(trace["handoffs"][0]["to_site_id"], "hr-task-portal")

        tools = run_trace.list_tools(site_id="hr-task-portal")
        self.assertTrue(any(item.action_id == "create_onboarding_task" for item in tools))

        commands = control.poll_commands("hr-task-portal", user_id="tester")
        control.complete_command(
            commands[0].command_id,
            "completed",
            {"message": "页面执行完成"},
        )
        summary = run_trace.dashboard_summary().to_dict()
        self.assertEqual(summary["enabled_sites"], 2)
        self.assertEqual(summary["completed_runs"], 1)
        self.assertEqual(summary["success_rate"], 1.0)
        self.assertIsNone(summary["cost_total"])
        self.assertIsNone(summary["token_total"])
        self.assertTrue(any(item["title"] == "任务成功率" for item in summary["metric_cards"]))
        self.assertTrue(any(item["label"] == "待命" for item in summary["agent_statuses"]))
        self.assertTrue(any(item["title"] == "动作执行审计" for item in summary["recent_activity_cards"]))
        self.assertTrue(any(item["label"] == "活跃实例占比" for item in summary["resource_usage"]))
        self.assertEqual(len(summary["task_trend"]["values"]), 7)

    def test_stopped_agent_instance_rejects_new_task(self) -> None:
        control = AgentControlService(
            registry=self.registry,
            orchestrator=self.orchestrator,
            audit_log=self.audit,
        )
        instance = control.create_instance("hr-task-portal", "tester")
        control.set_status(instance.instance_id, "stopped")
        with self.assertRaises(ControlError):
            control.dispatch_task(
                instance_id=instance.instance_id,
                objective="查看人事任务",
                page_context=self.hr_request("unused", ["hr_task.read"]).page_context,
                user_id="tester",
            )

    def test_agentscope_external_tool_specs_keep_manifest_boundaries(self) -> None:
        site = self.registry.get_site("fill-agent-workbench")
        specs = build_external_tool_specs(site)
        by_action = {
            spec["dispatch_payload"]["action_id"]: spec
            for spec in specs
        }

        self.assertIn("open_guide_workspace", by_action)
        self.assertTrue(by_action["open_guide_workspace"]["is_external_tool"])
        self.assertTrue(by_action["open_guide_workspace"]["is_read_only"])
        self.assertEqual(
            by_action["open_guide_workspace"]["permission"]["recommended_behavior"],
            "ALLOW_AFTER_POLICY",
        )

        self.assertIn("start_fill_task", by_action)
        self.assertFalse(by_action["start_fill_task"]["is_read_only"])
        self.assertEqual(
            by_action["start_fill_task"]["permission"]["recommended_behavior"],
            "ASK",
        )
        if importlib.util.find_spec("agentscope"):
            self.assertEqual(
                by_action["open_guide_workspace"]["agentscope_permission"]["behavior"],
                "allow",
            )
            self.assertEqual(
                by_action["start_fill_task"]["agentscope_permission"]["behavior"],
                "ask",
            )

    @unittest.skipIf(
        importlib.util.find_spec("agentscope") is None,
        "agentscope is not installed",
    )
    def test_agentscope_model_gateway_matches_manifest_action(self) -> None:
        site = self.registry.get_site("fill-agent-workbench")
        gateway = AgentScopeModelGateway()
        context = ConversationRequest.from_dict(
            {
                "site_id": "fill-agent-workbench",
                "message": "打开资料整理",
                "user_id": "tester",
                "page_context": {
                    "url": "http://127.0.0.1:8003/",
                    "title": "资料源智能工作台",
                    "path": "/",
                    "visible_fields": {},
                    "permissions": ["fill_agent.navigate"],
                },
            }
        ).page_context
        intent = gateway.match_intent("打开资料整理", context, site.actions)
        self.assertEqual(intent.action_id, "open_guide_workspace")
        self.assertIn("AgentScope 2.0.1 external tool", intent.reason)

    def test_material_transfer_action_keeps_source_page_inputs(self) -> None:
        site = self.registry.get_site("fill-agent-workbench")
        context = ConversationRequest.from_dict(
            {
                "site_id": "fill-agent-workbench",
                "message": "创建资料集并传入资料",
                "user_id": "tester",
                "page_context": {
                    "url": "http://127.0.0.1:8000/",
                    "title": "资料传入控制台",
                    "path": "/",
                    "visible_fields": {
                        "name": "8000测试资料集",
                        "document_name": "8000资料.txt",
                        "content": "这是从8000传入8003的资料内容。",
                    },
                    "permissions": ["fill_agent.write", "fill_agent.upload"],
                },
            }
        ).page_context
        intent = RuleBasedModelGateway().match_intent(
            "创建资料集并传入资料",
            context,
            site.actions,
        )
        self.assertEqual(intent.action_id, "create_notebook_with_material")
        self.assertEqual(intent.extracted_inputs["name"], "8000测试资料集")
        self.assertEqual(intent.extracted_inputs["document_name"], "8000资料.txt")
        self.assertEqual(intent.extracted_inputs["content"], "这是从8000传入8003的资料内容。")

    def test_material_transfer_action_extracts_natural_language_inputs(self) -> None:
        site = self.registry.get_site("fill-agent-workbench")
        message = (
            "帮我在8003新建一个资料集，资料集名称是客户资料，"
            "文档名是访谈.txt，资料内容是：客户关注交付周期。"
        )
        context = ConversationRequest.from_dict(
            {
                "site_id": "fill-agent-workbench",
                "message": message,
                "user_id": "tester",
                "page_context": {
                    "url": "http://127.0.0.1:8000/",
                    "title": "8000 自然语言调度台",
                    "path": "/",
                    "visible_fields": {},
                    "permissions": ["fill_agent.write", "fill_agent.upload"],
                },
            }
        ).page_context
        intent = RuleBasedModelGateway().match_intent(message, context, site.actions)
        self.assertEqual(intent.action_id, "create_notebook_with_material")
        self.assertEqual(intent.extracted_inputs["name"], "客户资料")
        self.assertEqual(intent.extracted_inputs["document_name"], "访谈.txt")
        self.assertEqual(intent.extracted_inputs["content"], "客户关注交付周期。")

    def test_hr_task_portal_manifest_loads(self) -> None:
        site = self.registry.get_site("hr-task-portal")
        self.assertEqual(site.status, "enabled")
        self.assertEqual(site.version, "0.1.0")
        self.assertIn("为指定员工创建待办", site.capabilities)
        self.assertEqual(len(site.actions), 4)

    def test_hr_task_action_extracts_natural_language_inputs(self) -> None:
        site = self.registry.get_site("hr-task-portal")
        message = "请人事专员给李雷创建一个待办，待办标题是跟进资料包，资料内容是：客户关注交付周期。"
        context = ConversationRequest.from_dict(
            {
                "site_id": "hr-task-portal",
                "message": message,
                "user_id": "tester",
                "page_context": {
                    "url": "http://127.0.0.1:8004/",
                    "title": "人事任务台",
                    "path": "/",
                    "visible_fields": {},
                    "permissions": ["hr_task.read", "hr_task.write"],
                },
            }
        ).page_context
        intent = RuleBasedModelGateway().match_intent(message, context, site.actions)
        self.assertEqual(intent.action_id, "create_onboarding_task")
        self.assertEqual(intent.extracted_inputs["employee_name"], "李雷")
        self.assertEqual(intent.extracted_inputs["task_title"], "跟进资料包")
        self.assertEqual(intent.extracted_inputs["source_material"], "客户关注交付周期。")

    def test_agent_message_records_handoff(self) -> None:
        control = AgentControlService(self.registry, self.orchestrator, self.audit)
        fill_agent = control.create_instance("fill-agent-workbench", "tester")
        hr_agent = control.create_instance("hr-task-portal", "tester")
        message = control.create_agent_message(
            from_instance_id=fill_agent.instance_id,
            from_site_id=fill_agent.site_id,
            to_instance_id=hr_agent.instance_id,
            to_site_id=hr_agent.site_id,
            channel="material_packet",
            content="资料包已准备，请创建人事待办。",
            payload={"notebook_name": "客户资料", "employee_name": "李雷"},
        )
        messages = control.list_agent_messages(site_id="hr-task-portal")
        self.assertEqual(messages[0].message_id, message.message_id)
        self.assertEqual(messages[0].payload["employee_name"], "李雷")

    def test_database_service_masks_preview_and_rejects_write_sql(self) -> None:
        service = DatabaseIntegrationService(Path(self.temp_dir.name) / "database-store.json", self.audit)
        connection = service.create_connection(
            {
                "name": "测试业务库",
                "type": "mysql",
                "host": "127.0.0.1",
                "port": 3306,
                "database": "business_db",
                "username": "readonly_user",
                "password": "secret-password",
                "sslEnabled": False,
                "poolSize": 2,
                "timeout": 1,
                "description": "测试连接",
            }
        )
        self.assertNotIn("password", connection)
        self.assertNotIn("encrypted_password", connection)

        store = service._read_store()
        store["tables"].append(
            {
                "connectionId": connection["id"],
                "tableName": "customers",
                "comment": "客户表",
                "rowCount": 2,
                "fieldCount": 3,
                "primaryKey": "customer_id",
                "lastSyncAt": "2026-06-18T00:00:00+00:00",
                "agentAccess": "allowed",
                "sensitiveLevel": "medium",
            }
        )
        store["columns"].extend(
            [
                {
                    "connectionId": connection["id"],
                    "tableName": "customers",
                    "name": "customer_id",
                    "type": "bigint",
                    "comment": "客户ID",
                    "isPrimaryKey": True,
                    "isIndexed": True,
                    "isSensitive": False,
                    "isMasked": False,
                    "queryable": True,
                },
                {
                    "connectionId": connection["id"],
                    "tableName": "customers",
                    "name": "phone",
                    "type": "varchar",
                    "comment": "手机号",
                    "isPrimaryKey": False,
                    "isIndexed": False,
                    "isSensitive": True,
                    "isMasked": True,
                    "queryable": True,
                },
            ]
        )
        service._write_store(store)

        service._execute_select = lambda config, sql, params=None: [  # type: ignore[method-assign]
            {"customer_id": 10001, "phone": "13812345678"}
        ]
        preview = service.preview(connection["id"], "customers")
        self.assertEqual(preview["rows"][0]["phone"], "138****5678")
        with self.assertRaises(DatabaseError):
            service.query({"connectionId": connection["id"], "sql": "DELETE FROM customers"})

    def test_database_service_bootstraps_postgres_url_without_duplicates(self) -> None:
        service = DatabaseIntegrationService(Path(self.temp_dir.name) / "database-env-store.json", self.audit)
        with patch.dict(
            os.environ,
            {
                "FILL_AGENT_DATABASE_URL": "postgresql://readonly:secret@localhost:5432/aagent_center?sslmode=disable",
                "FILL_AGENT_DATABASE_NAME": "本地 PostgreSQL",
            },
            clear=False,
        ):
            first = service.bootstrap_from_environment()
            second = service.bootstrap_from_environment()

        self.assertIsNotNone(first)
        self.assertIsNotNone(second)
        assert first is not None
        assert second is not None
        self.assertEqual(first["id"], second["id"])
        self.assertEqual(first["type"], "postgresql")
        self.assertEqual(first["database"], "aagent_center")
        self.assertEqual(first["username"], "readonly")
        self.assertNotIn("password", first)
        self.assertNotIn("encrypted_password", first)
        self.assertEqual(len(service._read_store()["connections"]), 1)

    def test_boss_plan_routes_to_two_agents_with_handoff(self) -> None:
        coordinator = AgentTeamCoordinator(ROOT_DIR, self.registry)
        plan = coordinator.build_plan(
            "请资料源专员在8003新建资料集，资料集名称是客户资料，文档名是访谈.txt，资料内容是：客户关注交付周期。然后让人事任务台专员为李雷创建跟进待办。",
            {
                "urls": {
                    "fill-agent-workbench": "http://127.0.0.1:8003/",
                    "hr-task-portal": "http://127.0.0.1:8004/",
                }
            },
        )
        self.assertEqual(plan["type"], "boss_plan")
        self.assertEqual(
            [item["site_id"] for item in plan["assignments"]],
            ["fill-agent-workbench", "hr-task-portal"],
        )
        self.assertEqual(plan["handoffs"][0]["from_site_id"], "fill-agent-workbench")
        self.assertEqual(plan["handoffs"][0]["to_site_id"], "hr-task-portal")
        self.assertEqual(
            plan["assignments"][1]["page_context"]["visible_fields"]["employee_name"],
            "李雷",
        )
        self.assertEqual(
            plan["assignments"][0]["page_context"]["visible_fields"]["content"],
            "客户关注交付周期。",
        )
        self.assertEqual(
            plan["handoffs"][0]["payload"]["content"],
            "客户关注交付周期。",
        )

    def test_knowledge_service_persists_folder_upload_and_download(self) -> None:
        service = KnowledgeService(
            store_path=Path(self.temp_dir.name) / "knowledge-store.json",
            files_dir=Path(self.temp_dir.name) / "knowledge-files",
        )
        center = service.get_center()
        self.assertEqual(center["documents"][0]["name"], "企业介绍手册.pdf")

        updated = service.create_folder("研发规范")
        self.assertTrue(any(folder["name"] == "研发规范" for folder in updated["folders"]))

        result = service.create_document(
            {
                "name": "测试资料.pdf",
                "category": "研发规范",
                "uploader": "tester",
                "size_bytes": 4,
                "content_base64": base64.b64encode(b"demo").decode("ascii"),
            }
        )
        document = result["document"]
        self.assertEqual(document["category"], "研发规范")
        self.assertEqual(document["status"], "未索引")
        self.assertTrue((Path(self.temp_dir.name) / "knowledge-files" / document["storagePath"]).exists())

        filename, content = service.get_document_file(document["id"])
        self.assertEqual(filename, "测试资料.pdf")
        self.assertEqual(content, b"demo")

        with self.assertRaises(KnowledgeError):
            service.create_document({"name": "不支持.txt"})


if __name__ == "__main__":
    unittest.main()
