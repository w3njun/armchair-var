# Armchair VAR · launch review, 15 December 2026

**82 playable incidents with optional publisher stills.** This repository review cannot establish permission to reuse the photos, graphics or broadcast frames. No independent evidence of public game licences was found. Confirm rights with the relevant publishers or rights holders. The game can also run with links alone.

## What needs clearing

| Surface | Finding | Before distribution |
| --- | --- | --- |
| `public/samples/` | Eleven match stills: `scenario-{1,2,3,4,5,6,7,12,13,16}.jpg` and `el-clasico-offside.jpg`. Several show broadcaster graphics, score bugs or watermarks. No matching grants found in the checkout. | Do not ship or post. Establish the actual source and rights holder per frame. A crop, line overlay, attribution or non-affiliation notice is not a licence. |
| `bank/private/stills/` | Local reference images for checking reconstructions. Publisher links and credits do not establish reuse rights. | Keep these files off hosted pages, including the private Worker. Obtain and record permission covering interactive use before publishing a frame. Check social sharing rights separately. |
| `assets/match-stills/` | Separately staged JPEGs. A still can be copyrighted. Neither the shortlist nor the SHA-256 manifest establishes a licence. | Check each grant and expiry. Follow the [packaging and withdrawal steps](README.md#match-stills-in-the-public-game). Keep the photos out of Git and social cards. |
| `public/brand/armchair-var-thumbnail.png` | Old social image combines branding with player photography. Link previews can redistribute it even when no one plays. | Replaced in the pilot with an original 1200×630 tactical illustration, `assets/offside-v1.png`. Verify cached previews on the selected domain. |
| `public/art/`, old logo and referee personas | Provenance not established. Referee caricatures and allegations raise separate likeness, reputation and implied-endorsement concerns. | Held out of the pilot. Keep original art records and review marks and persona copy before restoring. Do not present handmade calibrations as official. |
| Demo uploads | The first migration creates public `var-frames` read/insert access; the old `var-ruling` function has JWT checks off in `supabase/config.toml`. It can send user material for paid processing. | If deployed, separately restrict the bucket and policies, review old objects and public rows, and retire or restrict the function. Do not delete evidence or user files without a retention decision. Hiding the UI does not secure an existing endpoint. |
| Current candidate | Original canvas replays with anonymous figures, a procedural stadium and two offside views or three incident cameras. Fictional SVG practice runs, synthetic whistle, original text-only reactions, and local Barlow Condensed with its OFL licence. An opt-in release flag adds stills after a decision. No match video, commentator recordings or tracking feeds are packaged. | Verify the deployed asset list. Check the product name and any future branding separately for trademark conflicts in target markets. |

The build exclusion is not a takedown. Check repository visibility and history, raw file links, cached previews, earlier Vercel deployments and any storage URLs before promotion. If a rights issue is reported, stop serving the affected material across all surfaces, retain the claim and permission record privately, and route disputes to counsel. Do not enable user uploads without permission terms, review before publication, a reachable complaints channel and a removal process.

Singapore's IPOS describes protected photos, films and broadcasts, and a fact-dependent fair-use analysis. A game whose main attraction is a copied match frame should not rely on a blanket sports, fan, educational or parody exemption. Check the laws of the intended markets too. Review the specific coverage for interactive use, alteration, commercial use, social promotion, user-generated cards, geography, duration and attribution. A league logo grant is not footage permission.

Primary references: [IPOS copyright scope](https://www.ipos.gov.sg/about-ip/copyright/introduction-copyright/), [IPOS licensing and exceptions](https://www.ipos.gov.sg/about-ip/copyright/ownership-and-commercialisation/), [Premier League logo conditions](https://logo.premierleague.com/), [IFAB Law 11](https://www.theifab.com/laws/latest/offside/).

## Replay provenance and limitations

The match reports establish the incident and outcome, not the exact position of any player. The wide views for Spurs–Liverpool, Arsenal–United and Everton–Liverpool use estimates from visible pitch markings (halfway line, centre circle or penalty area). The Spurs reference is a wider build-up view. The other two matches and the secondary cameras use illustrative framing. None is a measured replay of a broadcaster's camera path. The three-dimensional pitch, runs, ball motion and kit colours are authored for the game. Never describe the line as an official VAR measurement.

Animation is not a method of clearing copyright. Keep reference material separate from the release: no frame textures, extracted player cutouts, traced sequences, logos, commentary or broadcast overlays. Obtain rights review before using any supplied frames or adapting footage. For QA, check that the ball is in the wide shot at release, that both angles show the runner and relevant defender, and that switching views preserves the line, clock and score.

## Vetting 100 controversial decisions

**The working register includes 101 candidates from 97 matches in `bank/incidents.tsv`.** The mixed game combines five offside line challenges and all 77 shortlisted tactical reviews. The remaining 19 incidents are research only. The TSV retains the original editorial statuses and offside answers to preserve saved reviews. The additional game questions and answers live in `src/game/decisions.ts`. Score each question against the saved editorial call, including Inconclusive. Verify the final match ruling and any later assessment independently. Show those details and the crowd vote only after the call. Check sources and the rules at the time independently before promotion. Keep review notes, screenshots and contracts private.

Run `npm run bank:review` and open `bank/review.local.html` in a browser. The private list includes stills that may show the answer. Use the challenge for blind tests. Never host either generated `*.local.html` file. The Worker imports only the separately generated `review.hosted.html`. For a contact decision, check normal-speed context and a separate close or reverse angle before deciding. Distinguish the [point of contact from intensity](https://www.theifab.com/laws/latest/video-assistant-referee-var-protocol/). If the source lacks the decisive frame, choose **Inconclusive** rather than treating the match result as proof. The Gyökeres entry pairs [the match report](https://www.premierleague.com/en/news/4772129) with [the later panel assessment](https://www.skysports.com/football/news/13621840/man-city-should-have-been-awarded-penalty-vs-arsenal-after-viktor-gyokeres-handball-rules-key-match-incidents-panel). The editor’s answer is **Handball offence**. The referee gave **No penalty**. The later panel review is additional context.

Use **Draft animations** to review the sequences in `src/tactics/plays.ts` and its incident groups. Zero is the inspection moment, not a match timestamp. Positions are in metres along the attack, across the pitch and above it. The three numbered cameras share one ball path and actor motion. Use **Actual event** to check both sides of zero against the publisher's source. Check the wide view and **Show full play** before isolating contact. Use **Ball outline** to see the limbs underneath.

Check the fixture-specific colours in `src/tactics/kits.ts` and the supporting runs in `src/tactics/shape.ts` against the match, including away strips, keepers, corner takers and any player affecting the line. These placements are estimates, not tracking data. `npm run bank` checks team names, spacing, contact reach, camera framing and whether isolation changes the offside line. It cannot verify the historical arrangement, a disputed path, sound or intent. Mark **Insufficient evidence** rather than clearing a scene from a guessed detail. Links are not licences to copy, trace, embed or republish the material.

After verifying a positional offside, remove its tactical sequence, author a complete `MatchChallenge` in `bank/drafts.ts`, set the TSV status to `preview` and fill in `gameAnswer`. Regenerate the reviewer to test the scored draft. Do not substitute the animation check for game or rights approval. Export decisions privately. The reviewer never writes to the roster or to production. The [protected hosting option](README.md#private-reviewer-hosting-optional) does not make tracked files or Git history private. Keep unlicensed footage, grants, editorial notes and confidential drafts outside the public repository.

Additional checks for the named passes: [Salah to Díaz, 34′](https://www.espn.com/soccer/commentary/_/gameId/671100/liverpool-tottenham-hotspur), [Casemiro to Garnacho](https://www.espn.com/soccer/commentary/_/gameId/671065/manchester-united-arsenal), [Thiago to Mané](https://www.espn.com/soccer/commentary/_/gameId/578616/liverpool-everton), [Saka to Aubameyang](https://www.theguardian.com/football/2019/sep/30/manchester-united-arsenal-premier-league). The [Coventry event log](https://www.espn.com/soccer/commentary/_/gameId/700836/manchester-united-coventry-city) identifies Wright as the player flagged; the question does not assume the identity of his passer. The [Paris match log](https://www.espn.com/soccer/commentary/_/gameId/530629/manchester-united-paris-saint-germain) identifies Dalot as the shooter for the Kimpembe entry.

Use names only for factual written context. Locations, angles, spacing and movement are illustrative. Mikel Deano’s lines are original, explicitly labelled satire, not quotes, audio or statements by an official. Check the persona, player references and lack of implied endorsement as part of rights review.

Copy this record for each candidate:

```text
ID / version / status: AV-001 / 1 / candidate
Fixture, date, competition, minute and precise question:
Primary factual sources, timestamps and independent cross-check:
Original on-field call / later decision / correction, if any:
Law edition and section, freeze moment, relevant players and ball:
Mode: scored, or opinion only (never score ambiguity as fact)
Independent depiction and creator, or licensed asset and grant reference:
Game, edits, commercial, social, territory, attribution, expiry:
Answer, rationale in our own words, blind title, spoiler check:
Football reviewer / date; rights reviewer / date; mobile QA / date:
Public slug, publication date, expiry review and withdrawal contact:
```

1. **Candidate → fact-checked.** Record the question separately from the outcome. Confirm the rules in force at the time. A post-match correction and the original ruling may differ. Park disputed frames or missing evidence.
2. **Fact-checked → rights reviewed.** Prefer an independently authored tactical interpretation from verified facts. Do not trace the broadcast, copy commentary or import proprietary tracking data without permission. Document what the graphics simplify. A rights reviewer must sign off or hold the record.
3. **Rights reviewed → play-tested.** Have another person solve it blind on a phone. For a positional pass, verify direction, first contact, ball, second-last opponent, runner and active involvement. Check that every question offers the editor’s saved choice and that the score uses it even when the referee disagreed. Treat reconstructed positions as illustrative.
4. **Approved → published.** Verify the five offside records in `matchday` and the 77 editorial answers and historical rulings in `src/game/decisions.ts` before release. Only the selected tactical scenes belong in `src/tactics/plays.ts`. Run `npm test`, `npm run bank` and the release checks before deploying the frontend and Worker together. Each five-call set contains one offside line challenge, one offside ruling, one card, one non-offside goal check and one penalty from five different fixtures. Maintain enough incidents to play two runs without repeats. A roster or scoring version change creates a new standings pool. Version changed questions separately to keep historical votes distinct.

## Hosting and X pilot

- Cloudflare [static asset billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) lists free static requests and no separate asset storage charge. Only the optional room needs Worker compute and a database. Domains, licences and old services are separate. Check actual bills before claiming savings.
- Verify [the room build](README.md#global-leaderboard-and-optional-crowd-tally) on isolated storage. The private SQLite [Durable Object](https://developers.cloudflare.com/durable-objects/platform/pricing/) and Worker have separate quotas. Review privacy notices, contact details, consent, hosting regions, provider retention and quotas. [Rate limits](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) are local and approximate. New devices, deleted cookies or a new session can vote again. Do not claim fanbase bias or run prize competitions from these counts.
- First X post: **“Coventry at Wembley. 3–3. Would you have given the goal? Draw the line, then make four more calls.”** Append `/?incident=coventry-united-2024&via=x` to the approved origin. Use the no-spoiler QR scorecard as an optional attachment. Calls tagged `via=x` or `via=share` measure tagged first votes, not confirmed posts or unique visitors. For follow-up posts, play a run first and post the full-time **Copy result** text. It carries a result grid and a `vs` link, so readers land on **Beat N pts** for the same five calls.
- Review after two matchdays with `npm run metrics -- 14` ([funnel metrics](README.md#funnel-metrics)). It counts anonymous steps: landings by source and incident, starts, each call, finishes, shares by channel and challenge-link runs. These are step counts, not unique visitors, and opted-out browsers are missing. Compare first votes per incident and repeat browser IDs across dates in the private SQLite snapshot as before. Separate X analytics from voting and funnel data. Report sample sizes and avoid percentages for tiny groups. Fix the largest drop first.

## Release gates

- [ ] Confirm the Cloudflare account, hostname and Worker name. Record the current deployment/version, prior verified **pilot** build and rollback owner. Do not restore the unreviewed demo for rollback. Get approval before changing production, DNS, billing or storage.
- [ ] Use the real origin for `npm run build:release`. Verify `/`, `/?incident=coventry-united-2024&via=x`, `/licences.txt`, the absolute social image and a QR destination on the staging host. Confirm `no-cache` for the shell and `immutable` for hashed assets. Verify the selected stills against the digest manifest and check the one-hour cache policy. Ensure private files, legacy samples, thumbnails, art and the calibration endpoint are unavailable. Review old deployments and repository history separately.
- [ ] On iOS Safari, Android Chrome and X’s in-app browser, try a cold load on a slow network, portrait/landscape, a drag, a nudge, an expired call, interruptions, reduced motion, replaying missed calls and saving/sharing a card. Check keyboard focus, screen-reader labels and the no-JavaScript recovery link. Validate the link preview before publishing a post.
- [ ] Verify both exact origins, the Worker signing secret, cookie handshake, first-call deduplication, self-exclusion, deletion and 30-day cleanup. Check that denied cookies or an outage never block the verdict or final score. Monitor 429/5xx responses, cron failures and usage without logging bodies, secrets or cookies.
- [ ] Verify `POST /api/events` returns 204 for a same-origin step, sets no cookie, rejects cross-origin requests (403), extra fields (400) and GET (405). Confirm `npm run metrics -- 1` shows the smoke-test landing within a few minutes.
- [ ] Verify that `MatchdayStore` has no public SQL endpoint, public standings omit browser IDs, and posting requires separate consent from voting. Check best-only updates, deletion, expiry and the independent cookie. Bump `scoringVersion` when changing the points formula.
- [ ] After cutover, repeat the smoke checks before sending traffic. On a bad release, return to a previously checked compatible pilot version. For a room outage, disable sharing with a static frontend and block API writes while keeping the Durable Object export, binding and cleanup schedule. Do not delete its namespace or roll back across the first storage deployment. For an exposed credential, revoke it, review access and rotate it before restoring service.

## Owner-only pilot metrics

Use only on an authorised private SQLite snapshot, not via a new public RPC. These counts cover consenting, retained browser sessions only. A returning browser has first votes on different Singapore dates, not necessarily different matchdays. The static build collects none of this.

```sql
with retained as (
  select browser_id, source, date(created_at / 1000, 'unixepoch', '+8 hours') as day
  from calls where created_at > unixepoch('now', '-30 days') * 1000
), first_seen as (
  select browser_id, min(day) as first_day from retained group by browser_id
)
select day, count(*) as first_votes,
  count(*) filter (where source = 'x') as tagged_x_votes,
  count(*) filter (where source = 'share') as tagged_share_votes,
  count(distinct browser_id) as voting_browsers,
  count(distinct browser_id) filter (where first_day < day) as returning_browsers
from retained join first_seen using (browser_id)
group by day order by day desc;
```
