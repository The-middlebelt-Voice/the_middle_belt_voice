"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AdminApiError, adminApi } from "@/lib/admin-api";
import { AdminHeader } from "@/app/admin/_components/admin-header";
import { createMessagingSocket } from "@/lib/messaging-socket";

interface Overview {
  periodDays: number;
  totalViews: number;
  articleViews: number;
  magazineViews: number;
  viewsByDay: Array<{ date: string; count: number }>;
}

interface TopContent {
  topArticles: Array<{ id: string; title: string | null; slug: string | null; views: number }>;
  topMagazines: Array<{ id: string; title: string | null; slug: string | null; issueNumber: string | null; views: number }>;
}

export default function AnalyticsPage() {
  const router = useRouter();
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [top, setTop] = useState<TopContent | null>(null);
  const [days, setDays] = useState(30);
  const [error, setError] = useState("");
  const [socket] = useState(() => createMessagingSocket());
  const [isSigningOut, setIsSigningOut] = useState(false);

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
        setError(err instanceof Error ? err.message : "Session error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    if (!session) return;
    socket.connect();
    return () => {
      socket.disconnect();
    };
  }, [session, socket]);

  async function load() {
    try {
      setError("");
      const [o, t] = await Promise.all([
        adminApi.request(`/analytics/overview?days=${days}`),
        adminApi.request(`/analytics/top-content?days=${days}&limit=10`),
      ]);
      setOverview(o as Overview);
      setTop(t as TopContent);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load analytics");
    }
  }

  useEffect(() => {
    if (session) load();
  }, [session, days]);

  async function handleLogout() {
    setIsSigningOut(true);
    try {
      await adminApi.logout();
      router.replace("/admin/login");
    } catch {
      setIsSigningOut(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-mist">
        <p className="text-sm text-slate-muted">Loading…</p>
      </div>
    );
  }

  if (!session) return null;

  const maxCount = overview?.viewsByDay?.length ? Math.max(...overview.viewsByDay.map((d) => d.count), 1) : 1;

  return (
    <div className="min-h-screen bg-mist">
      <AdminHeader session={session} socket={socket} onSignOut={handleLogout} isSigningOut={isSigningOut} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-ink">Administration</p>
            <h1 className="mt-1 font-editorial text-2xl font-semibold text-midnight">Content Analytics</h1>
            <p className="mt-1 text-sm text-slate-muted">Views for articles and magazines</p>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm text-slate-muted">Period</label>
            <select value={days} onChange={(e) => setDays(parseInt(e.target.value, 10))} className="rounded-lg border border-line bg-white px-3 py-1.5 text-sm text-midnight">
              <option value={7}>Last 7 days</option>
              <option value={30}>Last 30 days</option>
              <option value={90}>Last 90 days</option>
              <option value={365}>Last 365 days</option>
            </select>
          </div>
        </div>

        {error ? <div className="mb-4 rounded-lg border border-error/20 bg-error-soft px-4 py-3 text-sm text-error">{error}</div> : null}

        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-line bg-white p-5 shadow-card">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-muted">Total Views</p>
            <p className="mt-2 text-3xl font-semibold text-midnight">{overview?.totalViews ?? 0}</p>
          </div>
          <div className="rounded-xl border border-line bg-white p-5 shadow-card">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-muted">Article Views</p>
            <p className="mt-2 text-3xl font-semibold text-midnight">{overview?.articleViews ?? 0}</p>
          </div>
          <div className="rounded-xl border border-line bg-white p-5 shadow-card">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-muted">Magazine Views</p>
            <p className="mt-2 text-3xl font-semibold text-midnight">{overview?.magazineViews ?? 0}</p>
          </div>
        </div>

        <div className="mb-6 rounded-xl border border-line bg-white p-5 shadow-card">
          <h2 className="text-sm font-semibold text-midnight">Views over time</h2>
          <div className="mt-4 flex h-48 items-end gap-1">
            {overview?.viewsByDay && overview.viewsByDay.length > 0 ? (
              overview.viewsByDay.map((d, idx) => {
                const h = (d.count / maxCount) * 100;
                return (
                  <div key={idx} className="flex flex-1 flex-col items-center gap-2">
                    <div className="w-full rounded-t bg-midnight/80" style={{ height: `${Math.max(h, 4)}%` }} title={`${d.count} views on ${new Date(d.date).toLocaleDateString()}`} />
                    <span className="hidden text-[10px] text-slate-muted sm:block">{new Date(d.date).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>
                  </div>
                );
              })
            ) : (
              <p className="w-full text-center text-sm text-slate-muted">No views in this period</p>
            )}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-line bg-white shadow-card">
            <div className="border-b border-line px-5 py-3"><h2 className="text-sm font-semibold text-midnight">Top Articles</h2></div>
            <ul className="divide-y divide-line">
              {top?.topArticles && top.topArticles.length > 0 ? (
                top.topArticles.map((a, idx) => (
                  <li key={a.id} className="flex items-center justify-between px-5 py-3">
                    <div className="min-w-0 flex-1 flex items-center gap-3">
                      <span className="text-xs text-slate-muted">{idx + 1}</span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-midnight">{a.title || "(Untitled)"}</p>
                        {a.slug ? <p className="truncate text-xs text-slate-muted">/news/{a.slug}</p> : null}
                      </div>
                    </div>
                    <span className="ml-4 text-sm font-semibold text-midnight">{a.views}</span>
                  </li>
                ))
              ) : (
                <li className="px-5 py-4 text-sm text-slate-muted">No data</li>
              )}
            </ul>
          </div>
          <div className="rounded-xl border border-line bg-white shadow-card">
            <div className="border-b border-line px-5 py-3"><h2 className="text-sm font-semibold text-midnight">Top Magazines</h2></div>
            <ul className="divide-y divide-line">
              {top?.topMagazines && top.topMagazines.length > 0 ? (
                top.topMagazines.map((m, idx) => (
                  <li key={m.id} className="flex items-center justify-between px-5 py-3">
                    <div className="min-w-0 flex-1 flex items-center gap-3">
                      <span className="text-xs text-slate-muted">{idx + 1}</span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-midnight">{m.title || "Magazine"} {m.issueNumber ? `• Issue ${m.issueNumber}` : ""}</p>
                        {m.slug ? <p className="truncate text-xs text-slate-muted">/magazines/{m.slug}</p> : null}
                      </div>
                    </div>
                    <span className="ml-4 text-sm font-semibold text-midnight">{m.views}</span>
                  </li>
                ))
              ) : (
                <li className="px-5 py-4 text-sm text-slate-muted">No data</li>
              )}
            </ul>
          </div>
        </div>
      </main>
    </div>
  );
}
