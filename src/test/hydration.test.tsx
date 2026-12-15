import { act } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { PortfolioPage } from "@/routes/index";

class MockObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

function setReducedMotion(matches: boolean) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: (query: string) => ({
      matches: matches && query.includes("prefers-reduced-motion"),
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => {},
    }),
  });
}

beforeAll(() => {
  (globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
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
  setReducedMotion(false);
});

describe("PortfolioPage SSR hydration and Before/After slider", () => {
  it("hydrates server-rendered HTML cleanly when prefers-reduced-motion is enabled", async () => {
    setReducedMotion(false);
    const serverHtml = renderToString(<PortfolioPage />);

    setReducedMotion(true);
    const container = document.createElement("div");
    container.innerHTML = serverHtml;
    document.body.appendChild(container);

    const errors: unknown[][] = [];
    const errorSpy = vi.spyOn(console, "error").mockImplementation((...args) => {
      errors.push(args);
    });

    let root: ReturnType<typeof hydrateRoot>;
    await act(async () => {
      root = hydrateRoot(container, <PortfolioPage />);
    });

    await act(async () => {
      root!.unmount();
    });

    errorSpy.mockRestore();
    container.remove();

    expect(errors).toEqual([]);
  });

  it("clips the full-bleed Before/After raw layer cleanly across preset split controls", () => {
    render(<PortfolioPage />);

    const rawLayer = screen.getByTestId("before-after-raw-layer");
    expect(rawLayer).toHaveStyle({ clipPath: "inset(0 50% 0 0)" });

    fireEvent.click(screen.getByRole("button", { name: "Show Raw (Before)" }));
    expect(rawLayer).toHaveStyle({ clipPath: "inset(0 0% 0 0)" });

    fireEvent.click(screen.getByRole("button", { name: "Final Creative (After)" }));
    expect(rawLayer).toHaveStyle({ clipPath: "inset(0 100% 0 0)" });

    fireEvent.click(screen.getByRole("button", { name: "50/50 Split" }));
    expect(rawLayer).toHaveStyle({ clipPath: "inset(0 50% 0 0)" });
  });

  it("renders custom local videos for motion categories and custom local images for static categories", () => {
    const { container } = render(<PortfolioPage />);
    const section = container.querySelector("#transformations") as HTMLElement | null;
    expect(section).not.toBeNull();
    const scoped = within(section!);

    // Default tab: UGC Video Ads (9:16 dual video)
    const ugcVideos = section!.querySelectorAll("video");
    expect(ugcVideos).toHaveLength(2);
    expect(ugcVideos[0].getAttribute("src")).toBe("/transformations/ugc-after.mp4");
    expect(ugcVideos[1].getAttribute("src")).toBe("/transformations/ugc-before.mp4");

    // Graphic Design tab (4:3 dual image)
    fireEvent.click(scoped.getByRole("button", { name: "Graphic Design" }));
    const graphicImgs = section!.querySelectorAll("img");
    expect(graphicImgs).toHaveLength(2);
    expect(graphicImgs[0].getAttribute("src")).toBe("/transformations/graphic-after.jpg");
    expect(graphicImgs[1].getAttribute("src")).toBe("/transformations/graphic-before.jpg");

    // Product Ad Creative tab (4:3 dual image)
    fireEvent.click(scoped.getByRole("button", { name: "Product Ad Creative" }));
    const productImgs = section!.querySelectorAll("img");
    expect(productImgs).toHaveLength(2);
    expect(productImgs[0].getAttribute("src")).toBe("/transformations/product-after.jpg");
    expect(productImgs[1].getAttribute("src")).toBe("/transformations/product-before.jpg");

    // Motion & Short-Form tab (9:16 dual video)
    fireEvent.click(scoped.getByRole("button", { name: "Motion & Short-Form" }));
    const motionVideos = section!.querySelectorAll("video");
    expect(motionVideos).toHaveLength(2);
    expect(motionVideos[0].getAttribute("src")).toBe("/transformations/motion-after.mp4");
    expect(motionVideos[1].getAttribute("src")).toBe("/transformations/motion-before.mp4");
  });
});
