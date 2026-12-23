import type { SlideTransitionId } from './socialCampaign';

export type BuiltInMusicId = 'none' | 'tech_pulse' | 'academic_inspire' | 'ceremony_grand';

export interface BuiltInMusicMeta {
  id: BuiltInMusicId;
  label: string;
  hint: string;
}

export const BUILT_IN_MUSIC_TRACKS: BuiltInMusicMeta[] = [
  { id: 'none', label: 'بدون موسيقى مدمجة', hint: 'يستخدم المؤثرات الصوتية فقط أو ملفك المرفوع' },
  { id: 'tech_pulse', label: 'نبض تقني حديث', hint: 'مناسبة للريلز والفعاليات التقنية والهاكاثون' },
  { id: 'academic_inspire', label: 'إلهام أكاديمي', hint: 'هادئة وملهمة للعروض والتقارير والإنجازات' },
  { id: 'ceremony_grand', label: 'مراسم رسمية فخمة', hint: 'مناسبة للبيانات الرسمية والافتتاحيات والتكريم' },
];

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedCtx || sharedCtx.state === 'closed') {
    sharedCtx = new Ctx();
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function createNoiseBuffer(ctx: BaseAudioContext, durationSec: number): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sampleRate * durationSec));
  const buf = ctx.createBuffer(1, length, sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buf;
}

function scheduleWhoosh(
  ctx: BaseAudioContext,
  dest: AudioNode,
  startTime: number,
  durationSec: number,
  startFreq: number,
  peakFreq: number,
  endFreq: number,
  gainPeak: number,
  panStart = 0,
  panEnd = 0
) {
  const src = ctx.createBufferSource();
  src.buffer = createNoiseBuffer(ctx, durationSec + 0.05);

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.setValueAtTime(1.8, startTime);
  filter.frequency.setValueAtTime(startFreq, startTime);
  filter.frequency.exponentialRampToValueAtTime(Math.max(80, peakFreq), startTime + durationSec * 0.48);
  filter.frequency.exponentialRampToValueAtTime(Math.max(60, endFreq), startTime + durationSec);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(gainPeak, startTime + durationSec * 0.38);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

  let tail: AudioNode = gain;
  if ('createStereoPanner' in ctx) {
    const panner = (ctx as AudioContext).createStereoPanner();
    panner.pan.setValueAtTime(panStart, startTime);
    panner.pan.linearRampToValueAtTime(panEnd, startTime + durationSec);
    gain.connect(panner);
    tail = panner;
  }

  src.connect(filter);
  filter.connect(gain);
  tail.connect(dest);
  src.start(startTime);
  src.stop(startTime + durationSec + 0.04);
}

function scheduleTone(
  ctx: BaseAudioContext,
  dest: AudioNode,
  freq: number,
  startTime: number,
  durationSec: number,
  type: OscillatorType,
  gainPeak: number,
  freqEnd?: number
) {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);
  if (freqEnd) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), startTime + durationSec);
  }

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(gainPeak, startTime + Math.min(0.05, durationSec * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

  osc.connect(gain);
  gain.connect(dest);
  osc.start(startTime);
  osc.stop(startTime + durationSec + 0.04);
}

/**
 * Schedules a custom studio-crafted SFX signature tailored to each Pro/Classic transition.
 * Works both for live browser preview AND offline/real-time MediaRecorder video export!
 */
export function scheduleTransitionSfxOnContext(
  ctx: BaseAudioContext,
  dest: AudioNode,
  transitionId: SlideTransitionId,
  startTime: number,
  volume = 0.65
) {
  const v = Math.max(0.05, Math.min(1, volume));

  if (transitionId === 'itsu_morph') {
    // Signature ITSU logo morph: silky air whoosh + deep sub swell + crystal lock chime
    scheduleWhoosh(ctx, dest, startTime, 0.85, 240, 1400, 320, 0.22 * v, 0.5, -0.35);
    scheduleTone(ctx, dest, 110, startTime + 0.02, 0.65, 'sine', 0.22 * v, 55);
    scheduleTone(ctx, dest, 523.25, startTime + 0.18, 0.55, 'triangle', 0.09 * v, 659.25);
    scheduleTone(ctx, dest, 783.99, startTime + 0.36, 0.5, 'sine', 0.08 * v);
    scheduleTone(ctx, dest, 1046.5, startTime + 0.54, 0.45, 'sine', 0.07 * v);
    return;
  }

  if (transitionId === 'hex_mosaic') {
    // Honeycomb cascading tech arpeggio matching diagonal hex reveal
    scheduleWhoosh(ctx, dest, startTime, 0.72, 420, 1900, 620, 0.13 * v, 0.7, -0.7);
    const notes = [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66];
    notes.forEach((n, idx) => {
      scheduleTone(ctx, dest, n, startTime + idx * 0.075, 0.26, 'triangle', 0.07 * v);
    });
    return;
  }

  if (transitionId === 'cube_3d') {
    // Heavy perspective cube turn: panned deep whoosh + crisp tactile snap
    scheduleWhoosh(ctx, dest, startTime, 0.78, 180, 920, 160, 0.28 * v, 0.85, -0.85);
    scheduleTone(ctx, dest, 140, startTime + 0.05, 0.42, 'sine', 0.24 * v, 48);
    scheduleTone(ctx, dest, 320, startTime + 0.62, 0.14, 'triangle', 0.12 * v, 95);
    return;
  }

  if (transitionId === 'parallax_curtain') {
    // Opposing dual-layer architectural slides
    scheduleWhoosh(ctx, dest, startTime, 0.68, 300, 1250, 260, 0.18 * v, -0.75, 0.75);
    scheduleWhoosh(ctx, dest, startTime + 0.08, 0.65, 220, 980, 220, 0.16 * v, 0.75, -0.75);
    scheduleTone(ctx, dest, 220, startTime + 0.1, 0.45, 'sine', 0.1 * v, 165);
    return;
  }

  if (transitionId === 'iris_prism') {
    // Optical prism shimmering glass chord
    scheduleWhoosh(ctx, dest, startTime, 0.76, 650, 2400, 900, 0.14 * v);
    scheduleTone(ctx, dest, 440, startTime + 0.08, 0.6, 'sine', 0.08 * v);
    scheduleTone(ctx, dest, 554.37, startTime + 0.16, 0.56, 'sine', 0.07 * v);
    scheduleTone(ctx, dest, 659.25, startTime + 0.24, 0.52, 'triangle', 0.07 * v);
    scheduleTone(ctx, dest, 880, startTime + 0.34, 0.48, 'sine', 0.06 * v);
    return;
  }

  if (transitionId === 'ribbon_sweep') {
    // High-energy broadcast whip-whoosh + crisp punch
    scheduleWhoosh(ctx, dest, startTime, 0.56, 380, 2600, 420, 0.26 * v, 0.9, -0.9);
    scheduleTone(ctx, dest, 180, startTime + 0.18, 0.28, 'triangle', 0.2 * v, 58);
    scheduleTone(ctx, dest, 932.33, startTime + 0.26, 0.25, 'sine', 0.07 * v);
    return;
  }

  // Classic smooth transitions: light refined whoosh/chime
  if (transitionId === 'wipe_diagonal' || transitionId === 'slide_rtl') {
    scheduleWhoosh(ctx, dest, startTime, 0.48, 320, 1200, 260, 0.15 * v, 0.45, -0.45);
    return;
  }
  if (transitionId === 'circle_reveal' || transitionId === 'zoom_brand') {
    scheduleWhoosh(ctx, dest, startTime, 0.52, 260, 1100, 380, 0.14 * v);
    scheduleTone(ctx, dest, 523.25, startTime + 0.18, 0.34, 'sine', 0.06 * v);
    return;
  }
  scheduleWhoosh(ctx, dest, startTime, 0.42, 400, 880, 320, 0.09 * v);
}

export function playLiveTransitionSfx(transitionId: SlideTransitionId, volume = 0.65) {
  const ctx = getAudioContext();
  if (!ctx) return;
  scheduleTransitionSfxOnContext(ctx, ctx.destination, transitionId, ctx.currentTime + 0.01, volume);
}

/**
 * Generates a crisp, royalty-free stereo AudioBuffer loop for any built-in ITSU music bed.
 * Plays smoothly in Live Preview AND mixes directly into exported MP4/WebM videos!
 */
export async function renderBuiltInMusicBuffer(
  musicId: BuiltInMusicId,
  durationSec = 16
): Promise<AudioBuffer | null> {
  if (musicId === 'none' || typeof OfflineAudioContext === 'undefined') return null;

  const sampleRate = 44100;
  const totalFrames = Math.ceil(sampleRate * Math.max(4, durationSec));
  const offline = new OfflineAudioContext(2, totalFrames, sampleRate);
  const master = offline.createGain();
  master.gain.setValueAtTime(0.001, 0);
  master.gain.linearRampToValueAtTime(0.55, 0.6);
  master.gain.setValueAtTime(0.55, Math.max(0.7, durationSec - 0.8));
  master.gain.linearRampToValueAtTime(0.001, durationSec);
  master.connect(offline.destination);

  const lowpass = offline.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.setValueAtTime(musicId === 'tech_pulse' ? 2200 : musicId === 'academic_inspire' ? 1800 : 1200, 0);
  lowpass.connect(master);

  if (musicId === 'tech_pulse') {
    // 116 BPM modern tech arpeggio + warm pad
    const beat = 60 / 116;
    const chords = [
      [130.81, 196.0, 261.63, 329.63], // Cmaj
      [110.0, 164.81, 220.0, 261.63],  // Am
      [146.83, 220.0, 293.66, 349.23], // Dm
      [98.0, 146.83, 196.0, 246.94],   // G
    ];
    for (let t = 0; t < durationSec; t += beat * 4) {
      const chord = chords[Math.floor(t / (beat * 4)) % chords.length];
      chord.forEach((f, idx) => {
        if (idx === 0) scheduleTone(offline, lowpass, f, t, beat * 3.8, 'triangle', 0.14);
        else scheduleTone(offline, lowpass, f, t, beat * 3.8, 'sine', 0.055);
      });
      // Soft rhythmic 8th-note synth plucks
      for (let s = 0; s < 8; s++) {
        const pt = t + s * (beat / 2);
        if (pt >= durationSec) break;
        const note = chord[(s % 3) + 1] * (s % 4 === 3 ? 2 : 1);
        scheduleTone(offline, lowpass, note, pt, beat * 0.38, 'triangle', 0.048);
        if (s % 2 === 0) {
          scheduleTone(offline, lowpass, 95, pt, 0.14, 'sine', 0.13, 42);
        }
      }
    }
  } else if (musicId === 'academic_inspire') {
    // Gentle inspiring warm piano-pad progression
    const bar = 2.6;
    const chords = [
      [261.63, 329.63, 392.0, 493.88],
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 349.23],
      [196.0, 246.94, 293.66, 392.0],
    ];
    for (let t = 0; t < durationSec; t += bar) {
      const ch = chords[Math.floor(t / bar) % chords.length];
      ch.forEach((f, idx) => {
        scheduleTone(offline, lowpass, f, t + idx * 0.18, bar * 0.95, 'sine', 0.075);
      });
      scheduleTone(offline, lowpass, ch[0] / 2, t, bar * 0.95, 'triangle', 0.11);
    }
  } else if (musicId === 'ceremony_grand') {
    // Deep regal executive chords
    const bar = 3.2;
    const chords = [
      [130.81, 196.0, 261.63],
      [110.0, 164.81, 220.0],
      [87.31, 130.81, 174.61],
      [98.0, 146.83, 196.0],
    ];
    for (let t = 0; t < durationSec; t += bar) {
      const ch = chords[Math.floor(t / bar) % chords.length];
      ch.forEach((f, idx) => {
        scheduleTone(offline, lowpass, f, t, bar * 1.05, idx === 0 ? 'triangle' : 'sine', idx === 0 ? 0.16 : 0.07);
      });
      scheduleTone(offline, lowpass, ch[2] * 2, t + 0.5, 2.2, 'sine', 0.032);
    }
  }

  return offline.startRendering();
}
