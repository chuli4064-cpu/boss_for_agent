import { del, get, post, put } from "./client";
import type { KnowledgeCenterData, KnowledgeDocument, KnowledgeFolder } from "../data/mockKnowledge";

export function getKnowledgeCenter() {
  return get<KnowledgeCenterData>("/knowledge");
}

export function listKnowledgeFolders() {
  return get<KnowledgeFolder[]>("/knowledge/folders");
}

export function createKnowledgeFolder(name: string) {
  return post<KnowledgeFolder>("/knowledge/folders", { name });
}

export function updateKnowledgeFolder(id: string, payload: Partial<KnowledgeFolder>) {
  return put<KnowledgeFolder>(`/knowledge/folders/${encodeURIComponent(id)}`, payload);
}

export function deleteKnowledgeFolder(id: string) {
  return del<{ success: boolean }>(`/knowledge/folders/${encodeURIComponent(id)}`);
}

export function listKnowledgeDocuments() {
  return get<KnowledgeDocument[]>("/knowledge/documents");
}

export function getKnowledgeDocument(id: string) {
  return get<KnowledgeDocument>(`/knowledge/documents/${encodeURIComponent(id)}`);
}

export function createKnowledgeDocument(payload: Partial<KnowledgeDocument>) {
  return post<KnowledgeDocument>("/knowledge/documents", payload);
}

export function updateKnowledgeDocument(id: string, payload: Partial<KnowledgeDocument>) {
  return put<KnowledgeDocument>(`/knowledge/documents/${encodeURIComponent(id)}`, payload);
}

export function deleteKnowledgeDocument(id: string) {
  return del<{ success: boolean }>(`/knowledge/documents/${encodeURIComponent(id)}`);
}

export function uploadKnowledgeDocument(payload: {
  name: string;
  category: string;
  uploader: string;
  size_bytes: number;
  content_base64: string;
}) {
  const sizeMb = payload.size_bytes / 1024 / 1024;
  return post<KnowledgeDocument>("/knowledge/upload", {
    name: payload.name,
    category: payload.category,
    uploader: payload.uploader,
    size: sizeMb >= 1 ? `${sizeMb.toFixed(1)}MB` : `${Math.max(1, Math.round(payload.size_bytes / 1024))}KB`,
    type: inferFileType(payload.name),
    status: "未索引",
    uploadedAt: new Date().toISOString(),
    lastUpdatedAt: new Date().toISOString(),
    permissions: ["管理员"],
    agents: [],
    tags: [payload.category],
    summary: `${payload.name} 已上传到 SQLite MVP 后端。`,
  });
}

export function knowledgeDownloadUrl(documentId: string) {
  return `${import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api"}/knowledge/documents/${encodeURIComponent(documentId)}/download`;
}

function inferFileType(name: string): KnowledgeDocument["type"] {
  const lower = name.toLowerCase();
  if (lower.endsWith(".doc") || lower.endsWith(".docx")) return "Word";
  if (lower.endsWith(".xls") || lower.endsWith(".xlsx")) return "Excel";
  if (lower.endsWith(".ppt") || lower.endsWith(".pptx")) return "PPT";
  return "PDF";
}
