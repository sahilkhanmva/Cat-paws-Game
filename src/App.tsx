import { useEffect, useRef, useState } from 'react';
import { CatDashEngine } from './game/GameEngine';
import { BIOMES, GameHudSnapshot, loadSaveData } from './game/types';
import { GameHUD } from './components/GameHUD';
import { GameOverModal, MenuOverlay, PauseModal } from './components/Overlays';

function createInitialHud(): GameHudSnapshot {
  const save = loadSaveData();
  return {
    status: 'menu',
    mode: 'classic',
    score: 0,
    highScore: save.highScore,
    isNewHighScore: false,
    runFish: 0,
    bankFish: save.bankFish,
    distance: 0,
    bestDistance: save.bestDistance,
    speedKmh: 44,
    multiplier: 1,
    lives: 1,
    maxLives: 1,
    biome: BIOMES[0],
    activePowerUps: [],
    selectedSkinId: save.selectedSkinId,
    unlockedSkins: save.unlockedSkins,
    muted: save.muted,
    toast: null,
    hitFlash: 0,
    crashReason: '',
  };
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CatDashEngine | null>(null);
  const [hud, setHud] = useState<GameHudSnapshot>(createInitialHud);

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const engine = new CatDashEngine(container, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-slate-950">
      {/* Isolated WebGL canvas mount so React HUD updates never tear down the 3D scene */}
      <div
        ref={canvasMountRef}
        className="absolute inset-0 w-full h-full"
        aria-label="Cat Dash: Crazy Paws 3D Game Viewport"
      />

      {hud.status === 'menu' && (
        <MenuOverlay
          hud={hud}
          onStart={() => engineRef.current?.startRun()}
          onSelectMode={(mode) => engineRef.current?.setGameMode(mode)}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onSelectSkin={(skinId) => engineRef.current?.selectOrUnlockSkin(skinId)}
          onPreviewChange={(open) => engineRef.current?.setCharacterPreviewMode(open)}
        />
      )}

      {(hud.status === 'playing' || hud.status === 'paused') && (
        <GameHUD
          hud={hud}
          onPause={() => engineRef.current?.pauseGame()}
          onToggleMute={() => engineRef.current?.toggleMute()}
        />
      )}

      {hud.status === 'paused' && (
        <PauseModal
          hud={hud}
          onResume={() => engineRef.current?.resumeGame()}
          onRestart={() => engineRef.current?.startRun()}
          onMenu={() => engineRef.current?.returnToMenu()}
          onToggleMute={() => engineRef.current?.toggleMute()}
        />
      )}

      {hud.status === 'gameover' && (
        <GameOverModal
          hud={hud}
          onRestart={() => engineRef.current?.startRun()}
          onMenu={() => engineRef.current?.returnToMenu()}
        />
      )}
    </main>
  );
}
