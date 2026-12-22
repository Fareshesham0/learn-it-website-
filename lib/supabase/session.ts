import "server-only";

import { cache } from "react";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

/**
 * Per-request helpers that de-duplicate Supabase work during a single render.
 *
 * Before: the root layout, navbar, page and XP helpers each created their own
 * client and called `auth.getUser()` separately — several serial network
 * round-trips to Supabase Auth on every navigation. These helpers share one
 * client and one verified user lookup across the whole request.
 */

const userByClient = new WeakMap<object, Promise<User | null>>();

/** Verified user lookup, memoised per Supabase client instance. */
export function getUserForClient(supabase: SupabaseClient<Database>): Promise<User | null> {
  let pending = userByClient.get(supabase);
  if (!pending) {
    pending = supabase.auth
      .getUser()
      .then(({ data, error }) => (error ? null : data.user ?? null))
      .catch(() => null);
    userByClient.set(supabase, pending);
  }
  return pending;
}

/** One cookie-aware Supabase client per server request. */
export const getRequestSupabase = cache(createSupabaseServerClient);

/** The signed-in user for this request (verified once, shared everywhere). */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  try {
    return await getUserForClient(await getRequestSupabase());
  } catch {
    return null;
  }
});

/** Profile fields used by the layout + navbar, fetched once per request. */
export const getCurrentProfile = cache(async () => {
  const user = await getCurrentUser();
  if (!user) return null;
  try {
    const supabase = await getRequestSupabase();
    const { data } = await supabase
      .from("profiles")
      .select("display_name, learning_mode")
      .eq("user_id", user.id)
      .maybeSingle();
    return data ?? null;
  } catch {
    return null;
  }
});
