import assert from 'node:assert/strict';
import test from 'node:test';
import type { AcademicEvent, Initiative, NewsPost } from '../../types/itsu';
import {
  buildCampaignCaption,
  buildCampaignFromEvent,
  buildCampaignFromInitiative,
  buildCampaignFromMetrics,
  buildCampaignFromNews,
  CAMPAIGN_FONTS,
  CAMPAIGN_FORMATS,
  CAMPAIGN_FRAMES,
  CAMPAIGN_KIT_FORMATS,
  CAMPAIGN_LAYOUTS,
  CAMPAIGN_LOCKUPS,
  CAMPAIGN_PATTERNS,
  CAMPAIGN_STYLES,
  clampSlideValue,
  createStarterCampaign,
  formatDurationClock,
  getCampaignStylePalette,
  getTotalCampaignDurationSec,
  PREVIEW_PLATFORMS,
  resolveCampaignStyleId,
  resolveSlideDurationSec,
  resolveSlideTransition,
  SLIDE_TRANSITIONS,
} from './socialCampaign';

test('Creative identity registries cover 10 layouts, 7 styles, 6 platforms, and 10 formats', () => {
  assert.equal(CAMPAIGN_LAYOUTS.length, 10);
  assert.equal(CAMPAIGN_STYLES.length, 7);
  assert.equal(CAMPAIGN_PATTERNS.length, 5);
  assert.equal(CAMPAIGN_LOCKUPS.length, 4);
  assert.equal(CAMPAIGN_FRAMES.length, 4);
  assert.equal(CAMPAIGN_FONTS.length, 3);
  assert.equal(PREVIEW_PLATFORMS.length, 6);
  assert.equal(CAMPAIGN_KIT_FORMATS.length, 6);

  const ids = new Set(CAMPAIGN_FORMATS.map((f) => f.id));
  for (const required of [
    'feed_4_5',
    'feed_1_1',
    'story_9_16',
    'fb_link_1_91',
    'x_post_16_9',
    'slides_16_9',
    'fb_cover',
    'cover_3_1',
    'video_cover',
    'video_overlay',
  ]) {
    assert.ok(ids.has(required as never), `Missing format ${required}`);
  }
  const overlay = CAMPAIGN_FORMATS.find((f) => f.id === 'video_overlay');
  assert.equal(overlay?.isTransparent, true);

  // Legacy style fallback & custom accent override
  assert.equal(resolveCampaignStyleId('navy_official'), 'itsu_signature');
  assert.equal(resolveCampaignStyleId('urgent_statement'), 'decree_formal');
  assert.equal(getCampaignStylePalette('itsu_signature', '#FF5500').accent, '#FF5500');
});

test('buildCampaignFromNews maps official decrees to official_decree layout with exact brand name', () => {
  const post: NewsPost = {
    id: 'n1',
    title: 'بيان حول جدول الامتحانات النصفية',
    category: 'بيان رسمي',
    committeeName: 'اللجنة الإعلامية',
    summary: 'تم اعتماد التعديلات الجديدة على مواعيد الامتحانات لجميع الأقسام العلمية.',
    body: 'أقرّت الكلية الجدول المحدّث للامتحانات. يُرجى من جميع الطلبة مراجعة القاعات قبل الموعد بساعة. التواصل مفتوح عبر مقر الاتحاد.',
    isPinned: false,
    authorUid: 'u1',
    authorName: 'الإعلام',
    authorRoleLabel: 'رئيس اللجنة الإعلامية',
    imageDataUrl: 'https://example.com/news.jpg',
    createdAt: '2026-12-20T10:00:00Z',
    updatedAt: '2026-12-20T10:00:00Z',
  };

  const camp = buildCampaignFromNews(post, 'https://itsu.fit.sebhau.edu.ly', {
    unionName: 'اتحاد طلبة كلية تقنية المعلومات',
    unionCode: 'ITSU',
  });
  assert.equal(camp.sourceKind, 'news');
  assert.equal(camp.styleId, 'decree_formal');
  assert.equal(camp.slides[0].layoutId, 'official_decree');
  assert.equal(camp.slides[1].layoutId, 'timeline_flow');
  assert.equal(camp.slides[2].layoutId, 'poster_frame');
  assert.equal(camp.slides[0].imageUrl, 'https://example.com/news.jpg');
  assert.ok(camp.caption.includes('اتحاد طلبة كلية تقنية المعلومات'));
});

test('buildCampaignFromEvent uses ticket_event layout and extracts date day/month cleanly', () => {
  const ev: AcademicEvent = {
    id: 'e1',
    title: 'ورشة أمن الشبكات',
    committeeId: 'technical',
    committeeName: 'اللجنة التقنية',
    category: 'ورشة تقنية',
    dateLabel: '2026-12-29 · 10:00',
    location: 'المعمل 03',
    capacity: 40,
    attendeesCount: 12,
    description: 'جلسة تطبيقية لحماية الشبكات الجامعية. تشمل شهادة حضور رقمية.',
    status: 'upcoming',
    authorUid: 'u1',
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
  };
  const evCamp = buildCampaignFromEvent(ev, 'https://itsu.fit.sebhau.edu.ly');
  assert.equal(evCamp.slides[0].layoutId, 'ticket_event');
  assert.equal(evCamp.slides[0].dateBig, '29');
  assert.equal(evCamp.slides[0].dateMonth, 'ديسمبر');
  assert.ok(evCamp.slides[0].qrData.includes('section=events'));

  const init: Initiative = {
    id: 'i1',
    title: 'معسكر تطوير الويب',
    category: 'معسكر تقني',
    description: 'معسكر مكثف لمدة أسبوعين لتطوير تطبيقات الويب الحديثة.',
    committeeId: 'technical',
    committeeName: 'اللجنة التقنية',
    dateLabel: 'يناير 2027',
    location: 'مدرج الكلية',
    capacity: 30,
    status: 'open',
    formFields: [],
    authorUid: 'u1',
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
  };
  const initCamp = buildCampaignFromInitiative(init, 'https://itsu.fit.sebhau.edu.ly');
  assert.equal(initCamp.styleId, 'emerald_impact');
  assert.equal(initCamp.slides[0].layoutId, 'editorial_hero');
});

test('buildCampaignFromMetrics uses bento_metrics layout with progress values', () => {
  const camp = buildCampaignFromMetrics(
    {
      periodLabel: '2026 / 2027',
      activeMembers: 52,
      eventsCount: 11,
      initiativesCount: 7,
      completedTasks: 41,
      completionRatePercent: 93,
      committeesCount: 6,
    },
    'https://itsu.fit.sebhau.edu.ly'
  );
  assert.equal(camp.slides.length, 4);
  assert.equal(camp.slides[0].layoutId, 'minimal_swiss');
  assert.equal(camp.slides[1].layoutId, 'bento_metrics');
  assert.equal(camp.slides[1].stats[0].value, '93%');
  assert.equal(camp.slides[1].stats[0].progress, 93);
});

test('createStarterCampaign supports quote layout and clampSlideValue handles edge cases', () => {
  assert.equal(clampSlideValue(5, 1, 2), 2);
  assert.equal(clampSlideValue(-99, -50, 50), -50);
  assert.equal(clampSlideValue(Number.NaN, 0, 100), 0);

  const q = createStarterCampaign('quote', 'https://itsu.fit.sebhau.edu.ly');
  assert.equal(q.slides[0].layoutId, 'quote_impact');
  const spk = createStarterCampaign('speaker', 'https://itsu.fit.sebhau.edu.ly');
  assert.equal(spk.slides[0].layoutId, 'spotlight_speaker');
  const caption = buildCampaignCaption({
    title: 'عنوان تجريبي',
    extraTags: ['#اختبار'],
  });
  assert.ok(caption.includes('#اختبار'));
});

test('Slide transitions, duration clamping, total runtime, and clock formatting work reliably', () => {
  assert.equal(SLIDE_TRANSITIONS.length, 12);
  assert.equal(SLIDE_TRANSITIONS.filter((t) => t.group === 'pro').length, 6);
  assert.equal(SLIDE_TRANSITIONS.filter((t) => t.group === 'classic').length, 6);
  const camp = createStarterCampaign('event', 'https://itsu.fit.sebhau.edu.ly');
  const first = camp.slides[0];
  assert.equal(resolveSlideTransition(first, camp), 'itsu_morph');
  assert.equal(resolveSlideTransition({ ...first, transitionId: 'circle_reveal' }, camp), 'circle_reveal');
  assert.equal(resolveSlideTransition({ ...first, transitionId: 'unknown' as never }, camp), 'itsu_morph');

  assert.equal(resolveSlideDurationSec(first, camp), 3.4);
  assert.equal(resolveSlideDurationSec({ ...first, durationSec: 0.2 }, camp), 1.5);
  assert.equal(resolveSlideDurationSec({ ...first, durationSec: 99 }, camp), 12);

  const customCamp = {
    ...camp,
    defaultDurationSec: 4,
    slides: camp.slides.map((s, idx) => ({ ...s, durationSec: idx === 0 ? 5.5 : undefined })),
  };
  const expectedTotal = 5.5 + (customCamp.slides.length - 1) * 4;
  assert.equal(getTotalCampaignDurationSec(customCamp), expectedTotal);
  assert.equal(formatDurationClock(0), '00:00');
  assert.equal(formatDurationClock(75.9), '01:15');
  assert.equal(formatDurationClock(-5), '00:00');
});
