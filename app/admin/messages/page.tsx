"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  AdminApiError,
  adminApi,
  readCsrfToken,
  type AdminConversationDetail,
  type AdminConversationSummary,
  type ConversationStatus,
} from "@/lib/admin-api";
import {
  createMessagingSocket,
  MESSAGING_EVENTS,
} from "@/lib/messaging-socket";

const PAGE_SIZE = 20;

const STATUS_LABELS: Record<ConversationStatus, string> = {
  open: "Open",
  awaiting_response: "Awaiting response",
  closed: "Closed",
};

const STATUS_STYLES: Record<ConversationStatus, string> = {
  open: "bg-amber-50 text-amber-900",
  awaiting_response: "bg-emerald-50 text-emerald-900",
  closed: "bg-stone-100 text-stone-600",
};

const STATUS_FILTERS: Array<{
  label: string;
  value: ConversationStatus | "";
}> = [
  { label: "All", value: "" },
  { label: "Open", value: "open" },
  { label: "Awaiting response", value: "awaiting_response" },
  { label: "Closed", value: "closed" },
];

function formatDate(value: string | null): string {
  if (!value) {
    return "No messages";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function requestErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export default function AdminMessagesPage() {
  const router = useRouter();
  const [conversations, setConversations] = useState<
    AdminConversationSummary[]
  >([]);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState<ConversationStatus | "">(
    "",
  );
  const [offset, setOffset] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [listReloadKey, setListReloadKey] = useState(0);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<AdminConversationDetail | null>(null);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [detailReloadKey, setDetailReloadKey] = useState(0);

  const [replyDraft, setReplyDraft] = useState("");
  const [isReplying, setIsReplying] = useState(false);
  const [actionError, setActionError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [statusPending, setStatusPending] =
    useState<ConversationStatus | null>(null);
  const [isStatusUpdating, setIsStatusUpdating] = useState(false);
  const [isLive, setIsLive] = useState(false);

  const selectedIdRef = useRef<string | null>(null);
  const detailRequestRef = useRef(0);

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  useEffect(() => {
    let cancelled = false;

    adminApi
      .listConversations({
        status: statusFilter || undefined,
        limit: PAGE_SIZE,
        offset,
      })
      .then(({ data, meta }) => {
        if (cancelled) return;
        setConversations(data);
        setTotal(meta.total);
      })
      .catch((error: unknown) => {
        if (cancelled) return;

        if (error instanceof AdminApiError && error.status === 401) {
          router.replace("/admin/login");
          return;
        }

        setPageError(
          error instanceof AdminApiError && error.status === 403
            ? "You do not have permission to manage reader messages."
            : requestErrorMessage(error, "Conversations could not be loaded."),
        );
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [listReloadKey, offset, router, statusFilter]);

  const loadDetail = useCallback(
    async (id: string) => {
      const requestId = detailRequestRef.current + 1;
      detailRequestRef.current = requestId;
      setIsDetailLoading(true);
      setDetailError("");

      try {
        const conversation = await adminApi.getConversation(id);

        if (detailRequestRef.current !== requestId) {
          return;
        }

        setDetail(conversation);

        if (conversation.unreadCount > 0) {
          const csrfToken = readCsrfToken();

          if (csrfToken) {
            await adminApi.markConversationRead(id, csrfToken);

            if (detailRequestRef.current !== requestId) {
              return;
            }

            setConversations((current) =>
              current.map((item) =>
                item.id === id
                  ? { ...item, unreadCount: 0 }
                  : item,
              ),
            );
            setDetail((current) =>
              current ? { ...current, unreadCount: 0 } : current,
            );
          }
        }
      } catch (error: unknown) {
        if (detailRequestRef.current !== requestId) {
          return;
        }

        if (error instanceof AdminApiError && error.status === 401) {
          router.replace("/admin/login");
          return;
        }

        setDetailError(
          error instanceof AdminApiError && error.status === 403
            ? "You do not have permission to view this conversation."
            : requestErrorMessage(
                error,
                "The conversation could not be loaded.",
              ),
        );
      } finally {
        if (detailRequestRef.current === requestId) {
          setIsDetailLoading(false);
        }
      }
    },
    [router],
  );

  useEffect(() => {
    if (!selectedId) {
      return;
    }

    let cancelled = false;

    queueMicrotask(() => {
      if (!cancelled) {
        void loadDetail(selectedId);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [detailReloadKey, loadDetail, selectedId]);

  useEffect(() => {
    const socket = createMessagingSocket();

    const handleConnect = () => setIsLive(true);
    const handleDisconnect = () => setIsLive(false);
    const handleConnectError = () => setIsLive(false);
    const handleInbox = (payload: { conversationId?: string }) => {
      setListReloadKey((value) => value + 1);

      if (payload.conversationId === selectedIdRef.current) {
        setDetailReloadKey((value) => value + 1);
      }
    };
    const handleMessage = (payload: { conversationId?: string }) => {
      setListReloadKey((value) => value + 1);

      if (payload.conversationId === selectedIdRef.current) {
        setDetailReloadKey((value) => value + 1);
      }
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleConnectError);
    socket.on(MESSAGING_EVENTS.INBOX, handleInbox);
    socket.on(MESSAGING_EVENTS.MESSAGE, handleMessage);
    socket.connect();

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect_error", handleConnectError);
      socket.off(MESSAGING_EVENTS.INBOX, handleInbox);
      socket.off(MESSAGING_EVENTS.MESSAGE, handleMessage);
      socket.disconnect();
    };
  }, []);

  function handleFilterChange(value: ConversationStatus | "") {
    setIsLoading(true);
    setPageError("");
    setStatusFilter(value);
    setOffset(0);
    setSelectedId(null);
    setDetail(null);
    setActionError("");
    setSuccessMessage("");
  }

  function handleOffsetChange(nextOffset: number) {
    setIsLoading(true);
    setPageError("");
    setOffset(Math.max(0, nextOffset));
  }

  function handleRetryList() {
    setIsLoading(true);
    setPageError("");
    setListReloadKey((value) => value + 1);
  }

  async function handleReply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!detail || isReplying) {
      return;
    }

    const body = replyDraft.trim();

    if (body.length === 0) {
      setActionError("Write a reply before sending.");
      return;
    }

    const csrfToken = readCsrfToken();

    if (!csrfToken) {
      setActionError("Session expired. Please sign in again.");
      return;
    }

    setIsReplying(true);
    setActionError("");
    setSuccessMessage("");

    try {
      await adminApi.replyToConversation(detail.id, body, csrfToken);
      setReplyDraft("");
      setSuccessMessage("Reply sent.");
      setListReloadKey((value) => value + 1);
      setDetailReloadKey((value) => value + 1);
    } catch (error: unknown) {
      if (error instanceof AdminApiError && error.status === 401) {
        router.replace("/admin/login");
        return;
      }

      setActionError(requestErrorMessage(error, "The reply could not be sent."));
    } finally {
      setIsReplying(false);
    }
  }

  async function applyStatus(status: ConversationStatus) {
    if (!detail || isStatusUpdating) {
      return;
    }

    const csrfToken = readCsrfToken();

    if (!csrfToken) {
      setActionError("Session expired. Please sign in again.");
      return;
    }

    setIsStatusUpdating(true);
    setActionError("");
    setSuccessMessage("");

    try {
      await adminApi.updateConversationStatus(detail.id, status, csrfToken);
      setStatusPending(null);
      setSuccessMessage(`Conversation marked ${STATUS_LABELS[status].toLowerCase()}.`);
      setListReloadKey((value) => value + 1);
      setDetailReloadKey((value) => value + 1);
    } catch (error: unknown) {
      if (error instanceof AdminApiError && error.status === 401) {
        router.replace("/admin/login");
        return;
      }

      setActionError(
        requestErrorMessage(error, "The conversation status could not be updated."),
      );
    } finally {
      setIsStatusUpdating(false);
    }
  }

  function requestStatusChange(status: ConversationStatus) {
    if (!detail || status === detail.status) {
      return;
    }

    if (status === "closed") {
      setStatusPending(status);
      return;
    }

    void applyStatus(status);
  }

  const page = Math.floor(offset / PAGE_SIZE) + 1;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-12">
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-800">
            Administration
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-stone-900">
            Reader messages
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-stone-600">
            Respond to private guest conversations without exposing one reader&apos;s
            messages to another. Contact details are visible only to authorized
            staff.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              isLive
                ? "bg-emerald-50 text-emerald-900"
                : "bg-stone-100 text-stone-600"
            }`}
          >
            {isLive ? "Live updates connected" : "Live updates offline"}
          </span>
          <Link
            href="/admin"
            className="inline-flex items-center rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 transition hover:border-stone-400 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            Dashboard
          </Link>
        </div>
      </div>

      <div
        className="mb-6 flex flex-wrap gap-1.5"
        role="group"
        aria-label="Filter conversations by status"
      >
        {STATUS_FILTERS.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => handleFilterChange(option.value)}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
              statusFilter === option.value
                ? "bg-stone-900 text-white"
                : "bg-stone-100 text-stone-600 hover:bg-stone-200"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      {pageError ? (
        <div
          className="mb-6 rounded-lg border border-red-200 bg-red-50 px-3 py-3 text-sm text-red-800"
          role="alert"
        >
          <p>{pageError}</p>
          <button
            type="button"
            onClick={handleRetryList}
            className="mt-2 font-semibold underline underline-offset-2"
          >
            Try again
          </button>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(17rem,0.85fr)_minmax(0,1.5fr)]">
        <section aria-labelledby="conversation-list-heading">
          <div className="flex items-center justify-between gap-3">
            <h2
              id="conversation-list-heading"
              className="text-sm font-semibold text-stone-900"
            >
              Inbox
            </h2>
            <button
              type="button"
              onClick={handleRetryList}
              className="text-xs font-semibold text-emerald-800 underline decoration-emerald-300 underline-offset-2"
            >
              Refresh
            </button>
          </div>

          {isLoading ? (
            <div className="mt-3 space-y-2" role="status" aria-live="polite">
              <span className="sr-only">Loading conversations…</span>
              <div className="h-24 animate-pulse rounded-xl bg-stone-100 motion-reduce:animate-none" />
              <div className="h-24 animate-pulse rounded-xl bg-stone-100 motion-reduce:animate-none" />
              <div className="h-24 animate-pulse rounded-xl bg-stone-100 motion-reduce:animate-none" />
            </div>
          ) : conversations.length === 0 ? (
            <div className="mt-3 rounded-xl border border-dashed border-stone-300 bg-white p-6 text-sm text-stone-600">
              {statusFilter
                ? `No ${STATUS_LABELS[statusFilter].toLowerCase()} conversations.`
                : "No reader conversations have been started yet."}
            </div>
          ) : (
            <ul className="mt-3 space-y-2">
              {conversations.map((conversation) => (
                <li key={conversation.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(conversation.id);
                      setReplyDraft("");
                      setActionError("");
                      setSuccessMessage("");
                      setStatusPending(null);
                    }}
                    aria-pressed={selectedId === conversation.id}
                    className={`w-full rounded-xl border p-4 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
                      selectedId === conversation.id
                        ? "border-emerald-700 bg-emerald-50/60"
                        : "border-stone-200 bg-white hover:border-stone-300 hover:bg-stone-50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-stone-900">
                          {conversation.subject}
                        </p>
                        <p className="mt-1 truncate text-xs text-stone-600">
                          {conversation.contactName} ·{" "}
                          {conversation.contactEmail}
                        </p>
                      </div>
                      {conversation.unreadCount > 0 ? (
                        <span className="shrink-0 rounded-full bg-emerald-800 px-2 py-0.5 text-[0.68rem] font-semibold text-white">
                          {conversation.unreadCount} new
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-stone-500">
                      <span
                        className={`rounded-full px-2 py-0.5 font-semibold ${STATUS_STYLES[conversation.status]}`}
                      >
                        {STATUS_LABELS[conversation.status]}
                      </span>
                      <span>{formatDate(conversation.lastMessageAt)}</span>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {!isLoading && total > 0 ? (
            <nav
              aria-label="Conversation pages"
              className="mt-4 flex items-center justify-between gap-3 text-xs text-stone-600"
            >
              <button
                type="button"
                onClick={() => handleOffsetChange(offset - PAGE_SIZE)}
                disabled={offset === 0}
                className="inline-flex min-h-9 items-center rounded-lg border border-stone-300 bg-white px-3 py-1.5 font-semibold text-stone-700 transition hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Previous
              </button>
              <span>
                Page {page} of {totalPages} · {total} total
              </span>
              <button
                type="button"
                onClick={() => handleOffsetChange(offset + PAGE_SIZE)}
                disabled={page >= totalPages}
                className="inline-flex min-h-9 items-center rounded-lg border border-stone-300 bg-white px-3 py-1.5 font-semibold text-stone-700 transition hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
              </button>
            </nav>
          ) : null}
        </section>

        <section
          aria-labelledby="conversation-detail-heading"
          className="min-w-0 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6"
        >
          {!selectedId ? (
            <div className="flex min-h-80 flex-col items-center justify-center text-center">
              <p className="text-sm font-semibold text-stone-900">
                Select a conversation
              </p>
              <p className="mt-2 max-w-sm text-sm text-stone-600">
                Choose a conversation from the inbox to read the message history
                and reply. Opening a conversation marks reader messages as read.
              </p>
            </div>
          ) : detailError ? (
            <div role="alert" className="text-sm text-red-800">
              <p>{detailError}</p>
              <button
                type="button"
                onClick={() =>
                  setDetailReloadKey((value) => value + 1)
                }
                className="mt-2 font-semibold underline underline-offset-2"
              >
                Try again
              </button>
            </div>
          ) : isDetailLoading || !detail ? (
            <div
              className="h-96 animate-pulse rounded-xl bg-stone-100 motion-reduce:animate-none"
              role="status"
            >
              <span className="sr-only">Loading conversation…</span>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-200 pb-4">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-stone-500">
                    Conversation
                  </p>
                  <h2
                    id="conversation-detail-heading"
                    className="mt-1 text-balance text-xl font-semibold text-stone-900"
                  >
                    {detail.subject}
                  </h2>
                  <p className="mt-2 break-words text-xs text-stone-600">
                    {detail.contactName} ·{" "}
                    <a
                      href={`mailto:${detail.contactEmail}`}
                      className="font-semibold text-emerald-800 underline decoration-emerald-300 underline-offset-2"
                    >
                      {detail.contactEmail}
                    </a>
                  </p>
                  <p className="mt-1 text-xs text-stone-500">
                    Started {formatDate(detail.createdAt)}
                    {detail.assignedTo
                      ? ` · Assigned to ${detail.assignedTo.displayName}`
                      : ""}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[detail.status]}`}
                  >
                    {STATUS_LABELS[detail.status]}
                  </span>
                  <select
                    aria-label="Conversation status"
                    value={statusPending ?? detail.status}
                    onChange={(event) =>
                      requestStatusChange(
                        event.target.value as ConversationStatus,
                      )
                    }
                    disabled={isStatusUpdating}
                    className="min-h-9 rounded-lg border border-stone-300 bg-white px-2 py-1 text-xs font-semibold text-stone-700"
                  >
                    <option value="open">Open</option>
                    <option value="awaiting_response">Awaiting response</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>
              </div>

              {statusPending === "closed" ? (
                <div
                  className="mt-4 flex flex-wrap items-center gap-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900"
                  role="alert"
                >
                  <span>Close this conversation? The reader will not be able to reply until it is reopened.</span>
                  <button
                    type="button"
                    onClick={() => void applyStatus("closed")}
                    disabled={isStatusUpdating}
                    className="font-semibold underline underline-offset-2"
                  >
                    Confirm close
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusPending(null)}
                    className="font-semibold underline underline-offset-2"
                  >
                    Cancel
                  </button>
                </div>
              ) : null}

              {actionError ? (
                <p
                  className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
                  role="alert"
                >
                  {actionError}
                </p>
              ) : null}

              {successMessage ? (
                <p
                  className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900"
                  role="status"
                >
                  {successMessage}
                </p>
              ) : null}

              <div className="mt-4 max-h-[30rem] space-y-3 overflow-y-auto rounded-xl bg-stone-50 p-4">
                {detail.messages.length === 0 ? (
                  <p className="text-sm text-stone-600">
                    No messages have been recorded in this conversation.
                  </p>
                ) : (
                  detail.messages.map((message) => (
                    <div
                      key={message.id}
                      className={`flex ${
                        message.senderType === "admin"
                          ? "justify-end"
                          : "justify-start"
                      }`}
                    >
                      <div
                        className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm shadow-sm ${
                          message.senderType === "admin"
                            ? "rounded-br-md bg-emerald-900 text-white"
                            : "rounded-bl-md border border-stone-200 bg-white text-stone-800"
                        }`}
                      >
                        <p className="whitespace-pre-wrap break-words">
                          {message.body}
                        </p>
                        <p
                          className={`mt-2 text-[0.68rem] ${
                            message.senderType === "admin"
                              ? "text-white/70"
                              : "text-stone-500"
                          }`}
                        >
                          {message.senderType === "admin"
                            ? message.senderAdmin?.displayName ?? "Staff"
                            : detail.contactName}{" "}
                          · {formatDate(message.createdAt)}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {detail.status === "closed" ? (
                <p className="mt-4 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-600">
                  Reopen this conversation before sending another reply.
                </p>
              ) : (
                <form className="mt-4" onSubmit={handleReply}>
                  <label
                    htmlFor="admin-message-reply"
                    className="block text-sm font-semibold text-stone-800"
                  >
                    Reply to reader
                  </label>
                  <textarea
                    id="admin-message-reply"
                    value={replyDraft}
                    onChange={(event) => setReplyDraft(event.target.value)}
                    maxLength={5000}
                    rows={4}
                    disabled={isReplying}
                    className="mt-2 min-h-28 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 shadow-sm focus:border-emerald-700 focus:outline-none disabled:bg-stone-100"
                  />
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-stone-500">
                      {replyDraft.length.toLocaleString()} / 5,000
                    </span>
                    <button
                      type="submit"
                      disabled={isReplying || replyDraft.trim().length === 0}
                      className="inline-flex min-h-9 items-center rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isReplying ? "Sending…" : "Send reply"}
                    </button>
                  </div>
                </form>
              )}

              <button
                type="button"
                onClick={() => setDetailReloadKey((value) => value + 1)}
                className="mt-4 text-xs font-semibold text-emerald-800 underline decoration-emerald-300 underline-offset-2"
              >
                Refresh conversation
              </button>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
