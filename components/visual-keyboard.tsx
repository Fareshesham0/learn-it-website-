"use client";

import type { ShortcutOs } from "@/lib/supabase/database.types";

type KeyDef = {
  code: string;
  label: string;
  wide?: "sm" | "md" | "lg" | "xl" | "space";
};

function getModifierLabel(code: string, os: ShortcutOs): string {
  if (code === "Control") return os === "macos" ? "⌃ Ctrl" : "Ctrl";
  if (code === "Meta") return os === "macos" ? "⌘ Cmd" : os === "windows" ? "Win" : "Super";
  if (code === "Alt") return os === "macos" ? "⌥ Opt" : "Alt";
  if (code === "Shift") return "Shift";
  return code;
}

function normalizeToken(raw: string): string {
  if (raw === " ") return " ";
  const s = raw.trim().toLowerCase();
  if (["ctrl", "control", "⌃"].includes(s)) return "control";
  if (["cmd", "command", "win", "windows", "super", "meta", "⌘", "⊞"].includes(s)) return "meta";
  if (["alt", "opt", "option", "⌥"].includes(s)) return "alt";
  if (["shift", "⇧"].includes(s)) return "shift";
  if (["esc", "escape"].includes(s)) return "escape";
  if (["enter", "return", "↵"].includes(s)) return "enter";
  if (["space", " ", "spacebar"].includes(s)) return " ";
  if (["tab", "⇥"].includes(s)) return "tab";
  if (["backspace", "delete", "⌫"].includes(s)) return "backspace";
  if (["arrowup", "up", "↑"].includes(s)) return "arrowup";
  if (["arrowdown", "down", "↓"].includes(s)) return "arrowdown";
  if (["arrowleft", "left", "←"].includes(s)) return "arrowleft";
  if (["arrowright", "right", "→"].includes(s)) return "arrowright";
  if (["printscreen", "print", "prtsc", "prtscr"].includes(s)) return "printscreen";
  return s;
}

export function VisualKeyboard({
  os,
  targetKeys = [],
  pressedKeys = [],
  caption,
}: {
  os: ShortcutOs;
  targetKeys?: string[];
  pressedKeys?: string[];
  caption?: string;
}) {
  const targetSet = new Set(targetKeys.map(normalizeToken));
  const pressedSet = new Set(pressedKeys.map(normalizeToken));

  const rows: KeyDef[][] = [
    [
      { code: "escape", label: "Esc" }, { code: "`", label: "`" },
      { code: "1", label: "1" }, { code: "2", label: "2" }, { code: "3", label: "3" },
      { code: "4", label: "4" }, { code: "5", label: "5" }, { code: "6", label: "6" },
      { code: "7", label: "7" }, { code: "8", label: "8" }, { code: "9", label: "9" },
      { code: "0", label: "0" }, { code: "-", label: "-" }, { code: "=", label: "=" },
      { code: "backspace", label: os === "macos" ? "Delete" : "Bksp", wide: "md" },
    ],
    [
      { code: "tab", label: "Tab", wide: "sm" },
      { code: "q", label: "Q" }, { code: "w", label: "W" }, { code: "e", label: "E" },
      { code: "r", label: "R" }, { code: "t", label: "T" }, { code: "y", label: "Y" },
      { code: "u", label: "U" }, { code: "i", label: "I" }, { code: "o", label: "O" },
      { code: "p", label: "P" }, { code: "[", label: "[" }, { code: "]", label: "]" },
      { code: "\\", label: "\\" },
    ],
    [
      { code: "capslock", label: "Caps", wide: "md" },
      { code: "a", label: "A" }, { code: "s", label: "S" }, { code: "d", label: "D" },
      { code: "f", label: "F" }, { code: "g", label: "G" }, { code: "h", label: "H" },
      { code: "j", label: "J" }, { code: "k", label: "K" }, { code: "l", label: "L" },
      { code: ";", label: ";" }, { code: "'", label: "'" },
      { code: "enter", label: os === "macos" ? "Return" : "Enter", wide: "lg" },
    ],
    [
      { code: "shift", label: "Shift", wide: "xl" },
      { code: "z", label: "Z" }, { code: "x", label: "X" }, { code: "c", label: "C" },
      { code: "v", label: "V" }, { code: "b", label: "B" }, { code: "n", label: "N" },
      { code: "m", label: "M" }, { code: ",", label: "," }, { code: ".", label: "." },
      { code: "/", label: "/" },
      { code: "arrowup", label: "↑" },
      { code: "shift", label: "Shift", wide: "md" },
    ],
    [
      { code: "control", label: getModifierLabel("Control", os), wide: "sm" },
      { code: "meta", label: getModifierLabel("Meta", os), wide: "sm" },
      { code: "alt", label: getModifierLabel("Alt", os), wide: "sm" },
      { code: " ", label: "Space", wide: "space" },
      { code: "alt", label: getModifierLabel("Alt", os), wide: "sm" },
      { code: "arrowleft", label: "←" },
      { code: "arrowdown", label: "↓" },
      { code: "arrowright", label: "→" },
    ],
  ];

  const fnTargets = targetKeys.filter((k) => /^(?:f\d{1,2}|fn)$/i.test(k.trim()) || normalizeToken(k) === "printscreen");

  return (
    <div className="vk-shell" aria-label="Interactive visual keyboard">
      {caption && <div className="vk-caption">{caption}</div>}
      {fnTargets.length > 0 && (
        <div className="vk-fn-row">
          <small>Function / Special key:</small>
          {fnTargets.map((fk) => (
            <span key={fk} className="vk-key is-target">{fk}</span>
          ))}
        </div>
      )}
      <div className="vk-rows">
        {rows.map((row, ri) => (
          <div className="vk-row" key={ri}>
            {row.map((k, ki) => {
              const isTarget = targetSet.has(k.code);
              const isPressed = pressedSet.has(k.code);
              return (
                <span
                  key={`${ri}-${ki}-${k.code}`}
                  className={`vk-key${k.wide ? ` is-${k.wide}` : ""}${isTarget ? " is-target" : ""}${isPressed ? " is-pressed" : ""}`}
                >
                  {k.label}
                </span>
              );
            })}
          </div>
        ))}
      </div>
      <div className="vk-legend">
        <span><i className="vk-swatch is-target" /> Target shortcut key</span>
        <span><i className="vk-swatch is-pressed" /> Pressed live</span>
      </div>
    </div>
  );
}
