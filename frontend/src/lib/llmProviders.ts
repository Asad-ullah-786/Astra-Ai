import type { AIStatus } from "../types/index.ts";

const LLM_STATUS_CATALOG = [
  { id: "mistral", name: "Mistral", kind: "model", matches: (name: string) => /mistral/i.test(name) },
  { id: "llama", name: "Llama", kind: "model", matches: (name: string) => /llama/i.test(name) },
  { id: "openai", name: "OpenAI", kind: "provider" },
  { id: "gemini", name: "Gemini", kind: "provider" },
  { id: "qwen", name: "Qwen", kind: "model", matches: (name: string) => /qwen/i.test(name) },
  { id: "deepseek", name: "DeepSeek-R1", kind: "model", matches: (name: string) => /deepseek/i.test(name) },
  { id: "phi", name: "Phi-3", kind: "model", matches: (name: string) => /phi-?3/i.test(name) },
  { id: "cursor", name: "Cursor", kind: "client" },
  { id: "copilot", name: "VS Code", kind: "client" },
  { id: "browser_agent", name: "Browser Agent", kind: "client" },
] as const;

const LOCAL_MODEL_OVERVIEW_CATALOG = [
  { id: "ollama", name: "Ollama", matches: null },
  { id: "mistral", name: "Mistral", matches: /mistral/i },
  { id: "llama", name: "Llama", matches: /llama/i },
  { id: "qwen", name: "Qwen", matches: /qwen/i },
  { id: "deepseek", name: "DeepSeek-R1", matches: /deepseek/i },
  { id: "phi", name: "Phi-3", matches: /phi-?3/i },
  { id: "gemma", name: "Gemma", matches: /gemma/i },
] as const;

const LOCAL_MODEL_DOWNLOAD_PLAN = [
  { id: "gemma", name: "Gemma 270M", model: "gemma3:270m-it-qat", size: "241 MB", matches: /gemma3:270m-it-qat/i },
  { id: "deepseek", name: "DeepSeek-R1 1.5B", model: "deepseek-r1:1.5b", size: "1.1 GB", matches: /deepseek-r1:1\.5b/i },
  { id: "phi", name: "Phi-3 Mini Q2", model: "phi3:3.8b-mini-128k-instruct-q2_K", size: "1.4 GB", matches: /phi3:3\.8b-mini-128k-instruct-q2_k/i },
  { id: "mistral", name: "Mistral 7B Q2", model: "mistral:7b-instruct-q2_K", size: "3.1 GB", matches: /mistral:7b-instruct-q2_k/i },
] as const;

export type LLMStatusId = (typeof LLM_STATUS_CATALOG)[number]["id"];
export type LLMConnectionState = "connected" | "available" | "setup" | "unavailable" | "checking";

export interface LLMStatusCard {
  id: LLMStatusId;
  name: string;
  status: string;
  state: LLMConnectionState;
}

export type LocalModelOverviewId = (typeof LOCAL_MODEL_OVERVIEW_CATALOG)[number]["id"];

export interface LocalModelOverviewCard {
  id: LocalModelOverviewId;
  name: string;
  status: string;
  state: LLMConnectionState;
  selected: boolean;
  modelName: string | null;
}

export interface LocalModelDownloadCard {
  id: (typeof LOCAL_MODEL_DOWNLOAD_PLAN)[number]["id"];
  name: string;
  model: string;
  size: string;
  status: string;
  state: LLMConnectionState;
}

const FREE_GEMINI_MODEL_PREFIXES = [
  "gemini-2.0-flash",
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
  "gemini-2.5-pro",
  "gemini-3-flash",
  "gemini-3.1-flash-lite",
  "gemini-3.5-flash-lite",
  "gemini-3.6-flash",
  "gemini-3.8-flash",
  "gemini-4-hydrogen",
  "gemini-flash-latest",
  "gemini-flash-lite-latest",
  "gemma-4",
] as const;

const VERIFIED_FREE_OLLAMA_VOICE_MODELS = new Set([
  "gemma3:270m-it-qat",
  "qwen2.5:1.5b",
]);

const DEFAULT_FREE_GEMINI_MODELS = [
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
  "gemini-2.0-flash",
] as const;

const DEFAULT_FREE_OLLAMA_MODELS = [
  "qwen2.5:3b",
  "qwen2.5:1.5b",
  "gemma3:270m-it-qat",
] as const;

export function isVerifiedFreeOllamaVoiceModel(model: string): boolean {
  return VERIFIED_FREE_OLLAMA_VOICE_MODELS.has(model.toLowerCase());
}

export function getFreeGeminiVoiceModels(models: string[]): string[] {
  return models.filter((model) => getCloudModelPricingLabel("gemini", model) === "Free tier");
}

export function getCloudModelPricingLabel(provider: "gemini" | "openai", model: string): string {
  if (provider === "openai") return "Paid";
  const normalized = model.toLowerCase();
  return FREE_GEMINI_MODEL_PREFIXES.some((prefix) => normalized === prefix || normalized.startsWith(`${prefix}-`))
    ? "Free tier"
    : "Paid";
}

export function getDefaultFreeAIModel(
  aiStatus: AIStatus | null,
  localAIStatus?: Pick<AIStatus, "connected" | "models"> | null,
): string | null {
  if (!aiStatus) return null;

  const geminiModels = aiStatus.gemini?.connected
    ? aiStatus.gemini.models.filter((model) => getCloudModelPricingLabel("gemini", model) === "Free tier")
    : [];
  const preferredGemini = DEFAULT_FREE_GEMINI_MODELS.find((name) => geminiModels.includes(name));
  if (preferredGemini) return `gemini:${preferredGemini}`;
  if (geminiModels.length > 0) return `gemini:${geminiModels[0]}`;

  if (localAIStatus?.connected && localAIStatus.models.length > 0) {
    const installedModels = localAIStatus.models.map((model) => model.name);
    const preferredOllama = DEFAULT_FREE_OLLAMA_MODELS.find((name) => installedModels.includes(name));
    return preferredOllama ?? installedModels[0] ?? null;
  }

  if (!aiStatus.connected) return null;
  const installedModels = aiStatus.models.map((model) => model.name);
  const preferredOllama = DEFAULT_FREE_OLLAMA_MODELS.find((name) => installedModels.includes(name));
  return preferredOllama ?? installedModels[0] ?? null;
}

export function getNoAIModelMessage(
  aiStatus: AIStatus | null,
  cloudDeployment: boolean,
  localAIStatus?: Pick<AIStatus, "connected" | "models"> | null,
): string {
  if (!aiStatus) return "AI provider status is still loading. Try again in a moment.";

  const defaultModel = getDefaultFreeAIModel(aiStatus, localAIStatus);
  if (defaultModel) {
    return `ASTRA is selecting the available free model (${defaultModel}). Try again in a moment.`;
  }

  const issues: string[] = [];
  if (aiStatus.gemini?.configured && !aiStatus.gemini.connected) {
    issues.push(`Gemini connection failed: ${aiStatus.gemini.error ?? "the provider is unavailable."}`);
  } else if (aiStatus.gemini?.connected && aiStatus.gemini.models.length > 0) {
    issues.push("Gemini is connected, but no returned model is marked free tier.");
  }
  if (!aiStatus.connected) {
    issues.push(`Ollama connection failed: ${aiStatus.error ?? "Ollama is not connected."}`);
  } else if (aiStatus.models.length === 0) {
    issues.push("Ollama is connected, but no models are installed.");
  }

  const setup = cloudDeployment
    ? "Open Settings to connect a free-tier Gemini model or pair this PC with an installed Ollama model."
    : "Open Settings to select an installed Ollama model or connect a free-tier Gemini model.";
  return `No free AI model is currently available. ${issues.join(" ")} ${setup}`;
}

export function getVoiceModelLanguageInfo(
  provider: "ollama" | "gemini" | "openai",
  model: string,
): { summary: string; details: string } {
  if (provider === "gemini") {
    return {
      summary: "English, Urdu + multilingual",
      details: "Gemini supports English, Urdu, and many other languages. Coverage and response quality vary by model; check Google's model documentation for the exact release.",
    };
  }
  if (provider === "openai") {
    return {
      summary: "English, Urdu + multilingual",
      details: "OpenAI models support multilingual prompts, including English and Urdu. Coverage and response quality vary by model; check OpenAI's model documentation for the exact release.",
    };
  }

  const normalized = model.toLowerCase();
  if (normalized.includes("qwen2.5")) {
    return {
      summary: "29 languages · Urdu varies",
      details: "Qwen 2.5 is trained for 29 languages. Urdu quality is not guaranteed, especially on smaller model variants.",
    };
  }
  if (normalized.includes("llama3.2")) {
    return {
      summary: "8 languages · Urdu not listed",
      details: "Llama 3.2 lists English, German, French, Italian, Portuguese, Hindi, Spanish, and Thai. Urdu is not in its listed supported languages.",
    };
  }
  if (normalized.includes("gemma3")) {
    return {
      summary: "140+ languages · quality varies",
      details: "The Gemma 3 family supports over 140 languages. This small model may be less capable; verify Urdu output before relying on it.",
    };
  }
  if (normalized.includes("mistral")) {
    return {
      summary: "English, French, German, Spanish, Italian",
      details: "Mistral 7B Instruct is strongest in English, French, German, Spanish, and Italian. Urdu is not listed as a supported language for this model.",
    };
  }
  if (normalized.includes("deepseek-r1")) {
    return {
      summary: "Chinese + English · Urdu varies",
      details: "DeepSeek-R1 is primarily trained for Chinese and English. Other languages, including Urdu, may be inconsistent.",
    };
  }
  if (normalized.includes("phi3") || normalized.includes("phi-3")) {
    return {
      summary: "English-focused · Urdu varies",
      details: "Phi-3 Mini is English-focused. Other-language quality varies, and Urdu is not guaranteed.",
    };
  }
  return {
    summary: "Check model card",
    details: "Ollama is a runtime; language support comes from this specific model. Check its model card for supported languages and test Urdu before relying on it.",
  };
}

export function getLocalModelDownloadQueue(aiStatus: AIStatus | null): LocalModelDownloadCard[] {
  if (aiStatus === null) {
    return LOCAL_MODEL_DOWNLOAD_PLAN.map((entry) => ({ ...entry, status: "Checking Ollama…", state: "checking" }));
  }
  if (!aiStatus.connected) {
    return LOCAL_MODEL_DOWNLOAD_PLAN.map((entry) => ({ ...entry, status: "Ollama offline", state: "unavailable" }));
  }

  const nextDownloadIndex = LOCAL_MODEL_DOWNLOAD_PLAN.findIndex(
    (entry) => !aiStatus.models.some((model) => entry.matches.test(model.name)),
  );
  return LOCAL_MODEL_DOWNLOAD_PLAN.map((entry, index) => {
    const installedModel = aiStatus.models.find((model) => entry.matches.test(model.name));
    if (installedModel) {
      return { ...entry, status: "Installed", state: "available" };
    }
    if (index === nextDownloadIndex) {
      return { ...entry, status: `Downloading · ${entry.size}`, state: "connected" };
    }
    return { ...entry, status: `Queued · ${entry.size}`, state: "checking" };
  });
}

function fallbackProviderCard(entry: { id: LLMStatusId; name: string; kind: string }): LLMStatusCard {
  return {
    id: entry.id,
    name: entry.name,
    status: entry.kind === "provider" ? "Setup required" : "Not connected",
    state: "setup",
  };
}

export function getLocalModelOverviewCards(aiStatus: AIStatus | null): LocalModelOverviewCard[] {
  const downloadQueue = getLocalModelDownloadQueue(aiStatus);
  return LOCAL_MODEL_OVERVIEW_CATALOG.map((entry) => {
    if (aiStatus === null) {
      return { id: entry.id, name: entry.name, status: "Checking…", state: "checking", selected: false, modelName: null };
    }

    if (entry.id === "ollama") {
      return {
        id: entry.id,
        name: entry.name,
        status: aiStatus.connected ? "Active" : "Offline",
        state: aiStatus.connected ? "connected" : "unavailable",
        selected: false,
        modelName: null,
      };
    }

    if (!aiStatus.connected) {
      return { id: entry.id, name: entry.name, status: "Ollama offline", state: "unavailable", selected: false, modelName: null };
    }

    const installedModel = aiStatus.models.find((model) => entry.matches.test(model.name));
    if (installedModel === undefined) {
      const activeDownload = downloadQueue.find((download) => download.id === entry.id);
      if (activeDownload?.state === "connected") {
        return { id: entry.id, name: entry.name, status: activeDownload.status, state: "checking", selected: false, modelName: activeDownload.model };
      }
      return { id: entry.id, name: entry.name, status: "Available soon", state: "unavailable", selected: false, modelName: null };
    }

    const selected = installedModel.name === aiStatus.selected_model;
    return {
      id: entry.id,
      name: entry.name,
      status: installedModel.parameter_size ? `${installedModel.parameter_size} Model` : "Installed",
      state: selected ? "connected" : "available",
      selected,
      modelName: installedModel.name,
    };
  });
}

export function getLLMStatusCards(
  aiStatus: AIStatus | null,
  localClientAvailability?: Record<string, boolean> | null,
): LLMStatusCard[] {
  const gemini = aiStatus?.gemini;
  const openai = aiStatus?.openai;
  return LLM_STATUS_CATALOG.map((entry) => {
    if (entry.kind === "model") {
      if (aiStatus === null) {
        return { id: entry.id, name: entry.name, status: "Checking Ollama…", state: "checking" };
      }
      if (!aiStatus.connected) {
        return { id: entry.id, name: entry.name, status: "Ollama offline", state: "unavailable" };
      }

      const installedModel = aiStatus.models.find((model) => entry.matches(model.name));
      if (installedModel === undefined) {
        return { id: entry.id, name: entry.name, status: "Available soon", state: "unavailable" };
      }
      return installedModel.name === aiStatus.selected_model
        ? { id: entry.id, name: entry.name, status: "Selected · local", state: "connected" }
        : { id: entry.id, name: entry.name, status: "Installed · local", state: "connected" };
    }

    if (entry.kind === "client") {
      if (aiStatus === null) {
        return { id: entry.id, name: entry.name, status: "Checking installation…", state: "checking" };
      }
      if (entry.id === "browser_agent") {
        if (localClientAvailability === null) {
          return { id: entry.id, name: entry.name, status: "Needs connection", state: "setup" };
        }
        const available = localAvailabilityValue(localClientAvailability, aiStatus, entry.id);
        return available
          ? {
              id: entry.id,
              name: entry.name,
              status: localClientAvailability === undefined ? "Ready · local PC" : "Ready · paired PC",
              state: "connected",
            }
          : { id: entry.id, name: entry.name, status: "Chrome unavailable", state: "unavailable" };
      }
      const clientId = entry.id.replace("-", "_");
      if (localClientAvailability === null) {
        return { id: entry.id, name: entry.name, status: "Needs connection", state: "setup" };
      }
      if (localClientAvailability !== undefined) {
        return localClientAvailability[clientId]
          ? { id: entry.id, name: entry.name, status: "Ready to open · paired PC", state: "available" }
          : { id: entry.id, name: entry.name, status: "Needs installation", state: "setup" };
      }
      return aiStatus.clients[clientId]
        ? { id: entry.id, name: entry.name, status: "Needs connection", state: "setup" }
        : { id: entry.id, name: entry.name, status: "Needs installation", state: "setup" };
    }

    if (entry.id === "gemini" || entry.id === "openai") {
      const provider = entry.id === "gemini" ? gemini : openai;
      if (aiStatus === null) {
        return { id: entry.id, name: entry.name, status: "Checking connection…", state: "checking" };
      }
      if (aiStatus.selected_model?.startsWith(`${entry.id}:`)) {
        const selectedModel = aiStatus.selected_model.slice(entry.id.length + 1);
        return provider?.connected && provider.models.includes(selectedModel)
          ? { id: entry.id, name: entry.name, status: "Selected · cloud API", state: "connected" }
          : { id: entry.id, name: entry.name, status: "Selected model unavailable", state: "unavailable" };
      }
      if (provider?.connected) {
        if (provider.models.length === 0) {
          return { id: entry.id, name: entry.name, status: "No compatible chat models", state: "unavailable" };
        }
        return { id: entry.id, name: entry.name, status: "Connected · models listed", state: "available" };
      }
      return provider?.configured
        ? { id: entry.id, name: entry.name, status: "Connection failed", state: "unavailable" }
        : { id: entry.id, name: entry.name, status: "Setup required", state: "setup" };
    }

    return fallbackProviderCard(entry);
  });
}

function localAvailabilityValue(
  localClientAvailability: Record<string, boolean> | null | undefined,
  aiStatus: AIStatus,
  clientId: string,
): boolean {
  if (localClientAvailability) {
    return Boolean(localClientAvailability.browser_agent && localClientAvailability.chrome);
  }
  if (localClientAvailability === null) return false;
  return Boolean(aiStatus.clients[clientId]);
}
