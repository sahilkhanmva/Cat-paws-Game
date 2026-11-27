import { PowerUpType } from './types';

class GameAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private muted = false;
  private musicPlaying = false;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private speedFactor = 1;
  private fishCombo = 0;
  private lastFishTime = 0;

  public init(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.72;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.28;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.85;
      this.sfxGain.connect(this.masterGain);
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, this.ctx.currentTime, 0.02);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setSpeedFactor(factor: number): void {
    this.speedFactor = Math.max(0.95, Math.min(1.42, factor));
  }

  public startMusic(): void {
    this.init();
    if (this.musicPlaying) return;
    this.musicPlaying = true;
    this.musicStep = 0;
    this.scheduleNextBeat();
  }

  public stopMusic(): void {
    this.musicPlaying = false;
    if (this.musicTimer !== null) {
      window.clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private scheduleNextBeat(): void {
    if (!this.musicPlaying) return;
    this.playMusicStep(this.musicStep);
    this.musicStep = (this.musicStep + 1) % 32;
    const baseMs = 152;
    const stepMs = Math.max(104, Math.round(baseMs / this.speedFactor));
    this.musicTimer = window.setTimeout(() => this.scheduleNextBeat(), stepMs);
  }

  private playMusicStep(step: number): void {
    if (!this.ctx || !this.musicGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // Catchy upbeat playful C-major / A-minor arcade funk groove
    const bassNotes = [
      130.81, 0, 130.81, 146.83, 164.81, 0, 196.0, 0,
      174.61, 0, 174.61, 196.0, 164.81, 0, 146.83, 0,
      110.0, 0, 110.0, 130.81, 146.83, 0, 164.81, 0,
      196.0, 0, 196.0, 220.0, 196.0, 0, 146.83, 0,
    ];
    const leadNotes = [
      523.25, 0, 659.25, 587.33, 659.25, 783.99, 0, 659.25,
      698.46, 0, 659.25, 587.33, 523.25, 0, 392.0, 0,
      440.0, 0, 523.25, 587.33, 659.25, 0, 587.33, 523.25,
      587.33, 659.25, 783.99, 880.0, 783.99, 0, 659.25, 0,
    ];

    const bass = bassNotes[step];
    if (bass > 0) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(bass, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.15);
    }

    const lead = leadNotes[step];
    if (lead > 0) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(lead, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1850, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.085, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.14);
    }

    // Punchy kick on 0, 4, 8, 12...
    if (step % 4 === 0) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(135, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.09);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.11);
    }

    // Crisp offbeat hi-hat on odd steps
    if (step % 2 === 1) {
      this.playNoiseBurst(0.025, 6500, 0.045, this.musicGain);
    }
  }

  private playNoiseBurst(
    duration: number,
    filterFreq: number,
    volume: number,
    dest: AudioNode,
  ): void {
    if (!this.ctx) return;
    const bufferSize = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    source.start(now);
  }

  public playMeow(mood: 'happy' | 'excited' | 'bonk' | 'sad' = 'happy'): void {
    this.init();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const formant = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    formant.type = 'bandpass';
    formant.Q.value = 4.2;

    if (mood === 'happy') {
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(860, now + 0.09);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.25);
      formant.frequency.setValueAtTime(1100, now);
      formant.frequency.exponentialRampToValueAtTime(2100, now + 0.1);
      formant.frequency.exponentialRampToValueAtTime(1250, now + 0.26);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(formant);
      formant.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.3);
    } else if (mood === 'excited') {
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(1060, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.18);
      formant.frequency.setValueAtTime(1400, now);
      formant.frequency.exponentialRampToValueAtTime(2500, now + 0.09);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(formant);
      formant.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.22);
    } else if (mood === 'bonk') {
      // Funny startled cat yowl
      osc.frequency.setValueAtTime(920, now);
      osc.frequency.exponentialRampToValueAtTime(1250, now + 0.07);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.32);
      formant.frequency.setValueAtTime(2300, now);
      formant.frequency.exponentialRampToValueAtTime(950, now + 0.32);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.28, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.connect(formant);
      formant.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.36);
    } else {
      // Comedic downward sad meow on game over
      osc.frequency.setValueAtTime(680, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.48);
      formant.frequency.setValueAtTime(1750, now);
      formant.frequency.exponentialRampToValueAtTime(820, now + 0.48);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      osc.connect(formant);
      formant.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.52);
    }
  }

  public playFootstep(stepIndex: number): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    const base = stepIndex % 2 === 0 ? 155 : 180;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.038);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.042);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  public playFishPickup(): void {
    this.init();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastFishTime < 0.55) {
      this.fishCombo = Math.min(10, this.fishCombo + 1);
    } else {
      this.fishCombo = 0;
    }
    this.lastFishTime = now;

    const semitoneRatio = Math.pow(2, this.fishCombo / 12);
    const baseFreq = 698.46 * semitoneRatio; // F5 climbing up!

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(baseFreq, now);
    osc1.frequency.setValueAtTime(baseFreq * 1.25, now + 0.045);
    osc2.frequency.setValueAtTime(baseFreq * 2, now);
    osc2.frequency.setValueAtTime(baseFreq * 2.5, now + 0.045);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.sfxGain);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.17);
    osc2.stop(now + 0.17);
  }

  public playJump(isSuper = false): void {
    this.init();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = isSuper ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(isSuper ? 260 : 210, now);
    osc.frequency.exponentialRampToValueAtTime(isSuper ? 880 : 540, now + (isSuper ? 0.22 : 0.14));
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isSuper ? 0.24 : 0.16));
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  public playSlide(): void {
    this.init();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(115, now + 0.15);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.17);
    this.playNoiseBurst(0.14, 1400, 0.11, this.sfxGain);
  }

  public playLaneSwitch(): void {
    this.init();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.065);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playPowerUp(type: PowerUpType): void {
    this.init();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes =
      type === 'rocket'
        ? [440, 554.37, 659.25, 880]
        : type === 'flying'
          ? [523.25, 659.25, 783.99, 1046.5]
          : [493.88, 622.25, 739.99, 987.77];

    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.22, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.2);
    });
    this.playMeow('excited');
  }

  public playShieldBreak(): void {
    this.init();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.24);
    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.28);
    this.playNoiseBurst(0.18, 2200, 0.18, this.sfxGain);
  }

  public playCollision(fatal: boolean): void {
    this.init();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(170, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.26);
    gain.gain.setValueAtTime(0.36, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.3);
    this.playNoiseBurst(0.2, 600, 0.26, this.sfxGain);
    this.playMeow(fatal ? 'sad' : 'bonk');
  }

  public playMilestone(): void {
    this.init();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    chord.forEach((f, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.065;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.2, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.34);
    });
  }

  public playSplash(): void {
    this.init();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    this.playNoiseBurst(0.22, 1200, 0.2, this.sfxGain);
  }
}

export const gameAudio = new GameAudioEngine();
