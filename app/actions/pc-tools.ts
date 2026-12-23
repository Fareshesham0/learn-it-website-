"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  ExistingPcProfileData,
  TroubleshootingAnswerEntry,
  TroubleshootingSessionRecord,
} from "@/lib/pc-tools-types";
import type { Json } from "@/lib/supabase/database.types";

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

    const payloadJson = {
      ...profile.parts,
      __customParts: profile.customParts ?? {},
    } as unknown as Json;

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
        .select("id, name, parts, notes, updated_at")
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
      .select("id, name, parts, notes, updated_at")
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
