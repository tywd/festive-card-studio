import type { BgmTrackId } from '../types/card';

/**
 * Multi-track zero-dependency Christmas & Festive Web Audio Synthesizer + custom MP3 support.
 * Includes 7 iconic holiday melodies with 5 distinct polyphonic timbres:
 * Music Box, Crystal Harp, Aurora Celesta, Neon Chime, and Warm Fireplace Bell.
 * Unlocked cleanly on first tap in WeChat in-app browser & iOS Safari.
 */

interface MelodyNote {
  freq: number;
  beats: number;
  harmony?: number;
  bass?: number;
}

type InstrumentTimbre = 'music-box' | 'crystal-harp' | 'celesta' | 'neon-bell' | 'warm-chime';

export interface BgmTrackMeta {
  id: BgmTrackId;
  name: string;
  englishName: string;
  timbreLabel: string;
  beatMs: number;
  timbre: InstrumentTimbre;
  notes: MelodyNote[];
}

// Equal-temperament note frequencies (C4 – D6)
const C4 = 261.63;
const D4 = 293.66;
const Eb4 = 311.13;
const E4 = 329.63;
const F4 = 349.23;
const Fs4 = 369.99;
const G4 = 392.0;
const Ab4 = 415.3;
const A4 = 440.0;
const Bb4 = 466.16;
const B4 = 493.88;
const C5 = 523.25;
const Cs5 = 554.37;
const D5 = 587.33;
const Eb5 = 622.25;
const E5 = 659.25;
const F5 = 698.46;
const Fs5 = 739.99;
const G5 = 783.99;
const Ab5 = 830.61;
const A5 = 880.0;
const Bb5 = 932.33;
const B5 = 987.77;
const C6 = 1046.5;

export const BGM_TRACKS: Record<BgmTrackId, BgmTrackMeta> = {
  'we-wish': {
    id: 'we-wish',
    name: '祝你圣诞快乐',
    englishName: 'We Wish You a Merry Christmas',
    timbreLabel: '经典八音盒',
    beatMs: 410,
    timbre: 'music-box',
    notes: [
      { freq: D5, beats: 1, harmony: G4, bass: G4 / 2 },
      { freq: G5, beats: 1, harmony: B4 },
      { freq: G5, beats: 0.5 },
      { freq: A5, beats: 0.5 },
      { freq: G5, beats: 0.5 },
      { freq: Fs5, beats: 0.5 },
      { freq: E5, beats: 1, harmony: C5, bass: C4 },
      { freq: E5, beats: 1, harmony: G4 },
      { freq: E5, beats: 1, harmony: C5 },
      { freq: A5, beats: 1, harmony: E5, bass: A4 / 2 },
      { freq: A5, beats: 0.5 },
      { freq: B5, beats: 0.5 },
      { freq: A5, beats: 0.5 },
      { freq: G5, beats: 0.5 },
      { freq: Fs5, beats: 1, harmony: D5, bass: D4 },
      { freq: D5, beats: 1, harmony: A4 },
      { freq: D5, beats: 1, harmony: D4 },
      { freq: B5, beats: 1, harmony: D5, bass: G4 / 2 },
      { freq: B5, beats: 0.5 },
      { freq: C6, beats: 0.5 },
      { freq: B5, beats: 0.5 },
      { freq: A5, beats: 0.5 },
      { freq: G5, beats: 1, harmony: E4, bass: E4 / 2 },
      { freq: E5, beats: 1, harmony: B4 },
      { freq: D5, beats: 0.5, harmony: C4, bass: C4 },
      { freq: D5, beats: 0.5 },
      { freq: E5, beats: 1, harmony: C5 },
      { freq: A5, beats: 1, harmony: D5, bass: D4 },
      { freq: Fs5, beats: 1, harmony: C5 },
      { freq: G5, beats: 2.5, harmony: B4, bass: G4 / 2 },
    ],
  },
  'jingle-bells': {
    id: 'jingle-bells',
    name: '铃儿响叮当',
    englishName: 'Jingle Bells',
    timbreLabel: '霓虹铃铛琴',
    beatMs: 320,
    timbre: 'neon-bell',
    notes: [
      { freq: E5, beats: 1, harmony: C5, bass: C4 },
      { freq: E5, beats: 1, harmony: G4 },
      { freq: E5, beats: 2, harmony: C5 },
      { freq: E5, beats: 1, harmony: C5, bass: C4 },
      { freq: E5, beats: 1, harmony: G4 },
      { freq: E5, beats: 2, harmony: C5 },
      { freq: E5, beats: 1, harmony: G4, bass: C4 },
      { freq: G5, beats: 1, harmony: C5 },
      { freq: C5, beats: 1.5, harmony: G4 },
      { freq: D5, beats: 0.5 },
      { freq: E5, beats: 3, harmony: C5, bass: C4 },
      { freq: F5, beats: 1, harmony: A4, bass: F4 / 2 },
      { freq: F5, beats: 1, harmony: C5 },
      { freq: F5, beats: 1.5, harmony: A4 },
      { freq: F5, beats: 0.5 },
      { freq: F5, beats: 1, harmony: C5, bass: C4 },
      { freq: E5, beats: 1, harmony: G4 },
      { freq: E5, beats: 1, harmony: C5 },
      { freq: E5, beats: 0.5 },
      { freq: E5, beats: 0.5 },
      { freq: E5, beats: 1, harmony: G4, bass: D4 },
      { freq: D5, beats: 1, harmony: Fs4 },
      { freq: D5, beats: 1, harmony: A4 },
      { freq: E5, beats: 1, harmony: G4 },
      { freq: D5, beats: 2, harmony: B4, bass: G4 / 2 },
      { freq: G5, beats: 2, harmony: D5 },
      { freq: E5, beats: 1, harmony: C5, bass: C4 },
      { freq: E5, beats: 1, harmony: G4 },
      { freq: E5, beats: 2, harmony: C5 },
      { freq: G5, beats: 1, harmony: B4, bass: G4 / 2 },
      { freq: G5, beats: 1, harmony: D5 },
      { freq: F5, beats: 1, harmony: B4 },
      { freq: D5, beats: 1, harmony: G4 },
      { freq: C5, beats: 3, harmony: E4, bass: C4 },
    ],
  },
  'silent-night': {
    id: 'silent-night',
    name: '平安夜',
    englishName: 'Silent Night',
    timbreLabel: '梦幻水晶竖琴',
    beatMs: 520,
    timbre: 'crystal-harp',
    notes: [
      { freq: G4, beats: 1.5, harmony: E4, bass: C4 },
      { freq: A4, beats: 0.5 },
      { freq: G4, beats: 1, harmony: C4 },
      { freq: E4, beats: 3, harmony: C4, bass: C4 / 2 },
      { freq: G4, beats: 1.5, harmony: E4, bass: C4 },
      { freq: A4, beats: 0.5 },
      { freq: G4, beats: 1, harmony: C4 },
      { freq: E4, beats: 3, harmony: C4, bass: C4 / 2 },
      { freq: D5, beats: 2, harmony: G4, bass: G4 / 2 },
      { freq: D5, beats: 1, harmony: B4 },
      { freq: B4, beats: 3, harmony: G4 },
      { freq: C5, beats: 2, harmony: G4, bass: C4 },
      { freq: C5, beats: 1, harmony: E4 },
      { freq: G4, beats: 3, harmony: E4 },
      { freq: A4, beats: 2, harmony: F4, bass: F4 / 2 },
      { freq: A4, beats: 1, harmony: C4 },
      { freq: C5, beats: 1.5, harmony: A4 },
      { freq: B4, beats: 0.5 },
      { freq: A4, beats: 1, harmony: F4 },
      { freq: G4, beats: 1.5, harmony: E4, bass: C4 },
      { freq: A4, beats: 0.5 },
      { freq: G4, beats: 1 },
      { freq: E4, beats: 3, harmony: C4 },
      { freq: D5, beats: 2, harmony: B4, bass: G4 / 2 },
      { freq: D5, beats: 1 },
      { freq: F5, beats: 1.5, harmony: B4 },
      { freq: D5, beats: 0.5 },
      { freq: B4, beats: 1, harmony: G4 },
      { freq: C5, beats: 3, harmony: G4, bass: C4 },
      { freq: E5, beats: 3, harmony: G4 },
      { freq: C5, beats: 1.5, harmony: E4, bass: C4 },
      { freq: G4, beats: 0.5 },
      { freq: E4, beats: 1 },
      { freq: G4, beats: 1.5, harmony: D4, bass: G4 / 2 },
      { freq: F4, beats: 0.5 },
      { freq: D4, beats: 1 },
      { freq: C4, beats: 4, harmony: E4, bass: C4 / 2 },
    ],
  },
  'carol-of-bells': {
    id: 'carol-of-bells',
    name: '钟声颂歌',
    englishName: 'Carol of the Bells',
    timbreLabel: '极光钢片琴',
    beatMs: 250,
    timbre: 'celesta',
    notes: [
      { freq: G5, beats: 1, harmony: D5, bass: G4 / 2 },
      { freq: Fs5, beats: 0.5 },
      { freq: G5, beats: 0.5 },
      { freq: E5, beats: 1, harmony: B4 },
      { freq: G5, beats: 1, harmony: D5, bass: Fs4 / 2 },
      { freq: Fs5, beats: 0.5 },
      { freq: G5, beats: 0.5 },
      { freq: E5, beats: 1, harmony: B4 },
      { freq: G5, beats: 1, harmony: C5, bass: E4 / 2 },
      { freq: Fs5, beats: 0.5 },
      { freq: G5, beats: 0.5 },
      { freq: E5, beats: 1, harmony: B4 },
      { freq: G5, beats: 1, harmony: B4, bass: D4 / 2 },
      { freq: Fs5, beats: 0.5 },
      { freq: G5, beats: 0.5 },
      { freq: E5, beats: 1, harmony: G4 },
      { freq: B5, beats: 1, harmony: G5, bass: E4 / 2 },
      { freq: A5, beats: 0.5 },
      { freq: B5, beats: 0.5 },
      { freq: G5, beats: 1, harmony: E5 },
      { freq: B5, beats: 1, harmony: Fs5, bass: D4 / 2 },
      { freq: A5, beats: 0.5 },
      { freq: B5, beats: 0.5 },
      { freq: G5, beats: 1, harmony: E5 },
      { freq: C6, beats: 1, harmony: G5, bass: C4 },
      { freq: B5, beats: 0.5 },
      { freq: A5, beats: 0.5 },
      { freq: G5, beats: 1, harmony: E5 },
      { freq: Fs5, beats: 1, harmony: D5, bass: B4 / 2 },
      { freq: G5, beats: 0.5 },
      { freq: Fs5, beats: 0.5 },
      { freq: E5, beats: 2, harmony: B4, bass: E4 / 2 },
    ],
  },
  'o-christmas-tree': {
    id: 'o-christmas-tree',
    name: '圣诞树之歌',
    englishName: 'O Christmas Tree',
    timbreLabel: '浪漫竖琴',
    beatMs: 440,
    timbre: 'crystal-harp',
    notes: [
      { freq: C5, beats: 1, harmony: G4 },
      { freq: F5, beats: 1.5, harmony: A4, bass: F4 / 2 },
      { freq: F5, beats: 0.5 },
      { freq: F5, beats: 1, harmony: C5 },
      { freq: G5, beats: 1, harmony: Bb4, bass: C4 },
      { freq: A5, beats: 1.5, harmony: C5, bass: F4 / 2 },
      { freq: A5, beats: 0.5 },
      { freq: A5, beats: 1.5, harmony: F5 },
      { freq: A5, beats: 0.5 },
      { freq: G5, beats: 0.5, harmony: Bb4, bass: C4 },
      { freq: A5, beats: 0.5 },
      { freq: Bb5, beats: 1, harmony: D5 },
      { freq: E5, beats: 1, harmony: Bb4 },
      { freq: G5, beats: 1, harmony: C5 },
      { freq: F5, beats: 2.5, harmony: A4, bass: F4 / 2 },
      { freq: C6, beats: 0.5, harmony: F5 },
      { freq: C6, beats: 0.5 },
      { freq: A5, beats: 0.5 },
      { freq: C6, beats: 1.5, harmony: A5, bass: F4 / 2 },
      { freq: Bb5, beats: 0.5, harmony: D5, bass: Bb4 / 2 },
      { freq: Bb5, beats: 0.5 },
      { freq: G5, beats: 0.5 },
      { freq: Bb5, beats: 2, harmony: G5, bass: C4 },
      { freq: A5, beats: 1, harmony: F5, bass: F4 / 2 },
      { freq: G5, beats: 1, harmony: C5, bass: C4 },
      { freq: F5, beats: 3, harmony: A4, bass: F4 / 2 },
    ],
  },
  'deck-the-halls': {
    id: 'deck-the-halls',
    name: '装饰大厅',
    englishName: 'Deck the Halls',
    timbreLabel: '暖冬壁炉铃',
    beatMs: 330,
    timbre: 'warm-chime',
    notes: [
      { freq: G5, beats: 1.5, harmony: B4, bass: G4 / 2 },
      { freq: Fs5, beats: 0.5 },
      { freq: E5, beats: 1, harmony: C5 },
      { freq: D5, beats: 1, harmony: B4 },
      { freq: C5, beats: 1, harmony: G4, bass: C4 },
      { freq: D5, beats: 1, harmony: A4 },
      { freq: E5, beats: 1, harmony: G4 },
      { freq: C5, beats: 1 },
      { freq: D5, beats: 0.5, harmony: G4, bass: D4 },
      { freq: E5, beats: 0.5 },
      { freq: F5, beats: 0.5 },
      { freq: D5, beats: 0.5 },
      { freq: E5, beats: 1.5, harmony: C5, bass: C4 },
      { freq: D5, beats: 0.5 },
      { freq: C5, beats: 1, harmony: G4 },
      { freq: B4, beats: 1, harmony: G4, bass: G4 / 2 },
      { freq: C5, beats: 2, harmony: E4, bass: C4 },
      { freq: D5, beats: 1.5, harmony: A4, bass: D4 },
      { freq: E5, beats: 0.5 },
      { freq: F5, beats: 1, harmony: A4 },
      { freq: D5, beats: 1 },
      { freq: E5, beats: 1.5, harmony: C5, bass: C4 },
      { freq: F5, beats: 0.5 },
      { freq: G5, beats: 1, harmony: C5 },
      { freq: D5, beats: 1, harmony: B4 },
      { freq: E5, beats: 0.5, harmony: C5, bass: C4 },
      { freq: Fs5, beats: 0.5 },
      { freq: G5, beats: 1, harmony: B4, bass: G4 / 2 },
      { freq: A5, beats: 0.5 },
      { freq: G5, beats: 0.5 },
      { freq: Fs5, beats: 1, harmony: D5, bass: D4 },
      { freq: G5, beats: 2.5, harmony: B4, bass: G4 / 2 },
    ],
  },
  'auld-lang-syne': {
    id: 'auld-lang-syne',
    name: '友谊地久天长',
    englishName: 'Auld Lang Syne',
    timbreLabel: '跨年烟花钟声',
    beatMs: 470,
    timbre: 'celesta',
    notes: [
      { freq: C5, beats: 1, harmony: G4 },
      { freq: F5, beats: 1.5, harmony: A4, bass: F4 / 2 },
      { freq: E5, beats: 0.5 },
      { freq: F5, beats: 1, harmony: C5 },
      { freq: A5, beats: 1, harmony: F5 },
      { freq: G5, beats: 1.5, harmony: Bb4, bass: C4 },
      { freq: F5, beats: 0.5 },
      { freq: G5, beats: 1, harmony: C5 },
      { freq: A5, beats: 1, harmony: E5 },
      { freq: F5, beats: 1.5, harmony: A4, bass: F4 / 2 },
      { freq: F5, beats: 0.5 },
      { freq: A5, beats: 1, harmony: C5 },
      { freq: C6, beats: 1, harmony: F5 },
      { freq: Bb5, beats: 3, harmony: D5, bass: Bb4 / 2 },
      { freq: C6, beats: 1, harmony: F5 },
      { freq: A5, beats: 1.5, harmony: C5, bass: F4 / 2 },
      { freq: F5, beats: 0.5 },
      { freq: F5, beats: 1, harmony: A4 },
      { freq: G5, beats: 1.5, harmony: Bb4, bass: C4 },
      { freq: F5, beats: 0.5 },
      { freq: G5, beats: 1 },
      { freq: A5, beats: 1, harmony: C5 },
      { freq: D5, beats: 1.5, harmony: Bb4, bass: Bb4 / 2 },
      { freq: D5, beats: 0.5 },
      { freq: C5, beats: 1, harmony: G4, bass: C4 },
      { freq: F5, beats: 3, harmony: A4, bass: F4 / 2 },
    ],
  },
};

export const BGM_TRACK_LIST: BgmTrackMeta[] = Object.values(BGM_TRACKS);

// Unused chromatic constants kept exported for easy future melody additions
export const CHROMATIC_REF = { Eb4, Ab4, Cs5, Eb5, Ab5 };

export class FestiveAudioEngine {
  private ctx: AudioContext | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private isPlaying = false;
  private stepTimer: number | null = null;
  private noteIndex = 0;
  private bgmUrl?: string;
  private trackId: BgmTrackId = 'we-wish';

  constructor(bgmUrl?: string, trackId: BgmTrackId = 'we-wish') {
    this.bgmUrl = bgmUrl;
    this.trackId = trackId;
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

  setTrack(trackId: BgmTrackId) {
    if (this.trackId === trackId) return;
    this.trackId = trackId;
    this.noteIndex = 0;
    if (this.isPlaying && !this.bgmUrl) {
      if (this.stepTimer !== null) {
        window.clearTimeout(this.stepTimer);
        this.stepTimer = null;
      }
      this.playShimmerChord();
      this.scheduleNextNote();
    }
  }

  get currentTrack(): BgmTrackMeta {
    return BGM_TRACKS[this.trackId] || BGM_TRACKS['we-wish'];
  }

  get playing(): boolean {
    return this.isPlaying;
  }

  private ensureContext(): AudioContext | null {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    return this.ctx;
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
      const ctx = this.ensureContext();
      if (!ctx) return false;
      if (ctx.state === 'suspended') {
        await ctx.resume();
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

  /** Magical chime played when clicking a hanging photo ornament on the 3D tree */
  playOrnamentChime() {
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      const now = ctx.currentTime;
      [659.25, 880, 1174.66, 1318.5].forEach((freq, idx) => {
        this.triggerNote(freq, now + idx * 0.045, 0.72, 0.042, 'celesta');
      });
    } catch {
      // Ignore audio errors when context is locked
    }
  }

  private playShimmerChord() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      this.triggerNote(freq, now + idx * 0.06, 1.25, 0.052, this.currentTrack.timbre);
    });
  }

  private scheduleNextNote() {
    if (!this.isPlaying || !this.ctx) return;
    const track = this.currentTrack;
    const note = track.notes[this.noteIndex % track.notes.length];
    const durationSec = (note.beats * track.beatMs) / 1000;
    const now = this.ctx.currentTime;

    this.triggerNote(note.freq, now, Math.max(durationSec * 1.5, 0.55), 0.082, track.timbre);
    if (note.harmony) {
      this.triggerWarmPad(note.harmony, now, Math.max(durationSec * 1.65, 0.8), 0.032);
    }
    if (note.bass) {
      this.triggerWarmPad(note.bass, now, Math.max(durationSec * 1.8, 0.95), 0.026);
    }

    this.noteIndex = (this.noteIndex + 1) % track.notes.length;
    this.stepTimer = window.setTimeout(() => {
      this.scheduleNextNote();
    }, note.beats * track.beatMs);
  }

  private triggerNote(
    freq: number,
    startTime: number,
    duration: number,
    peakGain: number,
    timbre: InstrumentTimbre
  ) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const overtoneGain = this.ctx.createGain();

    if (timbre === 'crystal-harp') {
      osc.type = 'triangle';
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 3, startTime);
    } else if (timbre === 'celesta') {
      osc.type = 'sine';
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 4, startTime);
    } else if (timbre === 'neon-bell') {
      osc.type = 'sine';
      overtone.type = 'sawtooth';
      overtone.frequency.setValueAtTime(freq * 2, startTime);
    } else if (timbre === 'warm-chime') {
      osc.type = 'triangle';
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, startTime);
    } else {
      osc.type = 'sine';
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, startTime);
    }

    osc.frequency.setValueAtTime(freq, startTime);

    const overtoneMix =
      timbre === 'neon-bell' ? 0.14 : timbre === 'celesta' ? 0.28 : 0.22;

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(peakGain, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    overtoneGain.gain.setValueAtTime(0.0001, startTime);
    overtoneGain.gain.exponentialRampToValueAtTime(peakGain * overtoneMix, startTime + 0.01);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 0.45);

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
    filter.frequency.setValueAtTime(860, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.09);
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
