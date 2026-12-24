"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { applyLivePrices } from "@/lib/pc-live-prices";
import { cleanText, importedItemId, MAX_GUEST_ITEMS, pastDate, type GuestImportResult } from "@/lib/guest-import";
import { SAVED_BUILD_COLUMNS } from "@/lib/saved-builds";
import { ALL_PART_CATEGORIES, evaluatePcBuild, type PcPartRecord } from "@/lib/pc-compatibility";
import type { Json, PcBuildPartsMap, PcBuildStatus, PcPartCategory } from "@/lib/supabase/database.types";

export type SavedPcBuildRow = {
  id: string;
  name: string;
  notes: string | null;
  parts: PcBuildPartsMap;
  compatibility_status: PcBuildStatus;
  estimated_wattage: number;
  total_price_usd: number;
  created_at: string;
  updated_at: string;
  /** Missing on guest builds saved by older versions of the site. */
  market_code?: string;
  currency_code?: string;
  target_budget?: number | null;
  selected_offers?: Partial<Record<PcPartCategory, string>>;
};

/** The column holds up to ten digits; anything else means no budget. */
function cleanBudget(value: unknown): number | null {
  const budget = value === null || value === undefined ? 0 : Number(value);
  return budget > 0 && budget < 1e9 ? budget : null;
}

export async function savePcBuildAction(input: {
  id?: string;
  name: string;
  notes?: string;
  parts: PcBuildPartsMap;
  marketCode?: string;
  currencyCode?: string;
  targetBudget?: number | null;
  selectedOffers?: Partial<Record<string, string>>;
}): Promise<{ ok: boolean; message: string; build?: SavedPcBuildRow }> {
  const cleanName = input.name.trim();
  if (!cleanName || cleanName.length > 120) {
    return { ok: false, message: "Enter a build name between 1 and 120 characters." };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();
    if (authErr || !user) {
      return { ok: false, message: "Sign in to save builds to your account." };
    }

    const [{ data: catalogRows }, { data: priceRows }] = await Promise.all([
      supabase
        .from("pc_parts")
        .select("id, slug, category, brand, model, price_usd, specs, official_url, summary, sort_order"),
      supabase.from("current_part_prices").select("part_id, price_usd, previous_price_usd, retailer_name, observed_at"),
    ]);

    const catalog = applyLivePrices((catalogRows ?? []) as unknown as PcPartRecord[], priceRows);
    const report = evaluatePcBuild(input.parts, catalog);

    if (input.id) {
      const { data, error } = await supabase
        .from("pc_builds")
        .update({
          name: cleanName,
          notes: input.notes?.trim() || null,
          parts: input.parts as unknown as Json,
          compatibility_status: report.status,
          estimated_wattage: report.estimatedWattage,
          total_price_usd: report.totalPriceUsd,
          market_code: input.marketCode || "US",
          currency_code: input.currencyCode || "USD",
          target_budget: cleanBudget(input.targetBudget),
          selected_offers: (input.selectedOffers ?? {}) as unknown as Json,
        })
        .eq("id", input.id)
        .eq("user_id", user.id)
        .select(SAVED_BUILD_COLUMNS)
        .single();
      if (error || !data) return { ok: false, message: error?.message ?? "Could not update build." };
      revalidatePath("/build");
      revalidatePath("/profile");
      return { ok: true, message: `Updated "${cleanName}".`, build: data as unknown as SavedPcBuildRow };
    }

    const { data, error } = await supabase
      .from("pc_builds")
      .insert({
        user_id: user.id,
        name: cleanName,
        notes: input.notes?.trim() || null,
        parts: input.parts as unknown as Json,
        compatibility_status: report.status,
        estimated_wattage: report.estimatedWattage,
        total_price_usd: report.totalPriceUsd,
        market_code: input.marketCode || "US",
        currency_code: input.currencyCode || "USD",
        target_budget: cleanBudget(input.targetBudget),
        selected_offers: (input.selectedOffers ?? {}) as unknown as Json,
      })
      .select(SAVED_BUILD_COLUMNS)
      .single();

    if (error || !data) return { ok: false, message: error?.message ?? "Could not save build." };
    revalidatePath("/build");
    revalidatePath("/profile");
    return { ok: true, message: `Saved "${cleanName}" to My Builds!`, build: data as unknown as SavedPcBuildRow };
  } catch {
    return { ok: false, message: "Could not save right now. Please try again." };
  }
}

export async function deletePcBuildAction(id: string): Promise<{ ok: boolean; message: string }> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { ok: false, message: "Sign in to delete saved builds." };

    const { error } = await supabase
      .from("pc_builds")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) return { ok: false, message: error.message };
    revalidatePath("/build");
    revalidatePath("/profile");
    return { ok: true, message: "Build removed from My Builds." };
  } catch {
    return { ok: false, message: "Could not delete build right now." };
  }
}

/**
 * Moves builds saved in the browser before signing in to the account. The input comes from
 * browser storage, so nothing in it is trusted.
 */
export async function importGuestBuildsAction(
  guestBuilds: SavedPcBuildRow[],
): Promise<GuestImportResult<SavedPcBuildRow>> {
  const failed = { ok: false, items: [], importedLocalIds: [] };
  if (!Array.isArray(guestBuilds)) return failed;

  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return failed;

    const [{ data: catalogRows }, { data: priceRows }, { data: marketRows }] = await Promise.all([
      supabase
        .from("pc_parts")
        .select("id, slug, category, brand, model, price_usd, specs, official_url, summary, sort_order"),
      supabase.from("current_part_prices").select("part_id, price_usd, previous_price_usd, retailer_name, observed_at"),
      supabase.from("markets").select("country_code, currency_code"),
    ]);
    if (!catalogRows?.length) return failed;
    const catalog = applyLivePrices(catalogRows as unknown as PcPartRecord[], priceRows);
    const categoryBySlug = new Map(catalog.map((p) => [p.slug, p.category]));
    const currencyByMarket = new Map((marketRows ?? []).map((m) => [m.country_code, m.currency_code]));

    const importedLocalIds: string[] = [];
    const rows = guestBuilds.slice(0, MAX_GUEST_ITEMS).flatMap((guest) => {
      const localId = guest?.id;
      if (typeof localId !== "string" || !localId) return [];
      const parts: PcBuildPartsMap = {};
      const offers: Partial<Record<PcPartCategory, string>> = {};
      for (const { key } of ALL_PART_CATEGORIES) {
        const slug = guest.parts?.[key];
        if (typeof slug === "string" && categoryBySlug.get(slug) === key) parts[key] = slug;
        const offer = guest.selected_offers?.[key];
        if (typeof offer === "string" && offer.length <= 200) offers[key] = offer;
      }
      const report = evaluatePcBuild(parts, catalog);
      const market = guest.market_code && currencyByMarket.has(guest.market_code) ? guest.market_code : "US";
      importedLocalIds.push(localId);
      return [{
        id: importedItemId(user.id, localId),
        user_id: user.id,
        name: cleanText(guest.name, 120) ?? "My PC build",
        notes: cleanText(guest.notes, 2000),
        parts: parts as unknown as Json,
        compatibility_status: report.status,
        estimated_wattage: report.estimatedWattage,
        total_price_usd: report.totalPriceUsd,
        market_code: market,
        currency_code: currencyByMarket.get(market) ?? "USD",
        target_budget: cleanBudget(guest.target_budget),
        selected_offers: offers as unknown as Json,
        created_at: pastDate(guest.created_at),
        updated_at: pastDate(guest.updated_at),
      }];
    });
    if (rows.length === 0) return failed;

    const { error } = await supabase.from("pc_builds").upsert(rows, { onConflict: "id", ignoreDuplicates: true });
    if (error) return failed;

    const { data } = await supabase
      .from("pc_builds")
      .select(SAVED_BUILD_COLUMNS)
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false });
    revalidatePath("/build");
    revalidatePath("/profile");
    return { ok: true, items: (data ?? []) as unknown as SavedPcBuildRow[], importedLocalIds };
  } catch {
    return failed;
  }
}
