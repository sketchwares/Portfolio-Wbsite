import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PodcastShortsShowcase } from "@/components/PodcastShortsShowcase";
import {
  createShortItem,
  DEFAULT_YOUTUBE_CHANNEL_ID,
  FALLBACK_PODSWISH_SHORTS,
  fetchShortsViaRss,
  filterAndSortShorts,
  getPlaylistIdForVideoType,
  getYouTubeEmbedUrl,
  MOTION_GRAPHICS_CATEGORY,
  PODCAST_CATEGORY,
  PODSWISH_SHORTS_API_PATH,
  SHORTS_CACHE_KEY,
  syncPodswishShorts,
  toShortsPlaylistId,
  toUploadsPlaylistId,
  YOUTUBE_CHANNELS,
  type YouTubeChannelConfig,
  type YouTubeShort,
} from "@/lib/youtube-shorts";
import { PortfolioPage } from "@/routes/index";
import {
  getPodswishShortsPayload,
  handlePodswishShortsRequest,
  parseYouTubeShortsAtomXml,
  resetPodswishServerCache,
} from "@/server/podswish-shorts";

class MockObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

const originalYouTubeApiKey = process.env.YOUTUBE_API_KEY;

beforeEach(() => {
  window.localStorage.clear();
  resetPodswishServerCache();
  delete process.env.YOUTUBE_API_KEY;
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  (globalThis as unknown as { IntersectionObserver: typeof MockObserver }).IntersectionObserver =
    MockObserver;
  (globalThis as unknown as { ResizeObserver: typeof MockObserver }).ResizeObserver = MockObserver;
  Object.defineProperty(HTMLMediaElement.prototype, "play", {
    configurable: true,
    value: vi.fn().mockResolvedValue(undefined),
  });
  Object.defineProperty(HTMLMediaElement.prototype, "pause", {
    configurable: true,
    value: vi.fn(),
  });
});

afterEach(() => {
  if (originalYouTubeApiKey === undefined) {
    delete process.env.YOUTUBE_API_KEY;
  } else {
    process.env.YOUTUBE_API_KEY = originalYouTubeApiKey;
  }
  resetPodswishServerCache();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe("Server-side /api/podswish-shorts multi-channel & videoType endpoint", () => {
  it("reads process.env.YOUTUBE_API_KEY, resolves @podswish -> UUSH, tags Podcast + Motion Graphics, caches, and never leaks secret", async () => {
    process.env.YOUTUBE_API_KEY = "super-secret-server-key-do-not-leak";

    const mockFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/channels?") && url.includes("forHandle=podswish")) {
        expect(url).toContain("key=super-secret-server-key-do-not-leak");
        return new Response(JSON.stringify({ items: [{ id: "UCu0tsTa0GovfEdNbpKikyQQ" }] }), {
          status: 200,
        });
      }
      if (
        url.includes("/playlistItems?") &&
        url.includes("playlistId=UUSHu0tsTa0GovfEdNbpKikyQQ")
      ) {
        return new Response(
          JSON.stringify({
            items: [
              {
                snippet: {
                  title: "Brand New Upload Dec 15",
                  publishedAt: "2026-12-15T12:00:00Z",
                  resourceId: { videoId: "NewVid12345" },
                },
              },
              {
                snippet: {
                  title: "Excluded Pre-Cutoff Short",
                  publishedAt: "2026-12-01T23:59:59Z",
                  resourceId: { videoId: "OldVid12345" },
                },
              },
            ],
          }),
          { status: 200 },
        );
      }
      return new Response("Not Found", { status: 404 });
    });

    const req = new Request("http://localhost:3000/api/podswish-shorts");
    const res = await handlePodswishShortsRequest(
      req,
      undefined,
      mockFetch as unknown as typeof fetch,
    );

    expect(res.status).toBe(200);
    const bodyText = await res.text();
    expect(bodyText).not.toContain("super-secret-server-key-do-not-leak");

    const data = JSON.parse(bodyText);
    expect(data.source).toBe("youtube-api-v3");
    expect(data.cached).toBe(false);
    expect(data.items).toHaveLength(1);
    expect(data.items[0].id).toBe("NewVid12345");
    expect(data.items[0].categories).toEqual([PODCAST_CATEGORY, MOTION_GRAPHICS_CATEGORY]);
    expect(data.items[0].videoFormat).toBe("shorts");
    expect(data.items[0].channelKey).toBe("podswish");

    // Subsequent request hits short server-side cache without calling YouTube again
    const cachedRes = await handlePodswishShortsRequest(
      req,
      undefined,
      vi.fn() as unknown as typeof fetch,
    );
    const cachedData = await cachedRes.json();
    expect(cachedData.cached).toBe(true);
    expect(cachedData.items[0].id).toBe("NewVid12345");
  });

  it("syncs multiple channels with shorts (UUSH) and longform (UU) playlists cleanly", async () => {
    const twoChannels: YouTubeChannelConfig[] = [
      YOUTUBE_CHANNELS[0],
      {
        id: "motionstudio",
        name: "Motion Studio",
        handle: "@motionstudio",
        channelId: "UC9999999999999999999999",
        categories: [MOTION_GRAPHICS_CATEGORY],
        videoType: "longform",
        cutoffDate: "2026-12-02T00:00:00Z",
      },
    ];

    const mockFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("playlist_id=UUSHu0tsTa0GovfEdNbpKikyQQ")) {
        return new Response(
          `<feed><entry><yt:videoId>PodVid00001</yt:videoId><title>PodSwish Edit</title><link rel="alternate" href="https://www.youtube.com/shorts/PodVid00001"/><published>2026-12-10T10:00:00Z</published></entry></feed>`,
          { status: 200 },
        );
      }
      if (url.includes("playlist_id=UU9999999999999999999999")) {
        return new Response(
          `<feed>
            <entry><yt:videoId>LongVid0002</yt:videoId><title>Motion Reel Breakdown</title><link rel="alternate" href="https://www.youtube.com/watch?v=LongVid0002"/><published>2026-12-15T15:00:00Z</published></entry>
            <entry><yt:videoId>SkipShort03</yt:videoId><title>Short Excluded From Longform Channel</title><link rel="alternate" href="https://www.youtube.com/shorts/SkipShort03"/><published>2026-12-15T14:00:00Z</published></entry>
          </feed>`,
          { status: 200 },
        );
      }
      return new Response("Not Found", { status: 404 });
    });

    const payload = await getPodswishShortsPayload({
      forceRefresh: true,
      channels: twoChannels,
      fetchImpl: mockFetch as unknown as typeof fetch,
    });

    expect(payload.source).toBe("youtube-rss");
    expect(payload.items.map((item) => item.id)).toEqual(["LongVid0002", "PodVid00001"]);
    expect(payload.items[0].videoFormat).toBe("longform");
    expect(payload.items[0].categories).toEqual([MOTION_GRAPHICS_CATEGORY]);
    expect(payload.items[1].videoFormat).toBe("shorts");
    expect(payload.items[1].categories).toEqual([PODCAST_CATEGORY, MOTION_GRAPHICS_CATEGORY]);
  });

  it("falls back gracefully to server-side Shorts Atom XML RSS when YOUTUBE_API_KEY is unset", async () => {
    const atomXml = `<?xml version="1.0" encoding="UTF-8"?>
      <feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns="http://www.w3.org/2005/Atom">
        <entry>
          <yt:videoId>Oelxf1jF4oU</yt:videoId>
          <title>Pat Bev &amp; Brandon Jennings</title>
          <link rel="alternate" href="https://www.youtube.com/shorts/Oelxf1jF4oU"/>
          <published>2026-12-14T23:00:22+00:00</published>
        </entry>
        <entry>
          <yt:videoId>LongForm999</yt:videoId>
          <title>Horizontal Video Excluded</title>
          <link rel="alternate" href="https://www.youtube.com/watch?v=LongForm999"/>
          <published>2026-12-14T20:00:00+00:00</published>
        </entry>
        <entry>
          <yt:videoId>OldShort999</yt:videoId>
          <title>Before Cutoff Excluded</title>
          <link rel="alternate" href="https://www.youtube.com/shorts/OldShort999"/>
          <published>2026-06-10T03:00:14+00:00</published>
        </entry>
      </feed>`;

    const parsed = parseYouTubeShortsAtomXml(atomXml);
    expect(parsed).toHaveLength(1);
    expect(parsed[0].id).toBe("Oelxf1jF4oU");
    expect(parsed[0].title).toBe("Pat Bev & Brandon Jennings");

    const mockFetch = vi.fn(async (input: RequestInfo | URL) => {
      expect(String(input)).toContain("playlist_id=UUSHu0tsTa0GovfEdNbpKikyQQ");
      return new Response(atomXml, { status: 200 });
    });

    const res = await handlePodswishShortsRequest(
      new Request("http://localhost:3000/api/podswish-shorts"),
      undefined,
      mockFetch as unknown as typeof fetch,
    );

    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data.source).toBe("youtube-rss");
    expect(data.statusMessage).toContain("YOUTUBE_API_KEY is not injected");
    expect(data.items).toHaveLength(1);
    expect(data.items[0].id).toBe("Oelxf1jF4oU");
  });

  it("rejects non-GET/HEAD requests with 405 Method Not Allowed", async () => {
    const res = await handlePodswishShortsRequest(
      new Request("http://localhost:3000/api/podswish-shorts", { method: "POST" }),
    );
    expect(res.status).toBe(405);
  });
});

describe("Client YouTube Shorts sync & playlist helpers", () => {
  it("converts UC channel ID to UUSH (shorts) and UU (longform/all) playlists", () => {
    expect(toShortsPlaylistId(DEFAULT_YOUTUBE_CHANNEL_ID)).toBe("UUSHu0tsTa0GovfEdNbpKikyQQ");
    expect(toUploadsPlaylistId(DEFAULT_YOUTUBE_CHANNEL_ID)).toBe("UUu0tsTa0GovfEdNbpKikyQQ");
    expect(getPlaylistIdForVideoType(DEFAULT_YOUTUBE_CHANNEL_ID, "shorts")).toBe(
      "UUSHu0tsTa0GovfEdNbpKikyQQ",
    );
    expect(getPlaylistIdForVideoType(DEFAULT_YOUTUBE_CHANNEL_ID, "longform")).toBe(
      "UUu0tsTa0GovfEdNbpKikyQQ",
    );
    expect(getPlaylistIdForVideoType(DEFAULT_YOUTUBE_CHANNEL_ID, "all")).toBe(
      "UUu0tsTa0GovfEdNbpKikyQQ",
    );
  });

  it("enforces Dec 2, 2026 cutoff, validates IDs, deduplicates while merging categories, and sorts newest first", () => {
    const raw: YouTubeShort[] = [
      {
        id: "oldShort111",
        title: "Old Short before cutoff",
        publishedAt: "2026-12-01T23:59:59Z",
        thumbnailUrl: "",
        fallbackThumbnailUrl: "",
        categories: [PODCAST_CATEGORY],
        videoFormat: "shorts",
        channelKey: "podswish",
        channelName: "PodSwish",
        channelHandle: "@podswish",
      },
      {
        id: "0ypnU0Sh4oY",
        title: "Dec 13 Short",
        publishedAt: "2026-12-13T23:40:15Z",
        thumbnailUrl: "",
        fallbackThumbnailUrl: "",
        categories: [PODCAST_CATEGORY],
        videoFormat: "shorts",
        channelKey: "podswish",
        channelName: "PodSwish",
        channelHandle: "@podswish",
      },
      {
        id: "0ypnU0Sh4oY",
        title: "Duplicate ID with extra category",
        publishedAt: "2026-12-13T23:40:15Z",
        thumbnailUrl: "",
        fallbackThumbnailUrl: "",
        categories: [MOTION_GRAPHICS_CATEGORY],
        videoFormat: "shorts",
        channelKey: "podswish",
        channelName: "PodSwish",
        channelHandle: "@podswish",
      },
      {
        id: "Oelxf1jF4oU",
        title: "Dec 14 Newest Short",
        publishedAt: "2026-12-14T23:00:22Z",
        thumbnailUrl: "",
        fallbackThumbnailUrl: "",
        categories: [PODCAST_CATEGORY, MOTION_GRAPHICS_CATEGORY],
        videoFormat: "shorts",
        channelKey: "podswish",
        channelName: "PodSwish",
        channelHandle: "@podswish",
      },
      {
        id: "bad-id!",
        title: "Invalid ID",
        publishedAt: "2026-12-15T00:00:00Z",
        thumbnailUrl: "",
        fallbackThumbnailUrl: "",
        categories: [PODCAST_CATEGORY],
        videoFormat: "shorts",
        channelKey: "podswish",
        channelName: "PodSwish",
        channelHandle: "@podswish",
      },
    ];

    const filtered = filterAndSortShorts(raw);
    expect(filtered.map((item) => item.id)).toEqual(["Oelxf1jF4oU", "0ypnU0Sh4oY"]);
    expect(filtered[1].categories).toEqual([PODCAST_CATEGORY, MOTION_GRAPHICS_CATEGORY]);
  });

  it("fetches from /api/podswish-shorts first, caches in localStorage, and supports forceRefresh", async () => {
    const mockFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      expect(url.startsWith(PODSWISH_SHORTS_API_PATH)).toBe(true);
      return new Response(
        JSON.stringify({
          source: "youtube-api-v3",
          cached: false,
          fetchedAt: Date.now(),
          statusMessage: "[YouTube Sync] Loaded 1 videos via YouTube Data API v3.",
          items: [
            createShortItem(
              "ServerVid01",
              "Synced via Secure Server Endpoint",
              "2026-12-15T14:00:00Z",
            ),
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    });

    const first = await syncPodswishShorts({ fetchImpl: mockFetch as unknown as typeof fetch });
    expect(first.source).toBe("youtube-api-v3");
    expect(first.items[0].id).toBe("ServerVid01");
    expect(window.localStorage.getItem(SHORTS_CACHE_KEY)).not.toBeNull();

    const second = await syncPodswishShorts({ fetchImpl: vi.fn() as unknown as typeof fetch });
    expect(second.source).toBe("cache");
    expect(second.items[0].id).toBe("ServerVid01");

    const refreshed = await syncPodswishShorts({
      forceRefresh: true,
      fetchImpl: mockFetch as unknown as typeof fetch,
    });
    expect(refreshed.source).toBe("youtube-api-v3");
    expect(mockFetch).toHaveBeenLastCalledWith(
      `${PODSWISH_SHORTS_API_PATH}?refresh=1`,
      expect.any(Object),
    );
  });

  it("falls back to client RSS when /api/podswish-shorts is unreachable, and to local fallback when offline", async () => {
    const rssFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.startsWith(PODSWISH_SHORTS_API_PATH)) {
        return new Response("Not Found", { status: 404 });
      }
      return new Response(
        JSON.stringify({
          status: "ok",
          items: [
            {
              guid: "yt:video:FreshShort1",
              link: "https://www.youtube.com/shorts/FreshShort1",
              title: "Newest Live Short from RSS",
              pubDate: "2026-12-15 10:00:00",
            },
            {
              guid: "yt:video:LongForm999",
              link: "https://www.youtube.com/watch?v=LongForm999",
              title: "Horizontal Long Form Excluded",
              pubDate: "2026-12-15 09:00:00",
            },
          ],
        }),
        { status: 200 },
      );
    });

    const rssItems = await fetchShortsViaRss({ fetchImpl: rssFetch as unknown as typeof fetch });
    expect(rssItems[0].id).toBe("FreshShort1");
    expect(rssItems.some((item) => item.id === "LongForm999")).toBe(false);

    const offlineResult = await syncPodswishShorts({
      forceRefresh: true,
      fetchImpl: vi.fn().mockRejectedValue(new Error("Offline")) as unknown as typeof fetch,
    });
    expect(offlineResult.source).toBe("local-fallback");
    expect(offlineResult.items.some((item) => item.id === "0ypnU0Sh4oY")).toBe(true);
  });
});

describe("Multi-category Portfolio tabs, Channel filter, and Deduplicated All view", () => {
  it("renders the exact 7 tabs in order, defaults to Podcast, shares @podswish videos with Motion Graphics, and deduplicates in All", () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Offline test"));
    const { container } = render(<PortfolioPage />);
    const portfolio = container.querySelector("#portfolio") as HTMLElement | null;
    expect(portfolio).not.toBeNull();

    const scoped = within(portfolio!);
    const tabs = scoped.getAllByRole("tab");
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      "Podcast",
      "Motion Graphics",
      "UGC & Short-Form Ads",
      "AI Video & Commercials",
      "Video Editing & Post-Production",
      "Static Ad Creatives",
      "All",
    ]);

    // Default active tab is "Podcast"
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");

    // YouTube Channel selector bar is visible even with 1 channel ([All Channels] [@podswish])
    const channelBar = scoped.getByTestId("youtube-channel-subfilters");
    expect(within(channelBar).getByRole("button", { name: "All Channels" })).toBeInTheDocument();
    expect(within(channelBar).getByRole("button", { name: /@podswish/i })).toBeInTheDocument();

    // Displays latest 8 Shorts by default and expands to all 13
    const podcastIds = scoped
      .getAllByTestId("youtube-short-card")
      .map((card) => card.getAttribute("data-video-id"));
    expect(podcastIds).toHaveLength(8);

    const toggleButton = scoped.getByTestId("toggle-all-shorts");
    expect(toggleButton).toHaveTextContent(`Show All ${FALLBACK_PODSWISH_SHORTS.length} Shorts`);
    fireEvent.click(toggleButton);
    expect(scoped.getAllByTestId("youtube-short-card")).toHaveLength(
      FALLBACK_PODSWISH_SHORTS.length,
    );
    expect(toggleButton).toHaveTextContent("Show Latest 8");

    // Switching to "Motion Graphics" shows the exact same @podswish synced videos via multi-category tagging
    fireEvent.click(scoped.getByRole("tab", { name: "Motion Graphics" }));
    const motionCards = scoped.getAllByTestId("youtube-short-card");
    expect(motionCards).toHaveLength(FALLBACK_PODSWISH_SHORTS.length);
    expect(motionCards[0].getAttribute("data-video-id")).toBe(podcastIds[0]);
    expect(scoped.getByTestId("youtube-channel-subfilters")).toBeInTheDocument();

    // Switching to "All" deduplicates by video ID so shared videos appear ONCE — never duplicated
    fireEvent.click(scoped.getByRole("tab", { name: "All" }));
    const allYouTubeIds = scoped
      .getAllByTestId("youtube-short-card")
      .map((card) => card.getAttribute("data-video-id"));
    expect(allYouTubeIds).toHaveLength(FALLBACK_PODSWISH_SHORTS.length);
    expect(new Set(allYouTubeIds).size).toBe(allYouTubeIds.length);

    // Inline playback stays inside the 9:16 card via youtube-nocookie
    const newestShort = FALLBACK_PODSWISH_SHORTS[0];
    fireEvent.click(scoped.getByRole("button", { name: `Play ${newestShort.title}` }));
    const iframe = portfolio!.querySelector("iframe");
    expect(iframe).not.toBeNull();
    expect(iframe?.getAttribute("src")).toBe(getYouTubeEmbedUrl(newestShort.id));
  });

  it("keeps all manual case study categories properly assigned and balanced", () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Offline test"));
    const { container } = render(<PortfolioPage />);
    const portfolio = container.querySelector("#portfolio") as HTMLElement;
    const scoped = within(portfolio);

    // UGC & Short-Form Ads: 4 vertical items
    fireEvent.click(scoped.getByRole("tab", { name: "UGC & Short-Form Ads" }));
    const ugcCards = scoped.getAllByTestId("portfolio-project-card");
    expect(ugcCards.map((c) => c.getAttribute("data-project-title"))).toEqual([
      "Short-Form Video Creative",
      "CAQ All-White Shoes UGC",
      "UGC Ads Collection",
      "Multi-Language UGC Ultimate Videos",
    ]);

    // AI Video & Commercials: 01 -> 02 -> 03 vertical + dedicated 16:9 horizontal row
    fireEvent.click(scoped.getByRole("tab", { name: "AI Video & Commercials" }));
    const aiVerticalCards = within(scoped.getByTestId("ai-vertical-grid")).getAllByTestId(
      "portfolio-project-card",
    );
    expect(aiVerticalCards.map((c) => c.getAttribute("data-project-title"))).toEqual([
      "AI Cinematic Ad 01 — Interrogation Concept",
      "AI Cinematic Ad 02 — Athletic Footwear Spec",
      "AI Cinematic Ad 03 — Apparel Brand Story",
    ]);
    expect(scoped.getByTestId("ai-horizontal-showcase").getAttribute("data-project-title")).toBe(
      "AI Lip-Sync Testimonials",
    );

    // Video Editing & Post-Production: 2 horizontal items
    fireEvent.click(scoped.getByRole("tab", { name: "Video Editing & Post-Production" }));
    const editingCards = scoped.getAllByTestId("portfolio-project-card");
    expect(editingCards.map((c) => c.getAttribute("data-project-title"))).toEqual([
      "Video Enhancement Reel",
      "One Roofing Short Ads",
    ]);

    // Static Ad Creatives: 2 static ad systems
    fireEvent.click(scoped.getByRole("tab", { name: "Static Ad Creatives" }));
    const staticCards = scoped.getAllByTestId("portfolio-project-card");
    expect(staticCards.map((c) => c.getAttribute("data-project-title"))).toEqual([
      "PRACTS Static Product Ads",
      "Localized Static Ad Creatives",
    ]);
  });

  it("supports multiple YouTube channels with automatic 9:16 vs 16:9 aspect-ratio matching and channel filtering", () => {
    const channels: YouTubeChannelConfig[] = [
      YOUTUBE_CHANNELS[0],
      {
        id: "secondchannel",
        name: "Motion Studio",
        handle: "@motionstudio",
        channelId: "UC9999999999999999999999",
        categories: [MOTION_GRAPHICS_CATEGORY],
        videoType: "longform",
        cutoffDate: "2026-12-02T00:00:00Z",
      },
    ];

    const multiVideos: YouTubeShort[] = [
      createShortItem(
        "PodShort001",
        "PodSwish Vertical Short",
        "2026-12-14T12:00:00Z",
        channels[0],
      ),
      createShortItem(
        "LongForm002",
        "Motion Graphics Showreel 16:9",
        "2026-12-15T12:00:00Z",
        channels[1],
        "longform",
      ),
    ];

    render(
      <PodcastShortsShowcase
        shorts={multiVideos}
        channels={channels}
        activeCategoryLabel={MOTION_GRAPHICS_CATEGORY}
        isLoading={false}
        isSyncing={false}
        onRefresh={() => {}}
      />,
    );

    const subfilters = screen.getByTestId("youtube-channel-subfilters");
    expect(within(subfilters).getByRole("button", { name: "All Channels" })).toBeInTheDocument();
    expect(within(subfilters).getByRole("button", { name: /@podswish/i })).toBeInTheDocument();
    expect(within(subfilters).getByRole("button", { name: /@motionstudio/i })).toBeInTheDocument();

    // Both 9:16 vertical and 16:9 horizontal grids render with matching native aspect ratios
    const verticalGrid = screen.getByTestId("youtube-vertical-grid");
    const horizontalGrid = screen.getByTestId("youtube-horizontal-grid");
    expect(within(verticalGrid).getByTestId("youtube-short-frame").className).toContain(
      "aspect-[9/16]",
    );
    expect(within(horizontalGrid).getByTestId("youtube-short-frame").className).toContain(
      "aspect-[16/9]",
    );

    // Filter to @motionstudio only
    fireEvent.click(within(subfilters).getByRole("button", { name: /@motionstudio/i }));
    expect(screen.getAllByTestId("youtube-short-card")).toHaveLength(1);
    expect(screen.getByText("Motion Graphics Showreel 16:9")).toBeInTheDocument();

    // Back to All Channels
    fireEvent.click(within(subfilters).getByRole("button", { name: "All Channels" }));
    expect(screen.getAllByTestId("youtube-short-card")).toHaveLength(2);
  });

  it("renders a friendly 9:16 loading skeleton when loading with no items yet", () => {
    render(
      <PodcastShortsShowcase shorts={[]} isLoading={true} isSyncing={true} onRefresh={() => {}} />,
    );

    expect(screen.getByTestId("youtube-shorts-skeleton")).toBeInTheDocument();
  });
});
