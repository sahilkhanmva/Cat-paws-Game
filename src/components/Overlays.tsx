import { useState } from 'react';
import {
  Check,
  Home,
  Lock,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CHARACTER_SKINS, GameHudSnapshot, GameMode } from '../game/types';
import { CatPawIcon, GoldenFishIcon, TitleLogo } from './TitleLogo';

interface MenuOverlayProps {
  hud: GameHudSnapshot;
  onStart: () => void;
  onSelectMode: (mode: GameMode) => void;
  onToggleMute: () => void;
  onSelectSkin: (skinId: string) => void;
  onPreviewChange: (open: boolean) => void;
}

export function MenuOverlay({
  hud,
  onStart,
  onSelectMode,
  onToggleMute,
  onSelectSkin,
  onPreviewChange,
}: MenuOverlayProps) {
  const [charsOpen, setCharsOpen] = useState(false);

  const toggleChars = (open: boolean) => {
    setCharsOpen(open);
    onPreviewChange(open);
  };

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-4 sm:p-6">
      {/* Subtle top & bottom gradient scrims for crisp legibility without obstructing Max in the center */}
      <div className="fixed inset-x-0 top-0 h-44 bg-gradient-to-b from-slate-950/65 via-slate-950/25 to-transparent pointer-events-none -z-10" />
      <div className="fixed inset-x-0 bottom-0 h-56 bg-gradient-to-t from-slate-950/82 via-slate-950/38 to-transparent pointer-events-none -z-10" />

      {/* Top Row: Quiet Stats on Left, Sound Toggle on Right */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-4 px-4 py-2 rounded-2xl bg-slate-950/82 border border-white/15 shadow-lg">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-xs font-semibold text-slate-300">Best</span>
            <span className="font-mono-num text-sm font-bold text-white">
              {hud.highScore.toLocaleString()}
            </span>
          </div>
          <span className="text-white/25" aria-hidden="true">·</span>
          <div className="flex items-center gap-1.5">
            <GoldenFishIcon className="w-5 h-4 shrink-0" />
            <span className="font-mono-num text-sm font-bold text-amber-300">
              {hud.bankFish.toLocaleString()}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={hud.muted ? 'Unmute Sound' : 'Mute Sound'}
          className="pointer-events-auto w-11 h-11 rounded-xl bg-slate-950/82 hover:bg-slate-900 border border-white/15 text-white flex items-center justify-center shadow-lg transition-transform active:scale-95 cursor-pointer"
        >
          {hud.muted ? <VolumeX className="w-5 h-5 text-slate-400" /> : <Volume2 className="w-5 h-5 text-amber-300" />}
        </button>
      </div>

      {/* Upper-Center Title Lockup (folds away nicely when inspecting characters!) */}
      {!charsOpen && (
        <div className="flex flex-col items-center -mt-4 sm:-mt-6">
          <TitleLogo />
        </div>
      )}

      {/* Spacer keeps live 3D Max 100% unobstructed in the center viewport! */}
      <div className="flex-1" />

      {/* Bottom Dock: Either Main Play Controls OR Character Selector Drawer */}
      <div className="flex flex-col items-center gap-3 pointer-events-auto">
        {charsOpen ? (
          <div className="w-full max-w-2xl rounded-2xl bg-slate-950/92 border border-white/15 p-4 shadow-2xl animate-pop-in">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="font-display text-xl font-bold text-white leading-tight">
                  Choose Your Cat
                </h2>
                <p className="text-xs text-slate-300">
                  Collect Golden Fish during runs to unlock new outfits
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggleChars(false)}
                aria-label="Close character selector"
                className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {CHARACTER_SKINS.map((skin) => {
                const unlocked = hud.unlockedSkins.includes(skin.id);
                const selected = hud.selectedSkinId === skin.id;
                const canAfford = hud.bankFish >= skin.cost;

                return (
                  <button
                    key={skin.id}
                    type="button"
                    onClick={() => onSelectSkin(skin.id)}
                    disabled={!unlocked && !canAfford}
                    className={`rounded-xl p-3 text-left border transition-all cursor-pointer ${
                      selected
                        ? 'bg-blue-600/35 border-amber-400 shadow-md'
                        : unlocked
                          ? 'bg-slate-900/90 border-white/15 hover:border-white/35'
                          : canAfford
                            ? 'bg-slate-900/90 border-amber-400/50 hover:border-amber-300'
                            : 'bg-slate-900/60 border-white/10 opacity-65 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: skin.badgeHex }}
                      >
                        <CatPawIcon className="w-4 h-4" />
                      </span>
                      {selected ? (
                        <Check className="w-4 h-4 text-amber-300 shrink-0" />
                      ) : !unlocked ? (
                        <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                      ) : null}
                    </div>
                    <div className="mt-2 font-display text-base font-bold text-white truncate">
                      {skin.name}
                    </div>
                    <div className="text-[11px] text-slate-300 truncate">{skin.title}</div>
                    <div className="mt-2 text-xs font-bold flex items-center gap-1">
                      {selected ? (
                        <span className="text-amber-300">Selected</span>
                      ) : unlocked ? (
                        <span className="text-sky-300">Equip</span>
                      ) : (
                        <>
                          <GoldenFishIcon className="w-4 h-3.5" />
                          <span className={`font-mono-num ${canAfford ? 'text-amber-300' : 'text-slate-400'}`}>
                            {skin.cost}
                          </span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 w-full max-w-lg">
            {/* Primary Play Row */}
            <div className="flex flex-wrap items-center justify-center gap-3 w-full">
              <button
                type="button"
                onClick={onStart}
                className="flex-1 min-w-[200px] max-w-[260px] h-14 px-8 rounded-2xl bg-gradient-to-b from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-display text-2xl font-bold tracking-wide shadow-[0_6px_0_#9a3412,0_12px_28px_rgba(249,115,22,0.45)] active:translate-y-0.5 transition-all flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap"
              >
                <Play className="w-6 h-6 fill-slate-950" />
                Play Now
              </button>

              <button
                type="button"
                onClick={() => toggleChars(true)}
                className="h-14 px-5 rounded-2xl bg-slate-950/88 hover:bg-slate-900 border border-white/20 text-white font-bold text-sm shadow-lg flex items-center gap-2 transition-transform active:scale-95 cursor-pointer whitespace-nowrap"
              >
                <Users className="w-4 h-4 text-sky-400" />
                Characters
              </button>
            </div>

            {/* Clean Segmented Mode Switcher */}
            <div className="inline-flex items-center p-1 rounded-xl bg-slate-950/86 border border-white/15 shadow-lg">
              <button
                type="button"
                onClick={() => onSelectMode('classic')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  hud.mode === 'classic'
                    ? 'bg-blue-600 text-white shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Classic (1 Life)
              </button>
              <button
                type="button"
                onClick={() => onSelectMode('lives')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  hud.mode === 'lives'
                    ? 'bg-rose-500 text-white shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Crazy Paws (3 Lives)
              </button>
            </div>

            {/* Single Flat Control-Hint Line */}
            <p className="text-xs font-medium text-white/85 text-center tracking-wide drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
              Swipe or Arrow Keys / WASD · Space Jump · Down Slide · Esc Pause
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

interface PauseModalProps {
  hud: GameHudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onMenu: () => void;
  onToggleMute: () => void;
}

export function PauseModal({
  hud,
  onResume,
  onRestart,
  onMenu,
  onToggleMute,
}: PauseModalProps) {
  return (
    <div className="fixed inset-0 z-30 bg-slate-950/65 flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-3xl bg-slate-900 border border-white/15 p-6 shadow-2xl animate-pop-in">
        <div className="text-center">
          <h2 className="font-display text-3xl font-bold text-white">Game Paused</h2>
          <p className="mt-1 text-sm text-slate-300">
            {hud.biome.name} · <span className="font-mono-num">{hud.distance}m</span>
          </p>
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full h-12 rounded-xl bg-gradient-to-b from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-display text-lg font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-5 h-5 fill-slate-950" />
            Resume Run
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="w-full h-11 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Restart
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onToggleMute}
              className="h-11 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              {hud.muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-amber-300" />}
              {hud.muted ? 'Sound Off' : 'Sound On'}
            </button>
            <button
              type="button"
              onClick={onMenu}
              className="h-11 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Home className="w-4 h-4" />
              Main Menu
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface GameOverModalProps {
  hud: GameHudSnapshot;
  onRestart: () => void;
  onMenu: () => void;
}

export function GameOverModal({ hud, onRestart, onMenu }: GameOverModalProps) {
  return (
    <div className="fixed inset-0 z-30 pointer-events-none flex flex-col justify-end sm:justify-center sm:items-end p-4 sm:p-8">
      {/* Keep Max clearly visible on the left/top performing his funny dizzy or victory-dance animation! */}
      <div className="pointer-events-auto w-full max-w-md rounded-3xl bg-slate-950/92 border border-white/15 p-6 shadow-2xl animate-pop-in">
        <div className="flex items-start justify-between gap-3">
          <div>
            {hud.isNewHighScore ? (
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 mb-1">
                <Sparkles className="w-4 h-4" />
                New High Score!
              </div>
            ) : (
              <div className="text-xs font-semibold text-rose-400 mb-1">
                Bumped into {hud.crashReason || 'Obstacle'}
              </div>
            )}
            <h2 className="font-display text-3xl font-bold text-white leading-tight">
              {hud.isNewHighScore ? 'Purr-fect Run!' : 'Meow-ch!'}
            </h2>
          </div>

          <div className="text-right">
            <div className="text-xs font-semibold text-slate-400">High Score</div>
            <div className="font-mono-num text-lg font-bold text-amber-300">
              {hud.highScore.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Clean 3-column Run Breakdown */}
        <div className="mt-5 grid grid-cols-3 gap-2.5 border-y border-white/10 py-4">
          <div>
            <div className="text-xs font-medium text-slate-400">Score</div>
            <div className="mt-1 font-mono-num text-xl font-bold text-white">
              {hud.score.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-slate-400">Distance</div>
            <div className="mt-1 font-mono-num text-xl font-bold text-sky-300">
              {hud.distance.toLocaleString()}m
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-slate-400">Golden Fish</div>
            <div className="mt-1 flex items-center gap-1.5">
              <GoldenFishIcon className="w-5 h-4 shrink-0" />
              <span className="font-mono-num text-xl font-bold text-amber-300">
                +{hud.runFish.toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between text-xs text-slate-300">
          <span>Total Fish Bank</span>
          <span className="inline-flex items-center gap-1.5 font-mono-num font-bold text-amber-300">
            <GoldenFishIcon className="w-4 h-3.5" />
            {hud.bankFish.toLocaleString()}
          </span>
        </div>

        <div className="mt-5 flex items-center gap-3">
          <button
            type="button"
            onClick={onRestart}
            className="flex-1 h-12 rounded-2xl bg-gradient-to-b from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-display text-lg font-bold shadow-[0_4px_0_#9a3412] active:translate-y-0.5 transition-all flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-5 h-5" />
            Run Again
          </button>

          <button
            type="button"
            onClick={onMenu}
            className="h-12 px-5 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-white/15 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Home className="w-4 h-4" />
            Menu
          </button>
        </div>
      </div>
    </div>
  );
}
