from __future__ import annotations

import shutil
from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any

from .audit import AuditLogService
from .control import AgentControlService, TaskRun
from .registry import ActionRegistry, ManifestError
from .schemas import ActionManifest, SiteAgent


TERMINAL_RUN_STATUSES = {"completed", "failed", "cancelled"}
WAITING_RUN_STATUSES = {"planned", "waiting_confirmation"}


class RunTraceError(ValueError):
    pass


@dataclass(frozen=True)
class RunSummary:
    run_id: str
    instance_id: str
    site_id: str
    site_name: str
    objective: str
    status: str
    action_ids: list[str]
    step_count: int
    waiting_for_target: bool
    duration_ms: int | None
    created_at: str
    updated_at: str

    def to_dict(self) -> dict[str, Any]:
        return {
            "run_id": self.run_id,
            "instance_id": self.instance_id,
            "site_id": self.site_id,
            "site_name": self.site_name,
            "objective": self.objective,
            "status": self.status,
            "action_ids": self.action_ids,
            "step_count": self.step_count,
            "waiting_for_target": self.waiting_for_target,
            "duration_ms": self.duration_ms,
            "created_at": self.created_at,
            "updated_at": self.updated_at,
        }


@dataclass(frozen=True)
class RunDetail:
    summary: RunSummary
    steps: list[dict[str, Any]]
    result: dict[str, Any]
    execution_result: dict[str, Any]

    def to_dict(self) -> dict[str, Any]:
        return {
            **self.summary.to_dict(),
            "steps": self.steps,
            "result": self.result,
            "execution_result": self.execution_result,
        }


@dataclass(frozen=True)
class TraceEvent:
    event_id: str
    event_type: str
    title: str
    message: str
    status: str
    site_id: str
    instance_id: str
    run_id: str
    created_at: str
    payload: dict[str, Any]

    def to_dict(self) -> dict[str, Any]:
        return {
            "event_id": self.event_id,
            "event_type": self.event_type,
            "title": self.title,
            "message": self.message,
            "status": self.status,
            "site_id": self.site_id,
            "instance_id": self.instance_id,
            "run_id": self.run_id,
            "created_at": self.created_at,
            "payload": self.payload,
        }


@dataclass(frozen=True)
class ToolInvocation:
    invocation_id: str
    site_id: str
    action_id: str
    description: str
    executor: dict[str, Any]
    risk_level: str
    requires_confirm: bool
    permission: str
    status: str
    duration_ms: int | None
    inputs: list[dict[str, Any]]
    result: dict[str, Any]

    def to_dict(self) -> dict[str, Any]:
        return {
            "invocation_id": self.invocation_id,
            "site_id": self.site_id,
            "action_id": self.action_id,
            "description": self.description,
            "executor": self.executor,
            "risk_level": self.risk_level,
            "requires_confirm": self.requires_confirm,
            "permission": self.permission,
            "status": self.status,
            "duration_ms": self.duration_ms,
            "inputs": self.inputs,
            "result": self.result,
        }


@dataclass(frozen=True)
class RunTrace:
    run: RunDetail
    timeline: list[TraceEvent]
    tool_invocations: list[ToolInvocation]
    handoffs: list[dict[str, Any]]
    audit_events: list[dict[str, Any]]

    def to_dict(self) -> dict[str, Any]:
        return {
            "run": self.run.to_dict(),
            "timeline": [item.to_dict() for item in self.timeline],
            "tool_invocations": [item.to_dict() for item in self.tool_invocations],
            "handoffs": self.handoffs,
            "audit_events": self.audit_events,
        }


@dataclass(frozen=True)
class DashboardSummary:
    generated_at: str
    total_sites: int
    enabled_sites: int
    disabled_sites: int
    total_agents: int
    active_agents: int
    running_agents: int
    stopped_agents: int
    total_runs: int
    running_tasks: int
    completed_runs: int
    failed_runs: int
    cancelled_runs: int
    today_runs: int
    today_action_events: int
    success_rate: float | None
    avg_duration_ms: int | None
    token_total: int | None
    cost_total: float | None
    recent_runs: list[dict[str, Any]]
    recent_activity: list[dict[str, Any]]
    metric_cards: list[dict[str, Any]]
    running_task_cards: list[dict[str, Any]]
    agent_statuses: list[dict[str, Any]]
    recent_activity_cards: list[dict[str, Any]]
    resource_usage: list[dict[str, Any]]
    task_trend: dict[str, Any]
    quick_actions: list[dict[str, Any]]
    system_status: dict[str, Any]

    def to_dict(self) -> dict[str, Any]:
        return {
            "generated_at": self.generated_at,
            "total_sites": self.total_sites,
            "enabled_sites": self.enabled_sites,
            "disabled_sites": self.disabled_sites,
            "total_agents": self.total_agents,
            "active_agents": self.active_agents,
            "running_agents": self.running_agents,
            "stopped_agents": self.stopped_agents,
            "total_runs": self.total_runs,
            "running_tasks": self.running_tasks,
            "completed_runs": self.completed_runs,
            "failed_runs": self.failed_runs,
            "cancelled_runs": self.cancelled_runs,
            "today_runs": self.today_runs,
            "today_action_events": self.today_action_events,
            "success_rate": self.success_rate,
            "avg_duration_ms": self.avg_duration_ms,
            "token_total": self.token_total,
            "cost_total": self.cost_total,
            "recent_runs": self.recent_runs,
            "recent_activity": self.recent_activity,
            "metric_cards": self.metric_cards,
            "running_task_cards": self.running_task_cards,
            "agent_statuses": self.agent_statuses,
            "recent_activity_cards": self.recent_activity_cards,
            "resource_usage": self.resource_usage,
            "task_trend": self.task_trend,
            "quick_actions": self.quick_actions,
            "system_status": self.system_status,
        }


@dataclass(frozen=True)
class ToolRegistryItem:
    tool_id: str
    site_id: str
    site_name: str
    site_status: str
    owner: str
    version: str
    action_id: str
    description: str
    page_match: str
    inputs: list[dict[str, Any]]
    executor: dict[str, Any]
    risk_level: str
    requires_confirm: bool
    permission: str
    examples: list[str]

    def to_dict(self) -> dict[str, Any]:
        return {
            "tool_id": self.tool_id,
            "site_id": self.site_id,
            "site_name": self.site_name,
            "site_status": self.site_status,
            "owner": self.owner,
            "version": self.version,
            "action_id": self.action_id,
            "description": self.description,
            "page_match": self.page_match,
            "inputs": self.inputs,
            "executor": self.executor,
            "risk_level": self.risk_level,
            "requires_confirm": self.requires_confirm,
            "permission": self.permission,
            "examples": self.examples,
        }


class RunTraceService:
    def __init__(
        self,
        registry: ActionRegistry,
        control: AgentControlService,
        audit_log: AuditLogService,
        root_dir: Path | None = None,
    ) -> None:
        self.registry = registry
        self.control = control
        self.audit_log = audit_log
        self.root_dir = root_dir or Path.cwd()

    def list_runs(
        self,
        site_id: str = "",
        status: str = "",
        limit: int = 50,
    ) -> list[RunSummary]:
        runs = self.control.list_runs()
        if site_id:
            runs = [run for run in runs if run.site_id == site_id]
        if status:
            runs = [run for run in runs if run.status == status]
        summaries = [self._summary_from_run(run) for run in runs]
        return summaries[: max(limit, 1)]

    def get_run(self, run_id: str) -> RunDetail:
        run = self._find_run(run_id)
        return self._detail_from_run(run)

    def get_trace(self, run_id: str) -> RunTrace:
        run = self._find_run(run_id)
        detail = self._detail_from_run(run)
        audit_events = self._audit_events_for_run(run)
        handoffs = self._handoffs_for_run(run)
        timeline = self._timeline_for_run(run, audit_events, handoffs)
        tool_invocations = self._tool_invocations_for_run(run, audit_events)
        return RunTrace(
            run=detail,
            timeline=timeline,
            tool_invocations=tool_invocations,
            handoffs=handoffs,
            audit_events=audit_events,
        )

    def dashboard_summary(self) -> DashboardSummary:
        sites = self.registry.list_sites()
        instances = self.control.list_instances()
        runs = self.control.list_runs()
        summaries = [self._summary_from_run(run) for run in runs]
        terminal_runs = [item for item in summaries if item.status in TERMINAL_RUN_STATUSES]
        successful_runs = [item for item in summaries if item.status == "completed"]
        durations = [
            item.duration_ms
            for item in terminal_runs
            if item.duration_ms is not None
        ]
        today = datetime.now(timezone.utc).date()
        audit_tail = self.audit_log.tail(limit=500)
        today_action_events = [
            item for item in audit_tail
            if item.get("event_type") == "action_executed"
            and self._date_from_iso(str(item.get("created_at", ""))) == today
        ]

        success_rate = None
        if terminal_runs:
            success_rate = round(len(successful_runs) / len(terminal_runs), 4)

        avg_duration_ms = None
        if durations:
            avg_duration_ms = round(sum(durations) / len(durations))

        days = self._last_days(7)
        run_daily_values = self._run_counts_by_day(summaries, days)
        action_daily_values = self._action_counts_by_day(audit_tail, days)
        success_daily_values = self._success_rates_by_day(summaries, days)
        duration_daily_values = self._duration_values_by_day(summaries, days)
        pending_daily_values = self._pending_counts_by_day(summaries, days)
        labels = [item.strftime("%m-%d") for item in days]
        enabled_sites = len([site for site in sites if site.status == "enabled"])
        disabled_sites = len([site for site in sites if site.status == "disabled"])
        active_agents = len([item for item in instances if item.status != "stopped"])
        running_agents = len([item for item in instances if item.status == "running"])
        stopped_agents = len([item for item in instances if item.status == "stopped"])
        running_tasks = len([item for item in summaries if item.status in WAITING_RUN_STATUSES])
        today_runs = len([
            item for item in summaries
            if self._date_from_iso(item.created_at) == today
        ])

        return DashboardSummary(
            generated_at=self._now(),
            total_sites=len(sites),
            enabled_sites=enabled_sites,
            disabled_sites=disabled_sites,
            total_agents=len(instances),
            active_agents=active_agents,
            running_agents=running_agents,
            stopped_agents=stopped_agents,
            total_runs=len(runs),
            running_tasks=running_tasks,
            completed_runs=len(successful_runs),
            failed_runs=len([item for item in summaries if item.status == "failed"]),
            cancelled_runs=len([item for item in summaries if item.status == "cancelled"]),
            today_runs=today_runs,
            today_action_events=len(today_action_events),
            success_rate=success_rate,
            avg_duration_ms=avg_duration_ms,
            token_total=None,
            cost_total=None,
            recent_runs=[item.to_dict() for item in summaries[:5]],
            recent_activity=audit_tail[:10],
            metric_cards=self._dashboard_metric_cards(
                running_tasks=running_tasks,
                total_agents=len(instances),
                enabled_sites=enabled_sites,
                today_runs=today_runs,
                today_action_events=len(today_action_events),
                success_rate=success_rate,
                avg_duration_ms=avg_duration_ms,
                pending_values=pending_daily_values,
                action_values=action_daily_values,
                success_values=success_daily_values,
                duration_values=duration_daily_values,
            ),
            running_task_cards=self._dashboard_running_tasks(summaries),
            agent_statuses=self._dashboard_agent_statuses(instances),
            recent_activity_cards=self._dashboard_recent_activity(audit_tail[:8]),
            resource_usage=self._dashboard_resource_usage(
                total_sites=len(sites),
                enabled_sites=enabled_sites,
                total_agents=len(instances),
                active_agents=active_agents,
                total_runs=len(summaries),
                completed_runs=len(successful_runs),
            ),
            task_trend=self._dashboard_task_trend(labels, run_daily_values),
            quick_actions=self._dashboard_quick_actions(),
            system_status=self._dashboard_system_status(
                total_sites=len(sites),
                enabled_sites=enabled_sites,
                total_runs=len(summaries),
                running_tasks=running_tasks,
            ),
        )

    def _dashboard_metric_cards(
        self,
        running_tasks: int,
        total_agents: int,
        enabled_sites: int,
        today_runs: int,
        today_action_events: int,
        success_rate: float | None,
        avg_duration_ms: int | None,
        pending_values: list[int],
        action_values: list[int],
        success_values: list[int],
        duration_values: list[int],
    ) -> list[dict[str, Any]]:
        success_label = "暂无数据" if success_rate is None else f"{success_rate * 100:.1f}%"
        duration_label = "暂无数据" if avg_duration_ms is None else self._format_duration(avg_duration_ms)
        return [
            {
                "title": "待执行任务",
                "value": str(running_tasks),
                "trend": f"今日新增 {today_runs} 个任务",
                "trend_tone": "up" if running_tasks else "good",
                "icon": "circle_play",
                "icon_tone": "blue",
                "chart_type": "line",
                "chart_tone": "blue",
                "values": pending_values,
            },
            {
                "title": "专员实例",
                "value": str(total_agents),
                "trend": f"已启用站点 {enabled_sites} 个",
                "trend_tone": "good",
                "icon": "boxes",
                "icon_tone": "purple",
                "chart_type": "line",
                "chart_tone": "blue",
                "values": [total_agents for _ in pending_values],
            },
            {
                "title": "任务成功率",
                "value": success_label,
                "trend": "基于已结束任务",
                "trend_tone": "good" if success_rate is None or success_rate >= 0.95 else "down",
                "icon": "check",
                "icon_tone": "green",
                "chart_type": "line",
                "chart_tone": "green",
                "values": success_values,
            },
            {
                "title": "今日动作执行",
                "value": str(today_action_events),
                "trend": "来自审计日志",
                "trend_tone": "up" if today_action_events else "good",
                "icon": "file_text",
                "icon_tone": "orange",
                "chart_type": "bar",
                "chart_tone": "orange",
                "values": action_values,
            },
            {
                "title": "平均耗时",
                "value": duration_label,
                "trend": "基于已结束任务",
                "trend_tone": "good",
                "icon": "line_chart",
                "icon_tone": "blue",
                "chart_type": "line",
                "chart_tone": "blue",
                "values": duration_values,
            },
        ]

    def _dashboard_running_tasks(self, summaries: list[RunSummary]) -> list[dict[str, Any]]:
        active = [item for item in summaries if item.status in WAITING_RUN_STATUSES]
        tones = ["blue", "orange", "green", "purple", "slate"]
        cards: list[dict[str, Any]] = []
        for index, item in enumerate(active[:5]):
            action_id = item.action_ids[0] if item.action_ids else "任务"
            status = "waiting" if item.status == "waiting_confirmation" else "running"
            cards.append(
                {
                    "title": item.objective,
                    "tags": [item.site_name, action_id],
                    "status": status,
                    "progress": 55 if item.status == "waiting_confirmation" else 35,
                    "icon": "git_branch" if item.action_ids else "clipboard_list",
                    "tone": tones[index % len(tones)],
                }
            )
        return cards

    def _dashboard_agent_statuses(self, instances: list[Any]) -> list[dict[str, Any]]:
        status_items = [
            ("运行中", len([item for item in instances if item.status == "running"]), "#1677FF"),
            ("待命", len([item for item in instances if item.status == "idle"]), "#16A34A"),
            ("已暂停", len([item for item in instances if item.status in {"paused", "takeover"}]), "#F59E0B"),
            ("已停止", len([item for item in instances if item.status == "stopped"]), "#EF4444"),
        ]
        total = sum(count for _, count, _ in status_items)
        return [
            {
                "label": label,
                "count": count,
                "percent": self._percent_text(count, total),
                "color": color,
            }
            for label, count, color in status_items
        ]

    def _dashboard_recent_activity(self, audit_entries: list[dict[str, Any]]) -> list[dict[str, Any]]:
        return [
            {
                "title": self._audit_title(str(entry.get("event_type", ""))),
                "description": self._audit_message(
                    str(entry.get("event_type", "")),
                    dict(entry.get("payload", {})),
                ) or str(entry.get("event_type", "")),
                "time": self._time_from_iso(str(entry.get("created_at", ""))),
                "icon": self._activity_icon(str(entry.get("event_type", ""))),
                "tone": self._activity_tone(str(entry.get("event_type", ""))),
            }
            for entry in audit_entries
        ]

    def _dashboard_resource_usage(
        self,
        total_sites: int,
        enabled_sites: int,
        total_agents: int,
        active_agents: int,
        total_runs: int,
        completed_runs: int,
    ) -> list[dict[str, Any]]:
        storage_percent = self._storage_percent()
        return [
            {
                "label": "启用站点占比",
                "value": self._percent_text(enabled_sites, total_sites),
                "tone": "blue",
                "values": self._spark_values(enabled_sites, total_sites),
            },
            {
                "label": "活跃实例占比",
                "value": self._percent_text(active_agents, total_agents),
                "tone": "green",
                "values": self._spark_values(active_agents, total_agents),
            },
            {
                "label": "本地存储使用",
                "value": "暂无数据" if storage_percent is None else f"{storage_percent:.1f}%",
                "tone": "purple",
                "values": [0, 8, 14, 22, 28, round(storage_percent or 0)],
            },
            {
                "label": "任务完成占比",
                "value": self._percent_text(completed_runs, total_runs),
                "tone": "blue",
                "values": self._spark_values(completed_runs, total_runs),
            },
        ]

    @staticmethod
    def _dashboard_task_trend(labels: list[str], values: list[int]) -> dict[str, Any]:
        return {
            "title": "任务趋势（近 7 天）",
            "label": "新增任务",
            "total": str(sum(values)),
            "change": "来自真实任务运行记录",
            "dates": labels,
            "values": values,
        }

    @staticmethod
    def _dashboard_quick_actions() -> list[dict[str, Any]]:
        return [
            {"label": "创建任务", "icon": "plus", "tone": "blue", "route": "Agents"},
            {"label": "创建工作流", "icon": "git_branch", "tone": "purple", "route": "Workflows"},
            {"label": "添加 Agent", "icon": "bot", "tone": "green", "route": "Agents"},
            {"label": "导入数据", "icon": "download", "tone": "orange", "route": "Knowledge"},
            {"label": "查看文档", "icon": "file_text", "tone": "blue", "route": "Knowledge"},
            {"label": "权限设置", "icon": "settings", "tone": "slate", "route": "Permissions"},
        ]

    @staticmethod
    def _dashboard_system_status(
        total_sites: int,
        enabled_sites: int,
        total_runs: int,
        running_tasks: int,
    ) -> dict[str, Any]:
        return {
            "title": "系统状态",
            "status": "后端接口已连接",
            "sites": {
                "label": "启用站点",
                "value": f"{enabled_sites} / {total_sites}",
                "percent": RunTraceService._percent_text(enabled_sites, total_sites),
                "progress": RunTraceService._percent(enabled_sites, total_sites),
            },
            "runs": {
                "label": "待执行任务",
                "value": f"{running_tasks} / {total_runs}",
                "percent": RunTraceService._percent_text(running_tasks, total_runs),
                "progress": RunTraceService._percent(running_tasks, total_runs),
            },
        }

    @staticmethod
    def _last_days(days: int) -> list[date]:
        today = datetime.now(timezone.utc).date()
        return [today - timedelta(days=offset) for offset in range(days - 1, -1, -1)]

    @staticmethod
    def _run_counts_by_day(summaries: list[RunSummary], days: list[date]) -> list[int]:
        return [
            len([item for item in summaries if RunTraceService._date_from_iso(item.created_at) == day])
            for day in days
        ]

    @staticmethod
    def _pending_counts_by_day(summaries: list[RunSummary], days: list[date]) -> list[int]:
        return [
            len([
                item for item in summaries
                if item.status in WAITING_RUN_STATUSES
                and RunTraceService._date_from_iso(item.created_at) == day
            ])
            for day in days
        ]

    @staticmethod
    def _action_counts_by_day(audit_entries: list[dict[str, Any]], days: list[date]) -> list[int]:
        return [
            len([
                item for item in audit_entries
                if item.get("event_type") == "action_executed"
                and RunTraceService._date_from_iso(str(item.get("created_at", ""))) == day
            ])
            for day in days
        ]

    @staticmethod
    def _success_rates_by_day(summaries: list[RunSummary], days: list[date]) -> list[int]:
        values: list[int] = []
        for day in days:
            terminal = [
                item for item in summaries
                if item.status in TERMINAL_RUN_STATUSES
                and RunTraceService._date_from_iso(item.updated_at) == day
            ]
            if not terminal:
                values.append(0)
                continue
            completed = len([item for item in terminal if item.status == "completed"])
            values.append(round(completed / len(terminal) * 100))
        return values

    @staticmethod
    def _duration_values_by_day(summaries: list[RunSummary], days: list[date]) -> list[int]:
        values: list[int] = []
        for day in days:
            durations = [
                item.duration_ms
                for item in summaries
                if item.duration_ms is not None
                and RunTraceService._date_from_iso(item.updated_at) == day
            ]
            if not durations:
                values.append(0)
                continue
            values.append(round(sum(durations) / len(durations)))
        return values

    @staticmethod
    def _percent(part: int, total: int) -> float:
        if total <= 0:
            return 0.0
        return round(part / total * 100, 1)

    @staticmethod
    def _percent_text(part: int, total: int) -> str:
        return f"{RunTraceService._percent(part, total):.1f}%"

    @staticmethod
    def _spark_values(part: int, total: int) -> list[int]:
        percent = round(RunTraceService._percent(part, total))
        return [0, max(percent - 18, 0), max(percent - 10, 0), max(percent - 4, 0), percent]

    def _storage_percent(self) -> float | None:
        try:
            usage = shutil.disk_usage(self.root_dir)
        except OSError:
            return None
        if usage.total <= 0:
            return None
        return round(usage.used / usage.total * 100, 1)

    @staticmethod
    def _format_duration(ms: int) -> str:
        if ms < 1000:
            return f"{ms}ms"
        if ms < 60_000:
            return f"{ms / 1000:.2f}s"
        return f"{ms / 60_000:.1f}min"

    @staticmethod
    def _time_from_iso(value: str) -> str:
        parsed = RunTraceService._datetime_from_iso(value)
        if parsed is None:
            return "--:--:--"
        return parsed.astimezone(timezone.utc).strftime("%H:%M:%S")

    @staticmethod
    def _activity_icon(event_type: str) -> str:
        icons = {
            "agent_task_dispatched": "git_branch",
            "site_command_queued": "clipboard_list",
            "site_commands_polled": "circle_play",
            "site_command_completed": "check",
            "action_executed": "activity",
            "agent_message_created": "network",
            "knowledge_document_uploaded": "file_text",
            "knowledge_folder_created": "book_open",
            "site_registered": "bot",
            "site_status_changed": "settings",
        }
        return icons.get(event_type, "help_circle")

    @staticmethod
    def _activity_tone(event_type: str) -> str:
        tones = {
            "agent_task_dispatched": "blue",
            "site_command_queued": "amber",
            "site_commands_polled": "cyan",
            "site_command_completed": "green",
            "action_executed": "green",
            "agent_message_created": "cyan",
            "knowledge_document_uploaded": "orange",
            "knowledge_folder_created": "blue",
            "site_registered": "green",
            "site_status_changed": "amber",
        }
        return tones.get(event_type, "blue")

    def list_tools(self, site_id: str = "") -> list[ToolRegistryItem]:
        sites = self.registry.list_sites()
        if site_id:
            sites = [site for site in sites if site.site_id == site_id]
        tools: list[ToolRegistryItem] = []
        for site in sites:
            for action in site.actions:
                tools.append(self._tool_registry_item(site, action))
        tools.sort(key=lambda item: (item.site_id, item.action_id))
        return tools

    def _find_run(self, run_id: str) -> TaskRun:
        for run in self.control.list_runs():
            if run.run_id == run_id:
                return run
        raise RunTraceError(f"未知运行记录：{run_id}")

    def _summary_from_run(self, run: TaskRun) -> RunSummary:
        site_name = run.site_id
        try:
            site_name = self.registry.get_site(run.site_id).name
        except ManifestError:
            pass

        return RunSummary(
            run_id=run.run_id,
            instance_id=run.instance_id,
            site_id=run.site_id,
            site_name=site_name,
            objective=run.objective,
            status=run.status,
            action_ids=self._action_ids(run),
            step_count=len(run.steps),
            waiting_for_target=self._waiting_for_target(run),
            duration_ms=self._duration_ms(run),
            created_at=run.created_at,
            updated_at=run.updated_at,
        )

    def _detail_from_run(self, run: TaskRun) -> RunDetail:
        return RunDetail(
            summary=self._summary_from_run(run),
            steps=run.steps,
            result=run.result,
            execution_result=dict(run.result.get("execution_result", {})),
        )

    def _timeline_for_run(
        self,
        run: TaskRun,
        audit_events: list[dict[str, Any]],
        handoffs: list[dict[str, Any]],
    ) -> list[TraceEvent]:
        timeline: list[TraceEvent] = [
            TraceEvent(
                event_id=f"{run.run_id}:created",
                event_type="run_created",
                title="任务已派发",
                message=run.objective,
                status=run.status,
                site_id=run.site_id,
                instance_id=run.instance_id,
                run_id=run.run_id,
                created_at=run.created_at,
                payload={"step_count": len(run.steps)},
            )
        ]

        for step in run.steps:
            action_id = str(step.get("action_id", ""))
            timeline.append(
                TraceEvent(
                    event_id=f"{run.run_id}:step:{step.get('step_id', action_id)}",
                    event_type="action_planned",
                    title="动作已规划",
                    message=str(step.get("description", action_id)),
                    status=str(step.get("status", run.status)),
                    site_id=run.site_id,
                    instance_id=run.instance_id,
                    run_id=run.run_id,
                    created_at=run.created_at,
                    payload=dict(step),
                )
            )

        for entry in audit_events:
            event_type = str(entry.get("event_type", "audit_event"))
            payload = dict(entry.get("payload", {}))
            timeline.append(
                TraceEvent(
                    event_id=str(entry.get("event_id", f"{run.run_id}:{event_type}")),
                    event_type=event_type,
                    title=self._audit_title(event_type),
                    message=self._audit_message(event_type, payload),
                    status=str(payload.get("status", run.status)),
                    site_id=str(payload.get("site_id", run.site_id)),
                    instance_id=str(payload.get("instance_id", run.instance_id)),
                    run_id=str(payload.get("run_id", run.run_id)),
                    created_at=str(entry.get("created_at", run.updated_at)),
                    payload=payload,
                )
            )

        for message in handoffs:
            timeline.append(
                TraceEvent(
                    event_id=str(message.get("message_id", f"{run.run_id}:handoff")),
                    event_type="agent_handoff",
                    title="Agent 交接消息",
                    message=str(message.get("content", "")),
                    status="completed",
                    site_id=str(message.get("to_site_id", run.site_id)),
                    instance_id=str(message.get("to_instance_id", "")),
                    run_id=run.run_id,
                    created_at=str(message.get("created_at", run.updated_at)),
                    payload=message,
                )
            )

        if self._waiting_for_target(run):
            timeline.append(
                TraceEvent(
                    event_id=f"{run.run_id}:waiting-target",
                    event_type="target_waiting",
                    title="任务已入队",
                    message="任务已入队，等待目标网页领取",
                    status=run.status,
                    site_id=run.site_id,
                    instance_id=run.instance_id,
                    run_id=run.run_id,
                    created_at=run.updated_at,
                    payload={},
                )
            )

        if run.status in TERMINAL_RUN_STATUSES:
            timeline.append(
                TraceEvent(
                    event_id=f"{run.run_id}:finished",
                    event_type="run_finished",
                    title=self._finish_title(run.status),
                    message=str(run.result.get("execution_result", {}).get("message", "")),
                    status=run.status,
                    site_id=run.site_id,
                    instance_id=run.instance_id,
                    run_id=run.run_id,
                    created_at=run.updated_at,
                    payload=dict(run.result.get("execution_result", {})),
                )
            )

        timeline.sort(key=lambda item: item.created_at)
        return timeline

    def _tool_invocations_for_run(
        self,
        run: TaskRun,
        audit_events: list[dict[str, Any]],
    ) -> list[ToolInvocation]:
        invocations: list[ToolInvocation] = []
        for step in run.steps:
            action_id = str(step.get("action_id", ""))
            action = self._get_action_or_none(run.site_id, action_id)
            duration_ms = self._duration_from_audit(action_id, audit_events)
            invocations.append(
                ToolInvocation(
                    invocation_id=f"{run.run_id}:{step.get('step_id', action_id)}",
                    site_id=run.site_id,
                    action_id=action_id,
                    description=action.description if action else str(step.get("description", "")),
                    executor=action.executor.to_dict() if action else {},
                    risk_level=action.risk_level if action else str(step.get("risk_level", "")),
                    requires_confirm=action.requires_confirm if action else bool(step.get("requires_confirm", False)),
                    permission=action.permission if action else "",
                    status=str(step.get("status", run.status)),
                    duration_ms=duration_ms,
                    inputs=[item.to_dict() for item in action.inputs] if action else [],
                    result=dict(run.result.get("execution_result", {})),
                )
            )
        return invocations

    def _audit_events_for_run(self, run: TaskRun) -> list[dict[str, Any]]:
        action_ids = set(self._action_ids(run))
        matched: list[dict[str, Any]] = []
        for entry in self.audit_log.tail(limit=1000):
            payload = dict(entry.get("payload", {}))
            if payload.get("run_id") == run.run_id:
                matched.append(entry)
                continue
            if payload.get("site_id") != run.site_id:
                continue
            action_id = str(payload.get("action_id", ""))
            if action_id and action_id in action_ids:
                matched.append(entry)
        matched.sort(key=lambda item: str(item.get("created_at", "")))
        return matched

    def _handoffs_for_run(self, run: TaskRun) -> list[dict[str, Any]]:
        messages = self.control.list_agent_messages(instance_id=run.instance_id)
        linked: list[dict[str, Any]] = []
        for message in messages:
            payload = dict(message.payload)
            if payload.get("upstream_run_id") == run.run_id or message.to_instance_id == run.instance_id:
                linked.append(message.to_dict())
        linked.sort(key=lambda item: str(item.get("created_at", "")))
        return linked

    def _tool_registry_item(self, site: SiteAgent, action: ActionManifest) -> ToolRegistryItem:
        return ToolRegistryItem(
            tool_id=f"{site.site_id}.{action.action_id}",
            site_id=site.site_id,
            site_name=site.name,
            site_status=site.status,
            owner=site.owner,
            version=site.version,
            action_id=action.action_id,
            description=action.description,
            page_match=action.page_match,
            inputs=[item.to_dict() for item in action.inputs],
            executor=action.executor.to_dict(),
            risk_level=action.risk_level,
            requires_confirm=action.requires_confirm,
            permission=action.permission,
            examples=action.examples,
        )

    def _get_action_or_none(self, site_id: str, action_id: str) -> ActionManifest | None:
        if not action_id:
            return None
        try:
            return self.registry.get_action(site_id, action_id)
        except ManifestError:
            return None

    @staticmethod
    def _action_ids(run: TaskRun) -> list[str]:
        action_ids: list[str] = []
        for step in run.steps:
            action_id = str(step.get("action_id", ""))
            if action_id:
                action_ids.append(action_id)
        return action_ids

    @staticmethod
    def _waiting_for_target(run: TaskRun) -> bool:
        return (
            run.result.get("type") == "action_request"
            and not run.result.get("execution_result")
            and run.status in WAITING_RUN_STATUSES
        )

    @staticmethod
    def _duration_ms(run: TaskRun) -> int | None:
        if run.status not in TERMINAL_RUN_STATUSES:
            return None
        started = RunTraceService._datetime_from_iso(run.created_at)
        finished = RunTraceService._datetime_from_iso(run.updated_at)
        if started is None or finished is None:
            return None
        return max(round((finished - started).total_seconds() * 1000), 0)

    @staticmethod
    def _duration_from_audit(
        action_id: str,
        audit_events: list[dict[str, Any]],
    ) -> int | None:
        for entry in audit_events:
            payload = dict(entry.get("payload", {}))
            if payload.get("action_id") != action_id:
                continue
            duration = payload.get("duration_ms")
            if isinstance(duration, (int, float)):
                return round(duration)
        return None

    @staticmethod
    def _datetime_from_iso(value: str) -> datetime | None:
        try:
            return datetime.fromisoformat(value.replace("Z", "+00:00"))
        except ValueError:
            return None

    @staticmethod
    def _date_from_iso(value: str) -> date | None:
        parsed = RunTraceService._datetime_from_iso(value)
        if parsed is None:
            return None
        return parsed.astimezone(timezone.utc).date()

    @staticmethod
    def _audit_title(event_type: str) -> str:
        titles = {
            "agent_instance_created": "专员实例已创建",
            "agent_instance_status_changed": "专员状态已更新",
            "agent_task_dispatched": "任务调度记录",
            "site_command_queued": "目标网页命令已入队",
            "site_commands_polled": "目标网页已领取命令",
            "site_command_completed": "目标网页回传结果",
            "action_executed": "动作执行审计",
            "agent_message_created": "Agent 交接消息",
            "knowledge_folder_created": "知识分类已创建",
            "knowledge_document_uploaded": "知识文档已上传",
            "site_registered": "Agent 已注册",
            "site_status_changed": "Agent 状态已更新",
        }
        return titles.get(event_type, event_type)

    @staticmethod
    def _audit_message(event_type: str, payload: dict[str, Any]) -> str:
        if event_type == "site_command_queued":
            return "任务已入队，等待目标网页领取"
        if event_type == "site_command_completed":
            return str(payload.get("status", "completed"))
        if event_type == "action_executed":
            return str(payload.get("action_id", ""))
        if event_type == "agent_message_created":
            return str(payload.get("channel", "handoff"))
        if event_type == "knowledge_document_uploaded":
            return str(payload.get("name", ""))
        if event_type == "knowledge_folder_created":
            return str(payload.get("name", ""))
        if event_type in {"agent_instance_created", "agent_instance_status_changed"}:
            return str(payload.get("instance_id", ""))
        if event_type in {"site_registered", "site_status_changed"}:
            return str(payload.get("site_id", ""))
        return str(payload.get("objective", payload.get("message", "")))

    @staticmethod
    def _finish_title(status: str) -> str:
        titles = {
            "completed": "任务已完成",
            "failed": "任务执行失败",
            "cancelled": "任务已取消",
        }
        return titles.get(status, "任务已结束")

    @staticmethod
    def _now() -> str:
        return datetime.now(timezone.utc).isoformat()
