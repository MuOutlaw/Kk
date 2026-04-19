import { useState } from "react";
import { Outlet } from "react-router-dom";
import Navbar from "@/components/layout/Navbar.tsx";
import Sidebar from "@/components/layout/Sidebar.tsx";
import { ErrorBoundary } from "@/components/error-boundary.tsx";

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      <Navbar onMenuToggle={() => setSidebarOpen((v) => !v)} />
      <div className="flex flex-1 overflow-hidden">
        {/* Desktop sidebar — always shown, not closeable */}
        <aside className="hidden md:flex md:flex-shrink-0">
          <Sidebar isOpen={true} onClose={() => {}} />
        </aside>
        {/* Mobile sidebar — toggleable */}
        <div className="md:hidden">
          <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        </div>
        <main className="flex-1 overflow-y-auto" dir="rtl">
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
