import { Skeleton } from "@/components/ui/skeleton";

export default function PublicLoading() {
  return (
    <div
      role="status"
      aria-busy="true"
      className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8"
    >
      <span className="sr-only">Loading page content</span>
      <Skeleton className="h-3 w-28" />
      <Skeleton className="mt-6 h-12 w-full max-w-2xl sm:h-16" />
      <Skeleton className="mt-3 h-12 w-4/5 max-w-xl sm:h-16" />
      <Skeleton className="mt-6 h-5 w-full max-w-xl" />
      <Skeleton className="mt-2 h-5 w-3/4 max-w-lg" />
      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-40 rounded-2xl" />
        <Skeleton className="h-40 rounded-2xl" />
      </div>
    </div>
  );
}
