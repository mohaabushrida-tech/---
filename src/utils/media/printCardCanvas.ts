/**
 * المنطق المساعد · التصميم والطباعة والشهادات والبطاقات
 * الوظيفة: توليد وتنزيل صور بطاقات الأعضاء الرسمية بمقاس CR80.
 * أبرز الصادرات: Cr80CardPngPayload، renderCr80CardCanvas، downloadCr80CardPng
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

export interface Cr80CardPngPayload {
  side: 'front' | 'back';
  filename: string;
  fullName: string;
  roleTitle: string;
  department: string;
  studentId: string;
  cardNumber: string;
  academicTerm?: string;
  unionName?: string;
  unionCode?: string;
  universityName?: string;
  email?: string;
  statusLabel?: string;
  photoDataUrl?: string;
  qrValue?: string;
  qrSvgElement?: SVGSVGElement | null;
}

export async function renderCr80CardCanvas(
  payload: Omit<Cr80CardPngPayload, 'filename'>
): Promise<HTMLCanvasElement | null> {
  if (typeof document === 'undefined') return null;
  await waitForCanvasFonts();

  const W = 1011; // 85.6 mm @ 300 DPI
  const H = 638;  // 54.0 mm @ 300 DPI
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.direction = 'rtl';

  const unionName = payload.unionName?.trim() || 'اتحاد طلبة كلية تقنية المعلومات';
  const unionCode = payload.unionCode?.trim() || 'ITSU';
  const universityName = payload.universityName?.trim() || 'جامعة سبها';
  const academicTerm = payload.academicTerm?.trim() || '2026 / 2027';
  const email = payload.email?.trim() || 'itsu@fit.sebhau.edu.ly';
  const statusLabel = payload.statusLabel?.trim() || 'بطاقة عضوية رسمية معتمدة';

  if (payload.side === 'front') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);
    drawHexLatticeOnCanvas(ctx, W, H, 'rgba(2, 132, 199, 0.075)');

    // Top Official Gradient Header Band matching ITSU_CARD_HERO_GRADIENT (150px ~ 48/204 * 638)
    const headerH = 150;
    const grad = ctx.createLinearGradient(0, 0, W, headerH);
    grad.addColorStop(0, '#0F172A');
    grad.addColorStop(0.36, '#0C3051');
    grad.addColorStop(0.72, '#0369A1');
    grad.addColorStop(1, '#047857');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, headerH);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, headerH);
    ctx.clip();
    drawHexLatticeOnCanvas(ctx, W, headerH, 'rgba(255, 255, 255, 0.14)');
    ctx.restore();

    // Real ItsuMark Vector Emblem + Header Text
    await drawRealItsuMarkOnCanvas(ctx, W - 70, 75, 36, 'light');

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'alphabetic';
    const fittedUnion = fitCanvasSingleLineText(ctx, unionName, 540, 29, 20, '800', 'Cairo, sans-serif');
    ctx.font = fittedUnion.font;
    ctx.fillText(fittedUnion.text, W - 126, 68);

    ctx.fillStyle = '#BAE6FD';
    ctx.font = '600 20px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(`${universityName} · ${unionCode}`, W - 126, 108);

    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#6EE7B7';
    ctx.font = 'bold 20px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(academicTerm, 34, 62);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 24px "JetBrains Mono", monospace';
    ctx.fillText(payload.cardNumber, 34, 102);
    ctx.direction = 'rtl';

    // 1. Right Column: Photo Frame (48x62 scaled by 3.12 => 150x194px)
    const photoX = W - 186;
    const photoY = 210;
    const photoW = 150;
    const photoH = 194;
    ctx.fillStyle = '#F0F9FF';
    ctx.strokeStyle = '#BAE6FD';
    ctx.lineWidth = 3;
    ctx.fillRect(photoX, photoY, photoW, photoH);
    ctx.strokeRect(photoX, photoY, photoW, photoH);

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
        ctx.beginPath();
        ctx.rect(photoX, photoY, photoW, photoH);
        ctx.clip();
        ctx.drawImage(photoImg, crop.sx, crop.sy, crop.sw, crop.sh, photoX, photoY, photoW, photoH);
        ctx.restore();
      } catch {
        await drawRealItsuMarkOnCanvas(ctx, photoX + photoW / 2, photoY + photoH / 2 - 16, 28, 'color');
        ctx.fillStyle = '#0369A1';
        ctx.textAlign = 'center';
        ctx.font = 'bold 18px "IBM Plex Sans Arabic", sans-serif';
        ctx.fillText('صورة العضو', photoX + photoW / 2, photoY + photoH - 28);
      }
    } else {
      await drawRealItsuMarkOnCanvas(ctx, photoX + photoW / 2, photoY + photoH / 2 - 16, 28, 'color');
      ctx.fillStyle = '#0369A1';
      ctx.textAlign = 'center';
      ctx.font = 'bold 18px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText('صورة العضو', photoX + photoW / 2, photoY + photoH - 28);
    }

    // 2. Left Column: QR Verification Box + Card Serial (Moved to Front Face!)
    const qrBoxSize = 186;
    const qrBoxX = 34;
    const qrBoxY = 200;
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#BAE6FD';
    ctx.lineWidth = 3;
    ctx.fillRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize);
    ctx.strokeRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize);

    const resolvedQrPayload =
      payload.qrValue?.trim() || buildCardSerialQrPayload(payload.cardNumber || 'ITSU-2026');
    if (payload.qrSvgElement) {
      const qrImg = await rasterizeSvgToImage(payload.qrSvgElement, qrBoxSize - 20);
      if (qrImg) {
        ctx.drawImage(qrImg, qrBoxX + 10, qrBoxY + 10, qrBoxSize - 20, qrBoxSize - 20);
      } else {
        drawQrCodeDirectOnCanvas(ctx, resolvedQrPayload, qrBoxX + 8, qrBoxY + 8, qrBoxSize - 16);
      }
    } else {
      drawQrCodeDirectOnCanvas(ctx, resolvedQrPayload, qrBoxX + 8, qrBoxY + 8, qrBoxSize - 16);
    }

    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0369A1';
    ctx.font = '800 20px "JetBrains Mono", monospace';
    ctx.fillText(payload.cardNumber, qrBoxX + qrBoxSize / 2, qrBoxY + qrBoxSize + 30);
    ctx.direction = 'rtl';

    // 3. Center Column: Member Variable Details (strictly bounded between photo and QR)
    const infoRight = photoX - 28;
    const infoLeft = qrBoxX + qrBoxSize + 24;
    const infoMaxW = infoRight - infoLeft;
    ctx.textAlign = 'right';

    ctx.fillStyle = '#0F172A';
    const fittedName = fitCanvasSingleLineText(ctx, payload.fullName, infoMaxW, 36, 24, '800', 'Cairo, sans-serif');
    ctx.font = fittedName.font;
    ctx.fillText(fittedName.text, infoRight, 248);

    ctx.fillStyle = '#0369A1';
    const fittedRole = fitCanvasSingleLineText(
      ctx,
      payload.roleTitle,
      infoMaxW,
      25,
      18,
      '700',
      '"IBM Plex Sans Arabic", sans-serif'
    );
    ctx.font = fittedRole.font;
    ctx.fillText(fittedRole.text, infoRight, 300);

    ctx.fillStyle = '#475569';
    const deptText =
      payload.department.startsWith('قسم') || payload.department.includes('اللجان')
        ? payload.department
        : `قسم ${payload.department}`;
    const fittedDept = fitCanvasSingleLineText(
      ctx,
      deptText,
      infoMaxW,
      23,
      17,
      '600',
      '"IBM Plex Sans Arabic", sans-serif'
    );
    ctx.font = fittedDept.font;
    ctx.fillText(fittedDept.text, infoRight, 346);

    ctx.fillStyle = '#0F172A';
    const idText = payload.studentId.includes(':') ? payload.studentId : `القيد: ${payload.studentId}`;
    const fittedId = fitCanvasSingleLineText(
      ctx,
      idText,
      infoMaxW,
      22,
      17,
      '700',
      '"JetBrains Mono", "IBM Plex Sans Arabic", sans-serif'
    );
    ctx.font = fittedId.font;
    ctx.fillText(fittedId.text, infoRight, 396);

    // Bottom Gradient Footer Strip (68px)
    const footerH = 68;
    const fGrad = ctx.createLinearGradient(0, H - footerH, W, H - footerH);
    fGrad.addColorStop(0, '#047857');
    fGrad.addColorStop(0.48, '#0369A1');
    fGrad.addColorStop(1, '#0F172A');
    ctx.fillStyle = fGrad;
    ctx.fillRect(0, H - footerH, W, footerH);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#D1FAE5';
    ctx.font = 'bold 21px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(statusLabel, W - 34, H - 26);

    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#E0F2FE';
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillText(email, 34, H - 26);
    ctx.direction = 'rtl';
  } else {
    // 100% UNIFORM INSTITUTIONAL BACK FACE (Zero per-member data or QR)
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#0F172A');
    grad.addColorStop(0.34, '#0C3051');
    grad.addColorStop(0.72, '#0369A1');
    grad.addColorStop(1, '#047857');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    drawHexLatticeOnCanvas(ctx, W, H, 'rgba(255, 255, 255, 0.13)');

    // Corner watermark emblem
    ctx.save();
    ctx.globalAlpha = 0.09;
    await drawRealItsuMarkOnCanvas(ctx, 110, H - 100, 128, 'light');
    ctx.restore();

    await drawRealItsuMarkOnCanvas(ctx, W - 66, 70, 34, 'light');

    ctx.textAlign = 'right';
    ctx.fillStyle = '#FFFFFF';
    const fittedBackUnion = fitCanvasSingleLineText(ctx, unionName, 620, 29, 21, '800', 'Cairo, sans-serif');
    ctx.font = fittedBackUnion.font;
    ctx.fillText(fittedBackUnion.text, W - 118, 66);

    ctx.fillStyle = '#BAE6FD';
    ctx.font = '600 19px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(`${universityName} · الهوية المؤسسية المعتمدة · التحقق من الأمام`, W - 118, 102);

    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    ctx.fillRect(36, 42, 116, 46);
    ctx.strokeRect(36, 42, 116, 46);
    ctx.fillStyle = '#6EE7B7';
    ctx.font = 'bold 21px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(unionCode, 94, 72);
    ctx.direction = 'rtl';

    // Divider line under header
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(36, 134, W - 72, 2);

    // Translucent Institutional Guidelines Panel
    const boxX = 36;
    const boxY = 172;
    const boxW = W - 72;
    const boxH = 342;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 2;
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeRect(boxX, boxY, boxW, boxH);

    const textRight = boxX + boxW - 32;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#6EE7B7';
    ctx.font = '800 25px Cairo, sans-serif';
    ctx.fillText('ضوابط وتعليمات البطاقة الرسمية الموحّدة', textRight, boxY + 52);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '500 21px "IBM Plex Sans Arabic", sans-serif';
    const bullets = [
      `• هذه البطاقة وثيقة رسمية مملوكة لـ ${unionName}.`,
      '• تُبرز لإثبات الصفة الطلابية وحضور الفعاليات والمجالس الرسمية.',
      '• للتحقق الفوري من الصلاحية يُمسح رمز QR المطبوع على الوجه الأمامي.',
    ];
    let yCursor = boxY + 114;
    bullets.forEach((line) => {
      const wrapped = wrapCanvasTextToWidth(ctx, line, boxW - 64, 2);
      wrapped.forEach((wLine) => {
        ctx.fillText(wLine, textRight, yCursor);
        yCursor += 42;
      });
      yCursor += 8;
    });

    // Uniform Footer
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(36, H - 84, W - 72, 2);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#BAE6FD';
    ctx.font = '600 19px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText('يُرجى تسليمها لأمانة الاتحاد عند العثور عليها', W - 36, H - 34);

    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillText(email, 36, H - 34);
    ctx.direction = 'rtl';
  }

  return canvas;
}

export async function downloadCr80CardPng(payload: Cr80CardPngPayload): Promise<boolean> {
  const canvas = await renderCr80CardCanvas(payload);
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
