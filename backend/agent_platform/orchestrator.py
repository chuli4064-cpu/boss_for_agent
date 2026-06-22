from __future__ import annotations

from dataclasses import dataclass
from uuid import uuid4

from .audit import AuditLogService
from .confirmation import ConfirmationService
from .model_gateway import ModelGateway
from .policy import PolicyService
from .registry import ActionRegistry, ManifestError
from .schemas import ActionManifest, ConversationRequest


@dataclass(frozen=True)
class OrchestratorResponse:
    payload: dict


class AgentOrchestrator:
    def __init__(
        self,
        registry: ActionRegistry,
        policy: PolicyService,
        model_gateway: ModelGateway,
        audit_log: AuditLogService,
        confirmations: ConfirmationService,
    ) -> None:
        self.registry = registry
        self.policy = policy
        self.model_gateway = model_gateway
        self.audit_log = audit_log
        self.confirmations = confirmations

    def handle(self, request: ConversationRequest) -> OrchestratorResponse:
        try:
            site = self.registry.get_site(request.site_id)
        except ManifestError as exc:
            return self._message("error", str(exc))

        if site.status != "enabled":
            return self._message("error", "该网站智能体当前未启用")

        page_actions = self.registry.find_actions_for_page(
            request.site_id,
            request.page_context.path,
        )
        if not page_actions:
            return self._message("info", "当前页面没有可执行动作，请切换到已接入页面")

        intent = self.model_gateway.match_intent(
            request.message,
            request.page_context,
            page_actions,
        )
        if intent.action_id is None:
            capabilities = "、".join(action.description for action in page_actions)
            return self._message("info", f"没有匹配到可执行动作。当前页面支持：{capabilities}")

        action = self.registry.get_action(request.site_id, intent.action_id)
        decision = self.policy.evaluate(action, request.page_context)
        self.audit_log.record(
            "plan_created",
            {
                "site_id": site.site_id,
                "user_id": request.user_id,
                "message": request.message,
                "action_id": action.action_id,
                "allowed": decision.allowed,
                "requires_confirm": decision.requires_confirm,
                "reason": decision.reason,
            },
        )

        if not decision.allowed:
            return self._message("error", decision.reason)

        conversation_id = str(uuid4())
        confirmation_token = ""
        if decision.requires_confirm:
            confirmation_token = self.confirmations.issue(
                site_id=site.site_id,
                action_id=action.action_id,
                conversation_id=conversation_id,
                user_id=request.user_id,
            )

        return OrchestratorResponse(
            {
                "type": "action_request",
                "conversation_id": conversation_id,
                "site_id": site.site_id,
                "site_name": site.name,
                "action": self._action_payload(action),
                "inputs": self._fill_required_inputs(action, intent.extracted_inputs),
                "confidence": intent.confidence,
                "reason": intent.reason,
                "requires_confirm": decision.requires_confirm,
                "confirmation_token": confirmation_token,
                "confirm_text": self._confirm_text(action, intent.extracted_inputs)
                if decision.requires_confirm
                else "",
            }
        )

    @staticmethod
    def _action_payload(action: ActionManifest) -> dict:
        return {
            "action_id": action.action_id,
            "description": action.description,
            "executor": action.executor.to_dict(),
            "risk_level": action.risk_level,
            "requires_confirm": action.requires_confirm,
            "permission": action.permission,
        }

    @staticmethod
    def _fill_required_inputs(
        action: ActionManifest,
        extracted_inputs: dict[str, object],
    ) -> dict[str, object]:
        inputs = dict(extracted_inputs)
        for action_input in action.inputs:
            if action_input.required and action_input.name not in inputs:
                inputs[action_input.name] = ""
        return inputs

    @staticmethod
    def _confirm_text(action: ActionManifest, inputs: dict[str, object]) -> str:
        if inputs:
            readable = "，".join(f"{key}: {value}" for key, value in inputs.items())
            return f"确认执行“{action.description}”？参数：{readable}"
        return f"确认执行“{action.description}”？"

    @staticmethod
    def _message(severity: str, text: str) -> OrchestratorResponse:
        return OrchestratorResponse(
            {
                "type": "assistant_message",
                "severity": severity,
                "message": text,
            }
        )
