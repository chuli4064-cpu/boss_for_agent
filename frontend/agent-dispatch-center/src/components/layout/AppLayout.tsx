import type { ReactNode } from "react";
import type { PageKey } from "../../types";
import { Sidebar } from "./Sidebar";
import { TopHeader } from "./TopHeader";

interface AppLayoutProps {
  activePage: PageKey;
  onNavigate: (page: PageKey) => void;
  children: ReactNode;
}

export function AppLayout({ activePage, onNavigate, children }: AppLayoutProps) {
  return (
    <div className="h-screen overflow-hidden bg-adc-bg text-adc-text">
      <Sidebar activePage={activePage} onNavigate={onNavigate} />
      <div className="main-layout ml-[256px] flex h-screen min-w-0 flex-col">
        <TopHeader />
        <main className="adc-scrollbar min-w-0 flex-1 overflow-y-auto overflow-x-hidden bg-adc-bg p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
