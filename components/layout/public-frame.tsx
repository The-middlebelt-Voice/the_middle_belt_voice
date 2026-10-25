import { Suspense } from "react";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

type PublicFrameProps = {
  children: ReactNode;
};

export function PublicFrame({ children }: PublicFrameProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-mist text-charcoal">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-full focus:bg-midnight focus:px-5 focus:py-3 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>
      {/*
        Wrap in Suspense so usePathname() in SiteHeader does not block
        prerendering of dynamic routes like /news/[slug] and
        /categories/[slug].
      */}
      <Suspense
        fallback={
          <div className="h-[81px] border-b border-line bg-white/95" />
        }
      >
        <SiteHeader />
      </Suspense>
      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 scroll-mt-24"
      >
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
