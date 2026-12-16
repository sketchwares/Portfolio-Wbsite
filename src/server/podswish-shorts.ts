import {
  createShortItem,
  deduplicateAndSortVideos,
  FALLBACK_PODSWISH_SHORTS,
  filterAndSortShorts,
  getPlaylistIdForVideoType,
  isValidYouTubeVideoId,
  normalizeIsoDate,
  stripHandlePrefix,
  toShortsPlaylistId,
  YOUTUBE_CHANNELS,
  type VideoFormat,
  type YouTubeChannelConfig,
  type YouTubeShort,
} from "../lib/youtube-shorts";

const SERVER_CACHE_TTL_MS = 10 * 60 * 1000; // 10-minute in-memory server cache
const REFRESH_COOLDOWN_MS = 10 * 1000; // Prevent rapid upstream quota abuse via ?refresh=1
const CHANNEL_ID_REGEX = /^UC[A-Za-z0-9_-]{22}$/;
const ENV_KEY_REGEX = /^[A-Z][A-Z0-9_]{1,63}$/;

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

function readServerEnvVar(key: string, runtimeEnv?: unknown): string {
  if (!ENV_KEY_REGEX.test(key)) return "";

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

function resolveConfiguredChannels(runtimeEnv?: unknown): YouTubeChannelConfig[] {
  return YOUTUBE_CHANNELS.map((channel) => {
    const envVarName = channel.channelIdEnvVar;
    if (envVarName) {
      const overrideId = readServerEnvVar(envVarName, runtimeEnv);
      if (CHANNEL_ID_REGEX.test(overrideId)) {
        return { ...channel, channelId: overrideId };
      }
    }
    return channel;
  });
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

/**
 * Parse YouTube's official Atom XML feed (`UUSH...` for Shorts or `UU...` for uploads) on the server.
 */
export function parseYouTubeShortsAtomXml(
  xml: string,
  channel: YouTubeChannelConfig = YOUTUBE_CHANNELS[0],
): YouTubeShort[] {
  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) ?? [];
  const parsed: YouTubeShort[] = [];

  for (const entry of entries) {
    const linkMatch = entry.match(/<link[^>]*rel="alternate"[^>]*href="([^"]+)"/i);
    const link = linkMatch?.[1] ?? "";
    const isShortLink = link.includes("/shorts/");

    if (channel.videoType === "shorts" && link && !isShortLink) {
      continue;
    }
    if (channel.videoType === "longform" && isShortLink) {
      continue;
    }

    const idMatch = entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/i);
    const titleMatch = entry.match(/<title>([\s\S]*?)<\/title>/i);
    const publishedMatch = entry.match(/<published>([^<]+)<\/published>/i);

    const videoId = (idMatch?.[1] ?? "").trim();
    if (!isValidYouTubeVideoId(videoId)) continue;

    const title = decodeXmlEntities((titleMatch?.[1] ?? "").trim());
    const publishedAt = (publishedMatch?.[1] ?? "").trim();

    const detectedFormat: VideoFormat =
      channel.videoType === "shorts"
        ? "shorts"
        : channel.videoType === "longform"
          ? "longform"
          : isShortLink
            ? "shorts"
            : "longform";

    parsed.push(createShortItem(videoId, title, publishedAt, channel, detectedFormat));
  }

  return filterAndSortShorts(parsed, channel.cutoffDate);
}

/**
 * Fetch the set of recent Shorts IDs for a channel (used when videoType is "longform" or "all"
 * so vertical 9:16 Shorts and 16:9 standard videos are distinguished cleanly).
 */
async function fetchShortsIdSetFromApi(
  apiKey: string,
  channelId: string,
  fetcher: typeof fetch,
): Promise<Set<string>> {
  const ids = new Set<string>();
  const url = new URL("https://www.googleapis.com/youtube/v3/playlistItems");
  url.searchParams.set("part", "snippet");
  url.searchParams.set("playlistId", toShortsPlaylistId(channelId));
  url.searchParams.set("maxResults", "50");
  url.searchParams.set("key", apiKey);

  try {
    const res = await fetcher(url.toString());
    if (!res.ok) return ids;
    const data = (await res.json()) as {
      items?: Array<{ snippet?: { resourceId?: { videoId?: string } } }>;
    };
    for (const item of data.items ?? []) {
      const videoId = item.snippet?.resourceId?.videoId?.trim() ?? "";
      if (isValidYouTubeVideoId(videoId)) {
        ids.add(videoId);
      }
    }
  } catch {
    // Non-fatal: continue with default videoFormat
  }
  return ids;
}

/**
 * Fetch videos for a single allowlisted channel via YouTube Data API v3 on the server.
 */
async function fetchSingleChannelFromApi(
  apiKey: string,
  channel: YouTubeChannelConfig,
  fetcher: typeof fetch,
): Promise<YouTubeShort[]> {
  let channelId = channel.channelId;
  const cutoffMs = Date.parse(channel.cutoffDate);

  const channelUrl = new URL("https://www.googleapis.com/youtube/v3/channels");
  channelUrl.searchParams.set("part", "contentDetails");
  channelUrl.searchParams.set("forHandle", stripHandlePrefix(channel.handle));
  channelUrl.searchParams.set("key", apiKey);

  const channelRes = await fetcher(channelUrl.toString());
  if (!channelRes.ok) {
    throw new Error(
      `YouTube Data API channels request failed for ${channel.handle} (HTTP ${channelRes.status})`,
    );
  }

  const channelJson = (await channelRes.json()) as {
    items?: Array<{ id?: string }>;
  };
  const resolvedId = channelJson.items?.[0]?.id?.trim() ?? "";
  if (CHANNEL_ID_REGEX.test(resolvedId)) {
    channelId = resolvedId;
  }

  const playlistId = getPlaylistIdForVideoType(channelId, channel.videoType);
  const shortsIdSet =
    channel.videoType === "shorts"
      ? null
      : await fetchShortsIdSetFromApi(apiKey, channelId, fetcher);

  const collected: YouTubeShort[] = [];
  let nextPageToken = "";

  for (let page = 0; page < 4; page++) {
    const playlistUrl = new URL("https://www.googleapis.com/youtube/v3/playlistItems");
    playlistUrl.searchParams.set("part", "snippet");
    playlistUrl.searchParams.set("playlistId", playlistId);
    playlistUrl.searchParams.set("maxResults", "50");
    playlistUrl.searchParams.set("key", apiKey);
    if (nextPageToken) {
      playlistUrl.searchParams.set("pageToken", nextPageToken);
    }

    const res = await fetcher(playlistUrl.toString());
    if (!res.ok) {
      throw new Error(
        `YouTube Data API playlistItems request failed for ${channel.handle} (HTTP ${res.status})`,
      );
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
      if (normalized && Date.parse(normalized) < cutoffMs) {
        reachedBeforeCutoff = true;
        continue;
      }

      if (channel.videoType === "longform" && shortsIdSet?.has(videoId)) {
        continue;
      }

      const format: VideoFormat =
        channel.videoType === "shorts"
          ? "shorts"
          : channel.videoType === "longform"
            ? "longform"
            : shortsIdSet?.has(videoId)
              ? "shorts"
              : "longform";

      collected.push(createShortItem(videoId, title, publishedAt, channel, format));
    }

    if (!data.nextPageToken || reachedBeforeCutoff) {
      break;
    }
    nextPageToken = data.nextPageToken;
  }

  return filterAndSortShorts(collected, channel.cutoffDate);
}

/**
 * Fetch videos across all allowlisted YOUTUBE_CHANNELS from YouTube Data API v3 on the server.
 */
export async function fetchPodswishShortsFromYouTubeApiServer(
  apiKey: string,
  options?: {
    channels?: readonly YouTubeChannelConfig[];
    fetchImpl?: typeof fetch;
  },
): Promise<YouTubeShort[]> {
  const fetcher = options?.fetchImpl ?? fetch;
  const channels = options?.channels ?? YOUTUBE_CHANNELS;
  const perChannelResults = await Promise.all(
    channels.map((channel) => fetchSingleChannelFromApi(apiKey, channel, fetcher)),
  );
  return deduplicateAndSortVideos(perChannelResults.flat());
}

/**
 * Fetch Atom XML feeds across all allowlisted YOUTUBE_CHANNELS on the server.
 */
export async function fetchPodswishShortsFromRssServer(options?: {
  channels?: readonly YouTubeChannelConfig[];
  fetchImpl?: typeof fetch;
}): Promise<YouTubeShort[]> {
  const fetcher = options?.fetchImpl ?? fetch;
  const channels = options?.channels ?? YOUTUBE_CHANNELS;

  const perChannelResults = await Promise.all(
    channels.map(async (channel) => {
      const playlistId = getPlaylistIdForVideoType(channel.channelId, channel.videoType);
      const feedUrl = new URL("https://www.youtube.com/feeds/videos.xml");
      feedUrl.searchParams.set("playlist_id", playlistId);

      const res = await fetcher(feedUrl.toString(), {
        headers: { Accept: "application/atom+xml, application/xml, text/xml" },
      });
      if (!res.ok) {
        throw new Error(`YouTube RSS request failed for ${channel.handle} (HTTP ${res.status})`);
      }

      const xml = await res.text();
      return parseYouTubeShortsAtomXml(xml, channel);
    }),
  );

  return deduplicateAndSortVideos(perChannelResults.flat());
}

/**
 * Resolve YouTube videos payload on the server with short in-memory caching and graceful fallback.
 */
export async function getPodswishShortsPayload(options?: {
  forceRefresh?: boolean;
  runtimeEnv?: unknown;
  channels?: readonly YouTubeChannelConfig[];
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
  const channels = options?.channels ?? resolveConfiguredChannels(options?.runtimeEnv);
  let apiFailureReason = "";

  if (apiKey) {
    try {
      const apiItems = await fetchPodswishShortsFromYouTubeApiServer(apiKey, {
        channels,
        fetchImpl: options?.fetchImpl,
      });

      if (apiItems.length > 0) {
        const entry: ServerCacheEntry = {
          items: apiItems,
          source: "youtube-api-v3",
          fetchedAt: now,
          statusMessage: `[YouTube Sync] Loaded ${apiItems.length} videos across ${channels.length} channel(s) via YouTube Data API v3 (server-side secret).`,
        };
        serverCache = entry;
        console.info(entry.statusMessage);
        return { ...entry, cached: false };
      }
      apiFailureReason = "YouTube Data API v3 returned 0 videos after configured cutoff dates.";
    } catch (error) {
      apiFailureReason =
        error instanceof Error ? error.message : "YouTube Data API v3 request failed.";
      console.warn(`[YouTube Sync] ${apiFailureReason} Falling back to YouTube RSS feed.`);
    }
  }

  try {
    const rssItems = await fetchPodswishShortsFromRssServer({
      channels,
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
        statusMessage: `[YouTube Sync] ${prefix} — synced ${rssItems.length} videos via server-side RSS fallback.`,
      };
      serverCache = entry;
      console.info(entry.statusMessage);
      return { ...entry, cached: false };
    }
  } catch (error) {
    const rssErr = error instanceof Error ? error.message : "RSS feed fetch failed.";
    console.warn(
      `[YouTube Sync] Server RSS fallback unavailable (${rssErr}). Using local fallback.`,
    );
  }

  const fallbackReason = apiKey
    ? "Live YouTube API and RSS requests failed"
    : "YOUTUBE_API_KEY is not injected yet and live RSS is unreachable";
  const fallbackEntry: ServerCacheEntry = {
    items: FALLBACK_PODSWISH_SHORTS,
    source: "local-fallback",
    fetchedAt: now,
    statusMessage: `[YouTube Sync] ${fallbackReason} — serving ${FALLBACK_PODSWISH_SHORTS.length} verified fallback videos.`,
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
