/**
 * المنطق المساعد · التصميم والطباعة والشهادات والبطاقات
 * الوظيفة: توليد وتنزيل صور الشهادات والبطاقات الرقمية وبطاقات الفعاليات.
 * أبرز الصادرات: CertificatePngPayload، downloadCertificatePng، DigitalCardPngPayload، renderDigitalMembershipCardCanvas، downloadDigitalMembershipPng
 */
import { buildCardSerialQrPayload } from "./cardVerification";
import {
  drawHexLatticeOnCanvas,
  drawQrCodeDirectOnCanvas,
  drawRealItsuMarkOnCanvas,
  fitCanvasSingleLineText,
  loadImageFromUrl,
  rasterizeSvgToImage,
  waitForCanvasFonts,
  wrapCanvasTextToWidth,
} from "./printCanvasPrimitives";
import { computeCoverCropRect, triggerDownloadBlob } from "./printSpecs";

export interface CertificatePngPayload {
  filename: string;
  orientation: 'landscape' | 'portrait';
  styleVariant: 'classic' | 'modern' | 'minimal';
  unionName: string;
  unionCode: string;
  institution: string;
  university: string;
  recipientName: string;
  roleReason: string;
  eventTitle: string;
  committeeName: string;
  presidentName?: string;
  secondSignerTitle: string;
  dateLabel: string;
  certCode: string;
  qrSvgElement?: SVGSVGElement | null;
}

export async function downloadCertificatePng(payload: CertificatePngPayload): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  await waitForCanvasFonts();

  const isLandscape = payload.orientation === 'landscape';
  const W = isLandscape ? 1754 : 1240; // Crisp 150 DPI A4 PNG
  const H = isLandscape ? 1240 : 1754;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  if (payload.styleVariant === 'modern') {
    drawHexLatticeOnCanvas(ctx, W, H, 'rgba(2, 132, 199, 0.06)');
    const topBar = ctx.createLinearGradient(0, 0, W, 0);
    topBar.addColorStop(0, '#0F172A');
    topBar.addColorStop(0.5, '#0284C7');
    topBar.addColorStop(1, '#047857');
    ctx.fillStyle = topBar;
    ctx.fillRect(36, 36, W - 72, 14);
  }

  // Outer Frame
  ctx.strokeStyle =
    payload.styleVariant === 'classic'
      ? '#0F172A'
      : payload.styleVariant === 'modern'
        ? '#0284C7'
        : '#475569';
  ctx.lineWidth = payload.styleVariant === 'minimal' ? 4 : 8;
  ctx.strokeRect(36, 36, W - 72, H - 72);

  ctx.strokeStyle =
    payload.styleVariant === 'classic' ? '#B45309' : 'rgba(2, 132, 199, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(52, 52, W - 104, H - 104);

  // Header
  await drawRealItsuMarkOnCanvas(ctx, W - 124, 138, 42, 'color');
  ctx.textAlign = 'right';
  ctx.fillStyle = '#0F172A';
  ctx.font = '800 30px Cairo, sans-serif';
  ctx.fillText(payload.unionName, W - 186, 130);
  ctx.fillStyle = '#0369A1';
  ctx.font = '600 22px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(`${payload.institution} · ${payload.university}`, W - 186, 168);

  // QR & Code on left
  if (payload.qrSvgElement) {
    const qrImg = await rasterizeSvgToImage(payload.qrSvgElement, 96);
    if (qrImg) ctx.drawImage(qrImg, 90, 92, 96, 96);
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = '#0369A1';
  ctx.font = 'bold 20px "JetBrains Mono", monospace';
  ctx.fillText(payload.certCode, 200, 132);
  ctx.fillStyle = '#475569';
  ctx.font = '600 19px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(payload.dateLabel, 200, 164);

  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(88, 224, W - 176, 2);

  // Center Body
  const centerX = W / 2;
  const centerY = H * 0.5;
  ctx.textAlign = 'center';

  ctx.fillStyle = '#0369A1';
  ctx.font = '700 22px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(`${payload.university} · ${payload.institution}`, centerX, centerY - (isLandscape ? 210 : 280));

  ctx.fillStyle = '#0F172A';
  ctx.font = `800 ${isLandscape ? 58 : 64}px Cairo, sans-serif`;
  ctx.fillText('شهادة شكر وتقدير', centerX, centerY - (isLandscape ? 135 : 190));

  ctx.fillStyle = payload.styleVariant === 'classic' ? '#B45309' : '#0284C7';
  ctx.fillRect(centerX - 90, centerY - (isLandscape ? 102 : 148), 180, 6);

  ctx.fillStyle = '#475569';
  ctx.font = '600 27px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(`يتقدم ${payload.unionName} بخالص الشكر والتقدير إلى:`, centerX, centerY - (isLandscape ? 42 : 74));

  // Auto-fit Recipient Name
  const nameFit = fitCanvasSingleLineText(
    ctx,
    payload.recipientName,
    W - 240,
    isLandscape ? 66 : 62,
    38,
    '800',
    'Cairo, sans-serif'
  );
  ctx.fillStyle = '#0F172A';
  ctx.font = nameFit.font;
  ctx.fillText(nameFit.text, centerX, centerY + (isLandscape ? 48 : 34));

  ctx.fillStyle = 'rgba(2, 132, 199, 0.35)';
  ctx.fillRect(centerX - 280, centerY + (isLandscape ? 72 : 62), 560, 3);

  // Reason + Event multi-line wrap
  const reasonFull = `${payload.roleReason} ضمن فعاليات «${payload.eventTitle}»، متمنين له دوام التوفيق والتميز الأكاديمي.`;
  ctx.fillStyle = '#1E293B';
  ctx.font = '500 27px "IBM Plex Sans Arabic", sans-serif';
  const wrappedReason = wrapCanvasTextToWidth(ctx, reasonFull, W - 260, 4);
  let yReason = centerY + (isLandscape ? 130 : 134);
  wrappedReason.forEach((line) => {
    ctx.fillText(line, centerX, yReason);
    yReason += 44;
  });

  if (payload.committeeName) {
    ctx.fillStyle = '#047857';
    ctx.font = '700 22px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(`الجهة الموصية بالإصدار: ${payload.committeeName}`, centerX, yReason + 28);
  }

  // Footer Signatures
  const footerY = H - 180;
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(88, footerY - 36, W - 176, 2);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 23px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText('رئيس اتحاد الطلبة', W - 104, footerY);
  if (payload.presidentName?.trim()) {
    ctx.fillStyle = '#475569';
    ctx.font = '500 20px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(payload.presidentName, W - 104, footerY + 34);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#64748B';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText(payload.university, centerX, footerY + 46);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 23px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(payload.secondSignerTitle, 104, footerY);
  ctx.fillStyle = '#475569';
  ctx.font = '500 20px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(payload.dateLabel, 104, footerY + 34);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob((b) => resolve(b), 'image/png'));
  if (!blob) return false;
  triggerDownloadBlob(
    payload.filename.endsWith('.png') ? payload.filename : `${payload.filename}.png`,
    blob
  );
  return true;
}

export interface DigitalCardPngPayload {
  filename: string;
  fullName: string;
  usernameLine: string;
  departmentLine: string;
  cardNumber: string;
  deliveryLabel: string;
  unionTitle: string;
  unionCode?: string;
  institutionName?: string;
  universityName?: string;
  officialEmail?: string;
  termLabel?: string;
  statusVariant?: 'active' | 'pending' | 'rejected' | 'suspended' | 'draft';
  statusShortLabel?: string;
  studentId?: string;
  photoDataUrl?: string;
  qrValue?: string;
  qrSvgElement?: SVGSVGElement | null;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export async function renderDigitalMembershipCardCanvas(
  payload: Omit<DigitalCardPngPayload, 'filename'>
): Promise<HTMLCanvasElement | null> {
  if (typeof document === 'undefined') return null;
  await waitForCanvasFonts();

  const W = 860;
  const H = 1280;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.direction = 'rtl';

  const unionName = payload.unionTitle?.trim() || 'اتحاد طلبة كلية تقنية المعلومات';
  const unionCode = payload.unionCode?.trim() || 'ITSU';
  const institutionName = payload.institutionName?.trim() || 'كلية تقنية المعلومات';
  const universityName = payload.universityName?.trim() || 'جامعة سبها';
  const officialEmail = payload.officialEmail?.trim() || 'itsu@fit.sebhau.edu.ly';
  const termLabel = payload.termLabel?.trim() || '2026 / 2027';
  const statusVariant = payload.statusVariant ?? 'active';
  const statusShortLabel = payload.statusShortLabel?.trim() || 'معتمدة وسارية';

  const statusColorHex =
    statusVariant === 'active'
      ? '#6EE7B7'
      : statusVariant === 'pending'
        ? '#FDE68A'
        : statusVariant === 'rejected'
          ? '#FCA5A5'
          : statusVariant === 'suspended'
            ? '#FDBA74'
            : '#7DD3FC';

  // Background Deep Institutional Gradient
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, '#0B162B');
  bgGrad.addColorStop(0.5, '#0F2744');
  bgGrad.addColorStop(1, '#0A1F38');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);
  drawHexLatticeOnCanvas(ctx, W, H, 'rgba(186, 230, 253, 0.06)');

  // Top Sky -> Emerald / Semantic Ribbon
  const ribbonGrad = ctx.createLinearGradient(0, 0, W, 0);
  if (statusVariant === 'pending') {
    ribbonGrad.addColorStop(0, '#0284C7');
    ribbonGrad.addColorStop(1, '#F59E0B');
  } else if (statusVariant === 'rejected') {
    ribbonGrad.addColorStop(0, '#B91C1C');
    ribbonGrad.addColorStop(1, '#F87171');
  } else if (statusVariant === 'suspended') {
    ribbonGrad.addColorStop(0, '#C2410C');
    ribbonGrad.addColorStop(1, '#FB923C');
  } else {
    ribbonGrad.addColorStop(0, '#0284C7');
    ribbonGrad.addColorStop(0.45, '#0EA5E9');
    ribbonGrad.addColorStop(1, '#10B981');
  }
  ctx.fillStyle = ribbonGrad;
  ctx.fillRect(0, 0, W, 14);

  const pad = 56;

  // Slim top status bar matching DigitalMembershipCard header
  ctx.textAlign = 'right';
  ctx.fillStyle = statusColorHex;
  ctx.font = 'bold 22px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(statusShortLabel, W - pad, 62);

  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText(`${unionCode} · ${termLabel}`, pad, 62);
  ctx.direction = 'rtl';

  const lockupTop = 92;

  // Header Logo Housing
  drawRoundedRectPath(ctx, W - pad - 86, lockupTop, 86, 86, 20);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  ctx.stroke();
  await drawRealItsuMarkOnCanvas(ctx, W - pad - 43, lockupTop + 43, 28, 'light');

  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFFFFF';
  const headerUnion = fitCanvasSingleLineText(
    ctx,
    unionName,
    620,
    29,
    22,
    '800',
    'Cairo, sans-serif'
  );
  ctx.font = headerUnion.font;
  ctx.fillText(headerUnion.text, W - pad - 110, lockupTop + 34);

  ctx.fillStyle = 'rgba(186, 230, 253, 0.9)';
  ctx.font = '600 21px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(`${institutionName} · ${universityName}`, W - pad - 110, lockupTop + 72);

  // Header divider
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(pad, 206, W - pad * 2, 2);

  // Portrait Box (Right side)
  const photoW = 180;
  const photoH = 224;
  const photoX = W - pad - photoW;
  const photoY = 236;

    drawRoundedRectPath(ctx, photoX, photoY, photoW, photoH, 24);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 3;
    ctx.stroke();

    if (payload.photoDataUrl) {
      try {
        const photoImg = await loadImageFromUrl(payload.photoDataUrl);
        const crop = computeCoverCropRect(
          photoImg.naturalWidth || photoImg.width,
          photoImg.naturalHeight || photoImg.height,
          photoW,
          photoH
        );
        ctx.save();
        drawRoundedRectPath(ctx, photoX, photoY, photoW, photoH, 24);
        ctx.clip();
        ctx.drawImage(photoImg, crop.sx, crop.sy, crop.sw, crop.sh, photoX, photoY, photoW, photoH);
        ctx.restore();
      } catch {
        await drawRealItsuMarkOnCanvas(ctx, photoX + photoW / 2, photoY + photoH / 2 - 16, 36, 'light');
      }
    } else {
      await drawRealItsuMarkOnCanvas(ctx, photoX + photoW / 2, photoY + photoH / 2 - 16, 36, 'light');
      ctx.textAlign = 'center';
      ctx.fillStyle = '#BAE6FD';
      ctx.font = '600 22px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText('الصورة الشخصية', photoX + photoW / 2, photoY + photoH - 36);
    }

    // Identity Text next to portrait
    const textRight = photoX - 36;
    const textMaxW = textRight - pad;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#38BDF8';
    const roleFit = fitCanvasSingleLineText(ctx, payload.usernameLine, textMaxW, 24, 19, '700', '"IBM Plex Sans Arabic", sans-serif');
    ctx.font = roleFit.font;
    ctx.fillText(roleFit.text, textRight, 286);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 38px Cairo, sans-serif';
    const nameLines = wrapCanvasTextToWidth(ctx, payload.fullName, textMaxW, 2);
    let nameY = 342;
    nameLines.forEach((line) => {
      ctx.fillText(line, textRight, nameY);
      nameY += 48;
    });

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '500 24px "IBM Plex Sans Arabic", sans-serif';
    const deptLines = wrapCanvasTextToWidth(ctx, payload.departmentLine, textMaxW, 2);
    let deptY = nameY + 10;
    deptLines.forEach((line) => {
      ctx.fillText(line, textRight, deptY);
      deptY += 34;
    });

    // Hairline Spec Ledger
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(pad, 514, W - pad * 2, 2);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 22px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText('رقم العضوية', W - pad, 566);
    ctx.fillStyle = '#6EE7B7';
    ctx.font = '800 30px "JetBrains Mono", monospace';
    ctx.fillText(payload.cardNumber, W - pad, 614);

    // Center divider
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(W / 2, 534, 2, 98);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 22px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText('رقم القيد الجامعي', W / 2 - 32, 566);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 30px "JetBrains Mono", monospace';
    ctx.fillText(payload.studentId || payload.cardNumber, W / 2 - 32, 614);

    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(pad, 654, W - pad * 2, 2);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 22px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText('حالة البطاقة والتسليم', W - pad, 706);
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '600 25px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(payload.deliveryLabel, W - pad, 750);

    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(pad, 786, W - pad * 2, 2);

    // QR Verification Dock
    drawRoundedRectPath(ctx, pad, 830, W - pad * 2, 290, 26);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    ctx.stroke();

    const qrWhiteBox = 224;
    const qrWhiteX = pad + 32;
    const qrWhiteY = 863;
    drawRoundedRectPath(ctx, qrWhiteX, qrWhiteY, qrWhiteBox, qrWhiteBox, 20);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();

    const qrPayload = payload.qrValue?.trim() || buildCardSerialQrPayload(payload.cardNumber || 'ITSU');
    if (payload.qrSvgElement) {
      const qrImg = await rasterizeSvgToImage(payload.qrSvgElement, qrWhiteBox - 24);
      if (qrImg) {
        ctx.drawImage(qrImg, qrWhiteX + 12, qrWhiteY + 12, qrWhiteBox - 24, qrWhiteBox - 24);
      } else {
        drawQrCodeDirectOnCanvas(ctx, qrPayload, qrWhiteX + 12, qrWhiteY + 12, qrWhiteBox - 24);
      }
    } else {
      drawQrCodeDirectOnCanvas(ctx, qrPayload, qrWhiteX + 12, qrWhiteY + 12, qrWhiteBox - 24);
    }

    const qrTextRight = W - pad - 32;
    const qrTextMaxW = qrTextRight - (qrWhiteX + qrWhiteBox + 28);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#38BDF8';
    ctx.font = '800 28px Cairo, sans-serif';
    ctx.fillText('التحقق الرقمي الفوري', qrTextRight, 922);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '500 23px "IBM Plex Sans Arabic", sans-serif';
    const noteLines = wrapCanvasTextToWidth(
      ctx,
      'امسح الرمز ضوئياً عبر بوابة الاتحاد للتحقق المباشر من سريان العضوية.',
      qrTextMaxW,
      3
    );
  let qy = 974;
  noteLines.forEach((line) => {
    ctx.fillText(line, qrTextRight, qy);
    qy += 36;
  });

  // Footer
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(pad, H - 104, W - pad * 2, 2);

  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 21px "JetBrains Mono", monospace';
  ctx.fillText(officialEmail, pad, H - 52);

  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#BAE6FD';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText(`${unionCode} Digital Pass`, W - pad, H - 52);

  return canvas;
}

export async function downloadDigitalMembershipPng(payload: DigitalCardPngPayload): Promise<boolean> {
  const canvas = await renderDigitalMembershipCardCanvas(payload);
  if (!canvas) return false;

  const pngBlob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png')
  );
  if (!pngBlob) return false;
  triggerDownloadBlob(
    payload.filename.endsWith('.png') ? payload.filename : `${payload.filename}.png`,
    pngBlob
  );
  return true;
}

export interface EventPassPngPayload {
  filename: string;
  eventTitle: string;
  dateLabel: string;
  studentName: string;
  studentId: string;
  department: string;
  passCode: string;
  qrSvgElement?: SVGSVGElement | null;
}

export async function downloadEventPassPng(payload: EventPassPngPayload): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  await waitForCanvasFonts();

  const W = 900;
  const H = 480;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#0284C7';
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, W - 28, H - 28);

  const headerGrad = ctx.createLinearGradient(0, 0, W, 110);
  headerGrad.addColorStop(0, '#0F172A');
  headerGrad.addColorStop(1, '#0284C7');
  ctx.fillStyle = headerGrad;
  ctx.fillRect(14, 14, W - 28, 108);

  await drawRealItsuMarkOnCanvas(ctx, W - 70, 68, 28, 'light');
  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFFFFF';
  const titleFit = fitCanvasSingleLineText(ctx, payload.eventTitle, W - 150, 26, 18, '800', 'Cairo, sans-serif');
  ctx.font = titleFit.font;
  ctx.fillText(titleFit.text, W - 114, 62);
  ctx.fillStyle = '#BAE6FD';
  ctx.font = '600 18px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(`تصريح حضور فعالية · ${payload.dateLabel}`, W - 114, 96);

  if (payload.qrSvgElement) {
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.fillRect(46, 160, 240, 240);
    ctx.strokeRect(46, 160, 240, 240);
    const qrImg = await rasterizeSvgToImage(payload.qrSvgElement, 212);
    if (qrImg) ctx.drawImage(qrImg, 60, 174, 212, 212);
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = '#0F172A';
  const nameFit = fitCanvasSingleLineText(ctx, payload.studentName, W - 360, 34, 22, '800', 'Cairo, sans-serif');
  ctx.font = nameFit.font;
  ctx.fillText(nameFit.text, W - 48, 214);

  ctx.fillStyle = '#475569';
  ctx.font = '600 22px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(`القسم: ${payload.department}`, W - 48, 266);
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText(`القيد الجامعي: ${payload.studentId}`, W - 48, 314);
  ctx.fillStyle = '#047857';
  ctx.font = '800 24px "JetBrains Mono", monospace';
  ctx.fillText(`PASS: ${payload.passCode}`, W - 48, 372);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob((b) => resolve(b), 'image/png'));
  if (!blob) return false;
  triggerDownloadBlob(
    payload.filename.endsWith('.png') ? payload.filename : `${payload.filename}.png`,
    blob
  );
  return true;
}
