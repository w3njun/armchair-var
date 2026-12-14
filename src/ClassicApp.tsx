import { useState } from 'react';
import './index.css';
import Header, { type AppView } from './components/Header';
import LandingHero, { randomHandle } from './components/LandingHero';
import ScenarioShift, { type ShiftRunSummary } from './components/ScenarioShift';
import LeaderboardView from './components/LeaderboardView';
import UploadStudio from './components/UploadStudio';
import CalibrateTool from './components/CalibrateTool';
import { BroadcastWipe } from './components/BroadcastStinger';
import { unlockAudio } from './lib/audio';
import type { RefereePersona } from './types/var';

export default function App() {
  if (import.meta.env.DEV && typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('calibrate')) {
    return (
      <div className="pl-canvas relative min-h-screen text-zinc-100">
        <CalibrateTool />
      </div>
    );
  }
  return <MainApp />;
}

function MainApp() {
  const [view, setView] = useState<AppView>('shift');
  const [shiftActive, setShiftActive] = useState(false);
  const [shiftKey, setShiftKey] = useState(0);
  const [wipeKey, setWipeKey] = useState(0);
  const [wipeLabel, setWipeLabel] = useState('STOCKLEY PARK // LIVE');
  const [qrOpen, setQrOpen] = useState(false);

  const [playerName, setPlayerName] = useState<string>(() => randomHandle());
  const [persona, setPersona] = useState<RefereePersona>('stockley_park_pedant');
  const [lastRun, setLastRun] = useState<ShiftRunSummary | null>(null);

  const handleStartShift = () => {
    unlockAudio();
    setWipeLabel('ENTERING STOCKLEY PARK // 6 CALLS');
    setWipeKey((k) => k + 1);
    setShiftKey((k) => k + 1);
    setShiftActive(true);
    setView('shift');
  };

  const handleFinishShift = (summary: ShiftRunSummary) => {
    setWipeLabel('FULL TIME // LEADERBOARD');
    setWipeKey((k) => k + 1);
    setLastRun(summary);
    setShiftActive(false);
    setView('leaderboard');
  };

  const handleNavigate = (next: AppView) => {
    setView(next);
    if (next === 'shift' && !shiftActive) {
      setShiftActive(false);
    }
  };

  return (
    <div className="pl-canvas relative min-h-screen text-zinc-100">
      <div className="broadcast-grid pointer-events-none fixed inset-0 opacity-60" aria-hidden="true" />

      <BroadcastWipe triggerKey={wipeKey} label={wipeLabel} />

      <Header
        view={view}
        onNavigate={handleNavigate}
        qrOpen={qrOpen}
        onQrOpenChange={setQrOpen}
      />

      <main className="relative mx-auto max-w-7xl px-4 pb-16 pt-5 sm:px-6 sm:pt-7">
        {view === 'shift' && !shiftActive && (
          <LandingHero
            playerName={playerName}
            onPlayerNameChange={setPlayerName}
            persona={persona}
            onPersonaChange={setPersona}
            onStart={handleStartShift}
          />
        )}

        {view === 'shift' && shiftActive && (
          <ScenarioShift
            key={shiftKey}
            playerName={playerName}
            persona={persona}
            onFinish={handleFinishShift}
            onQuit={() => setShiftActive(false)}
            onUpload={() => setView('upload')}
          />
        )}

        {view === 'upload' && (
          <UploadStudio persona={persona} onPersonaChange={setPersona} />
        )}

        {view === 'leaderboard' && (
          <LeaderboardView
            run={lastRun}
            onPlayAgain={handleStartShift}
            onUpload={() => setView('upload')}
            onShareQr={() => setQrOpen(true)}
          />
        )}
      </main>

      <footer className="relative mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 border-t border-white/5 px-4 py-4 sm:px-6">
        <span className="font-telemetry text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-600">
          Armchair VAR · Fan-made offside game · Not affiliated with any league
        </span>
        <button
          type="button"
          onClick={() => setView('upload')}
          className="font-telemetry text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500 transition hover:text-[#04f5ff]"
        >
          Submit a custom clip →
        </button>
      </footer>
    </div>
  );
}
