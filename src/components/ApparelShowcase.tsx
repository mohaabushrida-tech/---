import { Layers, RotateCw, Shirt, Tag } from 'lucide-react';
import { useState } from 'react';
import { ItsuMark } from './ItsuBrand';

type ApparelScenario =
  | 'all'
  | 'formal'
  | 'campaigns'
  | 'hackathon'
  | 'volunteering'
  | 'media';

type LanyardRole = 'member' | 'guest' | 'participant';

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
        strokeDasharray="2.4 2.1"
        strokeLinecap="round"
        strokeOpacity="0.8"
      >
        <line x1="32" y1="15.5" x2="19.5" y2="24.5" />
        <line x1="32" y1="15.5" x2="44.5" y2="24.5" />
        <line x1="19.5" y1="24.5" x2="32" y2="46.5" />
        <line x1="44.5" y1="24.5" x2="32" y2="46.5" />
      </g>
      <circle cx="32" cy="15.5" r="2.8" fill={nodeFill} />
      <circle cx="19.5" cy="24.5" r="2.8" fill={nodeFill} />
      <circle cx="44.5" cy="24.5" r="2.8" fill={nodeFill} />
      <circle cx="32" cy="46.5" r="2.8" fill={nodeFill} />
      <path
        d="M12.2 40.5 L32 23.2 L51.8 40.5 L51.8 46.5 L32 29.8 L12.2 46.5 Z"
        fill={chevronFill}
      />
    </g>
  );
}

/* 1. Realistic Tailored Formal Blazer + Dress Shirt + Emerald Tie + Lapel Pin */
function RealisticFormalBlazerSvg({ view }: { view: 'front' | 'back' }) {
  return (
    <svg viewBox="0 0 240 240" className="w-full h-52 select-none" role="img" aria-label="السترة الرسمية الكحلية للقاءات المؤسسية">
      <defs>
        <linearGradient id="blazerNavy" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="55%" stopColor="#0F172A" />
          <stop offset="100%" stopColor="#090F1D" />
        </linearGradient>
        <linearGradient id="shirtIce" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E2E8F0" />
        </linearGradient>
        <linearGradient id="blazerLapel" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#273549" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
        <filter id="clothShadow" x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#0F172A" floodOpacity="0.16" />
        </filter>
      </defs>

      {/* Soft Studio Shadow */}
      <ellipse cx="120" cy="224" rx="64" ry="8" fill="#0F172A" fillOpacity="0.08" />

      {view === 'front' ? (
        <g filter="url(#clothShadow)">
          {/* Sleeves */}
          <path d="M62 46 C42 52 34 72 28 118 L24 186 L48 189 L59 124 L67 74 Z" fill="url(#blazerNavy)" />
          <path d="M178 46 C198 52 206 72 212 118 L216 186 L192 189 L181 124 L173 74 Z" fill="url(#blazerNavy)" />
          {/* White Shirt Cuffs */}
          <path d="M24 186 L48 189 L47 195 L23 192 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.7" />
          <path d="M216 186 L192 189 L193 195 L217 192 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.7" />

          {/* Main Jacket Torso */}
          <path
            d="M62 46 L94 34 L146 34 L178 46 L184 114 L180 206 C180 211 174 214 166 214 L126 214 L120 198 L114 214 L74 214 C66 214 60 211 60 206 L56 114 Z"
            fill="url(#blazerNavy)"
          />

          {/* Dress Shirt V-Opening */}
          <path d="M97 34 L120 122 L143 34 Z" fill="url(#shirtIce)" />
          {/* Shirt Collar */}
          <path d="M97 34 L112 52 L120 42 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.8" />
          <path d="M143 34 L128 52 L120 42 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.8" />

          {/* Navy Tie with Diagonal Emerald Stripe */}
          <path d="M116 42 L124 42 L126 52 L114 52 Z" fill="#0B1324" />
          <path d="M115 52 L125 52 L127 104 L120 116 L113 104 Z" fill="#0F172A" />
          <path d="M114 82 L126 73 L126 79 L114 88 Z" fill="#10B981" />

          {/* Tailored Notch Lapels */}
          <path d="M97 34 L82 48 L92 64 L85 68 L119 124 L106 54 Z" fill="url(#blazerLapel)" stroke="#334155" strokeWidth="0.8" />
          <path d="M143 34 L158 48 L148 64 L155 68 L121 124 L134 54 Z" fill="url(#blazerLapel)" stroke="#334155" strokeWidth="0.8" />

          {/* Breast Pocket + Emerald Pocket Square Tip */}
          <path d="M146 80 L166 77 L166 83 L146 86 Z" fill="#10B981" />
          <path d="M142 84 L168 84 L168 89 L142 89 Z" fill="#1E293B" stroke="#334155" strokeWidth="0.7" />

          {/* Lower Flap Pockets */}
          <path d="M71 154 L101 156 L101 163 L71 161 Z" fill="#0B1324" stroke="#334155" strokeWidth="0.8" />
          <path d="M169 154 L139 156 L139 163 L169 161 Z" fill="#0B1324" stroke="#334155" strokeWidth="0.8" />

          {/* Two Front Tailored Buttons */}
          <circle cx="120" cy="136" r="3.2" fill="#334155" stroke="#64748B" strokeWidth="0.8" />
          <circle cx="120" cy="162" r="3.2" fill="#334155" stroke="#64748B" strokeWidth="0.8" />

          {/* Metallic 2cm Lapel Pin (Right/Viewer-Left Chest) */}
          <circle cx="88" cy="79" r="9.5" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1" />
          <MiniHexMark x={79.5} y={70.5} scale={0.265} />

          {/* Subtle Tailoring Seam Lines */}
          <line x1="120" y1="124" x2="120" y2="198" stroke="#1E293B" strokeWidth="1" />
          <path d="M84 96 Q86 135 80 198" stroke="#1E293B" strokeWidth="0.9" fill="none" />
          <path d="M156 96 Q154 135 160 198" stroke="#1E293B" strokeWidth="0.9" fill="none" />
        </g>
      ) : (
        <g filter="url(#clothShadow)">
          {/* Back View Blazer */}
          <path d="M62 46 C42 52 34 72 28 118 L24 186 L48 189 L59 124 L67 74 Z" fill="url(#blazerNavy)" />
          <path d="M178 46 C198 52 206 72 212 118 L216 186 L192 189 L181 124 L173 74 Z" fill="url(#blazerNavy)" />
          <path d="M62 46 L94 34 L146 34 L178 46 L184 114 L180 212 L123 212 L120 176 L117 212 L60 212 L56 114 Z" fill="url(#blazerNavy)" />
          <path d="M94 34 Q120 42 146 34 L142 42 Q120 48 98 42 Z" fill="#1E293B" />
          {/* Center Back Seam + Double Side Vents */}
          <line x1="120" y1="44" x2="120" y2="176" stroke="#334155" strokeWidth="0.9" strokeDasharray="3 2" />
          <line x1="78" y1="168" x2="78" y2="212" stroke="#334155" strokeWidth="1" />
          <line x1="162" y1="168" x2="162" y2="212" stroke="#334155" strokeWidth="1" />
          <text x="120" y="78" textAnchor="middle" fill="#94A3B8" fontSize="8" fontFamily="JetBrains Mono, monospace" letterSpacing="2">
            ITSU · OFFICIAL
          </text>
        </g>
      )}
    </svg>
  );
}

/* 2. Realistic Official Executive Overcoat & Representation Sash */
function RealisticSashAndShirtSvg() {
  return (
    <svg viewBox="0 0 240 240" className="w-full h-52 select-none" role="img" aria-label="القميص الأبيض الرسمي ووشاح التمثيل المؤسسي">
      <defs>
        <linearGradient id="crispShirt" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="70%" stopColor="#F8FAFC" />
          <stop offset="100%" stopColor="#E2E8F0" />
        </linearGradient>
        <linearGradient id="sashNavy" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
        <filter id="softDrop" x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#0F172A" floodOpacity="0.12" />
        </filter>
      </defs>

      <ellipse cx="115" cy="222" rx="72" ry="7" fill="#0F172A" fillOpacity="0.07" />

      {/* Crisp White Long-Sleeve Dress Shirt */}
      <g filter="url(#softDrop)">
        <path d="M46 46 C26 52 20 74 16 122 L14 186 L36 188 L46 116 L52 72 Z" fill="url(#crispShirt)" stroke="#CBD5E1" strokeWidth="1" />
        <path d="M148 46 C168 52 174 74 178 122 L180 186 L158 188 L148 116 L142 72 Z" fill="url(#crispShirt)" stroke="#CBD5E1" strokeWidth="1" />
        <path d="M46 46 L76 32 L118 32 L148 46 L146 206 C125 212 69 212 48 206 Z" fill="url(#crispShirt)" stroke="#CBD5E1" strokeWidth="1" />
        {/* Collar */}
        <path d="M76 32 L97 52 L118 32" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1" />
        <path d="M76 32 L68 48 L92 56 L97 48 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
        <path d="M118 32 L126 48 L102 56 L97 48 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
        {/* Button Placket */}
        <line x1="97" y1="52" x2="97" y2="206" stroke="#CBD5E1" strokeWidth="1" />
        <circle cx="97" cy="74" r="2" fill="#94A3B8" />
        <circle cx="97" cy="100" r="2" fill="#94A3B8" />
        <circle cx="97" cy="126" r="2" fill="#94A3B8" />
        <circle cx="97" cy="152" r="2" fill="#94A3B8" />
        {/* Monogram ITSU Embroidery on Left Cuff */}
        <rect x="159" y="170" width="20" height="16" rx="2" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="0.8" />
        <text x="169" y="181" textAnchor="middle" fill="#0F172A" fontSize="6.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
          ITSU
        </text>
      </g>

      {/* Ceremonial Representation Sash + Metal Badge */}
      <g filter="url(#softDrop)" transform="translate(174, 38)">
        <path d="M8 0 L38 0 L38 148 L23 166 L8 148 Z" fill="url(#sashNavy)" />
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
  return (
    <svg viewBox="0 0 240 240" className="w-full h-52 select-none" role="img" aria-label="القميص الرسمي للجان التنظيمية">
      <defs>
        <linearGradient id="poloNavy" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="60%" stopColor="#0F172A" />
          <stop offset="100%" stopColor="#091020" />
        </linearGradient>
        <linearGradient id="emeraldCollar" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#047857" />
          <stop offset="50%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
        <filter id="poloShadow" x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#0F172A" floodOpacity="0.16" />
        </filter>
      </defs>

      <ellipse cx="120" cy="222" rx="60" ry="7" fill="#0F172A" fillOpacity="0.08" />

      <g filter="url(#poloShadow)">
        {/* Short Sleeves with Ribbed Trim */}
        <path d="M62 46 L26 84 L48 108 L68 88 Z" fill="url(#poloNavy)" />
        <path d="M178 46 L214 84 L192 108 L172 88 Z" fill="url(#poloNavy)" />
        <path d="M26 84 L48 108 L52 104 L30 80 Z" fill="#10B981" />
        <path d="M214 84 L192 108 L188 104 L210 80 Z" fill="#10B981" />

        {/* Torso */}
        <path
          d="M62 46 L94 34 L146 34 L178 46 L172 208 C142 214 98 214 68 208 Z"
          fill="url(#poloNavy)"
        />

        {/* Collar */}
        <path d="M94 34 Q120 48 146 34 L140 48 L120 56 L100 48 Z" fill="url(#emeraldCollar)" />

        {view === 'front' ? (
          <>
            {/* Inner Collar & 2-Button Placket */}
            <path d="M114 48 L126 48 L126 86 L114 86 Z" fill="#0B1324" stroke="#334155" strokeWidth="0.7" />
            <circle cx="120" cy="60" r="2.2" fill="#10B981" />
            <circle cx="120" cy="75" r="2.2" fill="#10B981" />
            {/* 7cm Chest Crest Embroidery */}
            <MiniHexMark monoLight x={136} y={76} scale={0.34} />
            <text x="147" y="106" textAnchor="middle" fill="#94A3B8" fontSize="6.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              ITSU
            </text>
            {/* Pique Cotton Side Vent Detail */}
            <path d="M69 194 L171 194" stroke="#1E293B" strokeWidth="1" strokeDasharray="3 2" />
          </>
        ) : (
          <>
            {/* Back Heat-Transfer Print */}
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

/* 4. Realistic Organizer Field Vest (Front & Back) + Campaign Cap */
function RealisticOrganizerVestSvg({ view }: { view: 'front' | 'back' }) {
  return (
    <svg viewBox="0 0 240 240" className="w-full h-52 select-none" role="img" aria-label="صديري التنظيم الميداني والقبعة التنظيمية">
      <defs>
        <linearGradient id="vestSlate" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
        <filter id="vestShadow" x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="5" stdDeviation="4.5" floodColor="#0F172A" floodOpacity="0.16" />
        </filter>
      </defs>

      <ellipse cx="120" cy="224" rx="58" ry="7" fill="#0F172A" fillOpacity="0.08" />

      {/* Realistic Structured Campaign Cap on Top */}
      <g filter="url(#vestShadow)" transform="translate(80, 8)">
        <path d="M12 34 C12 10 68 10 68 34 Z" fill="#0F172A" />
        <path d="M26 14 Q40 24 40 34" stroke="#334155" strokeWidth="0.9" fill="none" />
        <path d="M54 14 Q40 24 40 34" stroke="#334155" strokeWidth="0.9" fill="none" />
        <path d="M8 34 Q40 43 72 34 Q64 46 40 46 Q16 46 8 34 Z" fill="#0284C7" />
        <MiniHexMark monoLight x={31} y={13} scale={0.28} />
      </g>

      {/* Sleeveless Field Vest */}
      <g filter="url(#vestShadow)" transform="translate(0, 26)">
        <path
          d="M72 36 L94 34 L120 56 L146 34 L168 36 L166 72 C160 88 164 102 174 114 L174 188 L66 188 L66 114 C76 102 80 88 74 72 Z"
          fill="url(#vestSlate)"
        />
        {/* Reflective High-Visibility Cyan & Emerald Strip */}
        <rect x="66" y="138" width="108" height="8" fill="#0284C7" />
        <rect x="66" y="148" width="108" height="5" fill="#10B981" />

        {view === 'front' ? (
          <>
            {/* Center Zipper */}
            <line x1="120" y1="56" x2="120" y2="188" stroke="#64748B" strokeWidth="2" strokeDasharray="3 2" />
            <rect x="117" y="64" width="6" height="9" rx="1.5" fill="#CBD5E1" />
            {/* Front Cargo Pockets */}
            <rect x="75" y="158" width="34" height="22" rx="3" fill="#1E293B" stroke="#475569" strokeWidth="0.9" />
            <rect x="131" y="158" width="34" height="22" rx="3" fill="#1E293B" stroke="#475569" strokeWidth="0.9" />
            {/* Chest Mark & Badge Loop */}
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

/* 5. Interactive Role-Coded Lanyard + Metal Clasp + PVC Holder */
function RealisticLanyardSvg({ role }: { role: LanyardRole }) {
  const ribbonColor =
    role === 'member' ? '#0F172A' : role === 'guest' ? '#0284C7' : '#047857';
  const badgeRoleLabel =
    role === 'member' ? 'عضو مجلس / لجنة' : role === 'guest' ? 'ضيف / مدرب' : 'مشارك فعالية';

  return (
    <svg viewBox="0 0 240 240" className="w-full h-52 select-none" role="img" aria-label="شريط التعليق وحامل البطاقة">
      <defs>
        <filter id="lanShadow" x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#0F172A" floodOpacity="0.14" />
        </filter>
      </defs>

      {/* Draped Two-Sided Sublimated Ribbon */}
      <g filter="url(#lanShadow)">
        <path d="M84 10 L102 10 L122 105 L108 105 Z" fill={ribbonColor} />
        <path d="M156 10 L138 10 L118 105 L132 105 Z" fill={ribbonColor} opacity="0.9" />
        {/* Safety Breakaway Clasp at Top */}
        <rect x="108" y="4" width="24" height="9" rx="2" fill="#334155" />
        {/* Text printed on Ribbon */}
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
        {/* Brushed Steel Swivel Hook */}
        <rect x="113" y="102" width="14" height="9" rx="2" fill="#94A3B8" stroke="#64748B" strokeWidth="0.8" />
        <circle cx="120" cy="116" r="5" fill="none" stroke="#64748B" strokeWidth="2.5" />

        {/* PVC Card Sleeve + Official Badge */}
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

/* 6. Realistic Tech Hoodie (Snow White or Dark Navy, Front & Back) */
function RealisticTechHoodieSvg({
  view,
  colorVariant,
}: {
  view: 'front' | 'back';
  colorVariant: 'white' | 'navy';
}) {
  const isWhite = colorVariant === 'white';
  const bodyFill = isWhite ? '#F8FAFC' : '#0F172A';
  const shadeFill = isWhite ? '#E2E8F0' : '#1E293B';
  const strokeCol = isWhite ? '#CBD5E1' : '#334155';
  const textCol = isWhite ? '#0F172A' : '#FFFFFF';

  return (
    <svg viewBox="0 0 240 240" className="w-full h-52 select-none" role="img" aria-label="سويتشيرت وهودي الهاكاثون التقني">
      <defs>
        <filter id="hoodShadow" x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#0F172A" floodOpacity="0.14" />
        </filter>
      </defs>
      <ellipse cx="120" cy="224" rx="64" ry="7" fill="#0F172A" fillOpacity="0.08" />

      <g filter="url(#hoodShadow)">
        {/* Hood */}
        <path d="M88 38 C88 12 152 12 152 38 C142 54 98 54 88 38 Z" fill={shadeFill} stroke={strokeCol} strokeWidth="1.2" />
        {/* Sleeves with #0284C7 Sleeve Stripe */}
        <path d="M62 48 C40 56 32 82 26 128 L24 186 L48 188 L58 118 L66 76 Z" fill={bodyFill} stroke={strokeCol} strokeWidth="1" />
        <path d="M178 48 C200 56 208 82 214 128 L216 186 L192 188 L182 118 L174 76 Z" fill={bodyFill} stroke={strokeCol} strokeWidth="1" />
        {/* Cyan Sleeve Detail Strip */}
        <path d="M31 118 L57 122 L56 129 L30 125 Z" fill="#0284C7" />
        <path d="M209 118 L183 122 L184 129 L210 125 Z" fill="#0284C7" />
        {/* Ribbed Cuffs */}
        <rect x="24" y="182" width="24" height="8" rx="2" fill={shadeFill} stroke={strokeCol} strokeWidth="0.8" />
        <rect x="192" y="182" width="24" height="8" rx="2" fill={shadeFill} stroke={strokeCol} strokeWidth="0.8" />

        {/* Hoodie Torso */}
        <path
          d="M62 48 L92 38 C110 52 130 52 148 38 L178 48 L174 202 L66 202 Z"
          fill={bodyFill}
          stroke={strokeCol}
          strokeWidth="1.1"
        />
        {/* Ribbed Waist Hem */}
        <rect x="66" y="194" width="108" height="12" rx="2" fill={shadeFill} stroke={strokeCol} strokeWidth="0.9" />

        {view === 'front' ? (
          <>
            {/* Drawstrings */}
            <path d="M108 49 Q106 72 108 86" stroke={isWhite ? '#475569' : '#94A3B8'} strokeWidth="2" strokeLinecap="round" fill="none" />
            <path d="M132 49 Q134 72 132 86" stroke={isWhite ? '#475569' : '#94A3B8'} strokeWidth="2" strokeLinecap="round" fill="none" />
            {/* Vertical Chest Logo 12cm */}
            <MiniHexMark monoLight={!isWhite} x={98} y={66} scale={0.68} />
            <text x="120" y="122" textAnchor="middle" fill={textCol} fontSize="9.5" fontWeight="800" fontFamily="Cairo, sans-serif">
              اتحاد الطلبة · ITSU
            </text>
            {/* Kangaroo Pocket */}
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

/* 7. Field Crew Tee + Welcome Kit Tote, Notebook & Mug */
function RealisticFieldCrewAndKitSvg() {
  return (
    <svg viewBox="0 0 240 240" className="w-full h-52 select-none" role="img" aria-label="تيشيرت العمل التقني وحزمة المقتنيات">
      <defs>
        <linearGradient id="skyCrew" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#0369A1" />
        </linearGradient>
        <filter id="kitShadow" x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#0F172A" floodOpacity="0.14" />
        </filter>
      </defs>

      <ellipse cx="120" cy="222" rx="82" ry="7" fill="#0F172A" fillOpacity="0.07" />

      {/* Field Crew Sky-Blue T-Shirt */}
      <g filter="url(#kitShadow)" transform="translate(-14, 4)">
        <path d="M46 42 L18 72 L36 92 L54 74 Z" fill="url(#skyCrew)" />
        <path d="M138 42 L166 72 L148 92 L130 74 Z" fill="url(#skyCrew)" />
        <path d="M46 42 L74 32 Q92 44 110 32 L138 42 L134 184 L50 184 Z" fill="url(#skyCrew)" />
        <path d="M74 32 Q92 46 110 32" fill="none" stroke="#E0F2FE" strokeWidth="2.5" />
        <MiniHexMark x={101} y={66} scale={0.34} />
        <text x="150" y="76" transform="rotate(38, 150, 76)" textAnchor="middle" fill="#FFFFFF" fontSize="6.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
          &lt;ITSU/&gt;
        </text>
      </g>

      {/* Tote Bag + Hardcover A5 Notebook + Ceramic Mug */}
      <g filter="url(#kitShadow)" transform="translate(114, 72)">
        {/* Canvas Tote Bag */}
        <path d="M24 30 C24 8 60 8 60 30" fill="none" stroke="#0F172A" strokeWidth="3.5" strokeLinecap="round" />
        <rect x="10" y="30" width="64" height="76" rx="4" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.2" />
        <MiniHexMark x={28} y={44} scale={0.44} />
        <text x="42" y="88" textAnchor="middle" fill="#0F172A" fontSize="7" fontWeight="800" fontFamily="JetBrains Mono, monospace">
          &lt;ITSU/&gt;
        </text>

        {/* A5 Dark Hardcover Notebook */}
        <rect x="64" y="54" width="44" height="62" rx="4" fill="#0F172A" stroke="#334155" strokeWidth="1" />
        <rect x="98" y="54" width="2" height="62" fill="#10B981" />
        <MiniHexMark monoLight x={73} y={66} scale={0.38} />
        <text x="86" y="104" textAnchor="middle" fill="#E2E8F0" fontSize="6" fontFamily="Cairo, sans-serif">
          دفتر A5
        </text>

        {/* Ceramic Mug */}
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

/* 8. Field Windbreaker + Utility Shirt + Media Press Armband */
function RealisticFieldWindbreakerSvg() {
  return (
    <svg viewBox="0 0 240 240" className="w-full h-52 select-none" role="img" aria-label="سترة ميدانية واقية وشارة الذراع">
      <defs>
        <linearGradient id="windSky" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#0369A1" />
        </linearGradient>
        <filter id="windShadow" x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="5" stdDeviation="4.5" floodColor="#0F172A" floodOpacity="0.15" />
        </filter>
      </defs>

      <ellipse cx="120" cy="222" rx="64" ry="7" fill="#0F172A" fillOpacity="0.08" />

      <g filter="url(#windShadow)">
        {/* Sleeves */}
        <path d="M60 48 C38 56 30 80 24 128 L22 184 L46 186 L56 118 L64 78 Z" fill="url(#windSky)" />
        <path d="M180 48 C202 56 210 80 216 128 L218 184 L194 186 L184 118 L176 78 Z" fill="url(#windSky)" />
        {/* Dark Navy Shoulder Yoke */}
        <path d="M60 48 L92 34 L148 34 L180 48 L174 88 L66 88 Z" fill="#0F172A" />
        {/* Main Lower Sky Torso */}
        <path d="M66 88 L174 88 L172 204 L68 204 Z" fill="url(#windSky)" />
        {/* High Stand Collar */}
        <rect x="92" y="24" width="56" height="18" rx="4" fill="#0F172A" stroke="#334155" strokeWidth="1" />
        {/* Waterproof Zipper */}
        <line x1="120" y1="42" x2="120" y2="204" stroke="#E2E8F0" strokeWidth="2.2" />
        {/* Side Zippered Pockets */}
        <line x1="76" y1="146" x2="88" y2="176" stroke="#0F172A" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="164" y1="146" x2="152" y2="176" stroke="#0F172A" strokeWidth="2.2" strokeLinecap="round" />
        {/* High Contrast White Mono Chest Crest */}
        <MiniHexMark monoLight x={135} y={96} scale={0.42} />
        {/* Emerald Armband on Left Sleeve */}
        <rect x="26" y="106" width="27" height="16" rx="2" fill="#047857" stroke="#FFFFFF" strokeWidth="0.8" />
        <text x="39.5" y="116.5" textAnchor="middle" fill="#FFFFFF" fontSize="5.8" fontWeight="700" fontFamily="Cairo, sans-serif">
          إرشاد / إعلام
        </text>
      </g>
    </svg>
  );
}

/* 9. NEW BONUS: Media Crew Multi-Pocket Press Vest */
function RealisticMediaCrewVestSvg() {
  return (
    <svg viewBox="0 0 240 240" className="w-full h-52 select-none" role="img" aria-label="سترة فريق الإعلام والتغطية الميدانية">
      <defs>
        <linearGradient id="mediaSlate" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
        <filter id="mediaShadow" x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="5" stdDeviation="4.5" floodColor="#0F172A" floodOpacity="0.16" />
        </filter>
      </defs>

      <ellipse cx="120" cy="222" rx="58" ry="7" fill="#0F172A" fillOpacity="0.08" />

      <g filter="url(#mediaShadow)">
        {/* Base Grey Tech Shirt underneath */}
        <path d="M58 50 L30 78 L46 98 L66 80 Z" fill="#E2E8F0" stroke="#CBD5E1" strokeWidth="0.8" />
        <path d="M182 50 L210 78 L194 98 L174 80 Z" fill="#E2E8F0" stroke="#CBD5E1" strokeWidth="0.8" />
        {/* Multi-pocket Reporter Vest */}
        <path d="M68 42 L94 34 L120 62 L146 34 L172 42 L170 78 L178 198 L62 198 L70 78 Z" fill="url(#mediaSlate)" />
        <line x1="120" y1="62" x2="120" y2="198" stroke="#64748B" strokeWidth="2" strokeDasharray="3 2" />
        {/* Utility Media Pockets */}
        <rect x="72" y="106" width="38" height="24" rx="3" fill="#0B1324" stroke="#38BDF8" strokeWidth="0.8" />
        <rect x="130" y="106" width="38" height="24" rx="3" fill="#0B1324" stroke="#38BDF8" strokeWidth="0.8" />
        <rect x="70" y="140" width="42" height="36" rx="3" fill="#0B1324" stroke="#475569" strokeWidth="0.9" />
        <rect x="128" y="140" width="42" height="36" rx="3" fill="#0B1324" stroke="#475569" strokeWidth="0.9" />
        {/* Press Pass Patch */}
        <rect x="132" y="72" width="36" height="18" rx="3" fill="#047857" />
        <text x="150" y="84" textAnchor="middle" fill="#FFFFFF" fontSize="7.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">
          PRESS
        </text>
        <MiniHexMark monoLight x={76} y={66} scale={0.42} />
      </g>
    </svg>
  );
}

export function ApparelShowcase() {
  const [scenario, setScenario] = useState<ApparelScenario>('all');
  const [poloView, setPoloView] = useState<'front' | 'back'>('front');
  const [vestView, setVestView] = useState<'front' | 'back'>('front');
  const [blazerView, setBlazerView] = useState<'front' | 'back'>('front');
  const [hoodieView, setHoodieView] = useState<'front' | 'back'>('front');
  const [hoodieColor, setHoodieColor] = useState<'white' | 'navy'>('white');
  const [lanyardRole, setLanyardRole] = useState<LanyardRole>('member');

  const scenarios: { id: ApparelScenario; label: string }[] = [
    { id: 'all', label: 'جميع الأزياء (9 قطع)' },
    { id: 'formal', label: 'اللقاءات الرسمية' },
    { id: 'campaigns', label: 'تنظيم الحملات' },
    { id: 'hackathon', label: 'الهاكاثون والمقتنيات' },
    { id: 'volunteering', label: 'التطوع والإرشاد' },
    { id: 'media', label: 'فريق الإعلام (جديد)' },
  ];

  const showSection = (target: ApparelScenario) => scenario === 'all' || scenario === target;

  return (
    <div className="space-y-8">
      {/* Header + Filter Controls */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#0369A1]">
              الفصل الرابع والتاسع · مواصفات الأزياء والمقتنيات الميدانية
            </div>
            <h2 className="font-display text-xl font-extrabold text-[#0F172A]">
              منظومة الأزياء الرسمية والميدانية لكل ظرف ومناسبة
            </h2>
            <p className="text-xs text-[#475569] max-w-3xl">
              تصميم موحّد بتفاصيل تفصيلية واقعية (أمام وخلف)، مواصفات الخياطة والتطريز (SVG Flat)، والترميز اللوني للأدوار لضمان التعرف الفوري على أعضاء اتحاد الطلبة في كل محفل.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 text-xs text-[#047857] bg-[#ECFDF5] border border-[#A7F3D0] px-3 py-2 rounded-lg font-semibold shrink-0">
            <Shirt className="w-4 h-4" aria-hidden="true" />
            <span>محدث بالشعار السداسي الجديد</span>
          </div>
        </div>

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

      {/* Scenario 1: Formal Institutional Meetings */}
      {showSection('formal') && (
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
            <div>
              <h3 className="font-display text-lg font-bold text-[#0F172A]">
                1. زي اللقاءات الرسمية والتمثيل المؤسسي
              </h3>
              <p className="text-xs text-[#475569]">
                لقاءات عمادة الكلية وإدارة جامعة سبها، المؤتمرات الرسمية، توقيع الاتفاقيات، وتمثيل الاتحاد.
              </p>
            </div>
            <span className="text-xs font-semibold text-[#0369A1]">تمثيل رسمي</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <article className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-display text-base font-bold text-[#0F172A]">
                  السترة الرسمية الكحلية + ربطة العنق والدبوس
                </h4>
                <button
                  type="button"
                  onClick={() => setBlazerView((v) => (v === 'front' ? 'back' : 'front'))}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#0F172A] hover:border-[#0284C7]"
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
                  كحلي داكن عميق `#0F172A` بقصة رسمية وفتحتين خلفيتين.
                </div>
                <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                  <strong className="text-[#0F172A] block mb-0.5">دبوس الشعار (Lapel Pin)</strong>
                  معدني مصقول بعرض 2 سم على الصدر الأيمن.
                </div>
              </div>
            </article>

            <article className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-display text-base font-bold text-[#0F172A]">
                  القميص الرسمي المطرز + وشاح التمثيل المؤسسي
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
          </div>
        </section>
      )}

      {/* Scenario 2: Campaigns & Events Management */}
      {showSection('campaigns') && (
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
            <div>
              <h3 className="font-display text-lg font-bold text-[#0F172A]">
                2. زي تنظيم الحملات وإدارة الفعاليات
              </h3>
              <p className="text-xs text-[#475569]">
                حملات استقبال الطلبة الجدد، معارض التخصصات، مكاتب التسجيل، وإدارة القاعات والضيوف.
              </p>
            </div>
            <span className="text-xs font-semibold text-[#0369A1]">تنظيم ميداني</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Official Polo */}
            <article className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-display text-sm font-bold text-[#0F172A]">
                  القميص الرسمي للجان (Polo)
                </h4>
                <button
                  type="button"
                  onClick={() => setPoloView((v) => (v === 'front' ? 'back' : 'front'))}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold text-[#0F172A] hover:border-[#0284C7]"
                >
                  <RotateCw className="w-3 h-3 text-[#0284C7]" aria-hidden="true" />
                  <span>{poloView === 'front' ? 'الظهر' : 'الأمام'}</span>
                </button>
              </div>
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3">
                <RealisticPoloSvg view={poloView} />
              </div>
              <p className="text-xs text-[#475569] leading-relaxed">
                قطن بيكيه كحلي داكن + ياقة وأطراف كم زمردية. تطريز أمامي عرض 7 سم، وطباعة حرارية خلفية لمسمى «اللجنة المنظمة · ITSU».
              </p>
            </article>

            {/* Organizer Vest + Cap */}
            <article className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-display text-sm font-bold text-[#0F172A]">
                  صديري التنظيم + القبعة
                </h4>
                <button
                  type="button"
                  onClick={() => setVestView((v) => (v === 'front' ? 'back' : 'front'))}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold text-[#0F172A] hover:border-[#0284C7]"
                >
                  <RotateCw className="w-3 h-3 text-[#0284C7]" aria-hidden="true" />
                  <span>{vestView === 'front' ? 'الظهر' : 'الأمام'}</span>
                </button>
              </div>
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3">
                <RealisticOrganizerVestSvg view={vestView} />
              </div>
              <p className="text-xs text-[#475569] leading-relaxed">
                صديري ميداني بسحّاب أمامي وجيوب عملية وشريط عاكس سماوي/زمردي، مع قبعة مطرزة بالرمز السداسي الجديد.
              </p>
            </article>

            {/* Color-coded Lanyard */}
            <article className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-display text-sm font-bold text-[#0F172A]">
                  شريط التعليق وحامل البطاقة
                </h4>
                <span className="font-mono-tabular text-[11px] text-[#475569]">20 mm</span>
              </div>
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3">
                <RealisticLanyardSvg role={lanyardRole} />
              </div>
              <div className="flex items-center gap-1.5">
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
                    className={`flex-1 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors ${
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
                طباعة حرارية (Sublimation) على الوجهين مع مشبك أمان علوي ومشبك معدني دوّار للبطاقة.
              </p>
            </article>
          </div>
        </section>
      )}

      {/* Scenario 3: Hackathon, Workshops & Welcome Kit */}
      {showSection('hackathon') && (
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
            <div>
              <h3 className="font-display text-lg font-bold text-[#0F172A]">
                3. زي المشاركة الميدانية والهاكاثون وحزمة المقتنيات
              </h3>
              <p className="text-xs text-[#475569]">
                الهاكاثونات والمسابقات البرمجية، المعسكرات التدريبية، الورش التقنية، والرحلات العلمية للفرق.
              </p>
            </div>
            <span className="text-xs font-semibold text-[#047857]">المعسكرات والفرق</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <article className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-display text-base font-bold text-[#0F172A]">
                  هودي الهاكاثون التقني (Tech Hoodie)
                </h4>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setHoodieColor((c) => (c === 'white' ? 'navy' : 'white'))}
                    className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#0F172A]"
                  >
                    {hoodieColor === 'white' ? 'تبديل للكحلي' : 'تبديل للأبيض'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setHoodieView((v) => (v === 'front' ? 'back' : 'front'))}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#0F172A]"
                  >
                    <RotateCw className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                    <span>{hoodieView === 'front' ? 'الظهر' : 'الأمام'}</span>
                  </button>
                </div>
              </div>

              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4">
                <RealisticTechHoodieSvg view={hoodieView} colorVariant={hoodieColor} />
              </div>

              <p className="text-xs text-[#475569] leading-relaxed">
                أبيض ثلجي أو كحلي داكن · طبعة صدر بالشعار الرأسي عرض 12 سم + شريط كم سماوي `#0284C7` مع جيب أمامي مبطن للشتاء والمسابقات البرمجية.
              </p>
            </article>

            <article className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-display text-base font-bold text-[#0F172A]">
                  تيشيرت العمل التقني + حزمة الترحيب (Welcome Kit)
                </h4>
                <span className="text-xs font-mono-tabular text-[#0369A1] font-semibold">
                  Merch Pack
                </span>
              </div>

              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4">
                <RealisticFieldCrewAndKitSvg />
              </div>

              <p className="text-xs text-[#475569] leading-relaxed">
                تيشيرت سماوي تقني بأيقونة سداسية أمامية ووسم <span className="font-mono-tabular">&lt;ITSU/&gt;</span> على الكتف، مع حقيبة قماشية، دفتر A5 رسمي بغلاف مقوّى، وكوب ومجموعة ملصقات للفرق الفائزة والضيوف.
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
              <article className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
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
              <article className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-base font-bold text-[#0F172A]">
                    سترة المصور والتغطية الإعلامية (إضافة جديدة)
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

      {/* Production Specs Strip */}
      <section className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-5 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <div className="space-y-1">
          <div className="font-bold text-[#0F172A] flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
            <span>خامات الأزياء والتطريز</span>
          </div>
          <p className="text-[#475569]">
            تطريز حاسوبي (Embroidery) بملف `SVG Flat` خالٍ من الظلال للبولو والقبعات، وطباعة Sublimation عالية الثبات لأشرطة التعليق.
          </p>
        </div>
        <div className="space-y-1">
          <div className="font-bold text-[#0F172A]">أحجام الشعار المعتمدة على الملابس</div>
          <p className="text-[#475569]">
            دبوس السترة: 2 سم · صدر البولو: 7 سم · صدر الهودي: 12 سم · شريط التعليق: عرض 20 مم.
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
  );
}
