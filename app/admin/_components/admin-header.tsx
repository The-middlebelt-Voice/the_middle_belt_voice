"use client";

import type { Socket } from "socket.io-client";
import type { AdminSessionData } from "@/lib/admin-api";

/**
 * AdminHeader — compatibility shim.
 *
 * Navigation is now provided by AdminShell / AdminSidebar in
 * app/admin/layout.tsx. This component accepts the same props as before so
 * existing pages compile without changes, but it renders nothing so no
 * duplicate header appears alongside the sidebar.
 */
export function AdminHeader(
  // Props are intentionally unused — kept only for call-site compatibility
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _props: {
    session: AdminSessionData;
    socket: Socket | null;
    onSignOut: () => void;
    isSigningOut?: boolean;
  },
) {
  return null;
}
