/**
 * Pure, DOM-free choreography math, Morph/Magic-Move Anchor Slots,
 * Odometer digit math, and the 5 Fixed Pro Show Systems registry.
 *
 * Inspired by real Keynote Magic-Move & Swiss Editorial Morph decks:
 *  - A persistent geometric anchor shape (circle/hexagon) physically travels,
 *    resizes, and morphs across every slide boundary instead of vanishing.
 *  - Thin architectural crosshairs slide continuously to frame the active slot.
 *  - A persistent visual frame morphs position/size while cross-wiping photos.
 *  - The authentic ITSU logo glides between hero center (opening/closing) and
 *    its anchored header lockup (content slides).
 */

export type MotionShowSystemId =
  | 'magic_morph'
  | 'swiss_editorial'
  | 'broadcast_news'
  | 'tech_matrix'
  | 'ceremony_luxury';

export type ShowMusicTrackId =
  | 'none'
  | 'keynote_horizon'
  | 'editorial_groove'
  | 'broadcast_pulse'
  | 'tech_synthwave'
  | 'ceremony_symphony'
  | 'tech_pulse'
  | 'academic_inspire'
  | 'ceremony_grand';

export type ElementEntryStyle =
  | 'side_spring'
  | 'mask_rise'
  | 'whip_angle'
  | 'matrix_drop'
  | 'silk_drift';

export type MorphAnchorShape = 'circle' | 'hexagon' | 'diamond_hex';

export interface MotionShowSystemMeta {
  id: MotionShowSystemId;
  name: string;
  shortName: string;
  tagline: string;
  bestFor: string;
  entryStyle: ElementEntryStyle;
  anchorShape: MorphAnchorShape;
  /** Whether the ITSU logo performs Magic-Move glide (huge center ↔ top-center) */
  morphHeroLogo: boolean;
  /** Whether architectural hairline crosshairs slide across the canvas */
  showCrosshairs: boolean;
  /** Whether faint giant ghost watermark text drifts in parallax behind content */
  showGhostType: boolean;
  /** Whether to show deep starry/bokeh atmospheric depth particles */
  showDepthParticles: boolean;
  musicId: ShowMusicTrackId;
  musicLabel: string;
  accentHex: string;
  secondaryHex: string;
  defaultHoldSec: number;
  transitionSec: number;
  staggerStep: number;
  slideShiftRatio: number;
  liftRatio: number;
  tiltRad: number;
  ambientSpeed: number;
  animateCounters: boolean;
  chromeStyle: 'magic' | 'swiss' | 'broadcast' | 'matrix' | 'ceremony';
  recommendedStyleId:
    | 'itsu_signature'
    | 'navy_executive'
    | 'academic_crisp'
    | 'teal_circuit'
    | 'emerald_impact'
    | 'sky_summit'
    | 'decree_formal';
}

export const MOTION_SHOW_SYSTEMS: MotionShowSystemMeta[] = [
  {
    id: 'magic_morph',
    name: 'سحر التشكّل السينمائي',
    shortName: 'Magic Morph',
    tagline: 'شعار يتنقّل من المركز للأعلى + إطار بصري يتشكّل ويتحرك بين الشرائح',
    bestFor: 'العروض الكبرى، الإطلاقات، الفعاليات الرئيسية',
    entryStyle: 'side_spring',
    anchorShape: 'hexagon',
    morphHeroLogo: true,
    showCrosshairs: false,
    showGhostType: true,
    showDepthParticles: true,
    musicId: 'keynote_horizon',
    musicLabel: 'أفق الإلهام (104 BPM)',
    accentHex: '#38BDF8',
    secondaryHex: '#10B981',
    defaultHoldSec: 3.6,
    transitionSec: 1.15,
    staggerStep: 0.085,
    slideShiftRatio: 0.14,
    liftRatio: 0.028,
    tiltRad: 0.01,
    ambientSpeed: 0.9,
    animateCounters: true,
    chromeStyle: 'magic',
    recommendedStyleId: 'itsu_signature',
  },
  {
    id: 'swiss_editorial',
    name: 'الوثائقي السويسري المتحرك',
    shortName: 'Morph Editorial',
    tagline: 'دائرة هوية تتنقل وتكبر خلف الصور + خطوط قياس + عدّاد أرقام دوّار',
    bestFor: 'الأخبار، التقارير، قصص الإنجازات والتواريخ',
    entryStyle: 'mask_rise',
    anchorShape: 'circle',
    morphHeroLogo: false,
    showCrosshairs: true,
    showGhostType: true,
    showDepthParticles: false,
    musicId: 'editorial_groove',
    musicLabel: 'إيقاع تحريري حديث (112 BPM)',
    accentHex: '#10B981',
    secondaryHex: '#38BDF8',
    defaultHoldSec: 3.5,
    transitionSec: 1.05,
    staggerStep: 0.075,
    slideShiftRatio: 0.11,
    liftRatio: 0.036,
    tiltRad: 0,
    ambientSpeed: 0.65,
    animateCounters: true,
    chromeStyle: 'swiss',
    recommendedStyleId: 'navy_executive',
  },
  {
    id: 'broadcast_news',
    name: 'البث الإخباري الاحترافي',
    shortName: 'Broadcast Live',
    tagline: 'تحويلات خاطفة من الجنب مع شريط حي وأطر متجاوبة بالنبض',
    bestFor: 'البيانات العاجلة، التغطيات السريعة، الريلز',
    entryStyle: 'whip_angle',
    anchorShape: 'diamond_hex',
    morphHeroLogo: false,
    showCrosshairs: true,
    showGhostType: true,
    showDepthParticles: false,
    musicId: 'broadcast_pulse',
    musicLabel: 'نبض نشرة إخبارية (122 BPM)',
    accentHex: '#38BDF8',
    secondaryHex: '#10B981',
    defaultHoldSec: 3.0,
    transitionSec: 0.9,
    staggerStep: 0.065,
    slideShiftRatio: 0.22,
    liftRatio: 0.012,
    tiltRad: 0.022,
    ambientSpeed: 1.5,
    animateCounters: true,
    chromeStyle: 'broadcast',
    recommendedStyleId: 'navy_executive',
  },
  {
    id: 'tech_matrix',
    name: 'منظومة التقنية والبيانات',
    shortName: 'Matrix KPI',
    tagline: 'عدّادات دوّارة تصاعدية + سداسيات مضيئة + بطاقات تتشكّل بتناغم',
    bestFor: 'مؤشرات الأداء، الهاكاثون، الورش التقنية',
    entryStyle: 'matrix_drop',
    anchorShape: 'hexagon',
    morphHeroLogo: true,
    showCrosshairs: true,
    showGhostType: false,
    showDepthParticles: true,
    musicId: 'tech_synthwave',
    musicLabel: 'موجة تقنية ذكية (118 BPM)',
    accentHex: '#2DD4BF',
    secondaryHex: '#38BDF8',
    defaultHoldSec: 3.8,
    transitionSec: 1.05,
    staggerStep: 0.08,
    slideShiftRatio: 0.11,
    liftRatio: 0.045,
    tiltRad: 0.008,
    ambientSpeed: 1.25,
    animateCounters: true,
    chromeStyle: 'matrix',
    recommendedStyleId: 'teal_circuit',
  },
  {
    id: 'ceremony_luxury',
    name: 'المراسم والتكريم الفاخر',
    shortName: 'Gala Morph',
    tagline: 'شعار مركزي يتنقل بهيبة + هالة ضوئية حريرية وانسياب هادئ',
    bestFor: 'حفلات التكريم، البيانات الرسمية، الاقتباسات',
    entryStyle: 'silk_drift',
    anchorShape: 'circle',
    morphHeroLogo: true,
    showCrosshairs: false,
    showGhostType: true,
    showDepthParticles: true,
    musicId: 'ceremony_symphony',
    musicLabel: 'سمفونية مراسم رسمية (84 BPM)',
    accentHex: '#34D399',
    secondaryHex: '#FBBF24',
    defaultHoldSec: 4.2,
    transitionSec: 1.25,
    staggerStep: 0.11,
    slideShiftRatio: 0.08,
    liftRatio: 0.03,
    tiltRad: 0,
    ambientSpeed: 0.45,
    animateCounters: false,
    chromeStyle: 'ceremony',
    recommendedStyleId: 'emerald_impact',
  },
];

export function getMotionShowSystem(id?: MotionShowSystemId | string): MotionShowSystemMeta {
  // Gracefully map legacy IDs from prior iteration
  if (id === 'keynote_kinetic') return MOTION_SHOW_SYSTEMS[0];
  if (id === 'editorial_vox') return MOTION_SHOW_SYSTEMS[1];
  return MOTION_SHOW_SYSTEMS.find((s) => s.id === id) ?? MOTION_SHOW_SYSTEMS[0];
}

// ============================================================================
// EASING CURVES
// ============================================================================

export function clamp01(t: number): number {
  if (!Number.isFinite(t)) return 0;
  return t < 0 ? 0 : t > 1 ? 1 : t;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

export function easeInCubic(t: number): number {
  const c = clamp01(t);
  return c * c * c;
}

export function easeOutExpo(t: number): number {
  const c = clamp01(t);
  return c === 1 ? 1 : 1 - Math.pow(2, -10 * c);
}

export function easeInOutQuart(t: number): number {
  const c = clamp01(t);
  return c < 0.5 ? 8 * c * c * c * c : 1 - Math.pow(-2 * c + 2, 4) / 2;
}

export function easeInOutCubic(t: number): number {
  const c = clamp01(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

export function easeOutBack(t: number, overshoot = 1.35): number {
  const c = clamp01(t);
  const c3 = overshoot + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + overshoot * Math.pow(c - 1, 2);
}

export function easeInBack(t: number, overshoot = 1.1): number {
  const c = clamp01(t);
  const c3 = overshoot + 1;
  return c3 * c * c * c - overshoot * c * c;
}

// ============================================================================
// MORPHING ANCHOR SLOTS (Like Video 1's traveling red circle & Video 2's shapes)
// ============================================================================

export interface MorphAnchorState {
  /** Normalized center X (0..1) */
  x: number;
  /** Normalized center Y (0..1) */
  y: number;
  /** Normalized radius relative to min(w, h) */
  r: number;
  /** Rotation in radians */
  rotation: number;
  /** Visual fill opacity (0..1) */
  opacity: number;
  /** Crosshair vertical line X (0..1) */
  crossX: number;
  /** Crosshair horizontal line Y (0..1) */
  crossY: number;
  /** Persistent Morphing Logo position/scale (normalized) */
  logoX: number;
  logoY: number;
  logoScale: number;
  /** Persistent Morphing Image Frame rect (normalized) */
  frameX: number;
  frameY: number;
  frameW: number;
  frameH: number;
  frameRadius: number;
  /** Ghost watermark drift offset X (normalized) */
  ghostX: number;
}

export function computeAnchorStateForLayout(
  layoutId: string,
  slideIndex: number,
  totalSlides: number,
  isWide: boolean,
  morphHeroLogo: boolean
): MorphAnchorState {
  const isFirst = slideIndex === 0;
  const isLast = totalSlides > 1 && slideIndex === totalSlides - 1;
  const odd = slideIndex % 2 === 1;

  // Magic-Move Logo slot: BIG near center-top on first/last slide, docked cleanly at top-center on content slides!
  const logoSlot = morphHeroLogo
    ? isFirst
      ? { logoX: 0.5, logoY: isWide ? 0.165 : 0.18, logoScale: isWide ? 1.26 : 1.48 }
      : isLast
        ? { logoX: 0.5, logoY: isWide ? 0.165 : 0.18, logoScale: isWide ? 1.22 : 1.42 }
        : { logoX: 0.5, logoY: isWide ? 0.085 : 0.09, logoScale: isWide ? 0.76 : 0.86 }
    : { logoX: isWide ? 0.905 : 0.865, logoY: isWide ? 0.115 : 0.11, logoScale: 0.96 };

  // Layout-specific persistent geometric anchor + crosshair + visual frame morph destinations!
  switch (layoutId) {
    case 'ticket_event':
      return {
        x: isWide ? 0.2 : 0.24,
        y: isWide ? 0.54 : 0.52,
        r: isWide ? 0.28 : 0.26,
        rotation: 0.35,
        opacity: 0.9,
        crossX: isWide ? 0.31 : 0.38,
        crossY: isWide ? 0.3 : 0.32,
        frameX: isWide ? 0.06 : 0.07,
        frameY: isWide ? 0.26 : 0.24,
        frameW: isWide ? 0.25 : 0.32,
        frameH: isWide ? 0.56 : 0.52,
        frameRadius: 28,
        ghostX: 0.18,
        ...logoSlot,
      };
    case 'bento_metrics':
      return {
        x: odd ? 0.78 : 0.24,
        y: isWide ? 0.56 : 0.34,
        r: isWide ? 0.31 : 0.32,
        rotation: 0.9,
        opacity: 0.42,
        crossX: odd ? 0.78 : 0.24,
        crossY: isWide ? 0.29 : 0.32,
        frameX: isWide ? 0.06 : 0.07,
        frameY: isWide ? 0.34 : 0.28,
        frameW: isWide ? 0.88 : 0.86,
        frameH: isWide ? 0.42 : 0.26,
        frameRadius: 28,
        ghostX: odd ? 0.72 : 0.26,
        ...logoSlot,
      };
    case 'timeline_flow':
      return {
        x: isWide ? 0.16 : 0.18,
        y: 0.56,
        r: isWide ? 0.22 : 0.2,
        rotation: 1.5,
        opacity: 0.6,
        crossX: isWide ? 0.88 : 0.88,
        crossY: 0.29,
        frameX: isWide ? 0.84 : 0.83,
        frameY: 0.28,
        frameW: 0.012,
        frameH: 0.52,
        frameRadius: 6,
        ghostX: 0.14,
        ...logoSlot,
      };
    case 'spotlight_speaker':
      return {
        x: isWide ? 0.22 : 0.5,
        y: isWide ? 0.54 : 0.36,
        r: isWide ? 0.26 : 0.24,
        rotation: 2.1,
        opacity: 0.88,
        crossX: isWide ? 0.22 : 0.5,
        crossY: isWide ? 0.54 : 0.36,
        frameX: isWide ? 0.09 : 0.29,
        frameY: isWide ? 0.3 : 0.21,
        frameW: isWide ? 0.26 : 0.42,
        frameH: isWide ? 0.48 : 0.29,
        frameRadius: 999,
        ghostX: 0.32,
        ...logoSlot,
      };
    case 'split_brand':
      return {
        x: odd ? 0.74 : 0.26,
        y: isWide ? 0.54 : 0.35,
        r: isWide ? 0.29 : 0.27,
        rotation: odd ? 1.1 : 0.4,
        opacity: 0.82,
        crossX: odd ? 0.56 : 0.43,
        crossY: isWide ? 0.52 : 0.48,
        frameX: odd ? (isWide ? 0.56 : 0.07) : isWide ? 0.06 : 0.07,
        frameY: isWide ? 0.24 : 0.19,
        frameW: isWide ? 0.38 : 0.86,
        frameH: isWide ? 0.56 : 0.31,
        frameRadius: 26,
        ghostX: odd ? 0.18 : 0.8,
        ...logoSlot,
      };
    case 'quote_impact':
      return {
        x: 0.5,
        y: 0.5,
        r: isWide ? 0.36 : 0.34,
        rotation: 0.52,
        opacity: 0.26,
        crossX: 0.5,
        crossY: 0.5,
        frameX: 0.18,
        frameY: 0.28,
        frameW: 0.64,
        frameH: 0.44,
        frameRadius: 32,
        ghostX: 0.5,
        ...logoSlot,
      };
    case 'official_decree':
      return {
        x: 0.16,
        y: 0.82,
        r: isWide ? 0.2 : 0.22,
        rotation: 0.0,
        opacity: 0.28,
        crossX: 0.91,
        crossY: 0.26,
        frameX: isWide ? 0.06 : 0.07,
        frameY: 0.22,
        frameW: isWide ? 0.88 : 0.86,
        frameH: 0.62,
        frameRadius: 22,
        ghostX: 0.5,
        ...logoSlot,
      };
    case 'poster_frame':
      return {
        x: 0.5,
        y: isWide ? 0.54 : 0.48,
        r: isWide ? 0.3 : 0.29,
        rotation: 1.05,
        opacity: 0.42,
        crossX: 0.5,
        crossY: 0.22,
        frameX: 0.36,
        frameY: 0.32,
        frameW: 0.28,
        frameH: 0.36,
        frameRadius: 28,
        ghostX: 0.5,
        ...logoSlot,
      };
    default: {
      // Alternate hero anchor dramatically between LEFT and RIGHT so consecutive slides visibly morph across!
      const onLeft = !odd;
      return {
        x: onLeft ? (isWide ? 0.22 : 0.25) : isWide ? 0.78 : 0.75,
        y: isWide ? 0.54 : 0.38,
        r: isWide ? 0.3 : 0.28,
        rotation: onLeft ? 0.2 : 1.2,
        opacity: isFirst ? 0.88 : 0.72,
        crossX: onLeft ? 0.22 : 0.78,
        crossY: isWide ? 0.36 : 0.38,
        frameX: onLeft ? 0.06 : 0.56,
        frameY: isWide ? 0.28 : 0.22,
        frameW: isWide ? 0.38 : 0.38,
        frameH: isWide ? 0.5 : 0.3,
        frameRadius: 24,
        ghostX: onLeft ? 0.78 : 0.22,
        ...logoSlot,
      };
    }
  }
}

export function lerpAnchorState(
  a: MorphAnchorState,
  b: MorphAnchorState,
  rawProgress: number
): MorphAnchorState {
  const t = easeInOutCubic(rawProgress);
  // Subtle expressive overshoot arc on the traveling shape mid-morph
  const arc = Math.sin(t * Math.PI) * 0.045;
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t) - arc * 0.45,
    r: lerp(a.r, b.r, t) + arc * 0.65,
    rotation: lerp(a.rotation, b.rotation, t),
    opacity: lerp(a.opacity, b.opacity, t),
    crossX: lerp(a.crossX, b.crossX, t),
    crossY: lerp(a.crossY, b.crossY, t),
    logoX: lerp(a.logoX, b.logoX, t),
    logoY: lerp(a.logoY, b.logoY, t),
    logoScale: lerp(a.logoScale, b.logoScale, t),
    frameX: lerp(a.frameX, b.frameX, t),
    frameY: lerp(a.frameY, b.frameY, t),
    frameW: lerp(a.frameW, b.frameW, t),
    frameH: lerp(a.frameH, b.frameH, t),
    frameRadius: lerp(a.frameRadius, b.frameRadius, t),
    ghostX: lerp(a.ghostX, b.ghostX, t),
  };
}

// ============================================================================
// ELEMENT CHOREOGRAPHY PHASE CALCULATOR
// ============================================================================

export type ElementLayerMode = 'enter' | 'hold' | 'exit';

export interface ElementTransform {
  alpha: number;
  dx: number;
  dy: number;
  scale: number;
  rotation: number;
  maskProgress: number;
  drawProgress: number;
}

export interface ElementPhaseInput {
  mode: ElementLayerMode;
  phaseProgress: number;
  order: number;
  totalOrders?: number;
  w: number;
  h: number;
  system: MotionShowSystemMeta;
  dirX?: 1 | -1 | 0;
  dirY?: 1 | -1 | 0;
}

export function computeElementTransform(input: ElementPhaseInput): ElementTransform {
  const { mode, phaseProgress, order, totalOrders = 6, w, h, system } = input;
  const dirX = input.dirX ?? 1;
  const dirY = input.dirY ?? (system.entryStyle === 'mask_rise' ? 1 : 0);

  if (mode === 'hold') {
    const breathe = Math.sin(phaseProgress * Math.PI * 2 + order * 0.65) * 1.4;
    return {
      alpha: 1,
      dx: 0,
      dy: system.entryStyle === 'silk_drift' ? breathe * 1.3 : 0,
      scale: 1,
      rotation: 0,
      maskProgress: 1,
      drawProgress: 1,
    };
  }

  const maxDelay = Math.min(0.46, Math.max(0, (totalOrders - 1) * system.staggerStep));
  const step = totalOrders > 1 ? Math.min(system.staggerStep, maxDelay / (totalOrders - 1)) : 0;

  if (mode === 'enter') {
    const delay = Math.min(0.5, order * step);
    const span = Math.max(0.28, 1 - delay);
    const localRaw = clamp01((phaseProgress - delay) / span);

    let eased = easeOutCubic(localRaw);
    let scaleFrom = 0.94;
    let shiftX = w * system.slideShiftRatio * dirX;
    let shiftY = h * system.liftRatio * dirY;
    let rot = system.tiltRad * dirX;

    switch (system.entryStyle) {
      case 'side_spring':
        eased = easeOutBack(localRaw, 1.15);
        scaleFrom = 0.92;
        break;
      case 'mask_rise':
        eased = easeOutExpo(localRaw);
        scaleFrom = 0.99;
        shiftX = w * 0.045 * dirX;
        shiftY = h * 0.055;
        rot = 0;
        break;
      case 'whip_angle':
        eased = easeOutBack(localRaw, 1.45);
        scaleFrom = 0.9;
        shiftX = w * system.slideShiftRatio * dirX;
        shiftY = 0;
        rot = system.tiltRad * dirX;
        break;
      case 'matrix_drop':
        eased = easeOutExpo(localRaw);
        scaleFrom = 0.86;
        shiftX = w * 0.05 * dirX;
        shiftY = -h * system.liftRatio * 0.85;
        rot = 0;
        break;
      case 'silk_drift':
        eased = easeOutCubic(localRaw);
        scaleFrom = 0.96;
        shiftX = w * 0.06 * dirX;
        shiftY = h * 0.032;
        rot = 0;
        break;
    }

    const inv = 1 - eased;
    return {
      alpha: clamp01(localRaw * 2.1),
      dx: shiftX * inv,
      dy: shiftY * inv,
      scale: scaleFrom + (1 - scaleFrom) * clamp01(easeOutCubic(localRaw)),
      rotation: rot * inv,
      maskProgress: clamp01(easeOutExpo(localRaw)),
      drawProgress: clamp01(easeOutCubic(Math.max(0, (localRaw - 0.12) / 0.88))),
    };
  }

  // EXIT mode — staggered briskly toward opposite direction so incoming elements replace them
  const reverseOrder = Math.max(0, totalOrders - 1 - order);
  const exitDelay = Math.min(0.32, reverseOrder * (step * 0.65));
  const exitSpan = Math.max(0.34, 1 - exitDelay);
  const localRaw = clamp01((phaseProgress - exitDelay) / exitSpan);
  const exitEased =
    system.entryStyle === 'whip_angle' ? easeInBack(localRaw, 0.8) : easeInCubic(localRaw);
  const outDirX = dirX === 0 ? -1 : -dirX;
  const outX = w * system.slideShiftRatio * 1.15 * outDirX;
  const outY = system.entryStyle === 'mask_rise' ? -h * 0.038 : -h * 0.012;

  return {
    alpha: clamp01(1 - localRaw * 1.28),
    dx: outX * exitEased,
    dy: outY * exitEased,
    scale: 1 - 0.06 * clamp01(exitEased),
    rotation: -system.tiltRad * 0.7 * exitEased * dirX,
    maskProgress: clamp01(1 - exitEased),
    drawProgress: clamp01(1 - localRaw),
  };
}

// ============================================================================
// TIMELINE CHOREOGRAPHY RESOLVER
// ============================================================================

export interface TimelineSegment {
  slideIndex: number;
  startSec: number;
  holdSec: number;
  endHoldSec: number;
  transSec: number;
  endTransSec: number;
}

export function buildChoreographyTimeline(
  durationsSec: number[],
  transitionSec: number
): { segments: TimelineSegment[]; totalSec: number } {
  const safeTrans = Math.max(0.45, Math.min(1.6, transitionSec));
  let cursor = 0;
  const segments: TimelineSegment[] = durationsSec.map((d, i) => {
    const holdSec = Math.max(1.5, Math.min(12, d));
    const startSec = cursor;
    const endHoldSec = startSec + holdSec;
    const transSec = i < durationsSec.length - 1 ? safeTrans : 0;
    const endTransSec = endHoldSec + transSec;
    cursor = endTransSec;
    return { slideIndex: i, startSec, holdSec, endHoldSec, transSec, endTransSec };
  });
  return { segments, totalSec: cursor };
}

export interface ChoreographyMoment {
  primaryIndex: number;
  primaryMode: ElementLayerMode;
  primaryProgress: number;
  incomingIndex: number | null;
  incomingProgress: number;
  transitionProgress: number | null;
  storyBarProgress: number;
}

export function resolveChoreographyAtTime(
  sec: number,
  segments: TimelineSegment[],
  introEnterSec = 0.78
): ChoreographyMoment {
  if (segments.length === 0) {
    return {
      primaryIndex: 0,
      primaryMode: 'hold',
      primaryProgress: 0,
      incomingIndex: null,
      incomingProgress: 0,
      transitionProgress: null,
      storyBarProgress: 0,
    };
  }

  const t = Math.max(0, sec);
  const last = segments[segments.length - 1];
  if (t >= last.endHoldSec) {
    return {
      primaryIndex: last.slideIndex,
      primaryMode: 'hold',
      primaryProgress: 1,
      incomingIndex: null,
      incomingProgress: 0,
      transitionProgress: null,
      storyBarProgress: 1,
    };
  }

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    if (t <= seg.endHoldSec) {
      const localT = t - seg.startSec;
      const barP = clamp01(localT / Math.max(0.1, seg.holdSec));
      if (i === 0 && localT < introEnterSec) {
        return {
          primaryIndex: 0,
          primaryMode: 'enter',
          primaryProgress: clamp01(localT / introEnterSec),
          incomingIndex: null,
          incomingProgress: 0,
          transitionProgress: null,
          storyBarProgress: barP,
        };
      }
      return {
        primaryIndex: i,
        primaryMode: 'hold',
        primaryProgress: barP,
        incomingIndex: null,
        incomingProgress: 0,
        transitionProgress: null,
        storyBarProgress: barP,
      };
    }

    if (seg.transSec > 0 && t < seg.endTransSec) {
      const tp = clamp01((t - seg.endHoldSec) / seg.transSec);
      const exitP = clamp01(tp / 0.58);
      const enterP = tp >= 0.22 ? clamp01((tp - 0.22) / 0.78) : 0;
      return {
        primaryIndex: i,
        primaryMode: 'exit',
        primaryProgress: exitP,
        incomingIndex: i + 1 < segments.length ? i + 1 : null,
        incomingProgress: enterP,
        transitionProgress: tp,
        storyBarProgress: 1,
      };
    }
  }

  return {
    primaryIndex: 0,
    primaryMode: 'hold',
    primaryProgress: 0,
    incomingIndex: null,
    incomingProgress: 0,
    transitionProgress: null,
    storyBarProgress: 0,
  };
}

// ============================================================================
// NUMERIC COUNTER & ODOMETER REEL INTERPOLATORS (Video 1 `0000 -> 1905 -> 1975`!)
// ============================================================================

export function interpolateStatValue(rawValue: string, progress: number): string {
  const p = clamp01(progress);
  if (p >= 0.995) return rawValue;
  const match = rawValue.match(/^([^0-9.-]*)(-?\d+(?:\.\d+)?)(.*)$/);
  if (!match) return rawValue;
  const [, prefix, numStr, suffix] = match;
  const target = Number(numStr);
  if (!Number.isFinite(target)) return rawValue;
  const decimals = numStr.includes('.') ? numStr.split('.')[1].length : 0;
  const current = target * easeOutExpo(p);
  const formatted = decimals > 0 ? current.toFixed(decimals) : String(Math.round(current));
  return `${prefix}${formatted}${suffix}`;
}

export interface OdometerDigitState {
  char: string;
  isDigit: boolean;
  /** Fractional digit scroll position (e.g. 4.35 renders '4' scrolling out to '5') */
  digitValue: number;
  floorDigit: number;
  nextDigit: number;
  frac: number;
}

/**
 * Splits a numeric display string (e.g. "29", "1975", "+240", "94%") into
 * individual spinning mechanical odometer reel slots staggered right-to-left!
 */
export function computeOdometerReels(
  targetStr: string,
  progress: number
): OdometerDigitState[] {
  const p = clamp01(progress);
  const chars = Array.from(targetStr);
  return chars.map((ch, idx) => {
    const num = ch >= '0' && ch <= '9' ? Number(ch) : -1;
    if (num < 0) {
      return { char: ch, isDigit: false, digitValue: 0, floorDigit: 0, nextDigit: 0, frac: 0 };
    }
    // Slight stagger per digit column so each reel lands crisply one after another
    const stagger = Math.min(0.28, (chars.length - 1 - idx) * 0.06);
    const local = easeOutExpo(clamp01((p - stagger) / Math.max(0.28, 1 - stagger)));
    const spinCycles = 1;
    const totalVal = (num + spinCycles * 10) * local;
    const floorDigit = Math.floor(totalVal) % 10;
    const nextDigit = (floorDigit + 1) % 10;
    const frac = totalVal - Math.floor(totalVal);
    return {
      char: ch,
      isDigit: true,
      digitValue: totalVal,
      floorDigit: p >= 0.992 ? num : floorDigit,
      nextDigit: p >= 0.992 ? num : nextDigit,
      frac: p >= 0.992 ? 0 : frac,
    };
  });
}
