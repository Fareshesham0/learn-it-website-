"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Apple,
  ArrowRightLeft,
  CheckCircle2,
  ExternalLink,
  Flame,
  Keyboard,
  Monitor,
  RotateCcw,
  Search,
  Sparkles,
  Terminal,
  Trophy,
} from "lucide-react";
import { recordShortcutAttemptAction } from "@/app/actions/shortcuts";
import type { DifficultyLabel, ShortcutOs } from "@/lib/supabase/database.types";

export type ShortcutRow = {
  id: string;
  slug: string;
  os: ShortcutOs;
  category: string;
  action: string;
  keys: string[];
  key_codes: string[];
  browser_reserved: boolean;
  description: string;
  difficulty: DifficultyLabel;
  equivalent_group: string | null;
  source_title: string;
  source_url: string;
  sort_order: number;
};

export type ShortcutProgressMap = Record<
  string,
  { correct_count: number; attempts: number; mastered: boolean }
>;

const OS_META: Record<ShortcutOs, { label: string; badge: string; icon: typeof Monitor }> = {
  windows: { label: "Windows", badge: "Microsoft Official", icon: Monitor },
  macos: { label: "macOS", badge: "Apple Support 102650", icon: Apple },
  linux: { label: "Linux (GNOME)", badge: "GNOME / Ubuntu Docs", icon: Terminal },
};

const STORAGE_OS_KEY = "learn-it-preferred-os";
const STORAGE_PROGRESS_KEY = "learn-it-shortcut-progress";

function normalizeKey(e: KeyboardEvent): string | null {
  if (e.key === "Control") return "Control";
  if (e.key === "Meta") return "Meta";
  if (e.key === "Alt") return "Alt";
  if (e.key === "Shift") return "Shift";
  if (e.key === " ") return " ";
  if (e.key === "Escape") return "Escape";
  if (e.key === "Enter") return "Enter";
  if (e.key === "Tab") return "Tab";
  if (e.key === "PrintScreen") return "PrintScreen";
  if (e.key.startsWith("Arrow")) return e.key;
  if (/^F\d{1,2}$/i.test(e.key)) return e.key.toUpperCase();
  if (e.key.length === 1) return e.key.toLowerCase();
  return null;
}

export function ShortcutsStudio({
  shortcuts,
  initialProgress,
  authenticated,
}: {
  shortcuts: ShortcutRow[];
  initialProgress: ShortcutProgressMap;
  authenticated: boolean;
}) {
  const [tab, setTab] = useState<"library" | "trainer">("library");
  const [os, setOs] = useState<ShortcutOs>("windows");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [difficulty, setDifficulty] = useState<"All" | DifficultyLabel>("All");
  const [compareGroup, setCompareGroup] = useState<string | null>(null);
  const [progress, setProgress] = useState<ShortcutProgressMap>(initialProgress);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const savedOs = window.localStorage.getItem(STORAGE_OS_KEY);
        if (savedOs === "windows" || savedOs === "macos" || savedOs === "linux") {
          setOs(savedOs);
        }
        if (!authenticated) {
          const raw = window.localStorage.getItem(STORAGE_PROGRESS_KEY);
          if (raw) setProgress(JSON.parse(raw));
        }
      } catch {
        // Ignore storage errors.
      }
    });
  }, [authenticated]);

  const handleSelectOs = (nextOs: ShortcutOs) => {
    setOs(nextOs);
    setCategory("All");
    try {
      window.localStorage.setItem(STORAGE_OS_KEY, nextOs);
    } catch {
      // Ignore.
    }
  };

  const osShortcuts = useMemo(() => shortcuts.filter((s) => s.os === os), [shortcuts, os]);
  const categories = useMemo(
    () => ["All", ...Array.from(new Set(osShortcuts.map((s) => s.category)))],
    [osShortcuts],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return osShortcuts.filter((s) => {
      if (category !== "All" && s.category !== category) return false;
      if (difficulty !== "All" && s.difficulty !== difficulty) return false;
      if (!q) return true;
      return (
        s.action.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.keys.join(" ").toLowerCase().includes(q)
      );
    });
  }, [osShortcuts, category, difficulty, search]);

  const equivalentsByGroup = useMemo(() => {
    const map = new Map<string, ShortcutRow[]>();
    for (const s of shortcuts) {
      if (!s.equivalent_group) continue;
      const list = map.get(s.equivalent_group) ?? [];
      list.push(s);
      map.set(s.equivalent_group, list);
    }
    return map;
  }, [shortcuts]);

  const masteredCount = useMemo(
    () => osShortcuts.filter((s) => progress[s.id]?.mastered).length,
    [osShortcuts, progress],
  );

  const saveAttempt = useCallback(
    async (shortcutId: string, correct: boolean) => {
      setProgress((prev) => {
        const cur = prev[shortcutId] ?? { correct_count: 0, attempts: 0, mastered: false };
        const nextCorrect = cur.correct_count + (correct ? 1 : 0);
        const nextState = {
          ...prev,
          [shortcutId]: {
            correct_count: nextCorrect,
            attempts: cur.attempts + 1,
            mastered: nextCorrect >= 2,
          },
        };
        if (!authenticated) {
          try {
            window.localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(nextState));
          } catch {
            // Ignore.
          }
        }
        return nextState;
      });
      if (authenticated) {
        await recordShortcutAttemptAction({ shortcutId, correct });
      }
    },
    [authenticated],
  );

  const activeOsMeta = OS_META[os];
  const activeSourceUrl = osShortcuts[0]?.source_url ?? "https://support.microsoft.com/";
  const activeSourceTitle = osShortcuts[0]?.source_title ?? activeOsMeta.badge;
  const compareItems = compareGroup ? equivalentsByGroup.get(compareGroup) ?? [] : [];

  return (
    <div className="shortcuts-studio">
      <div className="studio-mode-bar" role="tablist" aria-label="Shortcuts mode">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "library"}
          className={`studio-tab${tab === "library" ? " is-active" : ""}`}
          onClick={() => setTab("library")}
        >
          <Search size={16} aria-hidden="true" /> Reference Library
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "trainer"}
          className={`studio-tab${tab === "trainer" ? " is-active" : ""}`}
          onClick={() => setTab("trainer")}
        >
          <Keyboard size={16} aria-hidden="true" /> Shortcut Trainer
        </button>
      </div>

      <div className="os-switcher-grid" role="group" aria-label="Operating system">
        {(["windows", "macos", "linux"] as ShortcutOs[]).map((key) => {
          const meta = OS_META[key];
          const Icon = meta.icon;
          const count = shortcuts.filter((s) => s.os === key).length;
          const osDone = shortcuts.filter((s) => s.os === key && progress[s.id]?.mastered).length;
          return (
            <button
              key={key}
              type="button"
              aria-pressed={os === key}
              className={`os-pill-card${os === key ? " is-active" : ""}`}
              onClick={() => handleSelectOs(key)}
            >
              <span className={`icon-tile ${key === "windows" ? "blue" : key === "macos" ? "peach" : "mint"}`}>
                <Icon size={21} aria-hidden="true" />
              </span>
              <span className="os-pill-copy">
                <strong>{meta.label}</strong>
                <small>{count} shortcuts · {osDone} mastered</small>
              </span>
            </button>
          );
        })}
      </div>

      {tab === "library" ? (
        <section className="shortcuts-library">
          <div className="shortcuts-filter-row">
            <label className="search-input">
              <Search size={18} aria-hidden="true" />
              <span className="sr-only">Search shortcuts</span>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Search ${activeOsMeta.label} shortcuts (e.g., screenshot, lock, tab)...`}
              />
            </label>
            <select
              className="filter-select"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as "All" | DifficultyLabel)}
              aria-label="Filter by difficulty"
            >
              <option value="All">All levels</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>

          <div className="chip-filter-row" role="group" aria-label="Filter by category">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`filter-chip${category === cat ? " is-active" : ""}`}
                onClick={() => setCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="shortcuts-count-row">
            <span>Showing <strong>{filtered.length}</strong> of {osShortcuts.length} {activeOsMeta.label} shortcuts · <strong>{masteredCount}</strong> mastered</span>
            <a href={activeSourceUrl} target="_blank" rel="noopener noreferrer" className="source-inline-link">
              {activeSourceTitle} <ExternalLink size={13} aria-hidden="true" />
            </a>
          </div>

          {compareGroup && compareItems.length > 0 && (
            <div className="compare-os-drawer" role="region" aria-label="Cross-OS shortcut comparison">
              <div className="compare-os-head">
                <strong><ArrowRightLeft size={16} aria-hidden="true" /> Equivalent across all 3 operating systems</strong>
                <button type="button" className="mini-game-reset" onClick={() => setCompareGroup(null)}>
                  Close
                </button>
              </div>
              <div className="compare-os-grid">
                {(["windows", "macos", "linux"] as ShortcutOs[]).map((itemOs) => {
                  const hit = compareItems.find((i) => i.os === itemOs);
                  return (
                    <div className="compare-os-cell" key={itemOs}>
                      <span className="eyebrow">{OS_META[itemOs].label}</span>
                      {hit ? (
                        <>
                          <div className="keycap-row">
                            {hit.keys.map((k, idx) => (
                              <span key={`${k}-${idx}`} className="keycap-wrap">
                                <kbd className="keycap">{k}</kbd>
                                {idx < hit.keys.length - 1 && <span className="keycap-plus">+</span>}
                              </span>
                            ))}
                          </div>
                          <small>{hit.action}</small>
                        </>
                      ) : (
                        <small>No direct built-in equivalent</small>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="shortcuts-grid">
            {filtered.map((s) => {
              const mastered = progress[s.id]?.mastered;
              const hasCompare = s.equivalent_group && (equivalentsByGroup.get(s.equivalent_group)?.length ?? 0) > 1;
              return (
                <article className="shortcut-card" key={s.id}>
                  <div className="shortcut-card-top">
                    <span className="status-badge status-neutral">{s.category}</span>
                    <span className={`status-badge status-${s.difficulty === "Beginner" ? "success" : s.difficulty === "Advanced" ? "warning" : "info"}`}>
                      {s.difficulty}
                    </span>
                  </div>
                  <h3>{s.action}</h3>
                  <div className="keycap-row" aria-label={`Keys: ${s.keys.join(" plus ")}`}>
                    {s.keys.map((k, idx) => (
                      <span key={`${k}-${idx}`} className="keycap-wrap">
                        <kbd className="keycap">{k}</kbd>
                        {idx < s.keys.length - 1 && <span className="keycap-plus">+</span>}
                      </span>
                    ))}
                  </div>
                  <p>{s.description}</p>
                  <div className="shortcut-card-foot">
                    {mastered ? (
                      <span className="mastered-pill"><CheckCircle2 size={13} aria-hidden="true" /> Mastered</span>
                    ) : (
                      <span className="unmastered-label">{s.browser_reserved ? "Practice via tap keys" : "Live key capture"}</span>
                    )}
                    {hasCompare && (
                      <button
                        type="button"
                        className="compare-link-btn"
                        onClick={() => setCompareGroup(s.equivalent_group)}
                      >
                        <ArrowRightLeft size={13} aria-hidden="true" /> Compare OS
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
          {filtered.length === 0 && (
            <p className="inline-note">No shortcuts matched &ldquo;{search}&rdquo;. Try another keyword or reset filters.</p>
          )}
        </section>
      ) : (
        <ShortcutTrainer
          osLabel={activeOsMeta.label}
          pool={osShortcuts}
          onAttempt={saveAttempt}
        />
      )}
    </div>
  );
}

function ShortcutTrainer({
  osLabel,
  pool,
  onAttempt,
}: {
  osLabel: string;
  pool: ShortcutRow[];
  onAttempt: (shortcutId: string, correct: boolean) => Promise<void>;
}) {
  const [roundSize, setRoundSize] = useState(8);
  const [sessionId, setSessionId] = useState(0);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [pressedLabels, setPressedLabels] = useState<string[]>([]);
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [attemptsCount, setAttemptsCount] = useState(0);

  const deck = useMemo(() => {
    const copy = [...pool];
    // Deterministic-ish rotation based on sessionId so re-renders never reshuffle mid-round.
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = (i * 7 + sessionId * 13 + 3) % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy.slice(0, Math.min(roundSize, copy.length));
  }, [pool, roundSize, sessionId]);

  const current = deck[index];
  const finished = index >= deck.length;

  const advance = useCallback(
    (ok: boolean, msg: string) => {
      if (!current) return;
      setFeedback({ ok, msg });
      setAttemptsCount((a) => a + 1);
      if (ok) {
        setScore((s) => s + 1);
        setStreak((st) => {
          const next = st + 1;
          setBestStreak((b) => Math.max(b, next));
          return next;
        });
      } else {
        setStreak(0);
      }
      void onAttempt(current.id, ok);
      setTimeout(() => {
        setFeedback(null);
        setShowHint(false);
        setPressedLabels([]);
        setIndex((i) => i + 1);
      }, 950);
    },
    [current, onAttempt],
  );

  useEffect(() => {
    if (finished || !current || feedback) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;

      const pressedSet = new Set<string>();
      const labels: string[] = [];
      if (e.ctrlKey) { pressedSet.add("Control"); labels.push("Ctrl"); }
      if (e.metaKey) { pressedSet.add("Meta"); labels.push(osLabel === "macOS" ? "Cmd" : "Win/Super"); }
      if (e.altKey) { pressedSet.add("Alt"); labels.push(osLabel === "macOS" ? "Option" : "Alt"); }
      if (e.shiftKey) { pressedSet.add("Shift"); labels.push("Shift"); }

      const main = normalizeKey(e);
      if (main && !["Control", "Meta", "Alt", "Shift"].includes(main)) {
        pressedSet.add(main);
        labels.push(main === " " ? "Space" : main.length === 1 ? main.toUpperCase() : main);
      }
      setPressedLabels(labels);

      if (!current.browser_reserved) {
        const expected = current.key_codes;
        if (expected.length === pressedSet.size && expected.every((k) => pressedSet.has(k))) {
          e.preventDefault();
          advance(true, `Exact match! ${current.keys.join(" + ")}`);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [current, finished, feedback, osLabel, advance]);

  const tapKeyChoices = useMemo(() => {
    if (!current) return [];
    const extras = ["Ctrl", "Cmd", "Alt", "Option", "Shift", "Win", "Super", "Tab", "Esc", "F2", "S", "L", "W", "T", "N", "Q", "E", "D"];
    const poolKeys = new Set<string>(current.keys);
    for (const ex of extras) {
      if (poolKeys.size >= 8) break;
      poolKeys.add(ex);
    }
    return Array.from(poolKeys).sort();
  }, [current]);

  const toggleTapKey = (label: string) => {
    if (feedback || !current) return;
    const next = pressedLabels.includes(label)
      ? pressedLabels.filter((k) => k !== label)
      : [...pressedLabels, label];
    setPressedLabels(next);

    if (next.length === current.keys.length && current.keys.every((k) => next.includes(k))) {
      advance(true, `Nice! ${current.keys.join(" + ")}`);
    }
  };

  const restart = () => {
    setSessionId((s) => s + 1);
    setIndex(0);
    setScore(0);
    setStreak(0);
    setAttemptsCount(0);
    setPressedLabels([]);
    setShowHint(false);
    setFeedback(null);
  };

  return (
    <section className="trainer-card" aria-label="Interactive Shortcut Trainer">
      <div className="trainer-top">
        <div>
          <p className="eyebrow">{osLabel} Trainer</p>
          <h2>Practice until it feels automatic</h2>
        </div>
        <div className="trainer-stats">
          <span><Trophy size={15} aria-hidden="true" /> {score}/{deck.length}</span>
          <span><Flame size={15} aria-hidden="true" /> Streak {streak}</span>
          <select
            className="filter-select"
            aria-label="Round length"
            value={roundSize}
            onChange={(e) => {
              setRoundSize(Number(e.target.value));
              setIndex(0);
              setScore(0);
              setAttemptsCount(0);
            }}
          >
            <option value={5}>5 cards</option>
            <option value={8}>8 cards</option>
            <option value={12}>12 cards</option>
          </select>
        </div>
      </div>

      {finished ? (
        <div className="trainer-finish">
          <Sparkles size={28} aria-hidden="true" />
          <h3>Round Complete!</h3>
          <p>
            You scored <strong>{score} / {deck.length}</strong> (
            {attemptsCount > 0 ? Math.round((score / attemptsCount) * 100) : 0}% accuracy · best streak {bestStreak}).
          </p>
          <button type="button" className="button button-primary" onClick={restart}>
            <RotateCcw size={16} aria-hidden="true" /> Start another round
          </button>
        </div>
      ) : (
        <div className="trainer-stage">
          <div className="trainer-progress-label">
            Card {index + 1} of {deck.length} · <span className="status-badge status-neutral">{current.category}</span>
          </div>
          <h3 className="trainer-prompt">{current.action}</h3>
          <p className="trainer-desc">{current.description}</p>

          <div className="trainer-keys-preview" aria-live="polite">
            {pressedLabels.length > 0 ? (
              pressedLabels.map((k, idx) => (
                <span className="keycap-wrap" key={`${k}-${idx}`}>
                  <kbd className="keycap is-active">{k}</kbd>
                  {idx < pressedLabels.length - 1 && <span className="keycap-plus">+</span>}
                </span>
              ))
            ) : (
              <span className="trainer-placeholder">
                {current.browser_reserved
                  ? "This shortcut is reserved by browsers — tap the matching keys below!"
                  : "Press the shortcut on your keyboard — or tap keys below"}
              </span>
            )}
          </div>

          <div className="trainer-tap-grid" role="group" aria-label="Tap shortcut keys">
            {tapKeyChoices.map((keyLabel) => (
              <button
                key={keyLabel}
                type="button"
                className={`tap-key-btn${pressedLabels.includes(keyLabel) ? " is-selected" : ""}`}
                onClick={() => toggleTapKey(keyLabel)}
              >
                {keyLabel}
              </button>
            ))}
          </div>

          {showHint && (
            <p className="trainer-hint-box">
              Hint: <strong>{current.keys.join(" + ")}</strong>
            </p>
          )}
          {feedback && (
            <p className={`mini-game-feedback ${feedback.ok ? "is-ok" : "is-hint"}`} role="status">
              {feedback.msg}
            </p>
          )}

          <div className="trainer-actions">
            <button type="button" className="button button-secondary" onClick={() => setShowHint(true)}>
              Show hint
            </button>
            <button type="button" className="button button-secondary" onClick={() => setPressedLabels([])}>
              Clear keys
            </button>
            <button
              type="button"
              className="button button-secondary"
              onClick={() => advance(false, `Answer was ${current.keys.join(" + ")}`)}
            >
              Skip &amp; reveal
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
