import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowRight,
  Compass,
  LoaderCircle,
  RefreshCw,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { NavLink, useLocation } from "react-router";
import type { AIStreamEvent } from "../types/index.ts";
import { createGuidePrompt, getGuideAnswer, getGuidePage, SITE_GUIDE_TOPICS } from "../lib/siteGuide.ts";
import { hasPersonalProviderKey, streamCommand } from "../services/api.ts";
import { chatWithLocalAI, hasLocalDeviceSession } from "../services/device.ts";
import { useAstra } from "../hooks/useAstra.ts";
import { getNoAIModelMessage } from "../lib/llmProviders.ts";

interface GuideMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  modelContent?: string;
}

function GuideRobot({ className, isThinking = false, isOpen = false }: {
  className: string;
  isThinking?: boolean;
  isOpen?: boolean;
}) {
  return (
    <span
      className={`astra-guide-robot ${className} ${isThinking ? "is-thinking" : ""} ${isOpen ? "is-open" : ""}`}
      aria-hidden="true"
    >
      <span className="astra-guide-robot-antenna"><i /></span>
      <span className="astra-guide-robot-face">
        <i />
        <i />
      </span>
      <span className="astra-guide-robot-mouth" />
    </span>
  );
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : "The guide could not get a reply.";
}

function responseLanguage(): string | undefined {
  const language = navigator.language.split("-")[0]?.toLowerCase();
  return language && /^[a-z]{2,3}$/.test(language) ? language : undefined;
}

export function PersonalGuide() {
  const location = useLocation();
  const { aiStatus, health, localAIStatus, localSelectedModel, refreshAI, settings } = useAstra();
  const page = getGuidePage(location.pathname);
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<GuideMessage[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const messageListRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const messageSequenceRef = useRef(0);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    const list = messageListRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages, open]);

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  function startNewGuideConversation() {
    setMessages([]);
    setConversationId(null);
    setError("");
    setQuestion("");
    inputRef.current?.focus();
  }

  async function askGuide(rawQuestion: string, usePredefinedAnswer = false) {
    const text = rawQuestion.trim();
    if (!text || sending) return;

    const predefinedAnswer = usePredefinedAnswer ? getGuideAnswer(text, page) : undefined;
    messageSequenceRef.current += 1;
    const messageId = `guide-user-${messageSequenceRef.current}`;
    const replyId = `guide-reply-${messageSequenceRef.current}`;
    const prompt = createGuidePrompt(text, page);
    const userMessage: GuideMessage = {
      id: messageId,
      role: "user",
      content: text,
      modelContent: prompt,
    };
    const nextMessages = [...messages, userMessage];
    setMessages([
      ...nextMessages,
      { id: replyId, role: "assistant", content: predefinedAnswer ?? "" },
    ]);
    setQuestion("");
    setError("");
    if (predefinedAnswer !== undefined) return;

    setSending(true);

    try {
      if (
        health?.cloud_deployment &&
        localSelectedModel &&
        hasLocalDeviceSession() &&
        localAIStatus?.connected &&
        localAIStatus.models.some((model) => model.name === localSelectedModel)
      ) {
        const reply = await chatWithLocalAI(
          localSelectedModel,
          nextMessages
            .slice(-20)
            .map((message) => ({
              role: message.role,
              content: message.modelContent ?? message.content,
            })),
          responseLanguage(),
        );
        setMessages((current) =>
          current.map((message) =>
            message.id === replyId ? { ...message, content: reply.reply } : message,
          ),
        );
        return;
      }

      const personalProviderAvailable = hasPersonalProviderKey();
      if (
        health?.cloud_deployment &&
        localSelectedModel &&
        !personalProviderAvailable &&
        !aiStatus?.selected_model
      ) {
        if (!localAIStatus) {
          throw new Error("The paired PC Ollama status is still loading. Try again in a moment.");
        }
        throw new Error(`The paired PC Ollama model "${localSelectedModel}" is unavailable. Reconnect the ASTRA companion or select another model in Settings.`);
      }
      if (!personalProviderAvailable && !localSelectedModel && !aiStatus?.selected_model) {
        throw new Error(getNoAIModelMessage(aiStatus, Boolean(health?.cloud_deployment), localAIStatus));
      }

      let receivedMeta = false;
      let receivedDone = false;
      await streamCommand(prompt, conversationId, (event: AIStreamEvent) => {
        if (event.type === "meta" && event.conversation_id) {
          receivedMeta = true;
          setConversationId(event.conversation_id);
        } else if (event.type === "token" && event.content) {
          setMessages((current) =>
            current.map((message) =>
              message.id === replyId
                ? { ...message, content: message.content + event.content }
                : message,
            ),
          );
        } else if (event.type === "done" && event.assistant_message) {
          const assistantMessage = event.assistant_message;
          receivedDone = true;
          setMessages((current) =>
            current.map((message) =>
              message.id === replyId
                ? { ...message, content: assistantMessage.content }
                : message,
            ),
          );
        } else if (event.type === "model_fallback" && event.selected) {
          void refreshAI().catch((refreshError: unknown) => {
            setError(`ASTRA answered with ${event.model ?? "a fallback model"}, but its model status could not refresh: ${errorText(refreshError)}`);
          });
        } else if (event.type === "error") {
          throw new Error(event.message ?? "The AI guide could not complete its response.");
        }
      }, responseLanguage());
      if (!receivedMeta || !receivedDone) {
        throw new Error("The guide response ended before ASTRA completed it.");
      }
    } catch (caught) {
      const message = errorText(caught);
      setError(message);
      setMessages((current) =>
        current.map((entry) =>
          entry.id === replyId
            ? {
                ...entry,
                content: entry.content || message,
              }
            : entry,
        ),
      );
    } finally {
      setSending(false);
    }
  }

  function submitQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void askGuide(question);
  }

  return (
    <div className="astra-guide">
      {open ? (
        <section
          className="astra-guide-panel"
          id="astra-guide-dialog"
          role="dialog"
          aria-modal="false"
          aria-labelledby="astra-guide-title"
        >
          <header className="astra-guide-header">
            <GuideRobot className="astra-guide-avatar" isThinking={sending} />
            <div className="astra-guide-heading">
              <span>YOUR ASTRA ASSISTANT</span>
              <h2 id="astra-guide-title">Personal Guide</h2>
            </div>
            <button
              type="button"
              className="astra-guide-icon-button"
              aria-label="Start a new guide conversation"
              title="New conversation"
              onClick={startNewGuideConversation}
              disabled={sending}
            >
              <RefreshCw className="size-4" />
            </button>
            <button
              type="button"
              className="astra-guide-icon-button"
              aria-label="Close Personal Guide"
              onClick={() => setOpen(false)}
            >
              <X className="size-4" />
            </button>
          </header>

          <div className="astra-guide-page-context">
            <span><Compass className="size-3.5" /> YOU'RE HERE</span>
            <strong>{page.title}</strong>
            <p>{page.description}</p>
            <nav aria-label={`Related ${page.title} pages`}>
              {page.links.map((link) => (
                <NavLink key={link.path} to={link.path}>
                  {link.label}<ArrowRight className="size-3" />
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="astra-guide-messages" ref={messageListRef} aria-live="polite">
            {messages.length === 0 ? (
              <div className="astra-guide-welcome">
                <span>HELLO{settings?.user_display_name ? `, ${settings.user_display_name.toUpperCase()}` : ""}</span>
                <p>
                  I’m your ASTRA guide. Ask how a feature works, what this page does, or where to find something.
                  I’ll tailor guidance to the page you’re viewing.
                </p>
              </div>
            ) : messages.map((message) => (
              <article
                className={`astra-guide-message ${message.role === "user" ? "is-user" : "is-assistant"}`}
                key={message.id}
              >
                {message.role === "assistant" ? <Sparkles className="size-3.5" aria-hidden="true" /> : null}
                <p>{message.content || (sending && message.role === "assistant" ? "Thinking…" : "")}</p>
              </article>
            ))}
            {sending ? (
              <span className="astra-guide-thinking" role="status">
                <LoaderCircle className="size-3.5 animate-spin" /> ASTRA is preparing your guide…
              </span>
            ) : null}
          </div>

          <div className="astra-guide-topics" aria-label="Suggested questions">
            {SITE_GUIDE_TOPICS.map((topic) => (
              <button
                type="button"
                key={topic}
                disabled={sending}
                onClick={() => void askGuide(topic, true)}
              >
                {topic}
              </button>
            ))}
          </div>

          {error ? <p className="astra-guide-error" role="alert">{error}</p> : null}
          <form className="astra-guide-composer" onSubmit={submitQuestion}>
            <label className="sr-only" htmlFor="astra-guide-question">Ask your ASTRA guide</label>
            <input
              id="astra-guide-question"
              ref={inputRef}
              value={question}
              maxLength={1000}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="Ask about ASTRA or this page…"
              disabled={sending}
            />
            <button
              type="submit"
              aria-label="Send question to Personal Guide"
              disabled={sending || !question.trim()}
            >
              {sending ? <LoaderCircle className="size-4 animate-spin" /> : <Send className="size-4" />}
            </button>
          </form>
          <p className="astra-guide-footnote">
            Uses your active AI provider. <NavLink to="/voice">Prefer speaking? Open Voice.</NavLink>
          </p>
        </section>
      ) : null}

      <button
        type="button"
        className={`astra-guide-launcher ${open ? "is-open" : ""}`}
        aria-expanded={open}
        aria-label={open ? "Close ASTRA Personal Guide" : "Open ASTRA Personal Guide"}
        onClick={() => setOpen((current) => !current)}
      >
        <GuideRobot className="astra-guide-launcher-bot" isThinking={sending} isOpen={open} />
        <span><strong>PERSONAL GUIDE</strong><small>Ask ASTRA</small></span>
      </button>
    </div>
  );
}
