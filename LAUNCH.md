# Armchair VAR · launch review, 14 December 2026

**Release candidate: five animated match reconstructions. Keep broadcast material out.** This is a repository and source review, not a legal opinion or a finding of infringement. The historical set still needs editorial and rights sign-off before public release.

## What needs clearing

| Surface | Finding | Before distribution |
| --- | --- | --- |
| `public/samples/` | Eleven match stills: `scenario-{1,2,3,4,5,6,7,12,13,16}.jpg` and `el-clasico-offside.jpg`. Several show broadcaster graphics, score bugs or watermarks. No matching grants found in the checkout. | Do not ship or post. Establish the actual source and rights holder per frame. A crop, line overlay, attribution or non-affiliation notice is not a licence. |
| `public/brand/armchair-var-thumbnail.png` | Old social image combines branding with player photography. Link previews can redistribute it even when no one plays. | Replaced in the pilot with an original 1200×630 tactical illustration, `assets/offside-v1.png`. Verify cached previews on the selected domain. |
| `public/art/`, old logo and referee personas | Provenance not established. Referee caricatures and allegations raise separate likeness, reputation and implied-endorsement concerns. | Held out of the pilot. Keep original art records and review marks and persona copy before restoring. Do not present handmade calibrations as official. |
| Demo uploads | The first migration creates public `var-frames` read/insert access; the old `var-ruling` function has JWT checks off in `supabase/config.toml`. It can send user material for paid processing. | If deployed, separately restrict the bucket and policies, review old objects and public rows, and retire or restrict the function. Do not delete evidence or user files without a retention decision. Hiding the UI does not secure an existing endpoint. |
| Current candidate | Original canvas replays with anonymous figures, a procedural stadium and two virtual cameras per incident. Fictional SVG practice runs, synthetic whistle, original text-only reactions, and local Barlow Condensed with its OFL licence. No match media, commentator recordings or tracking feeds in the build. | Verify the deployed asset list. Check the product name and any future branding separately for trademark conflicts in target markets. |

The build exclusion is not a takedown. Check repository visibility and history, raw file links, cached previews, earlier Vercel deployments and any storage URLs before promotion. If a rights issue is reported, stop serving the affected material across all surfaces, retain the claim and permission record privately, and route disputes to counsel. Do not enable user uploads without permission terms, review before publication, a reachable complaints channel and a removal process.

Singapore's IPOS describes protected photos, films and broadcasts, and a fact-dependent fair-use analysis. A game whose main attraction is a copied match frame should not rely on a blanket sports, fan, educational or parody exemption. Check the laws of the intended markets too. Review the specific coverage for interactive use, alteration, commercial use, social promotion, user-generated cards, geography, duration and attribution. A league logo grant is not footage permission.

Primary references: [IPOS copyright scope](https://www.ipos.gov.sg/about-ip/copyright/introduction-copyright/), [IPOS licensing and exceptions](https://www.ipos.gov.sg/about-ip/copyright/ownership-and-commercialisation/), [Premier League logo conditions](https://logo.premierleague.com/), [IFAB Law 11](https://www.theifab.com/laws/latest/offside/).

## Replay provenance and limitations

The match reports establish the incident and outcome, not the exact position of any player. The wide views for Spurs–Liverpool, Arsenal–United and Everton–Liverpool use estimates from visible pitch markings (halfway line, centre circle or penalty area). The Spurs reference is a wider build-up view. The other two matches and the secondary cameras use illustrative framing. None is a measured replay of a broadcaster's camera path. The three-dimensional pitch, runs, ball motion and kit colours are authored for the game. Never describe the line as an official VAR measurement.

Animation is not a method of clearing copyright. Keep reference material separate from the release: no frame textures, extracted player cutouts, traced sequences, logos, commentary or broadcast overlays. Obtain rights review before using any supplied frames or adapting footage. For QA, check that the ball is in the wide shot at release, that both angles show the runner and relevant defender, and that switching views preserves the line, clock and score.

## Vetting 100 controversial decisions

**Working register: 100 candidates from 96 matches in `bank/incidents.tsv`.** Five have local preview reconstructions. The other 95 are for research only. Six fictional drills are not counted. `status` describes implementation, not editorial or rights approval. `matchRuling` is the historical outcome (including any in-match review); `laterReview` records separately noted corrections, commentary or disputes. A dash means not recorded, not proof that no later review occurred. Only preview entries have `gameAnswer`, which scores the illustrative geometry, not the referee or the crowd. Check the cited sources and the rules at the time independently before promotion. Count distinct decisions, not alternate camera angles. Keep review notes, screenshots and contracts private and outside the build.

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
3. **Rights reviewed → play-tested.** Have another person solve it blind on a phone. For a positional pass, verify direction, first contact, ball, second-last opponent, runner and active involvement. This engine cannot adjudicate handball, interference, deflections or foul severity. Keep those out of the scored bank.
4. **Approved → published.** Keep exactly five approved incidents in `matchday` in `src/game/challenges.ts` per release. A shared incident rotates that set. `drills` is for fictional warm-ups only. The Worker validates votes against `matchday`. Give materially changed incidents new slugs to avoid mixing votes and records. Keep a withdrawal path for each slug and its share assets.

## Hosting and X pilot

- Cloudflare [static asset billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) lists free static requests and no separate asset storage charge. Only the optional room needs Worker compute and a database. Domains, licences and old services are separate. Check actual bills before claiming savings.
- Verify [the room build](README.md#global-leaderboard-and-optional-crowd-tally) on isolated storage. The private SQLite [Durable Object](https://developers.cloudflare.com/durable-objects/platform/pricing/) and Worker have separate quotas. Review privacy notices, contact details, consent, hosting regions, provider retention and quotas. [Rate limits](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) are local and approximate. New devices, deleted cookies or a new session can vote again. Do not claim fanbase bias or run prize competitions from these counts.
- First X post: **“Coventry at Wembley. 3–3. Would you have given the goal? Draw the line, then make four more calls.”** Append `/?incident=coventry-united-2024&via=x` to the approved origin. Use the no-spoiler QR scorecard as an optional attachment. Calls tagged `via=x` or `via=share` measure tagged first votes, not confirmed posts or unique visitors.
- Review after two matchdays. Compare first votes per incident, clicks from X, and repeat browser IDs across different dates. The votes table stores only the first call per drill. Optional leaderboard posts use separate IDs and are not a count of completed games. Same-drill replays, abandoned starts, visitors and completed shares are **not** measured. Separate X analytics from voting data. Report sample sizes and avoid percentages for tiny groups.

## Release gates

- [ ] Confirm the Cloudflare account, hostname and Worker name. Record the current deployment/version, prior verified **pilot** build and rollback owner. Do not restore the unreviewed demo for rollback. Get approval before changing production, DNS, billing or storage.
- [ ] Use the real origin for `npm run build:release`. Verify `/`, `/?incident=coventry-united-2024&via=x`, `/licences.txt`, the absolute social image and a QR destination on the staging host. Confirm `no-cache` for the shell and `immutable` for hashed assets. Ensure old stills, thumbnails, art and the calibration endpoint are unavailable. Review old deployments and repository history separately.
- [ ] On iOS Safari, Android Chrome and X’s in-app browser, try a cold load on a slow network, portrait/landscape, a drag, a nudge, an expired call, interruptions, reduced motion, replaying missed calls and saving/sharing a card. Check keyboard focus, screen-reader labels and the no-JavaScript recovery link. Validate the link preview before publishing a post.
- [ ] Verify both exact origins, the Worker signing secret, cookie handshake, first-call deduplication, self-exclusion, deletion and 30-day cleanup. Check that denied cookies or an outage never block the verdict or final score. Monitor 429/5xx responses, cron failures and usage without logging bodies, secrets or cookies.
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
