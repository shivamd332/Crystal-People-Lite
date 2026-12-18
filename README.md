# Crystal People (Lite)

Monthly performance check-ins for a 20-person team. React (Vite) + Supabase + Groq (free Llama API) behind a Vercel serverless function.

## Features
- **Login**: hardcoded users (`src/users.js`). Manager: `manager` / `manager123`. Employees: first name (e.g. `aarav`) / `crystal123`.
- **Manager**: pick a month, pick an employee, score Output Quality / Attendance / Teamwork (1-5), write a comment, submit. Resubmitting edits that month's review (one row per employee per month).
- **Employee**: timeline of monthly scores and manager feedback.
- **AI**:
  - *Review assistant (manager)*: turns rough notes into a specific, constructive comment using only the notes, and audits the review against the scores and the last 6 months: score/notes contradictions, sharp drops (deltas computed in code), vague notes, personality-based wording.
  - *Progress summary (employee)*: on-demand trend, strengths and one next-month focus from their own history.

## Setup
1. **Supabase**: create a project, run `supabase/schema.sql` then (optional) `supabase/seed.sql` in the SQL editor.
2. **Groq**: create a free API key at console.groq.com.
3. Copy `.env.example` to `.env.local` and fill the values.
4. Run locally with the Vercel CLI so `/api/ai` works: `npx vercel dev` (plain `npm run dev` serves the UI only; AI calls will fail gracefully and the manager can still write comments by hand).

## Deploy (Vercel)
1. Push to GitHub, import the repo in Vercel (framework: Vite).
2. Add env vars: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `GROQ_API_KEY` (server-only).
3. Deploy. `api/ai.js` is picked up automatically as a serverless function.

## Known prototype limits
Hardcoded users and open RLS policies on `reviews` (anon can read/write) because there is no real auth. See `docs/TECHNICAL_DOC.md` for the production path.
