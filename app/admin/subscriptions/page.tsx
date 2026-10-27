"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AdminApiError, adminApi, type AdminSessionData } from "@/lib/admin-api";
import { AdminHeader } from "@/app/admin/_components/admin-header";
import { createMessagingSocket } from "@/lib/messaging-socket";

export default function AdminSubscriptionsPage() {
  const router = useRouter();
  const [session, setSession] = useState<AdminSessionData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [socket] = useState(() => createMessagingSocket());

  useEffect(() => {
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
          return;
        }
        setError(err instanceof Error ? err.message : "Session unavailable");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [router]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-mist">
        <p className="text-sm text-slate-muted" role="status">
          Checking session…
        </p>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  return (
    <div className="min-h-screen bg-mist">
      <AdminHeader session={session} socket={socket} onSignOut={() => router.push("/admin/login")} />
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="mb-8">
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-gold-ink">
            Subscriptions
          </p>
          <h1 className="mt-2 font-editorial text-3xl font-semibold text-midnight">
            Subscriber management
          </h1>
          <p className="mt-1 text-sm text-slate-muted">
            View subscriptions and delivery status where available.
          </p>
        </div>
        {error ? (
          <div
            className="mb-6 rounded-xl border border-error/20 bg-error-soft px-4 py-3 text-sm text-error"
            role="alert"
          >
            {error}
          </div>
        ) : null}
        <section className="rounded-2xl border border-line bg-white shadow-card">
          <div className="border-b border-line px-6 py-4">
            <h2 className="text-lg font-semibold text-midnight">Subscriptions</h2>
          </div>
          <div className="px-6 py-8 text-center text-sm text-slate-muted">
            Subscription list and delivery status are available via the admin API.
          </div>
        </section>
      </main>
    </div>
  );
}
