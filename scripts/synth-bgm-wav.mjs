/**
 * Zero-dependency stereo 44.1kHz WAV synthesizer playing ONLY "Jingle Bells" (《铃儿响叮当》)
 * from start to finish — complete Chorus + Verse loop with crisp sleigh-bell overtones & warm chords.
 */
import fs from 'node:fs';

const SAMPLE_RATE = 44100;

const C4 = 261.63;
const D4 = 293.66;
const E4 = 329.63;
const F4 = 349.23;
const Fs4 = 369.99;
const G4 = 392.0;
const A4 = 440.0;
const B4 = 493.88;
const C5 = 523.25;
const D5 = 587.33;
const E5 = 659.25;
const F5 = 698.46;
const G5 = 783.99;
const A5 = 880.0;
const C6 = 1046.5;

// Full "Jingle Bells" (Chorus + Verse) in bright C major
const JINGLE_BELLS_NOTES = [
  // Chorus Part 1: Jingle bells, jingle bells, jingle all the way!
  { freq: E5, beats: 1, harmony: C5, bass: C4 },
  { freq: E5, beats: 1, harmony: G4 },
  { freq: E5, beats: 2, harmony: C5, chime: true },

  { freq: E5, beats: 1, harmony: C5, bass: C4 },
  { freq: E5, beats: 1, harmony: G4 },
  { freq: E5, beats: 2, harmony: C5, chime: true },

  { freq: E5, beats: 1, harmony: G4, bass: C4 },
  { freq: G5, beats: 1, harmony: C5 },
  { freq: C5, beats: 1.5, harmony: E4 },
  { freq: D5, beats: 0.5 },
  { freq: E5, beats: 4, harmony: C5, bass: C4, chime: true },

  // Oh what fun it is to ride in a one-horse open sleigh, hey!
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
  { freq: G5, beats: 2, harmony: D5, chime: true },

  // Chorus Part 2: Jingle bells, jingle bells, jingle all the way!
  { freq: E5, beats: 1, harmony: C5, bass: C4 },
  { freq: E5, beats: 1, harmony: G4 },
  { freq: E5, beats: 2, harmony: C5, chime: true },

  { freq: E5, beats: 1, harmony: C5, bass: C4 },
  { freq: E5, beats: 1, harmony: G4 },
  { freq: E5, beats: 2, harmony: C5, chime: true },

  { freq: E5, beats: 1, harmony: G4, bass: C4 },
  { freq: G5, beats: 1, harmony: C5 },
  { freq: C5, beats: 1.5, harmony: E4 },
  { freq: D5, beats: 0.5 },
  { freq: E5, beats: 4, harmony: C5, bass: C4, chime: true },

  // Oh what fun it is to ride in a one-horse open sleigh!
  { freq: F5, beats: 1, harmony: A4, bass: F4 / 2 },
  { freq: F5, beats: 1, harmony: C5 },
  { freq: F5, beats: 1.5, harmony: A4 },
  { freq: F5, beats: 0.5 },
  { freq: F5, beats: 1, harmony: C5, bass: C4 },
  { freq: E5, beats: 1, harmony: G4 },
  { freq: E5, beats: 1, harmony: C5 },
  { freq: E5, beats: 0.5 },
  { freq: E5, beats: 0.5 },

  { freq: G5, beats: 1, harmony: B4, bass: G4 / 2 },
  { freq: G5, beats: 1, harmony: D5 },
  { freq: F5, beats: 1, harmony: B4 },
  { freq: D5, beats: 1, harmony: G4 },
  { freq: C5, beats: 4, harmony: E4, bass: C4, chime: true },

  // Verse: Dashing through the snow, in a one-horse open sleigh...
  { freq: G4, beats: 1, harmony: E4, bass: C4 },
  { freq: E5, beats: 1, harmony: C5 },
  { freq: D5, beats: 1, harmony: G4 },
  { freq: C5, beats: 1, harmony: E4 },
  { freq: G4, beats: 3, harmony: E4, bass: C4 },
  { freq: G4, beats: 0.5 },
  { freq: G4, beats: 0.5 },

  { freq: G4, beats: 1, harmony: E4, bass: C4 },
  { freq: E5, beats: 1, harmony: C5 },
  { freq: D5, beats: 1, harmony: G4 },
  { freq: C5, beats: 1, harmony: E4 },
  { freq: A4, beats: 4, harmony: F4, bass: F4 / 2 },

  { freq: A4, beats: 1, harmony: F4, bass: F4 / 2 },
  { freq: F5, beats: 1, harmony: C5 },
  { freq: E5, beats: 1, harmony: A4 },
  { freq: D5, beats: 1, harmony: F4 },
  { freq: B4, beats: 4, harmony: G4, bass: G4 / 2 },

  { freq: G5, beats: 1, harmony: B4, bass: G4 / 2 },
  { freq: G5, beats: 1, harmony: D5 },
  { freq: F5, beats: 1, harmony: B4 },
  { freq: D5, beats: 1, harmony: G4 },
  { freq: E5, beats: 4, harmony: C5, bass: C4, chime: true },
];

function addBellVoice(left, right, startSec, durationSec, freq, amp, pan = 0) {
  const startIdx = Math.floor(startSec * SAMPLE_RATE);
  const total = Math.floor(durationSec * SAMPLE_RATE);
  const gainL = amp * Math.cos(((pan + 1) * Math.PI) / 4);
  const gainR = amp * Math.sin(((pan + 1) * Math.PI) / 4);

  for (let i = 0; i < total; i++) {
    const idx = startIdx + i;
    if (idx < 0 || idx >= left.length) break;
    const t = i / SAMPLE_RATE;
    const attack = Math.min(1, t / 0.01);
    const decay = Math.exp(-t * 3.3);
    const overtoneDecay = Math.exp(-t * 7.0);
    const env = attack * decay;
    const sample =
      Math.sin(2 * Math.PI * freq * t) * env +
      Math.sin(2 * Math.PI * freq * 2 * t) * 0.25 * attack * overtoneDecay +
      Math.sin(2 * Math.PI * freq * 3 * t) * 0.09 * attack * overtoneDecay;
    left[idx] += sample * gainL;
    right[idx] += sample * gainR;
  }
}

function addWarmPad(left, right, startSec, durationSec, freq, amp) {
  const startIdx = Math.floor(startSec * SAMPLE_RATE);
  const total = Math.floor(durationSec * SAMPLE_RATE);

  for (let i = 0; i < total; i++) {
    const idx = startIdx + i;
    if (idx < 0 || idx >= left.length) break;
    const t = i / SAMPLE_RATE;
    const attack = Math.min(1, t / 0.08);
    const release = Math.exp(-t * 1.8);
    const env = attack * release;
    const sample =
      (Math.sin(2 * Math.PI * freq * t) * 0.8 +
        Math.sin(2 * Math.PI * freq * 2 * t) * 0.12) *
      env;
    left[idx] += sample * amp;
    right[idx] += sample * amp;
  }
}

/**
 * Synthesize a bright, festive stereo "Jingle Bells" WAV file matching the exact requested duration.
 */
export function writeFestiveBgmWav(outputPath, durationSec) {
  const totalSamples = Math.ceil((durationSec + 0.5) * SAMPLE_RATE);
  const left = new Float32Array(totalSamples);
  const right = new Float32Array(totalSamples);

  // Crisp opening sparkle arpeggio
  [C5, E5, G5, C6].forEach((freq, idx) => {
    addBellVoice(left, right, 0.06 + idx * 0.055, 1.1, freq, 0.13, (idx - 1.5) * 0.25);
  });

  const beatSec = 0.295; // Cheerful upbeat Jingle Bells tempo (~102 BPM half-note)
  let cursor = 0.24;
  let noteIdx = 0;

  while (cursor < durationSec + 0.25) {
    const note = JINGLE_BELLS_NOTES[noteIdx % JINGLE_BELLS_NOTES.length];
    const dur = Math.max(note.beats * beatSec * 1.65, 0.55);
    const pan = Math.sin(noteIdx * 0.65) * 0.28;
    addBellVoice(left, right, cursor, dur, note.freq, 0.23, pan);
    if (note.chime) {
      // Gentle high-octave sleigh sparkle accent on phrase endings
      addBellVoice(left, right, cursor + 0.02, 0.7, note.freq * 2, 0.065, -pan);
    }
    if (note.harmony) {
      addWarmPad(left, right, cursor, dur * 1.2, note.harmony, 0.09);
    }
    if (note.bass) {
      addWarmPad(left, right, cursor, dur * 1.35, note.bass, 0.075);
    }
    cursor += note.beats * beatSec;
    noteIdx++;
  }

  // Smooth fade-in (0.25s) & fade-out (1.3s) + soft limiter
  const fadeInSamples = Math.floor(0.25 * SAMPLE_RATE);
  const fadeOutSamples = Math.floor(1.3 * SAMPLE_RATE);
  const fadeOutStart = Math.max(0, totalSamples - fadeOutSamples);

  const pcm = Buffer.alloc(totalSamples * 4);
  for (let i = 0; i < totalSamples; i++) {
    let gain = 1;
    if (i < fadeInSamples) gain *= i / fadeInSamples;
    if (i > fadeOutStart) gain *= Math.max(0, (totalSamples - i) / fadeOutSamples);

    const l = Math.tanh(left[i] * gain * 1.15);
    const r = Math.tanh(right[i] * gain * 1.15);
    pcm.writeInt16LE(Math.round(l * 32767), i * 4);
    pcm.writeInt16LE(Math.round(r * 32767), i * 4 + 2);
  }

  const header = Buffer.alloc(44);
  const dataSize = pcm.length;
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(2, 22); // Stereo
  header.writeUInt32LE(SAMPLE_RATE, 24);
  header.writeUInt32LE(SAMPLE_RATE * 4, 28);
  header.writeUInt16LE(4, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);

  fs.writeFileSync(outputPath, Buffer.concat([header, pcm]));
  return outputPath;
}
