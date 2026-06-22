import { Play, Search, X } from "#lucide";
import type React from "react";
import type { WorkflowCanvasNode } from "../../data/mockWorkflow";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { Input } from "../ui/Input";
import { Slider } from "../ui/Slider";
import { Tabs } from "../ui/Tabs";

export function ConfigPanel({ node }: { node: WorkflowCanvasNode | null }) {
  const selectedNode = node ?? {
    name: "未选择节点",
    description: "请选择画布中的节点",
    tokens: "-",
    status: "Waiting",
  };

  return (
    <Card className="h-[620px] overflow-hidden rounded-xl shadow-soft hover:translate-y-0 hover:shadow-soft">
      <div className="flex items-center justify-between border-b border-adc-border px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-adc-primary ring-1 ring-blue-100">
            <Search className="h-5 w-5" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-adc-text">{selectedNode.name}</h2>
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
            </div>
            <p className="mt-0.5 text-xs text-adc-muted">节点配置</p>
          </div>
        </div>
        <button type="button" className="rounded-lg p-1.5 text-adc-muted hover:bg-slate-50 hover:text-slate-900" aria-label="关闭配置">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="border-b border-adc-border px-4">
        <Tabs tabs={["配置", "输入/输出", "事件", "历史运行"]} active="配置" />
      </div>

      <div className="adc-scrollbar h-[calc(100%-118px)] overflow-y-auto p-5">
        <section>
          <h3 className="mb-3 text-sm font-semibold text-adc-text">基本信息</h3>
          <Field label="节点名称" counter="12/50">
            <Input value={selectedNode.name} readOnly className="rounded-lg" />
          </Field>
          <Field label="描述" counter="16/200">
            <Input value={selectedNode.description} readOnly className="rounded-lg" />
          </Field>
        </section>

        <section className="mt-5 border-t border-adc-border pt-5">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-adc-text">Prompt 提示词</h3>
            <button type="button" className="text-xs font-semibold text-adc-primary hover:text-adc-primary2">
              编辑 Prompt
            </button>
          </div>
          <div className="relative">
            <textarea
              value={`节点 ${selectedNode.name} 的配置来自后端 workflow.nodes_json。`}
              readOnly
              className="h-28 w-full resize-none rounded-xl border border-adc-border bg-white p-3 text-sm leading-6 text-slate-700"
            />
            <span className="absolute bottom-2 right-3 text-xs text-adc-muted">API</span>
          </div>
        </section>

        <section className="mt-5 border-t border-adc-border pt-5">
          <h3 className="mb-3 text-sm font-semibold text-adc-text">模型与工具</h3>
          <Field label="模型">
            <div className="flex items-center gap-2 rounded-xl border border-adc-border bg-white px-3 py-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-adc-primary">g</span>
              <span className="flex-1 text-sm font-medium text-adc-text">后端保存配置</span>
              <Badge tone="green">推荐</Badge>
            </div>
          </Field>
          <div className="mt-3">
            <div className="mb-2 text-sm font-medium text-slate-700">工具权限</div>
            <div className="flex flex-wrap gap-2">
              <Badge tone="blue" className="py-1">nodes_json</Badge>
              <Badge tone="blue" className="py-1">edges_json</Badge>
            </div>
          </div>
        </section>

        <section className="mt-5 border-t border-adc-border pt-5">
          <h3 className="mb-3 text-sm font-semibold text-adc-text">参数配置</h3>
          <Slider label="Temperature" value="0.40" percent={40} minText="0" midText="0.3" maxText="1.0" />
          <Slider label="Max Tokens" value="8192" percent={30} minText="1K" midText="8K" maxText="64K" />
        </section>

        <section className="mt-5 border-t border-adc-border pt-5">
          <h3 className="mb-3 text-sm font-semibold text-adc-text">重试策略</h3>
          <div className="grid grid-cols-2 gap-3">
            <Field label="最大重试次数">
              <select className="h-10 w-full rounded-xl border border-adc-border bg-white px-3 text-sm">
                <option>2 次</option>
              </select>
            </Field>
            <Field label="退避策略">
              <select className="h-10 w-full rounded-xl border border-adc-border bg-white px-3 text-sm">
                <option>指数退避</option>
              </select>
            </Field>
          </div>
        </section>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <Button variant="secondary" className="rounded-xl border-blue-300 text-adc-primary">
            <Play className="h-4 w-4" />
            测试节点
          </Button>
          <Button variant="primary" className="rounded-xl">
            保存配置
          </Button>
        </div>
      </div>
    </Card>
  );
}

function Field({
  label,
  counter,
  children,
}: {
  label: string;
  counter?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="mt-3 block first:mt-0">
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="font-medium text-slate-700">{label}</span>
        {counter ? <span className="text-xs text-adc-muted">{counter}</span> : null}
      </div>
      {children}
    </label>
  );
}
