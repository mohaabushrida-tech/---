/**
 * المنطق المساعد · التصميم والطباعة والشهادات والبطاقات
 * الوظيفة: فهرس إعادة تصدير موحّد لمحرك رسم وتصدير شرائح الحملات.
 * أبرز الصادرات: renderCampaignSlideToCanvas، RenderSlideOptions، exportAllCarouselSlidesAsPng، exportCampaignAnimatedVideo، exportCampaignPlatformKit
 */
export {
  renderCampaignSlideToCanvas,
  type RenderSlideOptions,
} from "./socialCanvasCore";
export {
  exportAllCarouselSlidesAsPng,
  exportCampaignAnimatedVideo,
  exportCampaignPlatformKit,
  exportCanvasSlideAsPng,
  extractFrameFromVideoFile,
} from "./socialCanvasExports";
