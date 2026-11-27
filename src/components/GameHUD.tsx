import { Heart, Pause, Volume2, VolumeX } from 'lucide-react';
import { GameHudSnapshot } from '../game/types';
import { GoldenFishIcon } from './TitleLogo';

interface GameHUDProps {
  hud: GameHudSnapshot;
  onPause: () => void;
  onToggleMute: () => void;
}

export function GameHUD({ hud, onPause, onToggleMute }: GameHUDProps) {
  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-3 sm:p-5">
      {/* Subtle impact flash vignette on collision */}
      {hud.hitFlash > 0.01 && (
        <div
          className="fixed inset-0 pointer-events-none bg-rose-600/35"
          style={{ opacity: hud.hitFlash }}
        />
      )}

      {/* TOP BAR: Controls on Left, Score & Fish on Right */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left Cluster */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2 pointer-events-auto">
            <button
              type="button"
              onClick={onPause}
              aria-label="Pause Game"
              className="w-11 h-11 rounded-xl bg-slate-950/82 hover:bg-slate-900 border border-white/15 text-white flex items-center justify-center shadow-lg transition-transform active:scale-95 cursor-pointer"
            >
              <Pause className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={hud.muted ? 'Unmute Sound' : 'Mute Sound'}
              className="w-11 h-11 rounded-xl bg-slate-950/82 hover:bg-slate-900 border border-white/15 text-white flex items-center justify-center shadow-lg transition-transform active:scale-95 cursor-pointer"
            >
              {hud.muted ? <VolumeX className="w-5 h-5 text-slate-400" /> : <Volume2 className="w-5 h-5 text-amber-300" />}
            </button>

            {/* Hearts Display in 3-Lives Mode */}
            {hud.maxLives > 1 && (
              <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-950/82 border border-white/15 shadow-lg">
                {Array.from({ length: hud.maxLives }).map((_, idx) => (
                  <Heart
                    key={idx}
                    className={`w-5 h-5 transition-transform duration-150 ${
                      idx < hud.lives
                        ? 'text-rose-500 fill-rose-500 scale-100'
                        : 'text-slate-600 scale-90'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Clean unboxed Biome & Speed metadata */}
          <div className="px-2.5 py-1 rounded-lg bg-slate-950/65 text-xs font-semibold text-white/95 inline-flex items-center gap-2 w-fit">
            <span style={{ color: hud.biome.accentHex }}>{hud.biome.name}</span>
            <span className="text-white/40" aria-hidden="true">·</span>
            <span className="font-mono-num text-white/85">{hud.speedKmh} km/h</span>
          </div>
        </div>

        {/* Top-Right Cluster: Score, Distance & Golden Fish */}
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-3 px-4 py-2 rounded-2xl bg-slate-950/84 border border-white/15 shadow-lg">
            {hud.multiplier > 1 && (
              <span className="font-display text-lg font-bold text-amber-300 tracking-wide">
                {hud.multiplier}x
              </span>
            )}
            <div className="text-right">
              <div className="font-mono-num text-2xl sm:text-3xl font-bold leading-none text-white tracking-tight">
                {hud.score.toLocaleString()}
              </div>
              <div className="mt-1 flex items-center justify-end gap-2 text-xs text-slate-300 font-medium">
                <span className="font-mono-num">{hud.distance.toLocaleString()}m</span>
                <span className="text-white/30" aria-hidden="true">·</span>
                <span className="font-mono-num">Best {hud.highScore.toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Golden Fish Counter */}
          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-950/84 border border-amber-400/35 shadow-lg">
            <GoldenFishIcon className="w-6 h-5 shrink-0" />
            <span className="font-mono-num text-lg font-bold text-amber-300 leading-none">
              {hud.runFish.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* TOP-CENTER TOAST (Biome Arrival / Power-Up / Milestone) */}
      {hud.toast && (
        <div
          key={hud.toast.id}
          className="fixed top-20 left-1/2 -translate-x-1/2 z-30 animate-toast pointer-events-none"
        >
          <div className="px-5 py-2.5 rounded-2xl bg-slate-950/90 border border-white/15 shadow-xl text-center min-w-[210px]">
            <div
              className="font-display text-lg sm:text-xl font-bold leading-tight"
              style={{ color: hud.toast.accentHex }}
            >
              {hud.toast.title}
            </div>
            <div className="text-xs font-semibold text-slate-200 mt-0.5">
              {hud.toast.subtitle}
            </div>
          </div>
        </div>
      )}

      {/* BOTTOM-CENTER ACTIVE POWER-UP TIMERS */}
      <div className="flex flex-col items-center gap-2 pb-1">
        {hud.activePowerUps.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-2.5 max-w-xl">
            {hud.activePowerUps.map((p) => {
              const pct = Math.max(0, Math.min(100, (p.remaining / p.duration) * 100));
              return (
                <div
                  key={p.type}
                  className="px-3 py-2 rounded-xl bg-slate-950/86 border border-white/15 shadow-lg min-w-[146px]"
                >
                  <div className="flex items-center justify-between gap-3 text-xs font-bold">
                    <span style={{ color: p.hex }}>{p.label}</span>
                    <span className="font-mono-num text-white/90">{p.remaining.toFixed(1)}s</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-[width] duration-75"
                      style={{ width: `${pct}%`, backgroundColor: p.hex }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
