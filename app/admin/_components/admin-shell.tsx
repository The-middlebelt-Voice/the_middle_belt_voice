"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { AdminApiError, adminApi, type AdminSessionData } from "@/lib/admin-api";
import { createMessagingSocket } from "@/lib/messaging-socket";
import { ToastProvider } from "@/components/ui/toast";
import { AdminSidebar } from "./admin-sidebar";

// Pages that handle their own auth redirect (login, forgot-password,
// reset-password) must not be wrapped in the admin shell.
const AUTH_PATHS = [
  "/admin/login",
  "/admin/forgot-password",
  "/admin/reset-password",
  "/admin/accept-invitation",
];

function isAuthPage(pathname: string): boolean {
  return AUTH_PATHS.some((p) => pathname.startsWith(p));
}

interface AdminShellProps {
  children: ReactNode;
}

export function AdminShell({ children }: AdminShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const skipShell = isAuthPage(pathname ?? "");

  const [session, setSession] = useState<AdminSessionData | null>(null);
  // Skip session loading entirely if we're on an auth page
  const [isSessionLoading, setIsSessionLoading] = useState(!skipShell);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(true);
  const [socket] = useState(() => createMessagingSocket());

  // Fetch session once on mount (skipped for auth pages)
  useEffect(() => {
    if (skipShell) return;

    let active = true;

    adminApi
      .me()
      .then((data) => {
        if (active) setSession(data);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof AdminApiError && err.status === 401) {
          router.replace("/admin/login");
        }
      })
      .finally(() => {
        if (active) setIsSessionLoading(false);
      });

    return () => {
      active = false;
    };
  }, [router, skipShell]);

  // Connect socket once session is available
  useEffect(() => {
    if (!session) return;
    socket.connect();
    return () => {
      socket.disconnect();
    };
  }, [session, socket]);

  const handleSignOut = useCallback(async () => {
    setIsSigningOut(true);
    try {
      await adminApi.logout();
      router.replace("/admin/login");
    } catch {
      setIsSigningOut(false);
    }
  }, [router]);

  // Auth pages render their own standalone layout
  if (skipShell) {
    return <>{children}</>;
  }

  // While session loads, show a minimal centered loader
  if (isSessionLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-mist">
        <p className="text-sm text-slate-muted" role="status">
          Loading…
        </p>
      </div>
    );
  }

  // Unauthenticated — router.replace() is in flight, show nothing
  if (!session) {
    return null;
  }

  return (
    <div className="min-h-screen bg-mist">
      {/* Sidebar */}
      <AdminSidebar
        session={session}
        socket={socket}
        onSignOut={handleSignOut}
        isSigningOut={isSigningOut}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
        collapsed={collapsed}
        onToggleCollapsed={() => setCollapsed((prev) => !prev)}
      />

      {/* Main content — offset by sidebar width on desktop */}
      <div
        className={
          collapsed ? "lg:pl-20" : "lg:pl-72"
        }
      >
        {/* ── Mobile top bar ──────────────────────────────────────────── */}
        <div
          className="sticky top-0 z-30 flex h-14 items-center border-b border-line bg-white/95 px-4 shadow-[0_1px_0_rgb(6_23_37/0.06)] backdrop-blur supports-[backdrop-filter]:bg-white/90 lg:hidden"
          aria-label="Mobile administration header"
        >
          <button
            type="button"
            aria-label="Open navigation menu"
            aria-expanded={mobileOpen}
            aria-controls="admin-mobile-sidebar"
            onClick={() => setMobileOpen(true)}
            className="rounded-lg p-2 text-midnight hover:bg-mist focus-ring"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
          <div className="ml-3 flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/logo.png"
              alt="The Middle Belt Voice"
              className="h-6 w-auto shrink-0 object-contain"
            />
            <span className="text-xs font-semibold text-midnight">
              Administration
            </span>
          </div>
        </div>

        {/* Page content */}
        <main id="admin-main-content">
          <ToastProvider>{children}</ToastProvider>
        </main>
      </div>
    </div>
  );
}
