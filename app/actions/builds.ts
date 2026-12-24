"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { applyLivePrices } from "@/lib/pc-live-prices";
import { evaluatePcBuild, type PcPartRecord } from "@/lib/pc-compatibility";
import type { Json, PcBuildPartsMap, PcBuildStatus } from "@/lib/supabase/database.types";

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
};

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
          target_budget: typeof input.targetBudget === "number" ? input.targetBudget : null,
          selected_offers: (input.selectedOffers ?? {}) as unknown as Json,
        })
        .eq("id", input.id)
        .eq("user_id", user.id)
        .select("id, name, notes, parts, compatibility_status, estimated_wattage, total_price_usd, created_at, updated_at")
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
        target_budget: typeof input.targetBudget === "number" ? input.targetBudget : null,
        selected_offers: (input.selectedOffers ?? {}) as unknown as Json,
      })
      .select("id, name, notes, parts, compatibility_status, estimated_wattage, total_price_usd, created_at, updated_at")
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
