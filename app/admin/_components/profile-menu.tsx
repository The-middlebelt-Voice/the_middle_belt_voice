"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { AdminSessionData } from "@/lib/admin-api";

interface ProfileMenuProps {
  session: AdminSessionData;
  onSignOut: () => void;
  isSigningOut?: boolean;
}

export function ProfileMenu({ session, onSignOut, isSigningOut = false }: ProfileMenuProps) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const initials = session.user.displayName
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="btn-transition flex items-center gap-2 rounded-full border border-line bg-white px-2 py-1 text-sm text-midnight hover:bg-mist focus-ring"
      >
        <span className="grid size-7 place-items-center rounded-full bg-midnight text-xs font-semibold text-white">
          {initials}
        </span>
        <span className="hidden max-w-[120px] truncate text-xs font-medium sm:block">
          {session.user.displayName}
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="currentColor"
          className="size-4 text-slate-muted"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.512a.75.75 0 01-1.08 0L5.21 8.27a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {open ? (
        <div className="absolute right-0 mt-2 w-56 rounded-lg border border-line bg-white shadow-lg">
          <div className="border-b border-line px-4 py-3">
            <p className="text-sm font-semibold text-midnight">{session.user.displayName}</p>
            <p className="truncate text-xs text-slate-muted">{session.user.email}</p>
          </div>
          <div className="py-1">
            <Link
              href="/admin/settings"
              onClick={() => setOpen(false)}
              className="block px-4 py-2 text-sm text-midnight hover:bg-mist"
            >
              Settings
            </Link>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onSignOut();
              }}
              disabled={isSigningOut}
              className="block w-full px-4 py-2 text-left text-sm text-midnight hover:bg-mist disabled:opacity-50"
            >
              {isSigningOut ? "Signing out…" : "Sign out"}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
