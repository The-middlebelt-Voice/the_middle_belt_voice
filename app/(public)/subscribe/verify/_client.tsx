"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ButtonLink } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { ReaderApiError, verifySubscription } from "@/lib/reader-api";

type State =
  | { status: "loading" }
  | { status: "success"; manageToken?: string }
  | { status: "error"; message: string };

export function VerifyClient() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    if (!token) {
      void Promise.resolve().then(() =>
        setState({
          status: "error",
          message:
            "No verification token was provided. Check the link in your email.",
        }),
      );
      return;
    }

    let cancelled = false;

    verifySubscription(token)
      .then((result) => {
        if (cancelled) return;
        setState({ status: "success", manageToken: result.manageToken });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const message =
          error instanceof ReaderApiError
            ? error.message
            : "The verification link could not be used. It may have expired or already been used.";
        setState({ status: "error", message });
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  if (state.status === "loading") {
    return (
      <div
        className="h-24 animate-pulse rounded-xl bg-mist motion-reduce:animate-none"
        role="status"
      >
        <span className="sr-only">Verifying your subscription…</span>
      </div>
    );
  }

  if (state.status === "success") {
    return (
      <div className="space-y-6">
        <Notice tone="info" title="Subscription confirmed">
          Your email address is verified. You will receive alerts for the
          categories you selected.
        </Notice>
        <div className="flex flex-wrap gap-3">
          {state.manageToken ? (
            <ButtonLink
              href={`/subscribe/manage?token=${encodeURIComponent(state.manageToken)}`}
            >
              Update preferences
            </ButtonLink>
          ) : null}
          <Link
            href="/"
            className="inline-flex items-center text-sm font-semibold text-midnight underline decoration-gold underline-offset-4 hover:text-midnight-soft"
          >
            Return to homepage
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Notice tone="warning" title="Verification failed">
        {state.message}
      </Notice>
      <ButtonLink href="/subscribe">Subscribe again</ButtonLink>
    </div>
  );
}
