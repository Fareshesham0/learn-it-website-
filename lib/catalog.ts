import { MORE_PARTS } from "@/lib/data/more-parts";
import type { PcPartRecord } from "@/lib/pc-compatibility";
import { applyLivePrices, type CurrentPartPrice } from "@/lib/pc-live-prices";

/** Parts that ship with the site but aren't in the database yet have no database id. */
const BUNDLED_ID = "bundled:";

export const isInDatabase = (part: { id: string }) => !part.id.startsWith(BUNDLED_ID);

/** The database's parts plus the ones that ship with the site, all with today's best-known price. */
export function buildCatalog(
  databaseRows: unknown[] | null | undefined,
  prices: CurrentPartPrice[] | null | undefined,
): PcPartRecord[] {
  const rows = (databaseRows ?? []) as PcPartRecord[];
  // Nothing back means the database is down, not that it is empty
  if (rows.length === 0) return [];
  const extras = new Map(MORE_PARTS.map((part) => [part.slug, part]));
  const stored = rows.map((row) => (extras.get(row.slug)?.no_launch_price ? { ...row, no_launch_price: true } : row));
  const have = new Set(rows.map((row) => row.slug));
  const bundled = MORE_PARTS.filter((part) => !have.has(part.slug)).map((part, i) => ({
    ...part,
    id: `${BUNDLED_ID}${part.slug}`,
    sort_order: 10_000 + i,
  }));
  return applyLivePrices([...stored, ...bundled], prices);
}
