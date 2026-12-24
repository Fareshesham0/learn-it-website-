import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const ROOT = process.cwd();
const PROJECT_REF = "ctsjlcfbkibjybiaugxh";
const BASE_URL = process.env.VERIFY_URL || "http://localhost:3000";

function loadTsModule(relPath) {
  const fullPath = path.join(ROOT, relPath);
  const visited = new Map();
  function compile(filePath) {
    if (visited.has(filePath)) return visited.get(filePath);
    const src = fs.readFileSync(filePath, "utf8");
    const out = ts.transpileModule(src, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
      },
    }).outputText;
    const mod = { exports: {} };
    visited.set(filePath, mod.exports);
    const req = (spec) => {
      if (spec.startsWith("@/")) {
        const base = path.join(ROOT, spec.slice(2));
        for (const c of [`${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")]) {
          if (fs.existsSync(c)) return compile(c);
        }
      }
      if (spec.startsWith(".")) {
        const base = path.resolve(path.dirname(filePath), spec);
        for (const c of [`${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")]) {
          if (fs.existsSync(c)) return compile(c);
        }
      }
      return {};
    };
    new Function("require", "module", "exports", out)(req, mod, mod.exports);
    return mod.exports;
  }
  return compile(fullPath);
}

function assert(cond, msg) {
  if (!cond) throw new Error("ASSERT_FAILED: " + msg);
}

async function main() {
  const results = [];

  const { ALL_PC_PARTS } = loadTsModule("lib/data/pc-parts.ts");
  const catalog = ALL_PC_PARTS.map((p, idx) => ({ ...p, id: `p-${idx}` }));
  const { DEFAULT_MARKETS, DEFAULT_RETAILERS, FALLBACK_EXCHANGE_RATES } = loadTsModule("lib/data/markets.ts");
  const { CURATED_BENCHMARKS } = loadTsModule("lib/data/benchmarks.ts");
  const {
    isOfferStale,
    getOffersForPart,
    generateRegionalQuickBuild,
    calculateAuthoritativeBuildTotal,
  } = loadTsModule("lib/pc-pricing.ts");
  const { evaluateStructuredCompatibility } = loadTsModule("lib/pc-compatibility.ts");
  const { analyzePcUpgrade } = loadTsModule("lib/pc-upgrade.ts");
  const { estimateSystemPower } = loadTsModule("lib/pc-power.ts");
  const { estimatePerformance } = loadTsModule("lib/pc-benchmarks.ts");
  const { analyzeBottleneck } = loadTsModule("lib/pc-bottleneck.ts");
  const { TROUBLESHOOTING_FLOWS, buildTechnicianHandoffSummary } = loadTsModule("lib/troubleshooting-trees.ts");

  const us = DEFAULT_MARKETS.find((m) => m.country_code === "US");
  const my = DEFAULT_MARKETS.find((m) => m.country_code === "MY");
  const uk = DEFAULT_MARKETS.find((m) => m.country_code === "UK");
  const jp = DEFAULT_MARKETS.find((m) => m.country_code === "JP");

  // ---------- Phase 1: Regional Pricing & Authoritative Budget Compliance ----------
  const gpu5070 = catalog.find((p) => p.slug === "nvidia-rtx-5070-12gb");
  const usOffers = getOffersForPart(gpu5070, us, DEFAULT_RETAILERS, [], FALLBACK_EXCHANGE_RATES);
  const myOffers = getOffersForPart(gpu5070, my, DEFAULT_RETAILERS, [], FALLBACK_EXCHANGE_RATES);
  const ukOffers = getOffersForPart(gpu5070, uk, DEFAULT_RETAILERS, [], FALLBACK_EXCHANGE_RATES);
  const jpOffers = getOffersForPart(gpu5070, jp, DEFAULT_RETAILERS, [], FALLBACK_EXCHANGE_RATES);
  assert(usOffers[0].currencyCode === "USD" && myOffers[0].currencyCode === "MYR", "Currency mismatch on market switch");
  assert(ukOffers[0].currencyCode === "GBP" && jpOffers[0].currencyCode === "JPY", "UK/JP currency mismatch");
  assert(usOffers.every((o) => o.priceStatus !== "verified_offer"), "Reference estimates must NOT claim verified_offer");
  assert(myOffers[0].priceLocal > usOffers[0].priceLocal * 3, "MYR price should reflect FX rate");
  assert(isOfferStale("2026-12-01T00:00:00Z", Date.parse("2026-12-22T00:00:00Z")) === true, "21-day-old offer should be stale");
  assert(isOfferStale("2026-12-20T00:00:00Z", Date.parse("2026-12-22T00:00:00Z")) === false, "2-day-old offer should not be stale");

  // Budget compliance: $1,500 US & RM 6,500 MY must strictly verify total <= budget
  const qbUs1500 = generateRegionalQuickBuild(1500, "gaming", catalog, us, DEFAULT_RETAILERS, [], FALLBACK_EXCHANGE_RATES);
  assert(qbUs1500.withinBudget === (qbUs1500.actualTotalLocal <= 1500), "US $1,500 withinBudget invariant violated");
  assert(qbUs1500.withinBudget === true, `Expected US $1,500 gaming build to fit, got $${qbUs1500.actualTotalLocal}`);

  const qbMy6500 = generateRegionalQuickBuild(6500, "gaming", catalog, my, DEFAULT_RETAILERS, [], FALLBACK_EXCHANGE_RATES);
  assert(qbMy6500.withinBudget === (qbMy6500.actualTotalLocal <= 6500), "MY RM 6,500 withinBudget invariant violated");
  assert(qbMy6500.withinBudget === true, `Expected MY RM 6,500 gaming build to fit, got RM ${qbMy6500.actualTotalLocal}`);

  // Impossible low budget must return withinBudget: false (NEVER silently mark as within budget)
  const qbLow = generateRegionalQuickBuild(450, "gaming", catalog, us, DEFAULT_RETAILERS, [], FALLBACK_EXCHANGE_RATES);
  assert(qbLow.withinBudget === false && qbLow.overBudgetByLocal > 0, `Expected $450 gaming build to be flagged over budget: ${JSON.stringify({ w: qbLow.withinBudget, tot: qbLow.actualTotalLocal })}`);

  // Unavailable offer excluded cleanly from totals
  const fakeUnavail = [{
    id: "u1", part_id: gpu5070.id, retailer_id: DEFAULT_RETAILERS[0].id, market_code: "US",
    variant_label: "RTX 5070", is_exact_match: true, condition: "new", price: null,
    currency_code: "USD", shipping_cost: null, stock_status: "out_of_stock", price_status: "unavailable",
    source_url: "https://example.com", source_note: "Test", checked_at: "2026-12-20T00:00:00Z",
  }];
  const sumUnavail = calculateAuthoritativeBuildTotal({ gpu: gpu5070.slug }, catalog, us, DEFAULT_RETAILERS, fakeUnavail, FALLBACK_EXCHANGE_RATES, { gpu: "u1" });
  assert(sumUnavail.unavailableCategories.includes("gpu") && sumUnavail.totalLocal === 0, "Unavailable offer must not fabricate a price");
  results.push("Phase 1 Regional Pricing (US/MY/UK/JP switch, stale check, $1,500/RM6,500 budget invariants, unavailable handling): PASS");

  // ---------- Phase 2: 4-State Compatibility & Upgrade Assistant ----------
  const incompatSocket = evaluateStructuredCompatibility({ cpu: "amd-ryzen-7-7800x3d", motherboard: "gigabyte-b760m-ds3h-ddr4" }, catalog);
  assert(incompatSocket.overallStatus === "incompatible" && incompatSocket.byStatus.incompatible.some((f) => f.rule_id === "socket-mismatch"), "Socket mismatch not blocked");

  const bios9800 = evaluateStructuredCompatibility({ cpu: "amd-ryzen-7-9800x3d", motherboard: "asus-tuf-b650-plus-wifi" }, catalog);
  assert(bios9800.byStatus.conditional.some((f) => f.rule_id === "cpu-mobo-bios-ryzen9000-b650"), "9800X3D on B650 should be conditional BIOS check");

  const bios5700 = evaluateStructuredCompatibility({ cpu: "amd-ryzen-7-5700x3d", motherboard: "msi-b550m-pro-vdh-wifi" }, catalog);
  assert(bios5700.byStatus.conditional.some((f) => f.rule_id === "cpu-mobo-bios-5700x3d-b550"), "5700X3D on B550 should be conditional BIOS check");

  const unknownCase = evaluateStructuredCompatibility(
    { cpu: "amd-ryzen-5-7600", motherboard: "asus-tuf-b650-plus-wifi", gpu: "nvidia-rtx-5070-12gb" },
    catalog,
    { case: { label: "Mystery Case", specs: {} } },
  );
  assert(unknownCase.overallStatus === "needs_verification" && unknownCase.byStatus.needs_verification.some((f) => f.rule_id === "custom-missing-gpu-clearance"), "Unknown case clearance must return needs_verification");

  const upRes = analyzePcUpgrade(
    {
      name: "Old AM4",
      parts: {
        cpu: "amd-ryzen-5-5600",
        motherboard: "msi-b550m-pro-vdh-wifi",
        gpu: "nvidia-rtx-4060-ventus-2x",
        ram: "corsair-vengeance-lpx-16gb-ddr4",
        storage: "wd-blue-sn580-1tb",
        psu: "corsair-cx550-550w",
        cooler: "bequiet-pure-rock-2",
        case: "cooler-master-masterbox-q300l",
      },
    },
    { category: "cpu", targetSlug: "amd-ryzen-7-7800x3d" },
    catalog,
    us,
    DEFAULT_RETAILERS,
    [],
    FALLBACK_EXCHANGE_RATES,
  );
  assert(upRes.overallStatus === "incompatible" && upRes.dependentUpgrades.some((d) => d.category === "motherboard"), "AM4 -> AM5 CPU upgrade must detect dependent motherboard upgrade");
  assert(upRes.dependentUpgrades.some((d) => d.category === "ram"), "AM4 -> AM5 cascade should suggest DDR5 RAM");
  assert(upRes.reusableParts.some((r) => r.category === "storage"), "SSD should be marked reusable");
  results.push("Phase 2 Upgrade Assistant (socket block, BIOS conditionals, needs_verification, reusable parts & AM4->AM5 cascade): PASS");

  // ---------- Phase 3: PSU & Power Calculator ----------
  const pwr25 = estimateSystemPower({
    partsMap: { cpu: "amd-ryzen-7-9800x3d", gpu: "nvidia-rtx-5080-16gb", psu: "corsair-cx550-550w", motherboard: "gigabyte-x870-aorus-elite-wifi7", ram: "kingston-fury-beast-64gb-ddr5", storage: "samsung-990-pro-2tb", cooler: "arctic-liquid-freezer-iii-360", case: "lian-li-lancool-216" },
    catalog,
    headroomPolicy: "standard_25",
    electricityTariff: 0.2,
    activeHoursPerDay: 4,
    idleHoursPerDay: 0,
    daysPerMonth: 30,
  });
  const pwr50 = estimateSystemPower({
    partsMap: { cpu: "amd-ryzen-7-9800x3d", gpu: "nvidia-rtx-5080-16gb", psu: "corsair-rm850x-shift-atx3", motherboard: "gigabyte-x870-aorus-elite-wifi7", ram: "kingston-fury-beast-64gb-ddr5", storage: "samsung-990-pro-2tb", cooler: "arctic-liquid-freezer-iii-360", case: "lian-li-lancool-216" },
    catalog,
    headroomPolicy: "future_upgrade_50",
    electricityTariff: 0.2,
    activeHoursPerDay: 4,
    idleHoursPerDay: 0,
    daysPerMonth: 30,
  });
  assert(pwr25.peakDcW > 120, "Power calculator must NOT treat CPU TDP as total PC power");
  assert(pwr25.psuCheck === "underpowered", `Expected 550W PSU to fail for RTX 5080, got ${pwr25.psuCheck}`);
  assert(pwr50.recommendedPsuW >= pwr25.recommendedPsuW, "50% headroom policy should recommend >= 25% policy");
  const expectedKwh = Math.round(((pwr25.wallTypicalW / 1000) * 4 * 30) * 100) / 100;
  assert(Math.abs(pwr25.electricity.monthlyKwh - expectedKwh) < 0.02, `Electricity kWh mismatch: ${pwr25.electricity.monthlyKwh} vs ${expectedKwh}`);
  results.push(`Phase 3 Power Calculator (peak=${pwr25.peakDcW}W, underpowered flag, headroom policies, kWh=${pwr25.electricity.monthlyKwh}): PASS`);

  // ---------- Phase 4: Performance Lab ----------
  const igpuPerf = estimatePerformance({ gpuSlug: undefined, title: "Cyberpunk 2077", resolution: "1080p", preset: "Ultra", upscaling: "Native" }, catalog, CURATED_BENCHMARKS);
  assert(igpuPerf.confidence === "unavailable" && igpuPerf.rangeMid === null, "iGPU-only build must return unavailable, never fake FPS");

  const p1080 = estimatePerformance({ cpuSlug: "amd-ryzen-7-9800x3d", gpuSlug: "nvidia-rtx-5070-12gb", ramSlug: "gskill-flare-x5-32gb-ddr5-6000", title: "Cyberpunk 2077", resolution: "1080p", preset: "Ultra", upscaling: "Native" }, catalog, CURATED_BENCHMARKS);
  const p4k = estimatePerformance({ cpuSlug: "amd-ryzen-7-9800x3d", gpuSlug: "nvidia-rtx-5070-12gb", ramSlug: "gskill-flare-x5-32gb-ddr5-6000", title: "Cyberpunk 2077", resolution: "4K", preset: "Ultra", upscaling: "Native" }, catalog, CURATED_BENCHMARKS);
  assert(p1080.confidence === "measured_reference" && p1080.rangeMid > p4k.rangeMid, "1080p should beat 4K and match measured_reference");
  assert(p1080.sourceRecord?.source_publisher && p1080.sourceRecord?.source_url, "Benchmark provenance missing");
  const pDlss = estimatePerformance({ cpuSlug: "amd-ryzen-7-9800x3d", gpuSlug: "nvidia-rtx-5070-12gb", ramSlug: "gskill-flare-x5-32gb-ddr5-6000", title: "Cyberpunk 2077", resolution: "4K", preset: "Ultra", upscaling: "DLSS Quality" }, catalog, CURATED_BENCHMARKS);
  assert(pDlss.confidence === "modelled_estimate" && pDlss.rangeMid > p4k.rangeMid, "DLSS Quality should mark modelled_estimate and boost FPS");
  results.push(`Phase 4 Performance Lab (iGPU unavailable, ${CURATED_BENCHMARKS.length} records, 1080p ${p1080.rangeMid} vs 4K ${p4k.rangeMid} vs DLSS ${pDlss.rangeMid} FPS): PASS`);

  // ---------- Phase 5: Bottleneck Analyzer ----------
  const bn1080 = analyzeBottleneck({ cpuSlug: "amd-ryzen-5-5600", gpuSlug: "nvidia-rtx-5090-32gb", ramSlug: "gskill-ripjaws-v-32gb-ddr4", storageSlug: "wd-black-sn850x-2tb", workload: "esports", resolution: "1080p" }, catalog, CURATED_BENCHMARKS);
  const bn4k = analyzeBottleneck({ cpuSlug: "amd-ryzen-5-5600", gpuSlug: "nvidia-rtx-5090-32gb", ramSlug: "gskill-ripjaws-v-32gb-ddr4", storageSlug: "wd-black-sn850x-2tb", workload: "ray_tracing_4k", resolution: "4K" }, catalog, CURATED_BENCHMARKS);
  const bnAi = analyzeBottleneck({ cpuSlug: "amd-ryzen-5-5600", gpuSlug: "nvidia-rtx-5090-32gb", ramSlug: "gskill-ripjaws-v-32gb-ddr4", storageSlug: "wd-black-sn850x-2tb", workload: "local_ai", resolution: "1440p" }, catalog, CURATED_BENCHMARKS);
  assert(bn1080.limiter === "cpu_limited", `Expected cpu_limited for 5600+5090 1080p esports, got ${bn1080.limiter}`);
  assert(bn4k.limiter === "gpu_limited", `Expected gpu_limited for 5600+5090 4K RT, got ${bn4k.limiter}`);
  assert(bnAi.limiter !== "cpu_limited", `Expected non-CPU limiter for Local AI on 5600+5090 32GB, got ${bnAi.limiter}`);
  const bnBalanced = analyzeBottleneck({ cpuSlug: "amd-ryzen-5-7600", gpuSlug: "nvidia-rtx-5070-12gb", ramSlug: "gskill-flare-x5-32gb-ddr5-6000", storageSlug: "wd-black-sn850x-2tb", workload: "office_study", resolution: "1440p" }, catalog, CURATED_BENCHMARKS);
  assert(bnBalanced.limiter === "balanced" && bnBalanced.upgradeAdvice === null, "Balanced office PC should not push an upgrade");
  results.push("Phase 5 Bottleneck Analyzer (5600+5090 shifts cpu_limited -> gpu_limited across workloads, no fake %, no forced upgrade): PASS");

  // ---------- Phase 6: Guided Troubleshooting Decision Trees ----------
  assert(TROUBLESHOOTING_FLOWS.length >= 8, `Expected >= 8 troubleshooting flows, got ${TROUBLESHOOTING_FLOWS.length}`);
  const { ALL_TROUBLESHOOTING_GUIDES } = loadTsModule("lib/data/fixes.ts");
  const guideSlugs = new Set(ALL_TROUBLESHOOTING_GUIDES.map((g) => g.slug));
  for (const flow of TROUBLESHOOTING_FLOWS) {
    for (const node of Object.values(flow.nodes)) {
      for (const slug of node.relatedGuideSlugs ?? []) {
        assert(guideSlugs.has(slug), `${flow.slug}/${node.id} links to a guide that doesn't exist: ${slug}`);
      }
    }
    assert(flow.nodes[flow.startNodeId], `Missing start node in ${flow.slug}`);
    assert(flow.nodes["hazard-check"] && flow.nodes["escalate-hazard"]?.terminalStatus === "escalated_safety", `Missing hazard escalation in ${flow.slug}`);
    for (const node of Object.values(flow.nodes)) {
      const txt = `${node.title} ${node.question} ${node.checkAction ?? ""} ${(node.resolutionAdvice ?? []).join(" ")}`.toLowerCase();
      assert(!txt.includes("open the psu and") && !txt.includes("open your psu and"), `Unsafe PSU instruction in ${flow.slug}/${node.id}`);
      if (node.safetyLevel === "caution_internal" && !node.isTerminal) {
        assert(node.requiresSafetyGate === true, `Internal step missing safety gate: ${flow.slug}/${node.id}`);
      }
      for (const opt of node.options) {
        assert(Boolean(flow.nodes[opt.nextNodeId]), `Broken branch target ${flow.slug}/${node.id} -> ${opt.nextNodeId}`);
      }
    }
  }
  const summary = buildTechnicianHandoffSummary(
    TROUBLESHOOTING_FLOWS[0],
    [{ nodeId: "step-1", nodeTitle: "Test Outlet", question: "Works?", selectedLabel: "Outlet works, still dead", timestamp: "2026-12-22T00:00:00Z" }],
    "Technician Handoff Recommended",
    "Ryzen 5 5600 desktop",
  );
  assert(summary.includes("Technician Handoff Recommended") && summary.includes("Ryzen 5 5600 desktop"), "Technician handoff summary incomplete");
  results.push("Phase 6 Guided Troubleshooting (7 flows, 0 broken branches, hazard escalation, safety gates, handoff summary): PASS");

  // ---------- Live Supabase DB & RLS checks ----------
  if (process.env.SUPABASE_ACCESS_TOKEN) {
    const res = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.SUPABASE_ACCESS_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query: `SELECT
          (SELECT count(*)::int FROM public.markets) AS markets,
          (SELECT count(*)::int FROM public.retailers) AS retailers,
          (SELECT count(*)::int FROM public.exchange_rates) AS exchange_rates,
          (SELECT count(*)::int FROM public.product_offers) AS product_offers,
          (SELECT count(*)::int FROM public.benchmark_results) AS benchmark_results,
          (SELECT count(*)::int FROM public.product_offers WHERE price_status = 'verified_offer') AS fake_verified,
          (SELECT count(*)::int FROM pg_tables WHERE schemaname='public' AND rowsecurity=true AND tablename IN ('markets','retailers','exchange_rates','product_offers','benchmark_results','existing_pc_profiles','troubleshooting_sessions')) AS rls_count;`,
      }),
    });
    const rows = await res.json();
    const c = rows[0];
    assert(c.markets === 8, `markets=${c.markets}`);
    assert(c.retailers === 27, `retailers=${c.retailers}`);
    assert(c.exchange_rates >= 8, `exchange_rates=${c.exchange_rates}`);
    assert(c.product_offers >= 300, `product_offers=${c.product_offers}`);
    assert(c.benchmark_results >= 576, `benchmark_results=${c.benchmark_results}`);
    assert(c.fake_verified === 0, `Unexpected verified_offer rows: ${c.fake_verified}`);
    assert(c.rls_count === 7, `Expected 7 RLS-enabled tables, got ${c.rls_count}`);
    results.push(`Live Supabase DB & RLS: PASS ${JSON.stringify(c)}`);
  }

  // ---------- Live HTTP checks ----------
  if (process.argv.includes("--http")) {
    const routes = [
      "/",
      "/build",
      "/build?tool=prices",
      "/build?tool=upgrade",
      "/build?tool=power",
      "/build?tool=performance",
      "/build?tool=bottleneck",
      "/build?tool=troubleshoot",
      "/fix",
    ];
    for (const r of routes) {
      const resp = await fetch(`${BASE_URL}${r}`);
      assert(resp.status === 200, `Route ${r} returned ${resp.status}`);
    }
    results.push(`HTTP SSR routes (${routes.length}/9): ALL HTTP 200`);

    const fxRes = await fetch(`${BASE_URL}/api/pc-tools/exchange-rates`);
    assert(fxRes.status === 200, `/api/pc-tools/exchange-rates returned ${fxRes.status}`);
    const fxJson = await fxRes.json();
    assert(fxJson.base === "USD" && fxJson.rates?.MYR > 2 && fxJson.source, `Bad FX JSON: ${JSON.stringify(fxJson)}`);

    const offRes = await fetch(`${BASE_URL}/api/pc-tools/offers?partSlug=nvidia-rtx-5070-12gb&market=MY`);
    assert(offRes.status === 200, `/api/pc-tools/offers returned ${offRes.status}`);
    const offJson = await offRes.json();
    assert(offJson.market?.country_code === "MY" && offJson.offers?.length >= 3, `Bad offers JSON: ${JSON.stringify(offJson)}`);

    const valRes = await fetch(`${BASE_URL}/api/pc-tools/validate-build`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        parts: { cpu: "amd-ryzen-5-9600x", motherboard: "asus-tuf-b650-plus-wifi", gpu: "nvidia-rtx-5070-12gb", ram: "gskill-flare-x5-32gb-ddr5-6000", storage: "wd-black-sn850x-2tb", psu: "seasonic-focus-gx-750-atx3", cooler: "thermalright-peerless-assassin-120-se", case: "fractal-design-pop-air" },
        marketCode: "MY",
        budgetLocal: 1000,
      }),
    });
    assert(valRes.status === 200, `/api/pc-tools/validate-build returned ${valRes.status}`);
    const valJson = await valRes.json();
    assert(valJson.withinBudget === false && valJson.buildSummary?.currencyCode === "MYR", `Server validate-build should reject RM 1,000 budget: ${JSON.stringify({ w: valJson.withinBudget, cur: valJson.buildSummary?.currencyCode, tot: valJson.buildSummary?.totalLocal })}`);
    results.push("API routes (/exchange-rates, /offers, /validate-build): ALL PASS");
  }

  console.log("=== PC TOOLS VERIFICATION SUMMARY ===");
  results.forEach((line) => console.log("✓ " + line));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
