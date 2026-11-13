import Link from "next/link";
import {
  formatPublishedDate,
  getMagazineCoverMedia,
  type PublicMagazine,
} from "@/lib/api";
import { toBrowserMediaUrl } from "@/lib/api-url";

interface MagazineCardProps {
  magazine: PublicMagazine;
  /** Render with dark-surface styling (e.g. on midnight backgrounds). */
  dark?: boolean;
}

export function MagazineCard({ magazine, dark = false }: MagazineCardProps) {
  const coverMedia = getMagazineCoverMedia(magazine);
  const coverUrl = toBrowserMediaUrl(coverMedia?.publicUrl ?? null);
  const publishedDate = magazine.publishedAt
    ? formatPublishedDate(magazine.publishedAt)
    : null;

  return (
    <Link
      href={`/magazines/${magazine.slug}`}
      className={[
        "group flex flex-col overflow-hidden rounded-xl border card-hover focus-ring",
        dark
          ? "border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/20"
          : "border-line bg-white shadow-card hover:border-midnight/15 hover:shadow-card-hover",
      ].join(" ")}
    >
      {/* Cover image — scale(1.025) per §13.
          Editions without a cover photo fall back to a clean text-only card
          with no image element and no placeholder box. */}
      {coverUrl ? (
        <div className="aspect-[3/4] overflow-hidden bg-midnight-soft">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={coverUrl}
            alt={`Cover of ${magazine.title}`}
            width={coverMedia?.width ?? 600}
            height={coverMedia?.height ?? 800}
            className="article-card-image h-full w-full object-cover object-top md:object-center motion-reduce:transform-none"
            loading="lazy"
            decoding="async"
          />
        </div>
      ) : (
        <div
          className={[
            "flex aspect-[3/4] flex-col items-center justify-center gap-2 p-6 text-center",
            dark ? "bg-white/5" : "bg-mist",
          ].join(" ")}
        >
          <span
            aria-hidden="true"
            className={[
              "font-editorial text-5xl font-semibold leading-none",
              dark ? "text-white/25" : "text-midnight/25",
            ].join(" ")}
          >
            {magazine.title.charAt(0).toUpperCase()}
          </span>
          <span
            className={[
              "text-[0.65rem] font-semibold uppercase tracking-widest",
              dark ? "text-white/40" : "text-slate-muted",
            ].join(" ")}
          >
            Digital edition
          </span>
        </div>
      )}

      {/* Content */}
      <div className="flex flex-1 flex-col p-4">
        {magazine.editionNumber ? (
          <p
            className={[
              "text-[0.65rem] font-semibold uppercase tracking-widest",
              dark ? "text-gold/70" : "text-gold-ink",
            ].join(" ")}
          >
            {magazine.editionNumber}
          </p>
        ) : null}
        <h2
          className={[
            "mt-1.5 font-editorial text-lg font-semibold leading-tight transition-colors duration-150",
            dark
              ? "text-white group-hover:text-gold-soft"
              : "text-midnight group-hover:text-midnight-soft",
          ].join(" ")}
        >
          {magazine.title}
        </h2>
        {magazine.description ? (
          <p
            className={[
              "mt-1.5 line-clamp-2 text-xs leading-relaxed",
              dark ? "text-white/50" : "text-slate-muted",
            ].join(" ")}
          >
            {magazine.description}
          </p>
        ) : null}
        {publishedDate ? (
          <time
            dateTime={magazine.publishedAt ?? undefined}
            className={[
              "mt-auto pt-3 text-[0.68rem]",
              dark ? "text-white/40" : "text-slate-muted",
            ].join(" ")}
          >
            {publishedDate}
          </time>
        ) : null}
      </div>
    </Link>
  );
}

export function MagazineCardSkeleton({ dark = false }: { dark?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={[
        "flex animate-pulse flex-col overflow-hidden rounded-xl border",
        dark ? "border-white/10 bg-white/5" : "border-line bg-white shadow-card",
      ].join(" ")}
    >
      <div
        className={[
          "aspect-[3/4]",
          dark ? "bg-white/10" : "bg-mist",
        ].join(" ")}
      />
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div
          className={[
            "h-2.5 w-16 rounded-full",
            dark ? "bg-white/15" : "bg-line",
          ].join(" ")}
        />
        <div
          className={[
            "h-5 w-4/5 rounded",
            dark ? "bg-white/15" : "bg-line",
          ].join(" ")}
        />
        <div
          className={[
            "h-3.5 w-full rounded",
            dark ? "bg-white/10" : "bg-line",
          ].join(" ")}
        />
        <div
          className={[
            "mt-auto h-2.5 w-20 rounded-full",
            dark ? "bg-white/10" : "bg-line",
          ].join(" ")}
        />
      </div>
    </div>
  );
}
