#!/usr/bin/env node
/**
 * Verification suite for PR #8 Interactive Learning, Gamification & PC Tools Upgrades.
 * Tests:
 *  - Unit pricing honesty (unknown shipping === null, hasUnknownShipping === true, never $0)
 *  - Curated benchmarks expansion (576 rows across 12 titles incl. Valorant, GTA V, BG3, Wukong, PugetBench)
 *  - Troubleshooting 8th flow (swollen-battery-liquid-hazard) + HTML diagnostic report builder
 *  - Live Supabase DB & RLS security (6 new badges, 0 estimate shipping=0, anon RPC DENIED)
 *  - HTTP 200 smoke checks across all upgraded routes (with --http)
 */
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import ts from "typescript";

const nodeRequire = createRequire(import.meta.url);
const cwd = process.cwd();
const runHttp = process.argv.includes("--http");
const BASE = process.env.VERIFY_BASE_URL || "http://127.0.0.1:3000";

function loadEnv() {
  const out = { ...process.env };
  const envPath = path.join(cwd, ".env.local");
  if (fs.existsSync(envPath)) {
    for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (m && !out[m[1]]) out[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  }
  return out;
}

const cache = new Map();
function loadTsModule(relPath) {
  const full = path.resolve(cwd, relPath);
  if (cache.has(full)) return cache.get(full);
  const src = fs.readFileSync(full, "utf8");
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  });
  const mod = { exports: {} };
  cache.set(full, mod.exports);
  const fn = new Function("require", "module", "exports", outputText);
  fn((spec) => {
    if (spec.startsWith("@/")) {
      const target = path.join(cwd, spec.slice(2));
      if (fs.existsSync(target + ".ts")) return loadTsModule(spec.slice(2) + ".ts");
      if (fs.existsSync(target + "/index.ts")) return loadTsModule(spec.slice(2) + "/index.ts");
    }
    if (spec.startsWith(".")) {
      const base = path.resolve(path.dirname(full), spec);
      if (fs.existsSync(base + ".ts")) return loadTsModule(path.relative(cwd, base + ".ts"));
    }
    return nodeRequire(spec);
  }, mod, mod.exports);
  cache.set(full, mod.exports);
  return mod.exports;
}

function assert(cond, msg) {
  if (!cond) throw new Error(`ASSERT FAILED: ${msg}`);
}

async function main() {
  const env = loadEnv();
  const results = [];

  // 1. Pricing honesty: estimate shipping MUST be null, never 0
  const { DEFAULT_MARKETS, DEFAULT_RETAILERS } = loadTsModule("lib/data/markets.ts");
  const { getOffersForPart, calculateAuthoritativeBuildTotal } = loadTsModule("lib/pc-pricing.ts");
  const us = DEFAULT_MARKETS.find((m) => m.country_code === "US");
  const my = DEFAULT_MARKETS.find((m) => m.country_code === "MY");
  const sampleParts = [
    { id: "p1", slug: "amd-ryzen-5-9600x", category: "cpu", brand: "AMD", model: "Ryzen 5 9600X", price_usd: 279, specs: { socket: "AM5", tdpW: 65, integratedGraphics: true } },
    { id: "p2", slug: "nvidia-rtx-5070-12gb", category: "gpu", brand: "NVIDIA", model: "RTX 5070", price_usd: 549, specs: { vramGb: 12, tdpW: 250, recommendedPsuW: 650, lengthMm: 242, powerConnector: "12V-2x6" } },
  ];
  const offersUs = getOffersForPart(sampleParts[1], us, DEFAULT_RETAILERS, []);
  assert(offersUs.length >= 2, "Expected >= 2 US offers");
  for (const o of offersUs) {
    if (o.priceStatus === "estimate") {
      assert(o.shippingCostLocal === null, `Estimate offer must have shippingCostLocal=null, got ${o.shippingCostLocal}`);
    }
  }
  const summaryMy = calculateAuthoritativeBuildTotal({ cpu: "amd-ryzen-5-9600x", gpu: "nvidia-rtx-5070-12gb" }, sampleParts, my, DEFAULT_RETAILERS, []);
  assert(summaryMy.hasUnknownShipping === true && summaryMy.unknownShippingCount === 2, `Expected 2 unknown shipping parts in MY summary, got ${JSON.stringify({ u: summaryMy.unknownShippingCount, h: summaryMy.hasUnknownShipping })}`);
  assert(summaryMy.msrpReferenceTotalLocal > 0, "Expected msrpReferenceTotalLocal > 0");
  results.push("Pricing Honesty (unknown shipping === null, never $0): PASS");

  // 2. Benchmarks expansion & PugetBench workstation handling
  const { CURATED_BENCHMARKS, BENCHMARK_TITLES } = loadTsModule("lib/data/benchmarks.ts");
  const { estimatePerformance } = loadTsModule("lib/pc-benchmarks.ts");
  assert(CURATED_BENCHMARKS.length === 576, `Expected 576 curated benchmarks, got ${CURATED_BENCHMARKS.length}`);
  assert(BENCHMARK_TITLES.length === 12, `Expected 12 benchmark titles, got ${BENCHMARK_TITLES.length}`);
  const requiredTitles = ["Valorant", "Grand Theft Auto V Enhanced", "Baldur's Gate 3", "Black Myth: Wukong", "PugetBench Video Editing (Premiere / DaVinci)"];
  for (const t of requiredTitles) {
    assert(BENCHMARK_TITLES.some((bt) => bt.title === t), `Missing title: ${t}`);
  }
  const puget = estimatePerformance({ gpuSlug: "nvidia-rtx-5070-12gb", title: "PugetBench Video Editing (Premiere / DaVinci)", resolution: "Workstation", preset: "Standard", upscaling: "Native" }, sampleParts, CURATED_BENCHMARKS);
  assert(puget.metricUnit === "Score" && puget.rangeMid > 5000, `Bad PugetBench estimate: ${JSON.stringify(puget)}`);
  results.push("Benchmarks Expansion (576 entries, 12 titles incl. Valorant/GTA V/BG3/Wukong/PugetBench): PASS");

  // 3. Troubleshooting 8th hazard flow + HTML report builder
  const { TROUBLESHOOTING_FLOWS, buildDiagnosticReportHtml, buildTechnicianHandoffSummary } = loadTsModule("lib/troubleshooting-trees.ts");
  assert(TROUBLESHOOTING_FLOWS.length === 8, `Expected 8 troubleshooting flows, got ${TROUBLESHOOTING_FLOWS.length}`);
  const hazardFlow = TROUBLESHOOTING_FLOWS.find((f) => f.slug === "swollen-battery-liquid-hazard");
  assert(hazardFlow && hazardFlow.nodes["hazard-check"] && hazardFlow.nodes["swollen-battery-stop"], "Missing swollen-battery-liquid-hazard flow/nodes");
  const html = buildDiagnosticReportHtml(hazardFlow, [{ nodeId: "hazard-check", nodeTitle: "Triage", question: "Which hazard?", selectedLabel: "Swollen battery", timestamp: "2026-12-23T00:00:00Z" }], "Swollen Battery — Stop", "Laptop <test>", ["Do not puncture"]);
  assert(html.includes("Learn-It PC Diagnostic Report") && html.includes("Laptop &lt;test&gt;") && !html.includes("<test>"), "HTML report escaping failed");
  const txt = buildTechnicianHandoffSummary(hazardFlow, [], "Swollen Battery — Stop", "My laptop", ["Unplug"]);
  assert(txt.includes("swollen lithium battery") && txt.includes("My laptop"), "TXT report missing safety notes");
  results.push("Troubleshooting Safety & Downloadable Reports (8 flows, escaped HTML + TXT): PASS");

  // 4. Live Supabase DB & RLS security checks
  if (env.SUPABASE_ACCESS_TOKEN) {
    const query = async (sql) => {
      const res = await fetch("https://api.supabase.com/v1/projects/ctsjlcfbkibjybiaugxh/database/query", {
        method: "POST",
        headers: { Authorization: `Bearer ${env.SUPABASE_ACCESS_TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify({ query: sql }),
      });
      if (!res.ok) throw new Error(`Supabase query failed (${res.status}): ${await res.text()}`);
      return res.json();
    };
    const [row] = await query(`
      select
        (select count(*)::int from public.badges where slug in ('virtual-builder','cable-master','hardware-spotter','shortcut-sprinter','laptop-tech','safe-diagnostician')) as new_badges,
        (select count(*)::int from public.benchmark_results) as benchmarks,
        (select count(*)::int from public.product_offers where price_status = 'estimate' and shipping_cost = 0) as est_zero_shipping;
    `);
    assert(row.new_badges === 6, `Expected 6 new badges, got ${row.new_badges}`);
    assert(row.benchmarks >= 576, `Expected >= 576 benchmarks, got ${row.benchmarks}`);
    assert(row.est_zero_shipping === 0, `Expected 0 estimate offers with shipping=0, got ${row.est_zero_shipping}`);

    // Confirm anon key CANNOT invoke award_activity_xp RPC
    if (env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      const rpcRes = await fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/rpc/award_activity_xp`, {
        method: "POST",
        headers: {
          apikey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
          Authorization: `Bearer ${env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ p_event_type: "virtual_assembly_completed", p_event_key: "hack-attempt" }),
      });
      assert(rpcRes.status === 401 || rpcRes.status === 403, `Expected anon RPC call denied (401/403), got ${rpcRes.status}`);
    }
    results.push(`Live DB & RPC Security (6 new badges, ${row.benchmarks} benchmarks, 0 zero-ship estimates, anon RPC denied): PASS`);
  }

  // 5. HTTP route smoke checks
  if (runHttp) {
    const routes = [
      ["/", "Interactive PC Anatomy Preview"],
      ["/explore", "Virtual PC Assembly"],
      ["/explore?mode=assembly", "Virtual PC Assembly Challenge"],
      ["/explore?mode=cables", "Cable Connection Simulator"],
      ["/explore?mode=id-game", "Hardware Identification Game"],
      ["/explore?mode=laptop-teardown", "Safe Laptop Disassembly"],
      ["/explore?mode=motherboard", "Interactive Motherboard Connector Map"],
      ["/shortcuts", "Daily Challenge"],
      ["/build", "Quick Build by Budget"],
      ["/build?tool=prices", "Actual Checkout Total"],
      ["/build?tool=upgrade", "Visual Upgrade Path"],
      ["/build?tool=power", "Quick-swap GPU"],
      ["/build?tool=performance", "Small curated baseline"],
      ["/build?tool=bottleneck", "How Limitations Shift Across Workloads"],
      ["/build?tool=troubleshoot", "Swollen Battery"],
      ["/fix", "swollen batteries"],
      ["/learn/computer-basics/what-is-ram", "+20 XP"],
      ["/learn/computer-basics/final-mission-meet-the-computer", "Capstone Mission"],
    ];
    for (const [route, marker] of routes) {
      const res = await fetch(`${BASE}${route}`);
      assert(res.status === 200, `${route} returned HTTP ${res.status}`);
      const body = await res.text();
      assert(body.includes(marker), `${route} missing expected marker "${marker}"`);
    }
    results.push(`HTTP 200 & Upgrade Markers (${routes.length} routes): PASS`);
  }

  console.log("=== UPGRADES VERIFICATION SUMMARY ===");
  for (const r of results) console.log(" ✓", r);
}

main().catch((err) => {
  console.error("FAIL:", err.message);
  process.exit(1);
});
