import { describe, expect, it } from "vitest";
import { createGuidePrompt, getGuideAnswer, getGuidePage, SITE_GUIDE_TOPICS } from "./siteGuide.ts";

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

  it("has an instant predefined answer for every suggested question", () => {
    const page = getGuidePage("/automation");

    for (const topic of SITE_GUIDE_TOPICS) {
      expect(getGuideAnswer(topic, page), topic).toBeTruthy();
    }

    expect(getGuideAnswer("  GUIDE   ME THROUGH THIS PAGE ", page)).toContain(page.title);
  });

  it("returns no canned answer for a new custom question", () => {
    expect(getGuideAnswer("Can ASTRA remember my preferences?", getGuidePage("/"))).toBeUndefined();
  });
});
