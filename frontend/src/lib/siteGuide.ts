export interface GuideLink {
  label: string;
  path: string;
}

export interface GuidePage {
  path: string;
  title: string;
  description: string;
  links: GuideLink[];
}

const GUIDE_PAGES: GuidePage[] = [
  {
    path: "/",
    title: "Command Center",
    description: "Your overview of ASTRA: assistant status, recent activity, tasks, connected providers, and supported quick actions.",
    links: [
      { label: "Talk to ASTRA", path: "/voice" },
      { label: "Ask AI", path: "/chat" },
      { label: "Pair a device", path: "/automation" },
    ],
  },
  {
    path: "/chat",
    title: "AI Core",
    description: "Ask your selected AI provider questions, continue conversations, and get help with the context you provide.",
    links: [
      { label: "Choose a model", path: "/settings" },
      { label: "Browse conversations", path: "/conversations" },
      { label: "Talk by voice", path: "/voice" },
    ],
  },
  {
    path: "/voice",
    title: "Voice Assistant",
    description: "Use push-to-talk, choose an available voice model, and speak direct ASTRA commands. Browser speech and microphone permissions may be required.",
    links: [
      { label: "Choose voice settings", path: "/settings" },
      { label: "Pair desktop apps", path: "/automation" },
      { label: "Open AI Chat", path: "/chat" },
    ],
  },
  {
    path: "/agents",
    title: "Agents",
    description: "Review ASTRA modules and integrations. Availability reflects detected or configured capabilities; it does not mean background agents run autonomously.",
    links: [
      { label: "Connect a device", path: "/automation" },
      { label: "Manage AI providers", path: "/settings" },
      { label: "Open AI Core", path: "/chat" },
    ],
  },
  {
    path: "/tasks",
    title: "Tasks",
    description: "Create and manage tasks, due dates, notes, reminders, and completion status.",
    links: [
      { label: "View calendar", path: "/calendar" },
      { label: "Open Command Center", path: "/" },
      { label: "Review activity", path: "/activity" },
    ],
  },
  {
    path: "/calendar",
    title: "Calendar",
    description: "See scheduled tasks by date. Calendar entries are backed by your saved tasks.",
    links: [
      { label: "Manage tasks", path: "/tasks" },
      { label: "Open Command Center", path: "/" },
      { label: "Review activity", path: "/activity" },
    ],
  },
  {
    path: "/memory",
    title: "Memory",
    description: "Save, review, and manage personal notes that can provide context to supported AI conversations.",
    links: [
      { label: "Explore knowledge", path: "/knowledge" },
      { label: "Ask AI", path: "/chat" },
      { label: "Privacy settings", path: "/settings" },
    ],
  },
  {
    path: "/conversations",
    title: "Conversations",
    description: "Find, reopen, or remove your saved AI conversations.",
    links: [
      { label: "Start chatting", path: "/chat" },
      { label: "Voice assistant", path: "/voice" },
      { label: "Review activity", path: "/activity" },
    ],
  },
  {
    path: "/knowledge",
    title: "Knowledge Base",
    description: "Search and review knowledge available to ASTRA from supported local sources.",
    links: [
      { label: "Manage memories", path: "/memory" },
      { label: "Ask AI", path: "/chat" },
      { label: "Explore skills", path: "/skills" },
    ],
  },
  {
    path: "/skills",
    title: "Tools & Skills",
    description: "Review the tools and supported capabilities available to this ASTRA setup.",
    links: [
      { label: "Check agents", path: "/agents" },
      { label: "Pair local device", path: "/automation" },
      { label: "Open settings", path: "/settings" },
    ],
  },
  {
    path: "/automation",
    title: "Local Device & Automation",
    description: "Pair the Windows companion to let ASTRA open only approved, detected desktop apps and public websites on this PC.",
    links: [
      { label: "See voice commands", path: "/voice" },
      { label: "Open Command Center", path: "/" },
      { label: "Review privacy settings", path: "/settings" },
    ],
  },
  {
    path: "/research",
    title: "Web Access",
    description: "Run user-requested web searches and review the returned sources.",
    links: [
      { label: "Ask AI", path: "/chat" },
      { label: "Review activity", path: "/activity" },
      { label: "Explore tools", path: "/skills" },
    ],
  },
  {
    path: "/system",
    title: "System Monitor",
    description: "Review system readings for the host ASTRA can currently access. Hosted-device metrics require a paired companion.",
    links: [
      { label: "Pair this PC", path: "/automation" },
      { label: "Open Command Center", path: "/" },
      { label: "Review activity", path: "/activity" },
    ],
  },
  {
    path: "/activity",
    title: "Activity",
    description: "Review recent actions and system events that ASTRA has recorded.",
    links: [
      { label: "Open Command Center", path: "/" },
      { label: "Browse conversations", path: "/conversations" },
      { label: "Manage tasks", path: "/tasks" },
    ],
  },
  {
    path: "/settings",
    title: "Settings",
    description: "Configure AI providers, select models, and review personal or device settings.",
    links: [
      { label: "Talk by voice", path: "/voice" },
      { label: "Pair a device", path: "/automation" },
      { label: "Open AI Core", path: "/chat" },
    ],
  },
];

export const SITE_GUIDE_TOPICS = [
  "What is ASTRA?",
  "Guide me through this page",
  "How do I use voice commands?",
  "How do I pair my PC?",
];

const GUIDE_QUICK_ANSWERS: Record<string, (page: GuidePage) => string> = {
  "what is astra?": () =>
    "ASTRA is your personal assistant workspace for AI chat, voice commands, tasks and calendar, saved conversations, memory, knowledge search, web research, and system monitoring. Some features need an AI provider or a paired Windows companion; desktop actions are limited to supported apps and websites.",
  "guide me through this page": (page) =>
    `You're on ${page.title}. ${page.description} Related pages: ${page.links.map((link) => link.label).join(", ")}.`,
  "how do i use voice commands?": () =>
    "Open Voice, choose an available voice model and language, then select CLICK HERE TO TALK and allow microphone access when asked. Say your command; ASTRA will process the recognized speech. Opening supported desktop apps also requires the Windows companion to be paired and running.",
  "how do i pair my pc?": () =>
    "Open Pair Local Device (Automation), download and extract the companion ZIP, then run install_companion.bat (Python 3.11 is required) and start_companion.bat. Copy the 8-character code from the companion window, allow local-network access if prompted, enter the code on the page, and select PAIR DEVICE within 5 minutes. Keep the companion running; each code works once.",
};

export function getGuideAnswer(question: string, page: GuidePage): string | undefined {
  const normalizedQuestion = question.trim().replace(/\s+/g, " ").toLowerCase();
  return GUIDE_QUICK_ANSWERS[normalizedQuestion]?.(page);
}

export function getGuidePage(pathname: string): GuidePage {
  return GUIDE_PAGES.find((page) => page.path === pathname) ?? GUIDE_PAGES[0]!;
}

export function createGuidePrompt(question: string, page: GuidePage): string {
  return `${question.trim()}

You are ASTRA's personal in-product guide. Explain the ASTRA website and help the visitor use its current features. The visitor is viewing ${page.title}: ${page.description}
Known capabilities: AI chat with configured providers; push-to-talk voice; tasks and calendar; saved conversations; personal memory and knowledge search; web research; system monitoring; app/module status; settings; and Windows companion pairing for approved, detected desktop apps and public websites.
Important limits: desktop actions require a running paired Windows companion; device and browser features require their relevant permissions; do not claim remote control, arbitrary shell access, autonomous background agents, or unsupported features.
Answer in the visitor's language, give concise steps and relevant ASTRA page names, and clearly state when something is unavailable or needs setup.`;
}
