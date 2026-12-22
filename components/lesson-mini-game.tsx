"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, CheckCircle2, Gamepad2, RotateCcw, Sparkles } from "lucide-react";
import type { LessonMiniGame } from "@/lib/supabase/database.types";

function deterministicShuffle<T>(items: T[], seedOffset = 1): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = (i * 3 + seedOffset) % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function LessonMiniGamePlayer({ game }: { game: LessonMiniGame }) {
  const [resetTick, setResetTick] = useState(0);

  return (
    <section className="mini-game-card" aria-label={`Interactive game: ${game.title}`}>
      <div className="mini-game-header">
        <div className="mini-game-title-row">
          <span className="icon-tile mint"><Gamepad2 size={20} aria-hidden="true" /></span>
          <div>
            <p className="eyebrow">Play &amp; learn</p>
            <h3>{game.title}</h3>
          </div>
        </div>
        <button
          className="mini-game-reset"
          type="button"
          onClick={() => setResetTick((t) => t + 1)}
          aria-label="Restart mini-game"
        >
          <RotateCcw size={15} aria-hidden="true" /> Restart
        </button>
      </div>
      <p className="mini-game-prompt">{game.prompt}</p>
      {game.type === "sort" && <SortGame key={resetTick} game={game} />}
      {game.type === "match" && <MatchGame key={resetTick} game={game} />}
      {game.type === "sequence" && <SequenceGame key={resetTick} game={game} />}
      {game.type === "scenario" && <ScenarioGame key={resetTick} game={game} />}
    </section>
  );
}

function SortGame({ game }: { game: Extract<LessonMiniGame, { type: "sort" }> }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [placed, setPlaced] = useState<{ label: string; bucket: 0 | 1 }[]>([]);

  const done = currentIndex >= game.items.length;
  const active = game.items[currentIndex];

  const handlePick = (bucketIndex: 0 | 1) => {
    if (!active) return;
    if (active.bucketIndex === bucketIndex) {
      setPlaced((prev) => [...prev, { label: active.label, bucket: bucketIndex }]);
      setFeedback({ ok: true, text: `Nice! ${active.hint}` });
      setCurrentIndex((i) => i + 1);
    } else {
      setFeedback({ ok: false, text: `Try the other bucket! Hint: ${active.hint}` });
    }
  };

  return (
    <div className="mini-game-body">
      {!done && active ? (
        <div className="sort-active-item">
          <span className="sort-progress-pill">{currentIndex + 1} / {game.items.length}</span>
          <strong>{active.label}</strong>
          <div className="sort-bucket-buttons">
            <button type="button" className="button button-secondary" onClick={() => handlePick(0)}>
              {game.buckets[0]}
            </button>
            <button type="button" className="button button-secondary" onClick={() => handlePick(1)}>
              {game.buckets[1]}
            </button>
          </div>
        </div>
      ) : (
        <div className="mini-game-win" role="status">
          <Sparkles size={20} aria-hidden="true" />
          <span>{game.winMessage}</span>
        </div>
      )}
      {feedback && !done && (
        <p className={`mini-game-feedback ${feedback.ok ? "is-ok" : "is-hint"}`} role="status">
          {feedback.text}
        </p>
      )}
      <div className="sort-buckets-preview">
        {[0, 1].map((b) => (
          <div className="sort-bucket-box" key={b}>
            <strong>{game.buckets[b]}</strong>
            <div className="sort-bucket-tags">
              {placed.filter((p) => p.bucket === b).map((p) => (
                <span key={p.label} className="sort-tag">
                  <CheckCircle2 size={13} aria-hidden="true" /> {p.label}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function MatchGame({ game }: { game: Extract<LessonMiniGame, { type: "match" }> }) {
  const rightChoices = useMemo(
    () => deterministicShuffle(game.pairs.map((p, idx) => ({ idx, text: p.right })), 2),
    [game.pairs],
  );
  const [selectedLeft, setSelectedLeft] = useState<number | null>(null);
  const [matched, setMatched] = useState<number[]>([]);
  const [wrongMsg, setWrongMsg] = useState<string | null>(null);

  const done = matched.length === game.pairs.length;

  const handleRightClick = (rightIdx: number) => {
    if (selectedLeft === null || matched.includes(rightIdx)) return;
    if (selectedLeft === rightIdx) {
      setMatched((prev) => [...prev, rightIdx]);
      setSelectedLeft(null);
      setWrongMsg(null);
    } else {
      setWrongMsg("Not quite that pair — try matching again!");
    }
  };

  return (
    <div className="mini-game-body">
      {done ? (
        <div className="mini-game-win" role="status">
          <Sparkles size={20} aria-hidden="true" />
          <span>{game.winMessage}</span>
        </div>
      ) : (
        <div className="match-columns">
          <div className="match-col">
            <span className="match-col-label">1. Pick a term</span>
            {game.pairs.map((pair, idx) => {
              const isMatched = matched.includes(idx);
              const isSelected = selectedLeft === idx;
              return (
                <button
                  key={pair.left}
                  type="button"
                  disabled={isMatched}
                  className={`match-tile${isSelected ? " is-selected" : ""}${isMatched ? " is-matched" : ""}`}
                  onClick={() => {
                    setSelectedLeft(idx);
                    setWrongMsg(null);
                  }}
                >
                  {isMatched && <CheckCircle2 size={14} aria-hidden="true" />}
                  {pair.left}
                </button>
              );
            })}
          </div>
          <div className="match-col">
            <span className="match-col-label">2. Tap its match</span>
            {rightChoices.map((choice) => {
              const isMatched = matched.includes(choice.idx);
              return (
                <button
                  key={choice.text}
                  type="button"
                  disabled={isMatched || selectedLeft === null}
                  className={`match-tile${isMatched ? " is-matched" : ""}`}
                  onClick={() => handleRightClick(choice.idx)}
                >
                  {isMatched && <CheckCircle2 size={14} aria-hidden="true" />}
                  {choice.text}
                </button>
              );
            })}
          </div>
        </div>
      )}
      {wrongMsg && !done && (
        <p className="mini-game-feedback is-hint" role="status">{wrongMsg}</p>
      )}
    </div>
  );
}

function SequenceGame({ game }: { game: Extract<LessonMiniGame, { type: "sequence" }> }) {
  const initialOrder = useMemo(() => {
    const indexes = game.steps.map((_, i) => i);
    const shuffled = deterministicShuffle(indexes, 1);
    if (shuffled.every((v, i) => v === i) && shuffled.length >= 2) {
      [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
    }
    return shuffled;
  }, [game.steps]);

  const [order, setOrder] = useState<number[]>(initialOrder);
  const [checked, setChecked] = useState<boolean | null>(null);

  const move = (pos: number, dir: -1 | 1) => {
    const target = pos + dir;
    if (target < 0 || target >= order.length) return;
    const next = [...order];
    [next[pos], next[target]] = [next[target], next[pos]];
    setOrder(next);
    setChecked(null);
  };

  const checkOrder = () => {
    setChecked(order.every((val, idx) => val === idx));
  };

  return (
    <div className="mini-game-body">
      <ol className="sequence-list">
        {order.map((stepIdx, pos) => (
          <li
            key={stepIdx}
            className={`sequence-item${checked === true ? " is-correct" : checked === false && stepIdx === pos ? " is-correct" : ""}`}
          >
            <span className="sequence-pos">{pos + 1}</span>
            <span className="sequence-text">{game.steps[stepIdx]}</span>
            <div className="sequence-arrows">
              <button
                type="button"
                className="icon-mini-btn"
                disabled={pos === 0}
                onClick={() => move(pos, -1)}
                aria-label="Move step up"
              >
                <ArrowUp size={15} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="icon-mini-btn"
                disabled={pos === order.length - 1}
                onClick={() => move(pos, 1)}
                aria-label="Move step down"
              >
                <ArrowDown size={15} aria-hidden="true" />
              </button>
            </div>
          </li>
        ))}
      </ol>
      <div className="sequence-actions">
        {checked === true ? (
          <div className="mini-game-win" role="status">
            <Sparkles size={20} aria-hidden="true" />
            <span>{game.winMessage}</span>
          </div>
        ) : (
          <button type="button" className="button button-primary" onClick={checkOrder}>
            Check Order
          </button>
        )}
        {checked === false && (
          <p className="mini-game-feedback is-hint" role="status">
            Almost there! Green-highlighted steps are already in the right spot — swap the remaining ones.
          </p>
        )}
      </div>
    </div>
  );
}

function ScenarioGame({ game }: { game: Extract<LessonMiniGame, { type: "scenario" }> }) {
  const [picked, setPicked] = useState<number | null>(null);
  const chosen = picked !== null ? game.options[picked] : null;

  return (
    <div className="mini-game-body">
      <div className="scenario-options">
        {game.options.map((opt, idx) => (
          <button
            key={opt.label}
            type="button"
            className={`scenario-option${picked === idx ? (opt.correct ? " is-correct" : " is-wrong") : ""}`}
            onClick={() => setPicked(idx)}
          >
            {opt.label}
          </button>
        ))}
      </div>
      {chosen && (
        <div
          className={chosen.correct ? "mini-game-win" : "mini-game-feedback is-hint"}
          role="status"
        >
          {chosen.correct && <Sparkles size={19} aria-hidden="true" />}
          <span>{chosen.correct ? `${chosen.feedback} ${game.winMessage}` : chosen.feedback}</span>
        </div>
      )}
    </div>
  );
}
