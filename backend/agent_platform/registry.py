from __future__ import annotations

import json
from pathlib import Path
from typing import Iterable

from .schemas import ActionManifest, SiteAgent


class ManifestError(ValueError):
    pass


class ActionRegistry:
    def __init__(self, manifest_dir: Path) -> None:
        self.manifest_dir = manifest_dir
        self._sites: dict[str, SiteAgent] = {}
        self.reload()

    def reload(self) -> None:
        self._sites = {}
        if not self.manifest_dir.exists():
            return

        for manifest_path in sorted(self.manifest_dir.glob("*.json")):
            with manifest_path.open("r", encoding="utf-8") as handle:
                payload = json.load(handle)
            site = SiteAgent.from_dict(payload)
            self.validate_site(site)
            if site.site_id in self._sites:
                raise ManifestError(f"Duplicate site_id: {site.site_id}")
            self._sites[site.site_id] = site

    def list_sites(self) -> list[SiteAgent]:
        return list(self._sites.values())

    def get_site(self, site_id: str) -> SiteAgent:
        try:
            return self._sites[site_id]
        except KeyError as exc:
            raise ManifestError(f"Unknown site_id: {site_id}") from exc

    def register_site(self, payload: dict) -> SiteAgent:
        site = SiteAgent.from_dict(payload)
        self.validate_site(site)
        if site.site_id in self._sites:
            raise ManifestError(f"site_id already exists: {site.site_id}")
        self._write_site(site)
        self._sites[site.site_id] = site
        return site

    def set_status(self, site_id: str, status: str) -> SiteAgent:
        if status not in {"enabled", "disabled"}:
            raise ManifestError("status must be enabled or disabled")
        site = self.get_site(site_id)
        payload = site.to_public_dict()
        payload["status"] = status
        updated = SiteAgent.from_dict(payload)
        self.validate_site(updated)
        self._write_site(updated)
        self._sites[site_id] = updated
        return updated

    def get_action(self, site_id: str, action_id: str) -> ActionManifest:
        site = self.get_site(site_id)
        for action in site.actions:
            if action.action_id == action_id:
                return action
        raise ManifestError(f"Unknown action_id for {site_id}: {action_id}")

    def find_actions_for_page(self, site_id: str, path: str) -> list[ActionManifest]:
        site = self.get_site(site_id)
        return [action for action in site.actions if self._path_matches(path, action.page_match)]

    @staticmethod
    def validate_site(site: SiteAgent) -> None:
        if site.status not in {"enabled", "disabled"}:
            raise ManifestError(f"{site.site_id}: status must be enabled or disabled")
        if not site.base_urls:
            raise ManifestError(f"{site.site_id}: base_urls is required")
        seen: set[str] = set()
        for action in site.actions:
            ActionRegistry.validate_action(site.site_id, action)
            if action.action_id in seen:
                raise ManifestError(f"{site.site_id}: duplicate action_id {action.action_id}")
            seen.add(action.action_id)

    @staticmethod
    def validate_action(site_id: str, action: ActionManifest) -> None:
        if action.risk_level not in {"low", "medium", "high"}:
            raise ManifestError(f"{site_id}/{action.action_id}: invalid risk_level")
        if action.risk_level == "high" and not action.requires_confirm:
            raise ManifestError(f"{site_id}/{action.action_id}: high risk actions must require confirm")
        if action.executor.type not in {"selector", "function", "scroll"}:
            raise ManifestError(f"{site_id}/{action.action_id}: invalid executor type")
        if not action.permission:
            raise ManifestError(f"{site_id}/{action.action_id}: permission is required")
        for item in action.inputs:
            if not item.name:
                raise ManifestError(f"{site_id}/{action.action_id}: input name is required")

    @staticmethod
    def _path_matches(path: str, rule: str) -> bool:
        normalized_path = path or "/"
        if rule == "*":
            return True
        if rule.endswith("*"):
            return normalized_path.startswith(rule[:-1])
        return normalized_path == rule or normalized_path.startswith(rule.rstrip("/") + "/")

    def _write_site(self, site: SiteAgent) -> None:
        self.manifest_dir.mkdir(parents=True, exist_ok=True)
        path = self.manifest_dir / f"{site.site_id}.json"
        path.write_text(
            json.dumps(site.to_public_dict(), ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )


def public_sites(sites: Iterable[SiteAgent]) -> list[dict]:
    return [site.to_public_dict() for site in sites]
