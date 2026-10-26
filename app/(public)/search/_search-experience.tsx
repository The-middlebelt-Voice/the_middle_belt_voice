import { ArticleCard } from "@/components/article-card";
import { MagazineCard } from "@/components/magazine-card";
import { Pagination } from "@/components/pagination";
import { Button, ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/form-controls";
import {
  ApiError,
  fetchArticleList,
  fetchMagazineList,
  fetchPublicCategories,
  fetchPublicTags,
  type ArticleFormat,
  type PublicArticleListResult,
  type PublicCategory,
  type PublicContentSort,
  type PublicMagazineListResult,
  type PublicTag,
} from "@/lib/api";

type RawSearchParams = Record<string, string | string[] | undefined>;

type SearchType = "all" | "articles" | "magazines";

type SearchState = {
  q: string;
  type: SearchType;
  category: string;
  tag: string;
  format: ArticleFormat | "";
  sort: PublicContentSort | "";
  page: number;
};

const FORMAT_OPTIONS: { value: ArticleFormat; label: string }[] = [
  { value: "news", label: "News" },
  { value: "feature", label: "Feature" },
  { value: "opinion", label: "Opinion" },
  { value: "analysis", label: "Analysis" },
  { value: "interview", label: "Interview" },
  { value: "sponsored", label: "Sponsored" },
];

const SORT_OPTIONS: { value: PublicContentSort; label: string }[] = [
  { value: "relevance", label: "Most relevant" },
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
];

const PAGE_SIZE = 12;
const PREVIEW_SIZE = 6;

function firstValue(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? "";
  }

  return value ?? "";
}

function isSearchType(value: string): value is SearchType {
  return value === "all" || value === "articles" || value === "magazines";
}

function isArticleFormat(value: string): value is ArticleFormat {
  return FORMAT_OPTIONS.some((option) => option.value === value);
}

function isSort(value: string): value is PublicContentSort {
  return value === "relevance" || value === "newest" || value === "oldest";
}

function normalizeSearchState(raw: RawSearchParams): SearchState {
  const q = firstValue(raw.q).trim();
  const typeValue = firstValue(raw.type);
  const formatValue = firstValue(raw.format);
  const sortValue = firstValue(raw.sort);
  const pageValue = Number.parseInt(firstValue(raw.page), 10);
  const sort = isSort(sortValue) ? sortValue : "";

  return {
    q,
    type: isSearchType(typeValue) ? typeValue : "all",
    category: firstValue(raw.category).trim(),
    tag: firstValue(raw.tag).trim(),
    format: isArticleFormat(formatValue) ? formatValue : "",
    sort: q || sort !== "relevance" ? sort : "",
    page:
      Number.isFinite(pageValue) && pageValue > 0
        ? Math.min(pageValue, 10_000)
        : 1,
  };
}

function buildSearchHref(
  state: SearchState,
  overrides: Partial<SearchState> = {},
): string {
  const next = { ...state, ...overrides };
  const params = new URLSearchParams();

  if (next.q) {
    params.set("q", next.q);
  }
  if (next.type !== "all") {
    params.set("type", next.type);
  }
  if (next.category) {
    params.set("category", next.category);
  }
  if (next.tag) {
    params.set("tag", next.tag);
  }
  if (next.format) {
    params.set("format", next.format);
  }
  if (next.sort) {
    params.set("sort", next.sort);
  }
  if (next.page > 1) {
    params.set("page", String(next.page));
  }

  const query = params.toString();
  return query ? `/search?${query}` : "/search";
}

function pluralize(count: number, singular: string, plural: string): string {
  return count === 1 ? singular : plural;
}

function SearchForm({
  state,
  categories,
  tags,
}: {
  state: SearchState;
  categories: PublicCategory[];
  tags: PublicTag[];
}) {
  const defaultSort = state.sort || (state.q ? "relevance" : "newest");

  return (
    <form
      action="/search"
      method="get"
      role="search"
      aria-label="Search published content"
      className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-7"
    >
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <label
            htmlFor="search-query"
            className="block text-sm font-semibold text-midnight"
          >
            Search terms
          </label>
          <p id="search-query-hint" className="mt-1 text-sm text-slate-muted">
            Search headlines, summaries, and article text.
          </p>
          <Input
            id="search-query"
            name="q"
            type="search"
            defaultValue={state.q}
            maxLength={120}
            autoComplete="off"
            placeholder="For example: economy, governance, culture"
            aria-describedby="search-query-hint"
            className="mt-2"
          />
        </div>

        <div className="lg:col-span-2">
          <label
            htmlFor="search-type"
            className="block text-sm font-semibold text-midnight"
          >
            Content type
          </label>
          <Select
            id="search-type"
            name="type"
            defaultValue={state.type}
            className="mt-2"
          >
            <option value="all">All content</option>
            <option value="articles">Stories</option>
            <option value="magazines">Magazines</option>
          </Select>
        </div>

        <div className="lg:col-span-2">
          <label
            htmlFor="search-category"
            className="block text-sm font-semibold text-midnight"
          >
            Category
          </label>
          <Select
            id="search-category"
            name="category"
            defaultValue={state.category}
            className="mt-2"
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.slug}>
                {category.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="lg:col-span-3">
          <label
            htmlFor="search-topic"
            className="block text-sm font-semibold text-midnight"
          >
            Topic
          </label>
          <Select
            id="search-topic"
            name="tag"
            defaultValue={state.tag}
            className="mt-2"
          >
            <option value="">All topics</option>
            {tags.map((tag) => (
              <option key={tag.id} value={tag.slug}>
                {tag.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="lg:col-span-2">
          <label
            htmlFor="search-format"
            className="block text-sm font-semibold text-midnight"
          >
            Story format
          </label>
          <Select
            id="search-format"
            name="format"
            defaultValue={state.format}
            className="mt-2"
          >
            <option value="">All formats</option>
            {FORMAT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>

        <div className="lg:col-span-3">
          <label
            htmlFor="search-sort"
            className="block text-sm font-semibold text-midnight"
          >
            Order
          </label>
          <Select
            id="search-sort"
            name="sort"
            defaultValue={defaultSort}
            className="mt-2"
          >
            {SORT_OPTIONS.map((option) => (
              <option
                key={option.value}
                value={option.value}
                disabled={option.value === "relevance" && !state.q}
              >
                {option.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-xl text-sm leading-relaxed text-slate-muted">
          Category, topic, and story-format filters apply to stories. Magazine
          results use the search terms and ordering.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button type="submit">Search</Button>
          <ButtonLink href="/search" variant="secondary">
            Clear filters
          </ButtonLink>
        </div>
      </div>
    </form>
  );
}

function ResultHeading({
  state,
  storyCount,
  magazineCount,
  showBoth,
}: {
  state: SearchState;
  storyCount: number;
  magazineCount: number;
  showBoth: boolean;
}) {
  const heading = state.q
    ? `Results for “${state.q}”`
    : state.category || state.tag || state.format || state.type !== "all"
      ? "Filtered published content"
      : "Latest published content";

  const counts = showBoth
    ? `${storyCount} ${pluralize(storyCount, "story", "stories")} and ${magazineCount} ${pluralize(magazineCount, "edition", "editions")}`
    : state.type === "magazines"
      ? `${magazineCount} ${pluralize(magazineCount, "edition", "editions")}`
      : `${storyCount} ${pluralize(storyCount, "story", "stories")}`;

  return (
    <div className="mb-8 flex flex-col gap-2 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
      <h2 className="text-balance font-editorial text-3xl font-semibold text-midnight">
        {heading}
      </h2>
      <p className="text-sm text-slate-muted">{counts}</p>
    </div>
  );
}

function ArticleResults({
  state,
  result,
}: {
  state: SearchState;
  result: PublicArticleListResult;
}) {
  if (result.articles.length === 0 && result.meta.total > 0) {
    return (
      <EmptyState
        eyebrow="Stories"
        title="There are no stories on this page."
        description="The result page is beyond the end of this search. Return to the first page to continue browsing."
        action={
          <ButtonLink href={buildSearchHref(state, { page: 1 })}>
            First results page
          </ButtonLink>
        }
      />
    );
  }

  if (result.articles.length === 0) {
    return (
      <EmptyState
        eyebrow="Stories"
        title="No stories matched this search."
        description="Try a broader search term, remove a filter, or browse the latest published reporting."
        action={
          <ButtonLink href="/news" variant="secondary">
            Browse all news
          </ButtonLink>
        }
      />
    );
  }

  return (
    <>
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {result.articles.map((article) => (
          <li key={article.id}>
            <ArticleCard article={article} />
          </li>
        ))}
      </ul>
      <Pagination
        page={result.meta.page}
        totalPages={result.meta.totalPages}
        total={result.meta.total}
        pageSize={result.meta.pageSize}
        itemLabel="story"
        label="Story search pagination"
        hrefForPage={(page) => buildSearchHref(state, { page })}
      />
    </>
  );
}

function MagazineResults({
  state,
  result,
}: {
  state: SearchState;
  result: PublicMagazineListResult;
}) {
  if (result.magazines.length === 0 && result.meta.total > 0) {
    return (
      <EmptyState
        eyebrow="Magazines"
        title="There are no editions on this page."
        description="The result page is beyond the end of this search. Return to the first page to continue browsing."
        action={
          <ButtonLink href={buildSearchHref(state, { page: 1 })}>
            First results page
          </ButtonLink>
        }
      />
    );
  }

  if (result.magazines.length === 0) {
    return (
      <EmptyState
        eyebrow="Magazines"
        title="No magazine editions matched this search."
        description="Try a broader search term or browse the published magazine archive."
        action={
          <ButtonLink href="/magazines" variant="secondary">
            Browse all magazines
          </ButtonLink>
        }
      />
    );
  }

  return (
    <>
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {result.magazines.map((magazine) => (
          <li key={magazine.id}>
            <MagazineCard magazine={magazine} />
          </li>
        ))}
      </ul>
      <Pagination
        page={result.meta.page}
        totalPages={result.meta.totalPages}
        total={result.meta.total}
        pageSize={result.meta.pageSize}
        itemLabel="edition"
        label="Magazine search pagination"
        hrefForPage={(page) => buildSearchHref(state, { page })}
      />
    </>
  );
}

function CombinedResults({
  state,
  articleResult,
  magazineResult,
}: {
  state: SearchState;
  articleResult: PublicArticleListResult;
  magazineResult: PublicMagazineListResult;
}) {
  const hasResults =
    articleResult.meta.total > 0 || magazineResult.meta.total > 0;

  if (!hasResults) {
    return (
      <EmptyState
        eyebrow="Search"
        title={
          state.q
            ? `No published content matched “${state.q}”.`
            : "No published content matched these filters."
        }
        description="Try a different search term, remove a category or topic filter, or browse the latest news and magazine editions."
        action={
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/search">Clear filters</ButtonLink>
            <ButtonLink href="/news" variant="secondary">
              Browse news
            </ButtonLink>
          </div>
        }
      />
    );
  }

  return (
    <div className="space-y-12">
      <section aria-labelledby="story-results-heading">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <h2
            id="story-results-heading"
            className="font-editorial text-2xl font-semibold text-midnight"
          >
            Stories
          </h2>
          {articleResult.meta.total > 0 ? (
            <ButtonLink
              href={buildSearchHref(state, { type: "articles", page: 1 })}
              variant="secondary"
              className="min-h-9 px-4 py-1.5 text-xs"
            >
              View all {articleResult.meta.total}{" "}
              {pluralize(articleResult.meta.total, "story", "stories")}
            </ButtonLink>
          ) : null}
        </div>
        {articleResult.articles.length > 0 ? (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {articleResult.articles.map((article) => (
              <li key={article.id}>
                <ArticleCard article={article} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-xl border border-dashed border-midnight/20 bg-white p-6 text-sm text-slate-muted">
            No stories matched these filters.
          </p>
        )}
      </section>

      <section aria-labelledby="magazine-results-heading">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <h2
            id="magazine-results-heading"
            className="font-editorial text-2xl font-semibold text-midnight"
          >
            Magazines
          </h2>
          {magazineResult.meta.total > 0 ? (
            <ButtonLink
              href={buildSearchHref(state, {
                type: "magazines",
                category: "",
                tag: "",
                format: "",
                page: 1,
              })}
              variant="secondary"
              className="min-h-9 px-4 py-1.5 text-xs"
            >
              View all {magazineResult.meta.total}{" "}
              {pluralize(magazineResult.meta.total, "edition", "editions")}
            </ButtonLink>
          ) : null}
        </div>
        {magazineResult.magazines.length > 0 ? (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {magazineResult.magazines.map((magazine) => (
              <li key={magazine.id}>
                <MagazineCard magazine={magazine} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-xl border border-dashed border-midnight/20 bg-white p-6 text-sm text-slate-muted">
            No magazine editions matched these filters.
          </p>
        )}
      </section>
    </div>
  );
}

function SearchFailure({
  state,
  categories,
  tags,
  error,
}: {
  state: SearchState;
  categories: PublicCategory[];
  tags: PublicTag[];
  error: unknown;
}) {
  const invalid = error instanceof ApiError && error.status === 400;

  return (
    <>
      <SearchForm state={state} categories={categories} tags={tags} />
      <div className="mt-10">
        <EmptyState
          eyebrow="Search"
          title={
            invalid
              ? "That search link was not valid."
              : "Search is temporarily unavailable."
          }
          description={
            invalid
              ? "Check the filters and page number, or start a fresh search."
              : "The content service could not be reached. Try again shortly or browse the latest published content."
          }
          action={
            <div className="flex flex-wrap gap-3">
              <ButtonLink href="/search">Start a new search</ButtonLink>
              <ButtonLink href="/news" variant="secondary">
                Browse news
              </ButtonLink>
            </div>
          }
        />
      </div>
    </>
  );
}

type SearchOutcome =
  | {
      mode: "all";
      articleResult: PublicArticleListResult;
      magazineResult: PublicMagazineListResult;
    }
  | { mode: "articles"; articleResult: PublicArticleListResult }
  | { mode: "magazines"; magazineResult: PublicMagazineListResult }
  | { mode: "error"; error: unknown };

async function loadSearchOutcome(state: SearchState): Promise<SearchOutcome> {
  try {
    if (state.type === "all") {
      const [articleResult, magazineResult] = await Promise.all([
        fetchArticleList({
          q: state.q || undefined,
          category: state.category || undefined,
          tag: state.tag || undefined,
          format: state.format || undefined,
          sort: state.sort || undefined,
          page: 1,
          limit: PREVIEW_SIZE,
        }),
        fetchMagazineList({
          q: state.q || undefined,
          sort: state.sort || undefined,
          page: 1,
          limit: PREVIEW_SIZE,
        }),
      ]);

      return { mode: "all", articleResult, magazineResult };
    }

    if (state.type === "articles") {
      const articleResult = await fetchArticleList({
        q: state.q || undefined,
        category: state.category || undefined,
        tag: state.tag || undefined,
        format: state.format || undefined,
        sort: state.sort || undefined,
        page: state.page,
        limit: PAGE_SIZE,
      });

      return { mode: "articles", articleResult };
    }

    const magazineResult = await fetchMagazineList({
      q: state.q || undefined,
      sort: state.sort || undefined,
      page: state.page,
      limit: PAGE_SIZE,
    });

    return { mode: "magazines", magazineResult };
  } catch (error) {
    return { mode: "error", error };
  }
}

export async function SearchExperience({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const state = normalizeSearchState(await searchParams);
  const [categories, tags] = await Promise.all([
    fetchPublicCategories().catch(() => []),
    fetchPublicTags().catch(() => []),
  ]);
  const outcome = await loadSearchOutcome(state);

  if (outcome.mode === "error") {
    return (
      <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <SearchFailure
          state={state}
          categories={categories}
          tags={tags}
          error={outcome.error}
        />
      </section>
    );
  }

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <SearchForm state={state} categories={categories} tags={tags} />
      <div className="mt-10">
        {outcome.mode === "all" ? (
          <>
            <ResultHeading
              state={state}
              storyCount={outcome.articleResult.meta.total}
              magazineCount={outcome.magazineResult.meta.total}
              showBoth
            />
            <CombinedResults
              state={state}
              articleResult={outcome.articleResult}
              magazineResult={outcome.magazineResult}
            />
          </>
        ) : outcome.mode === "articles" ? (
          <>
            <ResultHeading
              state={state}
              storyCount={outcome.articleResult.meta.total}
              magazineCount={0}
              showBoth={false}
            />
            <ArticleResults state={state} result={outcome.articleResult} />
          </>
        ) : (
          <>
            <ResultHeading
              state={state}
              storyCount={0}
              magazineCount={outcome.magazineResult.meta.total}
              showBoth={false}
            />
            <MagazineResults state={state} result={outcome.magazineResult} />
          </>
        )}
      </div>
    </section>
  );
}
