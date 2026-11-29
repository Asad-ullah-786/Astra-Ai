import { describe, expect, it } from "vitest";
import { isMobileBrowser } from "./deviceCapabilities.ts";

describe("device-specific browser controls", () => {
  it("recognizes common phone and tablet browser user agents", () => {
    expect(isMobileBrowser("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile"))
      .toBe(true);
    expect(isMobileBrowser("Mozilla/5.0 (Linux; Android 15; Pixel 9) Mobile"))
      .toBe(true);
    expect(isMobileBrowser("Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X)"))
      .toBe(true);
  });

  it("keeps desktop browser user agents eligible for companion actions", () => {
    expect(isMobileBrowser("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130"))
      .toBe(false);
  });
});
