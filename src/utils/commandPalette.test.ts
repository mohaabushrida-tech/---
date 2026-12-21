import assert from 'node:assert/strict';
import test from 'node:test';
import { buildQuickJumpCatalog, filterQuickJumpItems } from './commandPalette';

test('buildQuickJumpCatalog respects visibleSections and omits unauthorized studios', () => {
  const studentItems = buildQuickJumpCatalog({
    visibleSections: ['overview', 'news', 'events', 'guide'],
    visibleMediaStudioTabs: [],
    visibleDashboardTabs: [],
  });
  assert.ok(studentItems.some((i) => i.section === 'events'));
  assert.ok(!studentItems.some((i) => i.group === 'studio'));
  assert.ok(!studentItems.some((i) => i.group === 'admin'));

  const techItems = buildQuickJumpCatalog({
    visibleSections: ['overview', 'studio_tech', 'committee_hub', 'media_studio'],
    visibleMediaStudioTabs: ['gallery', 'certificates'],
    visibleDashboardTabs: [],
  });
  assert.ok(techItems.some((i) => i.id === 'studio_technical'));
  assert.ok(!techItems.some((i) => i.id === 'studio_pr'));
  assert.ok(!techItems.some((i) => i.id === 'studio_presidency'));
  assert.ok(techItems.some((i) => i.id === 'media_certificates'));
  assert.ok(!techItems.some((i) => i.id === 'media_appearance'));
});

test('filterQuickJumpItems matches normalized Arabic keywords across hamza/taa marbuta variants', () => {
  const items = buildQuickJumpCatalog({
    visibleSections: ['overview', 'studio_activities', 'studio_academic', 'studio_pr', 'media_studio'],
    visibleMediaStudioTabs: ['certificates', 'identity_kit'],
    visibleDashboardTabs: [],
  });

  const hallHits = filterQuickJumpItems(items, 'قاعات');
  assert.equal(hallHits[0]?.id, 'studio_activities');

  const summaryHits = filterQuickJumpItems(items, 'اكاديمي');
  assert.equal(summaryHits[0]?.id, 'studio_academic');

  const certHits = filterQuickJumpItems(items, 'شهاده');
  assert.equal(certHits[0]?.id, 'media_certificates');

  const prHits = filterQuickJumpItems(items, 'رعاة');
  assert.equal(prHits[0]?.id, 'studio_pr');
});
