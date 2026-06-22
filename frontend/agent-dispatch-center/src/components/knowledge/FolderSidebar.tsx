import { Folder, Plus, Search } from "#lucide";
import { useMemo, useState } from "react";
import type { KnowledgeFolder } from "../../data/mockKnowledge";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { Input } from "../ui/Input";
import { cn } from "../ui/cn";

interface FolderSidebarProps {
  folders: KnowledgeFolder[];
  selectedFolderId: string;
  onSelectFolder: (folderId: string) => void;
  onCreateFolder: () => void;
}

export function FolderSidebar({ folders, selectedFolderId, onSelectFolder, onCreateFolder }: FolderSidebarProps) {
  const [query, setQuery] = useState("");
  const visibleFolders = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    if (!keyword) return folders;
    return folders.filter((folder) => folder.name.toLowerCase().includes(keyword));
  }, [folders, query]);

  return (
    <Card className="flex h-full min-h-[626px] flex-col rounded-[14px] p-4 hover:translate-y-0">
      <h2 className="px-1 text-base font-bold text-adc-text">文件夹分类</h2>
      <Input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        leadingIcon={<Search className="h-4 w-4" />}
        placeholder="搜索分类..."
        className="mt-4 h-9 rounded-lg bg-white text-xs"
        aria-label="搜索分类"
      />

      <div className="mt-4 flex-1 space-y-1">
        {visibleFolders.map((folder) => {
          const active = folder.id === selectedFolderId;

          return (
            <button
              key={folder.id}
              type="button"
              onClick={() => onSelectFolder(folder.id)}
              className={cn(
                "flex h-9 w-full items-center gap-3 rounded-lg px-2 text-left text-sm font-medium transition",
                active ? "bg-blue-50 text-adc-primary" : "text-slate-700 hover:bg-blue-50 hover:text-adc-primary",
              )}
            >
              <Folder className={cn("h-4 w-4 shrink-0", active ? "fill-adc-primary/10 text-adc-primary" : "fill-blue-100 text-adc-primary")} />
              <span className="min-w-0 flex-1 truncate">{folder.name}</span>
              <span className={cn("text-xs font-semibold", active ? "text-adc-primary" : "text-slate-500")}>{folder.count}</span>
            </button>
          );
        })}
      </div>

      <Button variant="secondary" className="mt-5 h-10 w-full rounded-lg border-adc-primary font-semibold text-adc-primary hover:bg-blue-50" onClick={onCreateFolder}>
        <Plus className="h-4 w-4" />
        新建分类
      </Button>
    </Card>
  );
}
