import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MagazineCard } from "@/components/magazine-card";
import type { PublicMagazine } from "@/lib/api";

// `next/link` depends on the Next.js router runtime, which is not available in
// a plain React render. It is replaced with a plain anchor so the component
// can be rendered to markup and inspected.
vi.mock("next/link", async () => {
  const React = await import("react");

  return {
    default: ({
      href,
      children,
      ...props
    }: {
      href: string;
      children: React.ReactNode;
    } & Record<string, unknown>) =>
      React.createElement("a", { href, ...props }, children),
  };
});

function createMagazine(
  overrides: Partial<PublicMagazine> = {},
): PublicMagazine {
  return {
    id: "22222222-2222-4222-8222-222222222222",
    title: "The Middle Belt Review",
    slug: "the-middle-belt-review",
    editionNumber: "Volume 1",
    description: "Stories from across the region.",
    coverMedia: null,
    fileMedia: null,
    downloadEnabled: false,
    publishedAt: "2026-01-15T09:00:00.000Z",
    updatedAt: "2026-01-15T09:00:00.000Z",
    ...overrides,
  };
}

describe("magazine card", () => {
  it("uses the cover photo as the display picture and links to the edition", () => {
    const markup = renderToStaticMarkup(
      <MagazineCard
        magazine={createMagazine({
          coverMedia: {
            id: "media-1",
            mimeType: "image/jpeg",
            kind: "image",
            width: 900,
            height: 1200,
            publicUrl: "https://cdn.example.com/cover.jpg",
          },
        })}
      />,
    );

    expect(markup).toContain("<img");
    expect(markup).toContain("https://cdn.example.com/cover.jpg");
    expect(markup).toContain("Cover of The Middle Belt Review");
    expect(markup).toContain('href="/magazines/the-middle-belt-review"');
    expect(markup).not.toContain("No image");
  });

  it("falls back to a text-only card when no cover photo is set", () => {
    const markup = renderToStaticMarkup(
      <MagazineCard magazine={createMagazine()} />,
    );

    expect(markup).not.toContain("<img");
    expect(markup).not.toContain("No image");
    expect(markup).toContain("The Middle Belt Review");
    expect(markup).toContain('href="/magazines/the-middle-belt-review"');
  });
});
