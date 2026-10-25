"use client";

import { useEffect, useSyncExternalStore } from "react";
import { AuthShell } from "../_components/auth-shell";
import { ResetPasswordForm } from "./reset-password-form";

let capturedHash: string | null = null;
let capturedToken: string | null = null;

function readTokenFromFragment(): string {
  if (!window.location.hash) {
    return "";
  }

  const params = new URLSearchParams(window.location.hash.slice(1));

  return params.get("token") ?? "";
}

function getClientToken(): string {
  if (typeof window === "undefined") {
    return "";
  }

  if (
    capturedToken === null ||
    (window.location.hash !== "" && window.location.hash !== capturedHash)
  ) {
    capturedHash = window.location.hash;
    capturedToken = readTokenFromFragment();
  }

  return capturedToken;
}

function subscribeToHash(): () => void {
  return () => {};
}

export default function ResetPasswordPage() {
  const token = useSyncExternalStore(
    subscribeToHash,
    getClientToken,
    () => null,
  );

  useEffect(() => {
    if (window.location.hash) {
      window.history.replaceState({}, "", "/admin/reset-password");
    }
  }, []);

  if (token === null) {
    return (
      <AuthShell
        title="Choose a new password"
        description="Use at least 12 characters. Completing the reset signs out every active administrator session."
      >
        <p className="text-sm text-stone-600" role="status">
          Loading reset form…
        </p>
      </AuthShell>
    );
  }

  return <ResetPasswordForm initialToken={token} />;
}
