export const PODCAST_CATEGORY = "Podcast" as const;
export const MOTION_GRAPHICS_CATEGORY = "Motion Graphics" as const;

// Legacy aliases kept for backwards compatibility
export const PODCAST_SHORTS_CATEGORY = PODCAST_CATEGORY;
export const PODCAST_MOTION_CATEGORY = PODCAST_CATEGORY;

export type PortfolioCategory =
  | "Podcast"
  | "Motion Graphics"
  | "UGC & Short-Form Ads"
  | "AI Video & Commercials"
  | "Video Editing & Post-Production"
  | "Static Ad Creatives"
  | "All";

export type AssignablePortfolioCategory = Exclude<PortfolioCategory, "All">;
export type YouTubeVideoType = "shorts" | "longform" | "all";
export type VideoFormat = "shorts" | "longform";

export interface YouTubeChannelConfig {
  id: string;
  name: string;
  handle: string;
  channelId: string;
  channelIdEnvVar?: string;
  categories: readonly AssignablePortfolioCategory[];
  videoType: YouTubeVideoType;
  cutoffDate: string;
}

/**
 * Centralized YouTube channel configuration.
 * Add a new object to this array in the future to automatically sync its videos
 * and surface its filter button inside the YouTube Channel selector bar.
 */
export const YOUTUBE_CHANNELS: readonly YouTubeChannelConfig[] = [
  {
    id: "podswish",
    name: "PodSwish",
    handle: "@podswish",
    channelId: "UCu0tsTa0GovfEdNbpKikyQQ",
    channelIdEnvVar: "YOUTUBE_CHANNEL_ID",
    categories: [PODCAST_CATEGORY, MOTION_GRAPHICS_CATEGORY],
    videoType: "shorts",
    cutoffDate: "2026-12-02T00:00:00Z",
  },
];

export const YOUTUBE_CHANNEL_HANDLE = "podswish";
export const YOUTUBE_CHANNEL_URL = "https://youtube.com/@podswish";
export const DEFAULT_YOUTUBE_CHANNEL_ID = YOUTUBE_CHANNELS[0].channelId;

// Server-side API proxy route (keeps YOUTUBE_API_KEY hidden on the server)
export const PODSWISH_SHORTS_API_PATH = "/api/podswish-shorts";

// Strict default cutoff: only include videos published on or after December 2, 2026 UTC
export const SHORTS_CUTOFF_ISO = YOUTUBE_CHANNELS[0].cutoffDate;
export const SHORTS_CUTOFF_MS = Date.parse(SHORTS_CUTOFF_ISO);

// Client-side cache duration (20 minutes — fast loads while staying well within API quota)
export const SHORTS_CACHE_TTL_MS = 20 * 60 * 1000;
export const SHORTS_CACHE_KEY = "podswish_youtube_shorts_cache_v4";

const VIDEO_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;
const RSS_TO_JSON_BASE = "https://api.rss2json.com/v1/api.json?rss_url=";

export type SyncSource =
  "youtube-api-v3" | "youtube-rss" | "client-rss" | "cache" | "local-fallback";

export interface YouTubeShort {
  id: string;
  title: string;
  publishedAt: string; // Normalized ISO 8601 UTC timestamp
  thumbnailUrl: string;
  fallbackThumbnailUrl: string;
  categories: AssignablePortfolioCategory[];
  videoFormat: VideoFormat; // "shorts" (9:16) or "longform" (16:9)
  channelKey: string;
  channelName: string;
  channelHandle: string;
}

export type YouTubeVideoItem = YouTubeShort;

export interface SyncShortsResult {
  items: YouTubeShort[];
  source: SyncSource;
  fetchedAt: number;
  statusMessage?: string;
}

interface CachedShortsPayload {
  fetchedAt: number;
  source: Exclude<SyncSource, "cache">;
  items: YouTubeShort[];
}

interface ServerShortsPayload {
  items?: YouTubeShort[];
  source?: "youtube-api-v3" | "youtube-rss" | "local-fallback";
  cached?: boolean;
  fetchedAt?: number;
  statusMessage?: string;
}

/**
 * Validate a YouTube video ID strictly before building thumbnail or embed URLs.
 */
export function isValidYouTubeVideoId(id: string): boolean {
  return typeof id === "string" && VIDEO_ID_REGEX.test(id.trim());
}

/**
 * Convert a standard YouTube Channel ID (`UC...`) to its Shorts-only playlist ID (`UUSH...`).
 */
export function toShortsPlaylistId(channelId: string): string {
  const trimmed = channelId.trim();
  if (trimmed.startsWith("UUSH")) return trimmed;
  if (trimmed.startsWith("UC")) return `UUSH${trimmed.slice(2)}`;
  return `UUSH${trimmed}`;
}

/**
 * Convert a standard YouTube Channel ID (`UC...`) to its full uploads playlist ID (`UU...`).
 */
export function toUploadsPlaylistId(channelId: string): string {
  const trimmed = channelId.trim();
  if (trimmed.startsWith("UU") && !trimmed.startsWith("UUSH")) return trimmed;
  if (trimmed.startsWith("UC")) return `UU${trimmed.slice(2)}`;
  if (trimmed.startsWith("UUSH")) return `UU${trimmed.slice(4)}`;
  return `UU${trimmed}`;
}

/**
 * Resolve the YouTube playlist ID corresponding to a channel's configured videoType.
 */
export function getPlaylistIdForVideoType(channelId: string, videoType: YouTubeVideoType): string {
  if (videoType === "shorts") {
    return toShortsPlaylistId(channelId);
  }
  return toUploadsPlaylistId(channelId);
}

/**
 * Build the privacy-enhanced inline YouTube embed URL (no redirect, plays inline).
 */
export function getYouTubeEmbedUrl(videoId: string): string {
  if (!isValidYouTubeVideoId(videoId)) return "";
  return `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&playsinline=1&modestbranding=1`;
}

/**
 * Build aspect-appropriate YouTube thumbnails:
 * - Shorts (9:16): `oar2.jpg` primary (native vertical) with `hqdefault.jpg` fallback
 * - Long-form (16:9): `maxresdefault.jpg` primary with `hqdefault.jpg` fallback
 */
export function getVideoThumbnails(
  videoId: string,
  videoFormat: VideoFormat = "shorts",
): {
  thumbnailUrl: string;
  fallbackThumbnailUrl: string;
} {
  if (videoFormat === "longform") {
    return {
      thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`,
      fallbackThumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    };
  }
  return {
    thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/oar2.jpg`,
    fallbackThumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
  };
}

export const getShortThumbnails = (videoId: string) => getVideoThumbnails(videoId, "shorts");

/**
 * Normalize ISO 8601 or RSS pubDate (`YYYY-MM-DD HH:mm:ss`) into canonical UTC ISO string.
 */
export function normalizeIsoDate(raw: string): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "";

  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(trimmed)
    ? `${trimmed.replace(" ", "T")}Z`
    : trimmed;

  const ms = Date.parse(normalized);
  if (Number.isNaN(ms)) return "";
  return new Date(ms).toISOString();
}

/**
 * Deterministic UTC publish date formatting (hydration-safe across server & client locales).
 */
export function formatShortPublishDate(iso: string): string {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return "";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(ms));
}

/**
 * Extract an 11-character YouTube video ID from an RSS item's guid or URL.
 */
export function extractVideoIdFromRssItem(item: { guid?: string; link?: string }): string | null {
  if (typeof item.guid === "string") {
    const guidMatch = item.guid.match(/yt:video:([A-Za-z0-9_-]{11})/);
    if (guidMatch?.[1]) return guidMatch[1];
  }
  if (typeof item.link === "string") {
    const shortsMatch = item.link.match(/\/shorts\/([A-Za-z0-9_-]{11})/);
    if (shortsMatch?.[1]) return shortsMatch[1];
    const watchMatch = item.link.match(/[?&]v=([A-Za-z0-9_-]{11})/);
    if (watchMatch?.[1]) return watchMatch[1];
  }
  return null;
}

/**
 * Normalize a handle string by stripping any leading `@` for YouTube API `forHandle`.
 */
export function stripHandlePrefix(handle: string): string {
  return handle.trim().replace(/^@+/, "");
}

/**
 * Deduplicate synced YouTube items by video ID (merging categories if a video appears twice),
 * enforce strict video ID validation, cutoff date filtering, and newest-first sorting.
 */
export function filterAndSortShorts(
  items: YouTubeShort[],
  cutoffIso: string = SHORTS_CUTOFF_ISO,
): YouTubeShort[] {
  const cutoffMs = Date.parse(cutoffIso);
  const byId = new Map<string, YouTubeShort>();
  const defaultChannel = YOUTUBE_CHANNELS[0];

  for (const item of items) {
    if (!isValidYouTubeVideoId(item.id)) continue;

    const normalizedDate = normalizeIsoDate(item.publishedAt);
    if (!normalizedDate) continue;

    const publishedMs = Date.parse(normalizedDate);
    if (Number.isNaN(publishedMs) || publishedMs < cutoffMs) continue;

    const id = item.id.trim();
    const videoFormat: VideoFormat = item.videoFormat === "longform" ? "longform" : "shorts";
    const categories: AssignablePortfolioCategory[] =
      Array.isArray(item.categories) && item.categories.length > 0
        ? Array.from(new Set(item.categories))
        : [...defaultChannel.categories];

    const existing = byId.get(id);
    if (existing) {
      existing.categories = Array.from(new Set([...existing.categories, ...categories]));
      continue;
    }

    const thumbs = getVideoThumbnails(id, videoFormat);
    byId.set(id, {
      ...item,
      id,
      title: (item.title || "YouTube Video Edit").trim(),
      publishedAt: normalizedDate,
      thumbnailUrl: item.thumbnailUrl || thumbs.thumbnailUrl,
      fallbackThumbnailUrl: item.fallbackThumbnailUrl || thumbs.fallbackThumbnailUrl,
      categories,
      videoFormat,
      channelKey: item.channelKey || defaultChannel.id,
      channelName: item.channelName || defaultChannel.name,
      channelHandle: item.channelHandle || defaultChannel.handle,
    });
  }

  return Array.from(byId.values()).sort(
    (a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt),
  );
}

/**
 * Deduplicate an array of YouTube videos by ID without applying a global cutoff
 * (useful when merging multiple channels that may have distinct per-channel cutoff dates).
 */
export function deduplicateAndSortVideos(items: YouTubeShort[]): YouTubeShort[] {
  const byId = new Map<string, YouTubeShort>();

  for (const item of items) {
    if (!isValidYouTubeVideoId(item.id)) continue;
    const id = item.id.trim();
    const existing = byId.get(id);
    if (existing) {
      existing.categories = Array.from(new Set([...existing.categories, ...item.categories]));
      continue;
    }
    byId.set(id, { ...item, id, categories: Array.from(new Set(item.categories)) });
  }

  return Array.from(byId.values()).sort(
    (a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt),
  );
}

export function createShortItem(
  id: string,
  title: string,
  publishedAt: string,
  channel: YouTubeChannelConfig = YOUTUBE_CHANNELS[0],
  videoFormatOverride?: VideoFormat,
): YouTubeShort {
  const videoFormat: VideoFormat =
    videoFormatOverride ?? (channel.videoType === "longform" ? "longform" : "shorts");
  const thumbs = getVideoThumbnails(id, videoFormat);

  return {
    id,
    title,
    publishedAt: normalizeIsoDate(publishedAt),
    thumbnailUrl: thumbs.thumbnailUrl,
    fallbackThumbnailUrl: thumbs.fallbackThumbnailUrl,
    categories: [...channel.categories],
    videoFormat,
    channelKey: channel.id,
    channelName: channel.name,
    channelHandle: channel.handle,
  };
}

/**
 * Verified local fallback list of @podswish Shorts published on or after 2026-12-02T00:00:00Z.
 * Tagged with both ["Podcast", "Motion Graphics"] so both tabs share the exact same videos without duplication.
 */
export const FALLBACK_PODSWISH_SHORTS: YouTubeShort[] = filterAndSortShorts([
  createShortItem(
    "Oelxf1jF4oU",
    "Pat Bev Tells Brandon Jennings To His Face He Feared Him! 😳🏀",
    "2026-12-14T23:00:22Z",
  ),
  createShortItem(
    "0ypnU0Sh4oY",
    "Michael Beasley Claims He Can Cross You Up With NO BALL! 😭🏀",
    "2026-12-13T23:40:15Z",
  ),
  createShortItem(
    "TajRsN46ZhE",
    "Shaq Brags He Would DESTROY Wilt Chamberlain Play 1! 😳🏀",
    "2026-12-12T23:00:24Z",
  ),
  createShortItem(
    "QrzYalmLaTQ",
    "The REAL Reason The Lob City Clippers Fell Apart 😳🏀",
    "2026-12-11T23:00:03Z",
  ),
  createShortItem(
    "iWvy42mwN0A",
    "Coach Let Them Smoke With WOODY HARRELSON?! 😭💨",
    "2026-12-11T00:00:23Z",
  ),
  createShortItem(
    "5eZAWBRM4TM",
    "Kawhi AIRBALLED And Refused To Run! 😂🏀",
    "2026-12-08T23:00:17Z",
  ),
  createShortItem(
    "7jsvu6t69Ck",
    "Melo Waited OUTSIDE THE BUS For Kevin Garnett! 😭🚌",
    "2026-12-07T23:00:03Z",
  ),
  createShortItem(
    "zZ5PI7yp5uQ",
    "Boogie Cousins Got TRADED During The All-Star Game! 😳🏀",
    "2026-12-06T23:00:02Z",
  ),
  createShortItem(
    "K50_B3zLB2Q",
    "Why The Warriors Arena Smelled Like A TRAP HOUSE 😂💨",
    "2026-12-06T00:06:28Z",
  ),
  createShortItem(
    "CWeaWVPaFNs",
    "2017 Warriors vs. '01 Lakers: Who Wins? 🏆🏀",
    "2026-12-04T23:00:31Z",
  ),
  createShortItem(
    "CLfR97yZcOg",
    "Jeff Teague’s WILD First Time Playing Gilbert Arenas 😂🏀",
    "2026-12-03T23:00:25Z",
  ),
  createShortItem(
    "kFD4O3-2r_I",
    "LeBron Finally Admits the Truth to Dirk About 2011 😳",
    "2026-12-02T22:00:11Z",
  ),
  createShortItem("7ifD2Wec08E", 'LeBron James: "I\'m NOT an idiot!" 🧠🏀', "2026-12-02T00:00:22Z"),
]);

export function readCachedShorts(now: number = Date.now()): SyncShortsResult | null {
  if (typeof window === "undefined" || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(SHORTS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedShortsPayload>;
    if (
      typeof parsed.fetchedAt !== "number" ||
      !Array.isArray(parsed.items) ||
      now - parsed.fetchedAt > SHORTS_CACHE_TTL_MS
    ) {
      return null;
    }
    const deduped = deduplicateAndSortVideos(parsed.items);
    if (deduped.length === 0) return null;
    return {
      items: deduped,
      source: "cache",
      fetchedAt: parsed.fetchedAt,
      statusMessage: `[YouTube Sync] Loaded ${deduped.length} videos from local browser cache.`,
    };
  } catch {
    return null;
  }
}

export function writeCachedShorts(
  items: YouTubeShort[],
  source: Exclude<SyncSource, "cache">,
  now: number = Date.now(),
): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    const payload: CachedShortsPayload = {
      fetchedAt: now,
      source,
      items,
    };
    window.localStorage.setItem(SHORTS_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

/**
 * Primary client sync: calls the server-side `/api/podswish-shorts` proxy endpoint so
 * `process.env.YOUTUBE_API_KEY` stays strictly on the server and never enters browser code.
 */
export async function fetchShortsFromServerEndpoint(options?: {
  forceRefresh?: boolean;
  fetchImpl?: typeof fetch;
  signal?: AbortSignal;
}): Promise<SyncShortsResult> {
  const fetcher = options?.fetchImpl ?? fetch;
  const endpoint = options?.forceRefresh
    ? `${PODSWISH_SHORTS_API_PATH}?refresh=1`
    : PODSWISH_SHORTS_API_PATH;

  const res = await fetcher(endpoint, {
    headers: { Accept: "application/json" },
    signal: options?.signal,
  });

  if (!res.ok) {
    throw new Error(`Server YouTube endpoint returned HTTP ${res.status}`);
  }

  const contentType = res.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    throw new Error("Server YouTube endpoint did not return JSON");
  }

  const payload = (await res.json()) as ServerShortsPayload;
  if (!Array.isArray(payload.items)) {
    throw new Error("Server YouTube endpoint returned invalid payload");
  }

  const deduped = deduplicateAndSortVideos(payload.items);
  if (deduped.length === 0) {
    throw new Error("Server YouTube endpoint returned no valid videos");
  }

  const source: SyncSource = payload.source ?? "youtube-api-v3";
  return {
    items: deduped,
    source,
    fetchedAt: typeof payload.fetchedAt === "number" ? payload.fetchedAt : Date.now(),
    statusMessage: payload.statusMessage,
  };
}

/**
 * Client-side RSS fallback for all configured YOUTUBE_CHANNELS used only when
 * `/api/podswish-shorts` is unavailable (e.g., pure static bundle without a server).
 */
export async function fetchShortsViaRss(options?: {
  channels?: readonly YouTubeChannelConfig[];
  fetchImpl?: typeof fetch;
  signal?: AbortSignal;
}): Promise<YouTubeShort[]> {
  const fetcher = options?.fetchImpl ?? fetch;
  const channels = options?.channels ?? YOUTUBE_CHANNELS;
  const collected: YouTubeShort[] = [];

  for (const channel of channels) {
    const playlistId = getPlaylistIdForVideoType(channel.channelId, channel.videoType);
    const rssFeedUrl = `https://www.youtube.com/feeds/videos.xml?playlist_id=${encodeURIComponent(
      playlistId,
    )}`;
    const endpoint = `${RSS_TO_JSON_BASE}${encodeURIComponent(rssFeedUrl)}`;

    const res = await fetcher(endpoint, { signal: options?.signal });
    if (!res.ok) {
      throw new Error(`RSS-to-JSON fetch failed for ${channel.handle} (HTTP ${res.status})`);
    }

    const data = (await res.json()) as {
      status?: string;
      items?: Array<{
        guid?: string;
        link?: string;
        title?: string;
        pubDate?: string;
      }>;
    };

    if (data.status !== "ok" || !Array.isArray(data.items)) {
      throw new Error(`RSS-to-JSON returned an invalid payload for ${channel.handle}`);
    }

    const channelItems: YouTubeShort[] = [];
    for (const item of data.items) {
      const isShortLink = Boolean(item.link && item.link.includes("/shorts/"));
      if (channel.videoType === "shorts" && item.link && !isShortLink) continue;
      if (channel.videoType === "longform" && isShortLink) continue;

      const videoId = extractVideoIdFromRssItem(item);
      if (!videoId) continue;

      const detectedFormat: VideoFormat =
        channel.videoType === "shorts"
          ? "shorts"
          : channel.videoType === "longform"
            ? "longform"
            : isShortLink
              ? "shorts"
              : "longform";

      channelItems.push(
        createShortItem(videoId, item.title ?? "", item.pubDate ?? "", channel, detectedFormat),
      );
    }

    collected.push(...filterAndSortShorts(channelItems, channel.cutoffDate));
  }

  return deduplicateAndSortVideos([...collected, ...FALLBACK_PODSWISH_SHORTS]);
}

/**
 * Main client sync entry point:
 * 1. Returns fresh localStorage cache (20-min TTL) unless forceRefresh is true
 * 2. Calls server-side `/api/podswish-shorts` (which reads process.env.YOUTUBE_API_KEY securely)
 * 3. Falls back to RSS feed -> verified local fallback if the server route is unreachable
 * 4. Logs sync status cleanly to the browser console only (never shown in UI)
 */
export async function syncPodswishShorts(options?: {
  forceRefresh?: boolean;
  channels?: readonly YouTubeChannelConfig[];
  fetchImpl?: typeof fetch;
  signal?: AbortSignal;
}): Promise<SyncShortsResult> {
  if (!options?.forceRefresh) {
    const cached = readCachedShorts();
    if (cached) {
      if (cached.statusMessage) console.info(cached.statusMessage);
      return cached;
    }
  }

  const now = Date.now();

  try {
    const serverResult = await fetchShortsFromServerEndpoint({
      forceRefresh: options?.forceRefresh,
      fetchImpl: options?.fetchImpl,
      signal: options?.signal,
    });
    if (serverResult.statusMessage) {
      console.info(serverResult.statusMessage);
    }
    if (serverResult.source !== "cache") {
      writeCachedShorts(serverResult.items, serverResult.source, serverResult.fetchedAt);
    }
    return serverResult;
  } catch (error) {
    const reason = error instanceof Error ? error.message : "Server endpoint unavailable";
    console.info(
      `[YouTube Sync] /api/podswish-shorts unavailable (${reason}) — falling back to client RSS feed.`,
    );
  }

  try {
    const rssItems = await fetchShortsViaRss({
      channels: options?.channels,
      fetchImpl: options?.fetchImpl,
      signal: options?.signal,
    });
    if (rssItems.length > 0) {
      const msg = `[YouTube Sync] Synced ${rssItems.length} videos via client RSS fallback.`;
      console.info(msg);
      writeCachedShorts(rssItems, "client-rss", now);
      return { items: rssItems, source: "client-rss", fetchedAt: now, statusMessage: msg };
    }
  } catch {
    // Fall through cleanly to verified local fallback items
  }

  const fallbackMsg = `[YouTube Sync] Live sync unavailable — displaying ${FALLBACK_PODSWISH_SHORTS.length} verified fallback videos.`;
  console.info(fallbackMsg);
  return {
    items: FALLBACK_PODSWISH_SHORTS,
    source: "local-fallback",
    fetchedAt: now,
    statusMessage: fallbackMsg,
  };
}
