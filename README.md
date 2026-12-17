# Armchair VAR — You make the call

The default build is a mobile-first VAR game that draws five distinct historical incidents per timed run. It needs no sign-up, backend, uploads, third-party imagery or paid AI calls. `/?incident=coventry-united-2024` starts at Wembley. Links never carry a vote or answer. A challenge link shared from full time also carries the sender's points and right/wrong pattern. The six fictional drills are untimed practice only. Use Node 24 for the release workflow.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

## How it works

- The first timed kickoff opens a guide to offsides, fouls, penalties, cards, ball crossings and camera controls. Open **How to play** for a refresher. The clock starts at the freeze. Reduced motion skips the initial playback.
- Each reconstruction uses generic figures with player names in the written match context. In tactical reviews you can switch between three angles, scrub in 40 ms steps, replay or jump to **Key frame** while the clock runs. In the offside line challenge, tap a dot or drag, fine-tune with the arrows and choose onside or offside. **Cam 2** preserves your line.
- A correct call matches the Armchair VAR editor’s saved decision. Nine reviews have **Inconclusive** as the answer. After each timed call or timeout the game shows your answer, the editor’s call, the crowd and the final match ruling. The historical ruling and crowd vote do not affect your points. The still opens alongside the result when available. Switch back to **Replay angles** or **Compare lines** to pause automatic advance. The ten-second countdown also waits while a dialog is open or the tab is hidden. You can pause or skip the countdown.
- At full time, open a call to see its source, explanation, camera angles, score breakdown and the same crowd snapshot. The five line challenges include an original text aside from fictional pundit Mikel Deano.
- The arrow shows the direction of attack. The boundary is the ball or the second-last opponent, whichever is nearer goal. Level is onside. The runner receives the ball in the attacking half. A player's authored position is the pitch projection of the leading playable part of the pose, not the torso centre. The dot ignores arms and hands. A dashed guide links a raised dot to the turf; tapping either end selects the same coordinate. These are illustrative positions, not tracking data or official measurements. The six fictional SVG training drills use marker centres. All practice is untimed, unscored and excluded from voting.
- `src/game/challenges.ts` stores each camera's focus in pitch units, yaw and elevation in degrees, distance in metres and focal length in pixels at 960×540. `src/game/camera.ts` refines the framing against the incident references, projects a shared pitch and maps touches back to it. Coordinates increase towards goal even when it is on the left. The views are estimates, not official camera calibrations. Check both views for player visibility and identical scoring before changing a shot.
- Replays have no voice or crowd effects. The referee whistle can be muted. The review aside is text only.
- Each call has a 200-point ceiling. Matching the editor on a tactical review earns 140 points plus up to 60 for speed using the same time curve as a perfect line. A correct decision in the line challenge earns 40 points. An exact line adds 100; each unit of error on the 720-unit pitch costs 5, down to zero. Speed adds `round(60 × line points / 100 × min(1, milliseconds remaining / 14000)²)`. A perfect line in the first second earns 200, a line 10 units off at the same speed earns 120, and a correct guess 20 or more units away earns just 40. Wrong calls and submissions at or after 15 seconds earn zero. Only time spent deciding counts.
- The room build has one global leaderboard. The trophy opens the top 10 plus your own rank. After five timed calls you can post your score. Points, correct calls and then fastest decision time determine the order. All runs from the current pool use the same standings. Practice and abandoned runs do not rank. The static build has no leaderboard. Only sound preferences use local storage in the public game.
- Every timed run includes one offside line challenge, one offside ruling, one red card review, one goal review unrelated to offside and one penalty decision from five different fixtures. **Shuffle & play again** avoids the previous five calls. Shared links preserve valid mixed sets in order. Legacy all-offside links keep the first playable incident and draw a fresh mix. `npm test` checks this mix, sharing, votes, timeouts and server scoring.
- **Challenge a friend** shares the same five calls in order, not a live session. The header QR link carries no score. At full time, **Copy result** copies a text grid (🟩 correct, 🟥 wrong, ⬛ timed out), the score and a link. The X composer and native share sheet (where supported) use the same text. That link adds `vs=<points>.<pattern>`, e.g. `vs=591.nyyyn`, where `y`, `n` and `t` mark each call in order. It never includes calls, lines or answers. `src/game/rival.ts` rejects a pattern whose points are impossible for its correct count. A friend who opens the link sees **Beat 591 pts** at kickoff. If they play those five calls, full time shows both patterns head to head. Shuffling drops the comparison. The score is unauthenticated: it labels the challenge and never reaches the leaderboard. **Save PNG** creates a local QR scorecard with the same link; attach it manually to the post. No automatic posting.

## Incident bank

Open `bank/incidents.tsv` as a UTF-8 tab-separated sheet. It contains 101 different decisions from 97 fixtures: 21 Premier League, 20 each from La Liga, Champions League and World Cup, 19 Euros and one FA Cup. **The game has 82 calls.** Five use offside geometry. All 77 shortlisted tactical scenes are playable, including 18 offside rulings. See `src/game/decisions.ts` for rulings and `src/tactics/plays.ts` for scenes. The remaining 19 incidents have no reconstruction. The reviewer’s In game and Draft animations filters overlap so that earlier animation assessments remain accessible. No rows are publication clearances. The register stays out of the game bundle but the source repository is public. Never commit confidential material.

`npm run bank` checks the catalogue against the public roster and private drafts, including answers and marker alignment in both cameras. Filter by competition, type, player, date, fixture, ID or status, e.g. `npm run bank -- "La Liga" offside`. `npm run build:release` runs the same offline checks. They do not check external links, referee judgments or media rights; see [the vetting workflow](LAUNCH.md#vetting-100-controversial-decisions).

Run `npm run bank:review`, then open `bank/review.local.html` in a browser (`open -a "Google Chrome" bank/review.local.html` on macOS). The standalone file works offline except for links that you open. Append `#drafts` for the draft queue or an incident ID such as `#gyokeres-arm-2026` for one call. When reviewing a batch, use **Next** to move through the filtered list.

- **Play reconstruction** uses the game renderer without a clock or API. Pause, scrub, change angle, slow down or freeze at the pass to draw a line. Reduced-motion browsers start frozen. The figures are anonymous, with one stylised tone, not likenesses.
- **Draft animations → Play draft** has three numbered cameras on one timeline. Scrub, step by 40 ms, play at quarter speed or freeze at zero. Switching cameras keeps the same instant. Playback returns to the key moment. These are anonymous tactical illustrations, not footage, official measurements or scored answers.
- **Isolate action** hides supporting runs for the selected camera. Tight shots start isolated; **Show full play** restores the surrounding players. **Ball outline** lets you inspect an arm or boot behind the ball. Use the team colours under the picture to identify each side. Positions, kit details and timing are estimates.
- **Actual event** above the cameras opens the match report or a publisher link from `bank/evidence.ts`. Check the label for incident coverage, match highlights or full replay. Highlights may exclude the incident. A publisher may restrict playback. **Needs video** finds calls without video references. The reviewer never fetches media from publishers.
- **Match stills** appear on the reviewer list and above the replay. Use the Match stills evidence filter to find them. To test the five-call game offline, open `bank/challenge.local.html` after running `npm run bank:review`. The still appears after each decision or timeout and again at full time. Enlarge a still to suspend automatic advance until you close it. Opening the publisher pauses advance until you resume or skip.
- The local generator embeds available JPEGs from `bank/private/stills/<incident-id>.jpg` directly into both private HTML files, including when T3 serves them over loopback. Keep those HTML files private. Never distribute them or use them for hosting. The hosted reviewer builds `bank/review.hosted.html` separately with `npm run bank -- --hosted`. The hosted reviewer and checkouts without the photos show publisher links. Record source, caption and credit for playable incidents in `src/game/stills.ts`.
- **Compare local angles** opens authorised files on this device. Load separate files or the same file twice if it contains both views. Mark the same event in each to jump to both moments or compare 0.2 seconds either side. A 2× crop magnifies an existing view; it is not another camera. Clips and marks are released on closing the review. Record links and timestamps in notes if needed.
- Record **Your call** independently from the editorial decision. Use **Animation check** to assess the draft against the source without overwriting either. Filter by **Draft · Not checked** to resume. A shortlist or a positive animation check is not approval to publish.

Decisions and notes are local to that browser and file or origin. **Export review** saves a private JSON backup, including calls hidden by filters. **Import review** restores matching revisions after confirmation. The original review format is supported. A changed incident or scored reconstruction needs fresh review. A changed tactical sequence or rendering rig invalidates only its animation check. Supplemental video links do not reset decisions. Neither approval nor export changes the game. Keep the generated HTML and review exports out of the public build and Git.

### Private reviewer hosting (optional)

Use the separate `armchair-var-review` Worker, **not** the game Worker, a public `/admin` page, static assets or a shared Vite server. `wrangler deploy --dry-run --config wrangler.review.jsonc` rebuilds the full reviewer and packages it as a text module. This does not deploy it.

1. Before binding the domain, configure a [Cloudflare Access](https://developers.cloudflare.com/workers/configuration/cloudflare-access/) self-hosted application covering the **entire** `review.armchairvar.com` hostname. Allow only the owner's verified email. No bypass policies. Keep previews and `workers.dev` disabled.
2. Configure `REVIEW_AUD` (that application's audience) and `REVIEWER_EMAIL` (the single permitted address) as secrets on the reviewer Worker only. No credentials in the repo or browser. The Worker checks the platform's authenticated context and denies missing or mismatched identity. Do not enable Static Assets on this Worker: its router does not forward `ctx.access`.
3. Obtain explicit release approval before provisioning, changing DNS or running a real deploy. Verify signed-out and wrong-account requests cannot retrieve HTML, that the owner can open `/`, and that direct file paths fail. The reviewer submits neither notes nor media; browser-local data does not sync. Export before moving from the file to the hosted site.

## Hosting

Serve **only `dist/`** at the domain root over HTTPS. Do not serve this checkout, `public/`, a Vite development server, or old `.vercel/output` files. All builds exclude the demo. `release.ts` checks the output and adds licences, Cloudflare `_headers` and an original social card. The default `wrangler.jsonc` uses static assets without a Worker script. On other hosts configure equivalent headers explicitly.

For a local packaging check, use a placeholder. For a real release, substitute the approved public HTTPS origin (no path, credentials or query). The origin is used in absolute X/Open Graph image tags. The normal development build can omit it; `build:release` cannot.

```sh
VITE_SITE_URL=https://game.example.org VITE_ROOM_ENABLED=false npm run build:release
npx wrangler@4.173.1 deploy --dry-run --config wrangler.jsonc
```

Run `npm ci`, `npm audit --audit-level=high` and `npm run typecheck`, then package and dry-run both variants before publishing. Never ship a build containing the example origin. Confirm the Cloudflare account, Worker name, public domain and [launch checklist](LAUNCH.md) before any deployment. Both configs target the **same** Worker name and are alternatives, not consecutive deployments.

### Match stills in the public game

All 82 calls have a publisher page. The default release uses those links alone. To include photos, stage each JPEG separately in `assets/match-stills/<incident-id>.jpg` and record its SHA-256 digest in `assets/stills.sha256.json`. Keep the JPEGs backed up outside Git. The release checks the digest, file signature and 300,000-byte size limit. The manifest identifies files only. Check interactive reuse rights and keep permissions separately.

For the live room, package the staged photos with the following command.

```sh
VITE_SITE_URL=https://armchairvar.com VITE_ROOM_ENABLED=true PUBLISH_MATCH_STILLS=true npm run build:release
npx wrangler@4.173.1 deploy --dry-run --config wrangler.room.jsonc
```

Use the room config for deployment. After a call or timeout, players can open the still and tap any point to zoom. The optional `focus` tuple in `src/game/stills.ts` supplies a button label and the detail’s horizontal and vertical position as percentages of the image. Context labels distinguish build-up, finish and aftermath images. The source link and any available event link open on the publisher’s site. The scorecard and social preview use original artwork. To withdraw an image, remove its digest entry and rebuild and redeploy. To withdraw all photos, omit `PUBLISH_MATCH_STILLS`. Check that the old URL is unavailable and purge cached copies as needed. Browser caches may retain a still for an hour. The private reviewer is packaged separately.

## Global leaderboard and optional crowd tally

Leave `VITE_ROOM_ENABLED` unset or `false` for static play. Remove obsolete `VITE_ROOM_URL` and `VITE_ROOM_PUBLISHABLE_KEY`. The room build uses one private SQLite-backed `MatchdayStore` Durable Object in the Cloudflare Worker. Both approved hosts share the same standings, with separate host-only cookies. The browser never connects directly to storage. No Supabase keys, projects, SQL files or hackathon migrations are used for this release.

1. Verify `ROOM_ORIGINS` in `wrangler.room.jsonc` (space-separated HTTPS origins, no trailing slashes), the Worker name, account, existing routes, and the storage namespace. Use a separate Worker for staging. `worker/store.ts` creates the private tables on first use.
2. Provision `ROOM_SIGNING_KEY` as a Worker secret using at least 32 random bytes encoded as a string. On the first deployment supply it atomically with Wrangler’s `--secrets-file` using a protected temporary JSON file. Do not rotate on routine deployments or put it in `VITE_*`, the frontend build, a committed file or chat.
3. Pair the room build with `wrangler.room.jsonc`. A standalone Vite preview has no API. For local testing use `wrangler dev --local --config wrangler.room.jsonc --local-protocol https --ip 127.0.0.1 --port 4490 --var ROOM_ORIGINS:https://127.0.0.1:4490` with a separate local signing key in `.dev.vars`. Local storage is isolated from production.

```sh
VITE_SITE_URL=https://game.example.org VITE_ROOM_ENABLED=true npm run build:release
npx wrangler@4.173.1 deploy --dry-run --config wrangler.room.jsonc
```

Voting is opt-in per visit. After an on-time call the game posts to `/api/calls`. Without a valid signed ID, the Worker issues a 30-day `Secure`, `HttpOnly`, `SameSite=Strict` cookie and responds `428` without writing. One retry confirms cookie support. The Worker accepts up to 512 bytes of same-origin JSON and validates the ballot version, drill, line, answer, club and source. No IP addresses are stored by the game. Rate limits are per location: 10 new sessions per IP and 60 requests per signed browser (or per IP for anonymous reads) per minute. They deter bursts, not coordinated voting. Shared networks can hit the session limit.

Solo players and timeouts fetch a read-only snapshot with `GET /api/calls?drill=<id>` after the decision. This sends no choice or club and creates no cookie. Practice makes no crowd requests. The first vote from each browser counts. Tactical reviews use a new `v2:` key so earlier predictions about the match outcome stay separate. The five unchanged line questions retain their votes.

The tally returns counts in question choice order and excludes the current browser’s vote. The result shows the leading choice, its share and count, or an explicit tie or empty state. Each club breakdown and the median line need five other votes. Only a line challenge accepts a line or returns a median. Other votes send a null line, stored as −1. Failed requests leave scoring playable. The snapshot measures participating browsers, which may include several devices per person.

The club dialog can stop sharing or remove votes linked to the current cookie via `DELETE /api/calls`. Losing the cookie or rotating the signing key loses that link. Votes leave the tally after 30 days; a daily Worker cron at 03:20 UTC deletes expired rows. Monitor the job, restrict access to backups and review providers’ own log retention separately.

### Global standings

Posting is independent of voting. `GET /api/leaderboard` reads the top ten plus the caller’s own rank, if posted, without issuing a cookie. On **Post score** at full time, `POST /api/leaderboard` uses a separate signed 30-day cookie and the same one-retry handshake. It accepts up to 1,024 bytes: the scoring version and five ordered IDs, decisions, lines and elapsed milliseconds. The Worker checks the mix, five distinct active IDs, decision types, valid lines and timeouts, then scores each call again. Version 5 starts separate global standings for editor-scored runs. Older entries expire on their existing schedule. The standings key uses the full sorted pool and scoring version, not the order drawn. Adding or withdrawing a call starts a new board; shuffling does not. No names, contacts or club choices are sent to this endpoint.

The database keeps one best posted run per cookie and set with an opaque ref code, aggregate points, correct count, time and write timestamp. Exact ties favour the earlier entry. `DELETE /api/leaderboard` removes scores associated with the current leaderboard cookie without touching votes. Scores disappear after 30 days and the existing daily cleanup removes expired rows. Deleting cookies loses access to earlier scores. The Worker does not independently measure time or prove human play: this is a casual leaderboard, not suitable for prizes.

## Funnel metrics

Only the room build counts. `POST /api/events` writes one anonymous step to the `armchair_var_events` [Workers Analytics Engine](https://developers.cloudflare.com/analytics/analytics-engine/) dataset. Steps are landings, the first-run guide, timed and practice starts, each timed call, finishes, replays, shares and leaderboard opens or posts. `src/game/metrics.ts` fixes each step's details and value range. A step can name only a public incident ID. The request sends no cookie and the Worker sets none. It stores no IP address, user agent, browser ID, call or line. The Worker adds the two-letter country from Cloudflare. Browsers sending Global Privacy Control or Do Not Track send nothing. Failed requests never affect play. Body limit 256 bytes, same-origin only, 300 per IP per minute (`METRIC_LIMIT`).

| Blob 1 · step | Blob 2 · detail | Double 1 · value |
| --- | --- | --- |
| `landing` | `home`, `incident`, `challenge` | 1 if the link carried a challenger score |
| `guide` | `shown` | 0 |
| `start` / `finish` | `timed`, `challenge`, `practice` | finish: points for timed runs |
| `call` | `answered`, `timeout` | call position 1–5 |
| `replay` | `shuffle`, `missed` | 0 |
| `share` | `result`, `x`, `native`, `copy`, `png` | 1 full time, 2 header dialog |
| `board` | `open`, `post` | 0 |

Blob 3 is the link source (`direct`, `x`, `share`), blob 4 the incident ID or empty, blob 5 the country. A `challenge` run is a timed run of exactly the five calls in the shared link that opened the page. `x` and `native` shares count the button press. `result`, `copy` and `png` count a completed copy or save. The dataset is created on first write and keeps data for three months.

```sh
CLOUDFLARE_ACCOUNT_ID=… CLOUDFLARE_API_TOKEN=… npm run metrics -- 7
```

The token needs Account Analytics Read only. The report shows the funnel, drop-off and timeouts by call position, shares by channel, the challenge loop, top landing incidents, the hardest calls, countries and daily totals. Counts are steps, not people. One visitor can land twice or play several runs. Analytics Engine samples at high volume, so the script sums `_sample_interval`.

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
