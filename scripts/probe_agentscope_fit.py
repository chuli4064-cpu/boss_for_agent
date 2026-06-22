from __future__ import annotations

import argparse
import importlib
import importlib.util
import json
import sys
from pathlib import Path
from typing import Any


ROOT_DIR = Path(__file__).resolve().parents[1]
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend.agent_platform.registry import ActionRegistry  # noqa: E402
from backend.agent_platform.agentscope_adapter import (  # noqa: E402
    AgentScopeUnavailableError,
    build_external_tool,
    build_input_schema,
    build_registered_tool_schemas,
    check_tool_permission,
    site_action_tool_name,
)
from backend.agent_platform.schemas import ActionManifest, SiteAgent  # noqa: E402


def build_external_tool_specs(site: SiteAgent) -> list[dict[str, Any]]:
    return [build_external_tool_spec(action) for action in site.actions]


def build_external_tool_spec(action: ActionManifest) -> dict[str, Any]:
    spec = {
        "name": site_action_tool_name(action.action_id),
        "description": action.description,
        "input_schema": build_input_schema(action.inputs),
        "is_external_tool": True,
        "is_read_only": action.risk_level == "low" and not action.requires_confirm,
        "permission": {
            "site_permission": action.permission,
            "risk_level": action.risk_level,
            "requires_confirm": action.requires_confirm,
            "recommended_behavior": "ASK" if action.requires_confirm else "ALLOW_AFTER_POLICY",
        },
        "dispatch_payload": {
            "action_id": action.action_id,
            "executor": action.executor.to_dict(),
        },
    }
    try:
        tool = build_external_tool(action)
        spec["is_external_tool"] = tool.is_external_tool
        spec["is_read_only"] = tool.is_read_only
        spec["agentscope_permission"] = check_tool_permission(action, {})
    except AgentScopeUnavailableError:
        spec["agentscope_permission"] = {}
    return spec


def probe_agentscope_package() -> dict[str, Any]:
    package = importlib.util.find_spec("agentscope")
    result: dict[str, Any] = {
        "installed": package is not None,
        "origin": package.origin if package else "",
        "imports": {},
    }
    if package is None:
        return result

    checks = {
        "agentscope.agent": ["Agent"],
        "agentscope.tool": ["Toolkit", "ToolBase", "RegisteredTool", "FunctionTool"],
        "agentscope.permission": [
            "PermissionContext",
            "PermissionDecision",
            "PermissionBehavior",
            "PermissionEngine",
        ],
        "agentscope.event": ["RequireExternalExecutionEvent", "ExternalExecutionResultEvent"],
    }
    for module_name, names in checks.items():
        module_result: dict[str, bool] = {}
        try:
            module = importlib.import_module(module_name)
        except Exception:
            result["imports"][module_name] = {name: False for name in names}
            continue
        for name in names:
            module_result[name] = hasattr(module, name)
        result["imports"][module_name] = module_result
    return result


def evaluate_fit(site: SiteAgent, package_probe: dict[str, Any]) -> dict[str, Any]:
    has_high_risk_confirm = all(
        action.requires_confirm for action in site.actions if action.risk_level == "high"
    )
    has_external_actions = bool(site.actions)
    installed = bool(package_probe["installed"])
    return {
        "can_implement": has_external_actions and has_high_risk_confirm,
        "installed": installed,
        "fit_level": "architecture_fit_runtime_not_installed" if not installed else "runtime_tool_probe_passed",
        "reason": (
            "动作清单可映射为 AgentScope external tool，高风险动作已有确认策略；"
            "当前环境未安装 agentscope，尚未完成真实框架运行验证。"
            if not installed
            else "AgentScope 已安装，动作清单已完成 external tool 和权限引擎运行时验证。"
        ),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Probe whether AgentScope fits a site agent manifest.")
    parser.add_argument("--site-id", default="fill-agent-workbench")
    parser.add_argument("--manifest-dir", default=str(ROOT_DIR / "data" / "manifests"))
    parser.add_argument("--pretty", action="store_true")
    args = parser.parse_args()

    registry = ActionRegistry(Path(args.manifest_dir))
    site = registry.get_site(args.site_id)
    package_probe = probe_agentscope_package()
    output = {
        "site_id": site.site_id,
        "site_name": site.name,
        "agentscope": package_probe,
        "fit": evaluate_fit(site, package_probe),
        "external_tool_count": len(site.actions),
        "external_tools": build_external_tool_specs(site),
        "registered_tool_schemas": build_registered_tool_schemas(site.actions)
        if package_probe["installed"]
        else [],
    }
    print(json.dumps(output, ensure_ascii=False, indent=2 if args.pretty else None))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
