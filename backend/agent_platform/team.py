from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

from .agentscope_adapter import AgentScopeUnavailableError, build_registered_tool_schemas
from .registry import ActionRegistry


class AgentTeamCoordinator:
    def __init__(self, root_dir: Path, registry: ActionRegistry) -> None:
        self.root_dir = root_dir
        self.registry = registry
        self.prompt_path = root_dir / "data" / "prompts" / "agent-team-prompts.json"

    def build_plan(self, objective: str, payload: dict[str, Any]) -> dict[str, Any]:
        text = objective.strip()
        urls = dict(payload.get("urls", {}))
        material = self._material_inputs(text, dict(payload.get("material", {})))
        hr_task = self._hr_task_inputs(text, dict(payload.get("hr_task", {})), material)
        assignments: list[dict[str, Any]] = []

        if self._needs_fill_agent(text, material):
            assignments.append(
                {
                    "assignment_id": "fill-agent-workbench-1",
                    "site_id": "fill-agent-workbench",
                    "agent_role": "资料源工作台专员",
                    "objective": "创建资料集并传入资料",
                    "depends_on": [],
                    "page_context": {
                        "url": urls.get("fill-agent-workbench", "http://127.0.0.1:8003/"),
                        "title": "资料源智能工作台",
                        "path": "/",
                        "visible_fields": {
                            "name": material["name"],
                            "document_name": material["document_name"],
                            "content": material["content"],
                        },
                        "permissions": [
                            "fill_agent.read",
                            "fill_agent.navigate",
                            "fill_agent.write",
                            "fill_agent.ask",
                            "fill_agent.organize",
                            "fill_agent.upload",
                        ],
                    },
                    "expected_output": "返回资料集创建和资料上传结果",
                }
            )

        if self._needs_hr_agent(text, hr_task):
            assignments.append(
                {
                    "assignment_id": "hr-task-portal-1",
                    "site_id": "hr-task-portal",
                    "agent_role": "人事任务台专员",
                    "objective": "创建人事待办",
                    "depends_on": ["fill-agent-workbench-1"] if assignments else [],
                    "page_context": {
                        "url": urls.get("hr-task-portal", "http://127.0.0.1:8004/"),
                        "title": "人事任务台",
                        "path": "/",
                        "visible_fields": {
                            "employee_name": hr_task["employee_name"],
                            "task_title": hr_task["task_title"],
                            "source_material": hr_task["source_material"],
                        },
                        "permissions": [
                            "hr_task.read",
                            "hr_task.write",
                            "hr_task.announce",
                        ],
                    },
                    "expected_output": "返回新建待办的编号和状态",
                }
            )

        handoffs = []
        if len(assignments) >= 2:
            handoffs.append(
                {
                    "from_assignment_id": "fill-agent-workbench-1",
                    "from_site_id": "fill-agent-workbench",
                    "to_assignment_id": "hr-task-portal-1",
                    "to_site_id": "hr-task-portal",
                    "channel": "material_packet",
                    "content": (
                        f"资料源工作台专员已准备资料包：资料集《{material['name']}》，"
                        f"文档《{material['document_name']}》。请人事任务台专员基于该资料"
                        f"为 {hr_task['employee_name']} 创建待办《{hr_task['task_title']}》。"
                    ),
                    "payload": {
                        "notebook_name": material["name"],
                        "document_name": material["document_name"],
                        "content": material["content"],
                        "employee_name": hr_task["employee_name"],
                        "task_title": hr_task["task_title"],
                    },
                }
            )

        return {
            "type": "boss_plan",
            "version": "v2",
            "objective": text,
            "framework": "agentscope",
            "framework_status": self._agentscope_status(assignments),
            "prompts": self.load_prompts(),
            "assignments": assignments,
            "handoffs": handoffs,
            "summary": self._summary(assignments, handoffs),
        }

    def load_prompts(self) -> dict[str, Any]:
        if not self.prompt_path.exists():
            return {}
        with self.prompt_path.open("r", encoding="utf-8") as handle:
            return json.load(handle)

    def _agentscope_status(self, assignments: list[dict[str, Any]]) -> dict[str, Any]:
        tool_counts: dict[str, int] = {}
        try:
            for assignment in assignments:
                site = self.registry.get_site(assignment["site_id"])
                tool_counts[site.site_id] = len(build_registered_tool_schemas(site.actions))
        except AgentScopeUnavailableError as exc:
            return {
                "enabled": False,
                "mode": "platform-message-bus",
                "reason": str(exc),
                "tool_counts": tool_counts,
            }
        return {
            "enabled": True,
            "mode": "agentscope-tool-boundary-plus-platform-message-bus",
            "reason": "AgentScope external tool schema 已为参与专员生成",
            "tool_counts": tool_counts,
        }

    @staticmethod
    def _needs_fill_agent(text: str, material: dict[str, str]) -> bool:
        return bool(material["content"]) or any(word in text for word in ("8003", "资料集", "资料源", "文档"))

    @staticmethod
    def _needs_hr_agent(text: str, hr_task: dict[str, str]) -> bool:
        return bool(hr_task["employee_name"]) or any(word in text for word in ("8004", "人事", "员工", "入职", "待办"))

    def _material_inputs(self, text: str, explicit: dict[str, Any]) -> dict[str, str]:
        name = self._clean(str(explicit.get("name") or "")) or self._extract_first(
            text,
            [
                r"资料集(?:名称|名字|名)?(?:叫|为|是|：|:)\s*([^，。；;\n]+)",
                r"(?:新建|创建)(?:一个)?资料集(?:，|,|\s)*(?:叫|名为|名称为|名称是)\s*([^，。；;\n]+)",
            ],
        )
        content = self._clean_long(str(explicit.get("content") or "")) or self._extract_content(text)
        document_name = self._clean(str(explicit.get("document_name") or "")) or self._extract_first(
            text,
            [
                r"文档(?:名称|名字|名)?(?:叫|为|是|：|:)\s*([^，。；;\n]+)",
                r"文件(?:名称|名字|名)?(?:叫|为|是|：|:)\s*([^，。；;\n]+)",
            ],
        )
        if not name:
            name = "老板指派资料集"
        if not document_name:
            document_name = f"{self._safe_filename(name)}.txt"
        if not content:
            content = "老板未提供明确资料内容，请目标专员创建空白资料记录并等待补充。"
        return {
            "name": name,
            "document_name": document_name,
            "content": content,
        }

    def _hr_task_inputs(
        self,
        text: str,
        explicit: dict[str, Any],
        material: dict[str, str],
    ) -> dict[str, str]:
        employee_name = self._clean(str(explicit.get("employee_name") or "")) or self._extract_first(
            text,
            [
                r"员工(?:姓名|名字|名)?(?:叫|为|是|：|:)\s*([^，。；;\n]+)",
                r"(?:为|给)\s*([^，。；;\n]{1,16})(?:创建|新建|安排|生成).{0,8}(?:待办|任务|入职)",
            ],
        )
        task_title = self._clean(str(explicit.get("task_title") or "")) or self._extract_first(
            text,
            [
                r"待办(?:标题|名称|名)?(?:叫|为|是|：|:)\s*([^，。；;\n]+)",
                r"任务(?:标题|名称|名)?(?:叫|为|是|：|:)\s*([^，。；;\n]+)",
            ],
        )
        source_material = self._clean_long(str(explicit.get("source_material") or "")) or material["content"]
        if not employee_name:
            employee_name = "待分配员工"
        if not task_title:
            task_title = f"跟进资料：{material['name']}"
        return {
            "employee_name": employee_name,
            "task_title": task_title,
            "source_material": source_material,
        }

    @staticmethod
    def _summary(assignments: list[dict[str, Any]], handoffs: list[dict[str, Any]]) -> str:
        if not assignments:
            return "没有识别到可派发的网站专员任务"
        names = "、".join(item["agent_role"] for item in assignments)
        if handoffs:
            return f"将按顺序调度 {names}，并在两个专员之间传递资料包。"
        return f"将调度 {names} 执行任务。"

    @staticmethod
    def _extract_first(text: str, patterns: list[str]) -> str:
        for pattern in patterns:
            match = re.search(pattern, text, flags=re.IGNORECASE)
            if match:
                return AgentTeamCoordinator._clean(match.group(1))
        return ""

    @staticmethod
    def _extract_content(text: str) -> str:
        patterns = [
            r"(?:资料内容|内容|正文|材料|要传入的资料|传入资料)(?:是|为|：|:)\s*([\s\S]+)$",
            r"(?:资料内容|内容|正文|材料|要传入的资料|传入资料)\s+([\s\S]+)$",
        ]
        for pattern in patterns:
            match = re.search(pattern, text, flags=re.IGNORECASE)
            if match:
                return AgentTeamCoordinator._clean_long(match.group(1))
        colon_index = max(text.rfind("："), text.rfind(":"))
        if colon_index >= 0 and len(text) - colon_index > 8:
            return AgentTeamCoordinator._clean_long(text[colon_index + 1 :])
        return ""

    @staticmethod
    def _safe_filename(value: str) -> str:
        safe = re.sub(r'[\\/:*?"<>|]', "_", value).strip()
        return safe or "老板指派资料"

    @staticmethod
    def _clean(value: str) -> str:
        return value.strip().strip("\"'“”‘’").rstrip("，。；;,").strip()

    @staticmethod
    def _clean_long(value: str) -> str:
        cleaned = value.strip().strip("\"'“”‘’：:").strip()
        for marker in ("然后让", "然后请", "并让", "再让", "接着让", "随后让"):
            index = cleaned.find(marker)
            if index > 0:
                return cleaned[:index].rstrip("，,；; ").strip()
        return cleaned
