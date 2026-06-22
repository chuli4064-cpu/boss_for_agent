import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { useCallback, useEffect, type ReactNode } from "react";
import { AppLayout } from "../components/layout/AppLayout";
import { AgentHub } from "../pages/AgentHub";
import { Dashboard } from "../pages/Dashboard";
import { DatabasePage } from "../pages/DatabasePage";
import { KnowledgePage } from "../pages/KnowledgePage";
import { LoginPage } from "../pages/LoginPage";
import { PermissionPage } from "../pages/PermissionPage";
import { RunTrace } from "../pages/RunTrace";
import { RunsPage } from "../pages/RunsPage";
import { SettingsPage } from "../pages/SettingsPage";
import { ToolsPage } from "../pages/ToolsPage";
import { OrchestrationCanvas } from "../pages/OrchestrationCanvas";
import { AuthProvider, useAuth } from "../auth/AuthContext";
import type { PageKey } from "../types";

const routePathByPage: Record<PageKey, string> = {
  Dashboard: "/dashboard",
  Agents: "/agents",
  Workflows: "/workflows",
  Runs: "/runs",
  Traces: "/traces",
  Tools: "/tools",
  Knowledge: "/knowledge",
  Database: "/database",
  Permissions: "/permissions",
  Settings: "/settings",
};

const pageByRoutePath = Object.fromEntries(
  Object.entries(routePathByPage).map(([page, path]) => [path, page]),
) as Record<string, PageKey>;

const legacyHashByPage: Record<string, PageKey> = {
  Dashboard: "Dashboard",
  Agents: "Agents",
  Workflows: "Workflows",
  Runs: "Runs",
  Traces: "Traces",
  Tools: "Tools",
  Knowledge: "Knowledge",
  Database: "Database",
  Permissions: "Permissions",
  Settings: "Settings",
};

export function AppRoutes() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/*"
            element={
              <RequireAuth>
                <RoutedShell />
              </RequireAuth>
            }
          />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const location = useLocation();

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-adc-bg text-sm text-adc-muted">
        正在校验登录态...
      </div>
    );
  }
  if (status === "unauthenticated") {
    return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }
  return <>{children}</>;
}

function RoutedShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const activePage = pageFromPath(location.pathname);

  useEffect(() => {
    const legacyPage = legacyHashByPage[location.hash.replace("#", "")];
    if (legacyPage) {
      navigate(routePathByPage[legacyPage], { replace: true });
    }
  }, [location.hash, navigate]);

  const navigatePage = useCallback((page: PageKey) => {
    navigate(routePathByPage[page]);
  }, [navigate]);

  return (
    <AppLayout activePage={activePage} onNavigate={navigatePage}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard onNavigate={navigatePage} />} />
        <Route path="/agents" element={<AgentHub />} />
        <Route path="/workflows" element={<OrchestrationCanvas />} />
        <Route path="/runs" element={<RunsPage />} />
        <Route path="/traces" element={<RunTrace />} />
        <Route path="/tools" element={<ToolsPage />} />
        <Route path="/knowledge" element={<KnowledgePage />} />
        <Route path="/database" element={<DatabasePage />} />
        <Route path="/permissions" element={<PermissionPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </AppLayout>
  );
}

function pageFromPath(pathname: string): PageKey {
  const normalized = pathname.endsWith("/") && pathname.length > 1 ? pathname.slice(0, -1) : pathname;
  return pageByRoutePath[normalized] ?? "Dashboard";
}
