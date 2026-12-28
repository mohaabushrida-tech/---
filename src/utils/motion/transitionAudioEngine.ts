/**
 * المنطق المساعد · محركات الحركة والفيديو والصوت
 * أبرز الصادرات: BuiltInMusicId، BuiltInMusicMeta، BUILT_IN_MUSIC_TRACKS، scheduleShowSystemHandOffSfx، playLiveShowHandOffSfx
 */
import type { MotionShowSystemId, ShowMusicTrackId } from './motionChoreography';
import type { SlideTransitionId } from '../media/socialCampaign';

export type BuiltInMusicId = ShowMusicTrackId;

export interface BuiltInMusicMeta {
  id: BuiltInMusicId;
  label: string;
  hint: string;
  systemId?: MotionShowSystemId;
}

export const BUILT_IN_MUSIC_TRACKS: BuiltInMusicMeta[] = [
  { id: 'none', label: 'بدون موسيقى مدمجة', hint: 'يستخدم المؤثرات الصوتية فقط أو ملفك المرفوع' },
  { id: 'keynote_horizon', label: 'أفق الإلهام — سحر التشكّل (104 BPM)', hint: 'موسيقى مخصصة لنظام سحر التشكّل السينمائي', systemId: 'magic_morph' },
  { id: 'editorial_groove', label: 'إيقاع تحريري حديث (112 BPM)', hint: 'موسيقى مخصصة لنظام الوثائقي السويسري المتحرك', systemId: 'swiss_editorial' },
  { id: 'broadcast_pulse', label: 'نبض نشرة إخبارية (122 BPM)', hint: 'موسيقى مخصصة لنظام البث الإخباري الاحترافي', systemId: 'broadcast_news' },
  { id: 'tech_synthwave', label: 'موجة تقنية ذكية (118 BPM)', hint: 'موسيقى مخصصة لنظام التقنية والبيانات', systemId: 'tech_matrix' },
  { id: 'ceremony_symphony', label: 'سمفونية مراسم رسمية (84 BPM)', hint: 'موسيقى مخصصة لنظام التكريم والمراسم', systemId: 'ceremony_luxury' },
  { id: 'tech_pulse', label: 'نبض تقني حديث', hint: 'مناسبة للريلز والفعاليات التقنية والهاكاثون' },
  { id: 'academic_inspire', label: 'إلهام أكاديمي', hint: 'هادئة وملهمة للعروض والتقارير والإنجازات' },
  { id: 'ceremony_grand', label: 'مراسم رسمية فخمة', hint: 'مناسبة للبيانات الرسمية والافتتاحيات والتكريم' },
];

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
  filter.frequency.exponentialRampToValueAtTime(
    Math.max(80, peakFreq),
    startTime + durationSec * 0.48
  );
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
  gain.gain.linearRampToValueAtTime(gainPeak, startTime + Math.min(0.035, durationSec * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

  osc.connect(gain);
  gain.connect(dest);
  osc.start(startTime);
  osc.stop(startTime + durationSec + 0.04);
}

/**
 * Schedules synchronized element-level micro-SFX for a slide hand-off:
 * crisp exit whoosh → staggered card/headline arrival pops → subtle lock chime.
 */
export function scheduleShowSystemHandOffSfx(
  ctx: BaseAudioContext,
  dest: AudioNode,
  systemId: MotionShowSystemId,
  startTime: number,
  volume = 0.65
) {
  const v = Math.max(0.05, Math.min(1, volume));

  if (systemId === 'broadcast_news') {
    scheduleWhoosh(ctx, dest, startTime, 0.36, 480, 2100, 520, 0.2 * v, -0.75, 0.75);
    scheduleTone(ctx, dest, 180, startTime + 0.14, 0.18, 'triangle', 0.16 * v, 68);
    // Crisp staggered news-card arrival ticks
    [0.24, 0.33, 0.42, 0.51].forEach((dt, idx) => {
      scheduleTone(ctx, dest, 680 + idx * 95, startTime + dt, 0.09, 'triangle', 0.075 * v);
    });
    return;
  }

  if (systemId === 'tech_matrix') {
    scheduleWhoosh(ctx, dest, startTime, 0.44, 380, 1750, 480, 0.13 * v, 0.6, -0.6);
    [440, 554.37, 659.25, 880, 1108.73].forEach((n, idx) => {
      scheduleTone(ctx, dest, n, startTime + 0.2 + idx * 0.065, 0.16, 'sine', 0.065 * v);
    });
    return;
  }

  if (systemId === 'swiss_editorial' || (systemId as string) === 'editorial_vox') {
    // Crisp editorial sliding micro-whoosh + mechanical odometer clicks
    scheduleWhoosh(ctx, dest, startTime, 0.34, 520, 1550, 420, 0.11 * v, 0.4, -0.4);
    [392, 493.88, 587.33].forEach((f, idx) => {
      scheduleTone(ctx, dest, f, startTime + 0.18 + idx * 0.09, 0.12, 'triangle', 0.07 * v, f * 0.85);
    });
    return;
  }

  if (systemId === 'ceremony_luxury') {
    // Soft silky swell + warm harp triad
    scheduleWhoosh(ctx, dest, startTime, 0.68, 220, 920, 260, 0.09 * v, 0.35, -0.35);
    [261.63, 329.63, 392.0, 523.25].forEach((f, idx) => {
      scheduleTone(ctx, dest, f, startTime + 0.22 + idx * 0.11, 0.72, 'sine', 0.065 * v);
    });
    return;
  }

  // Default: magic_morph (and legacy keynote_kinetic) — airy dual-phase whoosh (exit → enter) + warm element chimes
  scheduleWhoosh(ctx, dest, startTime, 0.42, 320, 1300, 300, 0.14 * v, 0.55, -0.55);
  scheduleWhoosh(ctx, dest, startTime + 0.18, 0.48, 260, 1650, 380, 0.12 * v, -0.4, 0.4);
  [523.25, 659.25, 783.99].forEach((f, idx) => {
    scheduleTone(ctx, dest, f, startTime + 0.28 + idx * 0.09, 0.28, 'sine', 0.065 * v);
  });
}

export function playLiveShowHandOffSfx(systemId: MotionShowSystemId, volume = 0.65) {
  const ctx = getAudioContext();
  if (!ctx) return;
  scheduleShowSystemHandOffSfx(ctx, ctx.destination, systemId, ctx.currentTime + 0.01, volume);
}

/**
 * Schedules a custom studio-crafted SFX signature tailored to each Pro/Classic transition.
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
    scheduleWhoosh(ctx, dest, startTime, 0.85, 240, 1400, 320, 0.22 * v, 0.5, -0.35);
    scheduleTone(ctx, dest, 110, startTime + 0.02, 0.65, 'sine', 0.22 * v, 55);
    scheduleTone(ctx, dest, 523.25, startTime + 0.18, 0.55, 'triangle', 0.09 * v, 659.25);
    scheduleTone(ctx, dest, 783.99, startTime + 0.36, 0.5, 'sine', 0.08 * v);
    scheduleTone(ctx, dest, 1046.5, startTime + 0.54, 0.45, 'sine', 0.07 * v);
    return;
  }
  if (transitionId === 'hex_mosaic') {
    scheduleWhoosh(ctx, dest, startTime, 0.72, 420, 1900, 620, 0.13 * v, 0.7, -0.7);
    [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66].forEach((n, idx) => {
      scheduleTone(ctx, dest, n, startTime + idx * 0.075, 0.26, 'triangle', 0.07 * v);
    });
    return;
  }
  if (transitionId === 'cube_3d') {
    scheduleWhoosh(ctx, dest, startTime, 0.78, 180, 920, 160, 0.28 * v, 0.85, -0.85);
    scheduleTone(ctx, dest, 140, startTime + 0.05, 0.42, 'sine', 0.24 * v, 48);
    scheduleTone(ctx, dest, 320, startTime + 0.62, 0.14, 'triangle', 0.12 * v, 95);
    return;
  }
  if (transitionId === 'parallax_curtain') {
    scheduleWhoosh(ctx, dest, startTime, 0.68, 300, 1250, 260, 0.18 * v, -0.75, 0.75);
    scheduleWhoosh(ctx, dest, startTime + 0.08, 0.65, 220, 980, 220, 0.16 * v, 0.75, -0.75);
    scheduleTone(ctx, dest, 220, startTime + 0.1, 0.45, 'sine', 0.1 * v, 165);
    return;
  }
  if (transitionId === 'iris_prism') {
    scheduleWhoosh(ctx, dest, startTime, 0.76, 650, 2400, 900, 0.14 * v);
    [440, 554.37, 659.25, 880].forEach((n, idx) => {
      scheduleTone(ctx, dest, n, startTime + 0.08 + idx * 0.08, 0.56, 'sine', 0.075 * v);
    });
    return;
  }
  if (transitionId === 'ribbon_sweep') {
    scheduleWhoosh(ctx, dest, startTime, 0.56, 380, 2600, 420, 0.26 * v, 0.9, -0.9);
    scheduleTone(ctx, dest, 180, startTime + 0.18, 0.28, 'triangle', 0.2 * v, 58);
    scheduleTone(ctx, dest, 932.33, startTime + 0.26, 0.25, 'sine', 0.07 * v);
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
 * Generates crisp, royalty-free stereo AudioBuffer loops tailored to each
 * of the 5 Fixed Pro Show Systems + legacy beds.
 */
export async function renderBuiltInMusicBuffer(
  musicId: BuiltInMusicId,
  durationSec = 18
): Promise<AudioBuffer | null> {
  if (musicId === 'none' || typeof OfflineAudioContext === 'undefined') return null;

  const sampleRate = 44100;
  const totalFrames = Math.ceil(sampleRate * Math.max(4, durationSec));
  const offline = new OfflineAudioContext(2, totalFrames, sampleRate);
  const master = offline.createGain();
  master.gain.setValueAtTime(0.001, 0);
  master.gain.linearRampToValueAtTime(0.58, 0.55);
  master.gain.setValueAtTime(0.58, Math.max(0.7, durationSec - 0.75));
  master.gain.linearRampToValueAtTime(0.001, durationSec);
  master.connect(offline.destination);

  const lowpass = offline.createBiquadFilter();
  lowpass.type = 'lowpass';
  const cutoff =
    musicId === 'broadcast_pulse' || musicId === 'tech_synthwave' || musicId === 'tech_pulse'
      ? 2400
      : musicId === 'editorial_groove'
        ? 2100
        : musicId === 'ceremony_symphony' || musicId === 'ceremony_grand'
          ? 1350
          : 1900;
  lowpass.frequency.setValueAtTime(cutoff, 0);
  lowpass.connect(master);

  if (musicId === 'keynote_horizon') {
    // 104 BPM uplifting modern Keynote bed: warm chords + pulsing bass + sparkling top notes
    const beat = 60 / 104;
    const chords = [
      [146.83, 220.0, 293.66, 369.99], // Dmaj
      [110.0, 164.81, 220.0, 277.18],  // A
      [123.47, 185.0, 246.94, 293.66], // Bm
      [98.0, 146.83, 196.0, 246.94],   // G
    ];
    for (let t = 0; t < durationSec; t += beat * 4) {
      const ch = chords[Math.floor(t / (beat * 4)) % chords.length];
      ch.forEach((f, idx) => {
        scheduleTone(offline, lowpass, f, t, beat * 3.85, idx === 0 ? 'triangle' : 'sine', idx === 0 ? 0.14 : 0.058);
      });
      for (let s = 0; s < 4; s++) {
        const pt = t + s * beat;
        if (pt >= durationSec) break;
        scheduleTone(offline, lowpass, ch[0] / 2, pt, beat * 0.65, 'sine', 0.11);
        scheduleTone(offline, lowpass, ch[(s % 3) + 1] * 2, pt + beat * 0.5, beat * 0.45, 'triangle', 0.036);
      }
    }
  } else if (musicId === 'editorial_groove') {
    // 112 BPM crisp documentary/Vox pluck groove
    const beat = 60 / 112;
    const chords = [
      [196.0, 246.94, 293.66, 369.99],
      [164.81, 196.0, 246.94, 329.63],
      [130.81, 196.0, 246.94, 293.66],
      [146.83, 220.0, 293.66, 369.99],
    ];
    for (let t = 0; t < durationSec; t += beat * 4) {
      const ch = chords[Math.floor(t / (beat * 4)) % chords.length];
      scheduleTone(offline, lowpass, ch[0] / 2, t, beat * 3.6, 'sine', 0.12);
      for (let s = 0; s < 8; s++) {
        const pt = t + s * (beat / 2);
        if (pt >= durationSec) break;
        const note = ch[s % ch.length];
        scheduleTone(offline, lowpass, note, pt, beat * 0.34, 'triangle', s % 2 === 0 ? 0.072 : 0.044);
        if (s % 4 === 0) {
          scheduleTone(offline, lowpass, 110, pt, 0.12, 'sine', 0.13, 48);
        }
      }
    }
  } else if (musicId === 'broadcast_pulse') {
    // 122 BPM authoritative newsroom rhythmic bed
    const beat = 60 / 122;
    const roots = [130.81, 146.83, 164.81, 146.83];
    for (let t = 0; t < durationSec; t += beat * 4) {
      const root = roots[Math.floor(t / (beat * 4)) % roots.length];
      scheduleTone(offline, lowpass, root, t, beat * 3.8, 'triangle', 0.12);
      scheduleTone(offline, lowpass, root * 1.5, t, beat * 3.8, 'sine', 0.055);
      for (let s = 0; s < 8; s++) {
        const pt = t + s * (beat / 2);
        if (pt >= durationSec) break;
        scheduleTone(offline, lowpass, root * (s % 2 === 0 ? 2 : 3), pt, beat * 0.24, 'triangle', 0.046);
        if (s % 2 === 0) {
          scheduleTone(offline, lowpass, 98, pt, 0.12, 'sine', 0.16, 40);
        }
      }
    }
  } else if (musicId === 'tech_synthwave' || musicId === 'tech_pulse') {
    // 118 BPM sleek futuristic synth arpeggio + deep pad
    const beat = 60 / 118;
    const chords = [
      [130.81, 196.0, 261.63, 329.63],
      [110.0, 164.81, 220.0, 261.63],
      [146.83, 220.0, 293.66, 349.23],
      [98.0, 146.83, 196.0, 246.94],
    ];
    for (let t = 0; t < durationSec; t += beat * 4) {
      const chord = chords[Math.floor(t / (beat * 4)) % chords.length];
      chord.forEach((f, idx) => {
        scheduleTone(
          offline,
          lowpass,
          f,
          t,
          beat * 3.8,
          idx === 0 ? 'triangle' : 'sine',
          idx === 0 ? 0.14 : 0.055
        );
      });
      for (let s = 0; s < 8; s++) {
        const pt = t + s * (beat / 2);
        if (pt >= durationSec) break;
        const note = chord[(s % 3) + 1] * (s % 4 === 3 ? 2 : 1);
        scheduleTone(offline, lowpass, note, pt, beat * 0.36, 'triangle', 0.052);
        if (s % 2 === 0) {
          scheduleTone(offline, lowpass, 92, pt, 0.13, 'sine', 0.14, 42);
        }
      }
    }
  } else if (musicId === 'ceremony_symphony' || musicId === 'ceremony_grand') {
    // 84 BPM majestic gala string-pad progression + harp harmonics
    const bar = 2.85;
    const chords = [
      [130.81, 196.0, 261.63, 329.63],
      [110.0, 164.81, 220.0, 261.63],
      [87.31, 130.81, 174.61, 220.0],
      [98.0, 146.83, 196.0, 246.94],
    ];
    for (let t = 0; t < durationSec; t += bar) {
      const ch = chords[Math.floor(t / bar) % chords.length];
      ch.forEach((f, idx) => {
        scheduleTone(
          offline,
          lowpass,
          f,
          t,
          bar * 1.05,
          idx === 0 ? 'triangle' : 'sine',
          idx === 0 ? 0.15 : 0.068
        );
      });
      // Soft ascending harp sparkle
      ch.forEach((f, idx) => {
        scheduleTone(offline, lowpass, f * 2, t + 0.35 + idx * 0.24, 1.4, 'sine', 0.035);
      });
    }
  } else if (musicId === 'academic_inspire') {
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
  }

  return offline.startRendering();
}
