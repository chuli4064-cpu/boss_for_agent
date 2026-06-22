from __future__ import annotations

import asyncio
from typing import Any

from .schemas import ActionInput, ActionManifest

try:
    from agentscope.permission import (
        PermissionBehavior,
        PermissionContext,
        PermissionDecision,
        PermissionEngine,
    )
    from agentscope.tool import RegisteredTool, ToolBase
except ImportError:  # pragma: no cover - exercised only when optional dependency is absent
    PermissionBehavior = None  # type: ignore[assignment]
    PermissionContext = None  # type: ignore[assignment]
    PermissionDecision = None  # type: ignore[assignment]
    PermissionEngine = None  # type: ignore[assignment]
    RegisteredTool = None  # type: ignore[assignment]
    ToolBase = object  # type: ignore[assignment,misc]


TYPE_MAP = {
    "string": "string",
    "number": "number",
    "integer": "integer",
    "boolean": "boolean",
    "array": "array",
    "object": "object",
}


class AgentScopeUnavailableError(RuntimeError):
    pass


def ensure_agentscope_available() -> None:
    if PermissionBehavior is None:
        raise AgentScopeUnavailableError(
            "当前 Python 环境未安装 agentscope，请先安装 agentscope==2.0.1",
        )


def site_action_tool_name(action_id: str) -> str:
    return f"site_action__{action_id}"


def build_input_schema(inputs: list[ActionInput]) -> dict[str, Any]:
    properties: dict[str, Any] = {}
    required: list[str] = []
    for item in inputs:
        properties[item.name] = {
            "type": TYPE_MAP.get(item.type, "string"),
            "description": item.name,
        }
        if item.required:
            required.append(item.name)
    schema: dict[str, Any] = {
        "type": "object",
        "properties": properties,
        "additionalProperties": False,
    }
    if required:
        schema["required"] = required
    return schema


class SiteActionExternalTool(ToolBase):  # type: ignore[misc]
    def __init__(self, action: ActionManifest) -> None:
        ensure_agentscope_available()
        self.action = action
        self.name = site_action_tool_name(action.action_id)
        self.description = action.description
        self.input_schema = build_input_schema(action.inputs)
        self.is_concurrency_safe = False
        self.is_read_only = action.risk_level == "low" and not action.requires_confirm
        self.is_external_tool = True
        self.is_state_injected = False
        self.is_mcp = False
        self.mcp_name = None

    async def check_permissions(
        self,
        tool_input: dict[str, Any],
        context: Any,
    ) -> Any:
        ensure_agentscope_available()
        if self.action.requires_confirm or self.action.risk_level == "high":
            return PermissionDecision(
                behavior=PermissionBehavior.ASK,
                message=f"执行“{self.action.description}”前需要用户确认",
                decision_reason="action_manifest_requires_confirm",
                updated_input=tool_input,
                bypass_immune=True,
            )
        return PermissionDecision(
            behavior=PermissionBehavior.ALLOW,
            message=f"动作清单允许执行“{self.action.description}”",
            decision_reason="action_manifest_allows_action",
            updated_input=tool_input,
        )


def build_external_tool(action: ActionManifest) -> SiteActionExternalTool:
    return SiteActionExternalTool(action)


def build_external_tools(actions: list[ActionManifest]) -> list[SiteActionExternalTool]:
    return [build_external_tool(action) for action in actions]


def build_registered_tool_schemas(actions: list[ActionManifest]) -> list[dict[str, Any]]:
    ensure_agentscope_available()
    schemas: list[dict[str, Any]] = []
    for tool in build_external_tools(actions):
        schemas.append(RegisteredTool(tool=tool).get_tool_schema())
    return schemas


def check_tool_permission(
    action: ActionManifest,
    tool_input: dict[str, Any],
) -> dict[str, Any]:
    ensure_agentscope_available()
    tool = build_external_tool(action)
    decision = _run_async(
        PermissionEngine(PermissionContext()).check_permission(tool, tool_input),
    )
    return {
        "tool_name": tool.name,
        "behavior": decision.behavior.value,
        "message": decision.message,
        "decision_reason": decision.decision_reason,
        "bypass_immune": bool(decision.bypass_immune),
    }


def _run_async(coro: Any) -> Any:
    try:
        asyncio.get_running_loop()
    except RuntimeError:
        return asyncio.run(coro)
    raise RuntimeError("AgentScope permission check cannot run inside an active event loop")
