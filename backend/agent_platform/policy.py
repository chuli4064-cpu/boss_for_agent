from __future__ import annotations

from dataclasses import dataclass

from .schemas import ActionManifest, PageContext


@dataclass(frozen=True)
class PolicyDecision:
    allowed: bool
    reason: str
    requires_confirm: bool


class PolicyService:
    def evaluate(self, action: ActionManifest, page_context: PageContext) -> PolicyDecision:
        if action.permission not in page_context.permissions:
            return PolicyDecision(
                allowed=False,
                reason=f"当前用户缺少权限：{action.permission}",
                requires_confirm=action.requires_confirm,
            )

        if action.risk_level == "high" and not action.requires_confirm:
            return PolicyDecision(
                allowed=False,
                reason="高风险动作必须启用用户确认",
                requires_confirm=True,
            )

        return PolicyDecision(
            allowed=True,
            reason="允许执行",
            requires_confirm=action.requires_confirm or action.risk_level == "high",
        )
