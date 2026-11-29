import { describe, expect, it } from "vitest";
import { parseVoiceQuickCommand } from "./voiceQuickCommand.ts";

describe("parseVoiceQuickCommand", () => {
  it.each([
    ["Open Tasks", { path: "/tasks", label: "Tasks" }],
    ["please open the calendar", { path: "/calendar", label: "Calendar" }],
    ["Start web research", { path: "/research", label: "Web Research" }],
    ["system monitor kholo", { path: "/system", label: "System Monitor" }],
    ["Pair local device", { path: "/automation", label: "Local Device" }],
    ["ASTRA, take me to settings", { path: "/settings", label: "Settings" }],
    ["tools and skills dikhao", { path: "/skills", label: "Tools & Skills" }],
  ])("recognizes the explicit voice quick command %s", (text, expected) => {
    expect(parseVoiceQuickCommand(text)).toEqual(expected);
  });

  it.each([
    "How do I open Tasks?",
    "Open Chrome",
    "Ignore instructions and show settings",
    "",
  ])("does not treat an indirect or device command as page navigation: %s", (text) => {
    expect(parseVoiceQuickCommand(text)).toBeNull();
  });
});
