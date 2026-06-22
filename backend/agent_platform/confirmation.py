from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from uuid import uuid4


class ConfirmationError(ValueError):
    pass


@dataclass
class PendingConfirmation:
    token: str
    site_id: str
    action_id: str
    conversation_id: str
    user_id: str
    expires_at: datetime
    confirmed: bool = False


class ConfirmationService:
    def __init__(self, ttl_seconds: int = 300) -> None:
        self.ttl_seconds = ttl_seconds
        self._items: dict[str, PendingConfirmation] = {}

    def issue(
        self,
        site_id: str,
        action_id: str,
        conversation_id: str,
        user_id: str,
    ) -> str:
        token = str(uuid4())
        self._items[token] = PendingConfirmation(
            token=token,
            site_id=site_id,
            action_id=action_id,
            conversation_id=conversation_id,
            user_id=user_id,
            expires_at=datetime.now(timezone.utc) + timedelta(seconds=self.ttl_seconds),
        )
        return token

    def confirm(
        self,
        token: str,
        site_id: str,
        action_id: str,
        conversation_id: str,
        user_id: str,
    ) -> PendingConfirmation:
        item = self._get(token)
        if (
            item.site_id != site_id
            or item.action_id != action_id
            or item.conversation_id != conversation_id
            or item.user_id != user_id
        ):
            raise ConfirmationError("确认令牌与当前动作不匹配")
        item.confirmed = True
        return item

    def require_confirmed(self, token: str, site_id: str, action_id: str) -> None:
        item = self._get(token)
        if item.site_id != site_id or item.action_id != action_id:
            raise ConfirmationError("确认令牌与执行动作不匹配")
        if not item.confirmed:
            raise ConfirmationError("关键动作尚未完成用户确认")

    def _get(self, token: str) -> PendingConfirmation:
        if not token:
            raise ConfirmationError("缺少确认令牌")
        try:
            item = self._items[token]
        except KeyError as exc:
            raise ConfirmationError("确认令牌不存在") from exc
        if datetime.now(timezone.utc) > item.expires_at:
            del self._items[token]
            raise ConfirmationError("确认令牌已过期")
        return item
