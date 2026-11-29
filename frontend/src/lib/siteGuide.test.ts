import { describe, expect, it } from "vitest";
import { createGuidePrompt, getGuidePage } from "./siteGuide.ts";

describe("site guide content", () => {
  it("provides context for the current page and links to related setup", () => {
    const page = getGuidePage("/automation");

    expect(page.title).toBe("Local Device & Automation");
    expect(page.links.some((link) => link.path === "/voice")).toBe(true);
  });

  it("keeps guide answers grounded in supported capabilities", () => {
    const prompt = createGuidePrompt("Can ASTRA control every app?", getGuidePage("/"));

    expect(prompt).toContain("running paired Windows companion");
    expect(prompt).toContain("do not claim remote control, arbitrary shell access");
    expect(prompt).toContain("visitor's language");
  });
});
