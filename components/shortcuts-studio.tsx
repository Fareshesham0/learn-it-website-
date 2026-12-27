"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Apple,
  ArrowRightLeft,
  Award,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Flame,
  Keyboard,
  Monitor,
  RotateCcw,
  Search,
  Shuffle,
  Sparkles,
  Terminal,
  Trophy,
} from "lucide-react";
import { awardActivityXpAction } from "@/app/actions/gamification";
import { importGuestShortcutProgressAction, recordShortcutAttemptAction } from "@/app/actions/shortcuts";
import { VisualKeyboard } from "@/components/visual-keyboard";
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
const STORAGE_DAILY_KEY = "learn-it-daily-shortcut-done";
/** Skipping through every card must not earn the daily reward. */
const DAILY_PASS_SCORE = 3;

function getUtcDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function getDailySeed(dateStr: string): number {
  let hash = 0;
  for (let i = 0; i < dateStr.length; i += 1) {
    hash = (hash * 31 + dateStr.charCodeAt(i)) >>> 0;
  }
  return hash;
}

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

const KEY_BY_CODE: Record<string, string> = {
  Period: ".",
  Comma: ",",
  Slash: "/",
  Backquote: "`",
  Minus: "-",
  Equal: "=",
  Semicolon: ";",
  Quote: "'",
  BracketLeft: "[",
  BracketRight: "]",
  Backslash: "\\",
};

/** Shift and Option change the typed character ("." becomes ">"), so also go by the key itself. */
function physicalKey(e: KeyboardEvent): string | null {
  const plain = e.code.match(/^(?:Key|Digit)(.)$/)?.[1];
  return plain ? plain.toLowerCase() : KEY_BY_CODE[e.code] ?? null;
}

function readStoredProgress(): ShortcutProgressMap {
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(STORAGE_PROGRESS_KEY) ?? "{}");
    return stored && typeof stored === "object" && !Array.isArray(stored) ? (stored as ShortcutProgressMap) : {};
  } catch {
    return {};
  }
}

/** Keeps the further-along entry of each shortcut, so practice in another tab isn't overwritten. */
function mergeProgress(shown: ShortcutProgressMap, stored: ShortcutProgressMap): ShortcutProgressMap {
  const merged = { ...shown };
  for (const [id, entry] of Object.entries(stored)) {
    if (!merged[id] || (entry?.attempts ?? 0) > merged[id].attempts) merged[id] = entry;
  }
  return merged;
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
  const [tab, setTab] = useState<"library" | "trainer" | "daily">("library");
  const [os, setOs] = useState<ShortcutOs>("windows");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [difficulty, setDifficulty] = useState<"All" | DifficultyLabel>("All");
  const [compareGroup, setCompareGroup] = useState<string | null>(null);
  const [previewShortcutId, setPreviewShortcutId] = useState<string | null>(null);
  const [progress, setProgress] = useState<ShortcutProgressMap>(initialProgress);
  const [xpToast, setXpToast] = useState<string | null>(null);
  const [dailyDoneDate, setDailyDoneDate] = useState<string | null>(null);

  const todayKey = getUtcDateKey();

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const savedOs = window.localStorage.getItem(STORAGE_OS_KEY);
        if (savedOs === "windows" || savedOs === "macos" || savedOs === "linux") {
          setOs(savedOs);
        }
        const savedDaily = window.localStorage.getItem(STORAGE_DAILY_KEY);
        if (savedDaily) setDailyDoneDate(savedDaily);
        if (!authenticated) {
          setProgress(readStoredProgress());
        }
      } catch {
        // Ignore storage errors.
      }
    });
  }, [authenticated]);

  const handleSelectOs = (nextOs: ShortcutOs) => {
    setOs(nextOs);
    setCategory("All");
    setPreviewShortcutId(null);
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

  const previewShortcut = useMemo(
    () =>
      (previewShortcutId ? osShortcuts.find((s) => s.id === previewShortcutId) : undefined) ??
      filtered[0] ??
      osShortcuts[0],
    [osShortcuts, filtered, previewShortcutId],
  );

  const dailyDeck = useMemo(() => {
    const copy = [...osShortcuts];
    const seed = getDailySeed(`${todayKey}:${os}`);
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = (seed + i * 2654435761) % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy.slice(0, Math.min(5, copy.length));
  }, [osShortcuts, todayKey, os]);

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

  const progressRef = useRef(progress);
  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);

  // After signing in, add what was practised as a guest to the account
  const importing = useRef(false);
  useEffect(() => {
    if (!authenticated || importing.current) return;
    let guestProgress: ShortcutProgressMap;
    try {
      guestProgress = JSON.parse(window.localStorage.getItem(STORAGE_PROGRESS_KEY) ?? "{}");
    } catch {
      return;
    }
    if (!guestProgress || Object.keys(guestProgress).length === 0) return;
    importing.current = true;
    importGuestShortcutProgressAction(guestProgress)
      .then((res) => {
        if (!res.ok) return;
        window.localStorage.removeItem(STORAGE_PROGRESS_KEY);
        setProgress((prev) => ({ ...prev, ...res.progress }));
        setXpToast(`Your practice from before signing in is saved.${res.xpAwarded > 0 ? ` +${res.xpAwarded} XP` : ""}`);
      })
      .catch(() => {
        // Still in this browser, so the next visit tries again.
      })
      .finally(() => {
        importing.current = false;
      });
  }, [authenticated]);

  const saveAttempt = useCallback(
    async (shortcutId: string, correct: boolean) => {
      const known = authenticated ? progressRef.current : mergeProgress(progressRef.current, readStoredProgress());
      const before = known[shortcutId] ?? { correct_count: 0, attempts: 0, mastered: false };
      const correctCount = before.correct_count + (correct ? 1 : 0);
      const next = {
        ...known,
        [shortcutId]: { correct_count: correctCount, attempts: before.attempts + 1, mastered: correctCount >= 2 },
      };
      progressRef.current = next;
      setProgress(next);

      if (authenticated) {
        const res = await recordShortcutAttemptAction({ shortcutId, correct }).catch(() => null);
        if (!res) {
          setXpToast("That answer couldn't be saved. Check your connection.");
          return;
        }
        if (res.xpAwarded && res.xpAwarded > 0) {
          setXpToast(
            `Shortcut mastered! +${res.xpAwarded} XP${res.badgeAwarded ? ` · Badge unlocked: ${res.badgeAwarded}` : ""}`,
          );
        }
        return;
      }
      try {
        window.localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(next));
      } catch {
        // Storage is full or blocked; progress still counts until the page closes.
      }
      if (next[shortcutId].mastered && !before.mastered) {
        setXpToast("Shortcut mastered! Sign in to earn +10 XP per mastered shortcut.");
      }
    },
    [authenticated],
  );

  const handleDailyComplete = useCallback(async (correctCount: number) => {
    if (correctCount < DAILY_PASS_SCORE) {
      setXpToast(`${correctCount} right this time. Get at least ${DAILY_PASS_SCORE} of 5 without skipping to finish today's challenge.`);
      return;
    }
    setDailyDoneDate(todayKey);
    try {
      window.localStorage.setItem(STORAGE_DAILY_KEY, todayKey);
    } catch {
      // Ignore.
    }
    if (authenticated) {
      const res = await awardActivityXpAction({
        eventType: "daily_shortcut_completed",
        eventKey: `daily-shortcut:${todayKey}`,
        badgeSlug: "shortcut-sprinter",
      }).catch(() => ({ message: "Well done! Your XP couldn\'t be saved. Check your connection, then try again." }));
      setXpToast(res.message);
    } else {
      setXpToast("Daily Challenge complete! Sign in to claim +25 XP and the Shortcut Sprinter badge.");
    }
  }, [authenticated, todayKey]);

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
          <Keyboard size={16} aria-hidden="true" /> Practice Trainer
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "daily"}
          className={`studio-tab${tab === "daily" ? " is-active" : ""}`}
          onClick={() => setTab("daily")}
        >
          <Calendar size={16} aria-hidden="true" /> Daily Challenge
          {dailyDoneDate === todayKey ? " ✓" : " (+25 XP)"}
        </button>
      </div>

      {xpToast && (
        <div className="lab-xp-banner" role="status" style={{ marginBottom: 14 }}>
          <Award size={17} aria-hidden="true" /> <strong>{xpToast}</strong>
        </div>
      )}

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

      {tab === "library" && (
        <section className="shortcuts-library">
          {previewShortcut && (
            <VisualKeyboard
              os={os}
              targetKeys={previewShortcut.keys}
              caption={`Previewing ${activeOsMeta.label}: ${previewShortcut.action} (${previewShortcut.keys.join(" + ")}) — click or hover any card below`}
            />
          )}

          <div className="shortcuts-filter-row" style={{ marginTop: 16 }}>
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
            <span>Showing <strong>{filtered.length}</strong> of {osShortcuts.length} {activeOsMeta.label} shortcuts · <strong>{masteredCount}</strong> mastered (+10 XP each)</span>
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

          <h2 className="sr-only">All shortcuts</h2>
          <div className="shortcuts-grid">
            {filtered.map((s) => {
              const mastered = progress[s.id]?.mastered;
              const isSelected = previewShortcut?.id === s.id;
              const hasCompare = s.equivalent_group && (equivalentsByGroup.get(s.equivalent_group)?.length ?? 0) > 1;
              return (
                <article
                  className={`shortcut-card${isSelected ? " is-previewed" : ""}`}
                  key={s.id}
                  onMouseEnter={() => setPreviewShortcutId(s.id)}
                  onClick={() => setPreviewShortcutId(s.id)}
                >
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
                      <span className="unmastered-label">{s.browser_reserved ? "Tap keys to practice" : "Live key capture"}</span>
                    )}
                    {hasCompare && (
                      <button
                        type="button"
                        className="compare-link-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          setCompareGroup(s.equivalent_group);
                        }}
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
      )}

      {tab === "trainer" && (
        <ShortcutTrainer
          key={`trainer-${os}`}
          os={os}
          osLabel={activeOsMeta.label}
          pool={osShortcuts}
          modeLabel="Practice Trainer"
          onAttempt={saveAttempt}
        />
      )}

      {tab === "daily" && (
        <ShortcutTrainer
          key={`daily-${os}-${todayKey}`}
          os={os}
          osLabel={activeOsMeta.label}
          pool={dailyDeck}
          fixedDeck
          modeLabel={`Daily Shortcut Challenge · ${todayKey}`}
          dailyCompleted={dailyDoneDate === todayKey}
          onAttempt={saveAttempt}
          onCompleteRound={handleDailyComplete}
        />
      )}
    </div>
  );
}

function ShortcutTrainer({
  os,
  osLabel,
  pool,
  fixedDeck = false,
  modeLabel,
  dailyCompleted = false,
  onAttempt,
  onCompleteRound,
}: {
  os: ShortcutOs;
  osLabel: string;
  pool: ShortcutRow[];
  fixedDeck?: boolean;
  modeLabel: string;
  dailyCompleted?: boolean;
  onAttempt: (shortcutId: string, correct: boolean) => Promise<void>;
  onCompleteRound?: (correctCount: number) => Promise<void>;
}) {
  const [roundSize, setRoundSize] = useState(fixedDeck ? pool.length : 8);
  const [randomized, setRandomized] = useState(true);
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
    if (!fixedDeck && randomized) {
      for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = (i * 7 + sessionId * 13 + 3) % (i + 1);
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
    }
    return copy.slice(0, Math.min(fixedDeck ? copy.length : roundSize, copy.length));
  }, [pool, roundSize, sessionId, fixedDeck, randomized]);

  const current = deck[index];
  const finished = index >= deck.length;

  // Set while an answer is being shown, so fast repeated clicks can't skip several cards
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const cancelAdvance = () => {
    clearTimeout(advanceTimer.current);
    advanceTimer.current = undefined;
  };
  useEffect(() => cancelAdvance, []);

  const advance = useCallback(
    (ok: boolean, msg: string) => {
      if (!current || advanceTimer.current) return;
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
      const isLast = index + 1 >= deck.length;
      const correctCount = score + (ok ? 1 : 0);
      advanceTimer.current = setTimeout(() => {
        advanceTimer.current = undefined;
        setFeedback(null);
        setShowHint(false);
        setPressedLabels([]);
        setIndex((i) => i + 1);
        if (isLast && onCompleteRound) {
          void onCompleteRound(correctCount);
        }
      }, 900);
    },
    [current, score, onAttempt, index, deck.length, onCompleteRound],
  );


  useEffect(() => {
    if (finished || !current || feedback) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;

      const pressedSet = new Set<string>();
      const labels: string[] = [];
      if (e.ctrlKey) { pressedSet.add("Control"); labels.push("Ctrl"); }
      if (e.metaKey) { pressedSet.add("Meta"); labels.push(osLabel === "macOS" ? "Cmd" : osLabel === "Windows" ? "Win" : "Super"); }
      if (e.altKey) { pressedSet.add("Alt"); labels.push(osLabel === "macOS" ? "Option" : "Alt"); }
      if (e.shiftKey) { pressedSet.add("Shift"); labels.push("Shift"); }

      const typed = normalizeKey(e);
      const physical = physicalKey(e);
      const main = physical && current.key_codes.includes(physical) ? physical : typed;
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
    cancelAdvance();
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
    <section className="trainer-card" aria-label={modeLabel}>
      <div className="trainer-top">
        <div>
          <p className="eyebrow">{osLabel} · {modeLabel}</p>
          <h2>{fixedDeck ? "Complete today's 5 shortcuts (+25 XP)" : "Practice until it feels automatic"}</h2>
        </div>
        <div className="trainer-stats">
          <span><Trophy size={15} aria-hidden="true" /> {score}/{deck.length}</span>
          <span><Flame size={15} aria-hidden="true" /> Streak {streak}</span>
          {!fixedDeck && (
            <>
              <button
                type="button"
                className={`filter-chip${randomized ? " is-active" : ""}`}
                onClick={() => {
                  setRandomized((r) => !r);
                  restart();
                }}
              >
                <Shuffle size={13} aria-hidden="true" /> {randomized ? "Randomized" : "Ordered"}
              </button>
              <select
                className="filter-select"
                aria-label="Round length"
                value={roundSize}
                onChange={(e) => {
                  setRoundSize(Number(e.target.value));
                  restart();
                }}
              >
                <option value={5}>5 cards</option>
                <option value={8}>8 cards</option>
                <option value={12}>12 cards</option>
              </select>
            </>
          )}
        </div>
      </div>

      {fixedDeck && dailyCompleted && !finished && (
        <div className="pct-finding-card is-compatible" style={{ marginBottom: 12 }}>
          <strong><CheckCircle2 size={15} style={{ display: "inline", marginRight: 5 }} aria-hidden="true" />You already completed today&apos;s Daily Challenge — replay anytime for practice!</strong>
        </div>
      )}

      {finished ? (
        <div className="trainer-finish">
          <Sparkles size={28} aria-hidden="true" />
          <h3>{fixedDeck ? "Daily Challenge Complete!" : "Round Complete!"}</h3>
          <p>
            You scored <strong>{score} / {deck.length}</strong> (
            {attemptsCount > 0 ? Math.round((score / attemptsCount) * 100) : 0}% accuracy · best streak {bestStreak}).
          </p>
          <button type="button" className="button button-primary" onClick={restart}>
            <RotateCcw size={16} aria-hidden="true" /> {fixedDeck ? "Replay Today's Set" : "Start another round"}
          </button>
        </div>
      ) : (
        <div className="trainer-stage">
          <div className="trainer-progress-label">
            Card {index + 1} of {deck.length} · <span className="status-badge status-neutral">{current.category}</span>
          </div>
          <h3 className="trainer-prompt">{current.action}</h3>
          <p className="trainer-desc">{current.description}</p>

          <VisualKeyboard
            os={os}
            targetKeys={showHint ? current.keys : []}
            pressedKeys={pressedLabels}
            caption={showHint ? `Hint highlighted: ${current.keys.join(" + ")}` : "Keys light up as you press or tap them"}
          />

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
                  ? "Browser-reserved shortcut — tap the matching keys below!"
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
              Show hint on keyboard
            </button>
            <button type="button" className="button button-secondary" onClick={() => setPressedLabels([])}>
              Clear keys
            </button>
            <button
              type="button"
              className="button button-secondary"
              disabled={feedback !== null}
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
