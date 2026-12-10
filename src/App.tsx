import { useState } from 'react';
import Header, { type AppView } from './components/Header';
import LandingHero, { randomHandle } from './components/LandingHero';
import ScenarioShift, { type ShiftRunSummary } from './components/ScenarioShift';
import LeaderboardView from './components/LeaderboardView';
import UploadStudio from './components/UploadStudio';
import { unlockAudio } from './lib/audio';
import type { RefereePersona } from './types/var';

export default function App() {
  const [view, setView] = useState<AppView>('shift');
  const [shiftActive, setShiftActive] = useState(false);
  const [shiftKey, setShiftKey] = useState(0);
  const [qrOpen, setQrOpen] = useState(false);

  const [playerName, setPlayerName] = useState<string>(() => randomHandle());
  const [persona, setPersona] = useState<RefereePersona>('stockley_park_pedant');
  const [lastRun, setLastRun] = useState<ShiftRunSummary | null>(null);

  const handleStartShift = () => {
    unlockAudio();
    setShiftKey((k) => k + 1);
    setShiftActive(true);
    setView('shift');
  };

  const handleFinishShift = (summary: ShiftRunSummary) => {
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
    <div className="broadcast-grid relative min-h-screen bg-zinc-950 text-zinc-100">
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-80 bg-gradient-to-b from-purple-900/20 via-purple-950/5 to-transparent"
        aria-hidden="true"
      />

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
            onUpload={() => setView('upload')}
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
    </div>
  );
}
