import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle, RefreshCw } from "#lucide";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

// 全局错误边界：捕获子树渲染期异常，避免整页白屏，提供刷新入口。
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // 预留接入错误监控（如 Sentry）的位置。
    console.error("[ErrorBoundary] 渲染异常", error, info.componentStack);
  }

  private handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="flex min-h-screen items-center justify-center bg-adc-bg px-4">
        <div className="w-full max-w-[440px] rounded-2xl border border-adc-border bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-semibold text-adc-text">页面出现异常</h1>
          <p className="mt-2 text-sm text-adc-muted">
            页面渲染时发生错误，可尝试刷新恢复。如持续出现，请联系管理员。
          </p>
          {this.state.error?.message ? (
            <pre className="mt-4 overflow-auto rounded-xl bg-slate-50 p-3 text-left text-xs text-slate-500">
              {this.state.error.message}
            </pre>
          ) : null}
          <button
            type="button"
            onClick={this.handleReload}
            className="mt-6 inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-adc-primary px-4 text-sm font-medium text-white shadow-sm transition hover:bg-adc-primary2"
          >
            <RefreshCw className="h-4 w-4" />
            刷新页面
          </button>
        </div>
      </div>
    );
  }
}
