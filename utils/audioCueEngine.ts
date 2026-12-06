class AudioCueEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(mute: boolean): void {
    this.muted = mute;
    if (mute && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speech cancellation error
      }
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  unlock(): void {
    try {
      if (typeof window === 'undefined') return;
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
    } catch {
      // Non-fatal audio unlock failure
    }
  }

  playTone(freq: number, durationMs: number, wave: OscillatorType = 'sine', gainLevel = 0.25): void {
    if (this.muted || typeof window === 'undefined') return;
    try {
      this.unlock();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      gain.gain.setValueAtTime(gainLevel, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + durationMs / 1000);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + durationMs / 1000);
    } catch {
      // Non-fatal oscillator failure
    }
  }

  playCountdownTick(isGo = false): void {
    if (isGo) {
      this.playTone(1046.5, 280, 'triangle', 0.35);
    } else {
      this.playTone(660, 120, 'sine', 0.22);
    }
  }

  playStartGun(): void {
    this.playTone(1320, 90, 'square', 0.38);
    setTimeout(() => this.playTone(1760, 220, 'sawtooth', 0.35), 40);
  }

  playRepSuccess(): void {
    this.playTone(880, 90, 'sine', 0.26);
  }

  playWarning(): void {
    this.playTone(260, 150, 'sawtooth', 0.3);
    setTimeout(() => this.playTone(210, 180, 'sawtooth', 0.3), 160);
  }

  playFinish(): void {
    this.playTone(659.25, 110, 'triangle', 0.25);
    setTimeout(() => this.playTone(783.99, 110, 'triangle', 0.25), 110);
    setTimeout(() => this.playTone(1046.5, 240, 'triangle', 0.3), 220);
  }

  speak(text: string, interrupt = true): void {
    if (this.muted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      if (interrupt) {
        window.speechSynthesis.cancel();
      }
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-IN';
      utterance.rate = 1.08;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
    } catch {
      // Non-fatal speechSynthesis error
    }
  }
}

export const audioCueEngine = new AudioCueEngine();
