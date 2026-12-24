# Learn It

Learn It is a Next.js App Router project for learning practical computer skills.

## Run locally

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local`.
3. Set the Supabase project URL and public anon key in `.env.local`.
4. Apply the profile migration described below.
5. Start the app with `npm run dev`.

Only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are required to run the app. The publishable key is public; never place a service-role key or other secret in client code or a `NEXT_PUBLIC_` variable.

## Supabase setup

Create a Supabase project, then copy its project URL and publishable key into `.env.local`. Set `NEXT_PUBLIC_SITE_URL` to `http://localhost:3000` for local development.

In Supabase **Authentication → URL Configuration**, set the local Site URL to `http://localhost:3000` and add `http://localhost:3000/auth/callback` to the Redirect URLs. For deployment, set `NEXT_PUBLIC_SITE_URL` to the production origin and add its `/auth/callback` URL too. Email confirmation and password recovery both return through this callback.

## Database migration

Run [`supabase/migrations/20260927000000_create_profiles.sql`](supabase/migrations/20260927000000_create_profiles.sql) in the Supabase SQL Editor (or apply it with your Supabase migration workflow). It creates only `public.profiles`, its signup trigger, and the policies/grants required for users to select and update their own profile. The trigger creates a profile row when Supabase Auth creates a user. Passwords remain managed by Supabase Auth.

Run [`supabase/migrations/20261224020000_fix_lesson_commands.sql`](supabase/migrations/20261224020000_fix_lesson_commands.sql) too: it corrects commands in the Technical lessons and two repair guides.

## Live PC part prices

A daily Vercel cron job (`/api/cron/refresh-prices`) looks up part prices at Newegg, Amazon, Best Buy, B&H and Micro Center through SerpApi's Google Shopping search. Each run checks a slice of the catalog; at the default 8 a day, the 79 original parts are refreshed about every 10 days. Until the job has a price, the app uses the prices checked by hand in `lib/data/checked-prices.ts` and `lib/data/more-parts.ts`, or else the launch MSRP. Other countries are estimated from the US price.

1. Run [`supabase/migrations/20261224000000_live_part_prices.sql`](supabase/migrations/20261224000000_live_part_prices.sql).
   Optionally also run [`supabase/migrations/20261224030000_more_pc_parts.sql`](supabase/migrations/20261224030000_more_pc_parts.sql), so the job covers all 937 parts. A full round then takes about 4 months on the free plan.
2. In Vercel, set `SERPAPI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY` and `CRON_SECRET` (a long random value), then redeploy. These are server-only secrets.
3. Optionally fill every price now. SerpApi's free plan allows 50 searches an hour, so wait an hour between the two. This uses 79 searches, so on the free plan the last daily runs of that month may be skipped:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" "https://your-site/api/cron/refresh-prices?offset=0&limit=40"
```

```bash
curl -H "Authorization: Bearer $CRON_SECRET" "https://your-site/api/cron/refresh-prices?offset=40&limit=40"
```

The two commands above cover the original 79 parts. If you also ran `20261224030000_more_pc_parts.sql`, they fill the first 80 of 937 parts instead, in alphabetical order. The daily job works through the rest, and until then those parts keep the prices checked by hand.

Raise `PRICE_SEARCHES_PER_DAY` (up to 40) on a paid SerpApi plan for fresher prices.

## AI chat limits

With `OPENAI_API_KEY` set, the chat uses OpenAI within daily limits: 15 messages for guests, 40 for signed-in users, and `AI_DAILY_SITE_LIMIT` (default 300) for the whole site. Past a limit, visitors get the free built-in answers.

The limits are shared across servers only when `SUPABASE_SERVICE_ROLE_KEY` is set and [`supabase/migrations/20261224010000_ai_quota_and_xp_keys.sql`](supabase/migrations/20261224010000_ai_quota_and_xp_keys.sql) has been run. Otherwise each server counts on its own, which is weaker. Also set a monthly budget in your OpenAI account.
