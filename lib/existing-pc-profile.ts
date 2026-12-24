import type { CustomPartSpec, ExistingPcProfileData } from "@/lib/pc-tools-types";
import type { Json, PcBuildPartsMap, PcPartCategory } from "@/lib/supabase/database.types";

export const PC_PROFILE_COLUMNS = "id, name, parts, notes, updated_at";

/** Parts missing from the catalog are stored inside `parts` under this key. */
const CUSTOM_PARTS_KEY = "__customParts";

export function packProfileParts(parts: PcBuildPartsMap, customParts: ExistingPcProfileData["customParts"]): Json {
  return { ...parts, [CUSTOM_PARTS_KEY]: customParts ?? {} } as unknown as Json;
}

export function toExistingPcProfile(row: {
  id: string;
  name: string;
  parts: Json;
  notes: string | null;
  updated_at: string;
}): ExistingPcProfileData {
  const raw = (row.parts ?? {}) as Record<string, unknown>;
  const parts: PcBuildPartsMap = {};
  for (const [key, value] of Object.entries(raw)) {
    if (key !== CUSTOM_PARTS_KEY && typeof value === "string") parts[key as PcPartCategory] = value;
  }
  return {
    id: row.id,
    name: row.name,
    parts,
    customParts: (raw[CUSTOM_PARTS_KEY] ?? {}) as Partial<Record<PcPartCategory, CustomPartSpec>>,
    notes: row.notes,
    updatedAt: row.updated_at,
  };
}
