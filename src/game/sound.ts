class GameAudio {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume = 0.08,
    delay = 0,
    freqEnd?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  click() {
    this.playTone(480, 0.06, 'sine', 0.045, 0, 320);
  }

  coin() {
    this.playTone(880, 0.11, 'sine', 0.06, 0, 1175);
    this.playTone(1320, 0.16, 'triangle', 0.05, 0.07, 1480);
  }

  build() {
    this.playTone(180, 0.12, 'triangle', 0.09, 0, 95);
    this.playTone(330, 0.16, 'sine', 0.06, 0.09, 440);
  }

  complete() {
    this.playTone(523.25, 0.16, 'triangle', 0.06, 0);
    this.playTone(659.25, 0.18, 'triangle', 0.06, 0.09);
    this.playTone(783.99, 0.28, 'triangle', 0.07, 0.18);
  }

  march() {
    // War drum + desert brass hint
    this.playTone(110, 0.22, 'sine', 0.12, 0, 58);
    this.playTone(110, 0.18, 'sine', 0.1, 0.18, 62);
    this.playTone(293.66, 0.38, 'sawtooth', 0.035, 0.12, 329.63);
  }

  victory() {
    // Arabian Hijaz-inspired celebratory triad flourish
    this.playTone(293.66, 0.2, 'triangle', 0.08, 0);
    this.playTone(369.99, 0.2, 'triangle', 0.08, 0.11);
    this.playTone(440.0, 0.22, 'triangle', 0.09, 0.22);
    this.playTone(587.33, 0.48, 'triangle', 0.1, 0.34);
  }

  defeat() {
    this.playTone(261.63, 0.26, 'sawtooth', 0.05, 0, 220);
    this.playTone(207.65, 0.45, 'sawtooth', 0.05, 0.2, 146.83);
  }
}

export const gameAudio = new GameAudio();
