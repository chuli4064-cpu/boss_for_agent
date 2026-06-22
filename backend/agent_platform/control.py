from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any, Literal
from uuid import uuid4

from .audit import AuditLogService
from .orchestrator import AgentOrchestrator
from .registry import ActionRegistry, ManifestError
from .schemas import ConversationRequest, PageContext


InstanceStatus = Literal["idle", "running", "paused", "takeover", "stopped"]
RunStatus = Literal["planned", "waiting_confirmation", "completed", "failed", "cancelled"]
CommandStatus = Literal["queued", "dispatched", "completed", "failed", "cancelled"]


class ControlError(ValueError):
    pass


@dataclass
class AgentInstance:
    instance_id: str
    site_id: str
    site_name: str
    operator: str
    control_mode: str
    status: InstanceStatus
    current_task: str
    current_page: str
    active_run_id: str | None
    created_at: str
    updated_at: str

    def to_dict(self) -> dict[str, Any]:
        return {
            "instance_id": self.instance_id,
            "site_id": self.site_id,
            "site_name": self.site_name,
            "operator": self.operator,
            "control_mode": self.control_mode,
            "status": self.status,
            "current_task": self.current_task,
            "current_page": self.current_page,
            "active_run_id": self.active_run_id,
            "created_at": self.created_at,
            "updated_at": self.updated_at,
        }


@dataclass
class TaskRun:
    run_id: str
    instance_id: str
    site_id: str
    objective: str
    status: RunStatus
    steps: list[dict[str, Any]]
    result: dict[str, Any]
    created_at: str
    updated_at: str

    def to_dict(self) -> dict[str, Any]:
        return {
            "run_id": self.run_id,
            "instance_id": self.instance_id,
            "site_id": self.site_id,
            "objective": self.objective,
            "status": self.status,
            "steps": self.steps,
            "result": self.result,
            "created_at": self.created_at,
            "updated_at": self.updated_at,
        }


@dataclass
class SiteCommand:
    command_id: str
    instance_id: str
    run_id: str
    site_id: str
    user_id: str
    status: CommandStatus
    payload: dict[str, Any]
    result: dict[str, Any]
    created_at: str
    updated_at: str

    def to_dict(self) -> dict[str, Any]:
        return {
            "command_id": self.command_id,
            "instance_id": self.instance_id,
            "run_id": self.run_id,
            "site_id": self.site_id,
            "user_id": self.user_id,
            "status": self.status,
            "payload": self.payload,
            "result": self.result,
            "created_at": self.created_at,
            "updated_at": self.updated_at,
        }


@dataclass
class AgentMessage:
    message_id: str
    from_instance_id: str
    from_site_id: str
    to_instance_id: str
    to_site_id: str
    channel: str
    content: str
    payload: dict[str, Any]
    created_at: str

    def to_dict(self) -> dict[str, Any]:
        return {
            "message_id": self.message_id,
            "from_instance_id": self.from_instance_id,
            "from_site_id": self.from_site_id,
            "to_instance_id": self.to_instance_id,
            "to_site_id": self.to_site_id,
            "channel": self.channel,
            "content": self.content,
            "payload": self.payload,
            "created_at": self.created_at,
        }


class AgentControlService:
    def __init__(
        self,
        registry: ActionRegistry,
        orchestrator: AgentOrchestrator,
        audit_log: AuditLogService,
    ) -> None:
        self.registry = registry
        self.orchestrator = orchestrator
        self.audit_log = audit_log
        self._instances: dict[str, AgentInstance] = {}
        self._runs: dict[str, TaskRun] = {}
        self._commands: dict[str, SiteCommand] = {}
        self._messages: dict[str, AgentMessage] = {}

    def create_instance(
        self,
        site_id: str,
        operator: str,
        control_mode: str = "sdk",
        current_page: str = "/",
    ) -> AgentInstance:
        site = self.registry.get_site(site_id)
        if site.status != "enabled":
            raise ControlError("只能启动已启用的网站专员")
        now = self._now()
        instance = AgentInstance(
            instance_id=str(uuid4()),
            site_id=site.site_id,
            site_name=site.name,
            operator=operator or "current-user",
            control_mode=control_mode or "sdk",
            status="idle",
            current_task="",
            current_page=current_page or "/",
            active_run_id=None,
            created_at=now,
            updated_at=now,
        )
        self._instances[instance.instance_id] = instance
        self.audit_log.record(
            "agent_instance_created",
            {
                "instance_id": instance.instance_id,
                "site_id": instance.site_id,
                "operator": instance.operator,
                "control_mode": instance.control_mode,
            },
        )
        return instance

    def list_instances(self) -> list[AgentInstance]:
        return list(self._instances.values())

    def get_instance(self, instance_id: str) -> AgentInstance:
        try:
            return self._instances[instance_id]
        except KeyError as exc:
            raise ControlError(f"未知网站专员实例：{instance_id}") from exc

    def set_status(self, instance_id: str, status: str) -> AgentInstance:
        if status not in {"idle", "running", "paused", "takeover", "stopped"}:
            raise ControlError("实例状态必须是 idle、running、paused、takeover 或 stopped")
        instance = self.get_instance(instance_id)
        instance.status = status
        instance.updated_at = self._now()
        self.audit_log.record(
            "agent_instance_status_changed",
            {
                "instance_id": instance.instance_id,
                "site_id": instance.site_id,
                "status": instance.status,
            },
        )
        return instance

    def dispatch_task(
        self,
        instance_id: str,
        objective: str,
        page_context: PageContext,
        user_id: str,
    ) -> TaskRun:
        instance = self.get_instance(instance_id)
        if instance.status == "stopped":
            raise ControlError("已终止的网站专员不能继续指派任务")
        if not objective.strip():
            raise ControlError("任务目标不能为空")

        response = self.orchestrator.handle(
            ConversationRequest(
                site_id=instance.site_id,
                message=objective,
                page_context=page_context,
                user_id=user_id or instance.operator,
            )
        ).payload
        run_status = self._status_from_response(response)
        steps = self._steps_from_response(response)
        now = self._now()
        run = TaskRun(
            run_id=str(uuid4()),
            instance_id=instance.instance_id,
            site_id=instance.site_id,
            objective=objective,
            status=run_status,
            steps=steps,
            result=response,
            created_at=now,
            updated_at=now,
        )
        self._runs[run.run_id] = run
        if response.get("type") == "action_request":
            self._enqueue_command(
                instance_id=instance.instance_id,
                run_id=run.run_id,
                site_id=instance.site_id,
                user_id=user_id or instance.operator,
                payload=response,
            )
        instance.current_task = objective
        instance.current_page = page_context.path or instance.current_page
        instance.active_run_id = run.run_id
        instance.status = "running" if run_status != "failed" else "idle"
        instance.updated_at = now
        self.audit_log.record(
            "agent_task_dispatched",
            {
                "instance_id": instance.instance_id,
                "run_id": run.run_id,
                "site_id": instance.site_id,
                "objective": objective,
                "status": run.status,
            },
        )
        return run

    def list_runs(self, instance_id: str | None = None) -> list[TaskRun]:
        runs = list(self._runs.values())
        if instance_id:
            runs = [run for run in runs if run.instance_id == instance_id]
        runs.sort(key=lambda run: run.created_at, reverse=True)
        return runs

    def poll_commands(
        self,
        site_id: str,
        user_id: str = "",
        instance_id: str = "",
        limit: int = 5,
    ) -> list[SiteCommand]:
        if not site_id:
            raise ControlError("site_id 不能为空")
        matched: list[SiteCommand] = []
        for command in self._commands.values():
            if command.status != "queued":
                continue
            if command.site_id != site_id:
                continue
            if user_id and command.user_id != user_id:
                continue
            if instance_id and command.instance_id != instance_id:
                continue
            matched.append(command)
        matched.sort(key=lambda item: item.created_at)
        now = self._now()
        selected = matched[: max(limit, 1)]
        for command in selected:
            command.status = "dispatched"
            command.updated_at = now
        if selected:
            self.audit_log.record(
                "site_commands_polled",
                {
                    "site_id": site_id,
                    "user_id": user_id,
                    "instance_id": instance_id,
                    "count": len(selected),
                },
            )
        return selected

    def complete_command(
        self,
        command_id: str,
        status: str,
        result: dict[str, Any],
    ) -> SiteCommand:
        command = self.get_command(command_id)
        normalized = status if status in {"completed", "failed", "cancelled"} else "completed"
        command.status = normalized  # type: ignore[assignment]
        command.result = dict(result)
        command.updated_at = self._now()

        run = self._runs.get(command.run_id)
        if run:
            run.status = normalized  # type: ignore[assignment]
            run.result = {
                **run.result,
                "execution_result": command.result,
                "command_id": command.command_id,
            }
            for step in run.steps:
                step["status"] = normalized
            run.updated_at = command.updated_at

        instance = self._instances.get(command.instance_id)
        if instance:
            instance.status = "idle" if normalized in {"completed", "failed", "cancelled"} else instance.status
            instance.updated_at = command.updated_at

        self.audit_log.record(
            "site_command_completed",
            {
                "command_id": command.command_id,
                "instance_id": command.instance_id,
                "run_id": command.run_id,
                "site_id": command.site_id,
                "status": command.status,
            },
        )
        return command

    def get_command(self, command_id: str) -> SiteCommand:
        try:
            return self._commands[command_id]
        except KeyError as exc:
            raise ControlError(f"未知网站命令：{command_id}") from exc

    def create_agent_message(
        self,
        from_instance_id: str,
        from_site_id: str,
        to_instance_id: str,
        to_site_id: str,
        channel: str,
        content: str,
        payload: dict[str, Any],
    ) -> AgentMessage:
        if not from_site_id or not to_site_id:
            raise ControlError("from_site_id 和 to_site_id 不能为空")
        if not content.strip():
            raise ControlError("消息内容不能为空")
        now = self._now()
        message = AgentMessage(
            message_id=str(uuid4()),
            from_instance_id=from_instance_id,
            from_site_id=from_site_id,
            to_instance_id=to_instance_id,
            to_site_id=to_site_id,
            channel=channel or "handoff",
            content=content.strip(),
            payload=dict(payload),
            created_at=now,
        )
        self._messages[message.message_id] = message
        self.audit_log.record(
            "agent_message_created",
            {
                "message_id": message.message_id,
                "from_site_id": from_site_id,
                "to_site_id": to_site_id,
                "channel": message.channel,
            },
        )
        return message

    def list_agent_messages(
        self,
        site_id: str = "",
        instance_id: str = "",
    ) -> list[AgentMessage]:
        messages = list(self._messages.values())
        if site_id:
            messages = [
                item for item in messages
                if item.from_site_id == site_id or item.to_site_id == site_id
            ]
        if instance_id:
            messages = [
                item for item in messages
                if item.from_instance_id == instance_id or item.to_instance_id == instance_id
            ]
        messages.sort(key=lambda item: item.created_at, reverse=True)
        return messages

    def _enqueue_command(
        self,
        instance_id: str,
        run_id: str,
        site_id: str,
        user_id: str,
        payload: dict[str, Any],
    ) -> SiteCommand:
        now = self._now()
        command = SiteCommand(
            command_id=str(uuid4()),
            instance_id=instance_id,
            run_id=run_id,
            site_id=site_id,
            user_id=user_id or "current-user",
            status="queued",
            payload=payload,
            result={},
            created_at=now,
            updated_at=now,
        )
        self._commands[command.command_id] = command
        self.audit_log.record(
            "site_command_queued",
            {
                "command_id": command.command_id,
                "instance_id": instance_id,
                "run_id": run_id,
                "site_id": site_id,
                "action_id": payload.get("action", {}).get("action_id", ""),
            },
        )
        return command

    @staticmethod
    def _status_from_response(response: dict[str, Any]) -> RunStatus:
        if response.get("type") == "action_request":
            if response.get("requires_confirm"):
                return "waiting_confirmation"
            return "planned"
        if response.get("severity") == "error":
            return "failed"
        return "completed"

    @staticmethod
    def _steps_from_response(response: dict[str, Any]) -> list[dict[str, Any]]:
        if response.get("type") != "action_request":
            return []
        action = dict(response.get("action", {}))
        return [
            {
                "step_id": "step-1",
                "action_id": action.get("action_id", ""),
                "description": action.get("description", ""),
                "risk_level": action.get("risk_level", ""),
                "requires_confirm": bool(response.get("requires_confirm", False)),
                "status": "waiting_confirmation"
                if response.get("requires_confirm")
                else "planned",
            }
        ]

    @staticmethod
    def _now() -> str:
        return datetime.now(timezone.utc).isoformat()
