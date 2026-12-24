"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock3,
  ExternalLink,
  Laptop,
  MessageSquare,
  Monitor,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  Wrench,
} from "lucide-react";
import { TextWithCode } from "@/components/text-with-code";
import { ChatMarkdown } from "@/components/chat-markdown";
import type { AiChatResponse, DiagnosticState } from "@/lib/ai-engine";
import type { FixStep, OfficialSource } from "@/lib/supabase/database.types";

export type FixGuideRow = {
  id: string;
  slug: string;
  title: string;
  device_type: "desktop" | "laptop" | "both";
  category: string;
  difficulty_level: number;
  difficulty_label: string;
  estimated_minutes: number;
  tools_needed: string[];
  safety_notes: string[];
  symptoms: string[];
  summary: string;
  steps: FixStep[];
  diagnostic_tags: string[];
  sources: OfficialSource[];
  sort_order: number;
};

type ChatTurn = {
  role: "user" | "assistant";
  text: string;
  chips?: string[];
  recommendations?: AiChatResponse["recommendations"];
};

const QUICK_SYMPTOMS = [
  "My laptop shut off unexpectedly",
  "PC turns on but no display signal",
  "Wi-Fi says Connected, no internet",
  "Blue screen (BSOD) error",
  "Laptop plugged in, not charging",
  "I spilled water on my laptop",
];

function DifficultyMeter({ level, label }: { level: number; label: string }) {
  return (
    <span className="difficulty-meter" aria-label={`Difficulty ${level} of 5 (${label})`}>
      <span className="difficulty-bars" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((i) => (
          <span
            key={i}
            className={`diff-bar${i <= level ? ` is-filled is-level-${level}` : ""}`}
          />
        ))}
      </span>
      <span className="difficulty-text">{level}/5 · {label}</span>
    </span>
  );
}

export function FixStudio({
  guides,
  initialQuery,
}: {
  guides: FixGuideRow[];
  initialQuery?: string;
}) {
  // The open guide lives in the address, so links to guides, sharing and the Back button all work
  const selectedSlug = useSearchParams().get("guide");
  const openGuide = (slug: string | null) => {
    window.history.pushState(null, "", slug ? `/fix?guide=${encodeURIComponent(slug)}` : "/fix");
  };
  const topRef = useRef<HTMLElement | null>(null);
  const shownSlug = useRef(selectedSlug);
  useEffect(() => {
    if (shownSlug.current === selectedSlug) return;
    shownSlug.current = selectedSlug;
    topRef.current?.scrollIntoView({ block: "start" });
  }, [selectedSlug]);
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});
  const [deviceFilter, setDeviceFilter] = useState<"all" | "desktop" | "laptop">("all");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [maxDifficulty, setMaxDifficulty] = useState<number>(5);
  const [search, setSearch] = useState(initialQuery ?? "");

  // Multi-turn diagnostic AI state
  const threadRef = useRef<HTMLDivElement | null>(null);
  const chatInputRef = useRef<HTMLTextAreaElement | null>(null);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [diagState, setDiagState] = useState<DiagnosticState | null>(null);
  const [highlightSlugs, setHighlightSlugs] = useState<string[]>([]);
  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      role: "assistant",
      text: "Tell me what's going wrong with your PC or laptop — for example, **\"my laptop shut off\"** — and I'll pull up every related topic and ask quick follow-up questions until we find the exact fix.",
      chips: QUICK_SYMPTOMS,
    },
  ]);

  useEffect(() => {
    const el = chatInputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [chatInput]);

  useEffect(() => {
    const el = threadRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [turns, chatLoading]);

  const sendDiagnostic = async (rawMessage: string) => {
    const msg = rawMessage.trim();
    if (!msg || chatLoading) return;
    if (msg.toLowerCase().includes("start a new problem")) {
      setDiagState(null);
      setHighlightSlugs([]);
      setTurns([
        {
          role: "assistant",
          text: "Fresh start! Describe what's happening with your desktop or laptop and we'll narrow it down together.",
          chips: QUICK_SYMPTOMS,
        },
      ]);
      return;
    }

    const history = turns
      .slice(1)
      .slice(-10)
      .map((t) => ({ role: t.role, content: t.text }));
    setChatInput("");
    setTurns((prev) => [...prev, { role: "user", text: msg }]);
    setChatLoading(true);
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: msg,
          mode: "fix",
          diagnosticState: diagState,
          history,
        }),
      });
      const data = (await res.json()) as AiChatResponse & { error?: string };
      if (data.reply) {
        setDiagState(data.diagnosticState ?? null);
        setHighlightSlugs(data.highlightFixSlugs ?? []);
        setTurns((prev) => [
          ...prev,
          {
            role: "assistant",
            text: data.reply,
            chips: data.followUpChips,
            recommendations: data.recommendations,
          },
        ]);
      } else {
        const text = data.error ?? "Something went wrong. Please try again.";
        setTurns((prev) => [...prev, { role: "assistant", text }]);
      }
    } catch {
      setTurns((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "I couldn't reach the diagnostic engine just now. You can still filter and open any official guide below!",
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(guides.map((g) => g.category)))],
    [guides],
  );

  const activeGuide = useMemo(
    () => (selectedSlug ? guides.find((g) => g.slug === selectedSlug) ?? null : null),
    [guides, selectedSlug],
  );

  const filteredGuides = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = guides.filter((g) => {
      if (deviceFilter !== "all" && g.device_type !== "both" && g.device_type !== deviceFilter) return false;
      if (categoryFilter !== "All" && g.category !== categoryFilter) return false;
      if (g.difficulty_level > maxDifficulty) return false;
      if (!q) return true;
      return (
        g.title.toLowerCase().includes(q) ||
        g.summary.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        g.symptoms.some((s) => s.toLowerCase().includes(q)) ||
        g.diagnostic_tags.some((t) => t.toLowerCase().includes(q))
      );
    });

    if (highlightSlugs.length > 0) {
      const rank = new Map(highlightSlugs.map((slug, idx) => [slug, idx]));
      return [...list].sort((a, b) => {
        const ra = rank.has(a.slug) ? rank.get(a.slug)! : 999;
        const rb = rank.has(b.slug) ? rank.get(b.slug)! : 999;
        if (ra !== rb) return ra - rb;
        return a.sort_order - b.sort_order;
      });
    }
    return list;
  }, [guides, deviceFilter, categoryFilter, maxDifficulty, search, highlightSlugs]);

  const toggleStep = (guideSlug: string, idx: number) => {
    const k = `${guideSlug}:${idx}`;
    setCheckedSteps((prev) => ({ ...prev, [k]: !prev[k] }));
  };

  if (activeGuide) {
    return (
      <article className="fix-detail-view page-anchor" ref={(el) => { topRef.current = el; }}>
        <button type="button" className="back-link" onClick={() => openGuide(null)} style={{ border: 0, background: "transparent", cursor: "pointer", padding: 0 }}>
          <ArrowLeft size={16} aria-hidden="true" /> Back to all guides &amp; AI assistant
        </button>

        <header className="fix-detail-header">
          <div className="fix-badges-row">
            <span className="status-badge status-neutral">{activeGuide.category}</span>
            <span className="status-badge status-info">
              {activeGuide.device_type === "both" ? "Desktop & Laptop" : activeGuide.device_type === "laptop" ? "Laptop" : "Desktop"}
            </span>
            <DifficultyMeter level={activeGuide.difficulty_level} label={activeGuide.difficulty_label} />
            <span className="fix-time-pill"><Clock3 size={14} aria-hidden="true" /> ~{activeGuide.estimated_minutes} min</span>
          </div>
          <h2>{activeGuide.title}</h2>
          <p><TextWithCode text={activeGuide.summary} /></p>
        </header>

        {activeGuide.safety_notes.length > 0 && (
          <div className="safety-banner" role="alert">
            <AlertTriangle size={20} aria-hidden="true" />
            <div>
              <strong>Safety first</strong>
              <ul>
                {activeGuide.safety_notes.map((n) => <li key={n}><TextWithCode text={n} /></li>)}
              </ul>
            </div>
          </div>
        )}

        <div className="fix-meta-columns">
          <section className="fix-meta-box">
            <h3><Wrench size={16} aria-hidden="true" /> Tools needed</h3>
            {activeGuide.tools_needed.length > 0 ? (
              <div className="tools-pill-row">
                {activeGuide.tools_needed.map((tool) => (
                  <span className="tool-chip" key={tool}>{tool}</span>
                ))}
              </div>
            ) : (
              <p>No tools required — software / settings fix only.</p>
            )}
          </section>
          <section className="fix-meta-box">
            <h3>Common symptoms</h3>
            <ul className="tech-notes-list">
              {activeGuide.symptoms.map((sym) => <li key={sym}><TextWithCode text={sym} /></li>)}
            </ul>
          </section>
        </div>

        <section className="fix-steps-section">
          <h3>Step-by-step repair checklist</h3>
          <ol className="fix-steps-list">
            {activeGuide.steps.map((step, idx) => {
              const isChecked = Boolean(checkedSteps[`${activeGuide.slug}:${idx}`]);
              return (
                <li key={step.title} className={`fix-step-card${isChecked ? " is-done" : ""}`}>
                  <button
                    type="button"
                    className="fix-step-check"
                    aria-pressed={isChecked}
                    onClick={() => toggleStep(activeGuide.slug, idx)}
                  >
                    {isChecked ? <CheckCircle2 size={20} aria-hidden="true" /> : <span>{idx + 1}</span>}
                  </button>
                  <div className="fix-step-copy">
                    <h4>{step.title}</h4>
                    <p><TextWithCode text={step.detail} /></p>
                    {step.tip && <small className="fix-step-tip">Tip: <TextWithCode text={step.tip} /></small>}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        {activeGuide.sources.length > 0 && (
          <aside className="official-sources-panel">
            <p className="eyebrow">Official manufacturer &amp; support sources</p>
            <ul className="official-sources-list">
              {activeGuide.sources.map((src) => (
                <li key={src.url}>
                  <a href={src.url} target="_blank" rel="noopener noreferrer">
                    <span><strong>{src.title}</strong><small>{src.publisher}</small></span>
                    <ExternalLink size={14} aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </article>
    );
  }

  return (
    <div className="fix-studio page-anchor" ref={(el) => { topRef.current = el; }}>
      <div className="safety-banner" role="alert" style={{ marginBottom: 18 }}>
        <AlertTriangle size={20} aria-hidden="true" style={{ flexShrink: 0 }} />
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10, flex: 1 }}>
          <span>
            <strong>Safety First:</strong> Stop and seek a professional for <strong>swollen batteries, liquid damage, smoke, burning smells, or PSU faults</strong>. Never open a power supply or puncture a lithium battery.
          </span>
          <a href="/build?tool=troubleshoot" className="button button-secondary" style={{ whiteSpace: "nowrap" }}>
            Open Guided Tree &amp; Report
          </a>
        </div>
      </div>

      <section className="diag-ai-panel" aria-label="AI Troubleshooting Diagnostic Assistant">
        <div className="diag-ai-head">
          <div className="diag-ai-title">
            <span className="icon-tile mint"><Sparkles size={20} aria-hidden="true" /></span>
            <div>
              <p className="eyebrow">AI Troubleshooting Assistant</p>
              <h2>Describe the problem — I&apos;ll narrow it down with you</h2>
            </div>
          </div>
          {turns.length > 1 && (
            <button
              type="button"
              className="mini-game-reset"
              onClick={() => {
                setDiagState(null);
                setHighlightSlugs([]);
                setTurns([turns[0]]);
              }}
            >
              <RotateCcw size={14} aria-hidden="true" /> Reset chat
            </button>
          )}
        </div>

        <div className="diag-thread" ref={threadRef} aria-live="polite">
          {turns.map((turn, idx) => (
            <div className={`diag-msg is-${turn.role}`} key={idx}>
              <div className="diag-bubble">
                {turn.role === "assistant" ? (
                  <ChatMarkdown text={turn.text} />
                ) : (
                  <span>{turn.text}</span>
                )}
                {turn.recommendations && turn.recommendations.length > 0 && (
                  <div className="diag-rec-grid">
                    {turn.recommendations.map((rec) => {
                      const isExternal = Boolean(rec.external || rec.href.startsWith("http"));
                      return (
                        <button
                          type="button"
                          key={rec.title}
                          className="diag-rec-btn"
                          onClick={() => {
                            if (rec.slug) openGuide(rec.slug);
                            else if (isExternal) window.open(rec.href, "_blank", "noopener,noreferrer");
                          }}
                        >
                          {rec.badge && (
                            <span className="diag-rec-top">
                              <span className="diag-rec-badge">{rec.badge === "Both" ? "Desktop & Laptop" : rec.badge}</span>
                            </span>
                          )}
                          <strong>{rec.title}</strong>
                          <small>{rec.subtitle}</small>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              {turn.chips && idx === turns.length - 1 && (
                <div className="diag-chips-wrap">
                  <span className="diag-chips-label">Quick follow-ups</span>
                  <div className="diag-chips">
                    {turn.chips.map((chip) => (
                      <button
                        type="button"
                        key={chip}
                        className="filter-chip"
                        onClick={() => void sendDiagnostic(chip)}
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
          {chatLoading && (
            <div className="diag-msg is-assistant">
              <div className="diag-bubble is-thinking">Checking official desktop &amp; laptop guides…</div>
            </div>
          )}
        </div>

        <form
          className="diag-input-row"
          onSubmit={(e) => {
            e.preventDefault();
            void sendDiagnostic(chatInput);
          }}
        >
          <MessageSquare size={18} aria-hidden="true" className="diag-input-icon" />
          <textarea
            ref={chatInputRef}
            rows={1}
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void sendDiagnostic(chatInput);
              }
            }}
            placeholder="e.g., my laptop shut off after getting hot… (Shift+Enter for new line)"
            aria-label="Describe your computer issue"
          />
          <button type="submit" className="button button-primary" disabled={chatLoading || !chatInput.trim()}>
            <Send size={15} aria-hidden="true" /> Ask AI
          </button>
        </form>
      </section>

      <section className="fix-library-section">
        <div className="shortcuts-filter-row">
          <label className="search-input">
            <Search size={18} aria-hidden="true" />
            <span className="sr-only">Filter repair guides</span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter all 30 desktop & laptop fixes..."
            />
          </label>
          <select
            className="filter-select"
            aria-label="Maximum difficulty"
            value={maxDifficulty}
            onChange={(e) => setMaxDifficulty(Number(e.target.value))}
          >
            <option value={5}>Any difficulty (1–5)</option>
            <option value={1}>Easy only (1/5)</option>
            <option value={2}>Beginner &amp; below (≤2/5)</option>
            <option value={3}>Up to Moderate (≤3/5)</option>
          </select>
        </div>

        <div className="fix-filter-bars">
          <div className="studio-mode-bar" role="group" aria-label="Filter by device">
            <button type="button" className={`studio-tab${deviceFilter === "all" ? " is-active" : ""}`} onClick={() => setDeviceFilter("all")}>All devices</button>
            <button type="button" className={`studio-tab${deviceFilter === "desktop" ? " is-active" : ""}`} onClick={() => setDeviceFilter("desktop")}><Monitor size={14} aria-hidden="true" /> Desktop</button>
            <button type="button" className={`studio-tab${deviceFilter === "laptop" ? " is-active" : ""}`} onClick={() => setDeviceFilter("laptop")}><Laptop size={14} aria-hidden="true" /> Laptop</button>
          </div>
          <div className="chip-filter-row">
            {categories.map((c) => (
              <button key={c} type="button" className={`filter-chip${categoryFilter === c ? " is-active" : ""}`} onClick={() => setCategoryFilter(c)}>
                {c}
              </button>
            ))}
          </div>
        </div>

        {highlightSlugs.length > 0 && (
          <p className="inline-note" style={{ marginTop: 0 }}>
            AI highlighted <strong>{highlightSlugs.length} matching guides</strong> at the top based on your conversation.
          </p>
        )}

        <div className="fixes-grid">
          {filteredGuides.map((g) => {
            const isHighlighted = highlightSlugs.includes(g.slug);
            return (
              <button
                type="button"
                key={g.id}
                className={`fix-card${isHighlighted ? " is-ai-match" : ""}`}
                onClick={() => openGuide(g.slug)}
              >
                <div className="fix-card-top">
                  <span className="status-badge status-neutral">{g.category}</span>
                  <span className="status-badge status-info">
                    {g.device_type === "both" ? "Desktop & Laptop" : g.device_type === "laptop" ? "Laptop" : "Desktop"}
                  </span>
                </div>
                {isHighlighted && <span className="ai-match-label"><Sparkles size={12} aria-hidden="true" /> AI Match</span>}
                <h3>{g.title}</h3>
                <p><TextWithCode text={g.summary} /></p>
                <div className="fix-card-meter">
                  <DifficultyMeter level={g.difficulty_level} label={g.difficulty_label} />
                  <span className="fix-time-pill"><Clock3 size={13} aria-hidden="true" /> {g.estimated_minutes} min</span>
                </div>
                {g.tools_needed.length > 0 && (
                  <div className="tools-pill-row">
                    <Wrench size={13} aria-hidden="true" />
                    {g.tools_needed.slice(0, 2).map((t) => <span className="tool-chip" key={t}>{t}</span>)}
                    {g.tools_needed.length > 2 && <span className="tool-chip">+{g.tools_needed.length - 2} more</span>}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
