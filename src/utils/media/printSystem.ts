/**
 * المنطق المساعد · التصميم والطباعة والشهادات والبطاقات
 * الوظيفة: فهرس إعادة تصدير موحّد لنظام الطباعة (المقاسات، أساسيات الرسم، البطاقات، والشهادات).
 * أبرز الصادرات: buildAuthenticItsuMarkSvgString
 */
export * from "./printSpecs";
export { buildAuthenticItsuMarkSvgString } from "./printCanvasPrimitives";
export * from "./printCardCanvas";
export * from "./printCertificateCanvas";
