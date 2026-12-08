import { describe, expect, it } from "vitest";

import { getMediaAspectRatio } from "@/lib/media-aspect-ratio";

describe("getMediaAspectRatio", () => {
  it.each([
    [1920, 1080, "16 / 9"],
    [1080, 1920, "9 / 16"],
    [1080, 1350, "4 / 5"],
    [1000, 1000, "1 / 1"],
  ])("reduces %i by %i to %s", (width, height, expected) => {
    expect(getMediaAspectRatio(width, height)).toBe(expected);
  });

  it("rejects missing or invalid media dimensions", () => {
    expect(getMediaAspectRatio(0, 1080)).toBeNull();
    expect(getMediaAspectRatio(Number.NaN, 1080)).toBeNull();
  });
});