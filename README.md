# ARMCHAIR VAR — Stockley Park Live Match Center

> **Supabase Builder Day Singapore (90-Minute Hackathon)**
> Upload any controversial photo (a Premier League thriller or someone cutting the morning coffee queue), draw hilariously biased red & blue offside lines, summon an AI Stockley Park VAR ruling from **Michael Olivar**, **Mike Deano**, or **Anthony Tailor**, and compare your lines live against the crowd + Official VAR Line!

## Features
- **Single-Step Biased Offside Line Drawer (HTML5 Canvas):** Touch & mouse support to drag **Red (Attacker)** and **Blue (Defender)** broadcast offside lines directly on any incident photo or newly uploaded photo.
- **Crowd Line Consensus & Official VAR Line Overlay:** Draw your own lines on any Match Center incident and immediately see **% crowd agreement**, ghosted real-time crowd lines, and an optional **Official VAR Line** overlay when calibrated lines exist.
- **EPL-Parody AI Referee Personas (`gpt-4o-mini` Vision):**
  - **Michael Olivar** (*Stockley Park Pedant*) — 0.2mm shoelace-aglet geometry & bureaucratic PGMOL jargon.
  - **Mike Deano** (*Sunday League Ref*) — Theatrical, hungover at 9am, threatens no-look red cards for breathing loudly.
  - **Anthony Tailor** (*Club Conspiracy Mode*) — Dead-serious legal dossier proving the refereeing cartel is rigged against your club.
- **Dramatic 3-Second "VAR CHECK" Suspense Overlay:** Broadcast TV graphic flashing `CHECKING POSSIBLE OFFSIDE...` → `ENHANCING PIXELS...` → `MEASURING ARMPIT HAIR...`
- **Web Audio API Broadcast Whistle:** Pure browser-synthesized pea-whistle chirp when the verdict drops (zero audio files).
- **Live Rage Meter & Realtime Crowd Voting:** Atomic Postgres RPC voting (`🤬 Absolute Robbery` vs `✅ Fair Call`) synced live via **Supabase Realtime**, with a flashing **RIOT IMMINENT** badge when Robbery > 70% with ≥ 3 votes.
- **QR Code Share Button:** Instant scannable QR modal in the header so judges and the crowd can scan on their phones and draw/vote live.

## Supabase Architecture
- **Storage:** Public bucket `var-frames` with public `SELECT` & `INSERT` policies.
- **Postgres:**
  - `public.var_rulings` (rulings, millimeter telemetry, official VAR lines, vote counts)
  - `public.var_line_submissions` (crowd-drawn normalized offside lines & calls)
  - `public.vote_var_ruling(ruling_id uuid, vote_type text)` (`security definer` atomic RPC)
- **Realtime:** `supabase_realtime` enabled on both `var_rulings` and `var_line_submissions`.
- **Edge Function:** `supabase/functions/var-ruling/index.ts` (Deno TypeScript + OpenAI `gpt-4o-mini` Vision with `response_format: { type: "json_object" }`).

## CLI Commands — Setup, Secrets & Deploy

```bash
# 1. Link your Supabase project
supabase link --project-ref <YOUR_PROJECT_REF>

# 2. Push SQL migrations (tables, RLS, Storage bucket, Realtime, RPC, real-photo seeds)
supabase db push

# 3. Set OpenAI secret for the Edge Function
supabase secrets set OPENAI_API_KEY=sk-...

# 4. Deploy the var-ruling Edge Function (public zero-login demo)
supabase functions deploy var-ruling --no-verify-jwt

# 5. Run frontend locally
npm install
cp .env.example .env.local
# Fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local
npm run dev
```
