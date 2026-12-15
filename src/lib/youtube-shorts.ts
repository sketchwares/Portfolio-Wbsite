export const PODCAST_MOTION_CATEGORY = "Podcast with Motion Graphics" as const;

export const YOUTUBE_CHANNEL_HANDLE = "podswish";
export const YOUTUBE_CHANNEL_URL = "https://youtube.com/@podswish";

// Resolved permanent channel ID for https://youtube.com/@podswish
export const DEFAULT_YOUTUBE_CHANNEL_ID = "UCu0tsTa0GovfEdNbpKikyQQ";

// Server-side API proxy route (keeps YOUTUBE_API_KEY hidden on the server)
export const PODSWISH_SHORTS_API_PATH = "/api/podswish-shorts";

// Strict cutoff: only include Shorts published on or after December 2, 2026 UTC
export const SHORTS_CUTOFF_ISO = "2026-12-02T00:00:00Z";
export const SHORTS_CUTOFF_MS = Date.parse(SHORTS_CUTOFF_ISO);

// Client-side cache duration (20 minutes — fast loads while staying well within API quota)
export const SHORTS_CACHE_TTL_MS = 20 * 60 * 1000;
export const SHORTS_CACHE_KEY = "podswish_youtube_shorts_cache_v2";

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
  category: typeof PODCAST_MOTION_CATEGORY;
  channelHandle: string;
}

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
 * Build the privacy-enhanced inline YouTube embed URL (no redirect, plays inline).
 */
export function getYouTubeEmbedUrl(videoId: string): string {
  if (!isValidYouTubeVideoId(videoId)) return "";
  return `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&playsinline=1&modestbranding=1`;
}

/**
 * Build native 9:16 vertical thumbnail URL (`oar2.jpg` = 1080x1920 on YouTube Shorts)
 * plus a secondary fallback thumbnail URL.
 */
export function getShortThumbnails(videoId: string): {
  thumbnailUrl: string;
  fallbackThumbnailUrl: string;
} {
  return {
    thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/oar2.jpg`,
    fallbackThumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
  };
}

/**
 * Normalize ISO 8601 or RSS pubDate (`YYYY-MM-DD HH:mm:ss`) into canonical UTC ISO string.
 */
export function normalizeIsoDate(raw: string): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "";

  // Handle rss2json format: "2026-12-14 23:00:22" -> "2026-12-14T23:00:22Z"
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
 * Extract an 11-character YouTube video ID from an RSS item's guid or Shorts URL.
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
 * Enforce strict video ID validation, December 2, 2026 date cutoff, deduplication, and newest-first sorting.
 */
export function filterAndSortShorts(
  items: YouTubeShort[],
  cutoffIso: string = SHORTS_CUTOFF_ISO,
): YouTubeShort[] {
  const cutoffMs = Date.parse(cutoffIso);
  const seen = new Set<string>();
  const valid: YouTubeShort[] = [];

  for (const item of items) {
    if (!isValidYouTubeVideoId(item.id)) continue;
    if (seen.has(item.id)) continue;

    const normalizedDate = normalizeIsoDate(item.publishedAt);
    if (!normalizedDate) continue;

    const publishedMs = Date.parse(normalizedDate);
    if (Number.isNaN(publishedMs) || publishedMs < cutoffMs) continue;

    seen.add(item.id);
    const thumbs = getShortThumbnails(item.id);
    valid.push({
      ...item,
      id: item.id.trim(),
      title: (item.title || "Podcast Motion Graphics Short").trim(),
      publishedAt: normalizedDate,
      thumbnailUrl: item.thumbnailUrl || thumbs.thumbnailUrl,
      fallbackThumbnailUrl: item.fallbackThumbnailUrl || thumbs.fallbackThumbnailUrl,
      category: PODCAST_MOTION_CATEGORY,
      channelHandle: `@${YOUTUBE_CHANNEL_HANDLE}`,
    });
  }

  return valid.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
}

function makeShort(id: string, title: string, publishedAt: string): YouTubeShort {
  const thumbs = getShortThumbnails(id);
  return {
    id,
    title,
    publishedAt: normalizeIsoDate(publishedAt),
    thumbnailUrl: thumbs.thumbnailUrl,
    fallbackThumbnailUrl: thumbs.fallbackThumbnailUrl,
    category: PODCAST_MOTION_CATEGORY,
    channelHandle: `@${YOUTUBE_CHANNEL_HANDLE}`,
  };
}

/**
 * Verified local fallback list of @podswish Shorts published on or after 2026-12-02T00:00:00Z.
 * Guarantees the portfolio never looks empty or broken if offline or rate-limited.
 */
export const FALLBACK_PODSWISH_SHORTS: YouTubeShort[] = filterAndSortShorts([
  makeShort(
    "Oelxf1jF4oU",
    "Pat Bev Tells Brandon Jennings To His Face He Feared Him! 😳🏀",
    "2026-12-14T23:00:22Z",
  ),
  makeShort(
    "0ypnU0Sh4oY",
    "Michael Beasley Claims He Can Cross You Up With NO BALL! 😭🏀",
    "2026-12-13T23:40:15Z",
  ),
  makeShort(
    "TajRsN46ZhE",
    "Shaq Brags He Would DESTROY Wilt Chamberlain Play 1! 😳🏀",
    "2026-12-12T23:00:24Z",
  ),
  makeShort(
    "QrzYalmLaTQ",
    "The REAL Reason The Lob City Clippers Fell Apart 😳🏀",
    "2026-12-11T23:00:03Z",
  ),
  makeShort(
    "iWvy42mwN0A",
    "Coach Let Them Smoke With WOODY HARRELSON?! 😭💨",
    "2026-12-11T00:00:23Z",
  ),
  makeShort("5eZAWBRM4TM", "Kawhi AIRBALLED And Refused To Run! 😂🏀", "2026-12-08T23:00:17Z"),
  makeShort(
    "7jsvu6t69Ck",
    "Melo Waited OUTSIDE THE BUS For Kevin Garnett! 😭🚌",
    "2026-12-07T23:00:03Z",
  ),
  makeShort(
    "zZ5PI7yp5uQ",
    "Boogie Cousins Got TRADED During The All-Star Game! 😳🏀",
    "2026-12-06T23:00:02Z",
  ),
  makeShort(
    "K50_B3zLB2Q",
    "Why The Warriors Arena Smelled Like A TRAP HOUSE 😂💨",
    "2026-12-06T00:06:28Z",
  ),
  makeShort("CWeaWVPaFNs", "2017 Warriors vs. '01 Lakers: Who Wins? 🏆🏀", "2026-12-04T23:00:31Z"),
  makeShort(
    "CLfR97yZcOg",
    "Jeff Teague’s WILD First Time Playing Gilbert Arenas 😂🏀",
    "2026-12-03T23:00:25Z",
  ),
  makeShort(
    "kFD4O3-2r_I",
    "LeBron Finally Admits the Truth to Dirk About 2011 😳",
    "2026-12-02T22:00:11Z",
  ),
  makeShort("7ifD2Wec08E", 'LeBron James: "I\'m NOT an idiot!" 🧠🏀', "2026-12-02T00:00:22Z"),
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
    const filtered = filterAndSortShorts(parsed.items);
    if (filtered.length === 0) return null;
    return {
      items: filtered,
      source: "cache",
      fetchedAt: parsed.fetchedAt,
      statusMessage: `[PodSwish Sync] Loaded ${filtered.length} Shorts from local browser cache.`,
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
    throw new Error(`Server Shorts endpoint returned HTTP ${res.status}`);
  }

  const contentType = res.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    throw new Error("Server Shorts endpoint did not return JSON");
  }

  const payload = (await res.json()) as ServerShortsPayload;
  if (!Array.isArray(payload.items)) {
    throw new Error("Server Shorts endpoint returned invalid payload");
  }

  const filtered = filterAndSortShorts(payload.items);
  if (filtered.length === 0) {
    throw new Error("Server Shorts endpoint returned no valid Shorts");
  }

  const source: SyncSource = payload.source ?? "youtube-api-v3";
  return {
    items: filtered,
    source,
    fetchedAt: typeof payload.fetchedAt === "number" ? payload.fetchedAt : Date.now(),
    statusMessage: payload.statusMessage,
  };
}

/**
 * Client-side RSS fallback used only when `/api/podswish-shorts` is unavailable
 * (for example, when served as a pure static bundle without a Node/Worker server).
 */
export async function fetchShortsViaRss(options?: {
  channelId?: string;
  fetchImpl?: typeof fetch;
  signal?: AbortSignal;
}): Promise<YouTubeShort[]> {
  const fetcher = options?.fetchImpl ?? fetch;
  const channelId = options?.channelId ?? DEFAULT_YOUTUBE_CHANNEL_ID;
  const shortsPlaylistId = toShortsPlaylistId(channelId);
  const rssFeedUrl = `https://www.youtube.com/feeds/videos.xml?playlist_id=${encodeURIComponent(
    shortsPlaylistId,
  )}`;
  const endpoint = `${RSS_TO_JSON_BASE}${encodeURIComponent(rssFeedUrl)}`;

  const res = await fetcher(endpoint, { signal: options?.signal });
  if (!res.ok) {
    throw new Error(`RSS-to-JSON fetch failed with status ${res.status}`);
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
    throw new Error("RSS-to-JSON returned an invalid payload");
  }

  const parsed: YouTubeShort[] = [];
  for (const item of data.items) {
    if (item.link && !item.link.includes("/shorts/")) continue;
    const videoId = extractVideoIdFromRssItem(item);
    if (!videoId) continue;

    parsed.push(makeShort(videoId, item.title ?? "", item.pubDate ?? ""));
  }

  return filterAndSortShorts([...parsed, ...FALLBACK_PODSWISH_SHORTS]);
}

/**
 * Main client sync entry point:
 * 1. Returns fresh localStorage cache (20-min TTL) unless forceRefresh is true
 * 2. Calls server-side `/api/podswish-shorts` (which reads process.env.YOUTUBE_API_KEY securely)
 * 3. Falls back to Shorts-only RSS feed -> verified local fallback if the server route is unreachable
 * 4. Logs sync status cleanly to the browser console only (never shown in UI)
 */
export async function syncPodswishShorts(options?: {
  forceRefresh?: boolean;
  channelId?: string;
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
      `[PodSwish Sync] /api/podswish-shorts unavailable (${reason}) — falling back to client Shorts RSS feed.`,
    );
  }

  try {
    const rssItems = await fetchShortsViaRss({
      channelId: options?.channelId,
      fetchImpl: options?.fetchImpl,
      signal: options?.signal,
    });
    if (rssItems.length > 0) {
      const msg = `[PodSwish Sync] Synced ${rssItems.length} Shorts via @podswish client RSS fallback.`;
      console.info(msg);
      writeCachedShorts(rssItems, "client-rss", now);
      return { items: rssItems, source: "client-rss", fetchedAt: now, statusMessage: msg };
    }
  } catch {
    // Fall through cleanly to verified local fallback items
  }

  const fallbackMsg = `[PodSwish Sync] Live sync unavailable — displaying ${FALLBACK_PODSWISH_SHORTS.length} verified fallback Shorts.`;
  console.info(fallbackMsg);
  return {
    items: FALLBACK_PODSWISH_SHORTS,
    source: "local-fallback",
    fetchedAt: now,
    statusMessage: fallbackMsg,
  };
}
