"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ExternalLink, RotateCcw, Send, Sparkles, X } from "lucide-react";
import { ChatMarkdown } from "@/components/chat-markdown";
import type { AiChatResponse, DiagnosticState } from "@/lib/ai-engine";

type ChatMessage = {
  role: "user" | "assistant";
  text: string;
  recommendations?: AiChatResponse["recommendations"];
  sources?: AiChatResponse["sources"];
  chips?: string[];
};

const STARTER_CHIPS = [
  "Can my laptop run God of War?",
  "My laptop shut off",
  "Screenshot shortcut on Mac",
  "What is DLSS 4?",
];

export function AiChatWidget() {
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  // Goes up on reset, so an answer still on its way isn't added to the emptied chat
  const chatId = useRef(0);
  const [diagState, setDiagState] = useState<DiagnosticState | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: "Hi! Ask me anything — troubleshoot a PC or laptop issue, check if your device can run a game or app, find OS shortcuts, or ask any tech question.",
      chips: STARTER_CHIPS,
    },
  ]);

  useEffect(() => {
    const el = inputRef.current;
    if (!el || !open) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [input, open]);

  useEffect(() => {
    const el = bodyRef.current;
    if (!el || !open) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, loading, open]);

  useEffect(() => {
    const onOpenEvent = () => setOpen(true);
    const onEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("learn-it:open-ai", onOpenEvent);
    window.addEventListener("keydown", onEscape);
    return () => {
      window.removeEventListener("learn-it:open-ai", onOpenEvent);
      window.removeEventListener("keydown", onEscape);
    };
  }, []);

  const resetChat = () => {
    chatId.current += 1;
    setLoading(false);
    setDiagState(null);
    setMessages((prev) => [prev[0]]);
  };

  const sendMessage = async (raw: string) => {
    const msg = raw.trim();
    if (!msg || loading) return;
    if (/^start a new problem$/i.test(msg)) {
      resetChat();
      return;
    }
    const id = chatId.current;
    const history = messages
      .slice(1)
      .slice(-10)
      .map((m) => ({ role: m.role, content: m.text }));
    setInput("");
    setMessages((prev) => [...prev, { role: "user", text: msg }]);
    setLoading(true);
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: msg,
          mode: "global",
          diagnosticState: diagState,
          history,
        }),
      });
      const data = (await res.json()) as AiChatResponse & { error?: string };
      if (id !== chatId.current) return;
      if (!res.ok || !data.reply) {
        const text = data.error ?? "Something went wrong. Please try again.";
        setMessages((prev) => [...prev, { role: "assistant", text }]);
        return;
      }
      setDiagState(data.diagnosticState ?? null);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.reply,
          recommendations: data.recommendations?.slice(0, 3),
          sources: data.sources,
          chips: data.followUpChips,
        },
      ]);
    } catch {
      if (id !== chatId.current) return;
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "I couldn't reach the assistant right now. Please try again in a second!",
        },
      ]);
    } finally {
      if (id === chatId.current) setLoading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        className="ai-fab"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Close Learn It AI chat" : "Open Learn It AI chat"}
        aria-expanded={open}
      >
        {open ? <X size={20} aria-hidden="true" /> : <Sparkles size={19} aria-hidden="true" />}
        <span>{open ? "Close" : "Ask AI"}</span>
      </button>

      {open && (
        <aside className="ai-drawer" role="dialog" aria-modal="false" aria-label="Learn It AI Search and Assistant">
          <div className="ai-drawer-head">
            <div className="ai-drawer-title">
              <span className="icon-tile mint" style={{ width: 34, height: 34, flexBasis: 34 }}>
                <Sparkles size={17} aria-hidden="true" />
              </span>
              <div>
                <strong>Learn It AI</strong>
                <small>Ask anything — fixes, game specs & tech</small>
              </div>
            </div>
            <div className="ai-drawer-actions">
              <button
                type="button"
                className="icon-mini-btn"
                title="Reset chat"
                aria-label="Reset AI chat"
                onClick={resetChat}
              >
                <RotateCcw size={15} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="icon-mini-btn"
                aria-label="Close AI chat"
                onClick={() => setOpen(false)}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="ai-drawer-body" ref={bodyRef} aria-live="polite">
            {messages.map((m, idx) => {
              const recs = (m.recommendations ?? []).slice(0, 3);
              const recUrls = new Set(recs.map((r) => r.href));
              const extraSources = (m.sources ?? []).filter((s) => !recUrls.has(s.url)).slice(0, 2);

              return (
                <div key={idx} className={`diag-msg is-${m.role}`}>
                  <div className="diag-bubble">
                    {m.role === "assistant" ? (
                      <ChatMarkdown text={m.text} />
                    ) : (
                      <span>{m.text}</span>
                    )}
                    {recs.length > 0 && (
                      <div className="ai-rec-list">
                        {recs.map((rec) => {
                          const isExternal = Boolean(rec.external || rec.href.startsWith("http"));
                          const inner = (
                            <>
                              <span className="ai-rec-row-main">
                                <span className="ai-rec-badge">{rec.badge ?? rec.type}</span>
                                <span className="ai-rec-title">{rec.title}</span>
                              </span>
                              {isExternal ? (
                                <ExternalLink size={13} aria-hidden="true" />
                              ) : (
                                <ArrowRight size={13} aria-hidden="true" />
                              )}
                            </>
                          );
                          return isExternal ? (
                            <a
                              key={`${rec.type}-${rec.title}-${rec.href}`}
                              href={rec.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="ai-rec-link"
                              title={rec.subtitle || rec.title}
                            >
                              {inner}
                            </a>
                          ) : (
                            <Link
                              key={`${rec.type}-${rec.title}`}
                              href={rec.href}
                              className="ai-rec-link"
                              title={rec.subtitle || rec.title}
                              onClick={() => setOpen(false)}
                            >
                              {inner}
                            </Link>
                          );
                        })}
                      </div>
                    )}
                    {extraSources.length > 0 && (
                      <div className="ai-sources-mini">
                        {extraSources.map((src) => (
                          <a key={src.url} href={src.url} target="_blank" rel="noopener noreferrer">
                            {src.publisher} <ExternalLink size={11} aria-hidden="true" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                  {m.chips && idx === messages.length - 1 && (
                    <div className="diag-chips">
                      {m.chips.map((chip) => (
                        <button
                          type="button"
                          key={chip}
                          className="filter-chip"
                          onClick={() => void sendMessage(chip)}
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            {loading && (
              <div className="diag-msg is-assistant">
                <div className="diag-bubble is-thinking">Thinking…</div>
              </div>
            )}
          </div>

          <form
            className="ai-drawer-form"
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
          >
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  void sendMessage(input);
                }
              }}
              placeholder="Ask anything… (Shift+Enter for new line)"
              aria-label="Ask Learn It AI"
            />
            <button type="submit" className="icon-button" disabled={loading || !input.trim()} aria-label="Send message">
              <Send size={17} aria-hidden="true" />
            </button>
          </form>
        </aside>
      )}
    </>
  );
}
