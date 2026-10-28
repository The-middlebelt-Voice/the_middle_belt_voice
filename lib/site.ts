const fallbackSiteUrl = process.env.NODE_ENV === "production" ? "" : "http://localhost:3000";

function resolveSiteUrl() {
  const configuredUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.SITE_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim();

  if (!configuredUrl) {
    if (process.env.NODE_ENV === "production") {
      return "";
    }
    return fallbackSiteUrl;
  }

  try {
    const parsedUrl = new URL(configuredUrl);

    if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
      if (process.env.NODE_ENV === "production") {
        return "";
      }
      return fallbackSiteUrl;
    }

    return parsedUrl.toString().replace(/\/$/, "");
  } catch {
    if (process.env.NODE_ENV === "production") {
      return "";
    }
    return fallbackSiteUrl;
  }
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
