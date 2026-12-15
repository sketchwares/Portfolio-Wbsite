import {
  DEFAULT_YOUTUBE_CHANNEL_ID,
  FALLBACK_PODSWISH_SHORTS,
  filterAndSortShorts,
  getShortThumbnails,
  isValidYouTubeVideoId,
  normalizeIsoDate,
  PODCAST_MOTION_CATEGORY,
  SHORTS_CUTOFF_MS,
  toShortsPlaylistId,
  YOUTUBE_CHANNEL_HANDLE,
  type YouTubeShort,
} from "../lib/youtube-shorts";

const SERVER_CACHE_TTL_MS = 10 * 60 * 1000; // 10-minute in-memory server cache
const REFRESH_COOLDOWN_MS = 10 * 1000; // Prevent rapid upstream quota abuse via ?refresh=1
const CHANNEL_ID_REGEX = /^UC[A-Za-z0-9_-]{22}$/;

export type ServerSyncSource = "youtube-api-v3" | "youtube-rss" | "local-fallback";

export interface PodswishShortsApiResponse {
  items: YouTubeShort[];
  source: ServerSyncSource;
  cached: boolean;
  fetchedAt: number;
  statusMessage: string;
}

interface ServerCacheEntry {
  items: YouTubeShort[];
  source: ServerSyncSource;
  fetchedAt: number;
  statusMessage: string;
}

let serverCache: ServerCacheEntry | null = null;
let lastForcedRefreshAt = 0;

export function resetPodswishServerCache(): void {
  serverCache = null;
  lastForcedRefreshAt = 0;
}

function readServerEnvVar(
  key: "YOUTUBE_API_KEY" | "YOUTUBE_CHANNEL_ID",
  runtimeEnv?: unknown,
): string {
  const fromProcess = typeof process !== "undefined" && process.env ? process.env[key] : undefined;
  if (typeof fromProcess === "string" && fromProcess.trim().length > 0) {
    return fromProcess.trim();
  }

  if (runtimeEnv && typeof runtimeEnv === "object" && key in runtimeEnv) {
    const val = (runtimeEnv as Record<string, unknown>)[key];
    if (typeof val === "string" && val.trim().length > 0) {
      return val.trim();
    }
  }

  return "";
}

function getValidatedServerChannelId(runtimeEnv?: unknown): string {
  const candidate = readServerEnvVar("YOUTUBE_CHANNEL_ID", runtimeEnv);
  if (CHANNEL_ID_REGEX.test(candidate)) {
    return candidate;
  }
  return DEFAULT_YOUTUBE_CHANNEL_ID;
}

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)));
}

function makeServerShort(id: string, title: string, publishedAt: string): YouTubeShort {
  const thumbs = getShortThumbnails(id);
  return {
    id,
    title: title.trim(),
    publishedAt: normalizeIsoDate(publishedAt),
    thumbnailUrl: thumbs.thumbnailUrl,
    fallbackThumbnailUrl: thumbs.fallbackThumbnailUrl,
    category: PODCAST_MOTION_CATEGORY,
    channelHandle: `@${YOUTUBE_CHANNEL_HANDLE}`,
  };
}

/**
 * Parse YouTube's official Shorts-only Atom XML feed (`playlist_id=UUSH...`) on the server.
 * Avoids third-party CORS proxies and supports all 15 feed entries cleanly.
 */
export function parseYouTubeShortsAtomXml(xml: string): YouTubeShort[] {
  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) ?? [];
  const parsed: YouTubeShort[] = [];

  for (const entry of entries) {
    const linkMatch = entry.match(/<link[^>]*rel="alternate"[^>]*href="([^"]+)"/i);
    const link = linkMatch?.[1] ?? "";
    if (link && !link.includes("/shorts/")) {
      continue;
    }

    const idMatch = entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/i);
    const titleMatch = entry.match(/<title>([\s\S]*?)<\/title>/i);
    const publishedMatch = entry.match(/<published>([^<]+)<\/published>/i);

    const videoId = (idMatch?.[1] ?? "").trim();
    if (!isValidYouTubeVideoId(videoId)) continue;

    const title = decodeXmlEntities((titleMatch?.[1] ?? "").trim());
    const publishedAt = (publishedMatch?.[1] ?? "").trim();
    parsed.push(makeServerShort(videoId, title, publishedAt));
  }

  return filterAndSortShorts(parsed);
}

/**
 * Fetch Shorts directly from YouTube Data API v3 on the server using process.env.YOUTUBE_API_KEY.
 * Never logs or returns the API key or request URLs containing credentials.
 */
export async function fetchPodswishShortsFromYouTubeApiServer(
  apiKey: string,
  options?: {
    fallbackChannelId?: string;
    fetchImpl?: typeof fetch;
  },
): Promise<YouTubeShort[]> {
  const fetcher = options?.fetchImpl ?? fetch;
  let channelId = options?.fallbackChannelId ?? DEFAULT_YOUTUBE_CHANNEL_ID;

  const channelUrl = new URL("https://www.googleapis.com/youtube/v3/channels");
  channelUrl.searchParams.set("part", "contentDetails");
  channelUrl.searchParams.set("forHandle", YOUTUBE_CHANNEL_HANDLE);
  channelUrl.searchParams.set("key", apiKey);

  const channelRes = await fetcher(channelUrl.toString());
  if (!channelRes.ok) {
    throw new Error(`YouTube Data API channels request failed (HTTP ${channelRes.status})`);
  }

  const channelJson = (await channelRes.json()) as {
    items?: Array<{ id?: string }>;
  };
  const resolvedId = channelJson.items?.[0]?.id?.trim() ?? "";
  if (CHANNEL_ID_REGEX.test(resolvedId)) {
    channelId = resolvedId;
  }

  const shortsPlaylistId = toShortsPlaylistId(channelId);
  const collected: YouTubeShort[] = [];
  let nextPageToken = "";

  for (let page = 0; page < 4; page++) {
    const playlistUrl = new URL("https://www.googleapis.com/youtube/v3/playlistItems");
    playlistUrl.searchParams.set("part", "snippet");
    playlistUrl.searchParams.set("playlistId", shortsPlaylistId);
    playlistUrl.searchParams.set("maxResults", "50");
    playlistUrl.searchParams.set("key", apiKey);
    if (nextPageToken) {
      playlistUrl.searchParams.set("pageToken", nextPageToken);
    }

    const res = await fetcher(playlistUrl.toString());
    if (!res.ok) {
      throw new Error(`YouTube Data API playlistItems request failed (HTTP ${res.status})`);
    }

    const data = (await res.json()) as {
      nextPageToken?: string;
      items?: Array<{
        snippet?: {
          title?: string;
          publishedAt?: string;
          resourceId?: { videoId?: string };
        };
      }>;
    };

    let reachedBeforeCutoff = false;
    for (const entry of data.items ?? []) {
      const videoId = entry.snippet?.resourceId?.videoId?.trim() ?? "";
      const title = entry.snippet?.title ?? "";
      const publishedAt = entry.snippet?.publishedAt ?? "";

      if (!isValidYouTubeVideoId(videoId)) continue;
      if (title === "Private video" || title === "Deleted video") continue;

      const normalized = normalizeIsoDate(publishedAt);
      if (normalized && Date.parse(normalized) < SHORTS_CUTOFF_MS) {
        reachedBeforeCutoff = true;
        continue;
      }

      collected.push(makeServerShort(videoId, title, publishedAt));
    }

    if (!data.nextPageToken || reachedBeforeCutoff) {
      break;
    }
    nextPageToken = data.nextPageToken;
  }

  return filterAndSortShorts(collected);
}

/**
 * Fetch Shorts-only Atom XML feed directly from YouTube on the server as a zero-key fallback.
 */
export async function fetchPodswishShortsFromRssServer(options?: {
  channelId?: string;
  fetchImpl?: typeof fetch;
}): Promise<YouTubeShort[]> {
  const fetcher = options?.fetchImpl ?? fetch;
  const channelId = options?.channelId ?? DEFAULT_YOUTUBE_CHANNEL_ID;
  const shortsPlaylistId = toShortsPlaylistId(channelId);

  const feedUrl = new URL("https://www.youtube.com/feeds/videos.xml");
  feedUrl.searchParams.set("playlist_id", shortsPlaylistId);

  const res = await fetcher(feedUrl.toString(), {
    headers: { Accept: "application/atom+xml, application/xml, text/xml" },
  });
  if (!res.ok) {
    throw new Error(`YouTube Shorts RSS request failed (HTTP ${res.status})`);
  }

  const xml = await res.text();
  return parseYouTubeShortsAtomXml(xml);
}

/**
 * Resolve Shorts payload on the server with short in-memory caching and graceful fallback.
 */
export async function getPodswishShortsPayload(options?: {
  forceRefresh?: boolean;
  runtimeEnv?: unknown;
  fetchImpl?: typeof fetch;
  now?: number;
}): Promise<PodswishShortsApiResponse> {
  const now = options?.now ?? Date.now();
  const forceRefresh = Boolean(options?.forceRefresh);
  const withinCooldown = forceRefresh && now - lastForcedRefreshAt < REFRESH_COOLDOWN_MS;

  if (
    serverCache &&
    (!forceRefresh || withinCooldown) &&
    now - serverCache.fetchedAt < SERVER_CACHE_TTL_MS
  ) {
    return {
      ...serverCache,
      cached: true,
    };
  }

  if (forceRefresh) {
    lastForcedRefreshAt = now;
  }

  const apiKey = readServerEnvVar("YOUTUBE_API_KEY", options?.runtimeEnv);
  const channelId = getValidatedServerChannelId(options?.runtimeEnv);
  let apiFailureReason = "";

  if (apiKey) {
    try {
      const apiItems = await fetchPodswishShortsFromYouTubeApiServer(apiKey, {
        fallbackChannelId: channelId,
        fetchImpl: options?.fetchImpl,
      });

      if (apiItems.length > 0) {
        const entry: ServerCacheEntry = {
          items: apiItems,
          source: "youtube-api-v3",
          fetchedAt: now,
          statusMessage: `[PodSwish Sync] Loaded ${apiItems.length} Shorts via YouTube Data API v3 (server-side secret).`,
        };
        serverCache = entry;
        console.info(entry.statusMessage);
        return { ...entry, cached: false };
      }
      apiFailureReason = "YouTube Data API v3 returned 0 Shorts on or after 2026-12-02.";
    } catch (error) {
      apiFailureReason =
        error instanceof Error ? error.message : "YouTube Data API v3 request failed.";
      console.warn(`[PodSwish Sync] ${apiFailureReason} Falling back to Shorts RSS feed.`);
    }
  }

  try {
    const rssItems = await fetchPodswishShortsFromRssServer({
      channelId,
      fetchImpl: options?.fetchImpl,
    });

    if (rssItems.length > 0) {
      const prefix = apiKey
        ? `YouTube Data API v3 unavailable (${apiFailureReason})`
        : "YOUTUBE_API_KEY is not injected in this server environment yet";
      const entry: ServerCacheEntry = {
        items: rssItems,
        source: "youtube-rss",
        fetchedAt: now,
        statusMessage: `[PodSwish Sync] ${prefix} — synced ${rssItems.length} Shorts via server-side @podswish RSS fallback.`,
      };
      serverCache = entry;
      console.info(entry.statusMessage);
      return { ...entry, cached: false };
    }
  } catch (error) {
    const rssErr = error instanceof Error ? error.message : "RSS feed fetch failed.";
    console.warn(
      `[PodSwish Sync] Server RSS fallback unavailable (${rssErr}). Using local fallback.`,
    );
  }

  const fallbackReason = apiKey
    ? "Live YouTube API and RSS requests failed"
    : "YOUTUBE_API_KEY is not injected yet and live RSS is unreachable";
  const fallbackEntry: ServerCacheEntry = {
    items: FALLBACK_PODSWISH_SHORTS,
    source: "local-fallback",
    fetchedAt: now,
    statusMessage: `[PodSwish Sync] ${fallbackReason} — serving ${FALLBACK_PODSWISH_SHORTS.length} verified fallback Shorts.`,
  };
  serverCache = fallbackEntry;
  console.info(fallbackEntry.statusMessage);
  return { ...fallbackEntry, cached: false };
}

/**
 * HTTP request handler for GET /api/podswish-shorts
 */
export async function handlePodswishShortsRequest(
  request: Request,
  runtimeEnv?: unknown,
  fetchImpl?: typeof fetch,
): Promise<Response> {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: {
        Allow: "GET, HEAD",
        "Content-Type": "application/json; charset=utf-8",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  const url = new URL(request.url);
  const forceRefresh = url.searchParams.get("refresh") === "1";

  const payload = await getPodswishShortsPayload({
    forceRefresh,
    runtimeEnv,
    fetchImpl,
  });

  return new Response(request.method === "HEAD" ? null : JSON.stringify(payload), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": forceRefresh
        ? "no-store"
        : "public, max-age=300, stale-while-revalidate=600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
