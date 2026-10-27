"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AdminApiError, adminApi, type AdminSessionData } from "@/lib/admin-api";
import { AdminHeader } from "@/app/admin/_components/admin-header";

export default function AdminMediaPage() {
  const router = useRouter();
  const [session, setSession] = useState<AdminSessionData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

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
        }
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
      <AdminHeader session={session} socket={null} onSignOut={() => router.push("/admin/login")} />
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="mb-8">
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-gold-ink">
            Media
          </p>
          <h1 className="mt-2 font-editorial text-3xl font-semibold text-midnight">
            Media management
          </h1>
          <p className="mt-1 text-sm text-slate-muted">
            Approved media assets for articles and magazines.
          </p>
        </div>
        <section className="rounded-2xl border border-line bg-white shadow-card">
          <div className="border-b border-line px-6 py-4">
            <h2 className="text-lg font-semibold text-midnight">Media library</h2>
          </div>
          <div className="px-6 py-8 text-center text-sm text-slate-muted">
            Media assets are managed through the existing media endpoints.
          </div>
        </section>
      </main>
    </div>
  );
}
