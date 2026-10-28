const VISITOR_STORAGE_KEY = "mbv.visitor.id";
const VISITOR_HEADER = "X-MBV-Visitor";

function createVisitorId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  const random = Math.random().toString(36).slice(2);
  return `${Date.now().toString(36)}${random}${random}`.slice(0, 32);
}

export function getVisitorId(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const existing = window.localStorage.getItem(VISITOR_STORAGE_KEY);

    if (existing && /^[A-Za-z0-9_-]{16,128}$/.test(existing)) {
      return existing;
    }

    const created = createVisitorId();

    if (/^[A-Za-z0-9_-]{16,128}$/.test(created)) {
      window.localStorage.setItem(VISITOR_STORAGE_KEY, created);
      return created;
    }
  } catch {
    // Storage can be unavailable in privacy-restricted contexts.
  }

  return null;
}

export function withVisitorHeader(headers: Headers): Headers {
  const visitorId = getVisitorId();

  if (visitorId) {
    headers.set(VISITOR_HEADER, visitorId);
  }

  return headers;
}
