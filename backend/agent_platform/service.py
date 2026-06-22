from __future__ import annotations

from pathlib import Path

from .audit import AuditLogService
from .confirmation import ConfirmationService
from .control import AgentControlService
from .database import DatabaseIntegrationService
from .knowledge import KnowledgeService
from .model_gateway import create_model_gateway
from .orchestrator import AgentOrchestrator
from .policy import PolicyService
from .permissions import PermissionManagementService
from .registry import ActionRegistry
from .run_trace import RunTraceService
from .team import AgentTeamCoordinator


class PlatformServices:
    def __init__(self, root_dir: Path) -> None:
        self.root_dir = root_dir
        self.registry = ActionRegistry(root_dir / "data" / "manifests")
        self.audit_log = AuditLogService(root_dir / "runtime" / "audit-log.jsonl")
        self.policy = PolicyService()
        self.model_gateway = create_model_gateway()
        self.confirmations = ConfirmationService()
        self.orchestrator = AgentOrchestrator(
            registry=self.registry,
            policy=self.policy,
            model_gateway=self.model_gateway,
            audit_log=self.audit_log,
            confirmations=self.confirmations,
        )
        self.control = AgentControlService(
            registry=self.registry,
            orchestrator=self.orchestrator,
            audit_log=self.audit_log,
        )
        self.run_trace = RunTraceService(
            registry=self.registry,
            control=self.control,
            audit_log=self.audit_log,
            root_dir=root_dir,
        )
        self.team = AgentTeamCoordinator(root_dir=root_dir, registry=self.registry)
        self.permissions = PermissionManagementService(audit_log=self.audit_log)
        self.knowledge = KnowledgeService(
            store_path=root_dir / "runtime" / "knowledge-store.json",
            files_dir=root_dir / "runtime" / "knowledge-files",
        )
        self.database = DatabaseIntegrationService(
            store_path=root_dir / "runtime" / "database-store.json",
            audit_log=self.audit_log,
        )
        try:
            self.database.bootstrap_from_environment()
        except Exception as exc:  # pragma: no cover - depends on local environment
            self.audit_log.record("database_environment_bootstrap_failed", {"error": str(exc)})
