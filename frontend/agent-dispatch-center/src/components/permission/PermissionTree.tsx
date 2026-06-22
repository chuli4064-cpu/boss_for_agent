import { ChevronDown, Folder, FolderOpen, Search } from "#lucide";
import type { PermissionTreeNodeDto } from "../../types";
import { Input } from "../ui/Input";
import { cn } from "../ui/cn";

interface PermissionTreeProps {
  nodes: PermissionTreeNodeDto[];
  selectedTreeId: string;
  onSelectTree: (treeId: string) => void;
}

export function PermissionTree({ nodes, selectedTreeId, onSelectTree }: PermissionTreeProps) {
  return (
    <aside className="border-r border-adc-border bg-white">
      <div className="border-b border-adc-border p-4">
        <Input placeholder="搜索权限名称..." leadingIcon={<Search className="h-4 w-4" />} className="rounded-xl" />
      </div>
      <div className="space-y-1 p-3">
        {nodes.map((node) => (
          <TreeItem key={node.id} node={node} selectedTreeId={selectedTreeId} onSelectTree={onSelectTree} root />
        ))}
      </div>
    </aside>
  );
}

function TreeItem({
  node,
  selectedTreeId,
  onSelectTree,
  root,
}: {
  node: PermissionTreeNodeDto;
  selectedTreeId: string;
  onSelectTree: (treeId: string) => void;
  root?: boolean;
}) {
  const selected = node.id === selectedTreeId;
  const hasChildren = Boolean(node.children?.length);
  const FolderIcon = selected || root ? FolderOpen : Folder;

  return (
    <div>
      <button
        type="button"
        onClick={() => onSelectTree(node.id)}
        className={cn(
          "flex h-10 w-full items-center gap-2 rounded-lg px-3 text-left text-sm transition",
          selected ? "bg-blue-50 font-semibold text-adc-primary" : "text-slate-700 hover:bg-slate-50 hover:text-adc-primary",
        )}
      >
        {hasChildren ? <ChevronDown className="h-4 w-4 shrink-0" /> : <span className="w-4 shrink-0" />}
        <FolderIcon className="h-4 w-4 shrink-0" />
        <span className="truncate">{node.name}</span>
      </button>
      {hasChildren ? (
        <div className="ml-4 mt-1 space-y-1 border-l border-adc-border pl-2">
          {node.children?.map((child) => (
            <TreeItem key={child.id} node={child} selectedTreeId={selectedTreeId} onSelectTree={onSelectTree} />
          ))}
        </div>
      ) : null}
    </div>
  );
}
