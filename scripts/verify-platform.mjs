import fs from "node:fs";
import http from "node:http";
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

  // 1. Verify PC Compatibility Engine, Catalog Expansion & Auto-Fix
  const { ALL_PC_PARTS } = loadTsModule("lib/data/pc-parts.ts");
  const { evaluatePcBuild, generateQuickBuild } = loadTsModule("lib/pc-compatibility.ts");
  const catalog = ALL_PC_PARTS.map((p, idx) => ({ ...p, id: `p-${idx}` }));

  const cpuCount = catalog.filter((p) => p.category === "cpu").length;
  const gpuCount = catalog.filter((p) => p.category === "gpu").length;
  const psuCount = catalog.filter((p) => p.category === "psu").length;
  assert(cpuCount === 19, `Expected 19 CPUs, got ${cpuCount}`);
  assert(gpuCount === 18, `Expected 18 GPUs, got ${gpuCount}`);
  assert(psuCount === 8, `Expected 8 PSUs, got ${psuCount}`);
  assert(catalog.length === 79, `Expected 79 total parts, got ${catalog.length}`);
  results.push(`PC Parts Catalog: ${catalog.length} total (${cpuCount} CPUs, ${gpuCount} GPUs, ${psuCount} PSUs)`);

  // Clean build check
  const readyBuild = evaluatePcBuild(
    {
      cpu: "amd-ryzen-7-7800x3d",
      motherboard: "asus-tuf-b650-plus-wifi",
      gpu: "sapphire-pulse-rx-7800-xt",
      ram: "gskill-flare-x5-32gb-ddr5-6000",
      storage: "wd-black-sn850x-2tb",
      psu: "seasonic-focus-gx-750-atx3",
      cooler: "thermalright-peerless-assassin-120-se",
      case: "fractal-design-pop-air",
    },
    catalog,
  );
  assert(readyBuild.status === "ready" && readyBuild.canRun, `Expected ready build, got ${readyBuild.status}: ${JSON.stringify(readyBuild.issues)}`);
  results.push(`PC Builder clean preset: READY (${readyBuild.estimatedWattage}W)`);

  // Quick Build by Budget matrix verification
  const testBudgets = [550, 650, 1000, 1500, 1800, 2200, 3000, 4000];
  const testGoals = ["gaming", "office", "creator", "compact"];
  let matrixCount = 0;
  for (const goal of testGoals) {
    for (const budget of testBudgets) {
      const qb = generateQuickBuild(budget, goal, catalog);
      assert(
        qb.report.status === "ready" && qb.report.canRun && qb.report.issues.length === 0,
        `Quick Build failed for ${goal} $${budget}: status=${qb.report.status} issues=${JSON.stringify(qb.report.issues)}`,
      );
      matrixCount += 1;
    }
  }
  results.push(`Quick Build matrix (${matrixCount} budget×goal combos): ALL READY (0 errors, 0 warnings)`);

  // Broken build check + Auto-Fix loop
  let broken = {
    cpu: "amd-ryzen-7-7800x3d",
    motherboard: "gigabyte-b760m-ds3h-ddr4",
    gpu: "gigabyte-rtx-4080-super-gaming-oc",
    ram: "corsair-vengeance-lpx-16gb-ddr4",
    storage: "samsung-990-pro-2tb",
    psu: "evga-450-br-bronze",
    cooler: "noctua-nh-d15-g2",
    case: "fractal-design-terra-itx",
  };
  const brokenReport = evaluatePcBuild(broken, catalog);
  const errCount = brokenReport.issues.filter((i) => i.severity === "error").length;
  assert(brokenReport.status === "incompatible" && errCount >= 5, `Expected >=5 errors on broken build, got ${errCount}`);

  for (let i = 0; i < 8; i += 1) {
    const check = evaluatePcBuild(broken, catalog);
    const fixable = check.issues.find((x) => x.severity === "error" && x.fix);
    if (!fixable || !fixable.fix) break;
    broken = { ...broken, [fixable.fix.category]: fixable.fix.replacementSlug };
  }
  const fixedReport = evaluatePcBuild(broken, catalog);
  assert(fixedReport.canRun === true && fixedReport.issues.filter((i) => i.severity === "error").length === 0, `Auto-Fix did not resolve all errors: ${JSON.stringify(fixedReport.issues)}`);
  results.push(`PC Builder broken build: ${errCount} errors detected -> Auto-Fix resolved to '${fixedReport.status}'`);

  // Test F-series no-iGPU rule
  const noGpuReport = evaluatePcBuild(
    {
      cpu: "intel-core-i5-13600kf",
      motherboard: "asus-rog-strix-z790-h-gaming-wifi",
      ram: "corsair-vengeance-32gb-ddr5-6000",
      storage: "samsung-990-pro-2tb",
      psu: "seasonic-focus-gx-750-atx3",
      cooler: "thermalright-peerless-assassin-120-se",
      case: "fractal-design-pop-air",
    },
    catalog,
  );
  assert(noGpuReport.issues.some((i) => i.id === "no-video-output"), "Expected no-video-output error for KF CPU without GPU");
  results.push("PC Builder iGPU rule: PASS");

  // 2. Verify live Supabase row counts if token present
  if (process.env.SUPABASE_ACCESS_TOKEN) {
    const res = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.SUPABASE_ACCESS_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query: `SELECT
          (SELECT count(*)::int FROM public.learning_paths) AS learning_paths,
          (SELECT count(*)::int FROM public.lessons WHERE content_json <> '{}'::jsonb) AS lessons_with_content,
          (SELECT count(*)::int FROM public.shortcuts) AS shortcuts,
          (SELECT count(*)::int FROM public.hardware_components) AS hardware_components,
          (SELECT count(*)::int FROM public.pc_parts) AS pc_parts,
          (SELECT count(*)::int FROM public.troubleshooting_guides) AS troubleshooting_guides,
          (SELECT count(*)::int FROM public.badges) AS badges;`,
      }),
    });
    const rows = await res.json();
    const c = rows[0];
    assert(c.learning_paths === 6, `learning_paths=${c.learning_paths}`);
    assert(c.lessons_with_content === 54, `lessons_with_content=${c.lessons_with_content}`);
    assert(c.shortcuts === 96, `shortcuts=${c.shortcuts}`);
    assert(c.hardware_components === 14, `hardware_components=${c.hardware_components}`);
    assert(c.pc_parts === 79, `pc_parts=${c.pc_parts}`);
    assert(c.troubleshooting_guides === 30, `troubleshooting_guides=${c.troubleshooting_guides}`);
    results.push(`Supabase Live DB counts: PASS ${JSON.stringify(c)}`);
  }

  // 3. Verify live HTTP routes & /api/ai/chat if server running
  if (process.argv.includes("--http")) {
    const routes = ["/", "/learn", "/learn/computer-basics/meet-the-cpu", "/learn/cybersecurity/passwords-passkeys-and-mfa", "/shortcuts", "/explore", "/build", "/fix", "/settings"];
    for (const r of routes) {
      const resp = await fetch(`${BASE_URL}${r}`);
      assert(resp.status === 200, `Route ${r} returned ${resp.status}`);
    }
    results.push(`All ${routes.length} SSR routes returned HTTP 200`);

    // Multi-turn AI fix diagnostic test
    const t1 = await (await fetch(`${BASE_URL}/api/ai/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "my laptop shut off", mode: "fix" }),
    })).json();
    assert(t1.recommendations?.length >= 3 && t1.followUpChips?.length >= 2, `Turn 1 failed: ${JSON.stringify(t1)}`);
    assert(!t1.resolved, "Turn 1 should ask a narrowing follow-up question");

    const t2 = await (await fetch(`${BASE_URL}/api/ai/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: "it gets very hot and the fans are loud before dying",
        mode: "fix",
        diagnosticState: t1.diagnosticState,
      }),
    })).json();
    assert(t2.resolved === true && t2.diagnosticState?.resolvedSlug === "laptop-shuts-off-when-overheating", `Turn 2 failed: ${JSON.stringify(t2)}`);
    results.push(`AI Multi-Turn Fix ('my laptop shut off' -> overheat): PASS (${t2.diagnosticState.resolvedSlug})`);

    // Global shortcut query test
    const sRes = await (await fetch(`${BASE_URL}/api/ai/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "screenshot shortcut on mac", mode: "global", learningMode: "Explorer" }),
    })).json();
    assert(JSON.stringify(sRes).includes("Cmd") && JSON.stringify(sRes).includes("4"), `Mac screenshot query failed: ${JSON.stringify(sRes)}`);
    results.push("AI Global Query ('screenshot shortcut on mac'): PASS");

    // Global lesson query test
    const lRes = await (await fetch(`${BASE_URL}/api/ai/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "what is RAM", mode: "global", learningMode: "Technical" }),
    })).json();
    assert(lRes.recommendations?.some((r) => r.href.includes("what-is-ram")) && lRes.sources?.length > 0, "RAM query missing lesson/sources");
    assert(!/tuned to|Explorer mode|Technical mode|Learner mode/i.test(lRes.reply), `RAM query still references learning mode: ${lRes.reply}`);
    results.push("AI Global Query ('what is RAM', mode-free + official source): PASS");

    // Typo tolerance & Display cluster isolation test (user screenshot regression)
    const d1 = await (await fetch(`${BASE_URL}/api/ai/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "i plug my dmi and it doent work", mode: "fix" }),
    })).json();
    assert(d1.recommendations?.length >= 2 && d1.recommendations?.length <= 4, `HDMI Turn 1 expected 2-4 recs, got ${d1.recommendations?.length}`);
    assert(d1.recommendations.every((r) => r.meta === "Display & Graphics"), `HDMI Turn 1 leaked unrelated guides: ${JSON.stringify(d1.recommendations.map((r) => ({ slug: r.slug, meta: r.meta })))}`);
    assert(d1.resolved === false, "HDMI Turn 1 should ask a narrowing follow-up question");
    assert(d1.followUpChips?.some((c) => /hdmi|monitor|display/i.test(c)), `HDMI Turn 1 chips not display-specific: ${JSON.stringify(d1.followUpChips)}`);

    const d2 = await (await fetch(`${BASE_URL}/api/ai/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: "Desktop PC — monitor says No Signal on HDMI",
        mode: "fix",
        diagnosticState: d1.diagnosticState,
      }),
    })).json();
    assert(d2.resolved === true && d2.diagnosticState?.resolvedSlug === "pc-turns-on-no-display-signal", `HDMI Turn 2 failed: ${JSON.stringify(d2)}`);
    results.push(`AI Typo & Display Isolation ('i plug my dmi and it doent work' -> HDMI No Signal): PASS (${d1.recommendations.length} display guides)`);

    // Typo tolerance for Bluetooth headphones
    const b1 = await (await fetch(`${BASE_URL}/api/ai/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "my blutooth headphons wont conect", mode: "fix" }),
    })).json();
    assert(b1.recommendations?.[0]?.slug === "bluetooth-not-pairing-or-stuttering", `Bluetooth typo test failed: ${JSON.stringify(b1.recommendations)}`);
    results.push("AI Typo Tolerance ('my blutooth headphons wont conect'): PASS");

    // Live game spec-check Turn 1: God of War (user screenshot regression!)
    const g1 = await (await fetch(`${BASE_URL}/api/ai/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "CAN my laptop run god of war ?", mode: "global", learningMode: "Explorer" }),
    })).json();
    assert(g1.reply.includes("God of War") && /GTX 960/i.test(g1.reply) && /8 GB/i.test(g1.reply), `God of War Turn 1 missing Steam specs: ${g1.reply}`);
    assert(!/Explorer mode|Desktop vs Laptop Architecture/i.test(g1.reply), `God of War Turn 1 leaked mode/unrelated lesson: ${g1.reply}`);
    assert(g1.diagnosticState?.specCheck?.appId === 1593500, `God of War Turn 1 missing specCheck state: ${JSON.stringify(g1.diagnosticState)}`);
    assert(g1.sources?.some((s) => s.url.includes("store.steampowered.com")), "God of War Turn 1 missing Steam external source");

    // Turn 2a: passing specs
    const g2 = await (await fetch(`${BASE_URL}/api/ai/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: "RTX 3050 laptop, i5-12450H, 16GB RAM",
        mode: "global",
        diagnosticState: g1.diagnosticState,
      }),
    })).json();
    assert(g2.resolved === true && /can run God of War|playable/i.test(g2.reply), `God of War Turn 2a failed: ${g2.reply}`);

    // Turn 2b: below-minimum integrated GPU
    const g2b = await (await fetch(`${BASE_URL}/api/ai/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: "Intel UHD integrated graphics, 8GB RAM",
        mode: "global",
        diagnosticState: g1.diagnosticState,
      }),
    })).json();
    assert(/below minimum|struggles/i.test(g2b.reply), `God of War Turn 2b did not flag integrated GPU: ${g2b.reply}`);

    // Turn 3: follow-up game reusing saved specs
    const g3 = await (await fetch(`${BASE_URL}/api/ai/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: "what about Cyberpunk 2077?",
        mode: "global",
        diagnosticState: g2.diagnosticState,
      }),
    })).json();
    assert(g3.reply.includes("Cyberpunk 2077") && g3.diagnosticState?.specCheck?.appId === 1091500 && g3.resolved === true, `Cyberpunk follow-up failed: ${JSON.stringify({ reply: g3.reply, state: g3.diagnosticState })}`);
    results.push("AI Live Steam Spec-Check (God of War + Cyberpunk 2077 reusing specs + below-min check): PASS");

    // Non-Steam game lookup (Valorant)
    const v1 = await (await fetch(`${BASE_URL}/api/ai/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "can my laptop run Valorant?", mode: "global" }),
    })).json();
    assert(v1.reply.includes("Valorant") && v1.sources?.some((s) => s.url.includes("playvalorant.com")), `Valorant spec check failed: ${JSON.stringify(v1)}`);
    results.push("AI Non-Steam Official Specs ('can my laptop run Valorant?'): PASS");

    // Live external web lookup ("what is DLSS 4?")
    const w1 = await (await fetch(`${BASE_URL}/api/ai/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "what is DLSS 4?", mode: "global" }),
    })).json();
    assert(/Deep Learning Super Sampling|DLSS/i.test(w1.reply) && w1.recommendations?.some((r) => r.external && r.href.includes("wikipedia.org")), `DLSS 4 external search failed: ${JSON.stringify(w1)}`);
    assert(!/searched outside|outside learn it|i scanned|queried the database/i.test(w1.reply), `DLSS 4 leaked search narration: ${w1.reply}`);
    results.push("AI Live External Web Search ('what is DLSS 4?' -> Wikipedia, no narration): PASS");

    // Game title typo matching & no Wikipedia plot summary fallback (user screenshot regression!)
    const cod = await (await fetch(`${BASE_URL}/api/ai/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "call of duty modern war frame requirements", mode: "global" }),
    })).json();
    assert(/modern warfare/i.test(cod.reply), `CoD MW typo query did not resolve to Modern Warfare: ${cod.reply}`);
    assert(!/black ops 6/i.test(cod.reply), `CoD MW typo query leaked Black Ops 6 summary: ${cod.reply}`);
    assert(cod.sources?.some((s) => s.url.includes("store.steampowered.com")) && Boolean(cod.diagnosticState?.specCheck), `CoD MW missing Steam specCheck: ${JSON.stringify({ sources: cod.sources, state: cod.diagnosticState })}`);
    results.push(`AI Typo Game Matching ('call of duty modern war frame requirements' -> ${cod.diagnosticState.specCheck.name}): PASS`);

    // Ensure standalone 'warframe' is NOT rewritten to 'warfare'
    const wf = await (await fetch(`${BASE_URL}/api/ai/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "can my laptop run warframe?", mode: "global" }),
    })).json();
    assert(/warframe/i.test(wf.reply) && Boolean(wf.diagnosticState?.specCheck), `Standalone Warframe lookup failed: ${wf.reply}`);
    results.push(`AI Standalone Game Preserved ('warframe' -> ${wf.diagnosticState.specCheck.name}): PASS`);

    // 3-turn split-spec test (exact user screenshot flow!)
    const cod2 = await (await fetch(`${BASE_URL}/api/ai/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: "cpu ryzen 7 5800h",
        mode: "global",
        diagnosticState: cod.diagnosticState,
      }),
    })).json();
    assert(cod2.resolved === false, `Split-spec Turn 2 should ask for remaining specs, got resolved=${cod2.resolved}: ${cod2.reply}`);
    assert(/Ryzen 7 5800H/i.test(cod2.reply), `Split-spec Turn 2 missing Ryzen 7 5800H: ${cod2.reply}`);
    assert(!/CPU Cores, Clocks & Cache/i.test(cod2.reply), `Split-spec Turn 2 leaked CPU lesson: ${cod2.reply}`);
    assert(Boolean(cod2.diagnosticState?.specCheck) && Boolean(cod2.diagnosticState?.userSpecs?.cpuLabel), `Split-spec Turn 2 lost state: ${JSON.stringify(cod2.diagnosticState)}`);

    const cod3 = await (await fetch(`${BASE_URL}/api/ai/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: "gpu rx6600m and 24 gb ram ddr4",
        mode: "global",
        diagnosticState: cod2.diagnosticState,
      }),
    })).json();
    assert(cod3.resolved === true, `Split-spec Turn 3 should evaluate verdict: ${cod3.reply}`);
    assert(/RX 6600M/i.test(cod3.reply) && /Ryzen 7 5800H/i.test(cod3.reply) && /24 GB/i.test(cod3.reply), `Split-spec Turn 3 missing combined specs: ${cod3.reply}`);
    assert(/can run.*Modern Warfare/i.test(cod3.reply), `Split-spec Turn 3 unexpected verdict: ${cod3.reply}`);
    results.push("AI Split-Spec Accumulation (CoD MW + 'cpu ryzen 7 5800h' + 'gpu rx6600m and 24 gb ram ddr4'): PASS");

    // Standalone multi-turn spec accumulation (no game named yet)
    const sa1 = await (await fetch(`${BASE_URL}/api/ai/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "cpu ryzen 7 5800h", mode: "global" }),
    })).json();
    assert(/Ryzen 7 5800H/i.test(sa1.reply) && !/CPU Cores, Clocks & Cache/i.test(sa1.reply), `Standalone spec Turn 1 failed: ${sa1.reply}`);

    const sa2 = await (await fetch(`${BASE_URL}/api/ai/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: "gpu rx6600m and 24 gb ram ddr4",
        mode: "global",
        diagnosticState: sa1.diagnosticState,
      }),
    })).json();
    assert(/Ryzen 7 5800H/i.test(sa2.reply) && /RX 6600M/i.test(sa2.reply) && /24 GB/i.test(sa2.reply) && !/DDR4 vs DDR5/i.test(sa2.reply), `Standalone spec Turn 2 failed: ${sa2.reply}`);

    const sa3 = await (await fetch(`${BASE_URL}/api/ai/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: "can it run call of duty modern war frame?",
        mode: "global",
        diagnosticState: sa2.diagnosticState,
      }),
    })).json();
    assert(sa3.resolved === true && /RX 6600M/i.test(sa3.reply) && /Ryzen 7 5800H/i.test(sa3.reply) && /24 GB/i.test(sa3.reply), `Standalone spec Turn 3 failed: ${sa3.reply}`);
    results.push("AI Standalone Multi-Turn Specs -> 'can it run call of duty modern war frame?': PASS");

    // Multi-line single-message spec test (Shift+Enter payload)
    const ml = await (await fetch(`${BASE_URL}/api/ai/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: "cpu ryzen 7 5800h\ngpu rx6600m and 24 gb ram ddr4",
        mode: "global",
        diagnosticState: cod.diagnosticState,
      }),
    })).json();
    assert(ml.resolved === true && /RX 6600M/i.test(ml.reply) && /Ryzen 7 5800H/i.test(ml.reply) && /24 GB/i.test(ml.reply), `Multiline spec test failed: ${ml.reply}`);
    results.push("AI Multiline Spec Payload (Shift+Enter newline): PASS");

    // Ensure zero internal search narration across all sampled AI replies
    const narrationRe = /searched outside|outside learn it|i scanned|queried the database/i;
    for (const [label, sample] of [
      ["t1", t1], ["t2", t2], ["sRes", sRes], ["lRes", lRes],
      ["d1", d1], ["d2", d2], ["b1", b1], ["g1", g1],
      ["g2", g2], ["g2b", g2b], ["g3", g3], ["v1", v1],
      ["w1", w1], ["cod", cod], ["wf", wf],
      ["cod2", cod2], ["cod3", cod3], ["sa1", sa1], ["sa2", sa2], ["sa3", sa3], ["ml", ml],
    ]) {
      assert(!narrationRe.test(sample.reply ?? ""), `Reply ${label} leaked internal search narration: ${sample.reply}`);
    }
    results.push("AI Replies Narration Audit (0 internal search leaks across 21 responses): PASS");
  }

  // 4. Verify OpenAI Responses API Agent Loop (function_call -> function_call_output -> url_citation)
  const { runOpenAiAgent } = loadTsModule("lib/openai-agent.ts");
  let callIndex = 0;
  let capturedToolOutput = "";
  const mockServer = http.createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => { raw += c; });
    req.on("end", () => {
      const body = JSON.parse(raw || "{}");
      callIndex += 1;
      res.writeHead(200, { "Content-Type": "application/json" });
      if (callIndex === 1) {
        res.end(JSON.stringify({
          id: "resp_1",
          output: [
            {
              type: "function_call",
              call_id: "call_gow_1",
              name: "lookup_game_or_app_specs",
              arguments: JSON.stringify({ title: "God of War" }),
            },
          ],
        }));
      } else {
        const fnOut = (body.input || []).find((it) => it.type === "function_call_output" && it.call_id === "call_gow_1");
        capturedToolOutput = fnOut?.output || "";
        res.end(JSON.stringify({
          id: "resp_2",
          output: [
            {
              type: "message",
              content: [
                {
                  type: "output_text",
                  text: "To check if your laptop can run **God of War**, here are the official Steam specs:\n\n- **Minimum:** GTX 960, 8 GB RAM\n- **Recommended:** GTX 1060 6GB, 8 GB RAM\n\nWhat are your **CPU, GPU, and RAM**?",
                  annotations: [
                    { type: "url_citation", url: "https://store.steampowered.com/app/1593500/", title: "God of War on Steam" },
                  ],
                },
              ],
            },
          ],
        }));
      }
    });
  });

  await new Promise((resolve) => mockServer.listen(0, "127.0.0.1", resolve));
  const addr = mockServer.address();
  const prevKey = process.env.OPENAI_API_KEY;
  const prevBase = process.env.OPENAI_BASE_URL;
  process.env.OPENAI_API_KEY = "test-key";
  process.env.OPENAI_BASE_URL = `http://127.0.0.1:${addr.port}/v1`;

  try {
    const agentRes = await runOpenAiAgent({
      message: "CAN my laptop run god of war ?",
      history: [],
      mode: "global",
      searchSite: () => [],
      lookupSpecs: async (title) => ({
        name: title,
        kind: "game",
        sourceName: "Steam Store Official Specs",
        officialUrl: "https://store.steampowered.com/app/1593500/",
        appId: 1593500,
        platforms: { windows: true, mac: false, linux: false },
        minimum: { gpu: "NVIDIA GTX 960 (4 GB)", ramGb: 8, rawLines: ["GPU: GTX 960", "RAM: 8 GB"] },
        recommended: { gpu: "NVIDIA GTX 1060 (6 GB)", ramGb: 8, rawLines: ["GPU: GTX 1060", "RAM: 8 GB"] },
      }),
      searchWeb: async () => null,
    });
    assert(agentRes?.provider === "openai", `Expected provider=openai, got ${agentRes?.provider}`);
    assert(callIndex === 2, `Expected 2 Responses API calls, got ${callIndex}`);
    assert(capturedToolOutput.includes("GTX 960"), `Expected tool output to include GTX 960, got ${capturedToolOutput}`);
    assert(agentRes.recommendations.length <= 3 && agentRes.recommendations.length >= 1, `Expected 1-3 recs, got ${agentRes.recommendations.length}`);
    assert(agentRes.sources.some((s) => s.url.includes("store.steampowered.com")), "Missing Steam url_citation source");
    assert(agentRes.resolved === false && agentRes.followUpChips.some((c) => /RTX 4060/i.test(c)), "Expected spec follow-up chips");
    results.push("OpenAI Responses API Agent Loop (function_call -> output -> url_citation): PASS");
  } finally {
    if (prevKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = prevKey;
    if (prevBase === undefined) delete process.env.OPENAI_BASE_URL;
    else process.env.OPENAI_BASE_URL = prevBase;
    mockServer.close();
  }

  console.log("=== VERIFICATION SUMMARY ===");
  results.forEach((line) => console.log("✓ " + line));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
