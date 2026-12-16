import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Maximize2, Play, RefreshCw, Tv, X } from "lucide-react";

import {
  formatShortPublishDate,
  getYouTubeEmbedUrl,
  PODCAST_CATEGORY,
  YOUTUBE_CHANNELS,
  type YouTubeChannelConfig,
  type YouTubeShort,
} from "@/lib/youtube-shorts";

const LOADED_SHORT_THUMBS = new Set<string>();

interface PodcastShortsShowcaseProps {
  shorts: YouTubeShort[];
  isLoading: boolean;
  isSyncing: boolean;
  onRefresh: () => void;
  channels?: readonly YouTubeChannelConfig[];
  activeCategoryLabel?: string;
  defaultVisibleCount?: number;
}

function VideoCard({
  video,
  activeCategoryLabel,
  isPlaying,
  onPlayInline,
  onStopInline,
  onOpenTheater,
}: {
  video: YouTubeShort;
  activeCategoryLabel?: string;
  isPlaying: boolean;
  onPlayInline: () => void;
  onStopInline: () => void;
  onOpenTheater: () => void;
}) {
  const isLongform = video.videoFormat === "longform";
  const [thumbStage, setThumbStage] = useState(0);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const thumbSources = isLongform
    ? [
        video.thumbnailUrl,
        `https://i.ytimg.com/vi/${video.id}/sddefault.jpg`,
        video.fallbackThumbnailUrl,
      ]
    : [
        video.thumbnailUrl,
        `https://i.ytimg.com/vi/${video.id}/oardefault.jpg`,
        video.fallbackThumbnailUrl,
      ];

  const activeThumb = thumbStage < thumbSources.length ? thumbSources[thumbStage] : null;

  const [isLoaded, setIsLoaded] = useState(() =>
    Boolean(activeThumb && LOADED_SHORT_THUMBS.has(activeThumb)),
  );

  useEffect(() => {
    if (!activeThumb) return;
    if (LOADED_SHORT_THUMBS.has(activeThumb)) {
      setIsLoaded(true);
      return;
    }
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      LOADED_SHORT_THUMBS.add(activeThumb);
      setIsLoaded(true);
    } else {
      setIsLoaded(false);
    }
  }, [activeThumb]);

  const formattedDate = formatShortPublishDate(video.publishedAt);
  const frameAspectClass = isLongform ? "aspect-[16/9]" : "aspect-[9/16]";
  const ratioText = isLongform ? "16:9" : "9:16";
  const categoryDisplay =
    activeCategoryLabel && activeCategoryLabel !== "All"
      ? activeCategoryLabel
      : video.categories.join(" · ");

  return (
    <article
      data-testid="youtube-short-card"
      data-video-id={video.id}
      data-video-format={video.videoFormat}
      data-channel-key={video.channelKey}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-neutral-950 transition-all duration-300 hover:border-white/25 hover:shadow-2xl"
    >
      {/* Strict Native Aspect Ratio Frame (9:16 for Shorts, 16:9 for Standard Videos) */}
      <div
        data-testid="youtube-short-frame"
        className={`relative ${frameAspectClass} w-full overflow-hidden bg-neutral-900`}
      >
        {isPlaying ? (
          <>
            <iframe
              src={getYouTubeEmbedUrl(video.id)}
              title={video.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="absolute inset-0 h-full w-full border-0"
            />
            <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
              <button
                type="button"
                onClick={onOpenTheater}
                aria-label={`Expand ${video.title} in theater lightbox`}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/75 text-white backdrop-blur-md transition hover:bg-black"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onStopInline}
                aria-label={`Close ${video.title} inline player`}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/75 text-white backdrop-blur-md transition hover:bg-black"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </>
        ) : (
          <button
            type="button"
            onClick={onPlayInline}
            aria-label={`Play ${video.title}`}
            className="relative block h-full w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
          >
            {activeThumb && !isLoaded && (
              <div
                aria-hidden="true"
                className="absolute inset-0 animate-pulse bg-gradient-to-br from-neutral-900 via-neutral-800/80 to-neutral-950"
              />
            )}

            {activeThumb ? (
              <img
                ref={imgRef}
                src={activeThumb}
                alt={video.title}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onLoad={() => {
                  LOADED_SHORT_THUMBS.add(activeThumb);
                  setIsLoaded(true);
                }}
                onError={() => {
                  setIsLoaded(false);
                  setThumbStage((prev) => prev + 1);
                }}
                className={`h-full w-full object-cover transition-all duration-500 ease-out group-hover:scale-[1.03] ${
                  isLoaded ? "opacity-100" : "opacity-0"
                }`}
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-neutral-900 via-neutral-950 to-black p-6 text-center">
                <span className="text-xs font-medium tracking-wide text-stone-400">
                  {categoryDisplay}
                </span>
                <p className="mt-2 font-display text-base font-semibold text-white line-clamp-3">
                  {video.title}
                </p>
              </div>
            )}

            {/* Measured dark scrim for clean button & legibility contrast */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/20 transition-opacity duration-300 group-hover:from-black/80" />

            {/* Custom Centered Play Button */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/95 text-neutral-950 shadow-[0_10px_32px_rgba(0,0,0,0.5)] transition-transform duration-200 ease-out group-hover:scale-110">
                <Play className="ml-0.5 h-6 w-6 fill-current" />
              </span>
            </div>

            {/* Subtle unboxed bottom format metadata */}
            <div className="pointer-events-none absolute inset-x-4 bottom-3 flex items-center justify-between text-[11px] font-medium text-white/85 drop-shadow">
              <span>{video.channelHandle}</span>
              <span className="tabular-nums text-white/75">{ratioText}</span>
            </div>
          </button>
        )}
      </div>

      {/* Clean, Client-Friendly Metadata Footer */}
      <div className="flex flex-1 flex-col justify-between gap-3 border-t border-white/10 bg-neutral-950 p-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-stone-400">
            <span className="text-primary">{categoryDisplay}</span>
            {formattedDate && (
              <>
                <span aria-hidden="true">·</span>
                <time dateTime={video.publishedAt} className="tabular-nums">
                  {formattedDate}
                </time>
              </>
            )}
          </div>

          <h3 className="font-display text-[15px] font-semibold leading-snug text-white line-clamp-2 transition-colors duration-200 group-hover:text-primary">
            {video.title}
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
  channels = YOUTUBE_CHANNELS,
  activeCategoryLabel = PODCAST_CATEGORY,
  defaultVisibleCount = 8,
}: PodcastShortsShowcaseProps) {
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [modalVideo, setModalVideo] = useState<YouTubeShort | null>(null);
  const [activeChannelKey, setActiveChannelKey] = useState<string>("all");
  const [showAll, setShowAll] = useState(false);

  // If the current tab's channel list changes and no longer includes the selected channel, reset to "all"
  const effectiveChannelKey = useMemo(() => {
    if (activeChannelKey === "all") return "all";
    return channels.some((ch) => ch.id === activeChannelKey) ? activeChannelKey : "all";
  }, [activeChannelKey, channels]);

  const filteredVideos = useMemo(() => {
    if (effectiveChannelKey === "all") {
      return shorts;
    }
    return shorts.filter((item) => item.channelKey === effectiveChannelKey);
  }, [shorts, effectiveChannelKey]);

  const visibleVideos = useMemo(() => {
    if (showAll || filteredVideos.length <= defaultVisibleCount) {
      return filteredVideos;
    }
    return filteredVideos.slice(0, defaultVisibleCount);
  }, [filteredVideos, showAll, defaultVisibleCount]);

  // Separate vertical (9:16) and widescreen (16:9) videos so mixed aspect ratios never break grid alignment
  const visibleVertical = useMemo(
    () => visibleVideos.filter((v) => v.videoFormat !== "longform"),
    [visibleVideos],
  );
  const visibleHorizontal = useMemo(
    () => visibleVideos.filter((v) => v.videoFormat === "longform"),
    [visibleVideos],
  );

  const canToggleExpand = filteredVideos.length > defaultVisibleCount;
  const hasMixedFormats = visibleVertical.length > 0 && visibleHorizontal.length > 0;
  const allHorizontal = visibleVertical.length === 0 && visibleHorizontal.length > 0;
  const itemUnit = allHorizontal ? "Video" : "Short";
  const itemUnitPlural = allHorizontal ? "Videos" : "Shorts";

  useEffect(() => {
    if (!modalVideo) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalVideo(null);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [modalVideo]);

  const handleSelectChannel = (key: string) => {
    setActiveChannelKey(key);
    setPlayingId(null);
    setShowAll(false);
  };

  const modalIsLongform = modalVideo?.videoFormat === "longform";

  return (
    <div className="space-y-6">
      {/* Sleek YouTube Channel Selector Bar (Always visible when synced YouTube videos are shown) */}
      <div className="flex flex-col gap-3 border-b border-white/10 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 pr-1 text-xs font-medium text-stone-400 whitespace-nowrap shrink-0">
            <Tv className="h-3.5 w-3.5 text-primary" />
            <span>Channel:</span>
          </span>

          <div
            role="group"
            aria-label="Filter synced videos by YouTube channel"
            data-testid="youtube-channel-subfilters"
            className="flex flex-wrap items-center gap-1.5"
          >
            <button
              type="button"
              onClick={() => handleSelectChannel("all")}
              aria-pressed={effectiveChannelKey === "all"}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                effectiveChannelKey === "all"
                  ? "bg-white text-neutral-950"
                  : "border border-white/10 bg-white/[0.03] text-stone-300 hover:border-white/25 hover:text-white"
              }`}
            >
              All Channels
            </button>

            {channels.map((channel) => {
              const count = shorts.filter((item) => item.channelKey === channel.id).length;
              const isSelected = effectiveChannelKey === channel.id;
              return (
                <button
                  key={channel.id}
                  type="button"
                  onClick={() => handleSelectChannel(channel.id)}
                  aria-pressed={isSelected}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    isSelected
                      ? "bg-white text-neutral-950"
                      : "border border-white/10 bg-white/[0.03] text-stone-300 hover:border-white/25 hover:text-white"
                  }`}
                >
                  {channel.handle}
                  {count > 0 ? ` (${count})` : ""}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 sm:justify-end">
          <span className="text-xs text-stone-400 tabular-nums whitespace-nowrap">
            Showing {visibleVideos.length} of {filteredVideos.length}{" "}
            {filteredVideos.length === 1 ? itemUnit : itemUnitPlural}
          </span>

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
      </div>

      {/* Friendly Loading Skeletons when no items are ready yet */}
      {isLoading && filteredVideos.length === 0 ? (
        <div
          data-testid="youtube-shorts-skeleton"
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6"
        >
          {Array.from({ length: defaultVisibleCount }).map((_, idx) => (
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
        <div className="space-y-8">
          {/* Vertical 9:16 Shorts Grid (4 balanced columns on desktop) */}
          {visibleVertical.length > 0 && (
            <div className="space-y-4">
              {hasMixedFormats && (
                <div className="flex items-center justify-between text-xs text-stone-400">
                  <span className="font-medium text-stone-200">Vertical Shorts</span>
                  <span className="tabular-nums">9:16</span>
                </div>
              )}
              <div
                data-testid="youtube-vertical-grid"
                className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6"
              >
                {visibleVertical.map((video) => (
                  <VideoCard
                    key={video.id}
                    video={video}
                    activeCategoryLabel={activeCategoryLabel}
                    isPlaying={playingId === video.id}
                    onPlayInline={() => {
                      setModalVideo(null);
                      setPlayingId(video.id);
                    }}
                    onStopInline={() => setPlayingId(null)}
                    onOpenTheater={() => {
                      setPlayingId(null);
                      setModalVideo(video);
                    }}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Widescreen 16:9 Standard YouTube Videos Grid (2 balanced columns on desktop) */}
          {visibleHorizontal.length > 0 && (
            <div className="space-y-4">
              {hasMixedFormats && (
                <div className="flex items-center justify-between text-xs text-stone-400">
                  <span className="font-medium text-stone-200">Full-Length Videos</span>
                  <span className="tabular-nums">16:9</span>
                </div>
              )}
              <div
                data-testid="youtube-horizontal-grid"
                className="mx-auto grid max-w-5xl grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8"
              >
                {visibleHorizontal.map((video) => (
                  <VideoCard
                    key={video.id}
                    video={video}
                    activeCategoryLabel={activeCategoryLabel}
                    isPlaying={playingId === video.id}
                    onPlayInline={() => {
                      setModalVideo(null);
                      setPlayingId(video.id);
                    }}
                    onStopInline={() => setPlayingId(null)}
                    onOpenTheater={() => {
                      setPlayingId(null);
                      setModalVideo(video);
                    }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Compact "Show Latest 8 / Show All" Toggle */}
      {canToggleExpand && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            data-testid="toggle-all-shorts"
            onClick={() => setShowAll((prev) => !prev)}
            className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white transition hover:border-primary/60 hover:bg-white/[0.08] whitespace-nowrap"
          >
            <span>
              {showAll
                ? `Show Latest ${defaultVisibleCount}`
                : `Show All ${filteredVideos.length} ${itemUnitPlural}`}
            </span>
            {showAll ? (
              <ChevronUp className="h-4 w-4 text-primary" />
            ) : (
              <ChevronDown className="h-4 w-4 text-primary" />
            )}
          </button>
        </div>
      )}

      {/* Native-Ratio Lightbox Modal (9:16 for Shorts, 16:9 for Standard Videos — Zero Redirects) */}
      {modalVideo && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={modalVideo.title}
          onClick={() => setModalVideo(null)}
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/85 p-4 backdrop-blur-xl"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`relative flex w-full flex-col gap-3 ${
              modalIsLongform ? "max-w-4xl" : "max-w-[390px]"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs text-stone-400">
                  <span className="text-primary">{modalVideo.categories.join(" · ")}</span>
                  <span aria-hidden="true">·</span>
                  <span>{modalVideo.channelHandle}</span>
                  <span aria-hidden="true">·</span>
                  <time dateTime={modalVideo.publishedAt} className="tabular-nums">
                    {formatShortPublishDate(modalVideo.publishedAt)}
                  </time>
                </div>
                <h3 className="mt-1 font-display text-base font-semibold text-white line-clamp-2">
                  {modalVideo.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalVideo(null)}
                aria-label="Close video lightbox"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div
              className={`relative w-full overflow-hidden rounded-2xl border border-white/15 bg-black shadow-2xl ${
                modalIsLongform ? "aspect-[16/9] max-h-[80vh]" : "aspect-[9/16] max-h-[80vh]"
              }`}
            >
              <iframe
                src={getYouTubeEmbedUrl(modalVideo.id)}
                title={modalVideo.title}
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
