import { useEffect, useState } from "react";
import { Maximize2, Play, RefreshCw, X } from "lucide-react";

import {
  formatShortPublishDate,
  getYouTubeEmbedUrl,
  PODCAST_MOTION_CATEGORY,
  type YouTubeShort,
} from "@/lib/youtube-shorts";

interface PodcastShortsShowcaseProps {
  shorts: YouTubeShort[];
  isLoading: boolean;
  isSyncing: boolean;
  onRefresh: () => void;
}

function ShortCard({
  short,
  isPlaying,
  onPlayInline,
  onStopInline,
  onOpenTheater,
}: {
  short: YouTubeShort;
  isPlaying: boolean;
  onPlayInline: () => void;
  onStopInline: () => void;
  onOpenTheater: () => void;
}) {
  const [thumbStage, setThumbStage] = useState(0);

  const thumbSources = [
    short.thumbnailUrl,
    `https://i.ytimg.com/vi/${short.id}/oardefault.jpg`,
    short.fallbackThumbnailUrl,
  ];
  const activeThumb = thumbStage < thumbSources.length ? thumbSources[thumbStage] : null;
  const formattedDate = formatShortPublishDate(short.publishedAt);

  return (
    <article
      data-testid="youtube-short-card"
      className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-neutral-950 transition-all duration-300 hover:border-white/25 hover:shadow-2xl"
    >
      {/* Strict Native 9:16 Vertical Media Frame */}
      <div
        data-testid="youtube-short-frame"
        className="relative aspect-[9/16] w-full overflow-hidden bg-neutral-900"
      >
        {isPlaying ? (
          <>
            <iframe
              src={getYouTubeEmbedUrl(short.id)}
              title={short.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="absolute inset-0 h-full w-full border-0"
            />
            <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
              <button
                type="button"
                onClick={onOpenTheater}
                aria-label={`Expand ${short.title} in vertical lightbox`}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-black/75 text-white backdrop-blur-md border border-white/15 transition hover:bg-black"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onStopInline}
                aria-label={`Close ${short.title} inline player`}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-black/75 text-white backdrop-blur-md border border-white/15 transition hover:bg-black"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </>
        ) : (
          <button
            type="button"
            onClick={onPlayInline}
            aria-label={`Play ${short.title}`}
            className="relative block h-full w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
          >
            {activeThumb ? (
              <img
                src={activeThumb}
                alt={short.title}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setThumbStage((prev) => prev + 1)}
                className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-neutral-900 via-neutral-950 to-black p-6 text-center">
                <span className="text-xs font-medium tracking-wide text-stone-400">
                  {PODCAST_MOTION_CATEGORY}
                </span>
                <p className="mt-2 font-display text-base font-semibold text-white line-clamp-3">
                  {short.title}
                </p>
              </div>
            )}

            {/* Measured dark scrim for clean button & legibility contrast */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/20 transition-opacity duration-300 group-hover:from-black/80" />

            {/* Custom Centered Play Button */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/95 text-neutral-950 shadow-[0_10px_32px_rgba(0,0,0,0.5)] transition-transform duration-200 ease-out group-hover:scale-110">
                <Play className="h-6 w-6 fill-current ml-0.5" />
              </span>
            </div>

            {/* Subtle unboxed bottom format metadata */}
            <div className="pointer-events-none absolute inset-x-4 bottom-3 flex items-center justify-between text-[11px] font-medium text-white/85 drop-shadow">
              <span>Click to play</span>
              <span className="tabular-nums text-white/75">9:16</span>
            </div>
          </button>
        )}
      </div>

      {/* Clean, Client-Friendly Metadata Footer */}
      <div className="flex flex-1 flex-col justify-between gap-3 border-t border-white/10 bg-neutral-950 p-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-stone-400">
            <span className="text-primary">{short.category}</span>
            {formattedDate && (
              <>
                <span aria-hidden="true">·</span>
                <time dateTime={short.publishedAt} className="tabular-nums">
                  {formattedDate}
                </time>
              </>
            )}
          </div>

          <h3 className="font-display text-[15px] font-semibold leading-snug text-white line-clamp-2 transition-colors duration-200 group-hover:text-primary">
            {short.title}
          </h3>
        </div>

        <div className="flex items-center justify-between border-t border-white/5 pt-2.5 text-xs">
          <button
            type="button"
            onClick={isPlaying ? onStopInline : onPlayInline}
            className="inline-flex items-center gap-1.5 font-medium text-stone-300 transition-colors hover:text-white whitespace-nowrap"
          >
            <Play className="h-3 w-3 text-primary" />
            <span>{isPlaying ? "Stop video" : "Play inline"}</span>
          </button>

          <button
            type="button"
            onClick={onOpenTheater}
            className="inline-flex items-center gap-1 text-stone-400 transition-colors hover:text-white whitespace-nowrap"
          >
            <Maximize2 className="h-3 w-3" />
            <span>Theater</span>
          </button>
        </div>
      </div>
    </article>
  );
}

export function PodcastShortsShowcase({
  shorts,
  isLoading,
  isSyncing,
  onRefresh,
}: PodcastShortsShowcaseProps) {
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [modalShort, setModalShort] = useState<YouTubeShort | null>(null);

  useEffect(() => {
    if (!modalShort) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalShort(null);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [modalShort]);

  return (
    <div className="space-y-6">
      {/* Clean Editorial Sub-Bar (Zero Pills, Functional Refresh Control) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-stone-400">
          <span className="font-medium text-white">{PODCAST_MOTION_CATEGORY}</span>
          <span aria-hidden="true">·</span>
          <span>@podswish</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">
            {shorts.length} {shorts.length === 1 ? "Short" : "Shorts"}
          </span>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={isSyncing}
          className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-stone-300 transition hover:border-white/25 hover:bg-white/[0.07] hover:text-white disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`h-3.5 w-3.5 text-primary ${isSyncing ? "animate-spin" : ""}`} />
          <span>{isSyncing ? "Syncing…" : "Refresh Uploads"}</span>
        </button>
      </div>

      {/* Friendly 9:16 Loading Skeletons when no items are ready yet */}
      {isLoading && shorts.length === 0 ? (
        <div
          data-testid="youtube-shorts-skeleton"
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 lg:gap-6"
        >
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="overflow-hidden rounded-2xl border border-white/10 bg-neutral-950"
            >
              <div className="aspect-[9/16] w-full animate-pulse bg-neutral-900" />
              <div className="space-y-2.5 p-4">
                <div className="h-3 w-2/3 animate-pulse rounded bg-white/10" />
                <div className="h-4 w-full animate-pulse rounded bg-white/10" />
                <div className="h-4 w-4/5 animate-pulse rounded bg-white/10" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 lg:gap-6">
          {shorts.map((short) => (
            <ShortCard
              key={short.id}
              short={short}
              isPlaying={playingId === short.id}
              onPlayInline={() => {
                setModalShort(null);
                setPlayingId(short.id);
              }}
              onStopInline={() => setPlayingId(null)}
              onOpenTheater={() => {
                setPlayingId(null);
                setModalShort(short);
              }}
            />
          ))}
        </div>
      )}

      {/* Clean Vertical 9:16 Lightbox Modal (Zero Redirects) */}
      {modalShort && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={modalShort.title}
          onClick={() => setModalShort(null)}
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/85 p-4 backdrop-blur-xl"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex w-full max-w-[390px] flex-col gap-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs text-stone-400">
                  <span className="text-primary">{modalShort.category}</span>
                  <span aria-hidden="true">·</span>
                  <time dateTime={modalShort.publishedAt} className="tabular-nums">
                    {formatShortPublishDate(modalShort.publishedAt)}
                  </time>
                </div>
                <h3 className="mt-1 font-display text-base font-semibold text-white line-clamp-2">
                  {modalShort.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalShort(null)}
                aria-label="Close video lightbox"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="relative aspect-[9/16] max-h-[80vh] w-full overflow-hidden rounded-2xl border border-white/15 bg-black shadow-2xl">
              <iframe
                src={getYouTubeEmbedUrl(modalShort.id)}
                title={modalShort.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                className="absolute inset-0 h-full w-full border-0"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
