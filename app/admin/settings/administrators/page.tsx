"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AdminApiError, adminApi, readCsrfToken, type AdminAdministratorRecord, type AdminInvitationRecord } from "@/lib/admin-api";

function invitationError(error: unknown): string {
  if (error instanceof AdminApiError) {
    switch (error.code) {
      case "VALIDATION_ERROR":
        return "Enter a valid email address.";
      case "ADMIN_ACCOUNT_EXISTS":
        return "A staff account already uses this email address.";
      case "INVITATION_PENDING":
        return "An active invitation already exists for this email address.";
      case "EMAIL_NOT_CONFIGURED":
        return "Email delivery is not configured. Ask the site operator to configure the email provider.";
      case "INVITATION_EMAIL_FAILED":
        return "The invitation was not sent. Check the email provider and try again.";
      case "RATE_LIMITED":
        return "Too many invitations were requested. Please try again later.";
      case "INVALID_CSRF_TOKEN":
      case "AUTHENTICATION_REQUIRED":
        return "Your session expired. Sign in again before inviting an administrator.";
      default:
        return error.message;
    }
  }
  return "A network error prevented the invitation from being sent. Please try again.";
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function AdministratorsPage() {
  const [email, setEmail] = useState("");
  const [administrators, setAdministrators] = useState<AdminAdministratorRecord[]>([]);
  const [invitations, setInvitations] = useState<AdminInvitationRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadAccounts = useCallback(async () => {
    const result = await adminApi.listAdminAccounts();
    setAdministrators(result.administrators);
    setInvitations(result.invitations);
  }, []);

  useEffect(() => {
    let active = true;
    adminApi.listAdminAccounts()
      .then((result) => {
        if (!active) return;
        setAdministrators(result.administrators);
        setInvitations(result.invitations);
      })
      .catch((requestError: unknown) => {
        if (active) setError(invitationError(requestError));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => { active = false; };
  }, []);

  async function handleInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Enter a valid email address.");
      return;
    }

    const csrfToken = readCsrfToken();
    if (!csrfToken) {
      setError("Your session expired. Sign in again before inviting an administrator.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await adminApi.inviteAdministrator(normalizedEmail, csrfToken);
      setEmail("");
      setSuccess(`Invitation sent to ${result.invitation.email}.`);
      await loadAccounts();
    } catch (requestError) {
      setError(invitationError(requestError));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-7">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-ink">Administration</p>
        <h1 className="mt-2 font-editorial text-3xl font-semibold text-midnight">Administrator Management</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-muted">
          Invite trusted staff to create an administrator account. Invitation links expire after 24 hours and can be used once.
        </p>
      </header>

      <section className="rounded-xl border border-line bg-white p-5 shadow-sm sm:p-6" aria-labelledby="invite-admin-heading">
        <h2 id="invite-admin-heading" className="font-editorial text-xl font-semibold text-midnight">Invite an administrator</h2>
        <form onSubmit={handleInvite} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label htmlFor="administrator-email" className="mb-1 block text-sm font-medium text-charcoal">Email address</label>
            <input
              id="administrator-email"
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="Enter administrator email address"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              maxLength={320}
              disabled={isSubmitting}
              className="w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-base text-charcoal outline-none transition-colors focus:border-midnight focus:ring-2 focus:ring-midnight/10 disabled:bg-mist"
            />
          </div>
          <button
            type="submit"
            disabled={isSubmitting || !email.trim()}
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-midnight px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-midnight-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold disabled:cursor-not-allowed disabled:opacity-55"
          >
            {isSubmitting ? "Sending invitation…" : "Invite administrator"}
          </button>
        </form>
        {error ? <p className="mt-3 rounded-lg border border-error/20 bg-error-soft px-4 py-3 text-sm text-error" role="alert">{error}</p> : null}
        {success ? <p className="mt-3 rounded-lg border border-success/20 bg-success-soft px-4 py-3 text-sm text-success" role="status">{success}</p> : null}
      </section>

      <section className="mt-8" aria-labelledby="administrator-list-heading">
        <h2 id="administrator-list-heading" className="font-editorial text-xl font-semibold text-midnight">Administrators</h2>
        {isLoading ? <p className="mt-4 text-sm text-slate-muted" role="status">Loading administrator accounts…</p> : null}
        {!isLoading && !administrators.length && !error ? <p className="mt-4 rounded-xl border border-line bg-white p-5 text-sm text-slate-muted">No administrator accounts were found.</p> : null}
        {administrators.length ? (
          <ul className="mt-4 divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
            {administrators.map((administrator) => (
              <li key={administrator.id} className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-medium text-midnight">{administrator.displayName}</p>
                  <p className="text-sm text-slate-muted">{administrator.email}</p>
                </div>
                <div className="text-sm sm:text-right">
                  <p className={administrator.isActive ? "font-medium text-success" : "font-medium text-slate-muted"}>{administrator.isActive ? "Active" : "Inactive"}</p>
                  <p className="text-xs text-slate-muted">Added {formatDate(administrator.createdAt)}</p>
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <section className="mt-8" aria-labelledby="pending-invitations-heading">
        <h2 id="pending-invitations-heading" className="font-editorial text-xl font-semibold text-midnight">Pending invitations</h2>
        {isLoading ? null : invitations.length ? (
          <ul className="mt-4 divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
            {invitations.map((invitation) => (
              <li key={invitation.id} className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-medium text-midnight">{invitation.email}</p>
                  <p className="text-sm text-slate-muted">Invited by {invitation.invitedBy.displayName}</p>
                </div>
                <p className="text-xs text-slate-muted sm:text-right">Expires {formatDate(invitation.expiresAt)}</p>
              </li>
            ))}
          </ul>
        ) : <p className="mt-4 rounded-xl border border-line bg-white p-5 text-sm text-slate-muted">There are no pending invitations.</p>}
      </section>
    </div>
  );
}
