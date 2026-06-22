import { Expand, Hand, Maximize2, Minus, MousePointer2, Plus, Search as SearchIcon } from "#lucide";
import type React from "react";
import type { WorkflowCanvasNode, WorkflowEdge } from "../../data/mockWorkflow";
import { Card } from "../ui/Card";
import { WorkflowNode } from "./WorkflowNode";

const nodeWidth = 204;
const nodeHeight = 66;
const canvasWidth = 780;
const canvasHeight = 640;

function nodeCenter(node: WorkflowCanvasNode) {
  return {
    x: node.x + nodeWidth / 2,
    y: node.y + nodeHeight / 2,
  };
}

function edgePath(from: WorkflowCanvasNode, to: WorkflowCanvasNode, dashed?: boolean) {
  const start = nodeCenter(from);
  const end = nodeCenter(to);
  if (dashed) {
    const startX = from.x + nodeWidth;
    const startY = from.y + nodeHeight / 2;
    const endX = to.x;
    const endY = to.y + nodeHeight / 2;
    return `M ${startX} ${startY} C ${startX + 60} ${startY}, ${endX - 60} ${endY}, ${endX} ${endY}`;
  }
  if (Math.abs(start.x - end.x) < 10) {
    return `M ${start.x} ${from.y + nodeHeight} L ${end.x} ${to.y}`;
  }
  const midY = Math.round((from.y + nodeHeight + to.y) / 2);
  return `M ${start.x} ${from.y + nodeHeight} L ${start.x} ${midY} L ${end.x} ${midY} L ${end.x} ${to.y}`;
}

function edgeLabelPosition(from: WorkflowCanvasNode, to: WorkflowCanvasNode, dashed?: boolean) {
  if (dashed) {
    return {
      x: Math.round((from.x + nodeWidth + to.x) / 2) - 8,
      y: Math.round((from.y + to.y) / 2) + 2,
    };
  }
  return {
    x: from.x + nodeWidth / 2 + 8,
    y: Math.round((from.y + nodeHeight + to.y) / 2) - 4,
  };
}

export function WorkflowCanvas({ nodes, edges }: { nodes: WorkflowCanvasNode[]; edges: WorkflowEdge[] }) {
  const nodesById = new Map(nodes.map((node) => [node.id, node]));

  return (
    <Card className="relative h-[620px] min-w-0 overflow-hidden rounded-xl shadow-soft hover:translate-y-0 hover:shadow-soft">
      <div className="absolute left-4 top-4 z-20 flex items-center gap-2 rounded-xl border border-adc-border bg-white/95 p-2 shadow-soft">
        <ToolButton active icon={<MousePointer2 className="h-4 w-4" />} label="选择工具" />
        <ToolButton icon={<Hand className="h-4 w-4" />} label="拖拽工具" />
        <ToolButton icon={<SearchIcon className="h-4 w-4" />} label="放大镜" />
        <ToolButton icon={<Expand className="h-4 w-4" />} label="适配画布" />
        <span className="h-6 w-px bg-adc-border" />
        <ToolButton icon={<Minus className="h-4 w-4" />} label="缩小" />
        <span className="px-2 text-sm font-semibold text-adc-muted">100%</span>
        <ToolButton icon={<Plus className="h-4 w-4" />} label="放大" />
        <ToolButton icon={<Maximize2 className="h-4 w-4" />} label="全屏" />
      </div>

      <div className="absolute left-4 top-[66px] z-20 rounded-lg border border-adc-border bg-white/95 px-3 py-2 text-xs font-semibold text-slate-700 shadow-soft">
        Workflow Canvas
      </div>

      <div className="absolute right-4 top-4 z-20 h-32 w-36 rounded-xl border border-blue-400 bg-white/95 p-3 shadow-soft">
        <MiniMap />
      </div>

      <div className="workflow-dot-grid adc-scrollbar h-full overflow-auto">
        <div className="relative mx-auto h-[640px] w-[780px]">
          <svg className="pointer-events-none absolute inset-0" width={canvasWidth} height={canvasHeight} viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}>
            <defs>
              <marker id="workflow-arrow" markerHeight="8" markerWidth="8" orient="auto" refX="7" refY="4">
                <path d="M0,0 L8,4 L0,8 Z" fill="#334155" />
              </marker>
              <marker id="workflow-arrow-orange" markerHeight="8" markerWidth="8" orient="auto" refX="7" refY="4">
                <path d="M0,0 L8,4 L0,8 Z" fill="#F59E0B" />
              </marker>
            </defs>
            {edges.map((edge) => {
              const from = nodesById.get(edge.from);
              const to = nodesById.get(edge.to);
              if (!from || !to) return null;
              const labelPosition = edge.label ? edgeLabelPosition(from, to, edge.dashed) : null;
              return (
                <g key={edge.id}>
                  <path
                    d={edgePath(from, to, edge.dashed)}
                    fill="none"
                    stroke={edge.dashed ? "#F59E0B" : "#334155"}
                    strokeWidth="2"
                    strokeDasharray={edge.dashed ? "6 5" : undefined}
                    markerEnd={edge.dashed ? "url(#workflow-arrow-orange)" : "url(#workflow-arrow)"}
                  />
                  {labelPosition ? (
                    <text
                      x={labelPosition.x}
                      y={labelPosition.y}
                      fill={edge.labelTone === "green" ? "#16A34A" : "#EF4444"}
                      fontSize="12"
                      fontWeight="700"
                    >
                      {edge.label}
                    </text>
                  ) : null}
                </g>
              );
            })}
          </svg>
          {nodes.map((node) => (
            <WorkflowNode key={node.id} node={node} />
          ))}
          {nodes.length === 0 ? (
            <div className="absolute left-1/2 top-1/2 w-[320px] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-dashed border-adc-border bg-white p-6 text-center text-sm text-adc-muted shadow-soft">
              暂无画布节点，请先选择或保存一个工作流。
            </div>
          ) : null}
        </div>
      </div>
    </Card>
  );
}

function ToolButton({ icon, label, active }: { icon: React.ReactNode; label: string; active?: boolean }) {
  return (
    <button
      type="button"
      className={
        active
          ? "flex h-8 w-8 items-center justify-center rounded-lg bg-adc-primary text-white shadow-sm"
          : "flex h-8 w-8 items-center justify-center rounded-lg border border-adc-border bg-white text-slate-600 transition hover:border-adc-primary hover:text-adc-primary"
      }
      aria-label={label}
      title={label}
    >
      {icon}
    </button>
  );
}

function MiniMap() {
  return (
    <svg viewBox="0 0 120 96" className="h-full w-full" aria-hidden="true">
      <path d="M60 14 L60 28 M60 28 L28 44 M60 28 L92 44 M28 44 L60 60 M92 44 L60 60 M60 60 L60 76 M72 66 L96 76" stroke="#94A3B8" strokeWidth="2" fill="none" />
      {[60, 60, 28, 92, 60, 60, 96].map((x, index) => {
        const y = [7, 24, 40, 40, 56, 75, 73][index];
        return <rect key={`${x}-${y}`} x={x - 12} y={y} width="24" height="10" rx="2" fill="#fff" stroke="#94A3B8" />;
      })}
    </svg>
  );
}
