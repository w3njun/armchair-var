import { useEffect, useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Copy, Eye, Pencil, Save, Trash2 } from 'lucide-react';
import { fetchVarRulings } from '../lib/supabase';
import type { CrowdCall, NormalizedLine, OfficialVarLines, VarRuling } from '../types/var';
import { isValidLine, stripLine } from './lineArt';
import ScenarioCanvas from './ScenarioCanvas';

interface CalibratedEntry {
  order: number;
  title: string;
  imageSrc: string;
  call: CrowdCall;
  line: NormalizedLine | null;
  label: string;
  dirty: boolean;
}

function pickLine(o: OfficialVarLines | null | undefined): NormalizedLine | null {
  if (!o) return null;
  const primary = o.call === 'offside' ? o.red : o.blue;
  const secondary = o.call === 'offside' ? o.blue : o.red;
  if (isValidLine(primary)) return primary;
  if (isValidLine(secondary)) return secondary;
  return null;
}

function buildSql(entries: CalibratedEntry[]): string {
  const edited = entries.filter((e) => e.dirty && e.line);
  const target = edited.length > 0 ? edited : entries.filter((e) => e.line);
  const stmts = target.map((e) => {
    const clean = stripLine(e.line!);
    const payload: OfficialVarLines = {
      red: e.call === 'offside' ? clean : null,
      blue: e.call === 'onside' ? clean : null,
      call: e.call,
      label: `OFFICIAL VAR LINE (${e.call.toUpperCase()})`,
    };
    const json = JSON.stringify(payload).replace(/'/g, "''");
    return `update public.var_rulings\nset official_lines = '${json}'::jsonb\nwhere is_challenge = true and scenario_order = ${e.order};`;
  });
  return `-- Calibrated Official VAR Lines (${target.length} scenario${target.length === 1 ? '' : 's'})\n\n${stmts.join('\n\n')}\n`;
}

export default function CalibrateTool() {
  const [entries, setEntries] = useState<CalibratedEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [preview, setPreview] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const rows: VarRuling[] = await fetchVarRulings(100);
        if (cancelled) return;
        const challenges = rows
          .filter((r) => r.is_challenge === true)
          .sort((a, b) => (a.scenario_order ?? 99) - (b.scenario_order ?? 99));
        setEntries(
          challenges.map((r, i) => {
            const call: CrowdCall = r.official_lines?.call === 'onside' ? 'onside' : 'offside';
            return {
              order: r.scenario_order ?? i + 1,
              title: r.scenario_title || r.team_name || `Scenario #${i + 1}`,
              imageSrc: r.clean_image_url || r.image_url,
              call,
              line: pickLine(r.official_lines),
              label: r.official_lines?.label || `OFFICIAL VAR LINE (${call.toUpperCase()})`,
              dirty: false,
            };
          })
        );
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load scenarios.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const current = entries[index] ?? null;
  const dirtyCount = useMemo(() => entries.filter((e) => e.dirty).length, [entries]);

  const updateCurrent = (patch: Partial<CalibratedEntry>) => {
    setEntries((prev) => prev.map((e, i) => (i === index ? { ...e, ...patch, dirty: true } : e)));
    setSaveMsg(null);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight') setIndex((i) => Math.min(entries.length - 1, i + 1));
      else if (e.key === 'ArrowLeft') setIndex((i) => Math.max(0, i - 1));
      else if (e.key.toLowerCase() === 'p') setPreview((p) => !p);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [entries.length]);

  const handleSaveDisk = async () => {
    setSaveMsg(null);
    const sql = buildSql(entries);
    try {
      const res = await fetch('/__calibrate/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql }),
      });
      if (!res.ok) throw new Error(await res.text());
      const data = (await res.json()) as { file: string };
      setSaveMsg(`Saved to ${data.file} — tell the agent "push it" to update Supabase!`);
    } catch (err) {
      setSaveMsg(`Could not write to disk (${err instanceof Error ? err.message : 'error'}). Use Copy SQL instead.`);
    }
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(buildSql(entries));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setSaveMsg('Clipboard copy failed — try Save to Repo instead.');
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl p-8 text-center font-telemetry text-xs uppercase tracking-widest text-zinc-400">
        Loading Stockley Park scenarios…
      </div>
    );
  }

  if (error || !current) {
    return (
      <div className="mx-auto max-w-3xl p-8 text-center">
        <p className="text-red-400">{error ?? 'No challenge scenarios found in Supabase.'}</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-4 px-4 py-5">
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#0b0d14] px-4 py-3">
        <div>
          <p className="font-telemetry text-[10px] font-bold uppercase tracking-[0.25em] text-[#00ff85]">
            Stockley Park Line Calibrator (Dev Tool)
          </p>
          <h1 className="font-broadcast text-2xl font-extrabold uppercase text-white sm:text-3xl">
            #{current.order} · {current.title}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopySql}
            className="font-telemetry flex items-center gap-1.5 rounded border border-white/15 bg-white/5 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-zinc-200 hover:bg-white/10"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#00ff85]" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'SQL Copied' : 'Copy SQL'}
          </button>
          <button
            type="button"
            onClick={handleSaveDisk}
            className="font-telemetry flex items-center gap-1.5 rounded bg-[#00ff85] px-4 py-2 text-[11px] font-extrabold uppercase tracking-wider text-[#07090e] hover:brightness-110"
          >
            <Save className="h-3.5 w-3.5" />
            Save Migration ({dirtyCount || entries.length})
          </button>
        </div>
      </div>

      {saveMsg && (
        <div className="rounded-lg border border-[#00ff85]/40 bg-[#00ff85]/10 px-4 py-2.5 font-telemetry text-xs text-[#00ff85]">
          {saveMsg}
        </div>
      )}

      {/* Scenario stepper pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        {entries.map((e, i) => {
          const active = i === index;
          return (
            <button
              key={e.order}
              type="button"
              onClick={() => {
                setIndex(i);
                setPreview(false);
              }}
              className={`font-telemetry flex items-center gap-1 rounded px-2.5 py-1.5 text-[11px] font-bold transition ${
                active
                  ? 'bg-[#37003c] text-[#00ff85] ring-1 ring-[#00ff85]'
                  : e.dirty
                    ? 'border border-[#00ff85]/40 bg-[#00ff85]/10 text-[#00ff85]'
                    : 'border border-white/10 bg-white/5 text-zinc-400 hover:text-white'
              }`}
              title={e.title}
            >
              <span>#{e.order}</span>
              {e.dirty && <Check className="h-3 w-3" />}
            </button>
          );
        })}
      </div>

      {/* Controls row */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#0b0d14] p-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => updateCurrent({ call: 'offside' })}
            className={`font-broadcast rounded px-4 py-1.5 text-lg font-extrabold uppercase tracking-wide transition ${
              current.call === 'offside'
                ? 'bg-[#ff2882] text-white shadow-[0_0_20px_rgba(255,40,130,0.4)]'
                : 'border border-white/15 bg-white/5 text-zinc-400 hover:text-white'
            }`}
          >
            Offside
          </button>
          <button
            type="button"
            onClick={() => updateCurrent({ call: 'onside' })}
            className={`font-broadcast rounded px-4 py-1.5 text-lg font-extrabold uppercase tracking-wide transition ${
              current.call === 'onside'
                ? 'bg-[#2f8cff] text-white shadow-[0_0_20px_rgba(47,140,255,0.4)]'
                : 'border border-white/15 bg-white/5 text-zinc-400 hover:text-white'
            }`}
          >
            Onside
          </button>

          <button
            type="button"
            onClick={() => setPreview((p) => !p)}
            disabled={!current.line}
            className={`font-telemetry ml-2 flex items-center gap-1.5 rounded border px-3 py-2 text-[11px] font-bold uppercase tracking-wider transition disabled:opacity-40 ${
              preview
                ? 'border-[#facc15] bg-[#facc15]/20 text-[#facc15]'
                : 'border-white/15 bg-white/5 text-zinc-300 hover:text-white'
            }`}
          >
            {preview ? <Pencil className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {preview ? 'Back to Draw' : 'Preview Gold Official Line'}
          </button>

          <button
            type="button"
            onClick={() => updateCurrent({ line: null })}
            disabled={!current.line}
            className="font-telemetry flex items-center gap-1 rounded border border-white/15 bg-white/5 px-2.5 py-2 text-[11px] font-bold uppercase text-zinc-400 hover:text-white disabled:opacity-35"
          >
            <Trash2 className="h-3.5 w-3.5" /> Clear
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setIndex((i) => Math.max(0, i - 1));
              setPreview(false);
            }}
            disabled={index === 0}
            className="font-telemetry flex items-center gap-1 rounded border border-white/15 bg-white/5 px-3 py-2 text-[11px] font-bold uppercase text-zinc-200 hover:bg-white/10 disabled:opacity-35"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Prev
          </button>
          <button
            type="button"
            onClick={() => {
              setIndex((i) => Math.min(entries.length - 1, i + 1));
              setPreview(false);
            }}
            disabled={index === entries.length - 1}
            className="font-telemetry flex items-center gap-1 rounded bg-[#37003c] px-4 py-2 text-[11px] font-bold uppercase text-[#00ff85] ring-1 ring-[#00ff85]/50 hover:brightness-125 disabled:opacity-35"
          >
            Next <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Interactive Zoomable Canvas */}
      <ScenarioCanvas
        src={current.imageSrc}
        alt={current.title}
        mode={preview && current.line ? 'reveal' : 'draw'}
        call={current.call}
        draft={current.line}
        onDraft={(line) => updateCurrent({ line })}
        reveal={
          preview && current.line
            ? {
                user: current.line,
                userCall: current.call,
                consensus: null,
                ghosts: [],
                official: current.line,
                showOfficial: true,
              }
            : null
        }
        revealKey={`cal-${current.order}-${preview}`}
      />

      {/* Live coordinate readout */}
      <div className="flex flex-wrap items-center justify-between gap-2 font-telemetry text-[11px] text-zinc-400">
        <span>
          Tip: Use scroll wheel or 2× / 3× buttons to zoom in before dragging. Keys: ← / → to switch, P to preview gold line.
        </span>
        {current.line && (
          <code className="rounded bg-black/50 px-2 py-1 text-[#04f5ff]">
            ({current.line.x1}, {current.line.y1}) → ({current.line.x2}, {current.line.y2})
          </code>
        )}
      </div>
    </div>
  );
}
