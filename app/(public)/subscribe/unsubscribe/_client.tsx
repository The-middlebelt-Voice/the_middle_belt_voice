"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import {
  ReaderApiError,
  confirmUnsubscribe,
  loadUnsubscribeContext,
} from "@/lib/reader-api";

type LoadState =
  | { status: "loading" }
  | { status: "ready"; maskedEmail: string }
  | { status: "error"; message: string };

type ConfirmState =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "done"; maskedEmail: string }
  | { status: "error"; message: string };

function errorMessage(error: unknown): string {
  if (error instanceof ReaderApiError) return error.message;
  return error instanceof Error ? error.message : "The request could not be completed.";
}

export function UnsubscribeClient() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [loadState, setLoadState] = useState<LoadState>({ status: "loading" });
  const [confirmState, setConfirmState] = useState<ConfirmState>({ status: "idle" });

  useEffect(() => {
    if (!token) {
      void Promise.resolve().then(() =>
        setLoadState({
          status: "error",
          message:
            "No unsubscribe token was provided. Use the link in one of our emails.",
        }),
      );
      return;
    }

    let cancelled = false;

    loadUnsubscribeContext(token)
      .then((result) => {
        if (cancelled) return;
        setLoadState({ status: "ready", maskedEmail: result.maskedEmail });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setLoadState({ status: "error", message: errorMessage(error) });
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  async function handleConfirm() {
    if (confirmState.status === "submitting") return;

    setConfirmState({ status: "submitting" });

    try {
      const result = await confirmUnsubscribe(token);
      setConfirmState({ status: "done", maskedEmail: result.maskedEmail });
    } catch (error) {
      setConfirmState({ status: "error", message: errorMessage(error) });
    }
  }

  if (loadState.status === "loading") {
    return (
      <div
        className="h-24 animate-pulse rounded-xl bg-mist motion-reduce:animate-none"
        role="status"
      >
        <span className="sr-only">Loading…</span>
      </div>
    );
  }

  if (loadState.status === "error") {
    return (
      <div className="space-y-6">
        <Notice tone="warning" title="Link unavailable">
          {loadState.message}
        </Notice>
        <Link
          href="/"
          className="inline-flex text-sm font-semibold text-midnight underline decoration-gold underline-offset-4 hover:text-midnight-soft"
        >
          Return to homepage
        </Link>
      </div>
    );
  }

  if (confirmState.status === "done") {
    return (
      <div className="space-y-6">
        <Notice tone="info" title="Unsubscribed">
          {confirmState.maskedEmail} has been removed from all category alerts.
          You will not receive further emails from us at this address.
        </Notice>
        <Link
          href="/"
          className="inline-flex text-sm font-semibold text-midnight underline decoration-gold underline-offset-4 hover:text-midnight-soft"
        >
          Return to homepage
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <p className="text-slate-muted">
        You are about to unsubscribe{" "}
        <strong className="text-midnight">{loadState.maskedEmail}</strong> from
        all category alerts.
      </p>

      {confirmState.status === "error" ? (
        <Notice tone="warning" title="Could not unsubscribe">
          {confirmState.message}
        </Notice>
      ) : null}

      <div className="flex flex-wrap gap-4">
        <Button
          type="button"
          onClick={handleConfirm}
          disabled={confirmState.status === "submitting"}
        >
          {confirmState.status === "submitting"
            ? "Unsubscribing…"
            : "Confirm unsubscribe"}
        </Button>
        <ButtonLink href="/subscribe" variant="secondary">
          Keep my subscription
        </ButtonLink>
      </div>

      <p className="text-xs text-slate-muted">
        This action cannot be undone. You can subscribe again at any time using
        the form on this site.
      </p>
    </div>
  );
}
