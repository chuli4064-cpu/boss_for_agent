import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import {
  createKnowledgeFolder,
  deleteKnowledgeDocument,
  deleteKnowledgeFolder,
  getKnowledgeCenter,
  knowledgeDownloadUrl,
  updateKnowledgeDocument,
  updateKnowledgeFolder,
  uploadKnowledgeDocument,
} from "../api/knowledgeApi";
import { DocumentDetailPanel } from "../components/knowledge/DocumentDetailPanel";
import { DocumentTable } from "../components/knowledge/DocumentTable";
import { FolderSidebar } from "../components/knowledge/FolderSidebar";
import { KnowledgeHeader } from "../components/knowledge/KnowledgeHeader";
import { KnowledgeStats } from "../components/knowledge/KnowledgeStats";
import { RecentUploads } from "../components/knowledge/RecentUploads";
import type { KnowledgeCenterData, KnowledgeDocument, KnowledgeFileType } from "../data/mockKnowledge";
import { documents as mockDocuments, folders as mockFolders, recentUploads as mockRecentUploads, stats as mockStats } from "../data/mockKnowledge";

function parseSize(size: string): number {
  if (size.endsWith("KB")) return Number(size.replace("KB", "")) / 1024;
  if (size.endsWith("MB")) return Number(size.replace("MB", ""));
  return Number(size) || 0;
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      resolve(result.includes(",") ? result.split(",")[1] : result);
    };
    reader.onerror = () => reject(new Error("读取文件失败"));
    reader.readAsDataURL(file);
  });
}

export function KnowledgePage() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [center, setCenter] = useState<KnowledgeCenterData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [isFallback, setIsFallback] = useState(false);
  const [error, setError] = useState("");
  const [selectedFolderId, setSelectedFolderId] = useState("all");
  const [selectedDocumentId, setSelectedDocumentId] = useState("");
  const [searchValue, setSearchValue] = useState("");
  const [typeFilter, setTypeFilter] = useState<KnowledgeFileType | "全部类型">("全部类型");
  const [sortValue, setSortValue] = useState("最近更新");

  const loadKnowledge = useCallback(async (preferredDocumentId?: string) => {
    setIsLoading(true);
    setError("");
    try {
      const nextCenter = await getKnowledgeCenter();
      setCenter(nextCenter);
      setSelectedDocumentId((current) => preferredDocumentId || current || nextCenter.selectedDocumentId);
      setIsFallback(false);
    } catch (err) {
      const fallbackCenter = {
        stats: mockStats,
        folders: mockFolders,
        documents: mockDocuments,
        recentUploads: mockRecentUploads,
        selectedDocumentId: mockDocuments[0]?.id ?? "",
      };
      setCenter(fallbackCenter);
      setSelectedDocumentId((current) => preferredDocumentId || current || fallbackCenter.selectedDocumentId);
      setIsFallback(true);
      setError(`${err instanceof Error ? err.message : "知识中心数据加载失败"}，已切换 mock fallback。`);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadKnowledge();
  }, [loadKnowledge]);

  const folders = center?.folders ?? [];
  const documents = center?.documents ?? [];
  const stats = center?.stats ?? [];
  const recentUploads = center?.recentUploads ?? [];
  const selectedFolder = folders.find((folder) => folder.id === selectedFolderId);

  const visibleDocuments = useMemo(() => {
    const keyword = searchValue.trim().toLowerCase();
    const filtered = documents.filter((document) => {
      const matchFolder = selectedFolderId === "all" || document.category === selectedFolder?.name;
      const matchType = typeFilter === "全部类型" || document.type === typeFilter;
      const matchKeyword =
        !keyword ||
        document.name.toLowerCase().includes(keyword) ||
        document.uploader.toLowerCase().includes(keyword) ||
        document.category.toLowerCase().includes(keyword) ||
        document.tags.some((tag) => tag.toLowerCase().includes(keyword));

      return matchFolder && matchType && matchKeyword;
    });

    if (sortValue === "文件名") {
      return [...filtered].sort((left, right) => left.name.localeCompare(right.name, "zh-CN"));
    }
    if (sortValue === "大小") {
      return [...filtered].sort((left, right) => parseSize(right.size) - parseSize(left.size));
    }
    return filtered;
  }, [searchValue, selectedFolder?.name, selectedFolderId, sortValue, typeFilter]);

  useEffect(() => {
    if (visibleDocuments.length > 0 && !visibleDocuments.some((document) => document.id === selectedDocumentId)) {
      setSelectedDocumentId(visibleDocuments[0].id);
    }
  }, [selectedDocumentId, visibleDocuments]);

  const activeDocument = documents.find((document) => document.id === selectedDocumentId) ?? documents[0];

  function handleUploadClick() {
    fileInputRef.current?.click();
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const category = selectedFolder && selectedFolder.id !== "all" ? selectedFolder.name : "公司制度";
    setIsUploading(true);
    setError("");
    try {
      const contentBase64 = await readFileAsBase64(file);
      const document = await uploadKnowledgeDocument({
        name: file.name,
        category,
        uploader: "Admin",
        size_bytes: file.size,
        content_base64: contentBase64,
      });
      await loadKnowledge(document.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "上传文件失败");
    } finally {
      setIsUploading(false);
    }
  }

  async function handleCreateFolder() {
    const name = window.prompt("请输入新分类名称");
    if (!name || !name.trim()) return;

    setError("");
    try {
      const created = await createKnowledgeFolder(name.trim());
      await loadKnowledge();
      setSelectedFolderId(created.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "新建分类失败");
    }
  }

  async function handleRenameFolder() {
    if (!selectedFolder || selectedFolder.id === "all") {
      setError("请选择一个可编辑的分类");
      return;
    }
    const name = window.prompt("请输入新的分类名称", selectedFolder.name);
    if (!name?.trim() || name.trim() === selectedFolder.name) return;
    setError("");
    try {
      if (isFallback) {
        setCenter((current) => current ? { ...current, folders: current.folders.map((folder) => folder.id === selectedFolder.id ? { ...folder, name: name.trim() } : folder) } : current);
        return;
      }
      await updateKnowledgeFolder(selectedFolder.id, { ...selectedFolder, name: name.trim() });
      await loadKnowledge(selectedDocumentId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "重命名分类失败");
    }
  }

  async function handleDeleteFolder() {
    if (!selectedFolder || selectedFolder.id === "all") {
      setError("请选择一个可删除的分类");
      return;
    }
    if (!window.confirm(`确认删除分类 ${selectedFolder.name}？`)) return;
    setError("");
    try {
      if (isFallback) {
        setCenter((current) => current ? { ...current, folders: current.folders.filter((folder) => folder.id !== selectedFolder.id) } : current);
        setSelectedFolderId("all");
        return;
      }
      await deleteKnowledgeFolder(selectedFolder.id);
      setSelectedFolderId("all");
      await loadKnowledge(selectedDocumentId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "删除分类失败");
    }
  }

  async function handleRenameDocument() {
    if (!activeDocument) return;
    const name = window.prompt("请输入新的文件名称", activeDocument.name);
    if (!name?.trim() || name.trim() === activeDocument.name) return;
    setError("");
    try {
      if (isFallback) {
        setCenter((current) => current ? { ...current, documents: current.documents.map((document) => document.id === activeDocument.id ? { ...document, name: name.trim() } : document) } : current);
        return;
      }
      await updateKnowledgeDocument(activeDocument.id, { ...activeDocument, name: name.trim(), updatedAt: "刚刚", lastUpdatedAt: new Date().toISOString() });
      await loadKnowledge(activeDocument.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "重命名文件失败");
    }
  }

  async function handleDeleteDocument() {
    if (!activeDocument || !window.confirm(`确认删除文件 ${activeDocument.name}？`)) return;
    setError("");
    try {
      if (isFallback) {
        setCenter((current) => current ? { ...current, documents: current.documents.filter((document) => document.id !== activeDocument.id), recentUploads: current.recentUploads.filter((upload) => upload.id !== activeDocument.id) } : current);
        setSelectedDocumentId("");
        return;
      }
      await deleteKnowledgeDocument(activeDocument.id);
      setSelectedDocumentId("");
      await loadKnowledge();
    } catch (err) {
      setError(err instanceof Error ? err.message : "删除文件失败");
    }
  }

  function handlePreview(document: KnowledgeDocument) {
    window.alert(`${document.name}\n\n${document.summary}`);
  }

  function handleDownload(document: KnowledgeDocument) {
    window.open(knowledgeDownloadUrl(document.id), "_blank", "noopener,noreferrer");
  }

  return (
    <div className="mx-auto max-w-[1500px] space-y-4">
      <input ref={fileInputRef} type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx" className="hidden" onChange={handleFileChange} />
      <KnowledgeHeader onCreateFolder={handleCreateFolder} onUploadFile={handleUploadClick} />
      {error ? (
        <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      ) : null}
      {isFallback ? <div className="rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-700">当前使用 mock fallback，后端恢复后刷新可读取 SQLite 数据。</div> : null}
      {isLoading && !center ? (
        <div className="rounded-[14px] border border-adc-border bg-white p-8 text-sm text-adc-muted shadow-soft">正在加载知识中心数据...</div>
      ) : null}
      <KnowledgeStats stats={stats} />
      <div className="grid min-w-0 gap-4 xl:grid-cols-[260px_minmax(0,1fr)_360px]">
        <FolderSidebar folders={folders} selectedFolderId={selectedFolderId} onSelectFolder={setSelectedFolderId} onCreateFolder={handleCreateFolder} />
        <div className="min-w-0 space-y-4">
          <DocumentTable
            documents={visibleDocuments}
            selectedDocumentId={selectedDocumentId}
            onSelectDocument={setSelectedDocumentId}
            searchValue={searchValue}
            onSearchChange={setSearchValue}
            typeFilter={typeFilter}
            onTypeFilterChange={setTypeFilter}
            sortValue={sortValue}
            onSortChange={setSortValue}
          />
          <RecentUploads uploads={recentUploads} />
        </div>
        {activeDocument ? (
          <div className="space-y-3">
            <DocumentDetailPanel document={activeDocument} onPreview={handlePreview} onDownload={handleDownload} />
            <div className="grid grid-cols-2 gap-2 rounded-[14px] border border-adc-border bg-white p-3 shadow-soft">
              <button type="button" onClick={handleRenameDocument} className="h-9 rounded-lg border border-adc-border text-sm font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50">重命名文件</button>
              <button type="button" onClick={handleDeleteDocument} className="h-9 rounded-lg border border-red-200 text-sm font-semibold text-red-600 hover:bg-red-50">删除文件</button>
              <button type="button" onClick={handleRenameFolder} className="h-9 rounded-lg border border-adc-border text-sm font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50">重命名分类</button>
              <button type="button" onClick={handleDeleteFolder} className="h-9 rounded-lg border border-red-200 text-sm font-semibold text-red-600 hover:bg-red-50">删除分类</button>
            </div>
          </div>
        ) : (
          <div className="rounded-[14px] border border-adc-border bg-white p-6 text-sm text-adc-muted shadow-soft">请选择一个文件查看详情</div>
        )}
      </div>
      {isUploading ? (
        <div className="fixed bottom-6 right-6 rounded-xl bg-adc-text px-4 py-3 text-sm font-semibold text-white shadow-panel">正在上传文件...</div>
      ) : null}
    </div>
  );
}
