import { Suspense } from "react";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { BreakingNewsStrip } from "@/components/layout/breaking-news-strip";
// import { SubheadBanner } from "@/components/subhead-banner";
import { CookieConsentBanner } from "@/components/cookie-consent-banner";
import { fetchPublishedArticles } from "@/lib/api";

type PublicFrameProps = {
  children: ReactNode;
};

async function NewsStrip() {
  const articles = await fetchPublishedArticles().catch(() => []);
  const recent = articles.slice(0, 6);
  return <BreakingNewsStrip articles={recent} />;
}

export function PublicFrame({ children }: PublicFrameProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-mist text-charcoal">
      {/* Skip link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-full focus:bg-midnight focus:px-5 focus:py-3 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      {/*
        Wrap in Suspense so usePathname() in SiteHeader does not block
        prerendering of dynamic routes like /news/[slug].
      */}
      <Suspense
        fallback={<div className="h-[66px] bg-midnight" />}
      >
        <SiteHeader />
      </Suspense>

      {/* Image and trending posts on same level */}
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start gap-3 lg:flex-row lg:items-center">
          {/* <div className="hidden w-full lg:block lg:w-[30%] lg:flex-none">
            <SubheadBanner />
          </div> */}
          <div className="w-full min-w-0 overflow-hidden lg:w-[70%] lg:flex-none">
            <Suspense fallback={null}>
              <NewsStrip />
            </Suspense>
          </div>
        </div>
      </div>

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 scroll-mt-20"
      >
        {children}
      </main>

      <SiteFooter />

      <CookieConsentBanner />
    </div>
  );
}
