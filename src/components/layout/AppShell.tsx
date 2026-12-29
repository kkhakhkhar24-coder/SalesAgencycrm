"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { getCached, setCached } from "@/lib/utils/clientCache";
import type { SessionPayload } from "@/lib/auth";

export function AppShell({
  user,
  children,
}: {
  user: SessionPayload;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Warm up client cache in the background for instant tab switching
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!getCached("products:all")) {
        fetch("/api/products?limit=100")
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => {
            if (d?.items) setCached("products:all", d.items);
          })
          .catch(() => {});
      }
      if (!getCached("categories:all")) {
        fetch("/api/categories")
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => {
            if (d?.items) setCached("categories:all", d.items);
          })
          .catch(() => {});
      }
      if (!getCached("sales:all")) {
        fetch("/api/sales")
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => {
            if (d?.items) setCached("sales:all", d.items);
          })
          .catch(() => {});
      }
      if (!getCached("dashboard")) {
        fetch("/api/dashboard")
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => {
            if (d?.stats) setCached("dashboard", d);
          })
          .catch(() => {});
      }
    }, 300);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-screen flex bg-[#f4f6fa]">
      <Sidebar
        collapsed={collapsed}
        onToggle={() => setCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar user={user} onOpenMobileMenu={() => setMobileOpen(true)} />
        <main
          key={pathname}
          className="flex-1 p-3 sm:p-4 lg:p-6 max-w-[1600px] w-full mx-auto animate-page-enter"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
