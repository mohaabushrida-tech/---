/**
 * مساحة فريق الاتحاد · استوديو الإعلام والهوية البصرية
 * أبرز الصادرات: SlideDeckSvgRendererProps، SlideDeckSvgRenderer
 */
import type { RefObject } from 'react';
import { wrapSvgTextLines } from '../../utils/media/printSystem';
import {
  SLIDE_LAYOUT_TEMPLATES,
  type BackdropTextureId,
  type FrameVariantId,
  type SlideLayoutId,
  type StudioThemePalette,
} from '../../utils/media/socialSlidesPresets';
import { EmbeddedDynamicQrSlot } from '../../core/ui/ItsuBrand';
import {
  EditorialBackdropDefs,
  StudioBackdropLayer,
  StudioLogoMarkSvg,
  rtl,
} from './StudioBackdropPrimitives';

export interface SlideDeckSvgRendererProps {
  slideId: SlideLayoutId;
  slideUid: string;
  svgRef?: RefObject<SVGSVGElement | null>;
  compactLabel?: string;
  theme: StudioThemePalette;
  backdropTex: BackdropTextureId;
  frameVariant: FrameVariantId;
  scaleDelta: number;
  slideKicker: string;
  slideTitleLines: string[];
  slideSub: string;
  slideBullets: [string, string, string, string];
  slideStat1Val: string;
  slideStat1Lbl: string;
  slideStat2Val: string;
  slideStat2Lbl: string;
  slideStat3Val: string;
  slideStat3Lbl: string;
  slideTrackALabel: string;
  slideTrackADesc: string;
  slideTrackBLabel: string;
  slideTrackBDesc: string;
  postSpeaker: string;
  slideQuoteLines: string[];
  slideClosingUrl: string;
  slideQrData: string;
}

export function SlideDeckSvgRenderer({
  slideId,
  slideUid,
  svgRef,
  compactLabel,
  theme,
  backdropTex,
  frameVariant,
  scaleDelta,
  slideKicker,
  slideTitleLines,
  slideSub,
  slideBullets,
  slideStat1Val,
  slideStat1Lbl,
  slideStat2Val,
  slideStat2Lbl,
  slideStat3Val,
  slideStat3Lbl,
  slideTrackALabel,
  slideTrackADesc,
  slideTrackBLabel,
  slideTrackBDesc,
  postSpeaker,
  slideQuoteLines,
  slideClosingUrl,
  slideQrData,
}: SlideDeckSvgRendererProps) {
  const activeMeta =
    SLIDE_LAYOUT_TEMPLATES.find((s) => s.id === slideId) ?? SLIDE_LAYOUT_TEMPLATES[0];

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 640 360"
      direction="ltr"
      style={{ direction: 'ltr' }}
      className="w-full"
      role="img"
      aria-label={compactLabel ?? `شريحة ${activeMeta.label}`}
    >
      <EditorialBackdropDefs uid={slideUid} theme={theme} />
      <StudioBackdropLayer
        uid={slideUid}
        width={640}
        height={360}
        theme={theme}
        texture={backdropTex}
        frame={frameVariant}
      />

      {/* Slide Top Running Header */}
      <StudioLogoMarkSvg appearance={theme.logoAppearance} x={568} y={22} scale={0.68} />
      <text
        x="558"
        y="40"
        textAnchor="end"
        fill={theme.ink}
        fontSize="12"
        fontWeight="800"
        fontFamily="Cairo, sans-serif"
      >
        اتحاد طلبة كلية تقنية المعلومات · ITSU
      </text>
      <text
        x="558"
        y="55"
        textAnchor="end"
        fill={theme.muted}
        fontSize="9.5"
        fontFamily="Cairo, sans-serif"
      >
        {slideKicker}
      </text>
      <rect
        x="26"
        y="24"
        width="74"
        height="22"
        rx="5"
        fill={theme.surface}
        stroke={theme.surfaceBorder}
        strokeWidth="1"
      />
      <text
        x="63"
        y="38.5"
        textAnchor="middle"
        fill={theme.accent}
        fontSize="9.5"
        fontWeight="700"
        fontFamily="JetBrains Mono, monospace"
      >
        {activeMeta.indexLabel} / 08
      </text>

      {/* SLIDE 1: Cover */}
      {slideId === 'slide_cover' && (
        <g>
          <rect
            x="26"
            y="88"
            width="588"
            height="208"
            rx="14"
            fill={theme.surface}
            stroke={theme.surfaceBorder}
            strokeWidth="1.2"
          />
          <rect x="602" y="108" width="12" height="168" rx="4" fill={theme.accent} />
          <rect x="462" y="114" width="124" height="22" rx="4" fill={theme.secondaryAccent} />
          <text
            x="524"
            y="128.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="10"
            fontWeight="700"
            fontFamily="Cairo, sans-serif"
          >
            عرض تقديمي معتمد
          </text>
          {slideTitleLines.map((line, i) => (
            <text
              key={`sc-${i}`}
              x="586"
              y={172 + scaleDelta + i * 34}
              textAnchor="end"
              fill={theme.ink}
              fontSize={24 + scaleDelta}
              fontWeight="800"
              fontFamily="Cairo, sans-serif"
            >
              {line}
            </text>
          ))}
          <text
            x="586"
            y={184 + slideTitleLines.length * 34}
            textAnchor="end"
            fill={theme.muted}
            fontSize="13"
            fontFamily="Cairo, sans-serif"
          >
            {slideSub}
          </text>
          <line
            x1="60"
            y1="268"
            x2="586"
            y2="268"
            stroke={theme.surfaceBorder}
            strokeWidth="1"
          />
          <text
            x="60"
            y="285"
            textAnchor="start"
            fill={theme.accent}
            fontSize="10.5"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
          >
            FACULTY OF INFORMATION TECHNOLOGY · SEBHA UNIVERSITY
          </text>
        </g>
      )}

      {/* SLIDE 2: Agenda */}
      {slideId === 'slide_agenda' && (
        <g>
          <text
            x="610"
            y="98"
            textAnchor="end"
            fill={theme.ink}
            fontSize={20 + scaleDelta}
            fontWeight="800"
            fontFamily="Cairo, sans-serif"
          >
            محاور وجدول أعمال العرض
          </text>
          {slideBullets.map((item, idx) => {
            const col = idx % 2;
            const row = Math.floor(idx / 2);
            const bx = col === 0 ? 324 : 26;
            const by = 118 + row * 94;
            return (
              <g key={`ag-${idx}`}>
                <rect
                  x={bx}
                  y={by}
                  width="290"
                  height="80"
                  rx="10"
                  fill={theme.surface}
                  stroke={theme.surfaceBorder}
                  strokeWidth="1.2"
                />
                <rect
                  x={bx + 240}
                  y={by + 16}
                  width="34"
                  height="26"
                  rx="6"
                  fill={idx % 2 === 0 ? theme.accent : theme.secondaryAccent}
                />
                <text
                  x={bx + 257}
                  y={by + 33}
                  textAnchor="middle"
                  fill={idx % 2 === 0 ? theme.accentInk : '#FFFFFF'}
                  fontSize="12"
                  fontWeight="800"
                  fontFamily="JetBrains Mono, monospace"
                >
                  0{idx + 1}
                </text>
                <text
                  x={bx + 228}
                  y={by + 45}
                  textAnchor="end"
                  fill={theme.ink}
                  fontSize="12"
                  fontWeight="700"
                  fontFamily="Cairo, sans-serif"
                >
                  {item.slice(0, 34)}
                </text>
                <text
                  x={bx + 228}
                  y={by + 64}
                  textAnchor="end"
                  fill={theme.muted}
                  fontSize="10"
                  fontFamily="Cairo, sans-serif"
                >
                  {item.length > 34 ? item.slice(34, 68) : 'تنفيذ مجدول وفق مؤشرات اللجنة'}
                </text>
              </g>
            );
          })}
        </g>
      )}

      {/* SLIDE 3: Metrics */}
      {slideId === 'slide_metrics' && (
        <g>
          <text
            x="610"
            y="98"
            textAnchor="end"
            fill={theme.ink}
            fontSize={20 + scaleDelta}
            fontWeight="800"
            fontFamily="Cairo, sans-serif"
          >
            مؤشرات الأداء والمنجزات الكمية
          </text>
          {[
            { x: 422, val: slideStat1Val, lbl: slideStat1Lbl, color: theme.accent },
            { x: 224, val: slideStat2Val, lbl: slideStat2Lbl, color: theme.secondaryAccent },
            { x: 26, val: slideStat3Val, lbl: slideStat3Lbl, color: theme.accent },
          ].map((card, i) => (
            <g key={`sm-${i}`}>
              <rect
                x={card.x}
                y="120"
                width="186"
                height="150"
                rx="12"
                fill={theme.surface}
                stroke={theme.surfaceBorder}
                strokeWidth="1.2"
              />
              <rect x={card.x} y="120" width="186" height="5" fill={card.color} />
              <text
                x={card.x + 93}
                y="194"
                textAnchor="middle"
                fill={card.color}
                fontSize="34"
                fontWeight="800"
                fontFamily="JetBrains Mono, monospace"
              >
                {card.val}
              </text>
              <text
                x={card.x + 93}
                y="230"
                textAnchor="middle"
                fill={theme.ink}
                fontSize="12"
                fontWeight="700"
                fontFamily="Cairo, sans-serif"
              >
                {card.lbl}
              </text>
              <rect
                x={card.x + 28}
                y="246"
                width="130"
                height="5"
                rx="2.5"
                fill={theme.gridColor}
              />
              <rect
                x={card.x + 28}
                y="246"
                width={95 + i * 12}
                height="5"
                rx="2.5"
                fill={card.color}
              />
            </g>
          ))}
          <rect
            x="26"
            y="286"
            width="582"
            height="34"
            rx="8"
            fill={theme.surface}
            stroke={theme.surfaceBorder}
            strokeWidth="1"
          />
          <text
            x="592"
            y="307"
            textAnchor="end"
            fill={theme.muted}
            fontSize="11"
            fontFamily="Cairo, sans-serif"
          >
            المؤشرات مستخرجة من السجل الموثق للأنشطة واللجان التطوعية بالاتحاد
          </text>
        </g>
      )}

      {/* SLIDE 4: Comparison */}
      {slideId === 'slide_comparison' && (
        <g>
          <text
            x="610"
            y="98"
            textAnchor="end"
            fill={theme.ink}
            fontSize={20 + scaleDelta}
            fontWeight="800"
            fontFamily="Cairo, sans-serif"
          >
            مسارات التنفيذ والمقارنة المنهجية
          </text>
          <rect
            x="326"
            y="120"
            width="284"
            height="194"
            rx="12"
            fill={theme.surface}
            stroke={theme.accent}
            strokeWidth="1.4"
          />
          <rect x="326" y="120" width="284" height="36" fill={theme.accent} />
          <text
            x="592"
            y="142"
            textAnchor="end"
            fill={theme.accentInk}
            fontSize="13.5"
            fontWeight="800"
            fontFamily="Cairo, sans-serif"
          >
            {slideTrackALabel}
          </text>
          {wrapSvgTextLines(slideTrackADesc, 31, 4).map((l, idx) => (
            <text
              key={`ta-${idx}`}
              x="592"
              y={184 + idx * 24}
              textAnchor="end"
              fill={theme.ink}
              fontSize="12.5"
              fontFamily="Cairo, sans-serif"
            >
              {l}
            </text>
          ))}

          <rect
            x="28"
            y="120"
            width="284"
            height="194"
            rx="12"
            fill={theme.surface}
            stroke={theme.secondaryAccent}
            strokeWidth="1.4"
          />
          <rect x="28" y="120" width="284" height="36" fill={theme.secondaryAccent} />
          <text
            x="294"
            y="142"
            textAnchor="end"
            fill="#FFFFFF"
            fontSize="13.5"
            fontWeight="800"
            fontFamily="Cairo, sans-serif"
          >
            {slideTrackBLabel}
          </text>
          {wrapSvgTextLines(slideTrackBDesc, 31, 4).map((l, idx) => (
            <text
              key={`tb-${idx}`}
              x="294"
              y={184 + idx * 24}
              textAnchor="end"
              fill={theme.ink}
              fontSize="12.5"
              fontFamily="Cairo, sans-serif"
            >
              {l}
            </text>
          ))}
        </g>
      )}

      {/* SLIDE 5: Timeline */}
      {slideId === 'slide_timeline' && (
        <g>
          <text
            x="610"
            y="98"
            textAnchor="end"
            fill={theme.ink}
            fontSize={20 + scaleDelta}
            fontWeight="800"
            fontFamily="Cairo, sans-serif"
          >
            خارطة الطريق والخط الزمني للتنفيذ
          </text>
          <line
            x1="80"
            y1="146"
            x2="560"
            y2="146"
            stroke={theme.accent}
            strokeWidth="2.5"
            strokeDasharray="4 4"
          />
          {[
            { x: 472, num: '01', phase: 'الأسبوع 1', txt: slideBullets[0] },
            { x: 324, num: '02', phase: 'الأسبوع 2', txt: slideBullets[1] },
            { x: 176, num: '03', phase: 'الأسبوع 3', txt: slideBullets[2] },
            { x: 28, num: '04', phase: 'الختام', txt: slideBullets[3] },
          ].map((step, idx) => (
            <g key={`tl-${idx}`}>
              <circle
                cx={step.x + 68}
                cy="146"
                r="15"
                fill={idx % 2 === 0 ? theme.accent : theme.secondaryAccent}
              />
              <text
                x={step.x + 68}
                y="150.5"
                textAnchor="middle"
                fill={idx % 2 === 0 ? theme.accentInk : '#FFFFFF'}
                fontSize="11"
                fontWeight="800"
                fontFamily="JetBrains Mono, monospace"
              >
                {step.num}
              </text>
              <rect
                x={step.x}
                y="174"
                width="136"
                height="140"
                rx="10"
                fill={theme.surface}
                stroke={theme.surfaceBorder}
                strokeWidth="1.2"
              />
              <text
                x={step.x + 68}
                y="198"
                textAnchor="middle"
                fill={theme.accent}
                fontSize="10.5"
                fontWeight="800"
                fontFamily="Cairo, sans-serif"
              >
                {step.phase}
              </text>
              {wrapSvgTextLines(step.txt, 17, 4).map((line, li) => (
                <text
                  key={`tll-${li}`}
                  x={step.x + 68}
                  y={224 + li * 19}
                  textAnchor="middle"
                  fill={theme.ink}
                  fontSize="10.5"
                  fontWeight="600"
                  fontFamily="Cairo, sans-serif"
                >
                  {line}
                </text>
              ))}
            </g>
          ))}
        </g>
      )}

      {/* SLIDE 6: Team & Committees */}
      {slideId === 'slide_team' && (
        <g>
          <text
            x="610"
            y="98"
            textAnchor="end"
            fill={theme.ink}
            fontSize={20 + scaleDelta}
            fontWeight="800"
            fontFamily="Cairo, sans-serif"
          >
            اللجان المشرفة وفريق التنظيم
          </text>
          {[
            { x: 422, title: 'اللجنة التقنية', head: postSpeaker, role: 'التطوير والبنية الرقمية' },
            { x: 224, title: 'لجنة الأنشطة', head: 'أمين النشاط الطلابي', role: 'التنسيق وإدارة الفعاليات' },
            { x: 26, title: 'اللجنة الإعلامية', head: 'فريق التغطية والتوثيق', role: 'النشر والهوية البصرية' },
          ].map((item, idx) => (
            <g key={`tm-${idx}`}>
              <rect
                x={item.x}
                y="120"
                width="186"
                height="192"
                rx="12"
                fill={theme.surface}
                stroke={theme.surfaceBorder}
                strokeWidth="1.2"
              />
              <circle
                cx={item.x + 93}
                cy="164"
                r="24"
                fill={idx === 1 ? theme.secondaryAccent : theme.accent}
                fillOpacity="0.16"
                stroke={idx === 1 ? theme.secondaryAccent : theme.accent}
                strokeWidth="1.5"
              />
              <text
                x={item.x + 93}
                y="169"
                textAnchor="middle"
                fill={idx === 1 ? theme.secondaryAccent : theme.accent}
                fontSize="13"
                fontWeight="800"
                fontFamily="JetBrains Mono, monospace"
              >
                C0{idx + 1}
              </text>
              <text
                x={item.x + 93}
                y="214"
                textAnchor="middle"
                fill={theme.ink}
                fontSize="15"
                fontWeight="800"
                fontFamily="Cairo, sans-serif"
              >
                {item.title}
              </text>
              <text
                x={item.x + 93}
                y="240"
                textAnchor="middle"
                fill={theme.accent}
                fontSize="11.5"
                fontWeight="700"
                fontFamily="Cairo, sans-serif"
              >
                {item.head}
              </text>
              <text
                x={item.x + 93}
                y="268"
                textAnchor="middle"
                fill={theme.muted}
                fontSize="10.5"
                fontFamily="Cairo, sans-serif"
              >
                {item.role}
              </text>
            </g>
          ))}
        </g>
      )}

      {/* SLIDE 7: Editorial Quote & Vision */}
      {slideId === 'slide_quote' && (
        <g>
          <rect
            x="36"
            y="96"
            width="568"
            height="218"
            rx="14"
            fill={theme.surface}
            stroke={theme.surfaceBorder}
            strokeWidth="1.2"
          />
          <rect x="592" y="120" width="12" height="170" rx="4" fill={theme.secondaryAccent} />
          <text
            x="564"
            y="148"
            textAnchor="end"
            fill={theme.accent}
            fontSize="36"
            fontWeight="800"
            fontFamily="Georgia, serif"
          >
            “
          </text>
          {slideQuoteLines.map((line, i) => (
            <text
              key={`sq-${i}`}
              x="320"
              y={184 + i * 32}
              textAnchor="middle"
              fill={theme.ink}
              fontSize={19 + scaleDelta}
              fontWeight="800"
              fontFamily="Cairo, sans-serif"
            >
              {line}
            </text>
          ))}
          <line
            x1="150"
            y1="274"
            x2="490"
            y2="274"
            stroke={theme.surfaceBorder}
            strokeWidth="1"
          />
          <text
            x="320"
            y="296"
            textAnchor="middle"
            fill={theme.muted}
            fontSize="12"
            fontWeight="700"
            fontFamily="Cairo, sans-serif"
          >
            رؤية اتحاد طلبة كلية تقنية المعلومات · جامعة سبها
          </text>
        </g>
      )}

      {/* SLIDE 8: Closing & Dynamic QR */}
      {slideId === 'slide_closing' && (() => {
        const closingHeadingLines = wrapSvgTextLines('شكراً لحسن استماعكم وتفاعلكم', 20, 2);
        const closingSubLines = wrapSvgTextLines(
          'امسح رمز QR للوصول إلى البوابة الرسمية والتحقق من المبادرات',
          34,
          2
        );
        const subStartY = closingHeadingLines.length > 1 ? 202 : 182;
        return (
          <g>
            <rect
              x="36"
              y="96"
              width="568"
              height="216"
              rx="14"
              fill={theme.surface}
              stroke={theme.surfaceBorder}
              strokeWidth="1.2"
            />
            <StudioLogoMarkSvg appearance={theme.logoAppearance} x={526} y={120} scale={1.0} />
            {closingHeadingLines.map((line, i) => (
              <text
                key={`sch-${i}`}
                x="512"
                y={148 + i * 28}
                textAnchor="end"
                fill={theme.ink}
                fontSize={20 + Math.min(1, scaleDelta)}
                fontWeight="800"
                fontFamily="Cairo, sans-serif"
              >
                {rtl(line)}
              </text>
            ))}
            {closingSubLines.map((line, i) => (
              <text
                key={`scs-${i}`}
                x="512"
                y={subStartY + i * 18}
                textAnchor="end"
                fill={theme.muted}
                fontSize="11.5"
                fontFamily="Cairo, sans-serif"
              >
                {rtl(line)}
              </text>
            ))}
            <rect
              x="248"
              y="252"
              width="264"
              height="28"
              rx="6"
              fill={theme.bg}
              stroke={theme.surfaceBorder}
              strokeWidth="1"
            />
            <text
              x="380"
              y="270"
              textAnchor="middle"
              fill={theme.accent}
              fontSize="10.5"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
            >
              {slideClosingUrl.slice(0, 36)}
            </text>

            <EmbeddedDynamicQrSlot x={58} y={128} size={112} value={slideQrData} />
            <text
              x="114"
              y="266"
              textAnchor="middle"
              fill={theme.muted}
              fontSize="10"
              fontWeight="700"
              fontFamily="Cairo, sans-serif"
            >
              {slideQrData.trim() ? 'امسح للتفاصيل' : 'موضع QR الشريحة'}
            </text>
          </g>
        );
      })()}

      <text
        x="320"
        y="344"
        textAnchor="middle"
        fill={theme.muted}
        fontSize="9"
        fontFamily="JetBrains Mono, monospace"
      >
        ITSU · SEBHA UNIVERSITY · 16:9 SLIDE SYSTEM
      </text>
    </svg>
  );
}
