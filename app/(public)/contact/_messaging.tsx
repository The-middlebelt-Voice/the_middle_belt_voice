"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form-controls";
import { Notice } from "@/components/ui/notice";
import {
  createGuestConversation,
  fetchGuestConversation,
  markGuestConversationRead,
  ReaderApiError,
  sendGuestMessage,
  type ConversationStatus,
  type GuestConversation,
  type GuestConversationMessage,
} from "@/lib/reader-api";
import {
  createMessagingSocket,
  MESSAGING_EVENTS,
  type ConversationErrorPayload,
  type ConversationMessagePayload,
  type ConversationUpdatedPayload,
} from "@/lib/messaging-socket";
import type { Socket } from "socket.io-client";

const STORAGE_KEY = "mbv_guest_conversations";
const MAX_STORED_CONVERSATIONS = 5;

const STATUS_LABELS: Record<ConversationStatus, string> = {
  open: "Awaiting publication reply",
  awaiting_response: "Reply received",
  closed: "Closed",
};

const STATUS_STYLES: Record<ConversationStatus, string> = {
  open: "bg-amber-50 text-amber-900",
  awaiting_response: "bg-emerald-50 text-emerald-900",
  closed: "bg-stone-100 text-stone-600",
};

interface StoredConversation {
  id: string;
  accessToken: string;
  subject: string;
  tokenExpiresAt: string;
}

interface MessageForm {
  subject: string;
  contactName: string;
  contactEmail: string;
  message: string;
  website: string;
}

const emptyForm: MessageForm = {
  subject: "",
  contactName: "",
  contactEmail: "",
  message: "",
  website: "",
};

function isStoredConversation(value: unknown): value is StoredConversation {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Record<string, unknown>;

  return (
    typeof candidate.id === "string" &&
    typeof candidate.accessToken === "string" &&
    typeof candidate.subject === "string" &&
    typeof candidate.tokenExpiresAt === "string"
  );
}

function readStoredConversations(): StoredConversation[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);

    if (!raw) {
      return [];
    }

    const parsed: unknown = JSON.parse(raw);

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter(isStoredConversation).slice(0, MAX_STORED_CONVERSATIONS);
  } catch {
    return [];
  }
}

function writeStoredConversations(conversations: StoredConversation[]) {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(conversations.slice(0, MAX_STORED_CONVERSATIONS)),
    );
  } catch {
    return;
  }
}

function mergeMessage(
  messages: GuestConversationMessage[],
  message: GuestConversationMessage,
): GuestConversationMessage[] {
  if (messages.some((item) => item.id === message.id)) {
    return messages;
  }

  return [...messages, message].sort((left, right) => {
    const leftTime = new Date(left.createdAt).getTime();
    const rightTime = new Date(right.createdAt).getTime();

    return leftTime !== rightTime
      ? leftTime - rightTime
      : left.id.localeCompare(right.id);
  });
}

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function errorMessage(error: unknown): string {
  if (error instanceof ReaderApiError) {
    return error.message;
  }

  return error instanceof Error
    ? error.message
    : "The request could not be completed.";
}

export function ContactMessaging() {
  const [stored, setStored] = useState<StoredConversation[]>([]);
  const [active, setActive] = useState<StoredConversation | null>(null);
  const [conversation, setConversation] =
    useState<GuestConversation | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [form, setForm] = useState<MessageForm>(emptyForm);
  const [isCreating, setIsCreating] = useState(false);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [reply, setReply] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [replyError, setReplyError] = useState("");
  const [isLive, setIsLive] = useState(false);
  const [liveError, setLiveError] = useState("");
  const [confirmForget, setConfirmForget] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const socketRef = useRef<Socket | null>(null);
  const messageEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;

    queueMicrotask(() => {
      if (cancelled) {
        return;
      }

      const conversations = readStoredConversations();
      setStored(conversations);

      if (conversations[0]) {
        setActive(conversations[0]);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!active) {
      return;
    }

    let cancelled = false;
    const controller = new AbortController();

    async function loadConversation() {
      setIsLoading(true);
      setLoadError("");
      setConversation(null);

      try {
        const data = await fetchGuestConversation(
          active!.id,
          active!.accessToken,
          { signal: controller.signal },
        );

        if (cancelled) {
          return;
        }

        setConversation(data);
        void markGuestConversationRead(
          active!.id,
          active!.accessToken,
        ).catch(() => undefined);
      } catch (error: unknown) {
        if (cancelled || controller.signal.aborted) {
          return;
        }

        setLoadError(errorMessage(error));
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadConversation();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [active, reloadKey]);

  useEffect(() => {
    if (!active) {
      return;
    }

    const socket = createMessagingSocket();
    socketRef.current = socket;
    let isSubscribed = false;

    function subscribe() {
      if (!active) {
        return;
      }

      socket.emit(
        MESSAGING_EVENTS.SUBSCRIBE,
        {
          conversationId: active.id,
          accessToken: active.accessToken,
        },
        (result: { ok: boolean; error?: { message?: string } }) => {
          if (!result.ok) {
            setLiveError(
              result.error?.message ?? "Live updates are unavailable.",
            );
          }
        },
      );
    }

    const handleConnect = () => {
      setIsLive(true);
      setLiveError("");

      if (!isSubscribed) {
        subscribe();
        isSubscribed = true;
      }
    };
    const handleDisconnect = () => {
      setIsLive(false);
      isSubscribed = false;
    };
    const handleConnectError = () => {
      setIsLive(false);
      setLiveError(
        "Live updates are unavailable. Messages can still be refreshed.",
      );
    };
    const handleMessage = (payload: ConversationMessagePayload) => {
      if (payload.conversationId !== active.id) {
        return;
      }

      setConversation((current) =>
        current
          ? {
              ...current,
              status: payload.status,
              lastMessageAt: payload.lastMessageAt,
              messages: mergeMessage(current.messages, payload.message),
            }
          : current,
      );

      if (payload.message.senderType === "admin") {
        void markGuestConversationRead(
          active.id,
          active.accessToken,
        ).catch(() => undefined);
      }
    };
    const handleUpdated = (payload: ConversationUpdatedPayload) => {
      if (payload.conversationId !== active.id) {
        return;
      }

      setConversation((current) =>
        current
          ? {
              ...current,
              status: payload.status,
              lastMessageAt: payload.lastMessageAt,
            }
          : current,
      );
    };
    const handleError = (payload: ConversationErrorPayload) => {
      setLiveError(payload.message);
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleConnectError);
    socket.on(MESSAGING_EVENTS.MESSAGE, handleMessage);
    socket.on(MESSAGING_EVENTS.UPDATED, handleUpdated);
    socket.on(MESSAGING_EVENTS.ERROR, handleError);
    socket.connect();

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect_error", handleConnectError);
      socket.off(MESSAGING_EVENTS.MESSAGE, handleMessage);
      socket.off(MESSAGING_EVENTS.UPDATED, handleUpdated);
      socket.off(MESSAGING_EVENTS.ERROR, handleError);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [active]);

  useEffect(() => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    messageEndRef.current?.scrollIntoView({
      block: "nearest",
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }, [conversation?.messages.length]);

  function updateForm<K extends keyof MessageForm>(key: K, value: FormDataEntryValue) {
    setForm((current) => ({
      ...current,
      [key]: String(value),
    }));
  }

  function rememberConversation(conversationToStore: StoredConversation) {
    const next = [
      conversationToStore,
      ...stored.filter((item) => item.id !== conversationToStore.id),
    ].slice(0, MAX_STORED_CONVERSATIONS);

    setStored(next);
    writeStoredConversations(next);
    setActive(conversationToStore);
  }

  function forgetConversation(id: string) {
    const next = stored.filter((item) => item.id !== id);

    setStored(next);
    writeStoredConversations(next);
    setConfirmForget(false);

    if (active?.id === id) {
      setActive(null);
      setConversation(null);
      setLoadError("");
      setReply("");
      setReplyError("");
    }
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isCreating) {
      return;
    }

    setFormError("");
    setSuccessMessage("");

    if (form.contactName.trim().length === 0) {
      setFormError("Enter your name for this conversation.");
      return;
    }

    if (form.subject.trim().length < 3) {
      setFormError("Enter a subject of at least 3 characters.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contactEmail.trim())) {
      setFormError("Enter a valid email address for replies.");
      return;
    }

    if (form.message.trim().length === 0) {
      setFormError("Write a message before sending.");
      return;
    }

    setIsCreating(true);

    try {
      const result = await createGuestConversation({
        subject: form.subject,
        contactName: form.contactName,
        contactEmail: form.contactEmail,
        message: form.message,
        website: form.website,
      });

      setForm(emptyForm);

      if (!result.accessToken) {
        setSuccessMessage(result.message);
        return;
      }

      rememberConversation({
        id: result.id,
        accessToken: result.accessToken,
        subject: result.subject,
        tokenExpiresAt: result.tokenExpiresAt,
      });
      setSuccessMessage(
        "Your conversation is ready. Keep this browser to continue it.",
      );
    } catch (error: unknown) {
      setFormError(errorMessage(error));
    } finally {
      setIsCreating(false);
    }
  }

  async function handleReply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!active || !conversation || isSending) {
      return;
    }

    const body = reply.trim();

    if (body.length === 0) {
      setReplyError("Write a message before sending.");
      return;
    }

    setIsSending(true);
    setReplyError("");

    try {
      const result = await sendGuestMessage(
        active.id,
        active.accessToken,
        body,
      );

      setConversation((current) =>
        current
          ? {
              ...current,
              status: result.status,
              lastMessageAt: result.message.createdAt,
              messages: mergeMessage(current.messages, result.message),
            }
          : current,
      );
      setReply("");
    } catch (error: unknown) {
      setReplyError(errorMessage(error));
    } finally {
      setIsSending(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
      <div>
        <h2 className="font-editorial text-3xl font-semibold text-midnight">
          Message the publication
        </h2>
        <p className="mt-3 max-w-2xl text-pretty leading-relaxed text-slate-muted">
          Start a private conversation without creating a reader account. Your
          conversation access is stored only in this browser and expires after
          90 days. Do not send passwords, private keys, financial details, or
          other sensitive information.
        </p>

        {stored.length > 0 ? (
          <div className="mt-5 rounded-xl border border-line bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-semibold text-midnight">
                Your conversations
              </p>
              <Button
                type="button"
                variant="ghost"
                className="min-h-9 px-3 text-xs"
                onClick={() => {
                  setActive(null);
                  setConversation(null);
                  setLoadError("");
                  setReply("");
                  setReplyError("");
                  setSuccessMessage("");
                }}
              >
                Start a new message
              </Button>
            </div>
            <ul className="mt-3 flex flex-wrap gap-2">
              {stored.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => setActive(item)}
                    aria-pressed={active?.id === item.id}
                    className={`btn-transition max-w-full rounded-full border px-3 py-1.5 text-left text-xs font-semibold focus-ring ${
                      active?.id === item.id
                        ? "border-midnight bg-midnight text-white"
                        : "border-midnight/15 bg-mist text-midnight hover:border-midnight/35"
                    }`}
                  >
                    <span className="block max-w-64 truncate">
                      {item.subject}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {successMessage ? (
          <p
            className="animate-fade-in mt-4 rounded-lg border border-success/20 bg-success-soft/40 px-3 py-2 text-sm text-success"
            role="status"
          >
            {successMessage}
          </p>
        ) : null}

        {active ? (
          <section className="mt-6" aria-labelledby="conversation-heading">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-gold-ink">
                  Private conversation
                </p>
                <h3
                  id="conversation-heading"
                  className="mt-1 font-editorial text-2xl font-semibold text-midnight"
                >
                  {active.subject}
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {conversation ? (
                  <span
                    className={`tab-transition rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[conversation.status]}`}
                  >
                    {STATUS_LABELS[conversation.status]}
                  </span>
                ) : null}
                <span
                  className={`tab-transition rounded-full px-2.5 py-1 text-xs font-semibold ${
                    isLive
                      ? "bg-emerald-50 text-emerald-900"
                      : "bg-stone-100 text-stone-600"
                  }`}
                >
                  {isLive ? "Live" : "Offline"}
                </span>
              </div>
            </div>

            {loadError ? (
              <div
                className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-3 text-sm text-red-800"
                role="alert"
              >
                <p>{loadError}</p>
                <div className="mt-2 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setReloadKey((value) => value + 1)}
                    className="font-semibold underline underline-offset-2"
                  >
                    Try again
                  </button>
                  {confirmForget ? (
                    <>
                      <button
                        type="button"
                        onClick={() => forgetConversation(active.id)}
                        className="font-semibold underline underline-offset-2"
                      >
                        Remove from this browser
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmForget(false)}
                        className="font-semibold underline underline-offset-2"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmForget(true)}
                      className="font-semibold underline underline-offset-2"
                    >
                      Forget conversation
                    </button>
                  )}
                </div>
              </div>
            ) : null}

            {liveError ? (
              <p
                className="animate-fade-in mt-4 rounded-lg border border-warning/25 bg-warning-soft/40 px-3 py-2 text-sm text-warning"
                role="status"
              >
                {liveError}
              </p>
            ) : null}

            {isLoading ? (
              <div
                className="skeleton-shimmer mt-4 h-64 rounded-xl"
                role="status"
              >
                <span className="sr-only">Loading your conversation…</span>
              </div>
            ) : conversation ? (
              <>
                <div className="mt-4 max-h-96 space-y-3 overflow-y-auto rounded-xl border border-line bg-mist p-4">
                  {conversation.messages.map((message, index) => (
                    <div
                      key={message.id}
                      className={`flex ${
                        message.senderType === "guest"
                          ? "justify-end"
                          : "justify-start"
                      }`}
                    >
                      <div
                        className={`${
                          index === conversation.messages.length - 1
                            ? "animate-fade-in"
                            : ""
                        } max-w-[88%] rounded-2xl px-4 py-3 text-sm shadow-sm ${
                          message.senderType === "guest"
                            ? "rounded-br-md bg-midnight text-white"
                            : "rounded-bl-md border border-line bg-white text-charcoal"
                        }`}
                      >
                        <p className="whitespace-pre-wrap break-words">
                          {message.body}
                        </p>
                        <p
                          className={`mt-2 text-[0.68rem] ${
                            message.senderType === "guest"
                              ? "text-white/65"
                              : "text-slate-muted"
                          }`}
                        >
                          {message.senderType === "admin"
                            ? "The Middle Belt Voice"
                            : "You"}{" "}
                          · {formatDate(message.createdAt)}
                        </p>
                      </div>
                    </div>
                  ))}
                  <div ref={messageEndRef} />
                </div>

                {conversation.status === "closed" ? (
                  <Notice className="mt-4" tone="warning" title="Conversation closed">
                    This conversation has been closed by the publication.
                    Existing messages remain available in this browser, but new
                    replies cannot be sent.
                  </Notice>
                ) : (
                  <form className="mt-4" onSubmit={handleReply}>
                    <Field
                      label="Reply"
                      htmlFor="guest-message-reply"
                      hint="Up to 5,000 characters. Messages are shown as plain text."
                    >
                      <Textarea
                        id="guest-message-reply"
                        value={reply}
                        onChange={(event) => setReply(event.target.value)}
                        maxLength={5000}
                        rows={4}
                        disabled={isSending}
                        className="min-h-28"
                      />
                    </Field>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                      <span className="text-xs text-slate-muted">
                        {reply.length.toLocaleString()} / 5,000
                      </span>
                      <Button
                        type="submit"
                        disabled={isSending || reply.trim().length === 0}
                      >
                        {isSending ? "Sending…" : "Send reply"}
                      </Button>
                    </div>
                    {replyError ? (
                      <p
                        className="animate-fade-in mt-2 text-sm text-error"
                        role="alert"
                      >
                        {replyError}
                      </p>
                    ) : null}
                  </form>
                )}

                <button
                  type="button"
                  onClick={() => setReloadKey((value) => value + 1)}
                  className="mt-4 text-sm font-semibold text-midnight underline decoration-gold underline-offset-4"
                >
                  Refresh conversation
                </button>
              </>
            ) : null}
          </section>
        ) : (
          <form className="mt-6 space-y-5" onSubmit={handleCreate} noValidate>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Your name" htmlFor="message-name">
                <Input
                  id="message-name"
                  name="name"
                  value={form.contactName}
                  onChange={(event) =>
                    updateForm("contactName", event.target.value)
                  }
                  maxLength={120}
                  autoComplete="name"
                  required
                  disabled={isCreating}
                />
              </Field>
              <Field
                label="Email address"
                htmlFor="message-email"
                hint="Used only for this conversation."
              >
                <Input
                  id="message-email"
                  name="email"
                  type="email"
                  value={form.contactEmail}
                  onChange={(event) =>
                    updateForm("contactEmail", event.target.value)
                  }
                  maxLength={320}
                  autoComplete="email"
                  required
                  disabled={isCreating}
                />
              </Field>
            </div>

            <Field label="Subject" htmlFor="message-subject">
              <Input
                id="message-subject"
                name="subject"
                value={form.subject}
                onChange={(event) =>
                  updateForm("subject", event.target.value)
                }
                maxLength={200}
                required
                disabled={isCreating}
              />
            </Field>

            <Field
              label="Message"
              htmlFor="message-body"
              hint="Up to 5,000 characters. Do not include sensitive information."
            >
              <Textarea
                id="message-body"
                name="message"
                value={form.message}
                onChange={(event) =>
                  updateForm("message", event.target.value)
                }
                maxLength={5000}
                rows={7}
                required
                disabled={isCreating}
              />
            </Field>

            <div className="sr-only" aria-hidden="true">
              <label htmlFor="message-website">
                Leave this field empty
              </label>
              <input
                id="message-website"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                value={form.website}
                onChange={(event) =>
                  updateForm("website", event.target.value)
                }
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-slate-muted">
                {form.message.length.toLocaleString()} / 5,000
              </span>
              <Button type="submit" disabled={isCreating}>
                {isCreating ? "Starting conversation…" : "Send message"}
              </Button>
            </div>

            {formError ? (
              <p className="animate-fade-in text-sm text-error" role="alert">
                {formError}
              </p>
            ) : null}

            <p className="text-xs leading-relaxed text-slate-muted">
              Excessive or duplicate submissions are rate-limited. Conversation
              access tokens are stored as hashes on the server and are never
              included in page addresses or request logs.
            </p>
          </form>
        )}
      </div>

      <aside className="rounded-2xl border border-line bg-white p-7 shadow-card">
        <p className="text-xs font-semibold uppercase tracking-widest text-gold-ink">
          Before you write
        </p>
        <h2 className="mt-3 font-editorial text-2xl font-semibold text-midnight">
          Help us direct your message.
        </h2>
        <ul className="mt-5 space-y-4 text-sm leading-relaxed text-slate-muted">
          <li className="border-l-2 border-gold pl-4">
            Describe the subject clearly and include enough context for the
            message to be understood.
          </li>
          <li className="border-l-2 border-line pl-4">
            Do not send passwords, private keys, financial details, or sensitive
            personal information.
          </li>
          <li className="border-l-2 border-line pl-4">
            Keep this browser to return to your conversation after a refresh.
            Conversation access expires after 90 days.
          </li>
        </ul>
        <div className="mt-7 rounded-xl bg-mist p-4 text-xs leading-relaxed text-slate-muted">
          Messages are private between you and authorized publication staff.
          They are not published on the website.
        </div>
      </aside>
    </div>
  );
}
