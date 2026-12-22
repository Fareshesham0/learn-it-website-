"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ClipboardCopy,
  RotateCcw,
  Save,
  ShieldAlert,
  Stethoscope,
  Trash2,
} from "lucide-react";
import {
  deleteTroubleshootingSessionAction,
  saveTroubleshootingSessionAction,
} from "@/app/actions/pc-tools";
import { ExplainPopover } from "@/components/pc-tools/explain-popover";
import {
  buildTechnicianHandoffSummary,
  getTroubleshootingFlow,
  TROUBLESHOOTING_FLOWS,
} from "@/lib/troubleshooting-trees";
import type {
  TroubleshootingAnswerEntry,
  TroubleshootingFlow,
  TroubleshootingSessionRecord,
} from "@/lib/pc-tools-types";

const LOCAL_SESSIONS_KEY = "learn-it-ts-sessions";

export function GuidedTroubleshooterPanel({
  initialSessions = [],
  authenticated = false,
}: {
  initialSessions?: TroubleshootingSessionRecord[];
  authenticated?: boolean;
}) {
  const [flow, setFlow] = useState<TroubleshootingFlow | null>(null);
  const [currentNodeId, setCurrentNodeId] = useState<string>("");
  const [answers, setAnswers] = useState<TroubleshootingAnswerEntry[]>([]);
  const [gateAck, setGateAck] = useState(false);
  const [deviceNotes, setDeviceNotes] = useState("");
  const [copied, setCopied] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [sessions, setSessions] = useState<TroubleshootingSessionRecord[]>(initialSessions);
  const [editingSessionId, setEditingSessionId] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (authenticated) return;
    queueMicrotask(() => {
      try {
        const raw = window.localStorage.getItem(LOCAL_SESSIONS_KEY);
        if (raw) setSessions(JSON.parse(raw) as TroubleshootingSessionRecord[]);
      } catch {
        // Ignore.
      }
    });
  }, [authenticated]);

  const startFlow = (f: TroubleshootingFlow) => {
    setFlow(f);
    setCurrentNodeId(f.startNodeId);
    setAnswers([]);
    setGateAck(false);
    setCopied(false);
    setSaveMsg(null);
    setEditingSessionId(undefined);
  };

  const currentNode = flow ? flow.nodes[currentNodeId] : undefined;

  const chooseOption = (label: string, nextNodeId: string) => {
    if (!flow || !currentNode) return;
    setAnswers((prev) => [
      ...prev,
      {
        nodeId: currentNode.id,
        nodeTitle: currentNode.title,
        question: currentNode.question,
        selectedLabel: label,
        timestamp: new Date().toISOString(),
      },
    ]);
    setCurrentNodeId(nextNodeId);
    setGateAck(false);
    setCopied(false);
    setSaveMsg(null);
  };

  const goBack = () => {
    if (!flow || answers.length === 0) return;
    const prev = answers[answers.length - 1];
    setAnswers((list) => list.slice(0, -1));
    setCurrentNodeId(prev.nodeId);
    setGateAck(false);
  };

  const jumpToStep = (idx: number) => {
    if (!flow || idx < 0 || idx >= answers.length) return;
    const target = answers[idx];
    setAnswers((list) => list.slice(0, idx));
    setCurrentNodeId(target.nodeId);
    setGateAck(false);
  };

  const handoffSummary =
    flow && currentNode
      ? buildTechnicianHandoffSummary(flow, answers, currentNode.title, deviceNotes)
      : "";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(handoffSummary);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const handleSaveSession = async () => {
    if (!flow || !currentNode) return;
    const status = currentNode.isTerminal
      ? currentNode.terminalStatus ?? "technician_handoff"
      : "in_progress";

    if (authenticated) {
      const res = await saveTroubleshootingSessionAction({
        id: editingSessionId,
        flowSlug: flow.slug,
        category: flow.category,
        deviceNotes,
        status,
        answers,
        summary: handoffSummary,
      });
      setSaveMsg(res.message);
      if (res.ok && res.session) {
        setSessions((prev) => [res.session!, ...prev.filter((s) => s.id !== res.session!.id)]);
        setEditingSessionId(res.session.id);
      }
      return;
    }

    const now = new Date().toISOString();
    const rec: TroubleshootingSessionRecord = {
      id: editingSessionId ?? `local-${Date.now()}`,
      flow_slug: flow.slug,
      category: flow.category,
      device_notes: deviceNotes.trim() || null,
      status,
      answers,
      summary: handoffSummary,
      created_at: now,
      updated_at: now,
    };
    setSessions((prev) => {
      const next = [rec, ...prev.filter((s) => s.id !== rec.id)];
      try {
        window.localStorage.setItem(LOCAL_SESSIONS_KEY, JSON.stringify(next));
      } catch {
        // Ignore.
      }
      return next;
    });
    setEditingSessionId(rec.id);
    setSaveMsg("Saved locally! Sign in to sync diagnostic sessions.");
  };

  const handleDeleteSession = async (id: string) => {
    if (authenticated && !id.startsWith("local-")) {
      await deleteTroubleshootingSessionAction(id);
    }
    setSessions((prev) => {
      const next = prev.filter((s) => s.id !== id);
      if (!authenticated) {
        try {
          window.localStorage.setItem(LOCAL_SESSIONS_KEY, JSON.stringify(next));
        } catch {
          // Ignore.
        }
      }
      return next;
    });
  };

  if (!flow || !currentNode) {
    return (
      <div className="pc-tools-panel">
        <div className="ts-hazard-banner" role="alert">
          <ShieldAlert size={22} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Safety First:</strong> If you notice <strong>smoke, burning smell, sparks, liquid damage, electric shock, or tripped breakers</strong>, unplug safely (dry hands) and stop immediately. Never open a power supply unit (PSU).
          </div>
        </div>

        <div className="pc-tools-card">
          <div className="pc-tools-card-head">
            <div>
              <h2><Stethoscope size={18} style={{ display: "inline", marginRight: 6 }} aria-hidden="true" />Guided Troubleshooting Decision Tree</h2>
              <p>Pick a symptom below for a reviewed, one-question-at-a-time safety-first walkthrough. Every step explains why you are checking it.</p>
            </div>
          </div>

          <div className="ts-cat-grid">
            {TROUBLESHOOTING_FLOWS.map((f) => (
              <button key={f.slug} type="button" className="ts-cat-card" onClick={() => startFlow(f)}>
                <span className="pct-badge is-info" style={{ width: "fit-content" }}>{f.category}</span>
                <strong>{f.title}</strong>
                <span style={{ fontSize: "0.86rem", color: "var(--color-text-muted)" }}>{f.subtitle}</span>
                <small style={{ color: "var(--color-text-muted)" }}>~{f.estimatedMinutes} min safe check</small>
              </button>
            ))}
          </div>
        </div>

        {sessions.length > 0 && (
          <div className="pc-tools-card">
            <h3>Saved Diagnostic Sessions ({sessions.length})</h3>
            <div style={{ display: "grid", gap: 8 }}>
              {sessions.map((s) => (
                <div key={s.id} className="pct-finding-card is-compatible" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <div>
                    <strong>{s.category}</strong>
                    <span className="pct-badge is-muted" style={{ marginLeft: 8 }}>{s.status}</span>
                    <div className="pc-tools-market-meta">{s.answers.length} step(s) · Updated {s.updated_at.slice(0, 10)}</div>
                  </div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button
                      type="button"
                      className="pc-tools-handoff-btn"
                      onClick={() => {
                        const target = getTroubleshootingFlow(s.flow_slug);
                        if (!target) return;
                        setFlow(target);
                        setAnswers(s.answers);
                        setDeviceNotes(s.device_notes ?? "");
                        setEditingSessionId(s.id);
                        const last = s.answers[s.answers.length - 1];
                        const opt = last ? target.nodes[last.nodeId]?.options.find((o) => o.label === last.selectedLabel) : undefined;
                        setCurrentNodeId(opt?.nextNodeId ?? target.startNodeId);
                      }}
                    >
                      Resume
                    </button>
                    <button type="button" className="pc-tools-handoff-btn" aria-label="Delete session" onClick={() => void handleDeleteSession(s.id)}>
                      <Trash2 size={13} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  const blockedByGate = Boolean(currentNode.requiresSafetyGate && !gateAck);

  return (
    <div className="pc-tools-panel">
      <div className="pc-tools-card">
        <div className="pc-tools-card-head">
          <div>
            <button type="button" className="pc-tools-handoff-btn" onClick={() => setFlow(null)}>
              <ArrowLeft size={14} aria-hidden="true" /> All categories
            </button>
            <h2 style={{ marginTop: 10 }}>{flow.title}</h2>
            <p>Step {answers.length + 1} · {flow.category}</p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {answers.length > 0 && (
              <button type="button" className="pc-tools-handoff-btn" onClick={goBack}>
                <ArrowLeft size={13} aria-hidden="true" /> Back
              </button>
            )}
            <button type="button" className="pc-tools-handoff-btn" onClick={() => startFlow(flow)}>
              <RotateCcw size={13} aria-hidden="true" /> Restart
            </button>
            <button type="button" className="pc-tools-handoff-btn" onClick={() => void handleSaveSession()}>
              <Save size={13} aria-hidden="true" /> Save session
            </button>
          </div>
        </div>

        {answers.length > 0 && (
          <div>
            <small style={{ color: "var(--color-text-muted)", fontWeight: 600 }}>Completed steps (click any step to change your answer):</small>
            <div className="ts-history-list" style={{ marginTop: 6 }}>
              {answers.map((a, idx) => (
                <button key={`${a.nodeId}-${idx}`} type="button" className="ts-history-chip" onClick={() => jumpToStep(idx)}>
                  {idx + 1}. {a.nodeTitle}: {a.selectedLabel}
                </button>
              ))}
            </div>
          </div>
        )}

        {saveMsg && <p className="pc-tools-market-meta" style={{ margin: 0, color: "var(--color-success)" }}>{saveMsg}</p>}

        <div className={`pct-finding-card is-${currentNode.safetyLevel === "stop_hazard" ? "incompatible" : currentNode.safetyLevel === "caution_internal" ? "conditional" : "compatible"}`}>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <span className={`pct-badge ${currentNode.safetyLevel === "stop_hazard" ? "is-err" : currentNode.safetyLevel === "caution_internal" ? "is-warn" : "is-ok"}`}>
              {currentNode.safetyLevel === "stop_hazard"
                ? "Safety Hazard Check"
                : currentNode.safetyLevel === "caution_internal"
                  ? "Internal Step — Unplug First"
                  : "Safe External Check"}
            </span>
          </div>

          <h3 style={{ margin: 0 }}>{currentNode.title}</h3>
          <p style={{ margin: 0, fontSize: "1rem" }}>{currentNode.question}</p>
          {currentNode.checkAction && (
            <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--color-text-muted)" }}>
              <strong>What to do:</strong> {currentNode.checkAction}
            </p>
          )}
          {currentNode.expectedOutcome && (
            <p style={{ margin: 0, fontSize: "0.86rem", color: "var(--color-text-muted)" }}>
              <strong>Expected result:</strong> {currentNode.expectedOutcome}
            </p>
          )}

          <ExplainPopover
            label="Why does this check matter?"
            beginner={currentNode.whyItMatters}
          />

          {currentNode.requiresSafetyGate && (
            <div className="ts-safety-gate" role="alert">
              <strong><AlertTriangle size={15} style={{ display: "inline", marginRight: 6 }} aria-hidden="true" />Mandatory Safety Gate</strong>
              <span>{currentNode.safetyGateText}</span>
              <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontWeight: 700, cursor: "pointer" }}>
                <input type="checkbox" checked={gateAck} onChange={(e) => setGateAck(e.target.checked)} />
                I have powered off, unplugged from the wall, and discharged residual power.
              </label>
            </div>
          )}

          {!currentNode.isTerminal ? (
            <div style={{ display: "grid", gap: 8, marginTop: 4 }}>
              {currentNode.options.map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  disabled={blockedByGate}
                  className="ts-option-btn"
                  style={blockedByGate ? { opacity: 0.45, cursor: "not-allowed" } : undefined}
                  onClick={() => chooseOption(opt.label, opt.nextNodeId)}
                >
                  <span>{opt.label}</span>
                  <span style={{ color: "var(--color-primary)" }}>→</span>
                </button>
              ))}
            </div>
          ) : (
            <div style={{ display: "grid", gap: 12, marginTop: 6 }}>
              {currentNode.resolutionAdvice && (
                <ul style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 5, fontSize: "0.9rem" }}>
                  {currentNode.resolutionAdvice.map((tip) => <li key={tip}>{tip}</li>)}
                </ul>
              )}

              {currentNode.relatedGuideSlugs && currentNode.relatedGuideSlugs.length > 0 && (
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                  <strong style={{ fontSize: "0.84rem" }}>Related official guides:</strong>
                  {currentNode.relatedGuideSlugs.map((slug) => (
                    <Link key={slug} href={`/fix?guide=${slug}`} className="pc-tools-handoff-btn">
                      Open guide: {slug.replaceAll("-", " ")}
                    </Link>
                  ))}
                </div>
              )}

              <div className="pct-field">
                <label htmlFor="ts-device-notes">Optional device / model / error code notes</label>
                <input
                  id="ts-device-notes"
                  value={deviceNotes}
                  onChange={(e) => setDeviceNotes(e.target.value)}
                  placeholder="e.g. Custom desktop, Ryzen 5 7600, DRAM LED glowing, bought 2024"
                />
              </div>

              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6, flexWrap: "wrap", gap: 8 }}>
                  <strong>Technician Handoff Summary</strong>
                  <button type="button" className="button button-secondary" onClick={() => void handleCopy()}>
                    {copied ? <><CheckCircle2 size={14} aria-hidden="true" /> Copied!</> : <><ClipboardCopy size={14} aria-hidden="true" /> Copy summary</>}
                  </button>
                </div>
                <pre className="ts-handoff-pre">{handoffSummary}</pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
