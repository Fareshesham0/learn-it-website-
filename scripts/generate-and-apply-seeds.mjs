import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, "supabase", "migrations");
const PROJECT_REF = "ctsjlcfbkibjybiaugxh";
const APPLY = process.argv.includes("--apply");

function loadTsModule(relPath) {
  const fullPath = path.join(ROOT, relPath);
  const visited = new Map();

  function compileFile(filePath) {
    if (visited.has(filePath)) return visited.get(filePath);
    const source = fs.readFileSync(filePath, "utf8");
    const transpiled = ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
      },
      fileName: filePath,
    }).outputText;

    const mod = { exports: {} };
    visited.set(filePath, mod.exports);

    const localRequire = (spec) => {
      if (spec.startsWith(".")) {
        const base = path.resolve(path.dirname(filePath), spec);
        const candidates = [
          `${base}.ts`,
          `${base}.tsx`,
          path.join(base, "index.ts"),
        ];
        const hit = candidates.find((c) => fs.existsSync(c));
        if (hit) return compileFile(hit);
      }
      return {};
    };

    const fn = new Function("require", "module", "exports", transpiled);
    fn(localRequire, mod, mod.exports);
    visited.set(filePath, mod.exports);
    return mod.exports;
  }

  return compileFile(fullPath);
}

const sqlStr = (val) => {
  if (val === null || val === undefined) return "null";
  return `'${String(val).replaceAll("'", "''")}'`;
};

const sqlBool = (val) => (val ? "true" : "false");

const sqlJson = (val) => {
  const raw = JSON.stringify(val);
  return `'${raw.replaceAll("'", "''")}'::jsonb`;
};

const sqlTextArray = (arr) => {
  if (!arr || arr.length === 0) return "'{}'::text[]";
  return `array[${arr.map(sqlStr).join(", ")}]::text[]`;
};

function buildLessonsSql(paths) {
  const lines = [
    "-- Seed all 6 learning paths and 54 officially-sourced 3-level lessons.",
    "-- Idempotent: safe to re-run via ON CONFLICT DO UPDATE.",
    "",
  ];

  for (const p of paths) {
    lines.push(
      `insert into public.learning_paths (slug, title, description, icon, sort_order, is_published)`,
      `values (${sqlStr(p.slug)}, ${sqlStr(p.title)}, ${sqlStr(p.description)}, ${sqlStr(p.icon)}, ${p.sort_order}, true)`,
      `on conflict (slug) do update set`,
      `  title = excluded.title,`,
      `  description = excluded.description,`,
      `  icon = excluded.icon,`,
      `  sort_order = excluded.sort_order,`,
      `  is_published = excluded.is_published;`,
      "",
    );

    for (const l of p.lessons) {
      lines.push(
        `insert into public.lessons (path_id, slug, title, summary, learning_mode, estimated_minutes, sort_order, is_published, content_json, sources)`,
        `select lp.id, ${sqlStr(l.slug)}, ${sqlStr(l.title)}, ${sqlStr(l.summary)}, 'All', ${l.estimated_minutes}, ${l.sort_order}, true, ${sqlJson(l.content_json)}, ${sqlJson(l.sources)}`,
        `from public.learning_paths lp where lp.slug = ${sqlStr(p.slug)}`,
        `on conflict (path_id, slug) do update set`,
        `  title = excluded.title,`,
        `  summary = excluded.summary,`,
        `  learning_mode = excluded.learning_mode,`,
        `  estimated_minutes = excluded.estimated_minutes,`,
        `  sort_order = excluded.sort_order,`,
        `  is_published = excluded.is_published,`,
        `  content_json = excluded.content_json,`,
        `  sources = excluded.sources;`,
        "",
      );
    }
  }
  return lines.join("\n");
}

function buildShortcutsSql(shortcuts) {
  const lines = [
    "-- Seed 96 official keyboard shortcuts across Windows, macOS, and Linux/GNOME.",
    "",
  ];
  for (const s of shortcuts) {
    lines.push(
      `insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)`,
      `values (${sqlStr(s.slug)}, ${sqlStr(s.os)}, ${sqlStr(s.category)}, ${sqlStr(s.action)}, ${sqlTextArray(s.keys)}, ${sqlTextArray(s.key_codes)}, ${sqlBool(s.browser_reserved)}, ${sqlStr(s.description)}, ${sqlStr(s.difficulty)}, ${sqlStr(s.equivalent_group)}, ${sqlStr(s.source_title)}, ${sqlStr(s.source_url)}, ${s.sort_order})`,
      `on conflict (slug) do update set`,
      `  os = excluded.os, category = excluded.category, action = excluded.action,`,
      `  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,`,
      `  description = excluded.description, difficulty = excluded.difficulty,`,
      `  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,`,
      `  source_url = excluded.source_url, sort_order = excluded.sort_order;`,
      "",
    );
  }
  return lines.join("\n");
}

function buildHardwareSql(items) {
  const lines = [
    "-- Seed 14 interactive Desktop/Laptop/Ports hardware components.",
    "",
  ];
  for (const c of items) {
    lines.push(
      `insert into public.hardware_components (slug, name, short_name, device_type, category, zone_3d, summary, explorer_content, learner_content, technical_content, sources, sort_order)`,
      `values (${sqlStr(c.slug)}, ${sqlStr(c.name)}, ${sqlStr(c.short_name)}, ${sqlStr(c.device_type)}, ${sqlStr(c.category)}, ${sqlStr(c.zone_3d)}, ${sqlStr(c.summary)}, ${sqlJson(c.explorer_content)}, ${sqlJson(c.learner_content)}, ${sqlJson(c.technical_content)}, ${sqlJson(c.sources)}, ${c.sort_order})`,
      `on conflict (slug) do update set`,
      `  name = excluded.name, short_name = excluded.short_name, device_type = excluded.device_type,`,
      `  category = excluded.category, zone_3d = excluded.zone_3d, summary = excluded.summary,`,
      `  explorer_content = excluded.explorer_content, learner_content = excluded.learner_content,`,
      `  technical_content = excluded.technical_content, sources = excluded.sources, sort_order = excluded.sort_order;`,
      "",
    );
  }
  return lines.join("\n");
}

function buildPcPartsSql(parts) {
  const lines = ["-- Seed 58 official branded PC Builder parts.", ""];
  for (const p of parts) {
    lines.push(
      `insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)`,
      `values (${sqlStr(p.slug)}, ${sqlStr(p.category)}, ${sqlStr(p.brand)}, ${sqlStr(p.model)}, ${p.price_usd}, ${sqlJson(p.specs)}, ${sqlStr(p.official_url)}, ${sqlStr(p.summary)}, ${p.sort_order})`,
      `on conflict (slug) do update set`,
      `  category = excluded.category, brand = excluded.brand, model = excluded.model,`,
      `  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,`,
      `  summary = excluded.summary, sort_order = excluded.sort_order;`,
      "",
    );
  }
  return lines.join("\n");
}

function buildFixesSql(fixes) {
  const lines = ["-- Seed 30 desktop & laptop troubleshooting guides.", ""];
  for (const f of fixes) {
    lines.push(
      `insert into public.troubleshooting_guides (slug, title, device_type, category, difficulty_level, difficulty_label, estimated_minutes, tools_needed, safety_notes, symptoms, summary, steps, diagnostic_tags, sources, sort_order)`,
      `values (${sqlStr(f.slug)}, ${sqlStr(f.title)}, ${sqlStr(f.device_type)}, ${sqlStr(f.category)}, ${f.difficulty_level}, ${sqlStr(f.difficulty_label)}, ${f.estimated_minutes}, ${sqlTextArray(f.tools_needed)}, ${sqlTextArray(f.safety_notes)}, ${sqlTextArray(f.symptoms)}, ${sqlStr(f.summary)}, ${sqlJson(f.steps)}, ${sqlTextArray(f.diagnostic_tags)}, ${sqlJson(f.sources)}, ${f.sort_order})`,
      `on conflict (slug) do update set`,
      `  title = excluded.title, device_type = excluded.device_type, category = excluded.category,`,
      `  difficulty_level = excluded.difficulty_level, difficulty_label = excluded.difficulty_label,`,
      `  estimated_minutes = excluded.estimated_minutes, tools_needed = excluded.tools_needed,`,
      `  safety_notes = excluded.safety_notes, symptoms = excluded.symptoms, summary = excluded.summary,`,
      `  steps = excluded.steps, diagnostic_tags = excluded.diagnostic_tags, sources = excluded.sources, sort_order = excluded.sort_order;`,
      "",
    );
  }
  return lines.join("\n");
}

async function applySql(filename, sql) {
  const token = process.env.SUPABASE_ACCESS_TOKEN;
  if (!token) throw new Error("SUPABASE_ACCESS_TOKEN missing");
  const res = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query: sql }),
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Failed ${filename} (HTTP ${res.status}): ${text.slice(0, 800)}`);
  }
  console.log(`APPLIED ${filename} (HTTP ${res.status})`);
}

async function main() {
  const { ALL_LEARNING_PATHS, TOTAL_SEED_LESSONS } = loadTsModule("lib/data/lessons/index.ts");
  const { ALL_SHORTCUTS } = loadTsModule("lib/data/shortcuts.ts");
  const { ALL_HARDWARE_COMPONENTS } = loadTsModule("lib/data/hardware.ts");
  const { ALL_PC_PARTS } = loadTsModule("lib/data/pc-parts.ts");
  const { ALL_TROUBLESHOOTING_GUIDES } = loadTsModule("lib/data/fixes.ts");

  console.log(
    `Loaded: ${ALL_LEARNING_PATHS.length} paths, ${TOTAL_SEED_LESSONS} lessons, ${ALL_SHORTCUTS.length} shortcuts, ${ALL_HARDWARE_COMPONENTS.length} hardware, ${ALL_PC_PARTS.length} pc_parts, ${ALL_TROUBLESHOOTING_GUIDES.length} guides`,
  );

  // Quick validation: every URL must be https://
  const checkUrls = (label, urls) => {
    for (const u of urls) {
      if (!u || !u.startsWith("https://")) {
        throw new Error(`Invalid URL in ${label}: ${u}`);
      }
    }
  };
  for (const p of ALL_LEARNING_PATHS) {
    for (const l of p.lessons) {
      if (!l.sources?.length) throw new Error(`Lesson missing sources: ${l.slug}`);
      checkUrls(l.slug, l.sources.map((s) => s.url));
    }
  }
  checkUrls("shortcuts", ALL_SHORTCUTS.map((s) => s.source_url));
  checkUrls("hardware", ALL_HARDWARE_COMPONENTS.flatMap((h) => h.sources.map((s) => s.url)));
  checkUrls("pc_parts", ALL_PC_PARTS.map((p) => p.official_url));
  checkUrls("fixes", ALL_TROUBLESHOOTING_GUIDES.flatMap((f) => f.sources.map((s) => s.url)));

  const files = [
    ["20261222010000_seed_learning_paths_and_lessons.sql", buildLessonsSql(ALL_LEARNING_PATHS)],
    ["20261222020000_seed_shortcuts.sql", buildShortcutsSql(ALL_SHORTCUTS)],
    ["20261222030000_seed_hardware_components.sql", buildHardwareSql(ALL_HARDWARE_COMPONENTS)],
    ["20261222040000_seed_pc_parts.sql", buildPcPartsSql(ALL_PC_PARTS)],
    ["20261222050000_seed_troubleshooting_guides.sql", buildFixesSql(ALL_TROUBLESHOOTING_GUIDES)],
  ];

  for (const [name, sql] of files) {
    const dest = path.join(OUT_DIR, name);
    fs.writeFileSync(dest, sql, "utf8");
    console.log(`WROTE ${name} (${Math.round(sql.length / 1024)} KB)`);
    if (APPLY) {
      await applySql(name, sql);
    }
  }
  if (APPLY) {
    const countRes = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.SUPABASE_ACCESS_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query: `
          SELECT
            (SELECT count(*) FROM public.learning_paths) AS learning_paths,
            (SELECT count(*) FROM public.lessons) AS lessons,
            (SELECT count(*) FROM public.shortcuts) AS shortcuts,
            (SELECT count(*) FROM public.hardware_components) AS hardware_components,
            (SELECT count(*) FROM public.pc_parts) AS pc_parts,
            (SELECT count(*) FROM public.troubleshooting_guides) AS troubleshooting_guides,
            (SELECT count(*) FROM public.badges) AS badges;
        `,
      }),
    });
    console.log("LIVE_ROW_COUNTS=" + (await countRes.text()));
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
