import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ArticleCard } from "@/components/article-card";
import { ArticleSummaryRow } from "@/components/article-summary-row";
import type { PublicArticle } from "@/lib/api";

// `next/link` depends on the Next.js router runtime, which is not available in
// a plain React render. It is replaced with a plain anchor so the components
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

function createArticle(overrides: Partial<PublicArticle> = {}): PublicArticle {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    title: "A report from the Middle Belt",
    slug: "a-report-from-the-middle-belt",
    excerpt: "A concise summary of the story.",
    body: "<p>Story body.</p>",
    format: "news",
    category: { id: "c1", name: "Regional News", slug: "regional-news" },
    byline: "Staff Writer",
    tags: [],
    featuredMedia: null,
    sourceReferences: [],
    seoTitle: null,
    seoDescription: null,
    canonicalUrl: null,
    publishedAt: "2026-01-15T09:00:00.000Z",
    updatedAt: "2026-01-15T09:00:00.000Z",
    ...overrides,
  };
}

describe("article rendering without a featured image", () => {
  it("renders the summary row as text only, without a placeholder", () => {
    const markup = renderToStaticMarkup(
      <ArticleSummaryRow article={createArticle()} />,
    );

    expect(markup).toContain("A report from the Middle Belt");
    expect(markup).toContain("A concise summary of the story.");
    expect(markup).not.toContain("No image");
    expect(markup).not.toContain("<img");
    // The image column must collapse entirely — no empty block is left behind.
    expect(markup).not.toContain("sm:shrink-0");
    expect(markup).not.toContain("sm:w-[280px]");
  });

  it("renders the card as text only, without a placeholder", () => {
    const markup = renderToStaticMarkup(<ArticleCard article={createArticle()} />);

    expect(markup).toContain("A report from the Middle Belt");
    expect(markup).not.toContain("No image");
    expect(markup).not.toContain("<img");
  });

  it("still renders the image when a featured image is attached", () => {
    const markup = renderToStaticMarkup(
      <ArticleSummaryRow
        article={createArticle({
          featuredMedia: {
            id: "m1",
            mimeType: "image/jpeg",
            kind: "image",
            width: 1200,
            height: 675,
            publicUrl: "https://cdn.example.com/cover.jpg",
          },
        })}
      />,
    );

    expect(markup).toContain("<img");
    expect(markup).toContain("https://cdn.example.com/cover.jpg");
    expect(markup).not.toContain("No image");
  });

  it("treats a featured media entry without a public URL as no image", () => {
    const markup = renderToStaticMarkup(
      <ArticleCard
        article={createArticle({
          featuredMedia: {
            id: "m2",
            mimeType: "image/jpeg",
            kind: "image",
            width: 1200,
            height: 675,
            publicUrl: null,
          },
        })}
      />,
    );

    expect(markup).not.toContain("<img");
    expect(markup).not.toContain("No image");
  });
});
