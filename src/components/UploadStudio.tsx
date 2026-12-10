import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, Siren, Star, X } from 'lucide-react';
import OffsideCanvas, { type OffsideCanvasHandle, type OffsideCanvasState } from './OffsideCanvas';
import PersonaSelector from './PersonaSelector';
import VarCheckOverlay from './VarCheckOverlay';
import MatchCenterFeed, { type MatchCenterFeedHandle } from './MatchCenterFeed';
import { verdictTone } from './RulingCard';
import { playRefereeWhistle, unlockAudio } from '../lib/audio';
import { isSupabaseConfigured, requestVarRuling, uploadVarFrame } from '../lib/supabase';
import type { CrowdCall, OfficialVarLines, RefereePersona, VarRuling } from '../types/var';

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

interface UploadStudioProps {
  persona: RefereePersona;
  onPersonaChange: (persona: RefereePersona) => void;
  onBack?: () => void;
}

export default function UploadStudio({ persona, onPersonaChange, onBack }: UploadStudioProps) {
  const canvasRef = useRef<OffsideCanvasHandle>(null);
  const feedRef = useRef<MatchCenterFeedHandle>(null);

  const [teamName, setTeamName] = useState('Real Madrid');
  const [canvasState, setCanvasState] = useState<OffsideCanvasState>({
    hasImage: false,
    redCount: 0,
    blueCount: 0,
    suggestedCall: null,
  });
  const [setOfficial, setSetOfficial] = useState(false);
  const [officialCall, setOfficialCall] = useState<CrowdCall | null>(null);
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
      const canvas = canvasRef.current;
      const [compositedBlob, cleanBlob] = await Promise.all([canvas.exportCompositedBlob(), canvas.exportCleanBlob()]);
      const latest = canvas.getLatestLines();
      const hasLines = Boolean(latest.red || latest.blue);
      const officialLines: OfficialVarLines | null =
        setOfficial && hasLines
          ? {
              red: latest.red,
              blue: latest.blue,
              call: officialCall ?? canvasState.suggestedCall ?? (latest.red ? 'offside' : 'onside'),
              label: 'OFFICIAL VAR LINE',
            }
          : null;
      stage = 'upload';
      const [imageUrl, cleanImageUrl] = await Promise.all([
        uploadVarFrame(compositedBlob, 'jpg'),
        uploadVarFrame(cleanBlob, 'jpg'),
      ]);
      stage = 'ruling';
      const returned = await requestVarRuling({
        imageUrl,
        cleanImageUrl,
        officialLines,
        teamName: teamName.trim() || 'Neutral FC',
        persona,
      });
      // Defensive: make sure the card gets the clean photo + official line even if the function omits them
      const ruling: VarRuling = {
        ...returned,
        clean_image_url: returned.clean_image_url || cleanImageUrl,
        official_lines: returned.official_lines ?? officialLines,
      };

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
  const effectiveOfficialCall: CrowdCall = officialCall ?? canvasState.suggestedCall ?? 'offside';
  const bannerTone = verdictBanner ? VERDICT_BANNER_TONE[verdictTone(verdictBanner.verdict || '')] : '';

  return (
    <div className="relative">
      {/* Verdict delivered banner */}
      {verdictBanner && (
        <div className="fixed inset-x-0 top-28 z-50 md:top-16 flex justify-center px-3">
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

      <div className="relative">
        {/* Hero */}
        <section className="mb-5">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="font-telemetry group mb-3 inline-flex items-center gap-1.5 border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400 transition hover:border-[#00ff85]/50 hover:text-[#00ff85]"
            >
              <ArrowLeft className="h-3.5 w-3.5 transition group-hover:-translate-x-0.5" /> Back to VAR Shift
            </button>
          )}
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="max-w-2xl">
              <p className="font-telemetry text-[10px] font-bold uppercase tracking-[0.25em] text-emerald-400">
                AI video assistant referee for literally anything
              </p>
              <h2 className="font-broadcast mt-1 text-4xl font-extrabold uppercase italic leading-[0.9] text-white sm:text-6xl">
                Upload <span className="text-red-500">your incident.</span>{' '}
                <span className="text-purple-400">Summon VAR.</span>
              </h2>
              <p className="mt-2 text-sm text-zinc-300 sm:text-base">
                <strong className="text-white">Upload any photo</strong> — a last-minute winner or an El Clasico
                offside trap — draw your lines, and get a live AI VAR ruling from{' '}
                <strong className="text-white">Michael Olivar, Mike Deano or Anthony Tailor</strong>. Then the whole
                room votes in the Match Center.
              </p>
            </div>
            <ol className="font-telemetry hidden gap-2 text-[10px] font-bold uppercase tracking-wider md:flex">
              {['Upload a frame', 'Draw lines', 'AI VAR ruling', 'Crowd rage meter'].map((s, i) => (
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
              href="#match-center"
              className="font-telemetry flex items-center justify-center gap-1.5 rounded-md border border-cyan-500/50 bg-cyan-500/10 py-2 text-[11px] font-bold uppercase tracking-wider text-cyan-200 active:scale-95"
            >
              <ArrowDown className="h-3.5 w-3.5" /> Draw on incidents
            </a>
            <a
              href="#var-booth"
              className="font-telemetry flex items-center justify-center gap-1.5 rounded-md border border-purple-500/50 bg-purple-500/10 py-2 text-[11px] font-bold uppercase tracking-wider text-purple-200 active:scale-95"
            >
              <ArrowUp className="h-3.5 w-3.5" /> Upload new incident
            </a>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Match Center */}
          <div id="match-center" className="scroll-mt-20 lg:col-span-7">
            <MatchCenterFeed ref={feedRef} highlightedId={highlightId} />
          </div>
          {/* VAR Booth */}
          <section id="var-booth" className="scroll-mt-20 lg:col-span-5" aria-label="Upload new incident">
            <div className="lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:pr-1">
              <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 shadow-[0_0_40px_rgba(168,85,247,0.08)]">
                <div className="flex items-center justify-between border-b border-zinc-800 px-3 py-2 sm:px-4">
                  <h3 className="font-broadcast text-xl font-extrabold uppercase italic text-white">
                    Upload <span className="text-purple-400">New Incident</span>
                  </h3>
                  <span className="font-telemetry text-[10px] uppercase tracking-widest text-zinc-500">
                    {canvasState.hasImage ? `${lineCount} line${lineCount === 1 ? '' : 's'} drawn` : 'Awaiting frame'}
                  </span>
                </div>

                <div className="space-y-4 p-3 sm:p-4">
                  <div>
                    <p className="font-telemetry mb-2 text-[10px] uppercase tracking-[0.2em] text-zinc-500">
                      Drop or snap a real photo · draw your lines
                    </p>
                    <OffsideCanvas ref={canvasRef} disabled={submitting} onStateChange={handleCanvasState} />
                  </div>

                  {/* Official VAR line toggle */}
                  <div
                    className={`rounded-md border p-2.5 transition ${
                      setOfficial && lineCount > 0
                        ? 'border-amber-400/70 bg-amber-500/10 shadow-[0_0_18px_rgba(251,191,36,0.15)]'
                        : 'border-zinc-800 bg-zinc-900/60'
                    }`}
                  >
                    <label className="flex cursor-pointer items-center gap-2.5">
                      <input
                        type="checkbox"
                        className="peer sr-only"
                        checked={setOfficial}
                        disabled={submitting}
                        onChange={(e) => setSetOfficial(e.target.checked)}
                      />
                      <span
                        className={`relative h-5 w-9 shrink-0 rounded-full transition peer-focus-visible:ring-2 peer-focus-visible:ring-amber-400 ${
                          setOfficial ? 'bg-amber-400' : 'bg-zinc-700'
                        }`}
                        aria-hidden="true"
                      >
                        <span
                          className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${
                            setOfficial ? 'left-[18px]' : 'left-0.5'
                          }`}
                        />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="font-broadcast flex items-center gap-1 text-base font-bold uppercase leading-none text-white">
                          <Star className="h-3.5 w-3.5 text-amber-300" /> Set as Official VAR Line
                        </span>
                        <span className="mt-0.5 block text-[11px] leading-snug text-zinc-400">
                          Include my lines as the gold Stockley Park line everyone gets compared against.
                        </span>
                      </span>
                    </label>
                    {setOfficial && (
                      <div className="mt-2 flex items-center gap-2">
                        <span className="font-telemetry text-[10px] font-bold uppercase tracking-wider text-amber-200/80">
                          Official call
                        </span>
                        {(['offside', 'onside'] as const).map((c) => (
                          <button
                            key={c}
                            type="button"
                            disabled={submitting}
                            onClick={() => setOfficialCall(c)}
                            aria-pressed={effectiveOfficialCall === c}
                            className={`font-broadcast rounded-full border px-3 py-1 text-sm font-extrabold uppercase italic transition active:scale-95 ${
                              effectiveOfficialCall === c
                                ? 'border-amber-300 bg-amber-400 text-zinc-950'
                                : 'border-zinc-700 bg-zinc-900 text-zinc-400 hover:text-zinc-200'
                            }`}
                          >
                            {c === 'offside' ? '🚩 Offside' : '✅ Onside'}
                          </button>
                        ))}
                        {officialCall === null && canvasState.suggestedCall && (
                          <span className="font-telemetry text-[9px] font-bold uppercase text-cyan-300">auto</span>
                        )}
                        {lineCount === 0 && (
                          <span className="font-telemetry text-[9px] uppercase text-zinc-500">draw a line first</span>
                        )}
                      </div>
                    )}
                  </div>

                  <PersonaSelector
                    persona={persona}
                    onPersonaChange={onPersonaChange}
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
                      {submitting ? 'VAR check in progress…' : 'Send to Stockley Park'}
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

        </div>
      </div>

      <VarCheckOverlay open={submitting} persona={persona} teamName={teamName.trim()} />
    </div>
  );
}
