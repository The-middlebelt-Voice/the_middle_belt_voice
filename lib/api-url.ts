/**
 * Single source of truth for the public API base URL.
 *
 * `NEXT_PUBLIC_API_URL` is the supported variable. The older
 * `NEXT_PUBLIC_API_BASE_URL` and `NEXT_PUBLIC_API_BASE` names remain
 * accepted so existing deployments keep working.
 */
const configuredApiUrl =
  process.env.NEXT_PUBLIC_API_URL ??
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  process.env.NEXT_PUBLIC_API_BASE;

export const PUBLIC_API_BASE = (
  configuredApiUrl ?? "http://localhost:4000/api"
).replace(/\/+$/, "");
