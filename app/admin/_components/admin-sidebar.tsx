"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart2,
  Bell,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  LayoutDashboard,
  LogOut,
  Mail,
  MessageSquare,
  Settings,
  Tag,
  UploadCloud,
  Users,
  X,
} from "lucide-react";
import type { Socket } from "socket.io-client";
import { NotificationBell } from "./notification-bell";
import { ChatIcon } from "./chat-icon";
import type { AdminSessionData } from "@/lib/admin-api";

// ─── Types ────────────────────────────────────────────────────────────────────

interface AdminSidebarProps {
  session: AdminSessionData;
  socket: Socket | null;
  onSignOut: () => void;
  isSigningOut?: boolean;
  mobileOpen: boolean;
  onMobileClose: () => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
}

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  permission?: string;
  end?: boolean; // match exact path only
};

// ─── Navigation definition ────────────────────────────────────────────────────

const NAV_ITEMS: NavItem[] = [
  {
    href: "/admin",
    label: "Dashboard",
    icon: LayoutDashboard,
    end: true,
  },
  {
    href: "/admin/content/articles",
    label: "Articles",
    icon: FileText,
  },
  {
    href: "/admin/content/categories",
    label: "Categories",
    icon: Tag,
  },
  {
    href: "/admin/content/magazines",
    label: "Magazines",
    icon: BookOpen,
  },
  {
    href: "/admin/analytics",
    label: "Analytics",
    icon: BarChart2,
    permission: "content:manage",
  },
  {
    href: "/admin/settings/administrators",
    label: "Administrators",
    icon: Users,
    permission: "staff:manage",
  },
  {
    href: "/admin/comments",
    label: "Comments",
    icon: MessageSquare,
  },
  {
    href: "/admin/messages",
    label: "Messages",
    icon: Mail,
  },
  {
    href: "/admin/notifications",
    label: "Notifications",
    icon: Bell,
  },
  {
    href: "/admin/subscriptions",
    label: "Subscriptions",
    icon: Users,
    permission: "subscriptions:read",
  },
  {
    href: "/admin/media",
    label: "Media",
    icon: UploadCloud,
    permission: "media:manage",
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function isActive(href: string, pathname: string, end = false): boolean {
  if (end) return pathname === href;
  return pathname === href || pathname.startsWith(href + "/");
}

function userInitials(displayName: string): string {
  return displayName
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

// ─── Sidebar inner content (shared between desktop and mobile) ────────────────

function SidebarContent({
  session,
  socket,
  onSignOut,
  isSigningOut,
  collapsed,
  onNavClick,
}: {
  session: AdminSessionData;
  socket: Socket | null;
  onSignOut: () => void;
  isSigningOut: boolean;
  collapsed: boolean;
  onNavClick: () => void;
}) {
  const pathname = usePathname();
  const { permissions } = session;

  return (
    <div className="flex h-full flex-col">
      {/* ── Brand ─────────────────────────────────────────────────────── */}
      <div className="flex h-16 shrink-0 items-center gap-3 border-b border-white/10 px-5">
        <Link
          href="/admin"
          onClick={onNavClick}
          className="flex items-center gap-3 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          aria-label="The Middle Belt Voice — Administration"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/logo.png"
            alt="The Middle Belt Voice"
            className="h-8 w-auto shrink-0 object-contain"
          />
          {!collapsed && (
            <div className="leading-tight">
              <p className="text-[0.6rem] font-semibold uppercase tracking-[0.18em] text-amber-300/80">
                The Middle Belt Voice
              </p>
              <p className="text-xs font-semibold text-white">Administration</p>
            </div>
          )}
        </Link>
      </div>

      {/* ── Navigation ────────────────────────────────────────────────── */}
      <nav
        aria-label="Admin navigation"
        className="no-scrollbar flex-1 overflow-y-auto px-3 py-4"
      >
        <ul role="list" className="space-y-0.5">
          {NAV_ITEMS.map((item) => {
            if (item.permission && !permissions.includes(item.permission)) {
              return null;
            }

            const active = isActive(item.href, pathname, item.end);
            const Icon = item.icon;

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onNavClick}
                  aria-current={active ? "page" : undefined}
                  className={[
                    "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150",
                    "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white",
                    active
                      ? "bg-white/15 text-white shadow-sm"
                      : "text-white/70 hover:bg-white/10 hover:text-white",
                  ].join(" ")}
                >
                  <Icon
                    className={[
                      "h-4 w-4 shrink-0 transition-colors duration-150",
                      active
                        ? "text-amber-300"
                        : "text-white/50 group-hover:text-white/80",
                    ].join(" ")}
                    aria-hidden="true"
                  />
                  {!collapsed && (
                    <span className="flex-1 truncate">{item.label}</span>
                  )}
                  {active ? (
                    <span
                      className="ml-auto h-1.5 w-1.5 rounded-full bg-amber-400 shrink-0"
                      aria-hidden="true"
                    />
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* ── Bottom utility area ───────────────────────────────────────── */}
      <div className="shrink-0 border-t border-white/10 px-3 py-3 space-y-1">
        {/* Notification bell row */}
        <div className="flex items-center gap-1 px-2">
          <span
            className={[
              "flex-1 text-xs font-medium text-white/50 uppercase tracking-wide",
              collapsed ? "hidden" : "",
            ].join(" ")}
          >
            Quick access
          </span>
          <div className="flex items-center gap-0.5">
            <NotificationBell socket={socket} variant="sidebar" />
            <ChatIcon variant="sidebar" />
          </div>
        </div>

        {/* View public site */}
        <Link
          href="/"
          target="_blank"
          rel="noopener"
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-white/70 transition-all duration-150 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white"
        >
          <ExternalLink
            className="h-4 w-4 shrink-0 text-white/50"
            aria-hidden="true"
          />
          {!collapsed && <span>Public site</span>}
        </Link>

        {/* Settings */}
        <Link
          href="/admin/settings"
          onClick={onNavClick}
          aria-current={isActive("/admin/settings", pathname) ? "page" : undefined}
          className={[
            "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150",
            "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white",
            isActive("/admin/settings", pathname)
              ? "bg-white/15 text-white"
              : "text-white/70 hover:bg-white/10 hover:text-white",
          ].join(" ")}
        >
          <Settings
            className={[
              "h-4 w-4 shrink-0 transition-colors duration-150",
              isActive("/admin/settings", pathname)
                ? "text-amber-300"
                : "text-white/50",
            ].join(" ")}
            aria-hidden="true"
          />
          {!collapsed && <span>Settings</span>}
        </Link>
      </div>

      {/* ── User / logout ─────────────────────────────────────────────── */}
      <div className="shrink-0 border-t border-white/10 p-3">
        <div className="flex items-center gap-3 rounded-lg px-2 py-2">
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-white/20 text-xs font-semibold text-white">
            {userInitials(session.user.displayName)}
          </span>
          <div className="min-w-0 flex-1">
            {!collapsed && (
              <>
                <p className="truncate text-xs font-semibold text-white">
                  {session.user.displayName}
                </p>
                <p className="truncate text-[0.65rem] text-white/50">
                  {session.user.email}
                </p>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={onSignOut}
            disabled={isSigningOut}
            title={isSigningOut ? "Signing out…" : "Sign out"}
            aria-label={isSigningOut ? "Signing out…" : "Sign out"}
            className="shrink-0 rounded-lg p-1.5 text-white/50 transition-colors duration-150 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main exported component ──────────────────────────────────────────────────

export function AdminSidebar({
  session,
  socket,
  onSignOut,
  isSigningOut = false,
  mobileOpen,
  onMobileClose,
  collapsed,
  onToggleCollapsed,
}: AdminSidebarProps) {
  return (
    <>
      {/* ── Desktop sidebar (fixed, always visible at lg+) ──────────── */}
      <aside
        aria-label="Administration sidebar"
        className={[
          "hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:flex-col",
          "transition-[width] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]",
          collapsed ? "lg:w-16" : "lg:w-64",
        ].join(" ")}
        style={{ backgroundColor: "#142B45" }}
      >
        <SidebarContent
          session={session}
          socket={socket}
          onSignOut={onSignOut}
          isSigningOut={isSigningOut}
          collapsed={collapsed}
          onNavClick={() => {}}
        />

        {/* Collapse/expand toggle (desktop only) */}
        {!collapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label="Collapse sidebar"
            className="absolute right-0 top-1/2 -translate-y-1/2 mr-1.5 z-10 rounded-lg p-1.5 text-white/50 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white lg:block"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
        {collapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label="Expand sidebar"
            className="absolute right-0 top-1/2 -translate-y-1/2 mr-1.5 z-10 rounded-lg p-1.5 text-white/50 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white lg:block"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </aside>

      {/* ── Mobile/tablet backdrop ───────────────────────────────────── */}
      {mobileOpen ? (
        <div
          role="presentation"
          aria-hidden="true"
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
          onClick={onMobileClose}
        />
      ) : null}

      {/* ── Mobile/tablet drawer ─────────────────────────────────────── */}
      <aside
        id="admin-mobile-sidebar"
        aria-label="Administration navigation"
        className={[
          "fixed inset-y-0 left-0 z-50 flex w-72 flex-col transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] lg:hidden",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        ].join(" ")}
        style={{ backgroundColor: "#142B45" }}
      >
        {/* Close button */}
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onMobileClose}
          className="absolute right-3 top-4 z-10 rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <SidebarContent
          session={session}
          socket={socket}
          onSignOut={onSignOut}
          isSigningOut={isSigningOut}
          collapsed={false}
          onNavClick={onMobileClose}
        />
      </aside>
    </>
  );
}
