import { Layers, Printer, RotateCcw, RotateCw, Ruler, Shirt, Sparkles, Tag } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { PRINT_FORMAT_SPECS, triggerIsolatedPrint } from '../utils/printSystem';
import { useConfirm } from './ConfirmDialog';
import { TemplatePrintToolbar, type PaperPresetState } from './TemplatePrintToolbar';

type ApparelScenario =
  | 'all'
  | 'formal'
  | 'campaigns'
  | 'hackathon'
  | 'volunteering'
  | 'media'
  | 'accessories';

type LanyardRole = 'member' | 'guest' | 'participant';
type CapColor = 'navy' | 'white' | 'sky';
type OxfordColor = 'ice' | 'sky';

interface GarmentSizeRow {
  size: string;
  label: string;
  chestCm: number;
  lengthCm: number;
  sleeveCm: number;
  shoulderCm: number;
  crestCm: number;
}

const DEFAULT_SIZE_MATRIX: GarmentSizeRow[] = [
  { size: 'XS', label: 'صغير جداً', chestCm: 47, lengthCm: 66, sleeveCm: 20, shoulderCm: 41, crestCm: 6.5 },
  { size: 'S', label: 'صغير', chestCm: 50, lengthCm: 69, sleeveCm: 21, shoulderCm: 43, crestCm: 7.0 },
  { size: 'M', label: 'متوسط', chestCm: 53, lengthCm: 72, sleeveCm: 22, shoulderCm: 45, crestCm: 7.0 },
  { size: 'L', label: 'كبير', chestCm: 56, lengthCm: 74, sleeveCm: 23, shoulderCm: 47, crestCm: 7.5 },
  { size: 'XL', label: 'كبير جداً', chestCm: 59, lengthCm: 76, sleeveCm: 24, shoulderCm: 49, crestCm: 7.5 },
  { size: '2XL', label: '2XL', chestCm: 63, lengthCm: 78, sleeveCm: 25, shoulderCm: 51, crestCm: 8.0 },
  { size: '3XL', label: '3XL', chestCm: 67, lengthCm: 80, sleeveCm: 26, shoulderCm: 53, crestCm: 8.0 },
];

function MiniHexMark({
  monoLight = false,
  x = 0,
  y = 0,
  scale = 0.35,
}: {
  monoLight?: boolean;
  x?: number;
  y?: number;
  scale?: number;
}) {
  const hexFill = monoLight ? '#0F172A' : '#FFFFFF';
  const hexStroke = monoLight ? '#FFFFFF' : '#0F172A';
  const nodeFill = monoLight ? '#FFFFFF' : '#0284C7';
  const chevronFill = monoLight ? '#FFFFFF' : '#10B981';

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <polygon
        points="32,4.5 56,18.2 56,45.8 32,59.5 8,45.8 8,18.2"
        fill={hexFill}
        stroke={hexStroke}
        strokeWidth="4.8"
        strokeLinejoin="round"
      />
      <g
        stroke={monoLight ? '#FFFFFF' : '#0F172A'}
        strokeWidth="1.6"
        strokeDasharray="2.3 2.1"
        strokeLinecap="round"
        strokeOpacity="0.82"
      >
        <line x1="32" y1="15.5" x2="20" y2="24.5" />
        <line x1="32" y1="15.5" x2="44" y2="24.5" />
        <line x1="20" y1="24.5" x2="12.5" y2="41" />
        <line x1="44" y1="24.5" x2="51.5" y2="41" />
        <line x1="20" y1="24.5" x2="32" y2="46.8" />
        <line x1="44" y1="24.5" x2="32" y2="46.8" />
      </g>
      <circle cx="32" cy="15.5" r="2.8" fill={nodeFill} />
      <circle cx="20" cy="24.5" r="2.8" fill={nodeFill} />
      <circle cx="44" cy="24.5" r="2.8" fill={nodeFill} />
      <circle cx="32" cy="46.8" r="2.8" fill={nodeFill} />
      <path
        d="M11 40.6 L32 22.8 L53 40.6 L53 46.6 L32 29.4 L11 46.6 Z"
        fill={chevronFill}
      />
    </g>
  );
}

/* 1. Realistic Tailored Formal Blazer + Dress Shirt + Emerald Tie + Lapel Pin */
function RealisticFormalBlazerSvg({ view }: { view: 'front' | 'back' }) {
  const uid = useId().replace(/:/g, '');
  const navyId = `blazerNavy-${uid}`;
  const shirtId = `shirtIce-${uid}`;
  const lapelId = `blazerLapel-${uid}`;
  const shadowId = `clothShadow-${uid}`;

  return (
    <svg viewBox="0 0 240 240" className="w-full h-52 select-none" role="img" aria-label="السترة الرسمية الكحلية للقاءات المؤسسية">
      <defs>
        <linearGradient id={navyId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="50%" stopColor="#0F172A" />
          <stop offset="100%" stopColor="#080E1B" />
        </linearGradient>
        <linearGradient id={shirtId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E2E8F0" />
        </linearGradient>
        <linearGradient id={lapelId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
        <filter id={shadowId} x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#0F172A" floodOpacity="0.16" />
        </filter>
      </defs>

      <ellipse cx="120" cy="224" rx="64" ry="8" fill="#0F172A" fillOpacity="0.08" />

      {view === 'front' ? (
        <g filter={`url(#${shadowId})`}>
          {/* Tailored Sleeves with subtle inner crease */}
          <path d="M62 46 C42 52 34 72 28 118 L24 186 L48 189 L59 124 L67 74 Z" fill={`url(#${navyId})`} />
          <path d="M178 46 C198 52 206 72 212 118 L216 186 L192 189 L181 124 L173 74 Z" fill={`url(#${navyId})`} />
          <path d="M40 116 Q49 121 56 124" stroke="#334155" strokeWidth="1" fill="none" opacity="0.7" />
          <path d="M200 116 Q191 121 184 124" stroke="#334155" strokeWidth="1" fill="none" opacity="0.7" />

          {/* Crisp Shirt Cuffs + Sleeve Buttons */}
          <path d="M24 186 L48 189 L47 195 L23 192 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.7" />
          <path d="M216 186 L192 189 L193 195 L217 192 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.7" />
          <circle cx="30" cy="176" r="1.4" fill="#64748B" />
          <circle cx="30" cy="181" r="1.4" fill="#64748B" />
          <circle cx="210" cy="176" r="1.4" fill="#64748B" />
          <circle cx="210" cy="181" r="1.4" fill="#64748B" />

          {/* Structured Jacket Torso */}
          <path
            d="M62 46 L94 34 L146 34 L178 46 L184 114 L180 206 C180 211 174 214 166 214 L126 214 L120 198 L114 214 L74 214 C66 214 60 211 60 206 L56 114 Z"
            fill={`url(#${navyId})`}
          />

          {/* Shirt V + Spread Collar */}
          <path d="M97 34 L120 122 L143 34 Z" fill={`url(#${shirtId})`} />
          <path d="M97 34 L112 52 L120 42 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.8" />
          <path d="M143 34 L128 52 L120 42 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.8" />

          {/* Woven Silk Tie with Emerald Brand Accent */}
          <path d="M116 42 L124 42 L126 52 L114 52 Z" fill="#0B1324" />
          <path d="M115 52 L125 52 L127 104 L120 116 L113 104 Z" fill="#0F172A" />
          <path d="M114 82 L126 73 L126 79 L114 88 Z" fill="#10B981" />
          <path d="M114 91 L126 83 L126 86 L114 94 Z" fill="#0284C7" opacity="0.8" />

          {/* Notched Peak Lapels with AMF Stitching */}
          <path d="M97 34 L82 48 L92 64 L85 68 L119 124 L106 54 Z" fill={`url(#${lapelId})`} stroke="#475569" strokeWidth="0.8" />
          <path d="M143 34 L158 48 L148 64 L155 68 L121 124 L134 54 Z" fill={`url(#${lapelId})`} stroke="#475569" strokeWidth="0.8" />
          <path d="M87 68 L116 116" stroke="#64748B" strokeWidth="0.6" strokeDasharray="2 2" />
          <path d="M153 68 L124 116" stroke="#64748B" strokeWidth="0.6" strokeDasharray="2 2" />

          {/* Welt Breast Pocket + Emerald Silk Pocket Square */}
          <path d="M146 80 L166 76 L166 83 L146 86 Z" fill="#10B981" />
          <path d="M150 77 L157 74 L163 78" fill="#34D399" />
          <path d="M142 84 L168 84 L168 89 L142 89 Z" fill="#1E293B" stroke="#475569" strokeWidth="0.7" />

          {/* Lower Flap Pockets */}
          <path d="M71 154 L101 156 L101 164 L71 162 Z" fill="#0B1324" stroke="#475569" strokeWidth="0.8" />
          <path d="M169 154 L139 156 L139 164 L169 162 Z" fill="#0B1324" stroke="#475569" strokeWidth="0.8" />

          {/* Brushed Metallic Suit Buttons */}
          <circle cx="120" cy="136" r="3.4" fill="#334155" stroke="#94A3B8" strokeWidth="0.8" />
          <circle cx="120" cy="162" r="3.4" fill="#334155" stroke="#94A3B8" strokeWidth="0.8" />

          {/* Enamel Hex Lapel Crest */}
          <circle cx="88" cy="79" r="9.5" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1" />
          <MiniHexMark x={79.5} y={70.5} scale={0.265} />

          {/* Vertical Waist Darts */}
          <line x1="120" y1="124" x2="120" y2="198" stroke="#1E293B" strokeWidth="1" />
          <path d="M84 96 Q86 135 80 198" stroke="#334155" strokeWidth="0.8" fill="none" />
          <path d="M156 96 Q154 135 160 198" stroke="#334155" strokeWidth="0.8" fill="none" />
        </g>
      ) : (
        <g filter={`url(#${shadowId})`}>
          <path d="M62 46 C42 52 34 72 28 118 L24 186 L48 189 L59 124 L67 74 Z" fill={`url(#${navyId})`} />
          <path d="M178 46 C198 52 206 72 212 118 L216 186 L192 189 L181 124 L173 74 Z" fill={`url(#${navyId})`} />
          <path d="M62 46 L94 34 L146 34 L178 46 L184 114 L180 212 L123 212 L120 176 L117 212 L60 212 L56 114 Z" fill={`url(#${navyId})`} />
          <path d="M94 34 Q120 42 146 34 L142 44 Q120 50 98 44 Z" fill="#1E293B" stroke="#334155" strokeWidth="0.7" />
          {/* Princess Back Seams & Double Vent */}
          <line x1="120" y1="44" x2="120" y2="176" stroke="#334155" strokeWidth="0.9" strokeDasharray="3 2" />
          <path d="M84 54 Q90 112 78 212" stroke="#334155" strokeWidth="0.8" fill="none" />
          <path d="M156 54 Q150 112 162 212" stroke="#334155" strokeWidth="0.8" fill="none" />
          <line x1="78" y1="168" x2="78" y2="212" stroke="#475569" strokeWidth="1.2" />
          <line x1="162" y1="168" x2="162" y2="212" stroke="#475569" strokeWidth="1.2" />
          {/* Inner Collar Label Tag */}
          <rect x="96" y="54" width="48" height="14" rx="2" fill="#0B1324" stroke="#334155" strokeWidth="0.7" />
          <text x="120" y="63.5" textAnchor="middle" fill="#CBD5E1" fontSize="6.5" fontFamily="JetBrains Mono, monospace" letterSpacing="1.6">
            ITSU · OFFICIAL
          </text>
        </g>
      )}
    </svg>
  );
}

/* 2. Realistic Official Executive Dress Shirt & Ceremonial Sash */
function RealisticSashAndShirtSvg() {
  const uid = useId().replace(/:/g, '');
  const crispId = `crispShirt-${uid}`;
  const sashId = `sashNavy-${uid}`;
  const shadowId = `softDrop-${uid}`;

  return (
    <svg viewBox="0 0 240 240" className="w-full h-52 select-none" role="img" aria-label="القميص الأبيض الرسمي ووشاح التمثيل المؤسسي">
      <defs>
        <linearGradient id={crispId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="70%" stopColor="#F8FAFC" />
          <stop offset="100%" stopColor="#E2E8F0" />
        </linearGradient>
        <linearGradient id={sashId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
        <filter id={shadowId} x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#0F172A" floodOpacity="0.12" />
        </filter>
      </defs>

      <ellipse cx="115" cy="222" rx="72" ry="7" fill="#0F172A" fillOpacity="0.07" />

      <g filter={`url(#${shadowId})`}>
        <path d="M46 46 C26 52 20 74 16 122 L14 186 L36 188 L46 116 L52 72 Z" fill={`url(#${crispId})`} stroke="#CBD5E1" strokeWidth="1" />
        <path d="M148 46 C168 52 174 74 178 122 L180 186 L158 188 L148 116 L142 72 Z" fill={`url(#${crispId})`} stroke="#CBD5E1" strokeWidth="1" />
        <path d="M46 46 L76 32 L118 32 L148 46 L146 206 C125 212 69 212 48 206 Z" fill={`url(#${crispId})`} stroke="#CBD5E1" strokeWidth="1" />
        {/* Shoulder Yoke Seam */}
        <path d="M52 54 Q97 62 142 54" stroke="#E2E8F0" strokeWidth="0.9" fill="none" />
        {/* Spread Collar */}
        <path d="M76 32 L97 52 L118 32" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1" />
        <path d="M76 32 L68 48 L92 56 L97 48 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
        <path d="M118 32 L126 48 L102 56 L97 48 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
        {/* Center Placket & Mother-of-Pearl Buttons */}
        <rect x="93" y="52" width="8" height="154" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="0.7" />
        <circle cx="97" cy="74" r="2.2" fill="#94A3B8" />
        <circle cx="97" cy="100" r="2.2" fill="#94A3B8" />
        <circle cx="97" cy="126" r="2.2" fill="#94A3B8" />
        <circle cx="97" cy="152" r="2.2" fill="#94A3B8" />
        <circle cx="97" cy="178" r="2.2" fill="#94A3B8" />
        {/* Monogrammed French Cuff */}
        <rect x="159" y="170" width="20" height="16" rx="2" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="0.8" />
        <text x="169" y="181" textAnchor="middle" fill="#0F172A" fontSize="6.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
          ITSU
        </text>
      </g>

      {/* Ceremonial Delegation Sash */}
      <g filter={`url(#${shadowId})`} transform="translate(174, 38)">
        <path d="M8 0 L38 0 L38 148 L23 166 L8 148 Z" fill={`url(#${sashId})`} />
        <path d="M10 3 L36 3 L36 146 L23 162 L10 146 Z" fill="none" stroke="#334155" strokeWidth="0.7" strokeDasharray="2 2" />
        <rect x="8" y="114" width="30" height="7" fill="#10B981" />
        <rect x="8" y="124" width="30" height="3" fill="#0284C7" />
        <MiniHexMark monoLight x={10} y={24} scale={0.4} />
        <text x="23" y="72" textAnchor="middle" fill="#FFFFFF" fontSize="7" fontWeight="700" fontFamily="Cairo, sans-serif">
          التمثيل
        </text>
        <text x="23" y="83" textAnchor="middle" fill="#CBD5E1" fontSize="6" fontFamily="JetBrains Mono, monospace">
          ITSU
        </text>
      </g>
    </svg>
  );
}

/* 3. Realistic Committee Official Polo (Front & Back) */
function RealisticPoloSvg({ view }: { view: 'front' | 'back' }) {
  const uid = useId().replace(/:/g, '');
  const poloId = `poloNavy-${uid}`;
  const collarId = `emeraldCollar-${uid}`;
  const shadowId = `poloShadow-${uid}`;

  return (
    <svg viewBox="0 0 240 240" className="w-full h-52 select-none" role="img" aria-label="القميص الرسمي للجان التنظيمية">
      <defs>
        <linearGradient id={poloId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="60%" stopColor="#0F172A" />
          <stop offset="100%" stopColor="#081020" />
        </linearGradient>
        <linearGradient id={collarId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#047857" />
          <stop offset="50%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
        <filter id={shadowId} x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#0F172A" floodOpacity="0.16" />
        </filter>
      </defs>

      <ellipse cx="120" cy="222" rx="60" ry="7" fill="#0F172A" fillOpacity="0.08" />

      <g filter={`url(#${shadowId})`}>
        <path d="M62 46 L26 84 L48 108 L68 88 Z" fill={`url(#${poloId})`} />
        <path d="M178 46 L214 84 L192 108 L172 88 Z" fill={`url(#${poloId})`} />
        <path d="M26 84 L48 108 L52 104 L30 80 Z" fill="#10B981" />
        <path d="M214 84 L192 108 L188 104 L210 80 Z" fill="#10B981" />

        <path d="M62 46 L94 34 L146 34 L178 46 L172 208 C142 214 98 214 68 208 Z" fill={`url(#${poloId})`} />
        <path d="M65 54 Q120 62 175 54" stroke="#334155" strokeWidth="0.7" fill="none" />
        {/* Ribbed Knit Collar */}
        <path d="M94 34 Q120 48 146 34 L140 48 L120 56 L100 48 Z" fill={`url(#${collarId})`} />

        {view === 'front' ? (
          <>
            <path d="M114 48 L126 48 L126 88 L114 88 Z" fill="#0B1324" stroke="#334155" strokeWidth="0.8" />
            <circle cx="120" cy="60" r="2.2" fill="#10B981" />
            <circle cx="120" cy="76" r="2.2" fill="#10B981" />
            <MiniHexMark monoLight x={136} y={76} scale={0.34} />
            <text x="147" y="106" textAnchor="middle" fill="#94A3B8" fontSize="6.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              ITSU
            </text>
            <path d="M69 194 L171 194" stroke="#334155" strokeWidth="0.9" strokeDasharray="3 2" />
            <rect x="68" y="196" width="12" height="10" rx="1" fill="#0284C7" />
          </>
        ) : (
          <>
            <rect x="78" y="76" width="84" height="24" rx="4" fill="#0284C7" />
            <text x="120" y="92" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="700" fontFamily="Cairo, sans-serif">
              اللجنة المنظمة
            </text>
            <text x="120" y="114" textAnchor="middle" fill="#10B981" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono, monospace" letterSpacing="1.5">
              ITSU · SEBHA UNIV.
            </text>
          </>
        )}
      </g>
    </svg>
  );
}

/* 4. Realistic Organizer Field Vest (Front & Back) */
function RealisticOrganizerVestSvg({ view }: { view: 'front' | 'back' }) {
  const uid = useId().replace(/:/g, '');
  const slateId = `vestSlate-${uid}`;
  const shadowId = `vestShadow-${uid}`;

  return (
    <svg viewBox="0 0 240 240" className="w-full h-52 select-none" role="img" aria-label="صديري التنظيم الميداني">
      <defs>
        <linearGradient id={slateId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
        <filter id={shadowId} x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="5" stdDeviation="4.5" floodColor="#0F172A" floodOpacity="0.16" />
        </filter>
      </defs>

      <ellipse cx="120" cy="222" rx="58" ry="7" fill="#0F172A" fillOpacity="0.08" />

      <g filter={`url(#${shadowId})`} transform="translate(0, 10)">
        <path
          d="M72 36 L94 34 L120 56 L146 34 L168 36 L166 72 C160 88 164 102 174 114 L174 196 L66 196 L66 114 C76 102 80 88 74 72 Z"
          fill={`url(#${slateId})`}
        />
        {/* Reflective High-Visibility Trim Stripes */}
        <rect x="66" y="138" width="108" height="8" fill="#0284C7" />
        <rect x="66" y="148" width="108" height="5" fill="#10B981" />

        {view === 'front' ? (
          <>
            <line x1="120" y1="56" x2="120" y2="196" stroke="#64748B" strokeWidth="2.2" strokeDasharray="3 2" />
            <rect x="117" y="64" width="6" height="10" rx="1.5" fill="#CBD5E1" />
            <rect x="75" y="160" width="34" height="26" rx="3" fill="#1E293B" stroke="#475569" strokeWidth="0.9" />
            <rect x="131" y="160" width="34" height="26" rx="3" fill="#1E293B" stroke="#475569" strokeWidth="0.9" />
            <line x1="78" y1="166" x2="106" y2="166" stroke="#334155" strokeWidth="0.8" />
            <line x1="134" y1="166" x2="162" y2="166" stroke="#334155" strokeWidth="0.8" />
            <MiniHexMark monoLight x={136} y={76} scale={0.34} />
            <rect x="76" y="84" width="28" height="16" rx="2" fill="#0B1324" stroke="#38BDF8" strokeWidth="0.8" />
            <text x="90" y="95" textAnchor="middle" fill="#FFFFFF" fontSize="6.5" fontWeight="700" fontFamily="Cairo, sans-serif">
              منظّم
            </text>
          </>
        ) : (
          <>
            <rect x="76" y="72" width="88" height="32" rx="4" fill="#0B1324" stroke="#38BDF8" strokeWidth="0.9" />
            <text x="120" y="90" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800" fontFamily="Cairo, sans-serif">
              اللجنة المنظمة
            </text>
            <text x="120" y="118" textAnchor="middle" fill="#38BDF8" fontSize="7.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              ORGANIZER · ITSU
            </text>
          </>
        )}
      </g>
    </svg>
  );
}

/* 5. Standalone 3D-Curved 6-Panel Embroidered Cap (Navy / White / Sky) */
function RealisticEmbroideredCapSvg({ color }: { color: CapColor }) {
  const uid = useId().replace(/:/g, '');
  const shadowId = `capShadow-${uid}`;
  const crownFill = color === 'white' ? '#F8FAFC' : color === 'sky' ? '#0284C7' : '#0F172A';
  const seamStroke = color === 'white' ? '#CBD5E1' : color === 'sky' ? '#0369A1' : '#334155';
  const brimFill = color === 'navy' ? '#0284C7' : '#0F172A';
  const isMonoLight = color !== 'white';

  return (
    <svg viewBox="0 0 240 240" className="w-full h-52 select-none" role="img" aria-label="القبعة الرسمية المطرزة بالشعار السداسي">
      <defs>
        <filter id={shadowId} x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#0F172A" floodOpacity="0.16" />
        </filter>
      </defs>

      <ellipse cx="120" cy="196" rx="76" ry="10" fill="#0F172A" fillOpacity="0.09" />

      <g filter={`url(#${shadowId})`}>
        <ellipse cx="120" cy="60" rx="6" ry="3.5" fill={brimFill} />
        <path
          d="M46 132 C46 72 86 58 120 58 C154 58 194 72 194 132 Z"
          fill={crownFill}
          stroke={seamStroke}
          strokeWidth="1.2"
        />
        <path d="M120 58 L120 132" stroke={seamStroke} strokeWidth="0.9" strokeDasharray="3 2" />
        <path d="M120 58 C92 78 82 104 82 132" stroke={seamStroke} strokeWidth="0.9" fill="none" />
        <path d="M120 58 C148 78 158 104 158 132" stroke={seamStroke} strokeWidth="0.9" fill="none" />
        <circle cx="94" cy="78" r="2.2" fill={seamStroke} />
        <circle cx="146" cy="78" r="2.2" fill={seamStroke} />
        <circle cx="66" cy="96" r="2.2" fill={seamStroke} />
        <circle cx="174" cy="96" r="2.2" fill={seamStroke} />

        <MiniHexMark monoLight={isMonoLight} x={101} y={76} scale={0.58} />

        <path d="M44 132 Q120 156 196 132 Q192 162 120 166 Q48 162 44 132 Z" fill={brimFill} />
        <path
          d="M52 138 Q120 160 188 138"
          stroke={color === 'navy' ? '#38BDF8' : '#10B981'}
          strokeWidth="1.2"
          fill="none"
          opacity="0.85"
        />
        <rect x="168" y="114" width="22" height="11" rx="2" fill="#10B981" />
        <text x="179" y="122" textAnchor="middle" fill="#FFFFFF" fontSize="6" fontWeight="800" fontFamily="JetBrains Mono, monospace">
          ITSU
        </text>
      </g>
    </svg>
  );
}

/* 6. Interactive Role-Coded Lanyard + Metal Clasp + PVC Holder */
function RealisticLanyardSvg({ role }: { role: LanyardRole }) {
  const uid = useId().replace(/:/g, '');
  const shadowId = `lanShadow-${uid}`;
  const ribbonColor =
    role === 'member' ? '#0F172A' : role === 'guest' ? '#0284C7' : '#047857';
  const badgeRoleLabel =
    role === 'member' ? 'عضو مجلس / لجنة' : role === 'guest' ? 'ضيف / مدرب' : 'مشارك فعالية';

  return (
    <svg viewBox="0 0 240 240" className="w-full h-52 select-none" role="img" aria-label="شريط التعليق وحامل البطاقة">
      <defs>
        <filter id={shadowId} x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#0F172A" floodOpacity="0.14" />
        </filter>
      </defs>

      <g filter={`url(#${shadowId})`}>
        <path d="M84 10 L102 10 L122 105 L108 105 Z" fill={ribbonColor} />
        <path d="M156 10 L138 10 L118 105 L132 105 Z" fill={ribbonColor} opacity="0.9" />
        <rect x="108" y="4" width="24" height="9" rx="2" fill="#334155" />
        <text
          x="99"
          y="62"
          transform="rotate(75, 99, 62)"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="6.5"
          fontWeight="700"
          fontFamily="JetBrains Mono, monospace"
        >
          ITSU · SEBHA
        </text>
        <rect x="113" y="102" width="14" height="9" rx="2" fill="#CBD5E1" stroke="#64748B" strokeWidth="0.8" />
        <circle cx="120" cy="116" r="5" fill="none" stroke="#64748B" strokeWidth="2.5" />

        <rect x="76" y="120" width="88" height="110" rx="8" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
        <rect x="108" y="124" width="24" height="4" rx="2" fill="#CBD5E1" />
        <MiniHexMark x={102} y={134} scale={0.56} />
        <text x="120" y="182" textAnchor="middle" fill="#0F172A" fontSize="10" fontWeight="800" fontFamily="Cairo, sans-serif">
          اتحاد الطلبة
        </text>
        <text x="120" y="195" textAnchor="middle" fill="#475569" fontSize="7.5" fontFamily="Cairo, sans-serif">
          كلية تقنية المعلومات
        </text>
        <rect x="86" y="204" width="68" height="17" rx="4" fill={ribbonColor} />
        <text x="120" y="215.5" textAnchor="middle" fill="#FFFFFF" fontSize="7.5" fontWeight="700" fontFamily="Cairo, sans-serif">
          {badgeRoleLabel}
        </text>
      </g>
    </svg>
  );
}

/* 7. Realistic Tech Hoodie (Snow White or Dark Navy, Front & Back) */
function RealisticTechHoodieSvg({
  view,
  colorVariant,
}: {
  view: 'front' | 'back';
  colorVariant: 'white' | 'navy';
}) {
  const uid = useId().replace(/:/g, '');
  const shadowId = `hoodShadow-${uid}`;
  const isWhite = colorVariant === 'white';
  const bodyFill = isWhite ? '#F8FAFC' : '#0F172A';
  const shadeFill = isWhite ? '#E2E8F0' : '#1E293B';
  const strokeCol = isWhite ? '#CBD5E1' : '#334155';
  const textCol = isWhite ? '#0F172A' : '#FFFFFF';

  return (
    <svg viewBox="0 0 240 240" className="w-full h-52 select-none" role="img" aria-label="سويتشيرت وهودي الهاكاثون التقني">
      <defs>
        <filter id={shadowId} x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#0F172A" floodOpacity="0.14" />
        </filter>
      </defs>
      <ellipse cx="120" cy="224" rx="64" ry="7" fill="#0F172A" fillOpacity="0.08" />

      <g filter={`url(#${shadowId})`}>
        <path d="M88 38 C88 12 152 12 152 38 C142 54 98 54 88 38 Z" fill={shadeFill} stroke={strokeCol} strokeWidth="1.2" />
        <path d="M62 48 C40 56 32 82 26 128 L24 186 L48 188 L58 118 L66 76 Z" fill={bodyFill} stroke={strokeCol} strokeWidth="1" />
        <path d="M178 48 C200 56 208 82 214 128 L216 186 L192 188 L182 118 L174 76 Z" fill={bodyFill} stroke={strokeCol} strokeWidth="1" />
        <path d="M31 118 L57 122 L56 129 L30 125 Z" fill="#0284C7" />
        <path d="M209 118 L183 122 L184 129 L210 125 Z" fill="#0284C7" />
        <rect x="24" y="182" width="24" height="8" rx="2" fill={shadeFill} stroke={strokeCol} strokeWidth="0.8" />
        <rect x="192" y="182" width="24" height="8" rx="2" fill={shadeFill} stroke={strokeCol} strokeWidth="0.8" />

        <path
          d="M62 48 L92 38 C110 52 130 52 148 38 L178 48 L174 202 L66 202 Z"
          fill={bodyFill}
          stroke={strokeCol}
          strokeWidth="1.1"
        />
        <rect x="66" y="194" width="108" height="12" rx="2" fill={shadeFill} stroke={strokeCol} strokeWidth="0.9" />

        {view === 'front' ? (
          <>
            <path d="M108 49 Q106 72 108 86" stroke={isWhite ? '#475569' : '#94A3B8'} strokeWidth="2" strokeLinecap="round" fill="none" />
            <path d="M132 49 Q134 72 132 86" stroke={isWhite ? '#475569' : '#94A3B8'} strokeWidth="2" strokeLinecap="round" fill="none" />
            <MiniHexMark monoLight={!isWhite} x={98} y={66} scale={0.68} />
            <text x="120" y="122" textAnchor="middle" fill={textCol} fontSize="9.5" fontWeight="800" fontFamily="Cairo, sans-serif">
              اتحاد الطلبة · ITSU
            </text>
            <path
              d="M84 146 L156 146 L162 184 L78 184 Z"
              fill={shadeFill}
              fillOpacity="0.65"
              stroke={strokeCol}
              strokeWidth="1"
            />
          </>
        ) : (
          <>
            <MiniHexMark monoLight={!isWhite} x={95} y={76} scale={0.78} />
            <text x="120" y="142" textAnchor="middle" fill="#0284C7" fontSize="11" fontWeight="800" fontFamily="JetBrains Mono, monospace">
              &lt;ITSU HACKATHON /&gt;
            </text>
            <text x="120" y="158" textAnchor="middle" fill={textCol} fontSize="8" fontFamily="Cairo, sans-serif">
              كلية تقنية المعلومات · جامعة سبها
            </text>
          </>
        )}
      </g>
    </svg>
  );
}

/* 8. Field Crew Tee + Welcome Kit Tote, Notebook & Mug */
function RealisticFieldCrewAndKitSvg() {
  const uid = useId().replace(/:/g, '');
  const crewId = `skyCrew-${uid}`;
  const shadowId = `kitShadow-${uid}`;

  return (
    <svg viewBox="0 0 240 240" className="w-full h-52 select-none" role="img" aria-label="تيشيرت العمل التقني وحزمة المقتنيات">
      <defs>
        <linearGradient id={crewId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#0369A1" />
        </linearGradient>
        <filter id={shadowId} x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#0F172A" floodOpacity="0.14" />
        </filter>
      </defs>

      <ellipse cx="120" cy="222" rx="82" ry="7" fill="#0F172A" fillOpacity="0.07" />

      <g filter={`url(#${shadowId})`} transform="translate(-14, 4)">
        <path d="M46 42 L18 72 L36 92 L54 74 Z" fill={`url(#${crewId})`} />
        <path d="M138 42 L166 72 L148 92 L130 74 Z" fill={`url(#${crewId})`} />
        <path d="M46 42 L74 32 Q92 44 110 32 L138 42 L134 184 L50 184 Z" fill={`url(#${crewId})`} />
        <path d="M74 32 Q92 46 110 32" fill="none" stroke="#E0F2FE" strokeWidth="2.5" />
        <MiniHexMark x={101} y={66} scale={0.34} />
        <text x="150" y="76" transform="rotate(38, 150, 76)" textAnchor="middle" fill="#FFFFFF" fontSize="6.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
          &lt;ITSU/&gt;
        </text>
      </g>

      <g filter={`url(#${shadowId})`} transform="translate(114, 72)">
        <path d="M24 30 C24 8 60 8 60 30" fill="none" stroke="#0F172A" strokeWidth="3.5" strokeLinecap="round" />
        <rect x="10" y="30" width="64" height="76" rx="4" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.2" />
        <MiniHexMark x={28} y={44} scale={0.44} />
        <text x="42" y="88" textAnchor="middle" fill="#0F172A" fontSize="7" fontWeight="800" fontFamily="JetBrains Mono, monospace">
          &lt;ITSU/&gt;
        </text>

        <rect x="64" y="54" width="44" height="62" rx="4" fill="#0F172A" stroke="#334155" strokeWidth="1" />
        <rect x="98" y="54" width="2" height="62" fill="#10B981" />
        <MiniHexMark monoLight x={73} y={66} scale={0.38} />
        <text x="86" y="104" textAnchor="middle" fill="#E2E8F0" fontSize="6" fontFamily="Cairo, sans-serif">
          دفتر A5
        </text>

        <rect x="-8" y="88" width="28" height="30" rx="4" fill="#0F172A" />
        <path d="M20 94 C28 94 28 112 20 112" fill="none" stroke="#0F172A" strokeWidth="3" />
        <rect x="-2" y="96" width="16" height="12" rx="2" fill="#10B981" />
        <text x="6" y="104.5" textAnchor="middle" fill="#FFFFFF" fontSize="5.2" fontWeight="700" fontFamily="JetBrains Mono, monospace">
          ITSU
        </text>
      </g>
    </svg>
  );
}

/* 9. Technical Lab & Robotics Coat */
function RealisticTechLabCoatSvg() {
  const uid = useId().replace(/:/g, '');
  const coatId = `labCoat-${uid}`;
  const shadowId = `coatShadow-${uid}`;

  return (
    <svg viewBox="0 0 240 240" className="w-full h-52 select-none" role="img" aria-label="معطف المختبرات والورش التقنية">
      <defs>
        <linearGradient id={coatId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E2E8F0" />
        </linearGradient>
        <filter id={shadowId} x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#0F172A" floodOpacity="0.13" />
        </filter>
      </defs>

      <ellipse cx="120" cy="224" rx="64" ry="7" fill="#0F172A" fillOpacity="0.07" />

      <g filter={`url(#${shadowId})`}>
        <path d="M62 46 C42 52 34 72 28 118 L24 186 L48 189 L59 124 L67 74 Z" fill={`url(#${coatId})`} stroke="#CBD5E1" strokeWidth="1" />
        <path d="M178 46 C198 52 206 72 212 118 L216 186 L192 189 L181 124 L173 74 Z" fill={`url(#${coatId})`} stroke="#CBD5E1" strokeWidth="1" />
        <path d="M62 46 L94 34 L146 34 L178 46 L184 128 L182 214 L58 214 L56 128 Z" fill={`url(#${coatId})`} stroke="#CBD5E1" strokeWidth="1" />

        <path d="M94 34 L120 94 L146 34" fill="#F1F5F9" stroke="#94A3B8" strokeWidth="0.9" />
        <path d="M94 34 L82 54 L94 64 L118 100 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.9" />
        <path d="M146 34 L158 54 L146 64 L122 100 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.9" />

        <line x1="120" y1="98" x2="120" y2="214" stroke="#CBD5E1" strokeWidth="1" />
        <circle cx="120" cy="116" r="2.6" fill="#0284C7" />
        <circle cx="120" cy="144" r="2.6" fill="#0284C7" />
        <circle cx="120" cy="172" r="2.6" fill="#0284C7" />

        <rect x="138" y="84" width="28" height="28" rx="2.5" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="0.9" />
        <rect x="138" y="84" width="28" height="4" fill="#0284C7" />
        <MiniHexMark x={141} y={90} scale={0.34} />

        <rect x="68" y="142" width="38" height="42" rx="3" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1" />
        <rect x="134" y="142" width="38" height="42" rx="3" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1" />
        <rect x="134" y="142" width="38" height="5" fill="#10B981" />
      </g>
    </svg>
  );
}

/* 10. Field Windbreaker + Utility Shirt + Media Press Armband */
function RealisticFieldWindbreakerSvg() {
  const uid = useId().replace(/:/g, '');
  const windId = `windSky-${uid}`;
  const shadowId = `windShadow-${uid}`;

  return (
    <svg viewBox="0 0 240 240" className="w-full h-52 select-none" role="img" aria-label="سترة ميدانية واقية وشارة الذراع">
      <defs>
        <linearGradient id={windId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#0369A1" />
        </linearGradient>
        <filter id={shadowId} x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="5" stdDeviation="4.5" floodColor="#0F172A" floodOpacity="0.15" />
        </filter>
      </defs>

      <ellipse cx="120" cy="222" rx="64" ry="7" fill="#0F172A" fillOpacity="0.08" />

      <g filter={`url(#${shadowId})`}>
        <path d="M60 48 C38 56 30 80 24 128 L22 184 L46 186 L56 118 L64 78 Z" fill={`url(#${windId})`} />
        <path d="M180 48 C202 56 210 80 216 128 L218 184 L194 186 L184 118 L176 78 Z" fill={`url(#${windId})`} />
        <path d="M60 48 L92 34 L148 34 L180 48 L174 88 L66 88 Z" fill="#0F172A" />
        <path d="M66 88 L174 88 L172 204 L68 204 Z" fill={`url(#${windId})`} />
        <rect x="92" y="24" width="56" height="18" rx="4" fill="#0F172A" stroke="#334155" strokeWidth="1" />
        <line x1="120" y1="42" x2="120" y2="204" stroke="#E2E8F0" strokeWidth="2.2" />
        <line x1="76" y1="146" x2="88" y2="176" stroke="#0F172A" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="164" y1="146" x2="152" y2="176" stroke="#0F172A" strokeWidth="2.2" strokeLinecap="round" />
        <MiniHexMark monoLight x={135} y={96} scale={0.42} />
        <rect x="26" y="106" width="27" height="16" rx="2" fill="#047857" stroke="#FFFFFF" strokeWidth="0.8" />
        <text x="39.5" y="116.5" textAnchor="middle" fill="#FFFFFF" fontSize="5.8" fontWeight="700" fontFamily="Cairo, sans-serif">
          إرشاد / إعلام
        </text>
      </g>
    </svg>
  );
}

/* 11. Media Crew Multi-Pocket Press Vest */
function RealisticMediaCrewVestSvg() {
  const uid = useId().replace(/:/g, '');
  const slateId = `mediaSlate-${uid}`;
  const shadowId = `mediaShadow-${uid}`;

  return (
    <svg viewBox="0 0 240 240" className="w-full h-52 select-none" role="img" aria-label="سترة فريق الإعلام والتغطية الميدانية">
      <defs>
        <linearGradient id={slateId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
        <filter id={shadowId} x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="5" stdDeviation="4.5" floodColor="#0F172A" floodOpacity="0.16" />
        </filter>
      </defs>

      <ellipse cx="120" cy="222" rx="58" ry="7" fill="#0F172A" fillOpacity="0.08" />

      <g filter={`url(#${shadowId})`}>
        <path d="M58 50 L30 78 L46 98 L66 80 Z" fill="#E2E8F0" stroke="#CBD5E1" strokeWidth="0.8" />
        <path d="M182 50 L210 78 L194 98 L174 80 Z" fill="#E2E8F0" stroke="#CBD5E1" strokeWidth="0.8" />
        <path d="M68 42 L94 34 L120 62 L146 34 L172 42 L170 78 L178 198 L62 198 L70 78 Z" fill={`url(#${slateId})`} />
        <line x1="120" y1="62" x2="120" y2="198" stroke="#64748B" strokeWidth="2" strokeDasharray="3 2" />
        <rect x="72" y="106" width="38" height="24" rx="3" fill="#0B1324" stroke="#38BDF8" strokeWidth="0.8" />
        <rect x="130" y="106" width="38" height="24" rx="3" fill="#0B1324" stroke="#38BDF8" strokeWidth="0.8" />
        <rect x="70" y="140" width="42" height="36" rx="3" fill="#0B1324" stroke="#475569" strokeWidth="0.9" />
        <rect x="128" y="140" width="42" height="36" rx="3" fill="#0B1324" stroke="#475569" strokeWidth="0.9" />
        <rect x="132" y="72" width="36" height="18" rx="3" fill="#047857" />
        <text x="150" y="84" textAnchor="middle" fill="#FFFFFF" fontSize="7.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">
          PRESS
        </text>
        <MiniHexMark monoLight x={76} y={66} scale={0.42} />
      </g>
    </svg>
  );
}

/* 12. Enamel Lapel Pin + Metallic Hexagon Keychain */
function RealisticPinAndKeychainSvg() {
  const uid = useId().replace(/:/g, '');
  const metalId = `metalRim-${uid}`;
  const shadowId = `accShadow1-${uid}`;

  return (
    <svg viewBox="0 0 240 240" className="w-full h-52 select-none" role="img" aria-label="دبوس السترة المعدني وميدالية المفاتيح">
      <defs>
        <linearGradient id={metalId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="50%" stopColor="#CBD5E1" />
          <stop offset="100%" stopColor="#64748B" />
        </linearGradient>
        <filter id={shadowId} x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="6" stdDeviation="4" floodColor="#0F172A" floodOpacity="0.16" />
        </filter>
      </defs>

      <ellipse cx="75" cy="196" rx="38" ry="6" fill="#0F172A" fillOpacity="0.08" />
      <ellipse cx="166" cy="204" rx="36" ry="6" fill="#0F172A" fillOpacity="0.08" />

      <g filter={`url(#${shadowId})`} transform="translate(30, 56)">
        <circle cx="44" cy="54" r="40" fill={`url(#${metalId})`} stroke="#475569" strokeWidth="1.5" />
        <circle cx="44" cy="54" r="34" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1" />
        <MiniHexMark x={18} y={28} scale={0.82} />
        <text x="44" y="114" textAnchor="middle" fill="#0F172A" fontSize="8" fontWeight="700" fontFamily="Cairo, sans-serif">
          دبوس معدني 2 سم
        </text>
      </g>

      <g filter={`url(#${shadowId})`} transform="translate(132, 22)">
        <circle cx="34" cy="24" r="16" fill="none" stroke="#94A3B8" strokeWidth="4" />
        <circle cx="34" cy="24" r="13" fill="none" stroke="#E2E8F0" strokeWidth="1.2" />
        <rect x="24" y="38" width="20" height="44" rx="4" fill="#0F172A" stroke="#334155" strokeWidth="1" />
        <circle cx="34" cy="48" r="2.8" fill="#CBD5E1" />
        <rect x="27" y="58" width="14" height="4" rx="1" fill="#10B981" />
        <polygon points="34,84 62,100 62,132 34,148 6,132 6,100" fill={`url(#${metalId})`} stroke="#475569" strokeWidth="1.2" />
        <MiniHexMark monoLight x={14} y={96} scale={0.62} />
        <text x="34" y="168" textAnchor="middle" fill="#0F172A" fontSize="8" fontWeight="700" fontFamily="Cairo, sans-serif">
          ميدالية المفاتيح
        </text>
      </g>
    </svg>
  );
}

/* 13. Tech Laptop Backpack 15.6" */
function RealisticTechBackpackSvg() {
  const uid = useId().replace(/:/g, '');
  const bagId = `bagNavy-${uid}`;
  const shadowId = `bagShadow-${uid}`;

  return (
    <svg viewBox="0 0 240 240" className="w-full h-52 select-none" role="img" aria-label="حقيبة الظهر التقنية للابتوب">
      <defs>
        <linearGradient id={bagId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
        <filter id={shadowId} x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="7" stdDeviation="5" floodColor="#0F172A" floodOpacity="0.18" />
        </filter>
      </defs>

      <ellipse cx="120" cy="222" rx="64" ry="8" fill="#0F172A" fillOpacity="0.1" />

      <g filter={`url(#${shadowId})`}>
        <path d="M98 36 C98 16 142 16 142 36" fill="none" stroke="#0F172A" strokeWidth="7" strokeLinecap="round" />
        <path d="M48 124 L62 124 L62 194 C52 194 46 184 48 124 Z" fill="#334155" stroke="#475569" strokeWidth="1" />
        <path d="M192 124 L178 124 L178 194 C188 194 194 184 192 124 Z" fill="#334155" stroke="#475569" strokeWidth="1" />

        <rect x="60" y="34" width="120" height="176" rx="28" fill={`url(#${bagId})`} stroke="#334155" strokeWidth="1.2" />
        <path d="M68 78 Q120 62 172 78" fill="none" stroke="#0284C7" strokeWidth="3" />
        <rect x="74" y="128" width="92" height="68" rx="14" fill="#1E293B" stroke="#475569" strokeWidth="1" />
        <line x1="84" y1="142" x2="156" y2="142" stroke="#10B981" strokeWidth="3" strokeLinecap="round" />

        <MiniHexMark monoLight x={98} y={78} scale={0.7} />
        <text x="120" y="168" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="800" fontFamily="JetBrains Mono, monospace">
          ITSU · TECH PACK
        </text>
        <text x="120" y="182" textAnchor="middle" fill="#94A3B8" fontSize="7" fontFamily="Cairo, sans-serif">
          مبطنة لحماية حاسوب 15.6"
        </text>
      </g>
    </svg>
  );
}

/* 14. Insulated Flask + Leather Card Sleeve + Laptop Stickers */
function RealisticFlaskAndStickersSvg() {
  const uid = useId().replace(/:/g, '');
  const flaskId = `flaskGrad-${uid}`;
  const shadowId = `flaskShadow-${uid}`;

  return (
    <svg viewBox="0 0 240 240" className="w-full h-52 select-none" role="img" aria-label="الزمزمية الحرارية ومحفظة البطاقات والملصقات">
      <defs>
        <linearGradient id={flaskId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#0F172A" />
          <stop offset="40%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#0B1324" />
        </linearGradient>
        <filter id={shadowId} x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#0F172A" floodOpacity="0.15" />
        </filter>
      </defs>

      <ellipse cx="120" cy="220" rx="84" ry="7" fill="#0F172A" fillOpacity="0.08" />

      <g filter={`url(#${shadowId})`} transform="translate(24, 24)">
        <rect x="20" y="4" width="24" height="14" rx="3" fill="#CBD5E1" stroke="#64748B" strokeWidth="1" />
        <rect x="16" y="18" width="32" height="10" rx="3" fill="#0284C7" />
        <rect x="8" y="28" width="48" height="156" rx="12" fill={`url(#${flaskId})`} stroke="#334155" strokeWidth="1" />
        <rect x="8" y="162" width="48" height="8" fill="#10B981" />
        <MiniHexMark monoLight x={15} y={64} scale={0.54} />
        <text x="32" y="114" textAnchor="middle" fill="#FFFFFF" fontSize="8" fontWeight="800" fontFamily="JetBrains Mono, monospace">
          ITSU
        </text>
      </g>

      <g filter={`url(#${shadowId})`} transform="translate(116, 40)">
        <rect x="10" y="0" width="66" height="22" rx="4" fill="#FFFFFF" stroke="#0284C7" strokeWidth="1.2" />
        <text x="43" y="13" textAnchor="middle" fill="#0369A1" fontSize="7" fontWeight="800" fontFamily="JetBrains Mono, monospace">
          ITSU-2026
        </text>
        <rect x="4" y="16" width="78" height="58" rx="6" fill="#0F172A" stroke="#334155" strokeWidth="1" />
        <path d="M26 16 Q43 26 60 16" fill="#1E293B" />
        <MiniHexMark monoLight x={30} y={29} scale={0.42} />
      </g>

      <g filter={`url(#${shadowId})`} transform="translate(112, 128)">
        <rect x="4" y="0" width="96" height="78" rx="8" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.2" />
        <MiniHexMark x={12} y={10} scale={0.52} />
        <rect x="52" y="14" width="40" height="20" rx="5" fill="#047857" />
        <text x="72" y="27" textAnchor="middle" fill="#FFFFFF" fontSize="7" fontWeight="800" fontFamily="JetBrains Mono, monospace">
          &lt;ITSU/&gt;
        </text>
        <rect x="14" y="48" width="76" height="18" rx="5" fill="#0F172A" />
        <text x="52" y="60" textAnchor="middle" fill="#38BDF8" fontSize="7" fontWeight="700" fontFamily="JetBrains Mono, monospace">
          SEBHA TECH UNION
        </text>
      </g>
    </svg>
  );
}

/* 15. NEW PIECE: Executive Oxford Rolled-Sleeve Button-Down Shirt */
function RealisticExecutiveOxfordShirtSvg({ color }: { color: OxfordColor }) {
  const uid = useId().replace(/:/g, '');
  const fabricId = `oxfordGrad-${uid}`;
  const shadowId = `oxfordShadow-${uid}`;
  const isIce = color === 'ice';

  return (
    <svg viewBox="0 0 240 240" className="w-full h-52 select-none" role="img" aria-label="القميص التنفيذي بأكمام مطوية للمؤتمرات">
      <defs>
        <linearGradient id={fabricId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={isIce ? '#FFFFFF' : '#E0F2FE'} />
          <stop offset="65%" stopColor={isIce ? '#F8FAFC' : '#BAE6FD'} />
          <stop offset="100%" stopColor={isIce ? '#E2E8F0' : '#7DD3FC'} />
        </linearGradient>
        <filter id={shadowId} x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#0F172A" floodOpacity="0.14" />
        </filter>
      </defs>

      <ellipse cx="120" cy="222" rx="64" ry="7" fill="#0F172A" fillOpacity="0.08" />

      <g filter={`url(#${shadowId})`}>
        {/* Rolled Mid-Arm Sleeves */}
        <path d="M62 46 L26 88 L36 126 L56 122 L67 74 Z" fill={`url(#${fabricId})`} stroke="#94A3B8" strokeWidth="1" />
        <path d="M178 46 L214 88 L204 126 L184 122 L173 74 Z" fill={`url(#${fabricId})`} stroke="#94A3B8" strokeWidth="1" />
        {/* Rolled Sleeve Turn-up Cuffs + Emerald Hold Tab */}
        <path d="M32 118 L57 115 L56 129 L35 131 Z" fill="#0F172A" />
        <path d="M208 118 L183 115 L184 129 L205 131 Z" fill="#0F172A" />
        <rect x="41" y="106" width="6" height="20" rx="2" fill="#10B981" />
        <circle cx="44" cy="121" r="1.4" fill="#FFFFFF" />
        <rect x="193" y="106" width="6" height="20" rx="2" fill="#10B981" />
        <circle cx="196" cy="121" r="1.4" fill="#FFFFFF" />

        {/* Structured Shirt Body */}
        <path
          d="M62 46 L94 34 L146 34 L178 46 L172 206 C142 214 98 214 68 206 Z"
          fill={`url(#${fabricId})`}
          stroke="#94A3B8"
          strokeWidth="1"
        />
        {/* Inner Back Collar Band in Navy */}
        <path d="M95 34 Q120 45 145 34 L140 42 Q120 50 100 42 Z" fill="#0F172A" />
        {/* Button-Down Collar Wings */}
        <path d="M94 34 L84 52 L114 58 L120 46 Z" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="0.9" />
        <path d="M146 34 L156 52 L126 58 L120 46 Z" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="0.9" />
        <circle cx="88" cy="50" r="1.5" fill="#64748B" />
        <circle cx="152" cy="50" r="1.5" fill="#64748B" />

        {/* Center Front Placket */}
        <rect x="115.5" y="48" width="9" height="158" fill="#FFFFFF" fillOpacity="0.85" stroke="#CBD5E1" strokeWidth="0.7" />
        <circle cx="120" cy="68" r="2" fill="#0F172A" />
        <circle cx="120" cy="94" r="2" fill="#0F172A" />
        <circle cx="120" cy="120" r="2" fill="#0F172A" />
        <circle cx="120" cy="146" r="2" fill="#0F172A" />
        <circle cx="120" cy="172" r="2" fill="#0F172A" />

        {/* Embroidered Left Chest Pocket */}
        <path d="M135 80 L163 80 L163 108 L149 114 L135 108 Z" fill="#FFFFFF" fillOpacity="0.65" stroke="#94A3B8" strokeWidth="0.9" />
        <MiniHexMark x={138} y={84} scale={0.34} />
        <text x="149" y="124" textAnchor="middle" fill="#0F172A" fontSize="6" fontWeight="800" fontFamily="JetBrains Mono, monospace">
          ITSU · EXEC
        </text>
      </g>
    </svg>
  );
}

/* 16. NEW PIECE: Executive Stitched Leather A4 Folio + Brushed Metal Pen */
function RealisticExecutiveLeatherFolioSvg() {
  const uid = useId().replace(/:/g, '');
  const leatherId = `folioLeather-${uid}`;
  const metalId = `penMetal-${uid}`;
  const shadowId = `folioShadow-${uid}`;

  return (
    <svg viewBox="0 0 240 240" className="w-full h-52 select-none" role="img" aria-label="حافظة المستندات الجلدية الرسمية والقلم المعدني">
      <defs>
        <linearGradient id={leatherId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="55%" stopColor="#0F172A" />
          <stop offset="100%" stopColor="#09101E" />
        </linearGradient>
        <linearGradient id={metalId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#94A3B8" />
          <stop offset="50%" stopColor="#F8FAFC" />
          <stop offset="100%" stopColor="#64748B" />
        </linearGradient>
        <filter id={shadowId} x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#0F172A" floodOpacity="0.16" />
        </filter>
      </defs>

      <ellipse cx="120" cy="222" rx="76" ry="7" fill="#0F172A" fillOpacity="0.09" />

      {/* Leather A4 Portfolio */}
      <g filter={`url(#${shadowId})`} transform="translate(26, 26)">
        <rect x="6" y="4" width="132" height="174" rx="10" fill={`url(#${leatherId})`} stroke="#334155" strokeWidth="1.4" />
        {/* Perimeter Topstitching */}
        <rect x="13" y="11" width="118" height="160" rx="7" fill="none" stroke="#475569" strokeWidth="0.9" strokeDasharray="3 2.5" />
        {/* Vertical Zip Spine */}
        <rect x="20" y="4" width="10" height="174" fill="#0B1324" />
        <rect x="30" y="4" width="3" height="174" fill="#10B981" />
        {/* Quick-Access Slip Edge */}
        <path d="M84 4 L138 58 L138 4 Z" fill="#0284C7" opacity="0.22" />
        {/* Metallic Embossed Plate + Seal */}
        <rect x="48" y="34" width="68" height="72" rx="8" fill="#0B1324" stroke="#334155" strokeWidth="1" />
        <MiniHexMark monoLight x={62} y={44} scale={0.62} />
        <text x="82" y="96" textAnchor="middle" fill="#FFFFFF" fontSize="7.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">
          ITSU · A4 FOLIO
        </text>
        <text x="82" y="132" textAnchor="middle" fill="#CBD5E1" fontSize="7" fontWeight="700" fontFamily="Cairo, sans-serif">
          ملف الاجتماعات والوثائق
        </text>
        <text x="82" y="146" textAnchor="middle" fill="#38BDF8" fontSize="6.5" fontFamily="JetBrains Mono, monospace">
          25 × 33 CM
        </text>
      </g>

      {/* Executive Brushed Metal & Navy Pen */}
      <g filter={`url(#${shadowId})`} transform="translate(174, 42) rotate(6)">
        <rect x="4" y="0" width="16" height="14" rx="3" fill={`url(#${metalId})`} />
        <rect x="4" y="14" width="16" height="58" rx="2" fill="#0F172A" stroke="#334155" strokeWidth="0.8" />
        <rect x="2" y="70" width="20" height="6" rx="1.5" fill={`url(#${metalId})`} />
        <rect x="10" y="16" width="3" height="36" rx="1.5" fill="#10B981" />
        <path d="M4 76 L20 76 L17 132 L7 132 Z" fill="#0F172A" stroke="#334155" strokeWidth="0.8" />
        <path d="M7 132 L17 132 L12 148 Z" fill={`url(#${metalId})`} />
        <circle cx="12" cy="148" r="1.4" fill="#0F172A" />
      </g>
    </svg>
  );
}

export function ApparelShowcase() {
  const confirm = useConfirm();
  const catalogRef = useRef<HTMLDivElement>(null);

  const [scenario, setScenario] = useState<ApparelScenario>('all');
  const [poloView, setPoloView] = useState<'front' | 'back'>('front');
  const [vestView, setVestView] = useState<'front' | 'back'>('front');
  const [blazerView, setBlazerView] = useState<'front' | 'back'>('front');
  const [hoodieView, setHoodieView] = useState<'front' | 'back'>('front');
  const [hoodieColor, setHoodieColor] = useState<'white' | 'navy'>('white');
  const [capColor, setCapColor] = useState<CapColor>('navy');
  const [oxfordColor, setOxfordColor] = useState<OxfordColor>('ice');
  const [lanyardRole, setLanyardRole] = useState<LanyardRole>('member');
  const [sizeMatrix, setSizeMatrix] = useState<GarmentSizeRow[]>(() =>
    DEFAULT_SIZE_MATRIX.map((r) => ({ ...r }))
  );
  const [apparelPaper, setApparelPaper] = useState<PaperPresetState>({
    format: 'a4-portrait',
    custom: {
      widthMm: PRINT_FORMAT_SPECS['a4-portrait'].widthMm,
      heightMm: PRINT_FORMAT_SPECS['a4-portrait'].heightMm,
      marginMm: PRINT_FORMAT_SPECS['a4-portrait'].defaultMarginMm,
      scalePercent: 100,
    },
  });

  const scenarios: { id: ApparelScenario; label: string }[] = [
    { id: 'all', label: 'الكل (16 قطعة)' },
    { id: 'formal', label: 'اللقاءات الرسمية' },
    { id: 'campaigns', label: 'التنظيم والقبعات' },
    { id: 'hackathon', label: 'الهاكاثون والمختبرات' },
    { id: 'volunteering', label: 'التطوع والإرشاد' },
    { id: 'media', label: 'فريق الإعلام' },
    { id: 'accessories', label: 'الإكسسوارات والمقتنيات' },
  ];

  const showSection = (target: ApparelScenario) => scenario === 'all' || scenario === target;

  const updateSizeCell = (
    idx: number,
    field: 'chestCm' | 'lengthCm' | 'sleeveCm' | 'shoulderCm' | 'crestCm',
    rawVal: string
  ) => {
    const parsed = Number(rawVal);
    if (!Number.isFinite(parsed)) return;
    setSizeMatrix((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: Math.max(1, parsed) } : row))
    );
  };

  const handleResetSizes = () => {
    setSizeMatrix(DEFAULT_SIZE_MATRIX.map((r) => ({ ...r })));
  };

  const handlePrintCatalog = async () => {
    const specLabel = PRINT_FORMAT_SPECS[apparelPaper.format].shortName;
    const confirmed = await confirm({
      title: `طباعة / حفظ كتالوج الأزياء وجدول المقاسات (${specLabel})`,
      message: `سيتم فتح نافذة الطباعة المعزولة بمقاس ${apparelPaper.custom.widthMm ?? 210} × ${apparelPaper.custom.heightMm ?? 297} مم شاملة الأزياء الـ 16 وجدول المقاسات بالسنتيمتر.`,
      confirmLabel: 'طباعة / حفظ PDF',
    });
    if (!confirmed) return;
    triggerIsolatedPrint(catalogRef.current, apparelPaper.format, apparelPaper.custom);
  };

  return (
    <div className="space-y-8">
      {/* Header + Filter Controls */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#0369A1]">
              الفصل الرابع والتاسع · مواصفات الأزياء والإكسسوارات الميدانية
            </div>
            <h2 className="font-display text-xl font-extrabold text-[#0F172A]">
              منظومة الأزياء الرسمية والميدانية والإكسسوارات المعتمدة
            </h2>
            <p className="text-xs text-[#475569] max-w-3xl">
              تصميم موحّد بتفاصيل خياطة وتطريز واقعية (أمام وخلف)، جدول مقاسات قابل للتعديل من XS إلى 3XL، مع مرونة كاملة في مقاس الورق للطباعة والتوريد.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handlePrintCatalog()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B]"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>طباعة الكتالوج والمقاسات</span>
            </button>
            <div className="inline-flex items-center gap-1.5 text-xs text-[#047857] bg-[#ECFDF5] border border-[#A7F3D0] px-3 py-2 rounded-lg font-semibold">
              <Shirt className="w-4 h-4" aria-hidden="true" />
              <span>16 قطعة محدثة</span>
            </div>
          </div>
        </div>

        <TemplatePrintToolbar
          value={apparelPaper}
          defaultFormat="a4-portrait"
          onChange={setApparelPaper}
          onPrint={() => void handlePrintCatalog()}
          printButtonLabel="طباعة PDF"
          compact
        />

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E2E8F0]">
          {scenarios.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setScenario(item.id)}
              className={`px-3.5 py-1.5 rounded-lg border text-[13px] font-semibold transition-colors ${
                scenario === item.id
                  ? 'bg-[#F0F9FF] text-[#0369A1] border-[#0284C7]'
                  : 'bg-white text-[#475569] border-[#E2E8F0] hover:text-[#0F172A]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div ref={catalogRef} className="space-y-8">
        {/* Scenario 1: Formal Institutional Meetings */}
        {showSection('formal') && (
          <section className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
              <div>
                <h3 className="font-display text-lg font-bold text-[#0F172A]">
                  1. زي اللقاءات الرسمية والتمثيل المؤسسي (3 قطع)
                </h3>
                <p className="text-xs text-[#475569]">
                  لقاءات عمادة الكلية وإدارة جامعة سبها، المؤتمرات الرسمية، توقيع الاتفاقيات، والاجتماعات التنفيذية.
                </p>
              </div>
              <span className="text-xs font-semibold text-[#0369A1]">تمثيل رسمي</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              <article className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4 itsu-print-block">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-base font-bold text-[#0F172A]">
                    السترة الرسمية الكحلية + ربطة العنق والدبوس
                  </h4>
                  <button
                    type="button"
                    onClick={() => setBlazerView((v) => (v === 'front' ? 'back' : 'front'))}
                    className="print:hidden inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#0F172A] hover:border-[#0284C7]"
                  >
                    <RotateCw className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                    <span>{blazerView === 'front' ? 'عرض الظهر' : 'عرض الأمام'}</span>
                  </button>
                </div>

                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4">
                  <RealisticFormalBlazerSvg view={blazerView} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-[#475569]">
                  <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                    <strong className="text-[#0F172A] block mb-0.5">السترة (Blazer)</strong>
                    كحلي داكن `#0F172A` بخياطة ياقة دقيقة وفتحتين خلفيتين.
                  </div>
                  <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                    <strong className="text-[#0F172A] block mb-0.5">دبوس الشعار (Lapel Pin)</strong>
                    معدني مصقول بعرض 2 سم على الصدر الأيمن.
                  </div>
                </div>
              </article>

              <article className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4 itsu-print-block">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-base font-bold text-[#0F172A]">
                    القميص الرسمي المطرز + وشاح التمثيل
                  </h4>
                  <span className="text-xs font-mono-tabular text-[#047857] font-semibold">
                    أبيض ثلجي #F8FAFC
                  </span>
                </div>

                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4">
                  <RealisticSashAndShirtSvg />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-[#475569]">
                  <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                    <strong className="text-[#0F172A] block mb-0.5">تطريز الكم والجيب</strong>
                    تطريز أحادي داكن لكلمة ITSU على طرف الكم الأيمن.
                  </div>
                  <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                    <strong className="text-[#0F172A] block mb-0.5">وشاح التمثيل الرسمي</strong>
                    كحلي بخط زمردي وسماوي مع الشعار الأحادي الأبيض.
                  </div>
                </div>
              </article>

              {/* 15. NEW PIECE: Executive Oxford Rolled-Sleeve Shirt */}
              <article className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4 itsu-print-block">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-base font-bold text-[#0F172A]">
                    القميص التنفيذي بأكمام مطوية (جديد)
                  </h4>
                  <div className="flex items-center gap-1 print:hidden">
                    <button
                      type="button"
                      onClick={() => setOxfordColor((c) => (c === 'ice' ? 'sky' : 'ice'))}
                      className="px-2 py-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold text-[#0F172A] hover:border-[#0284C7]"
                    >
                      {oxfordColor === 'ice' ? 'سماوي فاتح' : 'أبيض ثلجي'}
                    </button>
                  </div>
                </div>

                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4">
                  <RealisticExecutiveOxfordShirtSvg color={oxfordColor} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-[#475569]">
                  <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                    <strong className="text-[#0F172A] block mb-0.5">قماش Oxford تنفيذي</strong>
                    مثالي للاجتماعات الصيفية وورش العمل الرسمية برباط كم زمردي.
                  </div>
                  <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                    <strong className="text-[#0F172A] block mb-0.5">تطريز الجيب السداسي</strong>
                    شعار 5.5 سم أعلى الجيب الأيسر مع وسم ITSU · EXEC.
                  </div>
                </div>
              </article>
            </div>
          </section>
        )}

        {/* Scenario 2: Campaigns & Events Management + Standalone Cap */}
        {showSection('campaigns') && (
          <section className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
              <div>
                <h3 className="font-display text-lg font-bold text-[#0F172A]">
                  2. زي تنظيم الحملات والقبعة وأشرطة التعليق
                </h3>
                <p className="text-xs text-[#475569]">
                  حملات استقبال الطلبة الجدد، معارض التخصصات، مكاتب التسجيل، وإدارة القاعات والضيوف.
                </p>
              </div>
              <span className="text-xs font-semibold text-[#0369A1]">تنظيم ميداني</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {/* Official Polo */}
              <article className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4 itsu-print-block">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-sm font-bold text-[#0F172A]">
                    القميص الرسمي (Polo)
                  </h4>
                  <button
                    type="button"
                    onClick={() => setPoloView((v) => (v === 'front' ? 'back' : 'front'))}
                    className="print:hidden inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold text-[#0F172A] hover:border-[#0284C7]"
                  >
                    <RotateCw className="w-3 h-3 text-[#0284C7]" aria-hidden="true" />
                    <span>{poloView === 'front' ? 'الظهر' : 'الأمام'}</span>
                  </button>
                </div>
                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3">
                  <RealisticPoloSvg view={poloView} />
                </div>
                <p className="text-xs text-[#475569] leading-relaxed">
                  قطن بيكيه كحلي داكن + ياقة زمردية، تطريز أمامي 7 سم وطباعة خلفية للجنة المنظمة.
                </p>
              </article>

              {/* Organizer Vest */}
              <article className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4 itsu-print-block">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-sm font-bold text-[#0F172A]">
                    صديري التنظيم الميداني
                  </h4>
                  <button
                    type="button"
                    onClick={() => setVestView((v) => (v === 'front' ? 'back' : 'front'))}
                    className="print:hidden inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold text-[#0F172A] hover:border-[#0284C7]"
                  >
                    <RotateCw className="w-3 h-3 text-[#0284C7]" aria-hidden="true" />
                    <span>{vestView === 'front' ? 'الظهر' : 'الأمام'}</span>
                  </button>
                </div>
                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3">
                  <RealisticOrganizerVestSvg view={vestView} />
                </div>
                <p className="text-xs text-[#475569] leading-relaxed">
                  صديري بسحّاب أمامي وجيوب عملية وشريط عاكس سماوي/زمردي لتمييز فريق التنظيم.
                </p>
              </article>

              {/* Standalone 6-Panel Cap */}
              <article className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4 itsu-print-block">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-sm font-bold text-[#0F172A]">
                    القبعة المطرزة المستقلة
                  </h4>
                  <span className="text-[11px] font-semibold text-[#047857]">3 ألوان</span>
                </div>
                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3">
                  <RealisticEmbroideredCapSvg color={capColor} />
                </div>
                <div className="flex items-center gap-1.5 print:hidden">
                  {(
                    [
                      { id: 'navy', label: 'كحلي' },
                      { id: 'white', label: 'أبيض' },
                      { id: 'sky', label: 'سماوي' },
                    ] as { id: CapColor; label: string }[]
                  ).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCapColor(c.id)}
                      className={`flex-1 py-1 rounded-lg border text-[11px] font-semibold ${
                        capColor === c.id
                          ? 'bg-[#F0F9FF] text-[#0369A1] border-[#0284C7]'
                          : 'bg-white text-[#475569] border-[#E2E8F0]'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-[#475569] leading-relaxed">
                  قماش تويل متين بفتحات تهوية وتطريز بارز للشعار السداسي ووسم ITSU جانبي.
                </p>
              </article>

              {/* Color-coded Lanyard */}
              <article className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4 itsu-print-block">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-sm font-bold text-[#0F172A]">
                    شريط التعليق والحامل
                  </h4>
                  <span className="font-mono-tabular text-[11px] text-[#475569]">20 mm</span>
                </div>
                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3">
                  <RealisticLanyardSvg role={lanyardRole} />
                </div>
                <div className="flex items-center gap-1.5 print:hidden">
                  {(
                    [
                      { id: 'member', label: 'الأعضاء' },
                      { id: 'guest', label: 'الضيوف' },
                      { id: 'participant', label: 'المشاركون' },
                    ] as { id: LanyardRole; label: string }[]
                  ).map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setLanyardRole(r.id)}
                      className={`flex-1 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${
                        lanyardRole === r.id
                          ? 'bg-[#F0F9FF] text-[#0369A1] border-[#0284C7]'
                          : 'bg-white text-[#475569] border-[#E2E8F0]'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-[#475569] leading-relaxed">
                  طباعة Sublimation على الوجهين بمشبك أمان علوي ومشبك دوّار للبطاقة.
                </p>
              </article>
            </div>
          </section>
        )}

        {/* Scenario 3: Hackathon, Labs & Welcome Kit */}
        {showSection('hackathon') && (
          <section className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
              <div>
                <h3 className="font-display text-lg font-bold text-[#0F172A]">
                  3. زي الهاكاثون والمختبرات التقنية وحزمة الترحيب
                </h3>
                <p className="text-xs text-[#475569]">
                  الهاكاثونات والمسابقات البرمجية، معامل الروبوتات والعتاد، المعسكرات التدريبية، والفرق الطلابية.
                </p>
              </div>
              <span className="text-xs font-semibold text-[#047857]">المعسكرات والمعامل</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <article className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4 itsu-print-block">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-display text-base font-bold text-[#0F172A]">
                    هودي الهاكاثون التقني
                  </h4>
                  <div className="flex items-center gap-1 print:hidden">
                    <button
                      type="button"
                      onClick={() => setHoodieColor((c) => (c === 'white' ? 'navy' : 'white'))}
                      className="px-2 py-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold text-[#0F172A]"
                    >
                      {hoodieColor === 'white' ? 'كحلي' : 'أبيض'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setHoodieView((v) => (v === 'front' ? 'back' : 'front'))}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold text-[#0F172A]"
                    >
                      <RotateCw className="w-3 h-3 text-[#0284C7]" aria-hidden="true" />
                      <span>{hoodieView === 'front' ? 'الظهر' : 'الأمام'}</span>
                    </button>
                  </div>
                </div>

                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3">
                  <RealisticTechHoodieSvg view={hoodieView} colorVariant={hoodieColor} />
                </div>

                <p className="text-xs text-[#475569] leading-relaxed">
                  أبيض ثلجي أو كحلي داكن · طبعة صدر بالشعار الرأسي 12 سم + شريط كم سماوي للمسابقات الشتوية.
                </p>
              </article>

              <article className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4 itsu-print-block">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-base font-bold text-[#0F172A]">
                    معطف المختبرات التقنية
                  </h4>
                  <span className="text-[11px] font-mono-tabular text-[#0369A1] font-semibold">
                    Lab Coat
                  </span>
                </div>

                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3">
                  <RealisticTechLabCoatSvg />
                </div>

                <p className="text-xs text-[#475569] leading-relaxed">
                  معطف أبيض عملي لورش العتاد والروبوتات والشبكات مزود بجيب علوي بشريط سماوي وجيبين سفليين.
                </p>
              </article>

              <article className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4 itsu-print-block">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-base font-bold text-[#0F172A]">
                    تيشيرت العمل + حزمة الترحيب
                  </h4>
                  <span className="text-[11px] font-mono-tabular text-[#047857] font-semibold">
                    Merch Pack
                  </span>
                </div>

                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3">
                  <RealisticFieldCrewAndKitSvg />
                </div>

                <p className="text-xs text-[#475569] leading-relaxed">
                  تيشيرت سماوي تقني بأيقونة سداسية ووسم &lt;ITSU/&gt; مع حقيبة قماشية، دفتر A5، وكوب.
                </p>
              </article>
            </div>
          </section>
        )}

        {/* Scenario 4 & 5: Volunteering & Media Crew */}
        {(showSection('volunteering') || showSection('media')) && (
          <section className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
              <div>
                <h3 className="font-display text-lg font-bold text-[#0F172A]">
                  4. زي التطوع والإرشاد وفريق التغطية الإعلامية
                </h3>
                <p className="text-xs text-[#475569]">
                  حملات الإرشاد الأكاديمي داخل الكلية، المبادرات التطوعية، التغطية الإعلامية والتصوير الميداني.
                </p>
              </div>
              <span className="text-xs font-semibold text-[#047857]">العمل الميداني والإعلام</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {showSection('volunteering') && (
                <article className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4 itsu-print-block">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-display text-base font-bold text-[#0F172A]">
                      السترة الميدانية الواقية + شارة الذراع التعريفية
                    </h4>
                    <span className="text-xs text-[#0369A1] font-semibold">Field Windbreaker</span>
                  </div>
                  <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4">
                    <RealisticFieldWindbreakerSvg />
                  </div>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    أزرق سماوي تقني بكتف كحلي وياقة مرتفعة مقاومة للرياح، شعار أحادي أبيض عالي التباين، وشارة ذراع خضراء داكنة لنص: «إرشاد طلابي / تغطية إعلامية · ITSU».
                  </p>
                </article>
              )}

              {showSection('media') && (
                <article className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4 itsu-print-block">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-display text-base font-bold text-[#0F172A]">
                      سترة المصور والتغطية الإعلامية
                    </h4>
                    <span className="inline-flex items-center gap-1 text-xs text-[#047857] font-semibold">
                      <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Media &amp; Press</span>
                    </span>
                  </div>
                  <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4">
                    <RealisticMediaCrewVestSvg />
                  </div>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    سترة متعددة الجيوب لعدسات التصوير والميكروفونات وبطاقات الذاكرة، بشارة «PRESS» زمردية واضحة تمنح فريق الإعلام والتصوير حرية الحركة في القاعات والمسرح.
                  </p>
                </article>
              )}
            </div>
          </section>
        )}

        {/* Scenario 6: Accessories & Official Merch (4 items including Executive Folio) */}
        {showSection('accessories') && (
          <section className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
              <div>
                <h3 className="font-display text-lg font-bold text-[#0F172A]">
                  5. الإكسسوارات والمقتنيات الرسمية للاتحاد (4 أطقم)
                </h3>
                <p className="text-xs text-[#475569]">
                  مكملات الزي الرسمي والمقتنيات المخصصة لأعضاء المكتب التنفيذي، الضيوف، والمتفوقين.
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0369A1]">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>إكسسوارات معتمدة</span>
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
              <article className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4 itsu-print-block">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-sm font-bold text-[#0F172A]">
                    الدبوس المعدني والميدالية
                  </h4>
                  <span className="text-[11px] font-mono-tabular text-[#0369A1]">Metal</span>
                </div>
                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3">
                  <RealisticPinAndKeychainSvg />
                </div>
                <p className="text-xs text-[#475569] leading-relaxed">
                  دبوس سترة معدني بطلاء مينا مطفي (2 سم) + ميدالية مفاتيح جلدية ومعدنية محفورة بالليزر.
                </p>
              </article>

              <article className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4 itsu-print-block">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-sm font-bold text-[#0F172A]">
                    حقيبة الظهر التقنية (15.6")
                  </h4>
                  <span className="text-[11px] font-mono-tabular text-[#047857]">Tech Pack</span>
                </div>
                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3">
                  <RealisticTechBackpackSvg />
                </div>
                <p className="text-xs text-[#475569] leading-relaxed">
                  حقيبة مقاومة للماء بسحّاب سماوي مبطنة للحاسوب المحمول، مخصصة للفرق التقنية والمشاركات الخارجية.
                </p>
              </article>

              <article className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4 itsu-print-block">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-sm font-bold text-[#0F172A]">
                    زمزمية + محفظة بطاقات + ملصقات
                  </h4>
                  <span className="text-[11px] font-mono-tabular text-[#0369A1]">Merch Kit</span>
                </div>
                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3">
                  <RealisticFlaskAndStickersSvg />
                </div>
                <p className="text-xs text-[#475569] leading-relaxed">
                  زمزمية ستانلس كحلية 500 مل بحفر ليزري أبيض، حافظة بطاقات جلدية، وحزمة ملصقات فينيل للحواسيب.
                </p>
              </article>

              {/* 16. NEW PIECE: Executive Stitched Leather A4 Folio + Pen */}
              <article className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4 itsu-print-block">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-sm font-bold text-[#0F172A]">
                    حافظة الوثائق الجلدية + قلم (جديد)
                  </h4>
                  <span className="text-[11px] font-mono-tabular text-[#047857]">Exec Folio</span>
                </div>
                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3">
                  <RealisticExecutiveLeatherFolioSvg />
                </div>
                <p className="text-xs text-[#475569] leading-relaxed">
                  حافظة مستندات مقاس A4 من الجلد الكحلي بخياطة متينة وختم معدني فضي مع قلم توقيع تنفيذي لمراسلات الاتحاد.
                </p>
              </article>
            </div>
          </section>
        )}

        {/* Interactive Editable Size Matrix & Embroidery Placement Specs */}
        <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4 itsu-print-block">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-3">
            <div className="flex items-center gap-2">
              <Ruler className="w-5 h-5 text-[#0284C7]" aria-hidden="true" />
              <div>
                <h3 className="font-display text-base font-bold text-[#0F172A]">
                  جدول المقاسات المعيارية وأبعاد التطريز بالسنتيمتر (XS – 3XL)
                </h3>
                <p className="text-xs text-[#475569]">
                  يمكنك تعديل أي مقاس بالسنتيمتر مباشرة قبل طباعة أمر التوريد للخياط أو المطبعة.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleResetSizes}
              className="print:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] text-xs font-semibold text-[#475569] hover:text-[#0F172A]"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>استعادة المقاسات الافتراضية</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse min-w-[640px]">
              <thead>
                <tr className="bg-[#0F172A] text-white">
                  <th className="p-2.5 text-right rounded-tr-lg">المقاس</th>
                  <th className="p-2.5 text-right">التوصيف</th>
                  <th className="p-2.5 text-center">عرض الصدر (سم)</th>
                  <th className="p-2.5 text-center">الطول الكلي (سم)</th>
                  <th className="p-2.5 text-center">طول الكم (سم)</th>
                  <th className="p-2.5 text-center">عرض الكتف (سم)</th>
                  <th className="p-2.5 text-center rounded-tl-lg">عرض الشعار الصدري (سم)</th>
                </tr>
              </thead>
              <tbody>
                {sizeMatrix.map((row, idx) => (
                  <tr key={row.size} className="border-b border-[#E2E8F0] even:bg-[#F8FAFC]">
                    <td className="p-2 font-mono-tabular font-bold text-[#0F172A]">{row.size}</td>
                    <td className="p-2 text-[#475569]">{row.label}</td>
                    <td className="p-2 text-center">
                      <input
                        type="number"
                        step={0.5}
                        min={30}
                        max={120}
                        value={row.chestCm}
                        onChange={(e) => updateSizeCell(idx, 'chestCm', e.target.value)}
                        aria-label={`عرض الصدر لمقاس ${row.size}`}
                        className="w-16 text-center font-mono-tabular rounded border border-[#CBD5E1] bg-white py-1 px-1.5 text-[#0F172A]"
                      />
                    </td>
                    <td className="p-2 text-center">
                      <input
                        type="number"
                        step={0.5}
                        min={40}
                        max={130}
                        value={row.lengthCm}
                        onChange={(e) => updateSizeCell(idx, 'lengthCm', e.target.value)}
                        aria-label={`الطول الكلي لمقاس ${row.size}`}
                        className="w-16 text-center font-mono-tabular rounded border border-[#CBD5E1] bg-white py-1 px-1.5 text-[#0F172A]"
                      />
                    </td>
                    <td className="p-2 text-center">
                      <input
                        type="number"
                        step={0.5}
                        min={12}
                        max={90}
                        value={row.sleeveCm}
                        onChange={(e) => updateSizeCell(idx, 'sleeveCm', e.target.value)}
                        aria-label={`طول الكم لمقاس ${row.size}`}
                        className="w-16 text-center font-mono-tabular rounded border border-[#CBD5E1] bg-white py-1 px-1.5 text-[#0F172A]"
                      />
                    </td>
                    <td className="p-2 text-center">
                      <input
                        type="number"
                        step={0.5}
                        min={30}
                        max={80}
                        value={row.shoulderCm}
                        onChange={(e) => updateSizeCell(idx, 'shoulderCm', e.target.value)}
                        aria-label={`عرض الكتف لمقاس ${row.size}`}
                        className="w-16 text-center font-mono-tabular rounded border border-[#CBD5E1] bg-white py-1 px-1.5 text-[#0F172A]"
                      />
                    </td>
                    <td className="p-2 text-center">
                      <input
                        type="number"
                        step={0.5}
                        min={3}
                        max={20}
                        value={row.crestCm}
                        onChange={(e) => updateSizeCell(idx, 'crestCm', e.target.value)}
                        aria-label={`عرض الشعار لمقاس ${row.size}`}
                        className="w-16 text-center font-mono-tabular rounded border border-[#CBD5E1] bg-white py-1 px-1.5 font-semibold text-[#0369A1]"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Production Specs Strip */}
        <section className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-5 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs itsu-print-block">
          <div className="space-y-1">
            <div className="font-bold text-[#0F172A] flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
              <span>خامات الأزياء والتطريز</span>
            </div>
            <p className="text-[#475569]">
              تطريز حاسوبي (Embroidery) بملف SVG Flat خالٍ من الظلال للبولو والقبعات، وحفر ليزري للمعدن والزمزمية والحافظة الجلدية.
            </p>
          </div>
          <div className="space-y-1">
            <div className="font-bold text-[#0F172A]">أحجام الشعار المعتمدة على الملابس</div>
            <p className="text-[#475569]">
              دبوس السترة: 2 سم · جيب القميص التنفيذي: 5.5 سم · صدر البولو والمعطف: 7 سم · صدر الهودي: 12 سم · شريط التعليق: عرض 20 مم.
            </p>
          </div>
          <div className="space-y-1">
            <div className="font-bold text-[#0F172A]">انضباط الألوان (60 / 30 / 10)</div>
            <p className="text-[#475569]">
              قاعدة كحلية أو بيضاء (60%)، تدرجات سماوية للجان الميدانية (30%)، ولمسة زمردية للتمييز (10%).
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
