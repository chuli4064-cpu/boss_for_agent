from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Literal


RiskLevel = Literal["low", "medium", "high"]
SiteStatus = Literal["enabled", "disabled"]


@dataclass(frozen=True)
class ActionInput:
    name: str
    type: str
    required: bool = False

    @classmethod
    def from_dict(cls, payload: dict[str, Any]) -> "ActionInput":
        return cls(
            name=str(payload["name"]),
            type=str(payload.get("type", "string")),
            required=bool(payload.get("required", False)),
        )

    def to_dict(self) -> dict[str, Any]:
        return {"name": self.name, "type": self.type, "required": self.required}


@dataclass(frozen=True)
class ActionExecutor:
    type: Literal["selector", "function", "scroll"]
    target: str
    operation: str = "click"

    @classmethod
    def from_dict(cls, payload: dict[str, Any]) -> "ActionExecutor":
        return cls(
            type=payload["type"],
            target=str(payload["target"]),
            operation=str(payload.get("operation", "click")),
        )

    def to_dict(self) -> dict[str, Any]:
        return {
            "type": self.type,
            "target": self.target,
            "operation": self.operation,
        }


@dataclass(frozen=True)
class ActionManifest:
    action_id: str
    page_match: str
    description: str
    inputs: list[ActionInput]
    executor: ActionExecutor
    risk_level: RiskLevel
    requires_confirm: bool
    permission: str
    examples: list[str] = field(default_factory=list)

    @classmethod
    def from_dict(cls, payload: dict[str, Any]) -> "ActionManifest":
        return cls(
            action_id=str(payload["action_id"]),
            page_match=str(payload["page_match"]),
            description=str(payload["description"]),
            inputs=[ActionInput.from_dict(item) for item in payload.get("inputs", [])],
            executor=ActionExecutor.from_dict(payload["executor"]),
            risk_level=payload["risk_level"],
            requires_confirm=bool(payload.get("requires_confirm", False)),
            permission=str(payload["permission"]),
            examples=[str(item) for item in payload.get("examples", [])],
        )

    def to_public_dict(self) -> dict[str, Any]:
        return {
            "action_id": self.action_id,
            "page_match": self.page_match,
            "description": self.description,
            "inputs": [item.to_dict() for item in self.inputs],
            "executor": self.executor.to_dict(),
            "risk_level": self.risk_level,
            "requires_confirm": self.requires_confirm,
            "permission": self.permission,
            "examples": self.examples,
        }


@dataclass(frozen=True)
class SiteAgent:
    site_id: str
    name: str
    base_urls: list[str]
    owner: str
    status: SiteStatus
    description: str
    version: str
    capabilities: list[str]
    actions: list[ActionManifest]

    @classmethod
    def from_dict(cls, payload: dict[str, Any]) -> "SiteAgent":
        return cls(
            site_id=str(payload["site_id"]),
            name=str(payload["name"]),
            base_urls=[str(item) for item in payload.get("base_urls", [])],
            owner=str(payload["owner"]),
            status=payload.get("status", "disabled"),
            description=str(payload.get("description", "")),
            version=str(payload.get("version", "0.1.0")),
            capabilities=[str(item) for item in payload.get("capabilities", [])],
            actions=[ActionManifest.from_dict(item) for item in payload.get("actions", [])],
        )

    def to_public_dict(self) -> dict[str, Any]:
        return {
            "site_id": self.site_id,
            "name": self.name,
            "base_urls": self.base_urls,
            "owner": self.owner,
            "status": self.status,
            "description": self.description,
            "version": self.version,
            "capabilities": self.capabilities,
            "actions": [action.to_public_dict() for action in self.actions],
        }


@dataclass(frozen=True)
class PageContext:
    url: str
    title: str
    path: str
    visible_fields: dict[str, Any]
    permissions: list[str]
    business_object_id: str | None = None

    @classmethod
    def from_dict(cls, payload: dict[str, Any]) -> "PageContext":
        return cls(
            url=str(payload.get("url", "")),
            title=str(payload.get("title", "")),
            path=str(payload.get("path", "")),
            visible_fields=dict(payload.get("visible_fields", {})),
            permissions=[str(item) for item in payload.get("permissions", [])],
            business_object_id=(
                str(payload["business_object_id"])
                if payload.get("business_object_id") is not None
                else None
            ),
        )


@dataclass(frozen=True)
class ConversationRequest:
    site_id: str
    message: str
    page_context: PageContext
    user_id: str

    @classmethod
    def from_dict(cls, payload: dict[str, Any]) -> "ConversationRequest":
        return cls(
            site_id=str(payload["site_id"]),
            message=str(payload["message"]),
            page_context=PageContext.from_dict(payload.get("page_context", {})),
            user_id=str(payload.get("user_id", "current-user")),
        )
