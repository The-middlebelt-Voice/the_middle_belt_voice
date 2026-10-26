"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AdminApiError,
  adminApi,
  readCsrfToken,
  type AdminNotification,
  type AdminSessionData,
} from "@/lib/admin-api";
import {
  createMessagingSocket,
  NOTIFICATION_EVENTS,
  type NotificationNewEventPayload,
  type NotificationCountEventPayload,
} from "@/lib/messaging-socket";
import { AdminHeader } from "@/app/admin/_components/admin-header";

const PAGE_SIZE = 25;

function formatDate(dateString: string): string {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(dateString));
  } catch {
    return dateString;
  }
}

export default function NotificationsPage() {
  const router = useRouter();
  const [session, setSession] = useState<AdminSessionData | null>(null);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [error, setError] = useState("");
  // Stable socket instance created once — safe to read during render without
  // triggering the react-hooks/refs rule.
  const [socket] = useState(() => createMessagingSocket());

  // Authentication check.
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
      });

    return () => {
      isActive = false;
    };
  }, [router]);

  // Socket connection.
  useEffect(() => {
    socket.connect();

    function onNew(payload: NotificationNewEventPayload) {
      setNotifications((prev) => {
        const exists = prev.some((n) => n.id === payload.notification.id);

        if (exists) return prev;

        return [payload.notification, ...prev];
      });
      setTotal((prev) => prev + 1);
    }

    function onCount(payload: NotificationCountEventPayload) {
      if (payload.unreadCount === 0) {
        setNotifications((prev) =>
          prev.map((n) => ({
            ...n,
            readAt: n.readAt ?? new Date().toISOString(),
          })),
        );
      }
    }

    socket.on(NOTIFICATION_EVENTS.NEW, onNew);
    socket.on(NOTIFICATION_EVENTS.COUNT, onCount);

    return () => {
      socket.off(NOTIFICATION_EVENTS.NEW, onNew);
      socket.off(NOTIFICATION_EVENTS.COUNT, onCount);
      socket.disconnect();
    };
  }, [socket]);

  // Load notifications.
  useEffect(() => {
    if (!session) return;

    let isActive = true;

    adminApi
      .listNotifications({
        limit: PAGE_SIZE,
        offset,
        unread: unreadOnly || undefined,
      })
      .then((result) => {
        if (!isActive) return;
        setNotifications(result.data);
        setTotal(result.meta.total);
      })
      .catch((fetchError) => {
        if (!isActive) return;
        setError(
          fetchError instanceof Error
            ? fetchError.message
            : "Notifications could not be loaded.",
        );
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [session, offset, unreadOnly]);

  async function handleMarkAllRead() {
    const csrfToken = readCsrfToken();

    if (!csrfToken) return;

    setIsMarkingAll(true);
    setError("");

    try {
      await adminApi.markAllNotificationsRead(csrfToken);
      setNotifications((prev) =>
        prev.map((n) => ({
          ...n,
          readAt: n.readAt ?? new Date().toISOString(),
        })),
      );
    } catch (markError) {
      setError(
        markError instanceof Error
          ? markError.message
          : "Could not mark all notifications read.",
      );
    } finally {
      setIsMarkingAll(false);
    }
  }

  async function handleSignOut() {
    setIsSigningOut(true);

    try {
      await adminApi.logout();
      router.replace("/admin/login");
    } catch {
      setIsSigningOut(false);
    }
  }

  const totalPages = total === 0 ? 0 : Math.ceil(total / PAGE_SIZE);
  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;

  if (!session) {
    return (
      <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-6 py-16">
        <p className="text-sm text-stone-500" role="status">
          {error || "Checking administrative session…"}
        </p>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50">
      <AdminHeader
        session={session}
        socket={socket}
        onSignOut={handleSignOut}
        isSigningOut={isSigningOut}
      />

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        {/* Page title */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-stone-400">
              Administration
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-stone-900">
              Notifications
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-stone-600">
              <input
                type="checkbox"
                checked={unreadOnly}
                onChange={(e) => {
                  setUnreadOnly(e.target.checked);
                  setOffset(0);
                }}
                className="rounded border-stone-300 text-emerald-700 focus:ring-emerald-700/30"
              />
              Unread only
            </label>
            <button
              type="button"
              onClick={handleMarkAllRead}
              disabled={
                isMarkingAll ||
                notifications.every((n) => n.readAt !== null)
              }
              className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium text-stone-700 transition hover:border-stone-400 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:text-stone-400"
            >
              {isMarkingAll ? "Marking…" : "Mark all read"}
            </button>
          </div>
        </div>

        {error ? (
          <p
            className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            role="alert"
          >
            {error}
          </p>
        ) : null}

        {/* Notification list */}
        <div className="mt-6 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          {isLoading ? (
            <div className="flex items-center justify-center py-16">
              <p className="text-sm text-stone-500" role="status">
                Loading notifications…
              </p>
            </div>
          ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
                className="mb-3 h-10 w-10 text-stone-200"
                aria-hidden="true"
              >
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              <p className="text-stone-500">
                {unreadOnly
                  ? "No unread notifications."
                  : "No notifications yet."}
              </p>
            </div>
          ) : (
            <ul role="list" className="divide-y divide-stone-100">
              {notifications.map((notification) => {
                const isUnread = notification.readAt === null;

                return (
                  <li
                    key={notification.id}
                    className={`flex gap-3 px-5 py-4 ${isUnread ? "bg-emerald-50/50" : ""}`}
                  >
                    <div className="mt-2 flex-shrink-0">
                      {isUnread ? (
                        <span
                          aria-label="Unread"
                          className="block h-2 w-2 rounded-full bg-emerald-600"
                        />
                      ) : (
                        <span
                          className="block h-2 w-2 rounded-full bg-stone-200"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm leading-snug ${isUnread ? "font-semibold text-stone-900" : "text-stone-700"}`}
                      >
                        {notification.title}
                      </p>
                      <p className="mt-0.5 text-sm text-stone-500">
                        {notification.body}
                      </p>
                      <p className="mt-1 text-xs text-stone-400">
                        {formatDate(notification.createdAt)}
                        {notification.readAt
                          ? ` · Read ${formatDate(notification.readAt)}`
                          : ""}
                      </p>
                    </div>
                    {notification.entityType === "conversation" ? (
                      <div className="flex-shrink-0 self-center">
                        <a
                          href="/admin/messages"
                          className="text-xs font-medium text-emerald-700 hover:text-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-emerald-700"
                        >
                          View →
                        </a>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 ? (
          <div className="mt-4 flex items-center justify-between">
            <p className="text-sm text-stone-500">
              Page {currentPage} of {totalPages} · {total} total
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
                disabled={offset === 0}
                className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium text-stone-700 transition hover:bg-stone-50 disabled:cursor-not-allowed disabled:text-stone-400"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => setOffset(offset + PAGE_SIZE)}
                disabled={offset + PAGE_SIZE >= total}
                className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium text-stone-700 transition hover:bg-stone-50 disabled:cursor-not-allowed disabled:text-stone-400"
              >
                Next
              </button>
            </div>
          </div>
        ) : null}
      </main>
    </div>
  );
}
