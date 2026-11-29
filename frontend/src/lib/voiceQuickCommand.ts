export interface VoiceQuickCommand {
  path: string;
  label: string;
}

const QUICK_COMMANDS: Record<string, VoiceQuickCommand> = {
  "ai chat": { path: "/chat", label: "AI Chat" },
  chat: { path: "/chat", label: "AI Chat" },
  "voice assistant": { path: "/voice", label: "Voice Assistant" },
  voice: { path: "/voice", label: "Voice Assistant" },
  tasks: { path: "/tasks", label: "Tasks" },
  task: { path: "/tasks", label: "Tasks" },
  "task list": { path: "/tasks", label: "Tasks" },
  calendar: { path: "/calendar", label: "Calendar" },
  "web research": { path: "/research", label: "Web Research" },
  research: { path: "/research", label: "Web Research" },
  memory: { path: "/memory", label: "Memory" },
  "knowledge base": { path: "/knowledge", label: "Knowledge Base" },
  knowledge: { path: "/knowledge", label: "Knowledge Base" },
  agents: { path: "/agents", label: "Agents" },
  conversations: { path: "/conversations", label: "Conversations" },
  "system monitor": { path: "/system", label: "System Monitor" },
  system: { path: "/system", label: "System Monitor" },
  "tools and skills": { path: "/skills", label: "Tools & Skills" },
  skills: { path: "/skills", label: "Tools & Skills" },
  activity: { path: "/activity", label: "Activity" },
  settings: { path: "/settings", label: "Settings" },
  "local device": { path: "/automation", label: "Local Device" },
  automation: { path: "/automation", label: "Local Device" },
  dashboard: { path: "/", label: "Dashboard" },
  home: { path: "/", label: "Dashboard" },
};

const COMMAND_PREFIX = /^(?:(?:please|astra)[,]?\s+)?(?:open|show|view|start|launch|go to|navigate to|take me to|pair)\s+/i;
const COMMAND_SUFFIX = /\s+(?:kholo|khol do|khol dein|open karo|dikhao|dikha do|shuru karo)$/i;

export function parseVoiceQuickCommand(text: string): VoiceQuickCommand | null {
  const cleaned = text.trim().toLowerCase().replace(/[.!?؟]+$/u, "").replace(/\s+/g, " ");
  if (!cleaned) return null;

  const candidates = [
    cleaned,
    cleaned.replace(COMMAND_PREFIX, "").replace(/^the\s+/, ""),
    cleaned.replace(COMMAND_SUFFIX, ""),
  ];
  for (const candidate of candidates) {
    const command = QUICK_COMMANDS[candidate.trim()];
    if (command) return command;
  }
  return null;
}
