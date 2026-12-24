"use client";

import { useMemo, useState } from "react";
import {
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Gamepad2,
  Layers,
  Sparkles,
  Terminal,
  Trophy,
  XCircle,
} from "lucide-react";
import { useLearningMode } from "@/components/learning-mode-context";
import { LessonMiniGamePlayer } from "@/components/lesson-mini-game";
import { TextWithCode } from "@/components/text-with-code";
import { seededShuffle } from "@/lib/shuffle";
import { LessonVisualDiagram } from "@/components/lesson-visual-diagram";
import type {
  LearningMode,
  LessonCheckQuestion,
  LessonContent,
  OfficialSource,
} from "@/lib/supabase/database.types";

const MODE_OPTIONS: { id: LearningMode; label: string; hint: string }[] = [
  { id: "Explorer", label: "Explorer", hint: "Pictures & gameplay" },
  { id: "Learner", label: "Learner", hint: "Balanced detail" },
  { id: "Technical", label: "Technical", hint: "Deepest specs & CLI" },
];

type SpotTarget = "cpu" | "ram" | "gpu" | "ssd" | "psu";

const SPOT_META: Record<SpotTarget, { label: string; hint: string }> = {
  cpu: { label: "CPU (Processor)", hint: "The square chip right under the cooler in the upper-left of the motherboard." },
  ram: { label: "RAM (Memory)", hint: "The tall narrow vertical sticks right next to the CPU socket." },
  gpu: { label: "GPU (Graphics Card)", hint: "The wide horizontal card with fans slotted into the lower PCIe x16 slot." },
  ssd: { label: "NVMe M.2 SSD", hint: "The slim horizontal gumstick drive sitting between the CPU and GPU." },
  psu: { label: "Power Supply (PSU)", hint: "The enclosed metal box inside the bottom-left shroud of the case." },
};

function detectSpotTarget(lessonSlug?: string, pathSlug?: string): SpotTarget | null {
  // The lesson decides; recovery drives and driver updates aren't about a part inside the case
  const s = (lessonSlug ?? "").toLowerCase();
  if (s.includes("driver") || s.includes("recovery")) return null;
  if (/\bram\b/.test(s) || s.includes("memory")) return "ram";
  if (s.includes("gpu") || s.includes("graphics")) return "gpu";
  if (s.includes("ssd") || s.includes("storage") || s.includes("drive")) return "ssd";
  if (s.includes("psu") || s.includes("power-suppl")) return "psu";
  if (s.includes("cpu") || s.includes("processor")) return "cpu";
  if (pathSlug === "computer-basics" || pathSlug === "pc-hardware") return "ram";
  return null;
}

function InlineHardwareSpotter({ target }: { target: SpotTarget }) {
  const [picked, setPicked] = useState<SpotTarget | null>(null);
  const info = SPOT_META[target];
  const ok = picked === target;

  return (
    <div className="lesson-spotter-card" aria-label="Interactive hardware spotter challenge">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
        <strong><Sparkles size={15} style={{ display: "inline", marginRight: 5 }} aria-hidden="true" />Interactive Challenge: Spot the {info.label}!</strong>
        <span className="pct-badge is-info">Click directly on the model</span>
      </div>
      <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--color-text-muted)" }}>Hint: {info.hint}</p>
      <svg viewBox="0 0 380 220" className="lesson-spotter-svg" role="group" aria-label={`Interactive computer diagram — click the ${info.label}`}>
        <rect x="12" y="10" width="356" height="200" rx="14" fill="var(--color-surface-soft)" stroke="var(--color-control-border)" strokeWidth="2.5" />
        <rect x="30" y="24" width="236" height="128" rx="8" fill="var(--color-surface-subtle)" stroke="var(--color-border)" strokeWidth="1.5" />
        {([
          { id: "cpu", x: 56, y: 38, w: 62, h: 52, text: "Chip A" },
          { id: "ram", x: 142, y: 34, w: 46, h: 66, text: "Sticks B" },
          { id: "ssd", x: 56, y: 98, w: 78, h: 18, text: "Drive C" },
          { id: "gpu", x: 42, y: 120, w: 204, h: 26, text: "Card D" },
          { id: "psu", x: 30, y: 162, w: 126, h: 38, text: "Box E" },
        ] as const).map((z) => {
          const isPicked = picked === z.id;
          const isCorrectHit = isPicked && z.id === target;
          const isWrongHit = isPicked && z.id !== target;
          return (
            <g
              key={z.id}
              onClick={() => setPicked(z.id)}
              role="button"
              tabIndex={0}
              aria-label={`Select ${z.text}`}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setPicked(z.id);
                }
              }}
              style={{ cursor: "pointer" }}
            >
              <rect
                x={z.x}
                y={z.y}
                width={z.w}
                height={z.h}
                rx="6"
                fill={isCorrectHit ? "rgba(27,138,107,0.3)" : isWrongHit ? "rgba(220,38,38,0.22)" : "var(--color-card)"}
                stroke={isCorrectHit ? "#1b8a6b" : isWrongHit ? "#dc2626" : "var(--color-control-border)"}
                strokeWidth={isPicked ? 2.5 : 1.8}
              />
              <text x={z.x + z.w / 2} y={z.y + z.h / 2 + 4} textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--color-text)">
                {isCorrectHit ? `✓ ${target.toUpperCase()}` : z.text}
              </text>
            </g>
          );
        })}
        <text x="314" y="106" textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--color-text-muted)">Front Fans</text>
        <circle cx="314" cy="64" r="22" fill="none" stroke="var(--color-border)" strokeWidth="2" strokeDasharray="4 3" />
        <circle cx="314" cy="148" r="22" fill="none" stroke="var(--color-border)" strokeWidth="2" strokeDasharray="4 3" />
      </svg>
      {picked && (
        <p className={`knowledge-feedback ${ok ? "is-ok" : "is-hint"}`} role="status" style={{ margin: 0 }}>
          {ok ? <CheckCircle2 size={15} style={{ display: "inline", marginRight: 5 }} aria-hidden="true" /> : <XCircle size={15} style={{ display: "inline", marginRight: 5 }} aria-hidden="true" />}
          {ok
            ? `Spot on! That's the ${info.label}.`
            : `Not quite — that's the ${SPOT_META[picked].label}. Try again! Hint: ${info.hint}`}
        </p>
      )}
    </div>
  );
}

export function LessonPresentation({
  content,
  sources,
  lessonSlug,
  pathSlug,
  isFinalMission = false,
}: {
  content: LessonContent;
  sources: OfficialSource[];
  lessonSlug?: string;
  pathSlug?: string;
  isFinalMission?: boolean;
}) {
  const { mode, setMode, saving } = useLearningMode();
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);
  const [triedTasks, setTriedTasks] = useState<Record<string, boolean>>({});

  const spotTarget = detectSpotTarget(lessonSlug, pathSlug);
  const triedCount = content.learner.practicalSteps.filter((ps) => triedTasks[ps.os]).length;

  const toggleTask = (osKey: string) => {
    setTriedTasks((prev) => ({ ...prev, [osKey]: !prev[osKey] }));
  };

  const handleCopy = async (cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmd(cmd);
      setTimeout(() => setCopiedCmd((c) => (c === cmd ? null : c)), 1800);
    } catch {
      // Ignore clipboard failures in restricted browsers.
    }
  };

  return (
    <div className="lesson-presentation-wrap">
      {isFinalMission && (
        <section className="capstone-banner" aria-label="Final Mission Capstone Challenge">
          <div className="capstone-head">
            <span className="capstone-icon"><Trophy size={22} aria-hidden="true" /></span>
            <div>
              <span className="pct-badge is-ok">Capstone Mission · +50 XP Reward</span>
              <h2>Final Mission Challenge</h2>
              <p>Apply everything you learned in this path! Complete the practical checks, pass the interactive challenge below, and claim your Final Mission badge + bonus XP.</p>
            </div>
          </div>
          <ul className="capstone-checklist">
            <li><CheckCircle2 size={14} aria-hidden="true" /> Review the visual system diagram &amp; complete the mini-game</li>
            <li><CheckCircle2 size={14} aria-hidden="true" /> Try at least one hands-on task on your own computer</li>
            <li><CheckCircle2 size={14} aria-hidden="true" /> Click <strong>Mark lesson complete (+50 XP)</strong> at the bottom</li>
          </ul>
        </section>
      )}

      <div className="inline-depth-bar" role="group" aria-label="Switch lesson depth">
        <span className="inline-depth-label">
          <Layers size={15} aria-hidden="true" /> Depth{saving ? " (saving...)" : ":"}
        </span>
        <div className="inline-depth-pills">
          {MODE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              aria-pressed={mode === opt.id}
              className={`depth-pill${mode === opt.id ? " is-active" : ""}`}
              onClick={() => setMode(opt.id)}
            >
              <strong>{opt.label}</strong>
              <span>{opt.hint}</span>
            </button>
          ))}
        </div>
      </div>

      {mode === "Explorer" && (
        <article className="lesson-content lesson-content-explorer">
          <p className="eyebrow">{content.explorer.eyebrow}</p>
          <h2>{content.explorer.headline}</h2>
          <p className="lesson-analogy-banner"><TextWithCode text={content.explorer.analogy} /></p>

          <LessonVisualDiagram
            type={content.explorer.diagramType}
            nodes={content.explorer.diagramNodes}
          />

          <div className="lesson-visual-grid">
            {content.explorer.visualCards.map((card, i) => (
              <section className="lesson-visual-card is-punchy" key={card.title}>
                <span className="lesson-card-num">{i + 1}</span>
                <h3>{card.title}</h3>
                <p><TextWithCode text={card.detail} /></p>
              </section>
            ))}
          </div>

          {spotTarget && <InlineHardwareSpotter target={spotTarget} />}

          <LessonMiniGamePlayer game={content.explorer.game} />

          <section className="lesson-subsection">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
              <h3 className="subsection-title" style={{ margin: 0 }}>
                <BookOpen size={17} aria-hidden="true" /> Try it on your own computer
              </h3>
              <span className="pct-badge is-ok">{triedCount} / {content.learner.practicalSteps.length} tried</span>
            </div>
            <div className="os-steps-grid">
              {content.learner.practicalSteps.map((ps) => {
                const done = Boolean(triedTasks[ps.os]);
                return (
                  <label className={`os-step-card is-checkable${done ? " is-checked" : ""}`} key={ps.os}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                      <span className="status-badge status-info">{ps.os}</span>
                      <span className="task-check-pill">
                        <input type="checkbox" checked={done} onChange={() => toggleTask(ps.os)} />
                        {done ? "Done!" : "Mark tried"}
                      </span>
                    </div>
                    <p><TextWithCode text={ps.step} /></p>
                  </label>
                );
              })}
            </div>
          </section>
        </article>
      )}

      {mode === "Learner" && (
        <article className="lesson-content">
          <p className="eyebrow">{content.learner.eyebrow}</p>
          <h2>{content.learner.headline}</h2>
          <p className="lesson-lead"><TextWithCode text={content.learner.lead} /></p>

          <LessonVisualDiagram
            type={content.explorer.diagramType}
            nodes={content.explorer.diagramNodes}
            compact
          />

          <div className="lesson-concept-grid">
            {content.learner.concepts.map((concept) => (
              <section className="lesson-concept" key={concept.title}>
                <h3><TextWithCode text={concept.title} /></h3>
                <p><TextWithCode text={concept.detail} /></p>
              </section>
            ))}
          </div>

          <section className="lesson-subsection">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
              <h3 className="subsection-title" style={{ margin: 0 }}>
                <BookOpen size={17} aria-hidden="true" /> Try it on your own computer
              </h3>
              <span className="pct-badge is-ok">{triedCount} / {content.learner.practicalSteps.length} tried</span>
            </div>
            <div className="os-steps-grid">
              {content.learner.practicalSteps.map((ps) => {
                const done = Boolean(triedTasks[ps.os]);
                return (
                  <label className={`os-step-card is-checkable${done ? " is-checked" : ""}`} key={ps.os}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                      <span className="status-badge status-info">{ps.os}</span>
                      <span className="task-check-pill">
                        <input type="checkbox" checked={done} onChange={() => toggleTask(ps.os)} />
                        {done ? "Done!" : "Mark tried"}
                      </span>
                    </div>
                    <p><TextWithCode text={ps.step} /></p>
                  </label>
                );
              })}
            </div>
          </section>

          <div className="lesson-takeaway-box">
            <strong>Key takeaway:</strong> <TextWithCode text={content.learner.keyTakeaway} />
          </div>

          <section className="lesson-subsection">
            <h3 className="subsection-title">
              <Gamepad2 size={17} aria-hidden="true" /> Quick knowledge check
            </h3>
            <div className="check-questions-list">
              {content.learner.checkQuestions.map((q) => (
                <KnowledgeCheckCard key={q.question} question={q} />
              ))}
            </div>
          </section>
        </article>
      )}

      {mode === "Technical" && (
        <article className="lesson-content lesson-content-technical">
          <p className="eyebrow">{content.technical.eyebrow}</p>
          <h2>{content.technical.headline}</h2>
          <p className="lesson-lead"><TextWithCode text={content.technical.lead} /></p>

          <div className="lesson-concept-grid">
            {content.technical.specs.map((spec) => (
              <section className="lesson-concept tech-spec-card" key={spec.title}>
                <div className="tech-spec-head">
                  <h3><TextWithCode text={spec.title} /></h3>
                  {spec.metric && <span className="tech-metric-pill"><TextWithCode text={spec.metric} /></span>}
                </div>
                <p><TextWithCode text={spec.detail} /></p>
              </section>
            ))}
          </div>

          {content.technical.cliCommands.length > 0 && (
            <section className="lesson-subsection">
              <h3 className="subsection-title">
                <Terminal size={17} aria-hidden="true" /> Real diagnostic commands
              </h3>
              <div className="cli-cards-stack">
                {content.technical.cliCommands.map((cli) => (
                  <div className="cli-card" key={`${cli.os}-${cli.label}`}>
                    <div className="cli-card-top">
                      <span className="status-badge status-neutral">{cli.os}</span>
                      <strong>{cli.label}</strong>
                      <button
                        type="button"
                        className="cli-copy-btn"
                        onClick={() => handleCopy(cli.command)}
                        aria-label={`Copy ${cli.os} command`}
                      >
                        {copiedCmd === cli.command ? (
                          <><Check size={14} aria-hidden="true" /> Copied</>
                        ) : (
                          <><Copy size={14} aria-hidden="true" /> Copy</>
                        )}
                      </button>
                    </div>
                    <pre><code>{cli.command}</code></pre>
                    <p><TextWithCode text={cli.explanation} /></p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="lesson-subsection">
            <h3 className="subsection-title">Engineering &amp; edge-case notes</h3>
            <ul className="tech-notes-list">
              {content.technical.deepDiveNotes.map((note) => (
                <li key={note}><TextWithCode text={note} /></li>
              ))}
            </ul>
          </section>

          <section className="lesson-subsection">
            <h3 className="subsection-title">Technical challenge</h3>
            <KnowledgeCheckCard question={content.technical.technicalChallenge} />
          </section>
        </article>
      )}

      {sources.length > 0 && (
        <aside className="official-sources-panel" aria-label="Official documentation sources">
          <p className="eyebrow">Verified official sources</p>
          <ul className="official-sources-list">
            {sources.map((src) => (
              <li key={src.url}>
                <a href={src.url} target="_blank" rel="noopener noreferrer">
                  <span>
                    <strong>{src.title}</strong>
                    <small>{src.publisher}</small>
                  </span>
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </aside>
      )}
    </div>
  );
}

function KnowledgeCheckCard({ question }: { question: LessonCheckQuestion }) {
  const [selected, setSelected] = useState<number | null>(null);
  const isCorrect = selected === question.correctIndex;
  const options = useMemo(
    () => seededShuffle(question.options.map((opt, idx) => ({ opt, idx })), question.question),
    [question],
  );

  return (
    <div className="knowledge-check-card">
      <p className="knowledge-q"><TextWithCode text={question.question} /></p>
      <div className="knowledge-options">
        {options.map(({ opt, idx }) => (
          <button
            key={opt}
            type="button"
            className={`knowledge-opt${selected === idx ? (idx === question.correctIndex ? " is-correct" : " is-wrong") : ""}`}
            onClick={() => setSelected(idx)}
          >
            <TextWithCode text={opt} />
          </button>
        ))}
      </div>
      {selected !== null && (
        <p className={`knowledge-feedback ${isCorrect ? "is-ok" : "is-hint"}`} role="status">
          <strong>{isCorrect ? "Correct! " : "Not quite — "}</strong>
          <TextWithCode text={question.explanation} />
        </p>
      )}
    </div>
  );
}