/**
 * Cozy zero-dependency Christmas music-box synthesizer (Web Audio API) + optional MP3 fallback.
 * Designed for WeChat in-app browser & iOS Safari: unlocked cleanly on the first tap ("Open Card").
 */

interface MelodyNote {
  freq: number;
  beats: number;
  harmony?: number;
}

// "We Wish You a Merry Christmas" — warm music-box arrangement (G major, gentle tempo)
const G4 = 392.0;
const A4 = 440.0;
const B4 = 493.88;
const C5 = 523.25;
const D5 = 587.33;
const E5 = 659.25;
const Fs5 = 739.99;
const G5 = 783.99;
const D4 = 293.66;
const E4 = 329.63;
const C4 = 261.63;

const MELODY: MelodyNote[] = [
  { freq: D5, beats: 1, harmony: G4 },
  { freq: G5, beats: 1, harmony: B4 },
  { freq: G5, beats: 0.5 },
  { freq: A4 * 2, beats: 0.5 }, // A5
  { freq: G5, beats: 0.5 },
  { freq: Fs5, beats: 0.5 },
  { freq: E5, beats: 1, harmony: C5 },
  { freq: E5, beats: 1, harmony: G4 },

  { freq: E5, beats: 1, harmony: C5 },
  { freq: A4 * 2, beats: 1, harmony: C5 },
  { freq: A4 * 2, beats: 0.5 },
  { freq: B4 * 2, beats: 0.5 }, // B5
  { freq: A4 * 2, beats: 0.5 },
  { freq: G5, beats: 0.5 },
  { freq: Fs5, beats: 1, harmony: D5 },
  { freq: D5, beats: 1, harmony: A4 },

  { freq: D5, beats: 1, harmony: D4 },
  { freq: B4 * 2, beats: 1, harmony: D5 },
  { freq: B4 * 2, beats: 0.5 },
  { freq: C5 * 2, beats: 0.5 }, // C6
  { freq: B4 * 2, beats: 0.5 },
  { freq: A4 * 2, beats: 0.5 },
  { freq: G5, beats: 1, harmony: E4 },
  { freq: E5, beats: 1, harmony: B4 },

  { freq: D5, beats: 0.5, harmony: C4 },
  { freq: D5, beats: 0.5 },
  { freq: E5, beats: 1, harmony: C5 },
  { freq: A4 * 2, beats: 1, harmony: D5 },
  { freq: Fs5, beats: 1, harmony: C5 },
  { freq: G5, beats: 2.5, harmony: G4 },
];

export class FestiveAudioEngine {
  private ctx: AudioContext | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private isPlaying = false;
  private stepTimer: number | null = null;
  private noteIndex = 0;
  private bgmUrl?: string;

  constructor(bgmUrl?: string) {
    this.bgmUrl = bgmUrl;
  }

  setBgmUrl(url?: string) {
    if (this.bgmUrl === url) return;
    const wasPlaying = this.isPlaying;
    this.stop();
    this.bgmUrl = url;
    if (wasPlaying) {
      void this.start();
    }
  }

  get playing(): boolean {
    return this.isPlaying;
  }

  async start(): Promise<boolean> {
    if (this.isPlaying) return true;

    if (this.bgmUrl) {
      try {
        if (!this.audioEl || this.audioEl.src !== this.bgmUrl) {
          this.audioEl = new Audio(this.bgmUrl);
          this.audioEl.loop = true;
          this.audioEl.volume = 0.55;
        }
        await this.audioEl.play();
        this.isPlaying = true;
        return true;
      } catch {
        // Fallback to Web Audio synthesizer if external audio fails
      }
    }

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return false;

      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }

      this.isPlaying = true;
      this.noteIndex = 0;
      this.playShimmerChord();
      this.scheduleNextNote();
      return true;
    } catch {
      return false;
    }
  }

  stop() {
    this.isPlaying = false;
    if (this.stepTimer !== null) {
      window.clearTimeout(this.stepTimer);
      this.stepTimer = null;
    }
    if (this.audioEl) {
      this.audioEl.pause();
    }
  }

  async toggle(): Promise<boolean> {
    if (this.isPlaying) {
      this.stop();
      return false;
    }
    return this.start();
  }

  /** Soft sparkle bell sweep played when opening the envelope/shutter */
  private playShimmerChord() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      this.triggerBell(freq, now + idx * 0.065, 1.3, 0.055);
    });
  }

  private scheduleNextNote() {
    if (!this.isPlaying || !this.ctx) return;
    const note = MELODY[this.noteIndex % MELODY.length];
    const beatMs = 430;
    const durationSec = (note.beats * beatMs) / 1000;
    const now = this.ctx.currentTime;

    this.triggerBell(note.freq, now, Math.max(durationSec * 1.45, 0.55), 0.085);
    if (note.harmony) {
      this.triggerWarmPad(note.harmony, now, Math.max(durationSec * 1.6, 0.8), 0.032);
    }

    this.noteIndex = (this.noteIndex + 1) % MELODY.length;
    this.stepTimer = window.setTimeout(() => {
      this.scheduleNextNote();
    }, note.beats * beatMs);
  }

  private triggerBell(freq: number, startTime: number, duration: number, peakGain: number) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const overtoneGain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(peakGain, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    overtoneGain.gain.setValueAtTime(0.0001, startTime);
    overtoneGain.gain.exponentialRampToValueAtTime(peakGain * 0.22, startTime + 0.01);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 0.5);

    osc.connect(gain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(startTime);
    overtone.start(startTime);
    osc.stop(startTime + duration + 0.05);
    overtone.stop(startTime + duration + 0.05);
  }

  private triggerWarmPad(freq: number, startTime: number, duration: number, peakGain: number) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }

  destroy() {
    this.stop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
