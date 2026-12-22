"use client";

import { useState } from "react";
import { BookOpen, Check, Copy, ExternalLink, Gamepad2, Layers, Terminal } from "lucide-react";
import { useLearningMode } from "@/components/learning-mode-context";
import { LessonMiniGamePlayer } from "@/components/lesson-mini-game";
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

export function LessonPresentation({
  content,
  sources,
}: {
  content: LessonContent;
  sources: OfficialSource[];
}) {
  const { mode, setMode, saving } = useLearningMode();
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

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
          <p className="lesson-analogy-banner">{content.explorer.analogy}</p>

          <LessonVisualDiagram
            type={content.explorer.diagramType}
            nodes={content.explorer.diagramNodes}
          />

          <div className="lesson-visual-grid">
            {content.explorer.visualCards.map((card) => (
              <section className="lesson-visual-card" key={card.title}>
                <h3>{card.title}</h3>
                <p>{card.detail}</p>
              </section>
            ))}
          </div>

          <LessonMiniGamePlayer game={content.explorer.game} />
        </article>
      )}

      {mode === "Learner" && (
        <article className="lesson-content">
          <p className="eyebrow">{content.learner.eyebrow}</p>
          <h2>{content.learner.headline}</h2>
          <p className="lesson-lead">{content.learner.lead}</p>

          <LessonVisualDiagram
            type={content.explorer.diagramType}
            nodes={content.explorer.diagramNodes}
            compact
          />

          <div className="lesson-concept-grid">
            {content.learner.concepts.map((concept) => (
              <section className="lesson-concept" key={concept.title}>
                <h3>{concept.title}</h3>
                <p>{concept.detail}</p>
              </section>
            ))}
          </div>

          <section className="lesson-subsection">
            <h3 className="subsection-title">
              <BookOpen size={17} aria-hidden="true" /> Try it on your device
            </h3>
            <div className="os-steps-grid">
              {content.learner.practicalSteps.map((ps) => (
                <div className="os-step-card" key={ps.os}>
                  <span className="status-badge status-info">{ps.os}</span>
                  <p>{ps.step}</p>
                </div>
              ))}
            </div>
          </section>

          <div className="lesson-takeaway-box">
            <strong>Key takeaway:</strong> {content.learner.keyTakeaway}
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
          <p className="lesson-lead">{content.technical.lead}</p>

          <div className="lesson-concept-grid">
            {content.technical.specs.map((spec) => (
              <section className="lesson-concept tech-spec-card" key={spec.title}>
                <div className="tech-spec-head">
                  <h3>{spec.title}</h3>
                  {spec.metric && <span className="tech-metric-pill">{spec.metric}</span>}
                </div>
                <p>{spec.detail}</p>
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
                    <p>{cli.explanation}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="lesson-subsection">
            <h3 className="subsection-title">Engineering &amp; edge-case notes</h3>
            <ul className="tech-notes-list">
              {content.technical.deepDiveNotes.map((note) => (
                <li key={note}>{note}</li>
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

  return (
    <div className="knowledge-check-card">
      <p className="knowledge-q">{question.question}</p>
      <div className="knowledge-options">
        {question.options.map((opt, idx) => (
          <button
            key={opt}
            type="button"
            className={`knowledge-opt${selected === idx ? (idx === question.correctIndex ? " is-correct" : " is-wrong") : ""}`}
            onClick={() => setSelected(idx)}
          >
            {opt}
          </button>
        ))}
      </div>
      {selected !== null && (
        <p className={`knowledge-feedback ${isCorrect ? "is-ok" : "is-hint"}`} role="status">
          <strong>{isCorrect ? "Correct! " : "Not quite — "}</strong>
          {question.explanation}
        </p>
      )}
    </div>
  );
}