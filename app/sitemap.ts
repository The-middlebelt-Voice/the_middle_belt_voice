import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
import { fetchPublishedArticles, fetchPublicCategories, fetchPublicMagazines } from "@/lib/api";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = siteUrl;

  const staticRoutes = [
    "",
    "/about",
    "/contact",
    "/news",
    "/categories",
    "/magazines",
    "/search",
    "/subscribe",
    "/editorial-policy",
    "/corrections",
    "/privacy",
    "/terms",
    "/content-report",
  ].map((path) => ({
    url: `${baseUrl}${path || "/"}`,
    lastModified: new Date(),
    changeFrequency: "daily" as const,
    priority: path === "" ? 1 : 0.8,
  }));

  try {
    const [articles, categories, magazines] = await Promise.all([
      fetchPublishedArticles().catch(() => []),
      fetchPublicCategories().catch(() => []),
      fetchPublicMagazines().catch(() => []),
    ]);

    const articleRoutes = articles.map((article) => ({
      url: `${baseUrl}/news/${article.slug}`,
      lastModified: article.updatedAt ? new Date(article.updatedAt) : new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.9,
    }));

    const categoryRoutes = categories.map((category) => ({
      url: `${baseUrl}/categories/${category.slug}`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    }));

    const magazineRoutes = magazines.map((magazine) => {
      const mag = magazine as typeof magazine & { status?: string; publishedAt?: string };
      if (mag.status && mag.status !== "published") {
        return null;
      }
      return {
        url: `${baseUrl}/magazines/${magazine.slug}`,
        lastModified: (mag.publishedAt
          ? new Date(mag.publishedAt)
          : new Date()) as Date,
        changeFrequency: "monthly" as const,
        priority: 0.8,
      };
    }).filter((m): m is NonNullable<typeof m> => Boolean(m));

    return [...staticRoutes, ...articleRoutes, ...categoryRoutes, ...magazineRoutes];
  } catch {
    return staticRoutes;
  }
}
