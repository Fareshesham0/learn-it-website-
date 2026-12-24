"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { MORE_PARTS } from "@/lib/data/more-parts";
import { ALL_PART_CATEGORIES } from "@/lib/pc-compatibility";
import { PC_PROFILE_COLUMNS, packProfileParts, toExistingPcProfile } from "@/lib/existing-pc-profile";
import { cleanText, importedItemId, MAX_GUEST_ITEMS, pastDate, type GuestImportResult } from "@/lib/guest-import";
import { TROUBLESHOOTING_FLOWS } from "@/lib/troubleshooting-trees";
import type {
  CustomPartSpec,
  ExistingPcProfileData,
  TroubleshootingAnswerEntry,
  TroubleshootingSessionRecord,
} from "@/lib/pc-tools-types";
import type { Json, PcBuildPartsMap, PcPartCategory, PcPartSpecs } from "@/lib/supabase/database.types";

export async function saveExistingPcProfileAction(
  profile: ExistingPcProfileData,
): Promise<{ ok: boolean; message: string; profile?: ExistingPcProfileData }> {
  const cleanName = profile.name.trim();
  if (!cleanName || cleanName.length > 120) {
    return { ok: false, message: "Enter a PC name between 1 and 120 characters." };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();
    if (authErr || !user) {
      return { ok: false, message: "Sign in to save your Existing PC profile." };
    }

    const payloadJson = packProfileParts(profile.parts, profile.customParts);

    if (profile.id && !profile.id.startsWith("local-")) {
      const { data, error } = await supabase
        .from("existing_pc_profiles")
        .update({
          name: cleanName,
          parts: payloadJson,
          notes: profile.notes?.trim() || null,
        })
        .eq("id", profile.id)
        .eq("user_id", user.id)
        .select(PC_PROFILE_COLUMNS)
        .single();
      if (error || !data) return { ok: false, message: error?.message ?? "Could not update PC profile." };
      revalidatePath("/build");
      return {
        ok: true,
        message: `Updated "${cleanName}".`,
        profile: {
          id: data.id,
          name: data.name,
          parts: profile.parts,
          customParts: profile.customParts,
          notes: data.notes,
          updatedAt: data.updated_at,
        },
      };
    }

    const { data, error } = await supabase
      .from("existing_pc_profiles")
      .insert({
        user_id: user.id,
        name: cleanName,
        parts: payloadJson,
        notes: profile.notes?.trim() || null,
      })
      .select(PC_PROFILE_COLUMNS)
      .single();

    if (error || !data) return { ok: false, message: error?.message ?? "Could not save PC profile." };
    revalidatePath("/build");
    return {
      ok: true,
      message: `Saved "${cleanName}" to your Existing PC profiles.`,
      profile: {
        id: data.id,
        name: data.name,
        parts: profile.parts,
        customParts: profile.customParts,
        notes: data.notes,
        updatedAt: data.updated_at,
      },
    };
  } catch {
    return { ok: false, message: "Could not save right now. Please try again." };
  }
}

export async function deleteExistingPcProfileAction(id: string): Promise<{ ok: boolean; message: string }> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { ok: false, message: "Sign in to delete saved PC profiles." };

    const { error } = await supabase
      .from("existing_pc_profiles")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);
    if (error) return { ok: false, message: error.message };
    revalidatePath("/build");
    return { ok: true, message: "Existing PC profile deleted." };
  } catch {
    return { ok: false, message: "Could not delete PC profile right now." };
  }
}

export async function saveTroubleshootingSessionAction(input: {
  id?: string;
  flowSlug: string;
  category: string;
  deviceNotes?: string;
  status: "in_progress" | "resolved" | "escalated_safety" | "technician_handoff";
  answers: TroubleshootingAnswerEntry[];
  summary: string;
}): Promise<{ ok: boolean; message: string; session?: TroubleshootingSessionRecord }> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();
    if (authErr || !user) {
      return { ok: false, message: "Sign in to save diagnostic sessions across devices." };
    }

    if (input.id && !input.id.startsWith("local-")) {
      const { data, error } = await supabase
        .from("troubleshooting_sessions")
        .update({
          flow_slug: input.flowSlug,
          category: input.category,
          device_notes: input.deviceNotes?.trim() || null,
          status: input.status,
          answers: input.answers as unknown as Json,
          summary: input.summary,
        })
        .eq("id", input.id)
        .eq("user_id", user.id)
        .select("id, flow_slug, category, device_notes, status, answers, summary, created_at, updated_at")
        .single();
      if (error || !data) return { ok: false, message: error?.message ?? "Could not update session." };
      revalidatePath("/fix");
      revalidatePath("/build");
      return {
        ok: true,
        message: "Diagnostic session updated.",
        session: data as unknown as TroubleshootingSessionRecord,
      };
    }

    const { data, error } = await supabase
      .from("troubleshooting_sessions")
      .insert({
        user_id: user.id,
        flow_slug: input.flowSlug,
        category: input.category,
        device_notes: input.deviceNotes?.trim() || null,
        status: input.status,
        answers: input.answers as unknown as Json,
        summary: input.summary,
      })
      .select("id, flow_slug, category, device_notes, status, answers, summary, created_at, updated_at")
      .single();
    if (error || !data) return { ok: false, message: error?.message ?? "Could not save session." };
    revalidatePath("/fix");
    revalidatePath("/build");
    return {
      ok: true,
      message: "Diagnostic session saved!",
      session: data as unknown as TroubleshootingSessionRecord,
    };
  } catch {
    return { ok: false, message: "Could not save diagnostic session right now." };
  }
}

export async function deleteTroubleshootingSessionAction(id: string): Promise<{ ok: boolean; message: string }> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { ok: false, message: "Sign in to delete saved sessions." };

    const { error } = await supabase
      .from("troubleshooting_sessions")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);
    if (error) return { ok: false, message: error.message };
    revalidatePath("/fix");
    revalidatePath("/build");
    return { ok: true, message: "Session deleted." };
  } catch {
    return { ok: false, message: "Could not delete session right now." };
  }
}

/** Browser storage can hold anything, so only plain, short spec values are kept. */
function cleanCustomPart(value: unknown): CustomPartSpec | null {
  if (typeof value !== "object" || value === null) return null;
  const { label, specs } = value as { label?: unknown; specs?: unknown };
  const cleanSpecs = Object.entries(typeof specs === "object" && specs !== null ? specs : {})
    .filter(([key, v]) => key.length <= 40 && ((typeof v === "number" && Number.isFinite(v)) || typeof v === "boolean" || (typeof v === "string" && v.length <= 120)))
    .slice(0, 30);
  return { label: cleanText(label, 120) ?? "Custom part", specs: Object.fromEntries(cleanSpecs) as Partial<PcPartSpecs> };
}

/** Moves PCs saved in the browser before signing in to the account. */
export async function importGuestPcProfilesAction(
  guestProfiles: ExistingPcProfileData[],
): Promise<GuestImportResult<ExistingPcProfileData>> {
  const failed = { ok: false, items: [], importedLocalIds: [] };
  if (!Array.isArray(guestProfiles)) return failed;

  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return failed;
    const { data: catalogRows } = await supabase.from("pc_parts").select("slug, category");
    if (!catalogRows?.length) return failed;
    const categoryBySlug = new Map([...catalogRows, ...MORE_PARTS].map((p) => [p.slug, p.category]));

    const importedLocalIds: string[] = [];
    const rows = guestProfiles.slice(0, MAX_GUEST_ITEMS).flatMap((guest) => {
      const localId = guest?.id;
      if (typeof localId !== "string" || !localId) return [];
      const parts: PcBuildPartsMap = {};
      const customParts: Partial<Record<PcPartCategory, CustomPartSpec>> = {};
      for (const { key } of ALL_PART_CATEGORIES) {
        const slug = guest.parts?.[key];
        if (typeof slug === "string" && categoryBySlug.get(slug) === key) parts[key] = slug;
        const custom = cleanCustomPart(guest.customParts?.[key]);
        if (custom) customParts[key] = custom;
      }
      importedLocalIds.push(localId);
      return [{
        id: importedItemId(user.id, localId),
        user_id: user.id,
        name: cleanText(guest.name, 120) ?? "My PC",
        parts: packProfileParts(parts, customParts),
        notes: cleanText(guest.notes, 2000),
        updated_at: pastDate(guest.updatedAt),
      }];
    });
    if (rows.length === 0) return failed;

    const { error } = await supabase.from("existing_pc_profiles").upsert(rows, { onConflict: "id", ignoreDuplicates: true });
    if (error) return failed;
    const { data } = await supabase
      .from("existing_pc_profiles")
      .select(PC_PROFILE_COLUMNS)
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false });
    revalidatePath("/build");
    return { ok: true, items: (data ?? []).map(toExistingPcProfile), importedLocalIds };
  } catch {
    return failed;
  }
}

const SESSION_STATUSES: TroubleshootingSessionRecord["status"][] = ["in_progress", "resolved", "escalated_safety", "technician_handoff"];

/** Moves troubleshooting reports saved in the browser before signing in to the account. */
export async function importGuestSessionsAction(
  guestSessions: TroubleshootingSessionRecord[],
): Promise<GuestImportResult<TroubleshootingSessionRecord>> {
  const failed = { ok: false, items: [], importedLocalIds: [] };
  if (!Array.isArray(guestSessions)) return failed;

  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return failed;

    const importedLocalIds: string[] = [];
    const rows = guestSessions.slice(0, MAX_GUEST_ITEMS).flatMap((guest) => {
      const localId = guest?.id;
      const flow = TROUBLESHOOTING_FLOWS.find((f) => f.slug === guest?.flow_slug);
      if (typeof localId !== "string" || !localId || !flow) return [];
      const answers = (Array.isArray(guest.answers) ? guest.answers : []).slice(0, 100).flatMap((entry) => {
        if (typeof entry !== "object" || entry === null) return [];
        return [Object.fromEntries(Object.entries(entry).slice(0, 10).flatMap(([k, v]) => (typeof v === "string" ? [[k.slice(0, 40), v.slice(0, 1000)]] : [])))];
      });
      importedLocalIds.push(localId);
      return [{
        id: importedItemId(user.id, localId),
        user_id: user.id,
        flow_slug: flow.slug,
        category: flow.category,
        device_notes: cleanText(guest.device_notes, 2000),
        status: SESSION_STATUSES.includes(guest.status) ? guest.status : ("in_progress" as const),
        answers: answers as unknown as Json,
        summary: cleanText(guest.summary, 20_000) ?? "",
        created_at: pastDate(guest.created_at),
        updated_at: pastDate(guest.updated_at),
      }];
    });
    if (rows.length === 0) return failed;

    const { error } = await supabase.from("troubleshooting_sessions").upsert(rows, { onConflict: "id", ignoreDuplicates: true });
    if (error) return failed;
    const { data } = await supabase
      .from("troubleshooting_sessions")
      .select("id, flow_slug, category, device_notes, status, answers, summary, created_at, updated_at")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false });
    revalidatePath("/fix");
    revalidatePath("/build");
    return { ok: true, items: (data ?? []) as unknown as TroubleshootingSessionRecord[], importedLocalIds };
  } catch {
    return failed;
  }
}
