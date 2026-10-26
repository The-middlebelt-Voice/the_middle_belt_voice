"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AdminApiError,
  adminApi,
  type AdminSessionData,
} from "@/lib/admin-api";
import { createMessagingSocket } from "@/lib/messaging-socket";
import { AdminHeader } from "@/app/admin/_components/admin-header";

export default function AdminHomePage() {
  const router = useRouter();
  const [session, setSession] = useState<AdminSessionData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [error, setError] = useState("");
  // Stable socket instance created once via lazy initializer — safe to read
  // during render without triggering the react-hooks/refs lint rule.
  const [socket] = useState(() => createMessagingSocket());

  useEffect(() => {
    let isActive = true;

    adminApi
      .me()
      .then((data) => {
        if (isActive) {
          setSession(data);
        }
      })
      .catch((requestError) => {
        if (!isActive) {
          return;
        }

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
      })
      .finally(() => {
        if (isActive) {
          setIsLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, [router]);

  // Connect socket once session is loaded.
  useEffect(() => {
    if (!session) return;

    socket.connect();

    return () => {
      socket.disconnect();
    };
  }, [session, socket]);

  async function handleLogout() {
    setIsSigningOut(true);
    setError("");
    setError("");

    try {
      await adminApi.logout();
      router.replace("/admin/login");
      router.refresh();
    } catch (requestError) {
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
          : "Sign out could not be completed.",
      );
      setIsSigningOut(false);
    }
  }

  if (isLoading) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col justify-center px-6 py-16">
        <p className="text-sm font-medium text-stone-600" role="status">
          Checking administrative session…
        </p>
      </main>
    );
  }

  if (!session) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col justify-center px-6 py-16">
        <h1 className="text-2xl font-semibold text-stone-900">
          Administration unavailable
        </h1>
        <p className="mt-3 text-stone-600">
          {error || "Sign in to continue."}
        </p>
        <Link
          href="/admin/login"
          className="mt-6 inline-flex text-sm font-semibold text-emerald-800 underline decoration-emerald-300 underline-offset-4 hover:text-emerald-950 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700"
        >
          Go to sign in
        </Link>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50">
      <AdminHeader
        session={session}
        socket={socket}
        onSignOut={handleLogout}
        isSigningOut={isSigningOut}
      />

      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-stone-400">
          Administration
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-stone-900">
          Welcome, {session.user.displayName}
        </h1>
        <p className="mt-2 text-stone-600">
          You are signed in as{" "}
          <span className="font-medium text-stone-900">
            {session.user.role.name}
          </span>
          .
        </p>
        <p className="mt-1.5 text-sm text-stone-500">
          Manage editorial content using the tools below.
        </p>

        {error ? (
          <p
            className="mt-6 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
            role="alert"
          >
            {error}
          </p>
        ) : null}

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/admin/content/articles"
            className="inline-flex items-center justify-center rounded-lg bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            Articles
          </Link>
          <Link
            href="/admin/content/categories"
            className="inline-flex items-center justify-center rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-800 transition hover:border-stone-400 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            Categories
          </Link>
          <Link
            href="/admin/content/magazines"
            className="inline-flex items-center justify-center rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-800 transition hover:border-stone-400 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            Magazines
          </Link>
          <Link
            href="/admin/comments"
            className="inline-flex items-center justify-center rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-800 transition hover:border-stone-400 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            Reader comments
          </Link>
          {session.permissions.includes("messages:manage") ? (
            <Link
              href="/admin/messages"
              className="inline-flex items-center justify-center rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-800 transition hover:border-stone-400 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            >
              Reader messages
            </Link>
          ) : null}
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-800 transition hover:border-stone-400 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            Public site
          </Link>
        </div>
      </main>
    </div>
  );
}
