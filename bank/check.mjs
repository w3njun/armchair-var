import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { cameraView, FRAME_HEIGHT, FRAME_WIDTH } from '../src/game/camera.ts';
import { answerFor, choicesFor, matchday, mix, reference, roster, RUN_LENGTH } from '../src/game/challenges.ts';
import { reviews } from '../src/game/decisions.ts';
import { gameScene, plays } from '../src/tactics/plays.ts';
import { markerAt, passMarkers } from '../src/game/pose.ts';
import { matchStills } from '../src/game/stills.ts';
import { drafts } from './drafts.ts';
import { evidence } from './evidence.ts';
import { gameKits as uniforms } from '../src/tactics/kits.ts';
import { leadingEdge, skeleton } from '../src/tactics/rig.ts';
import { ballRadius, camera, flight, lead, position, tail } from '../src/tactics/scene.ts';
import { gameShapes as shapes, isOverview } from '../src/tactics/shape.ts';
const sequences = Object.fromEntries(Object.keys(plays).map(id => [id, gameScene(id)]));

const fields = ['id', 'status', 'competition', 'date', 'fixture', 'kind', 'players', 'question', 'matchRuling', 'laterReview', 'gameAnswer', 'source'];
const competitions = ['Premier League', 'La Liga', 'Champions League', 'World Cup', 'Euros', 'FA Cup'];
const kinds = ['offside', 'interference', 'penalty', 'handball', 'goal-line', 'boundary', 'card', 'foul', 'restart'];
const file = readFileSync(new URL('./incidents.tsv', import.meta.url), 'utf8');
const [header, ...rows] = file.trimEnd().split(/\r?\n/);
assert.equal(header, fields.join('\t'), 'Unexpected incident columns');

const ids = new Set();
const questions = new Set();
const events = new Set();
const fixtures = new Set();
const replays = [...matchday, ...drafts];
assert.equal(new Set(replays.map(item => item.id)).size, replays.length, 'Duplicate replay ID');
const rig = createHash('sha256');
for (const path of ['../src/tactics/draw.ts', '../src/tactics/scene.ts', '../src/tactics/rig.ts']) rig.update(readFileSync(new URL(path, import.meta.url)));
const rigHash = rig.digest('hex');
const movedRenderer = 'f6d58a516c85f198290c436e3cbbff4927f7d8770a0be6b2ecb40214ae9b4066';
const originalRenderer = '7b2e2cdd9e1f21e497b2c52e654afdc4e9c2a86fce89cf295de68be6d50725fe';
const rigRevision = rigHash === movedRenderer ? originalRenderer : rigHash;
const draftIds = Object.keys(sequences).sort();
assert.deepEqual(Object.keys(uniforms).sort(), draftIds, 'Each tactical draft needs match kits');
assert.deepEqual(Object.keys(shapes).sort(), draftIds, 'Each tactical draft needs a formation');

const visible = ([left, top]) => left > 12 && left < FRAME_WIDTH - 12 && top > 12 && top < FRAME_HEIGHT - 12;
const distance = (first, second) => Math.hypot(...first.map((value, index) => value - second[index]));

function checkTeams({ id, fixture }, { kits, actors, support, goal }) {
  assert.deepEqual([kits.attack.name, kits.defence.name].sort(), fixture.split(' v ').sort(), `Wrong teams: ${id}`);
  for (const { shirt, shorts, socks, sleeves, stripe } of Object.values(kits)) {
    assert([shirt, shorts, socks, sleeves ?? shirt, stripe ?? shirt].every(colour => /^#[\da-f]{6}$/i.test(colour)), `Invalid kit: ${id}`);
  }
  assert(![kits.attack.shirt, kits.defence.shirt].includes(kits.keeper.shirt), `Keeper kit clashes with outfield: ${id}`);
  const people = [...actors, ...support];
  for (const team of ['attack', 'defence', 'keeper']) {
    assert(people.filter(person => person.team === team).length <= (team === 'keeper' ? 1 : 10), `Too many ${team} players: ${id}`);
  }
  for (const person of support) {
    for (const [along, across] of [person.start, person.mark, person.end]) {
      assert(along <= goal[0] && along >= goal[0] - 105 && Math.abs(across - goal[1]) <= 34, `Supporting run outside pitch: ${id}`);
    }
  }
}

function checkMotion(id, scene, people) {
  const overhead = isOverview(scene) && camera(scene, 2, 0);
  for (let tick = -lead * 25; tick <= tail * 25; tick++) {
    const time = tick / 25;
    const ball = flight(scene.ball, time);
    if (ball) {
      assert(ball[2] >= ballRadius - 1e-6, `Ball below pitch: ${id} at ${time}s`);
      assert(visible(camera(scene, 0, time).screen(ball).point), `Ball outside wide shot: ${id} at ${time}s`);
    }
    const positions = people.map(person => position(person, time));
    if (overhead) {
      assert(positions.every(point => visible(overhead.screen([...point, 1]).point)), `Runner outside overhead: ${id} at ${time}s`);
      if (ball) assert(visible(overhead.screen(ball).point), `Ball outside overhead: ${id} at ${time}s`);
    }
    for (let index = 1; index < positions.length; index++) {
      // Challenges can involve close contact. Extras should keep clear throughout.
      const separation = index < scene.actors.length ? .32 : .36;
      for (let other = 0; other < index; other++) {
        assert(distance(positions[index], positions[other]) >= separation, `Overlapping runs: ${id} at ${time}s (${index}, ${other})`);
      }
    }
    for (const person of scene.actors) {
      for (const { sleeve, elbow, hand, thigh, knee, heel } of skeleton(person, time).limbs) {
        assert(Math.max(distance(sleeve, elbow), distance(elbow, hand)) <= .42, `Overextended arm: ${id} at ${time}s`);
        assert(Math.max(distance(thigh, knee), distance(knee, heel)) <= .54, `Overextended leg: ${id} at ${time}s`);
        assert(Math.min(hand[2], elbow[2], knee[2], heel[2]) >= 0, `Limb below pitch: ${id} at ${time}s`);
      }
    }
  }
}

function checkScene(record, scene) {
  const { id, status, kind } = record;
  assert.equal(status, 'research', `Remove tactical draft before making a scored replay: ${id}`);
  assert.equal(kind, scene.kind, `Wrong draft type: ${id}`);
  assert.equal(new Set(scene.shots.map(([label]) => label)).size, 3, `Missing camera: ${id}`);
  assert.equal(new Set(scene.shots.map(([, yaw, elevation]) => `${yaw}/${elevation}`)).size, 3, `Repeated viewpoint: ${id}`);
  assert(scene.actors.length >= 2 && scene.cue && scene.moment, `Incomplete draft: ${id}`);
  checkTeams(record, scene);
  const people = [...scene.actors, ...scene.support];
  if (kind === 'offside') {
    const defenders = people.filter(person => ['keeper', 'defence'].includes(person.team))
      .sort((first, second) => leadingEdge(second)[0] - leadingEdge(first)[0]);
    assert(scene.actors[0].team === 'attack' && defenders.length >= 2, `Incomplete offside line: ${id}`);
    assert(defenders.slice(0, 2).every(person => scene.actors.includes(person)), `Isolation changes offside line: ${id}`);
    for (const index of scene.shots.keys()) {
      const { screen } = camera(scene, index, 0);
      for (const person of [scene.actors[0], defenders[1]]) {
        assert(visible(screen(leadingEdge(person)).point), `Offside marker outside camera ${index}: ${id}`);
      }
    }
  }
  if (kind === 'handball') {
    const subject = scene.actors[0];
    const { arms, freeArm, part } = subject.gesture;
    assert(arms || freeArm || part === 'hands', `Second arm not posed: ${id}`);
    const ball = flight(scene.ball, 0);
    const { shoulder, limbs } = skeleton(subject, 0);
    const joints = limbs.flatMap(({ sleeve, elbow, hand }) => [sleeve, elbow, hand]);
    assert(ball && joints.some(point => distance(point, ball) < .18), `Ball too far from either arm: ${id}`);
    const { screen } = camera(scene, 1, 0);
    const chest = screen(shoulder);
    for (const other of scene.actors.slice(1)) {
      const front = screen(skeleton(other, 0).shoulder);
      assert(front.range >= chest.range || distance(front.point, chest.point) > .37 * chest.size, `Obscured shoulder: ${id}`);
    }
  }
  for (const [index, beat] of scene.ball.entries()) {
    assert(beat.every(Number.isFinite) && beat[3] >= ballRadius && (!index || beat[0] > scene.ball[index-1][0]), `Invalid flight: ${id}`);
  }
  for (const person of people) {
    assert([...person.start, ...person.mark, ...person.end, person.facing].every(Number.isFinite), `Invalid movement: ${id}`);
    const { part, target, at = 0, approach, pulledBy, shirtHeldBy, via = [], stretch } = person.gesture;
    for (const [index, waypoint] of via.entries()) {
      const [time] = waypoint;
      assert(waypoint.every(Number.isFinite) && time > -lead && time < tail && time !== 0 &&
        (!index || time > via[index - 1][0]), `Invalid movement waypoint: ${id}`);
    }
    assert(!part || target?.every(Number.isFinite), `Missing contact point: ${id}`);
    if (approach) assert(target && approach[0] < at && approach.every(Number.isFinite), `Invalid approach: ${id}`);
    if (pulledBy !== undefined) {
      const puller = scene.actors[pulledBy];
      assert(puller?.gesture.part === 'hand' && puller !== person, `Invalid pull: ${id}`);
      const grip = skeleton(puller, at).activeHand;
      assert(distance(grip, skeleton(person, at, grip).nape) < .36, `Hand too far from head: ${id}`);
    }
    if (shirtHeldBy !== undefined) {
      const holder = scene.actors[shirtHeldBy];
      assert(holder?.gesture.part === 'hand' && holder !== person, `Invalid shirt hold: ${id}`);
      const { hip, shoulder } = skeleton(person, at);
      const grip = skeleton(holder, at).activeHand;
      assert(grip[2] >= hip[2] && grip[2] <= shoulder[2] && distance(grip, shoulder) <= .55, `Hand out of shirt range: ${id}`);
    }
    if (target) {
      // A diving keeper's shoulder can be half a metre in front of the hips.
      const [along, across] = stretch === 'dive' ? skeleton(person, at).shoulder : position(person, at);
      assert(Math.hypot(target[0]-along, target[1]-across) <= (part === 'boot' ? 1.1 : .9), `Unreachable ${part} target: ${id}`);
    }
  }
  checkMotion(id, scene, people);
  for (const index of scene.shots.keys()) {
    const screen = camera(scene, index, 0).screen;
    assert(visible(screen(scene.focus).point), `Draft focus outside camera ${index}: ${id}`);
    for (const time of [-lead, 0, tail]) {
      assert(camera(scene, index, time).screen(scene.focus).point.every(Number.isFinite), `Invalid camera ${index}: ${id}`);
    }
  }
  return createHash('sha256').update(rigRevision).update(JSON.stringify(scene)).digest('hex');
}

function checkMarkers(challenge) {
  const { id, opponents, runner, ball } = challenge;
  const defender = [...opponents].sort((first, second) => second[0] - first[0])[1];
  const visible = ([left, top]) => left >= 6 && left <= FRAME_WIDTH - 6 && top >= 6 && top <= FRAME_HEIGHT - 6;
  for (const tight of [false, true]) {
    const { project, alongAt } = cameraView(challenge, 0, tight);
    const label = `${id} · ${tight ? 'close-up' : 'wide'}`;
    if (!tight || ball[0] >= defender[0]) assert(visible(project(ball[0], ball[1], .16)), `Ball outside frame: ${label}`);
    for (const { run, ground, target } of passMarkers(challenge, project)) {
      if (run !== runner && run !== defender) continue;
      assert(visible(ground) && visible(target), `Marker outside frame: ${label}`);
      assert.equal(Math.round(alongAt(...ground)), run[0], `Ground projection mismatch: ${label}`);
      assert.equal(markerAt(challenge, project, target), run[0], `Body marker mismatch: ${label}`);
      assert.equal(markerAt(challenge, project, ground), run[0], `Ground marker mismatch: ${label}`);
    }
  }
}

const records = rows.map((row, index) => {
  const values = row.split('\t');
  assert.equal(values.length, fields.length, `Wrong column count on line ${index + 2}`);
  const record = Object.fromEntries(fields.map((field, position) => [field, values[position]]));
  const { id, status, competition, date, fixture, kind, players, question, gameAnswer, source } = record;
  assert(values.every(value => value.trim() && value.trim() === value), `Empty or padded field on line ${index + 2}`);
  assert(/^[a-z0-9]+(-[a-z0-9]+)+$/.test(id) && !ids.has(id), `Invalid or duplicate ID: ${id}`);
  assert(competitions.includes(competition) && kinds.includes(kind), `Unknown competition or kind: ${id}`);
  assert(/^\d{4}-\d{2}-\d{2}$/.test(date) && new Date(date).toISOString().startsWith(date), `Invalid date: ${id}`);
  assert(fixture.includes(' v ') && question.endsWith('?') && !questions.has(question), `Check fixture or question: ${id}`);
  const event = [date, fixture, kind, ...players.split('; ').sort()].join('|');
  assert(!events.has(event), `Duplicate incident: ${id}`);
  assert(new URL(source).protocol === 'https:', `Missing HTTPS match source: ${id}`);
  ids.add(id);
  questions.add(question);
  events.add(event);
  fixtures.add(`${date}|${fixture}`);

  const challenge = replays.find(item => item.id === id);
  if (challenge) {
    const { match } = challenge;
    assert.equal(status, drafts.includes(challenge) ? 'preview' : 'in-game', `Check publication status: ${id}`);
    assert.equal(kind, 'offside', `Unsupported scored decision: ${id}`);
    assert.equal(fixture, challenge.name, id);
    assert.equal(source, match.source, id);
    assert.equal(date, new Date(`${match.date} UTC`).toISOString().slice(0, 10), id);
    assert(match.competition.startsWith(competition) && players.includes(match.subject), `Check match details: ${id}`);
    assert(players.split('; ').every(name => match.setup.includes(name)), `Missing player in setup: ${id}`);
    assert.equal(gameAnswer, reference(challenge).decision, `Scoring disagrees with the bank: ${id}`);
    checkMarkers(challenge);
  } else {
    assert(status === 'research' && gameAnswer === '—', `Unplayable incident has a score or preview: ${id}`);
  }
  const revision = createHash('sha256').update(JSON.stringify([{ ...record, status: undefined }, challenge])).digest('hex');
  const scene = sequences[id];
  const sceneRevision = scene && checkScene(record, scene);
  const game = reviews.find(review => review.id === id);
  if (game) {
    assert(scene && game.name === fixture && game.match.source === source, `Wrong featured match: ${id}`);
    assert.equal(date, new Date(`${game.match.date} UTC`).toISOString().slice(0, 10), id);
    assert(game.match.competition.startsWith(competition), `Wrong competition: ${id}`);
    const types = { offsideReview: ['offside', 'interference', 'restart'], goal: ['boundary', 'foul', 'handball', 'goal-line', 'restart'], card: ['card'], penalty: ['penalty', 'handball'] };
    assert.equal(game.topic === 'deliberatePlay' ? 'interference' : game.topic, kind, id);
    assert(choicesFor(game).includes(answerFor(game)), `Missing editor choice: ${id}`);
    assert(types[game.kind].includes(kind), `Wrong game question: ${id}`);
  }
  return { ...record, revision, scene, sceneRevision, gameDecision: game?.decision, still: matchStills[id], ...evidence[id], videos: evidence[id]?.videos ?? [] };
});

assert(records.length >= 100, 'The bank needs at least 100 incidents');
assert.equal(Object.values(mix).reduce((sum, count) => sum + count, 0), RUN_LENGTH);
assert.equal(new Set(roster.map(call => call.id)).size, roster.length);
assert.deepEqual(Object.keys(plays).sort(), reviews.map(item => item.id).sort(), 'Only selected scenes belong in the game');
for (const [kind, count] of Object.entries(mix)) {
  assert(roster.filter(call => (call.kind ?? 'offside') === kind).length >= 2 * count, `Too few ${kind} calls for consecutive runs`);
}
for (const item of replays) assert(ids.has(item.id), `Missing incident: ${item.id}`);
for (const id of Object.keys(sequences)) assert(ids.has(id), `Unknown draft: ${id}`);
assert.deepEqual(Object.keys(matchStills).sort(), roster.map(call => call.id).sort(), 'Every playable call needs a still source');
for (const [id, still] of Object.entries(matchStills)) {
  assert(ids.has(id) && still.caption.trim() && still.publisher.trim(), `Invalid still: ${id}`);
  const page = new URL(still.source);
  assert(page.protocol === 'https:' && !/\.(jpg|jpeg|png|webp|gif|avif)$/i.test(page.pathname), `Expected publisher page: ${id}`);
}
for (const [id, { videos, followUp }] of Object.entries(evidence)) {
  assert(ids.has(id), `Unknown evidence ID: ${id}`);
  const urls = videos.map(([, url]) => url);
  assert((videos.length || followUp) && videos.every(([label]) => label.trim()), `Missing event source: ${id}`);
  assert.equal(new Set(urls).size, urls.length, `Duplicate video: ${id}`);
  if (followUp) urls.push(followUp);
  assert(urls.every(url => new URL(url).protocol === 'https:'), `Invalid evidence URL: ${id}`);
}

const hosted = process.argv.includes('--hosted');
const review = hosted || process.argv.includes('--review');
const terms = process.argv.slice(2).filter(term => !['--review', '--hosted'].includes(term)).map(term => term.toLowerCase());
const matches = records.filter(({ id, status, competition, kind, date, players, fixture, gameDecision }) =>
  terms.every(term => [id, gameDecision ? 'in-game' : status, competition, kind, date, players, fixture].some(value => value.toLowerCase().includes(term))));
const scenes = records.filter(record => record.scene);
console.log(`${records.length} incidents · ${fixtures.size} fixtures · ${roster.length} in game · ${drafts.length} scored drafts · ${scenes.length} tactical scenes · ${records.length - replays.length - scenes.length} research only`);
console.log(`${scenes.filter(record => record.videos.length).length}/${scenes.length} tactical drafts with video links`);
console.log(`${records.filter(record => record.videos.length).length} with external video links · no footage bundled`);
console.log(`${Object.keys(matchStills).length}/${roster.length} playable calls with still sources`);
if (terms.length) {
  console.table(matches.map(({ date, fixture, kind, players, status, id, gameDecision }) => ({ date, fixture, kind, players, status: gameDecision ? 'in-game' : status, id })));
} else {
  console.log(competitions.map(name => `${name}: ${records.filter(record => record.competition === name).length}`).join(' · '));
}

function localPhotos(ids) {
  const images = {};
  for (const id of ids) {
    const file = new URL(`./private/stills/${id}.jpg`, import.meta.url);
    if (!existsSync(file)) continue;
    const bytes = readFileSync(file);
    assert(bytes.readUInt16BE() === 0xffd8 && bytes.length < 1_000_000, `Expected a small JPEG for ${id}`);
    images[id] = `data:image/jpeg;base64,${bytes.toString('base64')}`;
  }
  console.log(`${Object.keys(images).length} local stills for ${ids.length} sources`);
  return `<script type="application/json" id="match-photos">${JSON.stringify(images)}</script>`;
}

async function inlineBuild(entry, name) {
  const { build } = await import('vite');
  const [bundle] = await build({
    configFile: false, envFile: false, publicDir: false, logLevel: 'error', mode: hosted ? 'hosted' : 'offline',
    define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env.VITE_ROOM_ENABLED': '"false"' },
    build: {
      write: false,
      lib: { entry: fileURLToPath(new URL(entry, import.meta.url)), name, formats: ['iife'] },
    },
  });
  const script = bundle.output.find(item => item.type === 'chunk').code.replaceAll(/<\/script/gi, '<\\/script');
  const styles = bundle.output.filter(item => item.fileName.endsWith('.css')).map(item => item.source).join('\n');
  return { script, styles };
}

if (review) {
  const { script } = await inlineBuild('./Replay.tsx', 'Replay');
  const template = readFileSync(new URL('./review.template.html', import.meta.url), 'utf8');
  const data = JSON.stringify(matches).replaceAll('<', '\\u003c');
  const photos = hosted ? '' : localPhotos(matches.filter(item => item.still).map(item => item.id));
  const page = template.replace('<script id="player"></script>', () => `${photos}<script>${script}</script>`)
    .replace('[]</script>', () => `${data}</script>`).replaceAll(/\r\n?/g, '\n');
  const hashes = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(([, code]) =>
    `'sha256-${createHash('sha256').update(code).digest('base64')}'`);
  assert.equal(hashes.length, 2, 'Unexpected reviewer scripts');
  const policy = `default-src 'none'; script-src ${hashes.join(' ')}; style-src 'unsafe-inline'; img-src data:; media-src blob:; base-uri 'none'; form-action 'none'`;
  const html = page.replace('<title>', `<meta http-equiv="Content-Security-Policy" content="${policy}">\n  <title>`);
  if (hosted) assert(!html.includes('data:image/jpeg') && !html.includes('id="match-photos"'), 'Private stills in hosted reviewer');
  writeFileSync(new URL(hosted ? './review.hosted.html' : './review.local.html', import.meta.url), html);
}

if (review && !hosted) {
  console.log('Open bank/review.local.html locally. Keep this review copy out of the public build.');
  const game = await inlineBuild('../src/main.tsx', 'Challenge');
  const preview = `<!doctype html><html lang="en"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex">
    <title>Armchair VAR · Local challenge</title><style>${game.styles}</style>
    <div id="root"></div>${localPhotos(Object.keys(matchStills))}<script>${game.script}</script></html>`;
  writeFileSync(new URL('./challenge.local.html', import.meta.url), preview);
  console.log('Open bank/challenge.local.html for an offline run with any locally available match stills.');
}
