"use client";

import { useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpFromLine,
  BatteryCharging,
  Camera,
  CheckCircle2,
  Cpu,
  FileText,
  Flame,
  Gamepad2,
  Globe,
  HardDrive,
  Headphones,
  Keyboard,
  Lightbulb,
  Lock,
  Mic,
  Monitor,
  Mouse,
  Printer,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
  Wifi,
} from "lucide-react";
import type { LessonMiniGame } from "@/lib/supabase/database.types";

function deterministicShuffle<T>(items: T[], seedOffset = 1): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = (i * 3 + seedOffset) % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Lightweight Web Audio synthesizer so kids get crisp tactile feedback with zero external audio files. */
function playGameTone(kind: "ok" | "wrong" | "win", muted: boolean) {
  if (muted || typeof window === "undefined") return;
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const now = ctx.currentTime;

    const tone = (freq: number, start: number, dur: number, type: OscillatorType = "sine", vol = 0.08) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + start);
      gain.gain.setValueAtTime(vol, now + start);
      gain.gain.exponentialRampToValueAtTime(0.001, now + start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur);
    };

    if (kind === "ok") {
      tone(523.25, 0, 0.11, "triangle", 0.09);
      tone(659.25, 0.07, 0.14, "triangle", 0.09);
    } else if (kind === "wrong") {
      tone(220, 0, 0.12, "sine", 0.07);
      tone(175, 0.09, 0.15, "sine", 0.07);
    } else {
      tone(523.25, 0, 0.12, "triangle", 0.09);
      tone(659.25, 0.09, 0.12, "triangle", 0.09);
      tone(783.99, 0.18, 0.14, "triangle", 0.09);
      tone(1046.5, 0.28, 0.26, "triangle", 0.1);
    }
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 700);
  } catch {
    // Ignore audio errors when autoplay/audio context is blocked
  }
}

function ItemIcon({ label, size }: { label: string; size: number }) {
  const s = label.toLowerCase();
  if (s.includes("mouse")) return <Mouse size={size} aria-hidden="true" />;
  if (s.includes("keyboard")) return <Keyboard size={size} aria-hidden="true" />;
  if (s.includes("mic")) return <Mic size={size} aria-hidden="true" />;
  if (s.includes("speaker") || s.includes("headphone") || s.includes("audio")) return <Headphones size={size} aria-hidden="true" />;
  if (s.includes("monitor") || s.includes("screen") || s.includes("display")) return <Monitor size={size} aria-hidden="true" />;
  if (s.includes("printer")) return <Printer size={size} aria-hidden="true" />;
  if (s.includes("camera") || s.includes("webcam")) return <Camera size={size} aria-hidden="true" />;
  if (s.includes("battery") || s.includes("power")) return <BatteryCharging size={size} aria-hidden="true" />;
  if (s.includes("cpu") || s.includes("chip") || s.includes("processor")) return <Cpu size={size} aria-hidden="true" />;
  if (s.includes("ssd") || s.includes("drive") || s.includes("storage")) return <HardDrive size={size} aria-hidden="true" />;
  if (s.includes("wifi") || s.includes("wi-fi") || s.includes("vpn") || s.includes("network")) return <Wifi size={size} aria-hidden="true" />;
  if (s.includes(".exe") || s.includes(".scr") || s.includes("suspicious") || s.includes("phish")) return <ShieldAlert size={size} aria-hidden="true" />;
  if (s.includes("password") || s.includes("passkey") || s.includes("encrypt") || s.includes("mfa")) return <Lock size={size} aria-hidden="true" />;
  if (s.includes("http") || s.includes("domain") || s.includes(".com") || s.includes("url")) return <Globe size={size} aria-hidden="true" />;
  if (s.includes(".pdf") || s.includes(".jpg") || s.includes("file") || s.includes("doc")) return <FileText size={size} aria-hidden="true" />;
  if (s.includes("safe") || s.includes("defense") || s.includes("protect")) return <ShieldCheck size={size} aria-hidden="true" />;
  return <Sparkles size={size} aria-hidden="true" />;
}

/** Small, scalable illustrations used throughout the game cards. */
function GameIllustration({ label }: { label: string }) {
  const name = label.toLowerCase();
  let drawing: React.ReactNode = null;
  if (name.includes("keyboard")) {
    drawing = (
      <g transform="rotate(-8 60 45)">
        <rect x="10" y="27" width="100" height="42" rx="8" fill="#5268C7" />
        <rect x="10" y="22" width="100" height="42" rx="8" fill="#C6D7FF" />
        {[0, 1, 2].map((row) => Array.from({ length: 10 }, (_, col) => (
          <rect key={`${row}-${col}`} x={17 + col * 8.7} y={28 + row * 8} width="6.2" height="5.4" rx="1.5" fill={row === 0 ? "#F7FAFF" : "#819DF1"} strokeWidth="1" />
        )))}
        <rect x="37" y="52" width="43" height="5" rx="2" fill="#F7FAFF" strokeWidth="1" />
        <rect x="87" y="52" width="14" height="5" rx="2" fill="#FFB951" strokeWidth="1" />
      </g>
    );
  } else if (name.includes("monitor") || name.includes("screen") || name.includes("display")) {
    drawing = (
      <g>
        <path d="M53 57h14l3 15H50z" fill="#819DF1" />
        <rect x="39" y="70" width="42" height="6" rx="3" fill="#C6D7FF" />
        <rect x="17" y="12" width="86" height="49" rx="7" fill="#5268C7" />
        <rect x="23" y="18" width="74" height="35" rx="3" fill="#66DDF0" />
        <path d="m26 45 18-16 14 11 13-13 22 19" fill="#8D77F4" strokeWidth="1.5" />
        <circle cx="82" cy="26" r="4" fill="#FFB951" strokeWidth="1" />
      </g>
    );
  } else if (name.includes("mouse")) {
    drawing = (
      <g transform="rotate(18 60 45)">
        <rect x="41" y="10" width="38" height="65" rx="19" fill="#5268C7" />
        <path d="M41 38V29a19 19 0 0 1 38 0v9z" fill="#C6D7FF" />
        <path d="M60 11v27" />
        <rect x="56" y="20" width="8" height="15" rx="4" fill="#FFB951" />
      </g>
    );
  } else if (name.includes("mic")) {
    drawing = (
      <g>
        <rect x="48" y="9" width="24" height="43" rx="12" fill="#A995FF" />
        <path d="M53 20h14m-14 7h14m-14 7h14" strokeWidth="2" />
        <path d="M41 34v5a19 19 0 0 0 38 0v-5M60 58v13m-14 3h28" strokeWidth="5" stroke="#5268C7" />
      </g>
    );
  } else if (name.includes("speaker") || name.includes("headphone")) {
    drawing = (
      <g>
        <rect x="29" y="10" width="62" height="66" rx="10" fill="#5268C7" />
        <circle cx="60" cy="49" r="17" fill="#C6D7FF" />
        <circle cx="60" cy="49" r="8" fill="#67DDEE" />
        <circle cx="60" cy="23" r="5" fill="#FFB951" />
      </g>
    );
  } else if (name.includes("cpu") || name.includes("processor") || name.includes("chip")) {
    drawing = (
      <g transform="rotate(-8 60 43)">
        {[0, 1, 2, 3, 4].map((n) => (
          <path key={n} d={`M${35 + n * 12} 12v10m0 43v10M23 ${25 + n * 10}h10m54 0h10`} stroke="#FFB951" strokeWidth="5" />
        ))}
        <rect x="31" y="20" width="58" height="47" rx="7" fill="#5268C7" />
        <rect x="39" y="26" width="42" height="34" rx="4" fill="#A995FF" />
        <path d="M48 36h24m-24 7h16m-16 7h20" stroke="#F7FAFF" strokeWidth="2" />
      </g>
    );
  } else if (name.includes("camera") || name.includes("webcam")) {
    drawing = (
      <g>
        <path d="M54 56h12l5 15H49z" fill="#5268C7" />
        <rect x="38" y="69" width="44" height="6" rx="3" fill="#819DF1" />
        <rect x="23" y="16" width="74" height="44" rx="20" fill="#A995FF" />
        <circle cx="60" cy="38" r="16" fill="#5268C7" />
        <circle cx="60" cy="38" r="9" fill="#67DDEE" />
        <circle cx="57" cy="35" r="3" fill="#F7FAFF" />
        <circle cx="84" cy="30" r="3" fill="#FFB951" />
      </g>
    );
  } else if (name.includes("printer")) {
    drawing = (
      <g>
        <rect x="37" y="8" width="46" height="32" rx="3" fill="#F7FAFF" />
        <rect x="19" y="29" width="82" height="34" rx="8" fill="#819DF1" />
        <rect x="33" y="49" width="54" height="8" rx="3" fill="#5268C7" />
        <path d="M39 53h42v22H39z" fill="#F7FAFF" />
        <circle cx="88" cy="39" r="3" fill="#FFB951" />
      </g>
    );
  }
  return (
    <span className={`game-illustration${drawing ? "" : " is-symbol"}`} aria-hidden="true">
      {drawing ? (
        <svg viewBox="0 0 120 86" fill="none" stroke="#253467" strokeWidth="2.3" strokeLinejoin="round" strokeLinecap="round">
          {drawing}
        </svg>
      ) : <ItemIcon label={label} size={40} />}
    </span>
  );
}

function MiniGameHud({
  current,
  total,
  streak,
}: {
  current: number;
  total: number;
  streak: number;
}) {
  const pct = total > 0 ? Math.min(100, Math.round((current / total) * 100)) : 0;
  return (
    <div className="mini-game-hud" aria-label={`Progress ${current} of ${total}`}>
      <div className="mini-game-progress-track" aria-hidden="true">
        <div className="mini-game-progress-fill" style={{ width: `${pct}%` }} />
      </div>
      <div className="mini-game-hud-pills">
        <span className="sort-progress-pill">{current} / {total}</span>
        {streak >= 2 && (
          <span className="mini-game-streak" key={streak}>
            <Flame size={13} aria-hidden="true" /> {streak}x Streak!
          </span>
        )}
      </div>
    </div>
  );
}

function MiniGameWinBanner({
  message,
  mistakes,
  onReplay,
}: {
  message: string;
  mistakes: number;
  onReplay: () => void;
}) {
  const stars = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
  return (
    <div className="mini-game-win-card" role="status">
      <div className="mini-game-confetti" aria-hidden="true">
        <span /><span /><span /><span /><span /><span />
      </div>
      <div className="mini-game-stars" aria-label={`${stars} out of 3 stars`}>
        {[1, 2, 3].map((n) => (
          <Star
            key={n}
            size={20}
            className={n <= stars ? "star-filled" : "star-empty"}
            fill={n <= stars ? "currentColor" : "none"}
            aria-hidden="true"
          />
        ))}
        <span className="mini-game-xp-pop">
          {mistakes === 0 ? "Perfect!" : "Cleared!"}
        </span>
      </div>
      <p className="mini-game-win-text">{message}</p>
      <button type="button" className="mini-game-replay-btn" onClick={onReplay}>
        <RotateCcw size={14} aria-hidden="true" /> Play Again
      </button>
    </div>
  );
}

export function LessonMiniGamePlayer({ game }: { game: LessonMiniGame }) {
  const [resetTick, setResetTick] = useState(0);
  const [muted, setMuted] = useState(false);

  const handleRestart = () => setResetTick((t) => t + 1);

  return (
    <section className="mini-game-card" aria-label={`Interactive game: ${game.title}`}>
      <div className="mini-game-header">
        <div className="mini-game-title-row">
          <span className="icon-tile mint mini-game-badge-icon"><Gamepad2 size={21} aria-hidden="true" /></span>
          <div>
            <p className="eyebrow">Play &amp; learn</p>
            <h3>{game.title}</h3>
          </div>
        </div>
        <div className="mini-game-header-actions">
          <button
            className="mini-game-reset"
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? "Unmute game sounds" : "Mute game sounds"}
            title={muted ? "Sound off" : "Sound on"}
          >
            {muted ? <VolumeX size={15} aria-hidden="true" /> : <Volume2 size={15} aria-hidden="true" />}
          </button>
          <button
            className="mini-game-reset"
            type="button"
            onClick={handleRestart}
            aria-label="Restart mini-game"
          >
            <RotateCcw size={15} aria-hidden="true" /> Restart
          </button>
        </div>
      </div>
      <p className="mini-game-prompt">{game.prompt}</p>
      {game.type === "sort" && <SortGame key={resetTick} game={game} muted={muted} onReplay={handleRestart} />}
      {game.type === "match" && <MatchGame key={resetTick} game={game} muted={muted} onReplay={handleRestart} />}
      {game.type === "sequence" && <SequenceGame key={resetTick} game={game} muted={muted} onReplay={handleRestart} />}
      {game.type === "scenario" && <ScenarioGame key={resetTick} game={game} muted={muted} onReplay={handleRestart} />}
    </section>
  );
}

function SortGame({
  game,
  muted,
  onReplay,
}: {
  game: Extract<LessonMiniGame, { type: "sort" }>;
  muted: boolean;
  onReplay: () => void;
}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [placed, setPlaced] = useState<{ label: string; bucket: 0 | 1 }[]>([]);
  const [streak, setStreak] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [shakeTick, setShakeTick] = useState(0);
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const dragStartRef = useRef<number | null>(null);

  const done = currentIndex >= game.items.length;
  const active = game.items[currentIndex];

  const handlePick = (bucketIndex: 0 | 1, btnEl?: HTMLButtonElement | null) => {
    btnEl?.blur();
    if (!active) return;
    if (active.bucketIndex === bucketIndex) {
      const nextIndex = currentIndex + 1;
      setPlaced((prev) => [...prev, { label: active.label, bucket: bucketIndex }]);
      setFeedback({ ok: true, text: `Nice! ${active.hint}` });
      setStreak((s) => s + 1);
      setCurrentIndex(nextIndex);
      setDragOffsetX(0);
      playGameTone(nextIndex >= game.items.length ? "win" : "ok", muted);
    } else {
      setStreak(0);
      setMistakes((m) => m + 1);
      setShakeTick((t) => t + 1);
      setDragOffsetX(0);
      setFeedback({ ok: false, text: `Try the other side! Hint: ${active.hint}` });
      playGameTone("wrong", muted);
    }
  };

  const swipeHint = dragOffsetX < -28 ? 0 : dragOffsetX > 28 ? 1 : null;

  return (
    <div className="mini-game-body">
      <MiniGameHud current={placed.length} total={game.items.length} streak={streak} />
      {!done && active ? (
        <div
          key={`${currentIndex}-${shakeTick}`}
          className={`sort-active-item${shakeTick > 0 && feedback && !feedback.ok ? " is-shaking" : " is-popping"}`}
          style={{
            transform: dragOffsetX !== 0 ? `translateX(${dragOffsetX}px) rotate(${dragOffsetX * 0.04}deg)` : undefined,
            touchAction: "pan-y",
          }}
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest("button")) return;
            dragStartRef.current = e.clientX;
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (dragStartRef.current === null) return;
            const delta = Math.max(-120, Math.min(120, e.clientX - dragStartRef.current));
            setDragOffsetX(delta);
          }}
          onPointerUp={(e) => {
            if (dragStartRef.current === null) return;
            const distance = e.clientX - dragStartRef.current;
            dragStartRef.current = null;
            if (distance <= -55) {
              handlePick(0);
            } else if (distance >= 55) {
              handlePick(1);
            } else {
              setDragOffsetX(0);
            }
          }}
          onPointerCancel={() => {
            dragStartRef.current = null;
            setDragOffsetX(0);
          }}
        >
          <div className="sort-card-kicker" aria-hidden="true">
            <span>Card {String(currentIndex + 1).padStart(2, "0")}</span>
          </div>
          <div className="sort-item-visual" data-tone={currentIndex % 4}>
            <span className="sort-orbit sort-orbit-one" aria-hidden="true">✦</span>
            <span className="sort-orbit sort-orbit-two" aria-hidden="true" />
            <GameIllustration label={active.label} />
          </div>
          <strong>{active.label}</strong>
          <span className="sort-swipe-tip"><ArrowLeft size={13} aria-hidden="true" /> Swipe or tap a choice <ArrowRight size={13} aria-hidden="true" /></span>
          <div className="sort-bucket-buttons">
            <button
              type="button"
              className={`sort-choice-btn is-bucket-a${swipeHint === 0 ? " is-hovered" : ""}`}
              onClick={(e) => handlePick(0, e.currentTarget)}
            >
              <ArrowDownToLine size={16} aria-hidden="true" />
              <span>{game.buckets[0]}</span>
            </button>
            <button
              type="button"
              className={`sort-choice-btn is-bucket-b${swipeHint === 1 ? " is-hovered" : ""}`}
              onClick={(e) => handlePick(1, e.currentTarget)}
            >
              <ArrowUpFromLine size={16} aria-hidden="true" />
              <span>{game.buckets[1]}</span>
            </button>
          </div>
        </div>
      ) : (
        <MiniGameWinBanner message={game.winMessage} mistakes={mistakes} onReplay={onReplay} />
      )}
      {feedback && !done && (
        <p className={`mini-game-feedback ${feedback.ok ? "is-ok" : "is-hint"}`} role="status">
          {feedback.text}
        </p>
      )}
      <div className="sort-buckets-preview">
        {([0, 1] as const).map((b) => {
          const itemsInBucket = placed.filter((p) => p.bucket === b);
          return (
            <div className={`sort-bucket-box ${b === 0 ? "is-bucket-a" : "is-bucket-b"}`} key={b}>
              <div className="sort-bucket-head">
                <strong>{game.buckets[b]}</strong>
                <span className="sort-bucket-count">{itemsInBucket.length}</span>
              </div>
              <div className="sort-bucket-tags">
                {itemsInBucket.map((p) => (
                  <span key={p.label} className="sort-tag">
                    <ItemIcon label={p.label} size={12} /> {p.label}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const MATCH_PAIR_COLORS = ["pair-0", "pair-1", "pair-2", "pair-3", "pair-4", "pair-5"];

function MatchGame({
  game,
  muted,
  onReplay,
}: {
  game: Extract<LessonMiniGame, { type: "match" }>;
  muted: boolean;
  onReplay: () => void;
}) {
  const rightChoices = useMemo(
    () => deterministicShuffle(game.pairs.map((p, idx) => ({ idx, text: p.right })), 2),
    [game.pairs],
  );
  const [selectedLeft, setSelectedLeft] = useState<number | null>(null);
  const [matched, setMatched] = useState<number[]>([]);
  const [wrongMsg, setWrongMsg] = useState<string | null>(null);
  const [streak, setStreak] = useState(0);
  const [mistakes, setMistakes] = useState(0);

  const done = matched.length === game.pairs.length;

  const handleRightClick = (rightIdx: number, btnEl: HTMLButtonElement) => {
    btnEl.blur();
    if (selectedLeft === null || matched.includes(rightIdx)) return;
    if (selectedLeft === rightIdx) {
      const next = [...matched, rightIdx];
      setMatched(next);
      setSelectedLeft(null);
      setWrongMsg(null);
      setStreak((s) => s + 1);
      playGameTone(next.length === game.pairs.length ? "win" : "ok", muted);
    } else {
      setStreak(0);
      setMistakes((m) => m + 1);
      setWrongMsg("Not quite that pair — try another match!");
      playGameTone("wrong", muted);
    }
  };

  return (
    <div className="mini-game-body">
      <MiniGameHud current={matched.length} total={game.pairs.length} streak={streak} />
      {done ? (
        <MiniGameWinBanner message={game.winMessage} mistakes={mistakes} onReplay={onReplay} />
      ) : (
        <div className="match-columns">
          <div className="match-col">
            <span className="match-col-label">1. Pick a card</span>
            {game.pairs.map((pair, idx) => {
              const isMatched = matched.includes(idx);
              const isSelected = selectedLeft === idx;
              const pairCls = isMatched ? ` is-matched ${MATCH_PAIR_COLORS[idx % MATCH_PAIR_COLORS.length]}` : "";
              return (
                <button
                  key={pair.left}
                  type="button"
                  disabled={isMatched}
                  className={`match-tile${isSelected ? " is-selected" : ""}${pairCls}`}
                  onClick={() => {
                    setSelectedLeft(idx);
                    setWrongMsg(null);
                  }}
                >
                  <GameIllustration label={pair.left} />
                  <span>{pair.left}</span>
                  {isMatched && <CheckCircle2 size={16} aria-hidden="true" />}
                </button>
              );
            })}
          </div>
          <div className="match-col">
            <span className="match-col-label">2. Tap its match</span>
            {rightChoices.map((choice) => {
              const isMatched = matched.includes(choice.idx);
              const pairCls = isMatched ? ` is-matched ${MATCH_PAIR_COLORS[choice.idx % MATCH_PAIR_COLORS.length]}` : "";
              return (
                <button
                  key={choice.text}
                  type="button"
                  disabled={isMatched || selectedLeft === null}
                  className={`match-tile${pairCls}`}
                  onClick={(e) => handleRightClick(choice.idx, e.currentTarget)}
                >
                  {isMatched && <CheckCircle2 size={14} aria-hidden="true" />}
                  <span>{choice.text}</span>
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

function SequenceGame({
  game,
  muted,
  onReplay,
}: {
  game: Extract<LessonMiniGame, { type: "sequence" }>;
  muted: boolean;
  onReplay: () => void;
}) {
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
  const [mistakes, setMistakes] = useState(0);

  const rightCount = order.filter((stepIdx, pos) => stepIdx === pos).length;

  const move = (pos: number, dir: -1 | 1) => {
    const target = pos + dir;
    if (target < 0 || target >= order.length) return;
    const next = [...order];
    [next[pos], next[target]] = [next[target], next[pos]];
    setOrder(next);
    setChecked(null);
  };

  const checkOrder = () => {
    const ok = order.every((val, idx) => val === idx);
    setChecked(ok);
    if (ok) {
      playGameTone("win", muted);
    } else {
      setMistakes((m) => m + 1);
      playGameTone("wrong", muted);
    }
  };

  return (
    <div className="mini-game-body">
      <MiniGameHud current={checked === null ? 0 : rightCount} total={game.steps.length} streak={checked ? game.steps.length : 0} />
      <ol className="sequence-list">
        {order.map((stepIdx, pos) => (
          <li
            key={stepIdx}
            className={`sequence-item${checked === true ? " is-correct" : checked === false && stepIdx === pos ? " is-correct" : ""}`}
          >
            <span className="sequence-pos">{pos + 1}</span>
            <GameIllustration label={game.steps[stepIdx]} />
            <span className="sequence-text">{game.steps[stepIdx]}</span>
            <div className="sequence-arrows">
              <button
                type="button"
                className="icon-mini-btn"
                disabled={pos === 0 || checked === true}
                onClick={() => move(pos, -1)}
                aria-label="Move step up"
              >
                <ArrowUp size={15} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="icon-mini-btn"
                disabled={pos === order.length - 1 || checked === true}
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
          <MiniGameWinBanner message={game.winMessage} mistakes={mistakes} onReplay={onReplay} />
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

function ScenarioGame({
  game,
  muted,
  onReplay,
}: {
  game: Extract<LessonMiniGame, { type: "scenario" }>;
  muted: boolean;
  onReplay: () => void;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const chosen = picked !== null ? game.options[picked] : null;

  const handleChoose = (idx: number, btnEl: HTMLButtonElement) => {
    btnEl.blur();
    setPicked(idx);
    if (game.options[idx].correct) {
      playGameTone("win", muted);
    } else {
      setMistakes((m) => m + 1);
      playGameTone("wrong", muted);
    }
  };

  return (
    <div className="mini-game-body">
      <div className="scenario-story-pill">
        <span className="scenario-story-icon"><Lightbulb size={26} aria-hidden="true" /></span>
        <span>Pick the smartest move below</span>
      </div>
      <div className="scenario-options">
        {game.options.map((opt, idx) => (
          <button
            key={opt.label}
            type="button"
            className={`scenario-option${picked === idx ? (opt.correct ? " is-correct" : " is-wrong") : ""}`}
            onClick={(e) => handleChoose(idx, e.currentTarget)}
          >
            <span className="scenario-letter">{String.fromCharCode(65 + idx)}</span>
            <GameIllustration label={opt.label} />
            <span>{opt.label}</span>
          </button>
        ))}
      </div>
      {chosen && (
        chosen.correct ? (
          <MiniGameWinBanner
            message={`${chosen.feedback} ${game.winMessage}`}
            mistakes={mistakes}
            onReplay={onReplay}
          />
        ) : (
          <div className="mini-game-feedback is-hint" role="status">
            <span>{chosen.feedback}</span>
          </div>
        )
      )}
    </div>
  );
}
