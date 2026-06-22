import { Bell, CircleHelp, LogOut, Search, Settings } from "#lucide";
import { useAuth } from "../../auth/AuthContext";

export function TopHeader() {
  const { user, logout } = useAuth();
  const displayName = user?.displayName || user?.username || "未登录";
  const initial = displayName.slice(0, 1).toUpperCase();
  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between border-b border-adc-border bg-white px-6">
      <div className="relative w-full max-w-[360px]">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          aria-label="搜索"
          placeholder="搜索 Agent、工作流、任务或资源..."
          className="h-10 w-full rounded-xl border border-adc-border bg-[#F8FAFD] pl-10 pr-4 text-sm text-adc-text shadow-sm transition placeholder:text-slate-400 hover:border-blue-200 focus:border-adc-primary"
        />
      </div>

      <div className="ml-4 flex items-center gap-2">
        <button type="button" className="relative flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-adc-soft hover:text-adc-primary">
          <Bell className="h-5 w-5" />
          <span className="absolute right-1 top-1 rounded-full bg-red-500 px-1.5 text-[10px] font-bold leading-4 text-white">12</span>
        </button>
        <button type="button" className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-adc-soft hover:text-adc-primary">
          <CircleHelp className="h-5 w-5" />
        </button>
        <button type="button" className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-adc-soft hover:text-adc-primary">
          <Settings className="h-5 w-5" />
        </button>
        <div className="ml-2 flex items-center gap-2 rounded-xl px-2 py-1.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-adc-primary to-adc-primary2 text-sm font-bold text-white">
            {initial}
          </span>
          <span className="hidden text-sm font-semibold text-adc-text xl:inline">{displayName}</span>
        </div>
        <button
          type="button"
          onClick={logout}
          title="退出登录"
          aria-label="退出登录"
          className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-adc-soft hover:text-adc-primary"
        >
          <LogOut className="h-5 w-5" />
        </button>
      </div>
    </header>
  );
}
