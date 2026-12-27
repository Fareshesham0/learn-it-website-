// Checks how shopping results are matched to catalog parts. Run: node scripts/verify-live-prices.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";

function load(file) {
  const out = ts.transpileModule(fs.readFileSync(new URL(`../${file}`, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const mod = { exports: {} };
  const require = (id) => load(`${id.replace("@/", "")}.ts`);
  new Function("require", "module", "exports", out)(require, mod, mod.exports);
  return mod.exports;
}

const { matchShoppingResults, applyLivePrices, pickDailyBatch } = load("lib/pc-live-prices.ts");
const { ALL_PC_PARTS } = load("lib/data/pc-parts.ts");
const part = (slug) => ALL_PC_PARTS.find((p) => p.slug === slug);
const hit = (slug, title, price = part(slug).price_usd, source = "Newegg.com", extra = {}) =>
  matchShoppingResults(part(slug), [{ title, extracted_price: price, price: `$${price}`, source, ...extra }])[0];

const accepted = [
  ["amd-ryzen-5-7600", "AMD Ryzen 5 7600 6-Core AM5 Desktop Processor"],
  ["intel-core-i5-12400", "Intel Core i5-12400 Desktop Processor 6 Cores"],
  ["intel-core-ultra-7-265k", "Intel Core Ultra 7 Desktop Processor 265K"],
  ["gskill-flare-x5-32gb-ddr5-6000", "G.SKILL Flare X5 32GB (2 x 16GB) DDR5 6000 (PC5 48000) Desktop Memory", 438],
  ["corsair-vengeance-32gb-ddr5-6000", "CORSAIR Vengeance RGB 32GB (2x16GB) DDR5 6000MHz CL36", 450],
  ["samsung-990-pro-2tb", "Samsung 990 PRO SSD 2 TB M.2 NVMe"],
  ["wd-black-sn850x-2tb", "WD_BLACK 2TB SN850X NVMe Internal Gaming SSD"],
  ["corsair-cx550-550w", "CORSAIR CX550 80 PLUS Bronze ATX Power Supply"],
  ["seasonic-focus-gx-750-atx3", "Seasonic FOCUS GX-750, 750W 80+ Gold, ATX 3.0"],
  ["bequiet-pure-power-12m-1000w", "be quiet! Pure Power 12 M 1000W, 80 PLUS Gold, ATX 3.0"],
  ["asus-tuf-b650-plus-wifi", "ASUS TUF GAMING B650-PLUS WiFi AM5 ATX Motherboard"],
  ["gigabyte-x870-aorus-elite-wifi7", "GIGABYTE X870 AORUS Elite WIFI7 AMD Motherboard"],
  ["bequiet-pure-rock-2", "be quiet! Pure Rock 2 CPU Cooler"],
  ["fractal-design-terra-itx", "Fractal Design Terra Graphite Mini ITX Case"],
];
for (const [slug, title, price] of accepted) {
  assert.equal(hit(slug, title, price)?.isExactMatch, true, `should match: ${title}`);
}

const rejected = [
  ["amd-ryzen-5-7600", "AMD Ryzen 5 7600X Desktop Processor"],
  ["amd-ryzen-7-9700x", "AMD Ryzen 7 9700X + ASUS B650 Motherboard Combo"],
  ["intel-core-i5-14600k", "Intel Core i5-14600KF Desktop Processor"],
  ["nvidia-rtx-5070-12gb", "MSI GeForce RTX 5070 Ti 12GB Ventus"],
  ["nvidia-rtx-5070-12gb", "Gaming Desktop PC RTX 5070 12GB Ryzen 7"],
  ["nvidia-rtx-5070-12gb", "ASUS TUF Laptop GeForce RTX 5070 12GB"],
  ["asus-dual-rtx-4070-super", "ASUS Dual GeForce RTX 4070 12GB"],
  ["nvidia-rtx-5060-ti-16gb", "ASUS Dual GeForce RTX 5060 Ti 8GB"],
  ["amd-rx-9070-16gb", "Sapphire PULSE Radeon RX 9070 XT 16GB"],
  ["gskill-flare-x5-32gb-ddr5-6000", "G.SKILL Flare X5 64GB (2 x 32GB) DDR5 6000"],
  ["samsung-990-pro-2tb", "Samsung 990 EVO Plus 2TB NVMe"],
  ["samsung-990-pro-2tb", "Samsung 990 PRO 4TB NVMe"],
  ["samsung-990-pro-2tb", "Samsung 990 PRO 2TB (Renewed)"],
  ["arctic-liquid-freezer-iii-360", "ARCTIC Liquid Freezer III Pro 360"],
];
for (const [slug, title] of rejected) {
  assert.equal(hit(slug, title), undefined, `should reject: ${title}`);
}

// Every catalog part must be able to match a listing that uses its own name.
for (const p of ALL_PC_PARTS) {
  assert.ok(hit(p.slug, `${p.brand.split("/")[0]} ${p.model}`), `self-match: ${p.slug}`);
}

// Another card maker's RTX 5070 is usable, but flagged as a near match.
assert.equal(hit("nvidia-rtx-5070-12gb", "GIGABYTE GeForce RTX 5070 WINDFORCE 12GB")?.isExactMatch, false);

// Marketplace sellers, foreign currency, used items and absurd prices are ignored.
const ssd = "Samsung 990 PRO 2TB";
assert.equal(hit("samsung-990-pro-2tb", ssd, 169, "Newegg.com - CheapSeller"), undefined);
assert.equal(hit("samsung-990-pro-2tb", ssd, 169, "eBay"), undefined);
assert.equal(hit("samsung-990-pro-2tb", ssd, 169, "Newegg", { price: "RM 169" }), undefined);
assert.equal(hit("samsung-990-pro-2tb", ssd, 169, "Newegg", { second_hand_condition: "used" }), undefined);
assert.equal(hit("samsung-990-pro-2tb", ssd, 12), undefined);

// Cheapest store first; a lone lowball is dropped as an outlier.
// With the whole catalog at hand, a listing may only price the part it names in full
const { MORE_PARTS } = load("lib/data/more-parts.ts");
const everyPart = [...ALL_PC_PARTS, ...MORE_PARTS];
const nameOf = (p) => `${p.brand.split("/")[0].trim()} ${p.model}`;
const mixUps = [];
for (const target of everyPart) {
  for (const other of everyPart) {
    const ratio = other.price_usd / target.price_usd;
    if (other.category !== target.category || nameOf(other) === nameOf(target) || (ratio > 0.88 && ratio < 1.12)) continue;
    const listing = { title: nameOf(other), extracted_price: other.price_usd, price: `$${other.price_usd}`, source: "Newegg.com" };
    if (matchShoppingResults(target, [listing], everyPart)[0]?.isExactMatch) mixUps.push(`${nameOf(target)} <- ${nameOf(other)}`);
  }
}
// The RM850e is in the list twice, as the general and the 2025 entry, so those two may share a price
assert.deepEqual(mixUps.filter((m) => m.split("RM850e").length !== 3), [], "a part took the price of a similar one");

const many = matchShoppingResults(part("samsung-990-pro-2tb"), [
  { title: ssd, extracted_price: 320, source: "Best Buy" },
  { title: ssd, extracted_price: 299, source: "Amazon.com" },
  { title: ssd, extracted_price: 310, source: "Newegg.com" },
  { title: ssd, extracted_price: 70, source: "Micro Center" },
]);
assert.deepEqual(many.map((m) => m.priceUsd), [299, 310, 320]);

const [live, untouched] = applyLivePrices(
  [{ id: "a", price_usd: 100 }, { id: "b", price_usd: 50 }],
  [{ part_id: "a", price_usd: 430, previous_price_usd: 400, retailer_name: "Newegg", observed_at: "2026-12-24" }],
);
assert.deepEqual([live.price_usd, live.msrp_usd, untouched.price_usd, untouched.msrp_usd], [430, 100, 50, undefined]);

// Hand-checked prices fill in until the daily job has something newer.
const { CHECKED_PRICES, SOLD_OUT } = load("lib/data/checked-prices.ts");
for (const slug of [...Object.keys(CHECKED_PRICES), ...Object.keys(SOLD_OUT)]) assert.ok(part(slug), `Unknown part: ${slug}`);
const cpu = { id: "c", slug: "amd-ryzen-5-7600", price_usd: 199 };
const job = (price_usd, observed_at) => [{ part_id: "c", price_usd, previous_price_usd: null, retailer_name: "Newegg", observed_at }];
assert.equal(applyLivePrices([cpu], [])[0].price_usd, CHECKED_PRICES[cpu.slug].usd);
assert.equal(applyLivePrices([cpu], job(210, "2027-01-05T03:17:00Z"))[0].price_usd, 210);
assert.equal(applyLivePrices([cpu], job(180, "2026-11-01T03:17:00Z"))[0].price_usd, CHECKED_PRICES[cpu.slug].usd);
assert.equal(applyLivePrices([{ id: "g", slug: "intel-arc-b570-10gb", price_usd: 219 }], [])[0].sold_out, true);

// The default daily batch covers the whole catalog every 10 days.
const seen = new Set();
for (let day = 20_000; day < 20_010; day += 1) {
  pickDailyBatch(ALL_PC_PARTS, 8, day).forEach((p) => seen.add(p.slug));
}
assert.equal(seen.size, ALL_PC_PARTS.length);

console.log(`✓ Live price matching: ${accepted.length} accepted, ${rejected.length} rejected, ${ALL_PC_PARTS.length} self-matches, full rotation in 10 days`);
