import type { PcBuildPartsMap, PcPartCategory, PcPartSpecs } from "@/lib/supabase/database.types";

export type PcToolsTab =
  | "builder"
  | "prices"
  | "upgrade"
  | "power"
  | "performance"
  | "bottleneck"
  | "troubleshoot"
  | "my-builds";

// ---------- Phase 1: Markets, Retailers & Regional Pricing ----------

export type TaxDisplayMode = "tax_excluded" | "tax_included";
export type PriceStatus = "verified_offer" | "cached_offer" | "estimate" | "unavailable";
export type StockStatus = "in_stock" | "limited" | "out_of_stock" | "unknown";
export type OfferCondition = "new" | "used" | "refurbished";

export type MarketConfig = {
  country_code: string;
  name: string;
  currency_code: string;
  currency_symbol: string;
  tax_display_mode: TaxDisplayMode;
  tax_label: string;
  regional_price_factor: number;
  default_kwh_rate: number;
  enabled: boolean;
  sort_order: number;
};

export type RetailerConfig = {
  id: string;
  slug: string;
  name: string;
  market_code: string;
  base_url: string;
  search_url_template: string;
  integration_type: "reference_directory" | "partner_feed" | "api";
  shipping_note: string;
  enabled: boolean;
  sort_order: number;
};

export type ExchangeRateInfo = {
  base: string;
  rates: Record<string, number>;
  source: string;
  observedAt: string;
  live: boolean;
};

export type ProductOfferRecord = {
  id: string;
  part_id: string;
  retailer_id: string;
  market_code: string;
  variant_label: string;
  is_exact_match: boolean;
  condition: OfferCondition;
  price: number | null;
  currency_code: string;
  shipping_cost: number | null;
  stock_status: StockStatus;
  price_status: PriceStatus;
  source_url: string;
  source_note: string;
  checked_at: string;
};

export type ProductOfferView = {
  id: string;
  partId: string;
  partSlug: string;
  retailerId: string;
  retailerSlug: string;
  retailerName: string;
  marketCode: string;
  variantLabel: string;
  isExactMatch: boolean;
  condition: OfferCondition;
  priceLocal: number | null;
  currencyCode: string;
  currencySymbol: string;
  shippingCostLocal: number | null;
  deliveredTotalLocal: number | null;
  priceUsdEquivalent: number | null;
  shippingNote: string;
  taxNote: string;
  stockStatus: StockStatus;
  priceStatus: PriceStatus;
  isStale: boolean;
  sourceUrl: string;
  sourceNote: string;
  checkedAt: string;
  isBestValue: boolean;
  fromDatabase: boolean;
};

export type PartPriceHistoryPoint = {
  date: string;
  label: string;
  priceLocal: number;
  status: "msrp_launch" | "reference_fx";
  provenance: string;
};

export type BuildSummaryLine = {
  category: PcPartCategory;
  partSlug: string;
  partName: string;
  offer: ProductOfferView | null;
  msrpReferenceLocal: number;
  priceLocal: number | null;
  shippingLocal: number | null;
  deliveredLocal: number | null;
  priceStatus: PriceStatus;
  isStale: boolean;
  checkedAt: string | null;
};

export type BuildSummary = {
  marketCode: string;
  currencyCode: string;
  currencySymbol: string;
  taxDisplayMode: TaxDisplayMode;
  taxLabel: string;
  subtotalLocal: number;
  shippingLocal: number;
  knownShippingLocal: number;
  unknownShippingCount: number;
  hasUnknownShipping: boolean;
  msrpReferenceTotalLocal: number;
  totalLocal: number;
  totalUsd: number;
  hasEstimates: boolean;
  hasCachedOffers: boolean;
  hasStaleOffers: boolean;
  hasVerifiedOffers: boolean;
  unavailableCategories: PcPartCategory[];
  excludedCosts: string[];
  lines: BuildSummaryLine[];
};

// ---------- Phase 2: 4-State Compatibility & Upgrade Assistant ----------

export type CompatibilityStatus4 =
  | "compatible"
  | "conditional"
  | "incompatible"
  | "needs_verification";

export type StructuredCompatFinding = {
  rule_id: string;
  status: CompatibilityStatus4;
  severity: "info" | "warning" | "error" | "verify";
  title: string;
  beginnerExplanation: string;
  technicalExplanation: string;
  evidenceSource: string;
  affectedCategories: PcPartCategory[];
  fix?: {
    actionLabel: string;
    category: PcPartCategory;
    replacementSlug: string;
    replacementName: string;
    brand: string;
    reason: string;
  };
};

export type StructuredCompatReport = {
  overallStatus: CompatibilityStatus4;
  findings: StructuredCompatFinding[];
  byStatus: Record<CompatibilityStatus4, StructuredCompatFinding[]>;
  slotStatus4: Record<PcPartCategory, CompatibilityStatus4 | "empty">;
};

export type CustomPartSpec = {
  label: string;
  specs: Partial<PcPartSpecs>;
};

export type ExistingPcProfileData = {
  id?: string;
  name: string;
  parts: PcBuildPartsMap;
  customParts?: Partial<Record<PcPartCategory, CustomPartSpec>>;
  notes?: string | null;
  updatedAt?: string;
};

export type UpgradeProposal = {
  category: PcPartCategory;
  targetSlug: string;
  targetCustom?: CustomPartSpec;
};

export type ReusablePartNote = {
  category: PcPartCategory;
  label: string;
  status: "compatible" | "conditional" | "needs_verification";
  reason: string;
};

export type DependentUpgradeItem = {
  category: PcPartCategory;
  currentLabel: string;
  recommendedSlug: string;
  recommendedLabel: string;
  reason: string;
  estimatedPriceLocal: number | null;
  priceStatus: PriceStatus;
};

export type UpgradeSlotVisualStatus =
  | "empty"
  | "reusable"
  | "upgraded_ok"
  | "conditional"
  | "incompatible"
  | "needs_verification";

export type UpgradeAnalysisResult = {
  overallStatus: CompatibilityStatus4;
  headline: string;
  summary: string;
  mergedParts: PcBuildPartsMap;
  mergedCustomParts: Partial<Record<PcPartCategory, CustomPartSpec>>;
  findingsByStatus: Record<CompatibilityStatus4, StructuredCompatFinding[]>;
  reusableParts: ReusablePartNote[];
  dependentUpgrades: DependentUpgradeItem[];
  targetPriceLocal: number | null;
  targetPriceStatus: PriceStatus;
  dependentTotalLocal: number;
  combinedTotalLocal: number | null;
  currencyCode: string;
  currencySymbol: string;
  slotVisualStatus: Record<PcPartCategory, UpgradeSlotVisualStatus>;
};

// ---------- Phase 3: PSU & Power Calculator ----------

export type HeadroomPolicy = "standard_25" | "quiet_40" | "future_upgrade_50";

export type PowerComponentBreakdown = {
  id: string;
  label: string;
  specType: string;
  idleW: number;
  typicalW: number;
  peakW: number;
  sourceNote: string;
};

export type PowerConnectorRequirement = {
  connector: string;
  quantity: string;
  reason: string;
  metBySelectedPsu: "yes" | "adapter_needed" | "unknown" | "no_psu";
};

export type PowerEstimateResult = {
  idleDcW: number;
  typicalDcW: number;
  peakDcW: number;
  psuEfficiencyRatio: number;
  psuEfficiencyLabel: string;
  wallIdleW: number;
  wallTypicalW: number;
  wallPeakW: number;
  headroomPolicy: HeadroomPolicy;
  headroomFactor: number;
  recommendedPsuW: number;
  gpuRecommendedPsuW: number;
  selectedPsuW: number | null;
  psuLoadPctTypical: number | null;
  psuLoadPctPeak: number | null;
  psuCheck: "ok" | "underpowered" | "connector_warning" | "form_factor_error" | "no_psu";
  psuCheckMessage: string;
  transientSpikeNote: string | null;
  connectorRequirements: PowerConnectorRequirement[];
  psuProtectionNotes: string[];
  breakdown: PowerComponentBreakdown[];
  suggestedPsus: { slug: string; label: string; wattage: number; efficiency: string; atx3: boolean; reason: string }[];
  electricity: {
    activeHoursPerDay: number;
    idleHoursPerDay: number;
    daysPerMonth: number;
    tariffPerKwh: number;
    currencySymbol: string;
    monthlyActiveKwh: number;
    monthlyIdleKwh: number;
    monthlyKwh: number;
    monthlyCost: number;
    annualKwh: number;
    annualCost: number;
    formulaBreakdown: string;
  };
};

// ---------- Phase 4: Performance Lab ----------

export type BenchmarkWorkloadType = "game" | "creator" | "productivity";
export type BenchmarkResolution = "1080p" | "1440p" | "4K" | "Workstation";
export type UpscalingMode =
  | "Native"
  | "DLSS Quality"
  | "FSR Quality"
  | "XeSS Quality"
  | "Frame Generation";

export type BenchmarkRecord = {
  slug: string;
  title: string;
  workload_type: BenchmarkWorkloadType;
  app_version: string;
  gpu_slug: string;
  test_cpu: string;
  test_ram: string;
  resolution: BenchmarkResolution;
  preset: string;
  upscaling: string;
  avg_fps: number | null;
  low_1pct_fps: number | null;
  metric_unit: string;
  vram_usage_gb: number | null;
  driver_version: string;
  source_publisher: string;
  source_url: string;
  tested_at: string;
  sample_count: number;
  notes: string | null;
};

export type PerformanceConfidence = "measured_reference" | "modelled_estimate" | "unavailable";

export type ResolutionComparisonPoint = {
  resolution: "1080p" | "1440p" | "4K";
  avgFps: number | null;
  low1pctFps: number | null;
  confidence: PerformanceConfidence;
};

export type PerformanceEstimateResult = {
  confidence: PerformanceConfidence;
  title: string;
  resolution: BenchmarkResolution;
  preset: string;
  upscaling: UpscalingMode;
  metricUnit: string;
  rangeLow: number | null;
  rangeMid: number | null;
  rangeHigh: number | null;
  low1pctFps: number | null;
  expectedVramGb: number | null;
  gpuVramGb: number | null;
  vramStatus: "comfortable" | "tight" | "insufficient" | "unknown";
  cpuUtilizationLabel: string;
  gpuUtilizationLabel: string;
  upscalingNote: string | null;
  sourceRecord: BenchmarkRecord | null;
  adjustmentsApplied: string[];
  limitations: string[];
  unavailableReason: string | null;
  multiResolution: ResolutionComparisonPoint[];
  monitorSuggestion: string | null;
};

// ---------- Phase 5: Bottleneck Analyzer ----------

export type BottleneckWorkload =
  | "esports"
  | "aaa_gaming"
  | "ray_tracing_4k"
  | "streaming"
  | "video_editing"
  | "rendering_3d"
  | "compiling_dev"
  | "local_ai"
  | "office_study";

export type BottleneckLimiter =
  | "balanced"
  | "cpu_limited"
  | "gpu_limited"
  | "vram_limited"
  | "memory_limited"
  | "storage_limited";

export type BottleneckUpgradeAdvice = {
  category: PcPartCategory;
  currentLabel: string;
  suggestedLabel: string;
  suggestedSlug: string;
  expectedBenefit: string;
  tradeOff: string;
  estimatedPriceLocal: number | null;
};

export type BottleneckAnalysisResult = {
  workload: BottleneckWorkload;
  workloadLabel: string;
  resolution: "1080p" | "1440p" | "4K";
  limiter: BottleneckLimiter;
  limiterTitle: string;
  summary: string;
  cpuDemandScore: number; // qualitative 0-100 demand bar, NOT universal bottleneck %
  gpuDemandScore: number;
  memoryDemandScore: number;
  storageDemandScore: number;
  evidenceBasis: "measured_and_heuristic" | "heuristic_only";
  conditions: string[];
  uncertaintyNote: string;
  upgradeAdvice: BottleneckUpgradeAdvice | null;
  crossWorkloadMatrix: {
    workload: BottleneckWorkload;
    workloadLabel: string;
    resolution: "1080p" | "1440p" | "4K";
    limiter: BottleneckLimiter;
    limiterTitle: string;
    shortReason: string;
  }[];
};

// ---------- Phase 6: Guided Troubleshooting Decision Trees ----------

export type TroubleshootingSafetyLevel = "safe_external" | "caution_internal" | "stop_hazard";

export type TroubleshootingOption = {
  label: string;
  nextNodeId: string;
  note?: string;
};

export type TroubleshootingDiagramId =
  | "gpu-vs-mobo-hdmi"
  | "psu-switch"
  | "ram-reseat"
  | "airflow-dust"
  | "m2-ssd"
  | "battery-hazard";

export type TroubleshootingNode = {
  id: string;
  title: string;
  safetyLevel: TroubleshootingSafetyLevel;
  requiresSafetyGate?: boolean;
  safetyGateText?: string;
  question: string;
  checkAction?: string;
  whyItMatters: string;
  expectedOutcome?: string;
  diagramId?: TroubleshootingDiagramId;
  isTerminal?: boolean;
  terminalStatus?: "resolved" | "escalated_safety" | "technician_handoff";
  resolutionAdvice?: string[];
  relatedGuideSlugs?: string[];
  options: TroubleshootingOption[];
};

export type TroubleshootingFlow = {
  slug: string;
  category: string;
  title: string;
  subtitle: string;
  icon: "power" | "monitor" | "boot" | "thermometer" | "crash" | "gauge" | "wifi" | "shield";
  estimatedMinutes: number;
  startNodeId: string;
  nodes: Record<string, TroubleshootingNode>;
};

export type TroubleshootingAnswerEntry = {
  nodeId: string;
  nodeTitle: string;
  question: string;
  selectedLabel: string;
  timestamp: string;
};

export type TroubleshootingSessionRecord = {
  id: string;
  flow_slug: string;
  category: string;
  device_notes: string | null;
  status: "in_progress" | "resolved" | "escalated_safety" | "technician_handoff";
  answers: TroubleshootingAnswerEntry[];
  summary: string | null;
  created_at: string;
  updated_at: string;
};
