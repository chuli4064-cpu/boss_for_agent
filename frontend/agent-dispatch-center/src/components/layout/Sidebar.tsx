import { Activity, BookOpen, Bot, CirclePlay, Database, Home, Network, Settings, Shield, Wrench } from "#lucide";
import type { LucideIcon } from "#lucide";
import type { PageKey } from "../../types";
import { SidebarItem } from "./SidebarItem";
import { SystemStatusCard } from "./SystemStatusCard";

const sidebarItems: Array<{ title: string; subtitle: string; icon: LucideIcon; route: PageKey }> = [
  { title: "仪表盘", subtitle: "Dashboard", icon: Home, route: "Dashboard" },
  { title: "Agent Hub", subtitle: "智能体资产管理", icon: Bot, route: "Agents" },
  { title: "编排中心", subtitle: "工作流编排", icon: Network, route: "Workflows" },
  { title: "运行中心", subtitle: "任务运行管理", icon: CirclePlay, route: "Runs" },
  { title: "运行监控", subtitle: "日志与追踪", icon: Activity, route: "Traces" },
  { title: "工具中心", subtitle: "工具与插件管理", icon: Wrench, route: "Tools" },
  { title: "知识中心", subtitle: "知识库与数据源", icon: BookOpen, route: "Knowledge" },
  { title: "数据库接入", subtitle: "数据源连接管理", icon: Database, route: "Database" },
  { title: "权限管理", subtitle: "角色与权限", icon: Shield, route: "Permissions" },
  { title: "系统设置", subtitle: "系统与集成设置", icon: Settings, route: "Settings" },
];

interface SidebarProps {
  activePage: PageKey;
  onNavigate: (page: PageKey) => void;
}

export function Sidebar({ activePage, onNavigate }: SidebarProps) {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 flex w-[256px] flex-col border-r border-adc-border bg-white">
      <div className="flex h-16 items-center gap-2.5 border-b border-adc-border px-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#1677FF] to-[#3B82F6] text-xl font-black text-white shadow-sm">
          A
        </div>
        <div className="min-w-0">
          <p className="whitespace-nowrap text-[13px] font-bold tracking-tight text-adc-text">Agent Dispatch Center</p>
          <p className="truncate text-xs text-adc-muted">多智能体协同调度平台</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4 adc-scrollbar">
        {sidebarItems.map((item) => {
          const active = item.route === activePage;

          return (
            <SidebarItem
              key={item.title}
              title={item.title}
              subtitle={item.subtitle}
              icon={item.icon}
              active={active}
              onClick={() => item.route && onNavigate(item.route)}
            />
          );
        })}
      </nav>

      <div className="p-4">
        <SystemStatusCard />
      </div>
    </aside>
  );
}
