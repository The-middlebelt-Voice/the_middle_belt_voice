// Last-resort value so the build never gets an empty URL.
// Change this to your real domain once you have one.
const defaultProductionUrl = "https://themiddlebeltvoice.com";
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

// Production domain: always prefer explicitly-set NEXT_PUBLIC_SITE_URL,
// then SITE_URL, then APP_URL. Fall back to Vercel URLs only if nothing
// else is configured. This ensures the production site always uses the
// custom domain (themiddlebeltvoice.com) rather than the Vercel subdomain.
function resolveSiteUrl(): string {
  // 1. Explicitly configured site URL (set in .env or Vercel env vars)
  const configured =
    normalizeUrl(process.env.NEXT_PUBLIC_SITE_URL) ??
    normalizeUrl(process.env.SITE_URL) ??
    normalizeUrl(process.env.NEXT_PUBLIC_APP_URL);

  if (configured) return configured;

  // 2. Vercel production URL (only used as fallback when no custom URL is set)
  const vercelProd = normalizeUrl(process.env.VERCEL_PROJECT_PRODUCTION_URL);
  if (vercelProd) return vercelProd;

  // 3. Vercel preview URL (development/proxy mode)
  const vercelUrl = normalizeUrl(process.env.VERCEL_URL);
  if (vercelUrl) return vercelUrl;

  // 4. Default production URL for local development
  return process.env.NODE_ENV === "production" ? defaultProductionUrl : localUrl;
}

export const siteUrl = resolveSiteUrl();

export const siteConfig = {
  name: "The Middle Belt Voice",
  shortName: "MBV",
  description:
    "Political news, public affairs reporting, analysis, and digital magazines from Nigeria's Middle Belt.",
  navigation: [
    { href: "/news", label: "News" },
    { href: "/magazines", label: "Magazines" },
    { href: "/about", label: "About" },
    { href: "/contact", label: "Contact" },
  ],
  footerNavigation: [
    {
      title: "Explore",
      links: [
        { href: "/news", label: "News" },
        { href: "/magazines", label: "Magazines" },
      ],
    },
    {
      title: "Publication",
      links: [
        { href: "/about", label: "About" },
        { href: "/contact", label: "Contact" },
        { href: "/subscribe", label: "Subscribe" },
        { href: "/admin/login", label: "Staff sign-in" },
      ],
    },
  ],
} as const;

export const coverageAreas = [
  {
    title: "Politics and governance",
    description:
      "Reporting and analysis on institutions, policy, representation, and public decisions affecting the region.",
  },
  {
    title: "Public affairs",
    description:
      "Context on the issues shaping civic life, public services, security, and development across the Middle Belt.",
  },
  {
    title: "Community voices",
    description:
      "Stories, interviews, and perspectives that reflect the people and places behind the headlines.",
  },
  {
    title: "Digital editions",
    description:
      "Long-form magazine editions designed for focused reading across phones, tablets, and desktops.",
  },
] as const;