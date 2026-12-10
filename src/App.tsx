import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Siren, X } from 'lucide-react';
import Header from './components/Header';
import OffsideCanvas, { type OffsideCanvasHandle, type OffsideCanvasState } from './components/OffsideCanvas';
import PersonaSelector from './components/PersonaSelector';
import VarCheckOverlay from './components/VarCheckOverlay';
import MatchCenterFeed, { type MatchCenterFeedHandle } from './components/MatchCenterFeed';
import { verdictTone } from './components/RulingCard';
import { playRefereeWhistle, unlockAudio } from './lib/audio';
import { isSupabaseConfigured, requestVarRuling, uploadVarFrame } from './lib/supabase';
import type { RefereePersona, VarRuling } from './types/var';

const MIN_SUSPENSE_MS = 3000;

const sleep = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

async function waitUntilElapsed(start: number, minMs: number) {
  const remaining = minMs - (Date.now() - start);
  if (remaining > 0) await sleep(remaining);
}

function friendlyError(err: unknown, stage: 'export' | 'upload' | 'ruling'): string {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  if (/not configured/i.test(raw)) {
    return 'Stockley Park is offline — Supabase env vars (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY) are missing.';
  }
  if (stage === 'export') return `Couldn't export your VAR frame: ${raw || 'unknown error'}.`;
  if (stage === 'upload') return `Frame upload to Stockley Park failed. Check your connection and try again. (${raw})`;
  return `The VAR booth lost connection mid-review. Try again in a moment. (${raw})`;
}

const VERDICT_BANNER_TONE = {
  red: 'border-red-400 bg-red-600 text-white',
  green: 'border-emerald-300 bg-emerald-500 text-zinc-950',
  amber: 'border-amber-200 bg-amber-400 text-zinc-950',
  purple: 'border-purple-300 bg-purple-600 text-white',
} as const;

export default function App() {
  const canvasRef = useRef<OffsideCanvasHandle>(null);
  const feedRef = useRef<MatchCenterFeedHandle>(null);

  const [persona, setPersona] = useState<RefereePersona>('stockley_park_pedant');
  const [teamName, setTeamName] = useState('Coffee Queue FC');
  const [canvasState, setCanvasState] = useState<OffsideCanvasState>({ hasImage: false, redCount: 0, blueCount: 0 });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [verdictBanner, setVerdictBanner] = useState<VarRuling | null>(null);

  const handleCanvasState = useCallback((s: OffsideCanvasState) => setCanvasState(s), []);

  useEffect(() => {
    if (!verdictBanner) return;
    const t = window.setTimeout(() => setVerdictBanner(null), 6000);
    return () => window.clearTimeout(t);
  }, [verdictBanner]);

  useEffect(() => {
    if (!highlightId) return;
    const t = window.setTimeout(() => setHighlightId(null), 12000);
    return () => window.clearTimeout(t);
  }, [highlightId]);

  const scrollToRuling = (id: string) => {
    window.setTimeout(() => {
      document.getElementById(`ruling-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 150);
  };

  const handleSubmit = async () => {
    unlockAudio();
    if (submitting) return;
    if (!canvasRef.current?.hasImage()) {
      setError('Load a photo or tap a sample incident first — VAR needs something to review.');
      return;
    }

    setError(null);
    setSubmitting(true);
    const startTime = Date.now();
    let stage: 'export' | 'upload' | 'ruling' = 'export';

    try {
      const blob = await canvasRef.current.exportCompositedBlob();
      stage = 'upload';
      const imageUrl = await uploadVarFrame(blob, 'jpg');
      stage = 'ruling';
      const ruling = await requestVarRuling({
        imageUrl,
        teamName: teamName.trim() || 'Neutral FC',
        persona,
      });

      await waitUntilElapsed(startTime, MIN_SUSPENSE_MS);

      setSubmitting(false);
      playRefereeWhistle();
      feedRef.current?.upsertRuling(ruling);
      setHighlightId(ruling.id);
      setVerdictBanner(ruling);
      scrollToRuling(ruling.id);
    } catch (err) {
      await waitUntilElapsed(startTime, 1200);
      setSubmitting(false);
      setError(friendlyError(err, stage));
    }
  };

  const lineCount = canvasState.redCount + canvasState.blueCount;
  const bannerTone = verdictBanner ? VERDICT_BANNER_TONE[verdictTone(verdictBanner.verdict || '')] : '';

  return (
    <div className="relative min-h-screen bg-zinc-950">
      <div className="pointer-events-none fixed inset-0 broadcast-grid opacity-70" />
      <div className="pointer-events-none fixed inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_at_top,rgba(168,85,247,0.18),transparent_65%)]" />

      <Header />

      {/* Verdict delivered banner */}
      {verdictBanner && (
        <div className="fixed inset-x-0 top-16 z-50 flex justify-center px-3">
          <div
            className={`flex w-full max-w-lg items-center gap-3 rounded-lg border-2 px-4 py-3 shadow-[0_10px_40px_rgba(0,0,0,0.6)] ${bannerTone}`}
            role="status"
          >
            <button
              type="button"
              onClick={() => scrollToRuling(verdictBanner.id)}
              className="min-w-0 flex-1 text-left"
            >
              <span className="font-telemetry block text-[10px] font-bold uppercase tracking-[0.25em] opacity-80">
                📣 Verdict delivered
              </span>
              <span className="font-broadcast block truncate text-3xl font-extrabold uppercase italic leading-none">
                {verdictBanner.verdict}
              </span>
              {verdictBanner.millimeter_measurement && (
                <span className="font-telemetry mt-0.5 block truncate text-[11px] font-bold opacity-80">
                  {verdictBanner.millimeter_measurement}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setVerdictBanner(null)}
              className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-black/20 hover:bg-black/30"
              aria-label="Dismiss"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <main className="relative mx-auto max-w-7xl px-4 pb-16 pt-4 sm:px-6 sm:pt-6">
        {/* Hero */}
        <section className="mb-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="max-w-2xl">
              <p className="font-telemetry text-[10px] font-bold uppercase tracking-[0.25em] text-emerald-400">
                AI video assistant referee for literally anything
              </p>
              <h2 className="font-broadcast mt-1 text-4xl font-extrabold uppercase italic leading-[0.9] text-white sm:text-6xl">
                Was it <span className="text-red-500">offside?</span>{' '}
                <span className="text-purple-400">Let VAR decide.</span>
              </h2>
              <p className="mt-2 text-sm text-zinc-400 sm:text-base">
                Upload any photo — football or a coffee line cutter. Draw biased offside lines. Summon Stockley Park.
              </p>
            </div>
            <ol className="font-telemetry hidden gap-2 text-[10px] font-bold uppercase tracking-wider md:flex">
              {['1 · Upload', '2 · Draw lines', '3 · Summon VAR', '4 · Crowd votes'].map((s, i) => (
                <li
                  key={s}
                  className={`rounded border px-2 py-1 ${
                    i % 2 === 0
                      ? 'border-purple-500/40 bg-purple-500/10 text-purple-200'
                      : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                  }`}
                >
                  {s}
                </li>
              ))}
            </ol>
          </div>

          {/* Mobile jump anchors */}
          <div className="mt-3 grid grid-cols-2 gap-2 lg:hidden">
            <a
              href="#var-booth"
              className="font-telemetry flex items-center justify-center gap-1.5 rounded-md border border-purple-500/50 bg-purple-500/10 py-2 text-[11px] font-bold uppercase tracking-wider text-purple-200 active:scale-95"
            >
              <ArrowUp className="h-3.5 w-3.5" /> Upload incident
            </a>
            <a
              href="#match-center"
              className="font-telemetry flex items-center justify-center gap-1.5 rounded-md border border-emerald-500/50 bg-emerald-500/10 py-2 text-[11px] font-bold uppercase tracking-wider text-emerald-200 active:scale-95"
            >
              <ArrowDown className="h-3.5 w-3.5" /> Live feed & vote
            </a>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* VAR Booth */}
          <section id="var-booth" className="scroll-mt-20 lg:col-span-5" aria-label="VAR booth">
            <div className="lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:pr-1">
              <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 shadow-[0_0_40px_rgba(168,85,247,0.08)]">
                <div className="flex items-center justify-between border-b border-zinc-800 px-3 py-2 sm:px-4">
                  <h3 className="font-broadcast text-xl font-extrabold uppercase italic text-white">
                    The <span className="text-purple-400">VAR Booth</span>
                  </h3>
                  <span className="font-telemetry text-[10px] uppercase tracking-widest text-zinc-500">
                    {canvasState.hasImage ? `${lineCount} line${lineCount === 1 ? '' : 's'} drawn` : 'Awaiting frame'}
                  </span>
                </div>

                <div className="space-y-4 p-3 sm:p-4">
                  <div>
                    <p className="font-telemetry mb-2 text-[10px] uppercase tracking-[0.2em] text-zinc-500">
                      Step 1 · Incident frame & offside lines
                    </p>
                    <OffsideCanvas ref={canvasRef} disabled={submitting} onStateChange={handleCanvasState} />
                  </div>

                  <PersonaSelector
                    persona={persona}
                    onPersonaChange={setPersona}
                    teamName={teamName}
                    onTeamNameChange={setTeamName}
                    disabled={submitting}
                  />

                  {error && (
                    <div className="flex items-start gap-2 rounded-md border border-red-500/50 bg-red-500/10 px-3 py-2.5 text-sm text-red-200">
                      <span className="leading-none">🚩</span>
                      <span className="flex-1">{error}</span>
                      <button
                        type="button"
                        onClick={() => setError(null)}
                        className="shrink-0 text-red-300 hover:text-white"
                        aria-label="Dismiss error"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => void handleSubmit()}
                    disabled={submitting}
                    className={`group relative w-full overflow-hidden rounded-lg border-2 px-4 py-4 transition active:scale-[0.98] disabled:cursor-wait ${
                      canvasState.hasImage
                        ? 'border-purple-400 bg-gradient-to-r from-purple-600 via-fuchsia-600 to-emerald-600 text-white shadow-[0_0_30px_rgba(168,85,247,0.45)] hover:shadow-[0_0_44px_rgba(168,85,247,0.65)]'
                        : 'border-zinc-700 bg-zinc-900 text-zinc-400'
                    }`}
                  >
                    <span className="font-broadcast flex items-center justify-center gap-2 text-2xl font-extrabold uppercase italic tracking-wide sm:text-3xl">
                      <Siren className={`h-6 w-6 ${canvasState.hasImage ? 'animate-ticker-pulse' : ''}`} />
                      {submitting ? 'VAR check in progress…' : 'Summon Stockley Park'}
                    </span>
                    <span className="font-telemetry mt-0.5 block text-[10px] font-bold uppercase tracking-[0.2em] opacity-75">
                      {canvasState.hasImage
                        ? lineCount === 0
                          ? 'Tip: draw a red & blue line for max bias'
                          : `${canvasState.redCount} red · ${canvasState.blueCount} blue · ruling in ~3s`
                        : 'Upload a photo or tap a sample above'}
                    </span>
                  </button>
                  {!isSupabaseConfigured && (
                    <p className="font-telemetry text-center text-[10px] uppercase tracking-wider text-amber-400/80">
                      Supabase not configured — rulings unavailable in this build
                    </p>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Match Center */}
          <div id="match-center" className="scroll-mt-20 lg:col-span-7">
            <MatchCenterFeed ref={feedRef} highlightedId={highlightId} />
          </div>
        </div>
      </main>

      <VarCheckOverlay open={submitting} persona={persona} teamName={teamName.trim()} />
    </div>
  );
}
