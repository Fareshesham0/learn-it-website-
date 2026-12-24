"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  CheckCircle2,
  ClipboardCopy,
  Download,
  FileText,
  RotateCcw,
  Save,
  ShieldAlert,
  Stethoscope,
  Trash2,
} from "lucide-react";
import { awardActivityXpAction } from "@/app/actions/gamification";
import {
  deleteTroubleshootingSessionAction,
  importGuestSessionsAction,
  saveTroubleshootingSessionAction,
} from "@/app/actions/pc-tools";
import { useGuestImport } from "@/components/use-guest-import";
import { onGuestItemsChange, readGuestItems, updateGuestItems } from "@/lib/guest-storage";
import { ExplainPopover } from "@/components/pc-tools/explain-popover";
import { TroubleshootingStepDiagram } from "@/components/pc-tools/troubleshooting-step-diagram";
import {
  buildDiagnosticReportHtml,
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

const SESSION_STATUS_LABEL: Record<string, string> = {
  in_progress: "In progress",
  resolved: "Solved",
  technician_handoff: "Take to a technician",
  escalated_safety: "Stopped for safety",
};

function triggerDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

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
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const [xpNotice, setXpNotice] = useState<string | null>(null);
  const [sessions, setSessions] = useState<TroubleshootingSessionRecord[]>(initialSessions);
  const [editingSessionId, setEditingSessionId] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (authenticated) return;
    queueMicrotask(() => {
      setSessions(readGuestItems<TroubleshootingSessionRecord>(LOCAL_SESSIONS_KEY));
    });
    return onGuestItemsChange<TroubleshootingSessionRecord>(LOCAL_SESSIONS_KEY, setSessions);
  }, [authenticated]);

  useGuestImport<TroubleshootingSessionRecord>({
    storageKey: LOCAL_SESSIONS_KEY,
    authenticated,
    importItems: importGuestSessionsAction,
    onImported: (items, count) => {
      setSessions(items);
      setImportNotice(`${count === 1 ? "The report" : `The ${count} reports`} you saved before signing in ${count === 1 ? "is" : "are"} now in your account.`);
    },
  });

  const startFlow = (f: TroubleshootingFlow) => {
    setFlow(f);
    setCurrentNodeId(f.startNodeId);
    setAnswers([]);
    setGateAck(false);
    setCopied(false);
    setSaveMsg(null);
    setXpNotice(null);
    setDeviceNotes("");
    setEditingSessionId(undefined);
  };

  const currentNode = flow ? flow.nodes[currentNodeId] : undefined;

  const maybeAwardDiagnosticXp = async (activeFlow: TroubleshootingFlow) => {
    if (authenticated) {
      const res = await awardActivityXpAction({
        eventType: "diagnostic_completed",
        eventKey: `diagnostic:${activeFlow.slug}`,
        badgeSlug: "safe-diagnostician",
      }).catch(() => ({ message: "Well done! Your XP couldn\'t be saved. Check your connection, then try again." }));
      setXpNotice(res.message);
    } else {
      setXpNotice("Diagnostic report ready! Sign in to earn +20 XP and the Safe Diagnostician badge.");
    }
  };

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

    if (flow.nodes[nextNodeId]?.isTerminal) {
      void maybeAwardDiagnosticXp(flow);
    }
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
      ? buildTechnicianHandoffSummary(flow, answers, currentNode.title, deviceNotes, currentNode.resolutionAdvice)
      : "";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(handoffSummary);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadTxt = () => {
    if (!flow || !currentNode) return;
    triggerDownload(
      handoffSummary,
      `learn-it-diagnostic-${flow.slug}.txt`,
      "text/plain;charset=utf-8",
    );
  };

  const handleDownloadHtml = () => {
    if (!flow || !currentNode) return;
    const html = buildDiagnosticReportHtml(flow, answers, currentNode.title, deviceNotes, currentNode.resolutionAdvice);
    triggerDownload(
      html,
      `learn-it-diagnostic-${flow.slug}.html`,
      "text/html;charset=utf-8",
    );
  };

  // A second tap while the first is on its way would save the report twice
  const [saving, setSaving] = useState(false);
  const handleSaveSession = async () => {
    if (!flow || !currentNode || saving) return;
    const status = currentNode.isTerminal
      ? currentNode.terminalStatus ?? "technician_handoff"
      : "in_progress";

    if (authenticated) {
      setSaving(true);
      const res = await saveTroubleshootingSessionAction({
        id: editingSessionId,
        flowSlug: flow.slug,
        category: flow.category,
        deviceNotes,
        status,
        answers,
        summary: handoffSummary,
      }).catch(() => ({ ok: false, message: "Couldn't reach the server, so nothing was saved. Check your connection and try again.", session: undefined }));
      setSaving(false);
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
      return updateGuestItems(LOCAL_SESSIONS_KEY, prev, (items) => [rec, ...items.filter((s) => s.id !== rec.id)]);
    });
    setEditingSessionId(rec.id);
    setSaveMsg("Saved locally! Sign in to sync diagnostic sessions.");
  };

  const handleDeleteSession = async (id: string) => {
    if (authenticated && !id.startsWith("local-")) {
      const res = await deleteTroubleshootingSessionAction(id).catch(() => ({ ok: false }));
      if (!res.ok) return;
    }
    setSessions((prev) => {
      const remove = (items: TroubleshootingSessionRecord[]) => items.filter((s) => s.id !== id);
      return authenticated ? remove(prev) : updateGuestItems(LOCAL_SESSIONS_KEY, prev, remove);
    });
  };

  if (!flow || !currentNode) {
    return (
      <div className="pc-tools-panel">
        <div className="ts-hazard-banner" role="alert">
          <ShieldAlert size={22} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Safety First — Stop &amp; Seek a Professional:</strong> If you notice a <strong>swollen/bulging battery, liquid spill, smoke, burning smell, sparks, electric shock, or tripped breakers</strong>, unplug safely (dry hands) and stop immediately. Never open a power supply unit (PSU) and never puncture or pry damaged lithium batteries.
          </div>
        </div>

        <div className="pc-tools-card">
          <div className="pc-tools-card-head">
            <div>
              <h2><Stethoscope size={18} style={{ display: "inline", marginRight: 6 }} aria-hidden="true" />Guided Troubleshooting Decision Tree</h2>
              <p>Pick a symptom for a one-question-at-a-time safety-first walkthrough with visual diagrams, progress tracking, and a downloadable PC Diagnostic Report (+20 XP).</p>
            </div>
          </div>

          <div className="ts-cat-grid">
            {TROUBLESHOOTING_FLOWS.map((f) => (
              <button
                key={f.slug}
                type="button"
                className={`ts-cat-card${f.slug === "swollen-battery-liquid-hazard" ? " is-hazard-card" : ""}`}
                onClick={() => startFlow(f)}
              >
                <span className={`pct-badge ${f.slug === "swollen-battery-liquid-hazard" ? "is-err" : "is-info"}`} style={{ width: "fit-content" }}>
                  {f.category}
                </span>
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
            {importNotice && <p className="auth-message auth-message-success" role="status">{importNotice}</p>}
            <div style={{ display: "grid", gap: 8 }}>
              {sessions.map((s) => (
                <div key={s.id} className="pct-finding-card is-compatible" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <div>
                    <strong>{s.category}</strong>
                    <span className="pct-badge is-muted" style={{ marginLeft: 8 }}>{SESSION_STATUS_LABEL[s.status] ?? s.status}</span>
                    <div className="pc-tools-market-meta">{s.answers.length} step(s) · Updated {s.updated_at.slice(0, 10)}</div>
                  </div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button
                      type="button"
                      className="pc-tools-handoff-btn"
                      onClick={() => {
                        const target = getTroubleshootingFlow(s.flow_slug);
                        if (!target) return;
                        // Also clears the safety tick, which must be given again
                        startFlow(target);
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
  const estimatedTotalSteps = Math.max(
    answers.length + (currentNode.isTerminal ? 0 : 1),
    flow.slug === "swollen-battery-liquid-hazard" ? 2 : 4,
  );
  const progressPct = currentNode.isTerminal
    ? 100
    : Math.min(92, Math.max(15, Math.round(((answers.length + 1) / estimatedTotalSteps) * 100)));

  return (
    <div className="pc-tools-panel">
      <div className="pc-tools-card">
        <div className="pc-tools-card-head">
          <div>
            <button type="button" className="pc-tools-handoff-btn" onClick={() => setFlow(null)}>
              <ArrowLeft size={14} aria-hidden="true" /> All categories
            </button>
            <h2 style={{ marginTop: 10 }}>{flow.title}</h2>
            <p>
              {currentNode.isTerminal
                ? `Completed in ${answers.length} step(s) · ${flow.category}`
                : `Step ${answers.length + 1} of ~${estimatedTotalSteps} · ${flow.category}`}
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {answers.length > 0 && (
              <button type="button" className="pc-tools-handoff-btn" onClick={goBack}>
                <ArrowLeft size={13} aria-hidden="true" /> Back
              </button>
            )}
            <button type="button" className="pc-tools-handoff-btn" onClick={() => {
              const notes = deviceNotes;
              startFlow(flow);
              setDeviceNotes(notes);
            }}>
              <RotateCcw size={13} aria-hidden="true" /> Restart
            </button>
            <button type="button" className="pc-tools-handoff-btn" disabled={saving} onClick={() => void handleSaveSession()}>
              <Save size={13} aria-hidden="true" /> {saving ? "Saving..." : "Save session"}
            </button>
          </div>
        </div>

        <div className="lab-progress-row" aria-label="Troubleshooting session progress">
          <span>Session Progress: <strong>{progressPct}%</strong></span>
          <div className="pct-meter-track" style={{ flex: 1, minWidth: 140 }}>
            <div className="pct-meter-fill" style={{ width: `${progressPct}%` }} />
          </div>
          <span className="pct-badge is-info">{currentNode.isTerminal ? "Report Ready" : `Step ${answers.length + 1}`}</span>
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
        {xpNotice && (
          <div className="lab-xp-banner" role="status">
            <Award size={17} aria-hidden="true" /> <strong>{xpNotice}</strong>
          </div>
        )}

        <div className={`pct-finding-card is-${currentNode.safetyLevel === "stop_hazard" ? "incompatible" : currentNode.safetyLevel === "caution_internal" ? "conditional" : "compatible"}`}>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <span className={`pct-badge ${currentNode.safetyLevel === "stop_hazard" ? "is-err" : currentNode.safetyLevel === "caution_internal" ? "is-warn" : "is-ok"}`}>
              {currentNode.safetyLevel === "stop_hazard"
                ? "Safety Hazard Boundary"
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

          <TroubleshootingStepDiagram diagramId={currentNode.diagramId} />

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
                <label htmlFor="ts-device-notes">Optional device / model / error code notes (included in downloaded report)</label>
                <input
                  id="ts-device-notes"
                  value={deviceNotes}
                  onChange={(e) => setDeviceNotes(e.target.value)}
                  placeholder="e.g. Dell XPS 15 / Custom desktop, Ryzen 5 7600, DRAM LED glowing"
                />
              </div>

              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, flexWrap: "wrap", gap: 8 }}>
                  <strong>PC Diagnostic Report (Technician Handoff)</strong>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button type="button" className="button button-primary" onClick={handleDownloadHtml}>
                      <FileText size={14} aria-hidden="true" /> Download Printable .html
                    </button>
                    <button type="button" className="button button-secondary" onClick={handleDownloadTxt}>
                      <Download size={14} aria-hidden="true" /> Download .txt
                    </button>
                    <button type="button" className="button button-secondary" onClick={() => void handleCopy()}>
                      {copied ? <><CheckCircle2 size={14} aria-hidden="true" /> Copied!</> : <><ClipboardCopy size={14} aria-hidden="true" /> Copy</>}
                    </button>
                  </div>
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
