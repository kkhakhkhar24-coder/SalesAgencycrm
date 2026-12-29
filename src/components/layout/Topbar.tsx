"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Menu,
  Bell,
  LogOut,
  ChevronRight,
  User,
  Settings,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import type { SessionPayload } from "@/lib/auth";
import { ROLE_LABELS, type RoleName } from "@/lib/permissions";

export function Topbar({
  user,
  onOpenMobileMenu,
}: {
  user: SessionPayload;
  onOpenMobileMenu: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const segments = pathname.split("/").filter(Boolean);

  async function handleLogout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      toast.success("Signed out successfully");
      router.push("/login");
      router.refresh();
    } catch {
      toast.error("Failed to sign out");
    }
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 backdrop-blur px-4 lg:px-6 no-print">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenMobileMenu}
          className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Breadcrumbs */}
        <nav className="flex items-center gap-1.5 text-xs text-slate-500 overflow-hidden">
          <Link href="/dashboard" className="hover:text-slate-900 font-medium">
            ERP
          </Link>
          {segments.map((seg, idx) => {
            const label = seg.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
            const isLast = idx === segments.length - 1;
            const href = "/" + segments.slice(0, idx + 1).join("/");
            return (
              <React.Fragment key={href}>
                <ChevronRight className="h-3.5 w-3.5 text-slate-300 shrink-0" />
                {isLast ? (
                  <span className="font-semibold text-slate-900 truncate">
                    {label.length > 20 ? "Details" : label}
                  </span>
                ) : (
                  <Link href={href} className="hover:text-slate-900 truncate">
                    {label}
                  </Link>
                )}
              </React.Fragment>
            );
          })}
        </nav>
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-2">
        <div className="relative">
          <button
            onClick={() => {
              setNotifOpen((o) => !o);
              setProfileOpen(false);
            }}
            className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100 cursor-pointer"
            title="Notifications"
          >
            <Bell className="h-4.5 w-4.5" />
            <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-blue-600" />
          </button>
          {notifOpen && (
            <div className="absolute right-0 mt-2 w-72 rounded-xl border border-slate-200 bg-white shadow-lg p-3 z-40">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                <span className="text-xs font-semibold text-slate-900">
                  ERP Notifications
                </span>
                <Link
                  href="/inventory"
                  onClick={() => setNotifOpen(false)}
                  className="text-[11px] text-blue-600 hover:underline"
                >
                  Check stock
                </Link>
              </div>
              <div className="flex items-start gap-2.5 text-xs text-slate-600 py-1.5">
                <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                <span>
                  Review Inventory &amp; Dashboard for real-time low stock alerts and pending dues.
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="relative">
          <button
            onClick={() => {
              setProfileOpen((o) => !o);
              setNotifOpen(false);
            }}
            className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <div className="h-8 w-8 rounded-full bg-[#112240] text-white flex items-center justify-center text-xs font-semibold">
              {(user.name || "U").slice(0, 1).toUpperCase()}
            </div>
            <div className="hidden sm:block text-left leading-tight">
              <div className="text-xs font-semibold text-slate-900">{user.name}</div>
              <div className="text-[10px] text-slate-500">
                {ROLE_LABELS[user.role as RoleName] || user.role}
              </div>
            </div>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-52 rounded-xl border border-slate-200 bg-white shadow-lg py-1.5 z-40">
              <div className="px-3 py-2 border-b border-slate-100">
                <p className="text-xs font-semibold text-slate-900 truncate">{user.name}</p>
                <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
              </div>
              <Link
                href="/settings"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2 px-3 py-2 text-xs text-slate-700 hover:bg-slate-50"
              >
                <Settings className="h-3.5 w-3.5" />
                Business Settings
              </Link>
              <Link
                href="/users"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2 px-3 py-2 text-xs text-slate-700 hover:bg-slate-50"
              >
                <User className="h-3.5 w-3.5" />
                Users &amp; Roles
              </Link>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-red-600 hover:bg-red-50 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
