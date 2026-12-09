# WhenDown

Group date picker. Creator sets the rules, respondents mark availability, algorithm finds the date that works for the most people.

Built with Next.js 15 App Router, TypeScript, Tailwind, Supabase (Postgres + Auth).

## Local setup

1. `npm install`
2. Create a free Supabase project at supabase.com
3. `cp .env.example .env.local` and fill in Supabase URL + anon key
4. In the Supabase dashboard SQL editor, paste and run `supabase/migrations/0001_init.sql`
5. `npm run dev`
6. Open http://localhost:3000

## Deploy to Vercel

1. Push this repo to GitHub
2. On vercel.com, import the repo
3. Add the three env vars from `.env.example` to the Vercel project
4. After first deploy, set `NEXT_PUBLIC_APP_URL` to your Vercel URL and redeploy
5. In Supabase → Authentication → URL Configuration, add your Vercel URL as Site URL and add `https://your-vercel-url.vercel.app/**` to Redirect URLs

## Structure

- `app/` — Next.js App Router pages
- `components/` — React components
- `lib/` — Candidate generation, scoring, Supabase clients
- `supabase/migrations/` — SQL schema
- `types/` — Shared types and Zod schemas
