// Last-resort value so the build never gets an empty URL.
// Change this to your real domain once you have one.
const defaultProductionUrl = "https://the-middle-belt-voice.vercel.app";
const localUrl = "http://localhost:3000";

function normalizeUrl(value: string | undefined): string | null {
  const raw = value?.trim();
  if (!raw) return null;

  // Vercel's system variables have no protocol, so add one if it is missing.
  const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;

  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.toString().replace(/\/$/, "");
  } catch {
    return null;
  }
}

function resolveSiteUrl(): string {
  const configured =
    normalizeUrl(process.env.NEXT_PUBLIC_SITE_URL) ??
    normalizeUrl(process.env.SITE_URL) ??
    normalizeUrl(process.env.NEXT_PUBLIC_APP_URL) ??
    normalizeUrl(process.env.VERCEL_PROJECT_PRODUCTION_URL) ??
    normalizeUrl(process.env.VERCEL_URL);

  if (configured) return configured;

  return process.env.NODE_ENV === "production" ? defaultProductionUrl : localUrl;
}

export const siteUrl = resolveSiteUrl();