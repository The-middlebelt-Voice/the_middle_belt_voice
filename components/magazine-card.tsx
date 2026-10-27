import Link from "next/link";
import { formatPublishedDate, type PublicMagazine } from "@/lib/api";

interface MagazineCardProps {
  magazine: PublicMagazine;
  /** Render with dark-surface styling (e.g. on midnight backgrounds). */
  dark?: boolean;
}

export function MagazineCard({ magazine, dark = false }: MagazineCardProps) {
  const publishedDate = magazine.publishedAt
    ? formatPublishedDate(magazine.publishedAt)
    : null;

  return (
    <Link
      href={`/magazines/${magazine.slug}`}
      className={[
        "group flex flex-col overflow-hidden rounded-xl border transition-all duration-220",
        dark
          ? "border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/20"
          : "border-line bg-white shadow-card hover:shadow-card-hover hover:border-midnight/15",
      ].join(" ")}
    >
      {/* Cover image */}
      <div className="aspect-[3/4] overflow-hidden bg-midnight-soft">
        {magazine.coverMedia && magazine.coverMedia.kind === "image" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={magazine.coverMedia.publicUrl ?? "/api/placeholder"}
            alt={`Cover of ${magazine.title}`}
            width={magazine.coverMedia.width ?? 600}
            height={magazine.coverMedia.height ?? 800}
            className="h-full w-full object-cover transition-transform duration-300 motion-safe:group-hover:scale-[1.03]"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div className="flex h-full items-center justify-center p-6 text-center">
            <span
              className={[
                "font-editorial text-2xl font-semibold",
                dark ? "text-white/40" : "text-white/60",
              ].join(" ")}
            >
              {magazine.title}
            </span>
          </div>
        )}
      </div>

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
