import { NextResponse } from "next/server";
import {
  FALLBACK_EXCHANGE_RATES,
  FALLBACK_FX_OBSERVED_AT,
  FALLBACK_FX_SOURCE,
} from "@/lib/data/markets";
import type { ExchangeRateInfo } from "@/lib/pc-tools-types";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const SYMBOLS = "MYR,GBP,EUR,SGD,AUD,CAD,JPY";

export async function GET() {
  // 1. Try live official ECB reference rates from Frankfurter (12-hour Next.js cache)
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(`https://api.frankfurter.dev/v1/latest?base=USD&symbols=${SYMBOLS}`, {
      signal: controller.signal,
      next: { revalidate: 43200 },
    });
    clearTimeout(timer);
    if (res.ok) {
      const json = (await res.json()) as {
        base?: string;
        date?: string;
        rates?: Record<string, number>;
      };
      if (json.rates && typeof json.rates.MYR === "number") {
        const payload: ExchangeRateInfo = {
          base: "USD",
          rates: { ...FALLBACK_EXCHANGE_RATES, ...json.rates, USD: 1 },
          source: "European Central Bank via Frankfurter",
          observedAt: json.date ? `${json.date}T00:00:00Z` : new Date().toISOString(),
          live: true,
        };
        return NextResponse.json(payload);
      }
    }
  } catch {
    // Fall through to cached DB rates.
  }

  // 2. Fallback to persisted Supabase exchange_rates table
  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from("exchange_rates")
      .select("quote_currency, rate, source, observed_at")
      .eq("base_currency", "USD");
    if (data && data.length > 0) {
      const rates: Record<string, number> = { ...FALLBACK_EXCHANGE_RATES, USD: 1 };
      for (const row of data) {
        rates[row.quote_currency] = Number(row.rate);
      }
      const payload: ExchangeRateInfo = {
        base: "USD",
        rates,
        source: `${data[0].source} (cached database snapshot)`,
        observedAt: data[0].observed_at,
        live: false,
      };
      return NextResponse.json(payload);
    }
  } catch {
    // Fall through to bundled snapshot.
  }

  // 3. Last-resort static snapshot (still clearly labeled non-live)
  const fallback: ExchangeRateInfo = {
    base: "USD",
    rates: { ...FALLBACK_EXCHANGE_RATES },
    source: FALLBACK_FX_SOURCE,
    observedAt: FALLBACK_FX_OBSERVED_AT,
    live: false,
  };
  return NextResponse.json(fallback);
}
