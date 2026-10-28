"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AdminApiError,
  adminApi,
  type AdminSessionData,
  type AdminSubscription,
  type AdminSubscriptionEvent,
  type AdminSubscriptionStatus,
  type AdminSubscriptionSummary,
} from "@/lib/admin-api";
import { AdminHeader } from "@/app/admin/_components/admin-header";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { createMessagingSocket } from "@/lib/messaging-socket";

const PAGE_SIZE = 25;

const STATUS_LABELS: Record<AdminSubscriptionStatus, string> = {
  pending: "Pending",
  active: "Active",
  unsubscribed: "Unsubscribed",
};

const STATUS_STYLES: Record<AdminSubscriptionStatus, string> = {
  pending: "bg-amber-50 text-amber-700",
  active: "bg-emerald-50 text-emerald-800",
  unsubscribed: "bg-stone-100 text-stone-600",
};

const EVENT_LABELS: Record<string, string> = {
  "subscription.requested": "Subscription requested",
  "subscription.verification_resent": "Verification email resent",
  "subscription.verified": "Email verified",
  "subscription.manage_link_issued": "Manage link reissued",
  "subscription.preferences_updated": "Preferences updated",
  "subscription.unsubscribed": "Unsubscribed",
  "subscription.email_failed": "Email delivery failed",
};

function formatDate(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-NG").format(value);
}

export default function AdminSubscriptionsPage() {
  const router = useRouter();
  const [session, setSession] = useState<AdminSessionData | null>(null);
  const [isSessionLoading, setIsSessionLoading] = useState(true);
  const [subscriptions, setSubscriptions] = useState<AdminSubscription[]>([]);
  const [summary, setSummary] = useState<AdminSubscriptionSummary | null>(null);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [status, setStatus] = useState<AdminSubscriptionStatus | "">("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [socket] = useState(() => createMessagingSocket());
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [openHistoryId, setOpenHistoryId] = useState<string | null>(null);
  const [history, setHistory] = useState<Record<string, AdminSubscriptionEvent[]>>(
    {},
  );
  const [historyLoadingId, setHistoryLoadingId] = useState<string | null>(null);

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
        if (active) setIsSessionLoading(false);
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

  const load = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const [list, summaryData] = await Promise.all([
        adminApi.listSubscriptions({
          status: status || undefined,
          q: search || undefined,
          limit: PAGE_SIZE,
          offset,
        }),
        adminApi.getSubscriptionSummary(),
      ]);
      setSubscriptions(list.data);
      setTotal(list.meta.total);
      setSummary(summaryData);
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 401) {
        router.replace("/admin/login");
        return;
      }
      setError(
        err instanceof Error
          ? err.message
          : "Subscriptions could not be loaded.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [offset, router, search, status]);

  useEffect(() => {
    if (!session) return;

    const timer = window.setTimeout(() => {
      void load();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [session, load]);

  async function toggleHistory(subscriptionId: string) {
    if (openHistoryId === subscriptionId) {
      setOpenHistoryId(null);
      return;
    }

    setOpenHistoryId(subscriptionId);

    if (history[subscriptionId]) {
      return;
    }

    setHistoryLoadingId(subscriptionId);
    try {
      const events = await adminApi.getSubscriptionHistory(subscriptionId);
      setHistory((current) => ({ ...current, [subscriptionId]: events }));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "History could not be loaded.",
      );
    } finally {
      setHistoryLoadingId(null);
    }
  }

  async function handleLogout() {
    setIsSigningOut(true);
    try {
      await adminApi.logout();
      router.replace("/admin/login");
    } catch {
      setIsSigningOut(false);
    }
  }

  if (isSessionLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-mist">
        <p className="text-sm text-slate-muted" role="status">
          Checking session…
        </p>
      </div>
    );
  }

  if (!session) return null;

  const page = Math.floor(offset / PAGE_SIZE) + 1;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="min-h-screen bg-mist">
      <AdminHeader
        session={session}
        socket={socket}
        onSignOut={handleLogout}
        isSigningOut={isSigningOut}
      />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6">
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-gold-ink">
            Subscriptions
          </p>
          <h1 className="mt-1 font-editorial text-2xl font-semibold text-midnight">
            Subscriber management
          </h1>
          <p className="mt-1 text-sm text-slate-muted">
            Review consent, verification, delivery, and unsubscribe activity.
          </p>
        </div>

        {error ? (
          <Notice title="Subscriptions could not be loaded" tone="error">
            <p>{error}</p>
            <button
              type="button"
              onClick={() => void load()}
              className="mt-3 rounded-lg border border-line bg-white px-3 py-1.5 font-semibold text-midnight hover:bg-mist focus-ring"
            >
              Try again
            </button>
          </Notice>
        ) : null}

        <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Total records", value: summary?.total },
            { label: "Active", value: summary?.active },
            { label: "Pending", value: summary?.pending },
            { label: "Unsubscribed", value: summary?.unsubscribed },
          ].map((card) => (
            <div
              key={card.label}
              className="rounded-xl border border-line bg-white p-5 shadow-card"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-muted">
                {card.label}
              </p>
              {card.value === undefined ? (
                <Skeleton className="mt-3 h-8 w-16" />
              ) : (
                <p className="mt-2 text-3xl font-semibold text-midnight">
                  {formatNumber(card.value)}
                </p>
              )}
            </div>
          ))}
        </div>

        <p className="mb-6 text-xs text-slate-muted">
          New in the last 30 days:{" "}
          <span className="font-semibold text-midnight">
            {summary ? formatNumber(summary.newLast30Days) : "—"}
          </span>
          . Unsubscribed in the last 30 days:{" "}
          <span className="font-semibold text-midnight">
            {summary ? formatNumber(summary.unsubscribedLast30Days) : "—"}
          </span>
          .
        </p>

        <section className="rounded-2xl border border-line bg-white shadow-card">
          <div className="flex flex-wrap items-end gap-3 border-b border-line px-5 py-4">
            <div>
              <label
                htmlFor="subscription-status"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-muted"
              >
                Status
              </label>
              <select
                id="subscription-status"
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value as AdminSubscriptionStatus | "");
                  setOffset(0);
                }}
                className="mt-1 rounded-lg border border-line bg-white px-3 py-1.5 text-sm text-midnight focus-ring"
              >
                <option value="">All</option>
                <option value="active">Active</option>
                <option value="pending">Pending</option>
                <option value="unsubscribed">Unsubscribed</option>
              </select>
            </div>
            <form
              className="flex flex-1 flex-wrap items-end gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                setSearch(searchInput.trim());
                setOffset(0);
              }}
            >
              <div className="min-w-48 flex-1">
                <label
                  htmlFor="subscription-search"
                  className="block text-xs font-semibold uppercase tracking-wide text-slate-muted"
                >
                  Search email
                </label>
                <input
                  id="subscription-search"
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="reader@example.com"
                  className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-1.5 text-sm text-midnight focus-ring"
                />
              </div>
              <button
                type="submit"
                className="rounded-lg bg-midnight px-3 py-2 text-sm font-semibold text-white hover:bg-midnight-deep focus-ring"
              >
                Search
              </button>
              {search ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setSearchInput("");
                    setOffset(0);
                  }}
                  className="rounded-lg border border-line px-3 py-2 text-sm font-semibold text-midnight hover:bg-mist focus-ring"
                >
                  Clear
                </button>
              ) : null}
            </form>
          </div>

          {isLoading && subscriptions.length === 0 ? (
            <div className="space-y-3 p-5" aria-busy="true">
              <span className="sr-only">Loading subscriptions…</span>
              {Array.from({ length: 5 }).map((_, index) => (
                <Skeleton key={index} className="h-12 w-full" />
              ))}
            </div>
          ) : subscriptions.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-muted">
              No subscriptions match these filters.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead className="border-b border-line text-xs uppercase tracking-wide text-slate-muted">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Email</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold">Categories</th>
                    <th className="px-5 py-3 font-semibold">Consent</th>
                    <th className="px-5 py-3 font-semibold">Last alert</th>
                    <th className="px-5 py-3 font-semibold">History</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {subscriptions.map((subscription) => (
                    <tr key={subscription.id} className="align-top">
                      <td className="px-5 py-3">
                        <p className="font-medium text-midnight">
                          {subscription.email}
                        </p>
                        <p className="mt-1 text-xs text-slate-muted">
                          {subscription.source ?? "unknown source"}
                        </p>
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_STYLES[subscription.status]}`}
                        >
                          {STATUS_LABELS[subscription.status]}
                        </span>
                        {subscription.verifiedAt ? (
                          <p className="mt-1 text-xs text-slate-muted">
                            Verified {formatDate(subscription.verifiedAt)}
                          </p>
                        ) : null}
                        {subscription.unsubscribedAt ? (
                          <p className="mt-1 text-xs text-slate-muted">
                            Left {formatDate(subscription.unsubscribedAt)}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-5 py-3">
                        {subscription.categories.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {subscription.categories.map((category) => (
                              <span
                                key={category.id}
                                className="rounded bg-mist px-2 py-0.5 text-xs text-midnight"
                              >
                                {category.name}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-muted">None</span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-muted">
                        {formatDate(subscription.consentAt)}
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-muted">
                        {formatDate(subscription.lastSentAt)}
                      </td>
                      <td className="px-5 py-3">
                        <button
                          type="button"
                          onClick={() => void toggleHistory(subscription.id)}
                          aria-expanded={openHistoryId === subscription.id}
                          className="rounded border border-line px-2 py-1 text-xs font-semibold text-midnight hover:bg-mist focus-ring"
                        >
                          {openHistoryId === subscription.id ? "Hide" : "View"}
                        </button>
                        {openHistoryId === subscription.id ? (
                          <div className="mt-3 w-72 rounded-lg border border-line bg-mist/60 p-3">
                            {historyLoadingId === subscription.id ? (
                              <Skeleton className="h-10 w-full" />
                            ) : history[subscription.id]?.length ? (
                              <ol className="space-y-2">
                                {history[subscription.id].map((event) => (
                                  <li key={event.id}>
                                    <p className="text-xs font-semibold text-midnight">
                                      {EVENT_LABELS[event.action] ?? event.action}
                                    </p>
                                    <p className="text-[11px] text-slate-muted">
                                      {formatDate(event.createdAt)}
                                      {event.actor
                                        ? ` • ${event.actor.displayName}`
                                        : ""}
                                    </p>
                                  </li>
                                ))}
                              </ol>
                            ) : (
                              <p className="text-xs text-slate-muted">
                                No recorded lifecycle events yet.
                              </p>
                            )}
                          </div>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3 text-sm">
            <p className="text-xs text-slate-muted">
              Page {page} of {pageCount} • {formatNumber(total)} records
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={offset === 0 || isLoading}
                onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
                className="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-midnight hover:bg-mist focus-ring disabled:cursor-not-allowed disabled:opacity-50"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={offset + PAGE_SIZE >= total || isLoading}
                onClick={() => setOffset(offset + PAGE_SIZE)}
                className="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-midnight hover:bg-mist focus-ring disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
