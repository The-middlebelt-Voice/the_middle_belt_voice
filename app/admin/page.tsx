"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AdminApiError,
  adminApi,
  getDashboardOverview,
  type AdminDashboardOverview,
  type AdminSessionData,
} from "@/lib/admin-api";
import { createMessagingSocket } from "@/lib/messaging-socket";
import { AdminHeader } from "@/app/admin/_components/admin-header";

interface DashboardLink {
  href: string;
  label: string;
  description: string;
  permission?: string;
  primary?: boolean;
}

const dashboardLinks: DashboardLink[] = [
  {
    href: "/admin/content/articles",
    label: "Articles",
    description: "Create, edit, publish, and manage editorial articles.",
    primary: true,
  },
  {
    href: "/admin/content/categories",
    label: "Categories",
    description: "Manage publication categories and topic organization.",
  },
  {
    href: "/admin/content/magazines",
    label: "Magazines",
    description: "Upload and manage digital magazine editions.",
  },
  {
    href: "/admin/comments",
    label: "Comments",
    description: "Moderate reader comments on published articles.",
    permission: "comments:moderate",
  },
  {
    href: "/admin/messages",
    label: "Messages",
    description: "Manage guest conversations from the contact form.",
    permission: "messages:manage",
  },
  {
    href: "/admin/notifications",
    label: "Notifications",
    description: "View administrative activity notifications.",
  },
  {
    href: "/admin/subscriptions",
    label: "Subscriptions",
    description: "View subscriber lists and delivery status.",
    permission: "subscriptions:view",
  },
  {
    href: "/admin/media",
    label: "Media",
    description: "Upload and manage approved media assets.",
    permission: "media:manage",
  },
  {
    href: "/",
    label: "Public site",
    description: "Open the public-facing website.",
  },
];

export default function AdminHomePage() {
  const router = useRouter();
  const [session, setSession] = useState<AdminSessionData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [error, setError] = useState("");
  const [overview, setOverview] = useState<AdminDashboardOverview | null>(null);
  const [socket] = useState(() => createMessagingSocket());

  useEffect(() => {
    let isActive = true;

    adminApi
      .me()
      .then((data) => {
        if (isActive) setSession(data);
      })
      .catch((requestError) => {
        if (!isActive) return;

        if (
          requestError instanceof AdminApiError &&
          requestError.status === 401
        ) {
          router.replace("/admin/login");
          return;
        }

        setError(
          requestError instanceof Error
            ? requestError.message
            : "The administration session could not be loaded.",
        );
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    getDashboardOverview()
      .then((data) => {
        if (isActive) setOverview(data);
      })
      .catch(() => {
        // Best-effort only.
      });

    return () => {
      isActive = false;
    };
  }, [router]);

  useEffect(() => {
    if (!session) return;
    socket.connect();
    return () => {
      socket.disconnect();
    };
  }, [session, socket]);

  async function handleLogout() {
    setIsSigningOut(true);
    setError("");

    try {
      await adminApi.logout();
      router.replace("/admin/login");
      router.refresh();
    } catch (requestError) {
      if (
        requestError instanceof AdminApiError &&
        requestError.status === 401
      ) {
        router.replace("/admin/login");
        return;
      }

      setError(
        requestError instanceof Error
          ? requestError.message
          : "Sign out could not be completed.",
      );
      setIsSigningOut(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-mist">
        <p
          className="text-sm font-medium text-slate-muted"
          role="status"
          aria-live="polite"
        >
          Checking session…
        </p>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-mist px-6">
        <div className="max-w-md text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-gold-ink">
            Administration
          </p>
          <h1 className="mt-3 font-editorial text-3xl font-semibold text-midnight">
            Session unavailable
          </h1>
          <p className="mt-3 text-slate-muted">
            {error || "Your session could not be verified."}
          </p>
          <Link
            href="/admin/login"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-midnight px-6 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-midnight-soft"
          >
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  const visibleLinks = dashboardLinks.filter(
    (link) => !link.permission || session.permissions.includes(link.permission),
  );

  return (
    <div className="min-h-screen bg-mist">
      <AdminHeader
        session={session}
        socket={socket}
        onSignOut={handleLogout}
        isSigningOut={isSigningOut}
      />

      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        {/* Page heading */}
        <div className="mb-8">
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-gold-ink">
            Administration
          </p>
          <h1 className="mt-2 font-editorial text-3xl font-semibold text-midnight">
            Welcome back, {session.user.displayName}
          </h1>
          <p className="mt-1 text-sm text-slate-muted">
            Signed in as{" "}
            <span className="font-medium text-charcoal">
              {session.user.role.name}
            </span>
          </p>
        </div>

        {/* Error message */}
        {error ? (
          <div
            className="mb-6 rounded-xl border border-error/20 bg-error-soft px-4 py-3 text-sm text-error"
            role="alert"
          >
            {error}
          </div>
        ) : null}

        {/* Dashboard grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={[
                "group flex flex-col rounded-xl border p-5 transition-all duration-150",
                link.primary
                  ? "border-midnight/20 bg-midnight text-white hover:bg-midnight-soft"
                  : "border-line bg-white shadow-card hover:border-midnight/15 hover:shadow-card-hover",
              ].join(" ")}
            >
              <span
                className={[
                  "text-sm font-semibold",
                  link.primary ? "text-white" : "text-midnight",
                ].join(" ")}
              >
                {link.label}
              </span>
              <span
                className={[
                  "mt-1.5 text-xs leading-relaxed",
                  link.primary ? "text-white/60" : "text-slate-muted",
                ].join(" ")}
              >
                {link.description}
              </span>
              <span
                aria-hidden="true"
                className={[
                  "mt-auto pt-4 text-xs font-semibold",
                  link.primary
                    ? "text-gold-soft/70 transition-colors duration-150 group-hover:text-gold-soft"
                    : "text-slate-muted transition-colors duration-150 group-hover:text-midnight",
                ].join(" ")}
              >
                Open &rarr;
              </span>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}
