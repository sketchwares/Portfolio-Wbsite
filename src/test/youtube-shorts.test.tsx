import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PodcastShortsShowcase } from "@/components/PodcastShortsShowcase";
import {
  DEFAULT_YOUTUBE_CHANNEL_ID,
  FALLBACK_PODSWISH_SHORTS,
  fetchShortsViaRss,
  filterAndSortShorts,
  getYouTubeEmbedUrl,
  PODCAST_MOTION_CATEGORY,
  PODSWISH_SHORTS_API_PATH,
  SHORTS_CACHE_KEY,
  syncPodswishShorts,
  toShortsPlaylistId,
  type YouTubeShort,
} from "@/lib/youtube-shorts";
import { PortfolioPage } from "@/routes/index";
import {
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

describe("Server-side /api/podswish-shorts endpoint", () => {
  it("reads process.env.YOUTUBE_API_KEY, resolves @podswish -> UUSH, filters >= 2026-12-02, caches, and never leaks secret", async () => {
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

describe("Client YouTube Shorts sync & localStorage cache (@podswish)", () => {
  it("converts UC channel ID to UUSH Shorts-only playlist ID", () => {
    expect(toShortsPlaylistId(DEFAULT_YOUTUBE_CHANNEL_ID)).toBe("UUSHu0tsTa0GovfEdNbpKikyQQ");
    expect(toShortsPlaylistId("UC1234567890123456789012")).toBe("UUSH1234567890123456789012");
  });

  it("enforces Dec 2, 2026 cutoff, validates IDs, deduplicates, and sorts newest first", () => {
    const raw: YouTubeShort[] = [
      {
        id: "oldShort111",
        title: "Old Short before cutoff",
        publishedAt: "2026-12-01T23:59:59Z",
        thumbnailUrl: "",
        fallbackThumbnailUrl: "",
        category: PODCAST_MOTION_CATEGORY,
        channelHandle: "@podswish",
      },
      {
        id: "0ypnU0Sh4oY",
        title: "Dec 13 Short",
        publishedAt: "2026-12-13T23:40:15Z",
        thumbnailUrl: "",
        fallbackThumbnailUrl: "",
        category: PODCAST_MOTION_CATEGORY,
        channelHandle: "@podswish",
      },
      {
        id: "Oelxf1jF4oU",
        title: "Dec 14 Newest Short",
        publishedAt: "2026-12-14T23:00:22Z",
        thumbnailUrl: "",
        fallbackThumbnailUrl: "",
        category: PODCAST_MOTION_CATEGORY,
        channelHandle: "@podswish",
      },
      {
        id: "bad-id!",
        title: "Invalid ID",
        publishedAt: "2026-12-15T00:00:00Z",
        thumbnailUrl: "",
        fallbackThumbnailUrl: "",
        category: PODCAST_MOTION_CATEGORY,
        channelHandle: "@podswish",
      },
    ];

    const filtered = filterAndSortShorts(raw);
    expect(filtered.map((item) => item.id)).toEqual(["Oelxf1jF4oU", "0ypnU0Sh4oY"]);
    expect(filtered[0].category).toBe(PODCAST_MOTION_CATEGORY);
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
          statusMessage: "[PodSwish Sync] Loaded 1 Shorts via YouTube Data API v3.",
          items: [
            {
              id: "ServerVid01",
              title: "Synced via Secure Server Endpoint",
              publishedAt: "2026-12-15T14:00:00Z",
              thumbnailUrl: "https://i.ytimg.com/vi/ServerVid01/oar2.jpg",
              fallbackThumbnailUrl: "https://i.ytimg.com/vi/ServerVid01/hqdefault.jpg",
              category: PODCAST_MOTION_CATEGORY,
              channelHandle: "@podswish",
            },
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

describe("Podcast with Motion Graphics portfolio UI & inline 9:16 playback", () => {
  it("defaults to Podcast with Motion Graphics on initial load and plays Shorts inline via youtube-nocookie", () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Offline test"));
    const { container } = render(<PortfolioPage />);
    const portfolio = container.querySelector("#portfolio") as HTMLElement | null;
    expect(portfolio).not.toBeNull();

    const scoped = within(portfolio!);
    const defaultTab = scoped.getByRole("tab", { name: PODCAST_MOTION_CATEGORY });
    expect(defaultTab).toHaveAttribute("aria-selected", "true");

    const cards = scoped.getAllByTestId("youtube-short-card");
    expect(cards.length).toBeGreaterThan(0);

    const firstFrame = scoped.getAllByTestId("youtube-short-frame")[0];
    expect(firstFrame.className).toContain("aspect-[9/16]");

    const newestShort = FALLBACK_PODSWISH_SHORTS[0];
    const playButton = scoped.getByRole("button", { name: `Play ${newestShort.title}` });
    fireEvent.click(playButton);

    const iframe = portfolio!.querySelector("iframe");
    expect(iframe).not.toBeNull();
    expect(iframe?.getAttribute("src")).toBe(getYouTubeEmbedUrl(newestShort.id));
    expect(iframe?.getAttribute("src")).toContain("https://www.youtube-nocookie.com/embed/");
    expect(iframe?.getAttribute("src")).toContain("autoplay=1");
  });

  it("renders a friendly 9:16 loading skeleton when loading with no items yet", () => {
    render(
      <PodcastShortsShowcase shorts={[]} isLoading={true} isSyncing={true} onRefresh={() => {}} />,
    );

    expect(screen.getByTestId("youtube-shorts-skeleton")).toBeInTheDocument();
  });
});
