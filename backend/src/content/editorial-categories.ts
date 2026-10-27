export interface EditorialCategoryDefinition {
  name: string;
  slug: string;
  sortOrder: number;
}

export const EDITORIAL_CATEGORIES: EditorialCategoryDefinition[] = [
  { name: "Middle Belt News", slug: "middle-belt-news", sortOrder: 10 },
  { name: "Politics", slug: "politics", sortOrder: 20 },
  { name: "Current Affairs", slug: "current-affairs", sortOrder: 30 },
  { name: "Governance", slug: "governance", sortOrder: 40 },
  { name: "Security", slug: "security", sortOrder: 50 },
  { name: "Business & Economy", slug: "business-economy", sortOrder: 60 },
  { name: "Education", slug: "education", sortOrder: 70 },
  { name: "Culture & Heritage", slug: "culture-heritage", sortOrder: 80 },
  { name: "People & Community", slug: "people-community", sortOrder: 90 },
  { name: "Investigations", slug: "investigations", sortOrder: 100 },
  { name: "Features & Interviews", slug: "features-interviews", sortOrder: 110 },
  { name: "International News", slug: "international-news", sortOrder: 120 },
  { name: "Opinion", slug: "opinion", sortOrder: 130 },
  { name: "Magazine", slug: "magazine", sortOrder: 140 },
];

export const EDITORIAL_CATEGORY_NAMES = EDITORIAL_CATEGORIES.map(
  (category) => category.name,
);

export const EDITORIAL_CATEGORY_SLUGS = EDITORIAL_CATEGORIES.map(
  (category) => category.slug,
);

export function getEditorialCategoryBySlug(slug: string) {
  return EDITORIAL_CATEGORIES.find((category) => category.slug === slug) ?? null;
}

export function getEditorialCategoryByName(name: string) {
  return (
    EDITORIAL_CATEGORIES.find(
      (category) => category.name.toLowerCase() === name.toLowerCase(),
    ) ?? null
  );
}
