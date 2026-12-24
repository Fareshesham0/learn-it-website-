"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, HelpCircle, Save, Trash2, Wrench, XCircle } from "lucide-react";
import { deleteExistingPcProfileAction, importGuestPcProfilesAction, saveExistingPcProfileAction } from "@/app/actions/pc-tools";
import { useGuestImport } from "@/components/use-guest-import";
import { onGuestItemsChange, readGuestItems, updateGuestItems } from "@/lib/guest-storage";
import { ExplainPopover } from "@/components/pc-tools/explain-popover";
import { ExplodedCaseDiagram } from "@/components/pc-tools/exploded-case-diagram";
import { ALL_PART_CATEGORIES, type PcPartRecord } from "@/lib/pc-compatibility";
import { formatMoney } from "@/lib/pc-pricing";
import { analyzePcUpgrade } from "@/lib/pc-upgrade";
import type {
  CompatibilityStatus4,
  CustomPartSpec,
  ExchangeRateInfo,
  ExistingPcProfileData,
  MarketConfig,
  ProductOfferRecord,
  RetailerConfig,
} from "@/lib/pc-tools-types";
import type { PcBuildPartsMap, PcPartCategory } from "@/lib/supabase/database.types";

const LOCAL_PROFILES_KEY = "learn-it-existing-pc-profiles";

const STARTER_EXISTING_PC: PcBuildPartsMap = {
  cpu: "amd-ryzen-5-5600",
  motherboard: "msi-b550m-pro-vdh-wifi",
  gpu: "nvidia-rtx-4060-ventus-2x",
  ram: "corsair-vengeance-lpx-16gb-ddr4",
  storage: "wd-blue-sn580-1tb",
  psu: "corsair-cx550-550w",
  cooler: "bequiet-pure-rock-2",
  case: "cooler-master-masterbox-q300l",
};

const STATUS_META: Record<CompatibilityStatus4, { label: string; cls: string }> = {
  compatible: { label: "Compatible", cls: "is-ok" },
  conditional: { label: "Compatible with conditions", cls: "is-warn" },
  incompatible: { label: "Incompatible", cls: "is-err" },
  needs_verification: { label: "Needs manual verification", cls: "is-info" },
};

export function UpgradeAssistantPanel({
  catalog,
  initialProfiles,
  authenticated,
  market,
  retailers,
  dbOffers,
  fx,
  builderParts,
}: {
  catalog: PcPartRecord[];
  initialProfiles: ExistingPcProfileData[];
  authenticated: boolean;
  market: MarketConfig;
  retailers: RetailerConfig[];
  dbOffers: ProductOfferRecord[];
  fx: ExchangeRateInfo;
  builderParts: PcBuildPartsMap;
}) {
  const [profiles, setProfiles] = useState<ExistingPcProfileData[]>(initialProfiles);
  const [profileName, setProfileName] = useState("My Current PC");
  const [editingProfileId, setEditingProfileId] = useState<string | undefined>(undefined);
  const [existingParts, setExistingParts] = useState<PcBuildPartsMap>(STARTER_EXISTING_PC);
  const [customParts, setCustomParts] = useState<Partial<Record<PcPartCategory, CustomPartSpec>>>({});
  const [useCustomCase, setUseCustomCase] = useState(false);
  const [customCaseName, setCustomCaseName] = useState("Unlisted Older ATX Case");
  const [customCaseMaxGpu, setCustomCaseMaxGpu] = useState("");
  const [targetCategory, setTargetCategory] = useState<PcPartCategory>("gpu");
  const [targetSlug, setTargetSlug] = useState<string>("nvidia-rtx-5070-12gb");
  const [saveMsg, setSaveMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (authenticated) return;
    queueMicrotask(() => {
      setProfiles(readGuestItems<ExistingPcProfileData>(LOCAL_PROFILES_KEY));
    });
    return onGuestItemsChange<ExistingPcProfileData>(LOCAL_PROFILES_KEY, setProfiles);
  }, [authenticated]);

  useGuestImport<ExistingPcProfileData>({
    storageKey: LOCAL_PROFILES_KEY,
    authenticated,
    importItems: importGuestPcProfilesAction,
    onImported: (items, count) => {
      setProfiles(items);
      setSaveMsg({ ok: true, text: `${count === 1 ? "The PC" : `The ${count} PCs`} you saved before signing in ${count === 1 ? "is" : "are"} now in your account.` });
    },
  });

  const effectiveCustomParts = useMemo(() => {
    const next: Partial<Record<PcPartCategory, CustomPartSpec>> = { ...customParts };
    if (useCustomCase) {
      const mm = Number(customCaseMaxGpu);
      next.case = {
        label: customCaseName.trim() || "Custom Case",
        specs: {
          maxGpuLengthMm: Number.isFinite(mm) && mm > 0 ? mm : undefined,
        },
      };
    } else {
      delete next.case;
    }
    return next;
  }, [customParts, useCustomCase, customCaseName, customCaseMaxGpu]);

  const targetOptions = useMemo(
    () => catalog.filter((p) => p.category === targetCategory),
    [catalog, targetCategory],
  );

  const safeTargetSlug = targetOptions.some((p) => p.slug === targetSlug)
    ? targetSlug
    : targetOptions[0]?.slug ?? "";

  const analysis = useMemo(
    () =>
      analyzePcUpgrade(
        { name: profileName, parts: existingParts, customParts: effectiveCustomParts },
        { category: targetCategory, targetSlug: safeTargetSlug },
        catalog,
        market,
        retailers,
        dbOffers,
        fx,
      ),
    [profileName, existingParts, effectiveCustomParts, targetCategory, safeTargetSlug, catalog, market, retailers, dbOffers, fx],
  );

  // A second tap while the first is on its way would save the PC twice
  const [saving, setSaving] = useState(false);
  const handleSaveProfile = async () => {
    if (saving) return;
    const clean = profileName.trim();
    if (!clean) {
      setSaveMsg({ ok: false, text: "Enter a name for your existing PC." });
      return;
    }
    const payload: ExistingPcProfileData = {
      id: editingProfileId,
      name: clean,
      parts: existingParts,
      customParts: effectiveCustomParts,
    };

    if (authenticated) {
      setSaving(true);
      const res = await saveExistingPcProfileAction(payload).catch(() => ({ ok: false, message: "Couldn't reach the server, so nothing was saved. Check your connection and try again.", profile: undefined }));
      setSaving(false);
      setSaveMsg({ ok: res.ok, text: res.message });
      if (res.ok && res.profile) {
        setProfiles((prev) => [res.profile!, ...prev.filter((p) => p.id !== res.profile!.id)]);
        setEditingProfileId(res.profile.id);
      }
      return;
    }

    const saved: ExistingPcProfileData = {
      ...payload,
      id: editingProfileId ?? `local-${Date.now()}`,
      updatedAt: new Date().toISOString(),
    };
    setProfiles((prev) => {
      return updateGuestItems(LOCAL_PROFILES_KEY, prev, (items) => [saved, ...items.filter((p) => p.id !== saved.id)]);
    });
    setEditingProfileId(saved.id);
    setSaveMsg({ ok: true, text: `Saved "${clean}" locally. Sign in to sync across devices.` });
  };

  const handleDeleteProfile = async (id?: string) => {
    if (!id) return;
    if (authenticated && !id.startsWith("local-")) {
      const res = await deleteExistingPcProfileAction(id).catch(() => ({ ok: false }));
      if (!res.ok) return;
    }
    setProfiles((prev) => {
      const remove = (items: ExistingPcProfileData[]) => items.filter((p) => p.id !== id);
      return authenticated ? remove(prev) : updateGuestItems(LOCAL_PROFILES_KEY, prev, remove);
    });
    if (editingProfileId === id) setEditingProfileId(undefined);
  };

  const overall = STATUS_META[analysis.overallStatus];

  return (
    <div className="pc-tools-panel">
      <div className="pc-tools-card">
        <div className="pc-tools-card-head">
          <div>
            <h2><Wrench size={18} style={{ display: "inline", marginRight: 6 }} aria-hidden="true" />Upgrade Compatibility Assistant</h2>
            <p>
              Already own a PC? Enter your current parts, pick one upgrade, and see what you can reuse vs what else must change.
            </p>
          </div>
          <button
            type="button"
            className="pc-tools-handoff-btn"
            onClick={() => {
              setExistingParts({ ...builderParts });
              setUseCustomCase(false);
              setCustomParts({});
            }}
          >
            Import from PC Builder
          </button>
        </div>

        <ExplodedCaseDiagram
          partsMap={analysis.mergedParts}
          catalog={catalog}
          upgradeSlotStatus={analysis.slotVisualStatus}
          selectedCategory={targetCategory}
          onSelectCategory={(cat) => {
            setTargetCategory(cat);
            const first = catalog.find((p) => p.category === cat);
            if (first) setTargetSlug(first.slug);
          }}
          caption="Click any component card or slot to test upgrading that exact part."
        />
      </div>

      <div className="pc-tools-grid-2">
        <div className="pc-tools-card">
          <h3>1. I Already Own This PC</h3>
          <div className="pc-tools-grid-2">
            {ALL_PART_CATEGORIES.map((meta) => (
              <div className="pct-field" key={meta.key}>
                <label htmlFor={`ex-${meta.key}`}>{meta.label}</label>
                <select
                  id={`ex-${meta.key}`}
                  value={existingParts[meta.key] ?? ""}
                  disabled={meta.key === "case" && useCustomCase}
                  onChange={(e) =>
                    setExistingParts((prev) => ({
                      ...prev,
                      [meta.key]: e.target.value || undefined,
                    }))
                  }
                >
                  <option value="">None / Not sure</option>
                  {catalog
                    .filter((p) => p.category === meta.key)
                    .map((p) => (
                      <option key={p.slug} value={p.slug}>
                        {p.brand} {p.model}
                      </option>
                    ))}
                </select>
              </div>
            ))}
          </div>

          <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: "0.86rem", fontWeight: 600 }}>
            <input
              type="checkbox"
              checked={useCustomCase}
              onChange={(e) => setUseCustomCase(e.target.checked)}
            />
            My case isn&apos;t listed (enter optional clearance — leaves blank to test manual verification)
          </label>
          {useCustomCase && (
            <div className="pc-tools-grid-2">
              <div className="pct-field">
                <label htmlFor="custom-case-name">Case name</label>
                <input
                  id="custom-case-name"
                  value={customCaseName}
                  onChange={(e) => setCustomCaseName(e.target.value)}
                />
              </div>
              <div className="pct-field">
                <label htmlFor="custom-case-gpu">Max GPU length (mm, optional)</label>
                <input
                  id="custom-case-gpu"
                  type="number"
                  placeholder="Leave blank if unknown"
                  value={customCaseMaxGpu}
                  onChange={(e) => setCustomCaseMaxGpu(e.target.value)}
                />
              </div>
            </div>
          )}

          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
            <input
              type="text"
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              placeholder="Profile name (e.g. Home Gaming PC)"
              aria-label="Existing PC profile name"
              style={{ flex: 1, minWidth: 180, padding: "8px 11px", borderRadius: 10, border: "1px solid var(--color-control-border)", background: "var(--color-card)", color: "var(--color-text)" }}
            />
            <button type="button" className="button button-secondary" disabled={saving} onClick={() => void handleSaveProfile()}>
              <Save size={14} aria-hidden="true" /> {saving ? "Saving..." : "Save Existing PC"}
            </button>
          </div>
          {saveMsg && (
            <p className={`pc-tools-market-meta`} style={{ margin: 0, color: saveMsg.ok ? "var(--color-success)" : "var(--color-error)" }}>
              {saveMsg.text}
            </p>
          )}
          {profiles.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {profiles.map((prof) => (
                <span key={prof.id ?? prof.name} className="pct-badge is-muted saved-pc-chip" style={{ gap: 6 }}>
                  <button
                    type="button"
                    style={{ border: 0, background: "transparent", cursor: "pointer", fontWeight: 700, color: "inherit" }}
                    onClick={() => {
                      setProfileName(prof.name);
                      setExistingParts(prof.parts);
                      setCustomParts(prof.customParts ?? {});
                      const savedCase = prof.customParts?.case;
                      setUseCustomCase(Boolean(savedCase));
                      if (savedCase) {
                        setCustomCaseName(savedCase.label);
                        setCustomCaseMaxGpu(String(savedCase.specs.maxGpuLengthMm ?? ""));
                      }
                      setEditingProfileId(prof.id);
                    }}
                  >
                    Load: {prof.name}
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${prof.name}`}
                    style={{ border: 0, background: "transparent", cursor: "pointer", color: "inherit", padding: 0 }}
                    onClick={() => void handleDeleteProfile(prof.id)}
                  >
                    <Trash2 size={12} aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="pc-tools-card">
          <h3>2. Choose Target Upgrade</h3>
          <div className="pc-tools-grid-2">
            <div className="pct-field">
              <label htmlFor="upgrade-cat">Component to upgrade</label>
              <select
                id="upgrade-cat"
                value={targetCategory}
                onChange={(e) => {
                  const next = e.target.value as PcPartCategory;
                  setTargetCategory(next);
                  const first = catalog.find((p) => p.category === next);
                  if (first) setTargetSlug(first.slug);
                }}
              >
                {ALL_PART_CATEGORIES.map((c) => (
                  <option key={c.key} value={c.key}>{c.label}</option>
                ))}
              </select>
            </div>
            <div className="pct-field">
              <label htmlFor="upgrade-target">New part</label>
              <select
                id="upgrade-target"
                value={safeTargetSlug}
                onChange={(e) => setTargetSlug(e.target.value)}
              >
                {targetOptions.map((p) => (
                  <option key={p.slug} value={p.slug}>{p.brand} {p.model}</option>
                ))}
              </select>
            </div>
          </div>

          <div className={`pct-finding-card is-${analysis.overallStatus}`}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
              <strong style={{ fontSize: "1.02rem" }}>{analysis.headline}</strong>
              <span className={`pct-badge ${overall.cls}`}>{overall.label}</span>
            </div>
            <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--color-text-muted)" }}>{analysis.summary}</p>
            <div className="pc-tools-grid-3">
              <div className="pc-tools-stat">
                <span>Target Part Est.</span>
                <strong>{formatMoney(analysis.targetPriceLocal, market.currency_code, market.currency_symbol)}</strong>
              </div>
              <div className="pc-tools-stat">
                <span>Extra Parts Est.</span>
                <strong>{formatMoney(analysis.dependentTotalLocal, market.currency_code, market.currency_symbol)}</strong>
              </div>
              <div className="pc-tools-stat">
                <span>Combined Est.</span>
                <strong>{formatMoney(analysis.combinedTotalLocal, market.currency_code, market.currency_symbol)}</strong>
              </div>
            </div>
          </div>

          {analysis.dependentUpgrades.length > 0 && (
            <div style={{ display: "grid", gap: 8 }}>
              <strong style={{ fontSize: "0.9rem" }}>Dependent Upgrades Needed</strong>
              {analysis.dependentUpgrades.map((dep) => (
                <div key={dep.category} className="pct-finding-card is-incompatible">
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                    <strong>{dep.category.toUpperCase()}: {dep.recommendedLabel}</strong>
                    <span>{formatMoney(dep.estimatedPriceLocal, market.currency_code, market.currency_symbol)}</span>
                  </div>
                  <small style={{ color: "var(--color-text-muted)" }}>Replaces {dep.currentLabel} — {dep.reason}</small>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="pc-tools-card" aria-label="Visual upgrade path">
        <h3>Visual Upgrade Path</h3>
        <div className="upgrade-path-flow">
          <div className="upgrade-path-step">
            <span className="upgrade-path-num">1</span>
            <small>Current PC</small>
            <strong>
              {(() => {
                const cur = existingParts[targetCategory]
                  ? catalog.find((p) => p.slug === existingParts[targetCategory])
                  : undefined;
                return cur ? `${cur.brand} ${cur.model}` : effectiveCustomParts[targetCategory]?.label ?? `No ${targetCategory.toUpperCase()} set`;
              })()}
            </strong>
            <span className="pc-tools-market-meta">
              {(() => {
                const mb = existingParts.motherboard ? catalog.find((p) => p.slug === existingParts.motherboard) : undefined;
                const psu = existingParts.psu ? catalog.find((p) => p.slug === existingParts.psu) : undefined;
                return [mb?.specs.socket, mb?.specs.ramType, psu?.specs.wattage ? `${psu.specs.wattage}W PSU` : null].filter(Boolean).join(" · ") || "Custom setup";
              })()}
            </span>
          </div>
          <span className="upgrade-path-arrow" aria-hidden="true">→</span>
          <div className="upgrade-path-step is-target">
            <span className="upgrade-path-num">2</span>
            <small>Proposed Upgrade</small>
            <strong>
              {(() => {
                const tgt = catalog.find((p) => p.slug === safeTargetSlug);
                return tgt ? `${tgt.brand} ${tgt.model}` : "Select part";
              })()}
            </strong>
            <span className="pc-tools-market-meta">
              Est. {formatMoney(analysis.targetPriceLocal, market.currency_code, market.currency_symbol)}
            </span>
          </div>
          <span className="upgrade-path-arrow" aria-hidden="true">→</span>
          <div className={`upgrade-path-step${analysis.dependentUpgrades.length > 0 ? " is-warn" : analysis.overallStatus === "incompatible" ? " is-err" : " is-ok"}`}>
            <span className="upgrade-path-num">3</span>
            <small>Companion Changes</small>
            {analysis.dependentUpgrades.length === 0 && analysis.overallStatus === "incompatible" ? (
              <>
                <strong>None would help</strong>
                <span className="pc-tools-market-meta">Pick a different {targetCategory.toUpperCase()}</span>
              </>
            ) : analysis.dependentUpgrades.length === 0 ? (
              <>
                <strong>None required</strong>
                <span className="pc-tools-market-meta">Drop-in swap — keep existing platform</span>
              </>
            ) : (
              <>
                <strong>{analysis.dependentUpgrades.map((d) => d.category.toUpperCase()).join(" + ")}</strong>
                <span className="pc-tools-market-meta">
                  +{formatMoney(analysis.dependentTotalLocal, market.currency_code, market.currency_symbol)} extra parts est.
                </span>
              </>
            )}
          </div>
          <span className="upgrade-path-arrow" aria-hidden="true">→</span>
          <div className={`upgrade-path-step is-${analysis.overallStatus === "compatible" ? "ok" : analysis.overallStatus === "incompatible" ? "err" : "warn"}`}>
            <span className="upgrade-path-num">4</span>
            <small>Result</small>
            <strong>{overall.label}</strong>
            <span className="pc-tools-market-meta">
              {analysis.reusableParts.length} part(s) reused · Total est. {formatMoney(analysis.combinedTotalLocal, market.currency_code, market.currency_symbol)}
            </span>
          </div>
        </div>
      </div>

      <div className="pc-tools-card">
        <h3>Compatibility Breakdown (4-State Check)</h3>
        <div className="pc-tools-grid-2">
          {(["incompatible", "needs_verification", "conditional", "compatible"] as CompatibilityStatus4[]).map((statusKey) => {
            const list = analysis.findingsByStatus[statusKey];
            const meta = STATUS_META[statusKey];
            if (list.length === 0) return null;
            return (
              <div key={statusKey} style={{ display: "grid", gap: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  {statusKey === "incompatible" && <XCircle size={16} aria-hidden="true" />}
                  {statusKey === "needs_verification" && <HelpCircle size={16} aria-hidden="true" />}
                  {statusKey === "conditional" && <AlertTriangle size={16} aria-hidden="true" />}
                  {statusKey === "compatible" && <CheckCircle2 size={16} aria-hidden="true" />}
                  <span className={`pct-badge ${meta.cls}`}>{meta.label} ({list.length})</span>
                </div>
                {list.map((f) => (
                  <div key={`${f.rule_id}-${f.title}`} className={`pct-finding-card is-${f.status}`}>
                    <strong>{f.title}</strong>
                    <p style={{ margin: 0, fontSize: "0.86rem", color: "var(--color-text-muted)" }}>{f.beginnerExplanation}</p>
                    <ExplainPopover
                      label="Explain this rule"
                      beginner={`Rule ID: ${f.rule_id}`}
                      technical={f.technicalExplanation}
                      source={f.evidenceSource}
                    />
                  </div>
                ))}
              </div>
            );
          })}
        </div>

        {analysis.reusableParts.length > 0 && (
          <div style={{ paddingTop: 6 }}>
            <strong style={{ fontSize: "0.9rem" }}>Existing Parts You Can Reuse ({analysis.reusableParts.length})</strong>
            <div className="pc-tools-grid-3" style={{ marginTop: 8 }}>
              {analysis.reusableParts.map((rp) => (
                <div key={rp.category} className="pct-finding-card is-compatible">
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 6 }}>
                    <strong>{rp.category.toUpperCase()}</strong>
                    <span className={`pct-badge ${STATUS_META[rp.status].cls}`}>{rp.status === "compatible" ? "Reuse" : rp.status === "conditional" ? "Check" : "Verify"}</span>
                  </div>
                  <div style={{ fontSize: "0.86rem" }}>{rp.label}</div>
                  <small style={{ color: "var(--color-text-muted)" }}>{rp.reason}</small>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
