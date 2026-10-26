import Link from "next/link";
import { formatPublishedDate, type PublicMagazine } from "@/lib/api";

export function MagazineCard({ magazine }: { magazine: PublicMagazine }) {
  const publishedDate = magazine.publishedAt
    ? formatPublishedDate(magazine.publishedAt)
    : null;

  return (
    <Link
      href={`/magazines/${magazine.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card transition-shadow hover:shadow-md"
    >
      <div className="aspect-[3/4] overflow-hidden bg-midnight">
        {magazine.coverMedia && magazine.coverMedia.kind === "image" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src="/api/placeholder"
            alt={`Cover of ${magazine.title}`}
            width={magazine.coverMedia.width ?? 600}
            height={magazine.coverMedia.height ?? 800}
            className="h-full w-full object-cover transition-transform duration-300 motion-safe:group-hover:scale-[1.02]"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div className="flex h-full items-center justify-center p-6 text-center">
            <span className="font-editorial text-2xl font-semibold text-white/60">
              {magazine.title}
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        {magazine.editionNumber ? (
          <p className="text-xs font-semibold uppercase tracking-widest text-gold-ink">
            {magazine.editionNumber}
          </p>
        ) : null}
        <h2 className="mt-2 font-editorial text-xl font-semibold leading-tight text-midnight group-hover:text-midnight-soft">
          {magazine.title}
        </h2>
        {magazine.description ? (
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-muted">
            {magazine.description}
          </p>
        ) : null}
        {publishedDate ? (
          <time
            dateTime={magazine.publishedAt ?? undefined}
            className="mt-auto pt-4 text-xs text-slate-muted"
          >
            {publishedDate}
          </time>
        ) : null}
      </div>
    </Link>
  );
}

export function MagazineCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex animate-pulse flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card"
    >
      <div className="aspect-[3/4] bg-mist" />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="h-3 w-20 rounded-full bg-line" />
        <div className="h-6 w-4/5 rounded bg-line" />
        <div className="h-4 w-full rounded bg-line" />
        <div className="mt-auto h-3 w-24 rounded-full bg-line pt-4" />
      </div>
    </div>
  );
}
