"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Socket } from "socket.io-client";
import {
  AdminApiError,
  adminApi,
  readCsrfToken,
  type AdminNotification,
} from "@/lib/admin-api";
import {
  NOTIFICATION_EVENTS,
  type NotificationNewEventPayload,
  type NotificationCountEventPayload,
  type NotificationReadEventPayload,
} from "@/lib/messaging-socket";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function entityLink(notification: AdminNotification): string | null {
  if (!notification.entityId) return null;

  switch (notification.entityType) {
    case "conversation":
      return "/admin/messages";
    case "comment":
      return "/admin/comments";
    default:
      return null;
  }
}

function formatRelativeTime(dateString: string): string {
  const diff = Date.now() - new Date(dateString).getTime();
  const seconds = Math.floor(diff / 1_000);

  if (seconds < 60) return "just now";
  if (seconds < 3_600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86_400) return `${Math.floor(seconds / 3_600)}h ago`;

  return `${Math.floor(seconds / 86_400)}d ago`;
}

// ─── Component ────────────────────────────────────────────────────────────────

interface NotificationBellProps {
  socket: Socket | null;
  variant?: "header" | "sidebar";
}

export function NotificationBell({ socket, variant = "header" }: NotificationBellProps) {
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [panelOpen, setPanelOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Fetch current unread count from the REST API.
  const refreshCount = useCallback(async () => {
    try {
      const result = await adminApi.getUnreadNotificationCount();
      setUnreadCount(result.count);
    } catch {
      // Non-critical — badge may be stale.
    }
  }, []);

  // Fetch recent notifications from the REST API.
  const loadNotifications = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const result = await adminApi.listNotifications({ limit: 25 });
      setNotifications(result.data);
      setUnreadCount(
        result.data.filter((n) => n.readAt === null).length,
      );
    } catch (fetchError) {
      setError(
        fetchError instanceof Error
          ? fetchError.message
          : "Notifications could not be loaded.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Load unread count on mount and after socket reconnects.
  useEffect(() => {
    void Promise.resolve().then(refreshCount);
  }, [refreshCount]);

  // Wire Socket.IO notification events.
  useEffect(() => {
    if (!socket) return;

    function onNew(payload: NotificationNewEventPayload) {
      setUnreadCount(payload.unreadCount);
      // Prepend to the list if the panel is already open.
      setNotifications((prev) => {
        const exists = prev.some((n) => n.id === payload.notification.id);

        if (exists) return prev;

        return [payload.notification, ...prev].slice(0, 25);
      });
    }

    function onRead(payload: NotificationReadEventPayload) {
      setUnreadCount(payload.unreadCount);
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === payload.notificationId
            ? { ...n, readAt: new Date().toISOString() }
            : n,
        ),
      );
    }

    function onCount(payload: NotificationCountEventPayload) {
      setUnreadCount(payload.unreadCount);
      if (payload.unreadCount === 0) {
        setNotifications((prev) =>
          prev.map((n) => ({
            ...n,
            readAt: n.readAt ?? new Date().toISOString(),
          })),
        );
      }
    }

    function onReconnect() {
      refreshCount();
    }

    socket.on(NOTIFICATION_EVENTS.NEW, onNew);
    socket.on(NOTIFICATION_EVENTS.READ, onRead);
    socket.on(NOTIFICATION_EVENTS.COUNT, onCount);
    socket.on("reconnect", onReconnect);

    return () => {
      socket.off(NOTIFICATION_EVENTS.NEW, onNew);
      socket.off(NOTIFICATION_EVENTS.READ, onRead);
      socket.off(NOTIFICATION_EVENTS.COUNT, onCount);
      socket.off("reconnect", onReconnect);
    };
  }, [socket, refreshCount]);

  // Close panel on outside click.
  useEffect(() => {
    if (!panelOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (
        panelRef.current &&
        !panelRef.current.contains(event.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(event.target as Node)
      ) {
        setPanelOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [panelOpen]);

  // Close panel on Escape key.
  useEffect(() => {
    if (!panelOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setPanelOpen(false);
        buttonRef.current?.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [panelOpen]);

  function togglePanel() {
    if (!panelOpen) {
      loadNotifications();
    }

    setPanelOpen((prev) => !prev);
  }

  async function handleMarkAllRead() {
    const csrfToken = readCsrfToken();

    if (!csrfToken) return;

    setIsMarkingAll(true);

    try {
      await adminApi.markAllNotificationsRead(csrfToken);
      setUnreadCount(0);
      setNotifications((prev) =>
        prev.map((n) => ({
          ...n,
          readAt: n.readAt ?? new Date().toISOString(),
        })),
      );
    } catch (markError) {
      setError(
        markError instanceof AdminApiError
          ? markError.message
          : "Could not mark all notifications read.",
      );
    } finally {
      setIsMarkingAll(false);
    }
  }

  const badgeCount = Math.min(unreadCount, 99);

  return (
    <div className="relative">
      {/* Bell button */}
      <button
        ref={buttonRef}
        type="button"
        aria-label={
          unreadCount > 0
            ? `${unreadCount} unread notification${unreadCount === 1 ? "" : "s"}`
            : "Notifications"
        }
        aria-expanded={panelOpen}
        aria-haspopup="true"
        onClick={togglePanel}
        className={[
          "btn-transition relative inline-flex items-center justify-center rounded-lg p-2 focus-ring",
          variant === "sidebar"
            ? "text-white/60 hover:bg-white/10 hover:text-white"
            : "text-stone-600 hover:bg-stone-100 hover:text-stone-900",
        ].join(" ")}
      >
        {/* Bell icon */}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {/* Unread badge */}
        {unreadCount > 0 ? (
          <span
            key={badgeCount}
            aria-hidden="true"
            className="animate-scale-in absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-700 px-1 text-[10px] font-semibold leading-none text-white"
          >
            {badgeCount === 99 ? "99+" : badgeCount}
          </span>
        ) : null}
      </button>

      {/* Notification panel */}
      {panelOpen ? (
        <div
          ref={panelRef}
          role="dialog"
          aria-label="Notifications"
          className="animate-scale-in absolute right-0 top-full z-50 mt-2 w-80 origin-top-right rounded-2xl border border-stone-200 bg-white shadow-lg sm:w-96"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-stone-100 px-4 py-3">
            <h2 className="text-sm font-semibold text-stone-900">
              Notifications
            </h2>
            <div className="flex items-center gap-2">
              {unreadCount > 0 ? (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  disabled={isMarkingAll}
                  className="nav-link-transition text-xs font-medium text-emerald-700 hover:text-emerald-900 focus-ring disabled:cursor-not-allowed disabled:text-stone-400"
                >
                  {isMarkingAll ? "Marking…" : "Mark all read"}
                </button>
              ) : null}
              <button
                type="button"
                aria-label="Close notifications"
                onClick={() => setPanelOpen(false)}
                className="btn-transition rounded p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-600 focus-ring"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4"
                  aria-hidden="true"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="max-h-96 overflow-y-auto">
            {error ? (
              <p
                className="animate-fade-in px-4 py-3 text-sm text-red-700"
                role="alert"
              >
                {error}
              </p>
            ) : isLoading ? (
              <div
                className="space-y-4 px-4 py-4"
                role="status"
                aria-label="Loading notifications"
              >
                {[0, 1, 2].map((row) => (
                  <div key={row} className="flex gap-3">
                    <div className="skeleton-shimmer mt-1.5 size-2 shrink-0 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <div className="skeleton-shimmer h-3 w-3/4 rounded" />
                      <div className="skeleton-shimmer h-2.5 w-full rounded" />
                      <div className="skeleton-shimmer h-2.5 w-1/3 rounded" />
                    </div>
                  </div>
                ))}
                <span className="sr-only">Loading notifications…</span>
              </div>
            ) : notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-4 py-10">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.5}
                  className="mb-3 h-8 w-8 text-stone-300"
                  aria-hidden="true"
                >
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
                <p className="text-sm text-stone-500">No notifications yet</p>
              </div>
            ) : (
              <ul role="list" className="divide-y divide-stone-50">
                {notifications.map((notification) => {
                  const link = entityLink(notification);
                  const isUnread = notification.readAt === null;

                  return (
                    <li
                      key={notification.id}
                      className={`flex gap-3 px-4 py-3 transition first:animate-fade-in ${isUnread ? "bg-emerald-50/60" : "bg-white"}`}
                    >
                      {/* Unread dot */}
                      <div className="mt-1.5 flex-shrink-0">
                        {isUnread ? (
                          <span
                            aria-label="Unread"
                            className="block h-2 w-2 rounded-full bg-emerald-600"
                          />
                        ) : (
                          <span className="block h-2 w-2" aria-hidden="true" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-sm leading-snug ${isUnread ? "font-semibold text-stone-900" : "text-stone-700"}`}
                        >
                          {notification.title}
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-stone-500">
                          {notification.body}
                        </p>
                        <div className="mt-1.5 flex items-center gap-3">
                          <span className="text-xs text-stone-400">
                            {formatRelativeTime(notification.createdAt)}
                          </span>
                          {link ? (
                            <Link
                              href={link}
                              onClick={() => setPanelOpen(false)}
                              className="nav-link-transition text-xs font-medium text-emerald-700 hover:text-emerald-900 focus-ring"
                            >
                              View →
                            </Link>
                          ) : null}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 ? (
            <div className="border-t border-stone-100 px-4 py-2.5">
              <Link
                href="/admin/notifications"
                onClick={() => setPanelOpen(false)}
                className="nav-link-transition block text-center text-xs font-medium text-stone-500 hover:text-stone-800 focus-ring"
              >
                View all notifications
              </Link>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
