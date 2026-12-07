class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public playTone(freq: number, duration: number, type: OscillatorType = 'sine', gainVal = 0.08): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const jitter = 1 + (Math.random() - 0.5) * 0.06;
      osc.type = type;
      osc.frequency.setValueAtTime(freq * jitter, ctx.currentTime);
      gain.gain.setValueAtTime(gainVal, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // Ignore audio autoplay blocks
    }
  }

  public playOrderOpen(side: 'BUY' | 'SELL'): void {
    if (side === 'BUY') {
      this.playTone(520, 0.08, 'triangle', 0.09);
      setTimeout(() => this.playTone(760, 0.12, 'triangle', 0.08), 55);
    } else {
      this.playTone(440, 0.08, 'triangle', 0.09);
      setTimeout(() => this.playTone(320, 0.12, 'triangle', 0.08), 55);
    }
  }

  public playTradeProfit(): void {
    this.playTone(587.33, 0.09, 'sine', 0.09);
    setTimeout(() => this.playTone(880, 0.16, 'sine', 0.1), 70);
  }

  public playTradeLoss(): void {
    this.playTone(260, 0.12, 'sawtooth', 0.06);
    setTimeout(() => this.playTone(190, 0.18, 'sawtooth', 0.05), 90);
  }

  public playUpgrade(): void {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.14, 'triangle', 0.08), idx * 65);
    });
  }

  public playAlert(): void {
    this.playTone(640, 0.09, 'square', 0.04);
    setTimeout(() => this.playTone(640, 0.12, 'square', 0.04), 120);
  }

  public playWarAlert(): void {
    this.playTone(220, 0.15, 'sawtooth', 0.06);
    setTimeout(() => this.playTone(311, 0.18, 'sawtooth', 0.06), 130);
    setTimeout(() => this.playTone(220, 0.22, 'sawtooth', 0.05), 290);
  }

  public playTsunamiAlert(): void {
    this.playTone(392, 0.22, 'triangle', 0.07);
    setTimeout(() => this.playTone(293.66, 0.26, 'triangle', 0.06), 170);
  }

  public playExplosion(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      // Sub-bass impact thump
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(115, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(28, ctx.currentTime + 0.38);
      oscGain.gain.setValueAtTime(0.09, ctx.currentTime);
      oscGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.42);
      osc.connect(oscGain);
      oscGain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.44);

      // Filtered noise burst
      const bufferSize = Math.floor(ctx.sampleRate * 0.32);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(520, ctx.currentTime);
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.07, ctx.currentTime);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.32);
      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(ctx.destination);
      noise.start();
    } catch {
      // Ignore audio autoplay blocks
    }
  }
}

export const soundEngine = new SoundEngine();

