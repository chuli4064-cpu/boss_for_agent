from __future__ import annotations

import base64
import json
import re
import uuid
from copy import deepcopy
from datetime import datetime
from pathlib import Path
from typing import Any


class KnowledgeError(ValueError):
    pass


DEFAULT_STATS = [
    {"title": "资料总数", "value": "128", "description": "所有文档资料总数", "icon": "FileText", "tone": "blue"},
    {"title": "文件夹数", "value": "12", "description": "文件夹分类总数", "icon": "Folder", "tone": "green"},
    {"title": "本周上传", "value": "18", "description": "本周新增文件数", "icon": "CloudUpload", "tone": "purple"},
    {"title": "可被 Agent 引用", "value": "96", "description": "可供 Agent 引用的资料", "icon": "Bot", "tone": "blue"},
]

DEFAULT_FOLDERS = [
    {"id": "all", "name": "全部资料", "count": 128},
    {"id": "policy", "name": "公司制度", "count": 18},
    {"id": "project", "name": "项目资料", "count": 32},
    {"id": "product", "name": "产品文档", "count": 21},
    {"id": "tech", "name": "技术文档", "count": 26},
    {"id": "contract", "name": "合同资料", "count": 9},
    {"id": "training", "name": "培训资料", "count": 14},
    {"id": "meeting", "name": "会议纪要", "count": 8},
    {"id": "marketing", "name": "市场资料", "count": 11},
    {"id": "finance", "name": "财务资料", "count": 6},
]

DEFAULT_DOCUMENTS = [
    {
        "id": "doc-company-handbook",
        "name": "企业介绍手册.pdf",
        "type": "PDF",
        "category": "公司制度",
        "size": "4.2MB",
        "uploader": "Admin",
        "updatedAt": "今天 10:24",
        "status": "已索引",
        "uploadedAt": "2025-06-16 10:24",
        "lastUpdatedAt": "2025-06-16 10:24",
        "permissions": ["管理员", "产品团队", "销售团队"],
        "agents": ["Search Agent", "Analysis Agent", "Writer Agent"],
        "tags": ["企业介绍", "公司制度", "对外材料"],
        "summary": "本文档为公司对外介绍手册，包含公司简介、发展历程、组织结构、核心业务、产品与解决方案、技术优势、服务范围及典型客户等内容，适用于对外展示与合作交流场景。",
    },
    {
        "id": "doc-project-requirement",
        "name": "项目需求说明书.docx",
        "type": "Word",
        "category": "项目资料",
        "size": "1.8MB",
        "uploader": "李工",
        "updatedAt": "昨天 16:45",
        "status": "已索引",
        "uploadedAt": "2025-06-15 16:45",
        "lastUpdatedAt": "2025-06-15 16:45",
        "permissions": ["项目团队", "产品团队", "技术团队"],
        "agents": ["Analysis Agent", "Writer Agent"],
        "tags": ["项目需求", "需求评审", "交付范围"],
        "summary": "该文档整理项目目标、业务范围、关键功能、交付节点和验收标准，用于项目启动、需求评审和后续开发对齐。",
    },
    {
        "id": "doc-product-list",
        "name": "产品功能清单.xlsx",
        "type": "Excel",
        "category": "产品文档",
        "size": "860KB",
        "uploader": "王经理",
        "updatedAt": "2 天前",
        "status": "未索引",
        "uploadedAt": "2025-06-14 14:08",
        "lastUpdatedAt": "2025-06-14 14:08",
        "permissions": ["产品团队", "销售团队"],
        "agents": ["Search Agent"],
        "tags": ["产品功能", "清单", "版本规划"],
        "summary": "该表格汇总产品模块、功能项、优先级、负责人和版本计划，适合用于产品规划、销售答疑和版本范围确认。",
    },
    {
        "id": "doc-training",
        "name": "员工培训资料.pptx",
        "type": "PPT",
        "category": "培训资料",
        "size": "6.5MB",
        "uploader": "HR",
        "updatedAt": "3 天前",
        "status": "已索引",
        "uploadedAt": "2025-06-13 11:30",
        "lastUpdatedAt": "2025-06-13 11:30",
        "permissions": ["管理员", "人事团队", "全员"],
        "agents": ["Writer Agent"],
        "tags": ["员工培训", "入职培训", "制度宣导"],
        "summary": "该演示文稿面向新员工培训，包含组织介绍、制度说明、协作流程、信息安全和常见问题，便于统一培训口径。",
    },
    {
        "id": "doc-contract-template",
        "name": "合同模板汇总.docx",
        "type": "Word",
        "category": "合同资料",
        "size": "2.3MB",
        "uploader": "法务部",
        "updatedAt": "4 天前",
        "status": "已索引",
        "uploadedAt": "2025-06-12 09:42",
        "lastUpdatedAt": "2025-06-12 09:42",
        "permissions": ["管理员", "法务部", "销售团队"],
        "agents": ["Search Agent", "Writer Agent"],
        "tags": ["合同模板", "法务", "销售支持"],
        "summary": "该文档集中管理常用合同模板、条款说明和使用边界，帮助销售与法务团队快速选择合适模板。",
    },
    {
        "id": "doc-review-meeting",
        "name": "会议纪要_产品评审.pdf",
        "type": "PDF",
        "category": "会议纪要",
        "size": "1.1MB",
        "uploader": "产品部",
        "updatedAt": "5 天前",
        "status": "处理中",
        "uploadedAt": "2025-06-11 18:12",
        "lastUpdatedAt": "2025-06-11 18:12",
        "permissions": ["产品团队", "技术团队"],
        "agents": ["Search Agent"],
        "tags": ["会议纪要", "产品评审", "待办"],
        "summary": "该纪要记录产品评审结论、争议点、后续负责人和待办事项，当前仍在索引处理中。",
    },
    {
        "id": "doc-market-report",
        "name": "市场调研报告.pdf",
        "type": "PDF",
        "category": "市场资料",
        "size": "8.4MB",
        "uploader": "市场部",
        "updatedAt": "6 天前",
        "status": "已索引",
        "uploadedAt": "2025-06-10 15:20",
        "lastUpdatedAt": "2025-06-10 15:20",
        "permissions": ["管理员", "市场部", "产品团队"],
        "agents": ["Search Agent", "Analysis Agent"],
        "tags": ["市场调研", "行业分析", "竞品"],
        "summary": "该报告分析行业趋势、目标客户、竞品动态和市场机会，支持产品路线、销售策略和管理层决策。",
    },
    {
        "id": "doc-finance-rule",
        "name": "财务报销规范.docx",
        "type": "Word",
        "category": "财务资料",
        "size": "720KB",
        "uploader": "财务部",
        "updatedAt": "7 天前",
        "status": "已索引",
        "uploadedAt": "2025-06-09 10:10",
        "lastUpdatedAt": "2025-06-09 10:10",
        "permissions": ["管理员", "财务部", "全员"],
        "agents": ["Search Agent", "Writer Agent"],
        "tags": ["报销规范", "财务制度", "流程"],
        "summary": "该文档说明费用报销范围、审批流程、发票要求、附件规范和常见退回原因，便于员工按标准提交报销。",
    },
]

DEFAULT_RECENT_UPLOADS = [
    {"id": "recent-tech-template", "name": "技术方案模板.docx", "type": "Word", "category": "技术文档", "uploader": "张工", "time": "今天 09:18", "size": "1.2MB"},
    {"id": "recent-customer-sheet", "name": "客户信息统计表.xlsx", "type": "Excel", "category": "项目资料", "uploader": "李工", "time": "今天 08:47", "size": "540KB"},
    {"id": "recent-product-deck", "name": "产品演示文稿.pptx", "type": "PPT", "category": "产品文档", "uploader": "王经理", "time": "昨天 17:32", "size": "3.6MB"},
]


class KnowledgeService:
    def __init__(self, store_path: Path, files_dir: Path) -> None:
        self.store_path = store_path
        self.files_dir = files_dir
        self.store_path.parent.mkdir(parents=True, exist_ok=True)
        self.files_dir.mkdir(parents=True, exist_ok=True)
        if not self.store_path.exists():
            self._save_store(self._seed_store())

    def get_center(self) -> dict[str, Any]:
        store = self._load_store()
        return {
            "stats": store["stats"],
            "folders": store["folders"],
            "documents": store["documents"],
            "recentUploads": store["recentUploads"][:3],
            "selectedDocumentId": store["documents"][0]["id"] if store["documents"] else "",
        }

    def create_folder(self, name: str) -> dict[str, Any]:
        normalized = name.strip()
        if not normalized:
            raise KnowledgeError("文件夹名称不能为空")

        store = self._load_store()
        if any(item["name"] == normalized for item in store["folders"]):
            raise KnowledgeError("文件夹已存在")

        store["folders"].append({"id": self._folder_id(normalized), "name": normalized, "count": 0})
        self._increment_stat(store, "文件夹数", 1)
        self._save_store(store)
        return self.get_center()

    def create_document(self, payload: dict[str, Any]) -> dict[str, Any]:
        name = str(payload.get("name", "")).strip()
        if not name:
            raise KnowledgeError("文件名不能为空")
        file_type = self._file_type(name)
        category = str(payload.get("category", "")).strip() or "公司制度"
        uploader = str(payload.get("uploader", "")).strip() or "Admin"
        content_base64 = str(payload.get("content_base64", ""))
        file_bytes = base64.b64decode(content_base64) if content_base64 else b""
        size_bytes = int(payload.get("size_bytes") or len(file_bytes))
        now = datetime.now()
        document_id = f"doc-{now.strftime('%Y%m%d%H%M%S')}-{uuid.uuid4().hex[:8]}"
        storage_path = ""
        if file_bytes:
            storage_name = f"{document_id}{Path(name).suffix.lower()}"
            target = (self.files_dir / storage_name).resolve()
            if not str(target).startswith(str(self.files_dir.resolve())):
                raise KnowledgeError("文件名无效")
            target.write_bytes(file_bytes)
            storage_path = storage_name

        document = {
            "id": document_id,
            "name": name,
            "type": file_type,
            "category": category,
            "size": self._format_size(size_bytes),
            "uploader": uploader,
            "updatedAt": "刚刚",
            "status": "未索引",
            "uploadedAt": now.strftime("%Y-%m-%d %H:%M"),
            "lastUpdatedAt": now.strftime("%Y-%m-%d %H:%M"),
            "permissions": ["管理员"],
            "agents": [],
            "tags": [category, file_type],
            "summary": "文件已上传到企业资料库，等待后续补充摘要或索引处理。",
            "storagePath": storage_path,
            "downloadUrl": f"/api/knowledge/documents/{document_id}/download",
        }

        store = self._load_store()
        self._ensure_category_folder(store, category)
        store["documents"].insert(0, document)
        store["recentUploads"].insert(0, {
            "id": f"recent-{document_id}",
            "name": name,
            "type": file_type,
            "category": category,
            "uploader": uploader,
            "time": "刚刚",
            "size": document["size"],
        })
        store["recentUploads"] = store["recentUploads"][:8]
        self._increment_folder(store, "全部资料", 1)
        self._increment_folder(store, category, 1)
        self._increment_stat(store, "资料总数", 1)
        self._increment_stat(store, "本周上传", 1)
        self._save_store(store)
        return {"document": document, "center": self.get_center()}

    def get_document_file(self, document_id: str) -> tuple[str, bytes]:
        store = self._load_store()
        document = next((item for item in store["documents"] if item["id"] == document_id), None)
        if not document:
            raise KnowledgeError("文件不存在")

        storage_path = str(document.get("storagePath", ""))
        if storage_path:
            target = (self.files_dir / storage_path).resolve()
            if not str(target).startswith(str(self.files_dir.resolve())) or not target.exists():
                raise KnowledgeError("文件内容不存在")
            return str(document["name"]), target.read_bytes()

        content = f"{document['name']}\n\n分类：{document['category']}\n上传人：{document['uploader']}\n摘要：{document['summary']}\n"
        return str(document["name"]), content.encode("utf-8")

    def _seed_store(self) -> dict[str, Any]:
        return {
            "stats": deepcopy(DEFAULT_STATS),
            "folders": deepcopy(DEFAULT_FOLDERS),
            "documents": deepcopy(DEFAULT_DOCUMENTS),
            "recentUploads": deepcopy(DEFAULT_RECENT_UPLOADS),
        }

    def _load_store(self) -> dict[str, Any]:
        with self.store_path.open("r", encoding="utf-8") as handle:
            return json.load(handle)

    def _save_store(self, store: dict[str, Any]) -> None:
        with self.store_path.open("w", encoding="utf-8") as handle:
            json.dump(store, handle, ensure_ascii=False, indent=2)

    def _ensure_category_folder(self, store: dict[str, Any], category: str) -> None:
        if any(item["name"] == category for item in store["folders"]):
            return
        store["folders"].append({"id": self._folder_id(category), "name": category, "count": 0})
        self._increment_stat(store, "文件夹数", 1)

    def _increment_folder(self, store: dict[str, Any], name: str, delta: int) -> None:
        for folder in store["folders"]:
            if folder["name"] == name:
                folder["count"] = int(folder["count"]) + delta
                return

    def _increment_stat(self, store: dict[str, Any], title: str, delta: int) -> None:
        for stat in store["stats"]:
            if stat["title"] == title:
                stat["value"] = str(int(stat["value"]) + delta)
                return

    def _folder_id(self, name: str) -> str:
        safe = re.sub(r"[^0-9A-Za-z\u4e00-\u9fff]+", "-", name).strip("-")
        return f"folder-{safe or uuid.uuid4().hex[:8]}"

    def _file_type(self, name: str) -> str:
        suffix = Path(name).suffix.lower()
        if suffix == ".pdf":
            return "PDF"
        if suffix in {".doc", ".docx"}:
            return "Word"
        if suffix in {".xls", ".xlsx"}:
            return "Excel"
        if suffix in {".ppt", ".pptx"}:
            return "PPT"
        raise KnowledgeError("仅支持 Word、PDF、Excel、PPT 文件")

    def _format_size(self, size_bytes: int) -> str:
        if size_bytes < 1024 * 1024:
            return f"{max(1, round(size_bytes / 1024))}KB"
        return f"{size_bytes / (1024 * 1024):.1f}MB"
