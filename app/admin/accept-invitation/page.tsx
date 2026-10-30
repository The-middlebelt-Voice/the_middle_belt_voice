"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Eye, EyeOff } from "lucide-react";
import { AdminApiError, adminApi } from "@/lib/admin-api";
import {
  AuthShell,
  errorClassName,
  fieldClassName,
  labelClassName,
  primaryButtonClassName,
  successClassName,
} from "../_components/auth-shell";

type InvitationState = "loading" | "valid" | "invalid" | "expired" | "revoked" | "used" | "missing";

function getInvitationError(error: unknown): InvitationState {
  if (error instanceof AdminApiError) {
    if (error.code === "INVITATION_EXPIRED") return "expired";
    if (error.code === "INVITATION_REVOKED") return "revoked";
    if (error.code === "INVITATION_ALREADY_USED") return "used";
  }
  return "invalid";
}

export default function AcceptInvitationPage() {
  const [token, setToken] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [invitationState, setInvitationState] = useState<InvitationState>("loading");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      const rawToken = new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "";
      window.history.replaceState(null, "", window.location.pathname);
      if (!rawToken) {
        if (active) setInvitationState("missing");
        return;
      }
      if (active) setToken(rawToken);
      try {
        const invitation = await adminApi.validateAdminInvitation(rawToken);
        if (!active) return;
        setInviteEmail(invitation.email);
        setInvitationState("valid");
      } catch (requestError) {
        if (active) setInvitationState(getInvitationError(requestError));
      }
    })();
    return () => { active = false; };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (password.length < 12 || password.length > 128) {
      setError("Choose a password between 12 and 128 characters long.");
      return;
    }
    if (password !== confirmation) {
      setError("The passwords do not match.");
      return;
    }
    setIsSubmitting(true);
    try {
      await adminApi.acceptAdminInvitation({
        token,
        displayName: displayName.trim(),
        password,
        confirmPassword: confirmation,
      });
      setPassword("");
      setConfirmation("");
      setSuccess(true);
    } catch (requestError) {
      if (requestError instanceof AdminApiError && requestError.code.startsWith("INVITATION_")) {
        setInvitationState(getInvitationError(requestError));
      }
      setError(requestError instanceof AdminApiError
        ? requestError.message
        : "Your account could not be created. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (invitationState === "loading") {
    return <AuthShell title="Checking your invitation" description="Please wait while we verify the secure invitation link."><p role="status" className="text-sm text-slate-muted">Checking invitation…</p></AuthShell>;
  }

  if (invitationState !== "valid" && !success) {
    const content: Record<Exclude<InvitationState, "loading" | "valid">, { title: string; description: string }> = {
      invalid: { title: "Invitation link invalid", description: "This invitation link is not valid. Ask an administrator to send a new invitation." },
      expired: { title: "Invitation expired", description: "This invitation has expired. Ask an administrator to send a new invitation." },
      revoked: { title: "Invitation revoked", description: "This invitation is no longer active. Contact the administrator who invited you." },
      used: { title: "Invitation already used", description: "This invitation has already been used to create an account." },
      missing: { title: "Invitation link required", description: "Open the secure link from your administrator invitation email to continue." },
    };
    const state = invitationState as Exclude<InvitationState, "loading" | "valid">;
    return (
      <AuthShell title={content[state].title} description={content[state].description}>
        <Link href="/admin/login" className="text-sm font-semibold text-emerald-800 underline underline-offset-4">Return to administrator sign in</Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title={success ? "Account created" : "Set up your administrator account"}
      description={success ? "Your administrator account is ready. Sign in with the invited email and password you just created." : "Create your account to accept the administrator invitation."}
    >
      {success ? (
        <div className="space-y-5">
          <p className={successClassName} role="status">Administrator account created for {inviteEmail}.</p>
          <Link href="/admin/login" className="inline-flex text-sm font-semibold text-emerald-800 underline underline-offset-4">Go to administrator sign in</Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <p className="rounded-lg border border-line bg-mist px-3 py-2 text-sm text-charcoal">Invited address: <span className="font-semibold">{inviteEmail}</span></p>
          {error ? <p className={errorClassName} role="alert">{error}</p> : null}
          <div>
            <label className={labelClassName} htmlFor="admin-display-name">Your name</label>
            <input id="admin-display-name" name="name" autoComplete="name" required maxLength={120} className={fieldClassName} value={displayName} onChange={(event) => setDisplayName(event.target.value)} disabled={isSubmitting} />
          </div>
          <div>
            <label className={labelClassName} htmlFor="admin-new-password">New password</label>
            <div className="relative">
              <input id="admin-new-password" name="password" type={showPassword ? "text" : "password"} autoComplete="new-password" required minLength={12} maxLength={128} className={`${fieldClassName} pr-12`} value={password} onChange={(event) => setPassword(event.target.value)} disabled={isSubmitting} aria-describedby="admin-password-help" />
              <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-slate-muted focus-visible:outline-2 focus-visible:outline-gold">
                {showPassword ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
              </button>
            </div>
            <p id="admin-password-help" className="mt-2 text-xs text-slate-muted">Use 12 to 128 characters.</p>
          </div>
          <div>
            <label className={labelClassName} htmlFor="admin-confirm-password">Confirm password</label>
            <input id="admin-confirm-password" name="confirmPassword" type={showPassword ? "text" : "password"} autoComplete="new-password" required minLength={12} maxLength={128} className={fieldClassName} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} disabled={isSubmitting} />
          </div>
          <button type="submit" className={primaryButtonClassName} disabled={isSubmitting || !displayName.trim() || !password || !confirmation}>
            {isSubmitting ? "Creating account…" : "Create administrator account"}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
