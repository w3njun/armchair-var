# Armchair VAR — You make the call

The default build is a mobile-first offside game with five historical incidents per timed run. It needs no sign-up, backend, uploads, third-party imagery or paid AI calls. `/?incident=coventry-united-2024` starts the same set at Wembley. Links do not carry a vote, answer or score. The six fictional drills are untimed practice only. Use Node 24 for the release workflow.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

## How it works

- Each historical incident is an original animated reconstruction. The match text names the players; the animated figures are generic. The wide camera follows play, then rewinds to the pass. Reduced motion skips to the freeze. **Cam 2** switches to a tighter angle without resetting the clock or moving the line. Tap or drag through the foot dots, fine-tune with the arrows, then call onside or offside.
- Each timed call or timeout immediately reveals the answer, points, reference line and explanation, with an original text aside from fictional pundit Mikel Deano. The eight-second review can be paused or skipped. It waits while the tab is hidden or the leave dialog is open. Participating players also see the crowd snapshot, reused at full time without submitting again. At full time you can switch angles, compare lines and open the match source.
- The arrow shows the direction of attack. The boundary is the ball or the second-last opponent, whichever is nearer goal. Level is onside. The runner receives the ball in the attacking half. Foot dots are a simplification, not tracked body parts. Scoring models the reconstructed position, not necessarily the decision given on the pitch. The six fictional SVG training drills use marker centres. All practice is untimed, unscored and excluded from voting.
- `src/game/challenges.ts` stores each camera's focus in pitch units, yaw and elevation in degrees, distance in metres and focal length in pixels at 960×540. `src/game/camera.ts` projects a shared pitch and maps touches back to it. Coordinates increase towards goal even when it is on the left. The views are estimates, not official camera calibrations. Check both views for player visibility and identical scoring before changing a shot.
- Replays have no voice or crowd effects. The referee whistle can be muted. The review aside is text only.
- A correct call earns 40 points. An exact line adds 100; each unit of error on the 720-unit pitch costs 5, down to zero. Speed adds `round(60 × line points / 100 × min(1, milliseconds remaining / 14000)²)`. A perfect line in the first second earns 200, a line 10 units off at the same speed earns 120, and a correct guess 20 or more units away earns just 40. Wrong calls and submissions at or after 15 seconds earn zero. Only time spent deciding counts.
- The room build has one global leaderboard. The trophy opens the top 10 plus your own rank. After five timed calls you can post your score. Points, correct calls and then fastest decision time determine the order. Shared links rotate the same set and use the same rankings. Practice and abandoned runs do not rank. The static build has no leaderboard. Only sound preferences use local storage.
- **Challenge a friend** shares the same five calls in order, not a live session. Compare scores after playing independently. At full time, the X composer and native share sheet (where supported) include a link and score, not the answer. **Save PNG** creates a local QR scorecard; attach it manually to the post. No automatic posting.

## Incident bank

Open `bank/incidents.tsv` as a UTF-8 tab-separated sheet. It contains 100 different decisions from 96 fixtures: 20 each from the Premier League, La Liga, Champions League and World Cup, 19 Euros and one FA Cup. **Five preview reconstructions, 95 research entries, not 100 playable games.** No rows are publication clearances. The register stays out of the browser bundle.

`npm run bank` checks the catalogue and verifies the preview entries against the five playable calls. Add terms to filter by competition, type, player, date, fixture, ID or status, e.g. `npm run bank -- "La Liga" offside`. `npm run build:release` runs the same offline checks. They do not check external links, referee judgments or media rights; see [the vetting workflow](LAUNCH.md#vetting-100-controversial-decisions).

`npm run bank:review` creates `bank/review.local.html`. Open the file locally to search the bank, reveal individual rulings and shortlist up to five IDs. Picks are temporary: copy them before reloading. The generated page contains spoilers and is not a deployable game asset. Edit the TSV and regenerate the page, not the other way around.

## Hosting

Serve **only `dist/`** at the domain root over HTTPS. Do not serve this checkout, `public/`, a Vite development server, or old `.vercel/output` files. All builds exclude the demo. `release.ts` checks the output and adds licences, Cloudflare `_headers` and an original social card. The default `wrangler.jsonc` uses static assets without a Worker script. On other hosts configure equivalent headers explicitly.

For a local packaging check, use a placeholder. For a real release, substitute the approved public HTTPS origin (no path, credentials or query). The origin is used in absolute X/Open Graph image tags. The normal development build can omit it; `build:release` cannot.

```sh
VITE_SITE_URL=https://game.example.org VITE_ROOM_ENABLED=false npm run build:release
npx wrangler@4.173.1 deploy --dry-run --config wrangler.jsonc
```

Run `npm ci`, `npm audit --audit-level=high` and `npm run typecheck`, then package and dry-run both variants before publishing. Never ship a build containing the example origin. Confirm the Cloudflare account, Worker name, public domain and [launch checklist](LAUNCH.md) before any deployment. Both configs target the **same** Worker name and are alternatives, not consecutive deployments.

## Global leaderboard and optional crowd tally

Leave `VITE_ROOM_ENABLED` unset or `false` for static play. Remove obsolete `VITE_ROOM_URL` and `VITE_ROOM_PUBLISHABLE_KEY`. The room build uses one private SQLite-backed `MatchdayStore` Durable Object in the Cloudflare Worker. Both approved hosts share the same standings, with separate host-only cookies. The browser never connects directly to storage. No Supabase keys, projects, SQL files or hackathon migrations are used for this release.

1. Verify `ROOM_ORIGINS` in `wrangler.room.jsonc` (space-separated HTTPS origins, no trailing slashes), the Worker name, account, existing routes, and the storage namespace. Use a separate Worker for staging. `worker/store.ts` creates the private tables on first use.
2. Provision `ROOM_SIGNING_KEY` as a Worker secret using at least 32 random bytes encoded as a string. On the first deployment supply it atomically with Wrangler’s `--secrets-file` using a protected temporary JSON file. Do not rotate on routine deployments or put it in `VITE_*`, the frontend build, a committed file or chat.
3. Pair the room build with `wrangler.room.jsonc`. A standalone Vite preview has no API. For local testing use `wrangler dev --local --config wrangler.room.jsonc --local-protocol https --ip 127.0.0.1 --port 4490 --var ROOM_ORIGINS:https://127.0.0.1:4490` with a separate local signing key in `.dev.vars`. Local storage is isolated from production.

```sh
VITE_SITE_URL=https://game.example.org VITE_ROOM_ENABLED=true npm run build:release
npx wrangler@4.173.1 deploy --dry-run --config wrangler.room.jsonc
```

Voting is opt-in per visit. After an on-time call the game posts to `/api/calls`. Without a valid signed ID, the Worker issues a 30-day `Secure`, `HttpOnly`, `SameSite=Strict` cookie and responds `428` without writing. One retry confirms cookie support. The Worker accepts only same-origin JSON, up to 512 bytes, and validates the drill, line, answer, club and source. No IP addresses are stored by the game. Rate limits are per location: 10 new sessions per IP and 60 requests per signed browser (or per IP for anonymous reads) per minute. They deter bursts, not coordinated voting. Shared networks can hit the session limit.

Each browser's first vote per drill wins. The response excludes its own ID; the median and each club breakdown require five other votes. Replays refresh the snapshot but cannot change the first vote. Practice, timeouts and nonparticipants send no votes. Blocked cookies, errors or invalid responses leave scoring playable. This is a snapshot, not a live stream or a verified count of people.

The club dialog can stop sharing or remove votes linked to the current cookie via `DELETE /api/calls`. Losing the cookie or rotating the signing key loses that link. Votes leave the tally after 30 days; a daily Worker cron at 03:20 UTC deletes expired rows. Monitor the job, restrict access to backups and review providers’ own log retention separately.

### Global standings

Posting is independent of voting. `GET /api/leaderboard` reads the top ten plus the caller’s own rank, if posted, without issuing a cookie. On **Post score** at full time, `POST /api/leaderboard` uses a separate signed 30-day cookie and the same one-retry handshake. It accepts up to 1,024 bytes: the scoring version and five ordered IDs, decisions, lines and elapsed milliseconds. The Worker checks the set rotation, bounds and timeouts, then scores each call again. No names, contacts or club choices are sent to this endpoint.

The database keeps one best posted run per cookie and set with an opaque ref code, aggregate points, correct count, time and write timestamp. Exact ties favour the earlier entry. `DELETE /api/leaderboard` removes scores associated with the current leaderboard cookie without touching votes. Scores disappear after 30 days and the existing daily cleanup removes expired rows. Deleting cookies loses access to earlier scores. The Worker does not independently measure time or prove human play: this is a casual leaderboard, not suitable for prizes.

## Hackathon archive — development only

`npm run dev:classic` loads the former app with the original `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` variables if present. Use only with an isolated local backend: that app can write real data and incur API costs. Its leaderboard, image uploads, AI referees, real-match photos, sample votes and calibration tools are intentionally outside the public pilot. The original feature notes below describe that demo, not the current release.

<details>
<summary>Original hackathon notes (not part of the pilot)</summary>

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

</details>
