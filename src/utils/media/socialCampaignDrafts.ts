/**
 * المنطق المساعد · التصميم والطباعة والشهادات والبطاقات
 * الوظيفة: حفظ واسترجاع وحذف مسودات الحملات محلياً في المتصفح.
 * أبرز الصادرات: loadCampaignDrafts، saveCampaignDraft، deleteCampaignDraft
 */
import { resolveCampaignStyleId } from "./socialCampaignBuilders";
import {
  CAMPAIGN_DRAFTS_STORAGE_KEY,
  type SocialCampaign,
} from "./socialCampaignPresets";

export function loadCampaignDrafts(): SocialCampaign[] {
  try {
    const raw =
      localStorage.getItem(CAMPAIGN_DRAFTS_STORAGE_KEY) ??
      localStorage.getItem('itsu_social_campaign_drafts_v1');
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is SocialCampaign =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as SocialCampaign).id === 'string' &&
          Array.isArray((item as SocialCampaign).slides)
      )
      .map((item) => ({
        ...item,
        styleId: resolveCampaignStyleId(item.styleId),
      }));
  } catch {
    return [];
  }
}

export function saveCampaignDraft(
  campaign: SocialCampaign
): { drafts: SocialCampaign[]; saved: boolean; error?: string } {
  const existing = loadCampaignDrafts().filter((d) => d.id !== campaign.id);
  const updated: SocialCampaign = {
    ...campaign,
    updatedAt: new Date().toISOString(),
  };
  const nextDrafts = [updated, ...existing].slice(0, 12);
  try {
    localStorage.setItem(CAMPAIGN_DRAFTS_STORAGE_KEY, JSON.stringify(nextDrafts));
    return { drafts: nextDrafts, saved: true };
  } catch {
    const slim: SocialCampaign = {
      ...updated,
      sponsorLogoUrl: updated.sponsorLogoUrl.startsWith('data:') ? '' : updated.sponsorLogoUrl,
      slides: updated.slides.map((s) => ({
        ...s,
        imageUrl: s.imageUrl.startsWith('data:') && s.imageUrl.length > 60000 ? '' : s.imageUrl,
      })),
    };
    const slimDrafts = [slim, ...existing].slice(0, 12);
    try {
      localStorage.setItem(CAMPAIGN_DRAFTS_STORAGE_KEY, JSON.stringify(slimDrafts));
      return {
        drafts: slimDrafts,
        saved: true,
        error: 'تم حفظ المسودة مع تقليص الصور الكبيرة لتناسب سعة الجهاز.',
      };
    } catch {
      return {
        drafts: existing,
        saved: false,
        error: 'تعذّر حفظ المسودة لأن مساحة التخزين المحلية ممتلئة.',
      };
    }
  }
}

export function deleteCampaignDraft(id: string): SocialCampaign[] {
  const next = loadCampaignDrafts().filter((d) => d.id !== id);
  try {
    localStorage.setItem(CAMPAIGN_DRAFTS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage error on delete
  }
  return next;
}
