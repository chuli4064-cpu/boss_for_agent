from __future__ import annotations

import os
import re
from dataclasses import dataclass

from .schemas import ActionManifest, PageContext


@dataclass(frozen=True)
class IntentMatch:
    action_id: str | None
    confidence: float
    extracted_inputs: dict[str, object]
    reason: str


class ModelGateway:
    def match_intent(
        self,
        message: str,
        page_context: PageContext,
        actions: list[ActionManifest],
    ) -> IntentMatch:
        raise NotImplementedError


class RuleBasedModelGateway(ModelGateway):
    """Deterministic fallback until a real model provider is configured."""

    def match_intent(
        self,
        message: str,
        page_context: PageContext,
        actions: list[ActionManifest],
    ) -> IntentMatch:
        normalized = message.lower()
        scored: list[tuple[float, ActionManifest]] = []
        for action in actions:
            terms = [action.action_id, action.description, *action.examples]
            score = 0.0
            for term in terms:
                for token in self._tokens(term):
                    if token and token in normalized:
                        score += 1.0
                        if token == normalized:
                            score += 2.0
            for action_input in action.inputs:
                if action_input.name in page_context.visible_fields and page_context.visible_fields[action_input.name]:
                    score += 0.5
            score += self._semantic_score(normalized, action)
            if action.action_id in normalized:
                score += 3.0
            if score > 0:
                scored.append((score, action))

        if not scored:
            return IntentMatch(
                action_id=None,
                confidence=0.0,
                extracted_inputs={},
                reason="未匹配到动作清单中的能力",
            )

        scored.sort(key=lambda item: item[0], reverse=True)
        best = scored[0][1]
        return IntentMatch(
            action_id=best.action_id,
            confidence=min(0.95, scored[0][0] / 5),
            extracted_inputs=self._extract_inputs(message, page_context, best),
            reason="规则模型根据用户目标和动作示例匹配",
        )

    @staticmethod
    def _tokens(text: str) -> list[str]:
        pieces = re.split(r"[\s_\-，。,.、:：/]+", text.lower())
        return [piece for piece in pieces if len(piece) >= 2]

    @staticmethod
    def _semantic_score(message: str, action: ActionManifest) -> float:
        input_names = {action_input.name for action_input in action.inputs}
        score = 0.0
        if "name" in input_names and "资料集" in message and any(
            word in message for word in ("创建", "新建", "建立")
        ):
            score += 1.5
        if "document_name" in input_names and any(word in message for word in ("文档", "文件")):
            score += 1.0
        if "content" in input_names and any(
            word in message for word in ("资料内容", "传入", "上传", "材料", "正文", "内容")
        ):
            score += 2.0
        if "employee_name" in input_names and any(word in message for word in ("员工", "人事", "入职", "待办")):
            score += 1.5
        if "task_title" in input_names and any(word in message for word in ("创建", "新建", "安排", "跟进", "待办", "任务")):
            score += 1.5
        if {"notice_title", "notice_body"} & input_names and any(word in message for word in ("公告", "通知", "发布")):
            score += 1.5
        return score

    @staticmethod
    def _extract_inputs(
        message: str,
        page_context: PageContext,
        action: ActionManifest,
    ) -> dict[str, object]:
        values: dict[str, object] = {}
        amount = re.search(r"(\d+(?:\.\d+)?)\s*(元|块|人民币)?", message)
        for action_input in action.inputs:
            if action_input.name in page_context.visible_fields:
                values[action_input.name] = page_context.visible_fields[action_input.name]
            elif action_input.name == "amount" and amount:
                values[action_input.name] = float(amount.group(1))
            elif action_input.name == "category" and "差旅" in message:
                values[action_input.name] = "差旅"
            elif action_input.name in {"name", "notebook_name"}:
                values[action_input.name] = (
                    RuleBasedModelGateway._extract_notebook_name(message)
                    or RuleBasedModelGateway._extract_named_value(message)
                )
            elif action_input.name in {"document_name", "file_name"}:
                values[action_input.name] = (
                    RuleBasedModelGateway._extract_document_name(message)
                    or f"{RuleBasedModelGateway._extract_notebook_name(message) or '8000传入资料'}.txt"
                )
            elif action_input.name in {"content", "material", "text"}:
                content = RuleBasedModelGateway._extract_content(message)
                if content:
                    values[action_input.name] = content
            elif action_input.name == "employee_name":
                values[action_input.name] = RuleBasedModelGateway._extract_employee_name(message)
            elif action_input.name == "task_title":
                values[action_input.name] = RuleBasedModelGateway._extract_task_title(message)
            elif action_input.name == "source_material":
                values[action_input.name] = RuleBasedModelGateway._extract_content(message) or message.strip()
            elif action_input.name == "notice_title":
                values[action_input.name] = RuleBasedModelGateway._extract_notice_title(message)
            elif action_input.name == "notice_body":
                values[action_input.name] = RuleBasedModelGateway._extract_content(message) or message.strip()
            elif action_input.name in {"question", "topic"}:
                values[action_input.name] = message.strip()
        return values

    @staticmethod
    def _extract_named_value(message: str) -> str:
        match = re.search(r"(?:叫|名为|名称是|名称为|：|:)\s*([^\s，。,.、]+)", message)
        if match:
            return match.group(1).strip()
        return message.strip()

    @staticmethod
    def _clean_short_value(value: str) -> str:
        return value.strip().strip("\"'“”‘’").rstrip("，。；;,").strip()

    @staticmethod
    def _extract_first(message: str, patterns: list[str]) -> str:
        for pattern in patterns:
            match = re.search(pattern, message, flags=re.IGNORECASE)
            if match:
                return RuleBasedModelGateway._clean_short_value(match.group(1))
        return ""

    @staticmethod
    def _extract_notebook_name(message: str) -> str:
        return RuleBasedModelGateway._extract_first(
            message,
            [
                r"资料集(?:名称|名字|名)?(?:叫|为|是|：|:)\s*([^，。；;\n]+)",
                r"(?:新建|创建)(?:一个)?资料集(?:，|,|\s)*(?:叫|名为|名称为|名称是)\s*([^，。；;\n]+)",
            ],
        )

    @staticmethod
    def _extract_document_name(message: str) -> str:
        return RuleBasedModelGateway._extract_first(
            message,
            [
                r"文档(?:名称|名字|名)?(?:叫|为|是|：|:)\s*([^，。；;\n]+)",
                r"文件(?:名称|名字|名)?(?:叫|为|是|：|:)\s*([^，。；;\n]+)",
            ],
        )

    @staticmethod
    def _extract_content(message: str) -> str:
        patterns = [
            r"(?:资料内容|内容|正文|材料|要传入的资料|传入资料)(?:是|为|：|:)\s*([\s\S]+)$",
            r"(?:资料内容|内容|正文|材料|要传入的资料|传入资料)\s+([\s\S]+)$",
        ]
        for pattern in patterns:
            match = re.search(pattern, message, flags=re.IGNORECASE)
            if match:
                return RuleBasedModelGateway._clean_long_value(match.group(1))
        colon_index = max(message.rfind("："), message.rfind(":"))
        if colon_index >= 0 and len(message) - colon_index > 8:
            return RuleBasedModelGateway._clean_long_value(message[colon_index + 1 :])
        return ""

    @staticmethod
    def _clean_long_value(value: str) -> str:
        cleaned = value.strip().strip("\"'“”‘’：:").strip()
        for marker in ("然后让", "然后请", "并让", "再让", "接着让", "随后让"):
            index = cleaned.find(marker)
            if index > 0:
                return cleaned[:index].rstrip("，,；; ").strip()
        return cleaned

    @staticmethod
    def _extract_employee_name(message: str) -> str:
        return RuleBasedModelGateway._extract_first(
            message,
            [
                r"员工(?:姓名|名字|名)?(?:叫|为|是|：|:)\s*([^，。；;\n]+)",
                r"(?:为|给)\s*([^，。；;\n]{1,16})(?:创建|新建|安排|生成).{0,8}(?:待办|任务|入职)",
            ],
        )

    @staticmethod
    def _extract_task_title(message: str) -> str:
        title = RuleBasedModelGateway._extract_first(
            message,
            [
                r"待办(?:标题|名称|名)?(?:叫|为|是|：|:)\s*([^，。；;\n]+)",
                r"任务(?:标题|名称|名)?(?:叫|为|是|：|:)\s*([^，。；;\n]+)",
            ],
        )
        return title or "跟进上游资料"

    @staticmethod
    def _extract_notice_title(message: str) -> str:
        title = RuleBasedModelGateway._extract_first(
            message,
            [
                r"公告(?:标题|名称|名)?(?:叫|为|是|：|:)\s*([^，。；;\n]+)",
                r"通知(?:标题|名称|名)?(?:叫|为|是|：|:)\s*([^，。；;\n]+)",
            ],
        )
        return title or "人事通知"


class AgentScopeModelGateway(ModelGateway):
    """AgentScope-backed tool boundary with deterministic intent fallback."""

    def __init__(self) -> None:
        from .agentscope_adapter import ensure_agentscope_available

        ensure_agentscope_available()
        self.fallback = RuleBasedModelGateway()

    def match_intent(
        self,
        message: str,
        page_context: PageContext,
        actions: list[ActionManifest],
    ) -> IntentMatch:
        intent = self.fallback.match_intent(message, page_context, actions)
        if intent.action_id is None:
            return IntentMatch(
                action_id=None,
                confidence=intent.confidence,
                extracted_inputs=intent.extracted_inputs,
                reason=f"AgentScope 工具边界启用；{intent.reason}",
            )

        action = next(
            item for item in actions
            if item.action_id == intent.action_id
        )
        from .agentscope_adapter import check_tool_permission

        decision = check_tool_permission(action, intent.extracted_inputs)
        return IntentMatch(
            action_id=intent.action_id,
            confidence=intent.confidence,
            extracted_inputs=intent.extracted_inputs,
            reason=(
                f"AgentScope 2.0.1 external tool 已校验；"
                f"权限行为：{decision['behavior']}；{intent.reason}"
            ),
        )


def create_model_gateway() -> ModelGateway:
    provider = os.getenv("AGENT_MODEL_PROVIDER", "rule-based").strip().lower()
    if provider == "rule-based":
        return RuleBasedModelGateway()
    if provider == "agentscope":
        return AgentScopeModelGateway()
    raise RuntimeError(f"Unsupported AGENT_MODEL_PROVIDER: {provider}")
