"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ExternalLink, RotateCcw, Send, Sparkles, X } from "lucide-react";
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

function renderRich(text: string) {
  return text.split("\n").map((line, li) => (
    <span key={li}>
      {li > 0 && <br />}
      {line.split(/(\*\*[^*]+\*\*)/g).map((chunk, i) =>
        chunk.startsWith("**") && chunk.endsWith("**") ? (
          <strong key={i}>{chunk.slice(2, -2)}</strong>
        ) : (
          <span key={i}>{chunk}</span>
        ),
      )}
    </span>
  ));
}

export function AiChatWidget() {
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [diagState, setDiagState] = useState<DiagnosticState | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: "Hi! Ask me anything — troubleshoot a PC/laptop issue, check if your device can run a game or app (I'll pull live official specs!), find shortcuts, or look up tech questions on the web.",
      chips: STARTER_CHIPS,
    },
  ]);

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

  const sendMessage = async (raw: string) => {
    const msg = raw.trim();
    if (!msg || loading) return;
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
        }),
      });
      const data = (await res.json()) as AiChatResponse;
      setDiagState(data.diagnosticState ?? null);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.reply ?? "Here's what I found.",
          recommendations: data.recommendations,
          sources: data.sources,
          chips: data.followUpChips,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "I couldn't reach search right now. Please try again in a second!",
        },
      ]);
    } finally {
      setLoading(false);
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
                <small>Tech fixes, game specs &amp; live web search</small>
              </div>
            </div>
            <div className="ai-drawer-actions">
              <button
                type="button"
                className="icon-mini-btn"
                title="Reset chat"
                aria-label="Reset AI chat"
                onClick={() => {
                  setDiagState(null);
                  setMessages([messages[0]]);
                }}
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
            {messages.map((m, idx) => (
              <div key={idx} className={`diag-msg is-${m.role}`}>
                <div className="diag-bubble">
                  {m.text.split("\n\n").map((p, pi) => (
                    <p key={pi}>{renderRich(p)}</p>
                  ))}
                  {m.recommendations && m.recommendations.length > 0 && (
                    <div className="ai-rec-list">
                      {m.recommendations.map((rec) => {
                        const isExternal = Boolean(rec.external || rec.href.startsWith("http"));
                        const inner = (
                          <>
                            <div>
                              <span className="ai-rec-badge">{rec.badge ?? rec.type}</span>
                              <strong>{rec.title}</strong>
                              <small>{rec.subtitle}</small>
                            </div>
                            {isExternal ? (
                              <ExternalLink size={14} aria-hidden="true" />
                            ) : (
                              <ArrowRight size={14} aria-hidden="true" />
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
                          >
                            {inner}
                          </a>
                        ) : (
                          <Link
                            key={`${rec.type}-${rec.title}`}
                            href={rec.href}
                            className="ai-rec-link"
                            onClick={() => setOpen(false)}
                          >
                            {inner}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                  {m.sources && m.sources.length > 0 && (
                    <div className="ai-sources-mini">
                      {m.sources.slice(0, 2).map((src) => (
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
            ))}
            {loading && (
              <div className="diag-msg is-assistant">
                <div className="diag-bubble is-thinking">Searching fixes, specs &amp; live web…</div>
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
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything or describe a problem..."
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
