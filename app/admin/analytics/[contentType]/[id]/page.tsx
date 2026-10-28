import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import ContentAnalyticsClient from "./_content-analytics";

export default function ContentAnalyticsPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
          <div className="space-y-4">
            <Skeleton className="h-10 w-64" />
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        </main>
      }
    >
      <ContentAnalyticsClient />
    </Suspense>
  );
}
