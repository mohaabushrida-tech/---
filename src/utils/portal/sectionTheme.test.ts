import test from 'node:test';
import assert from 'node:assert/strict';
import type { NavSection } from '../../types/itsu';
import {
  getAllSectionVisualProfiles,
  resolveSectionVisualProfile,
} from './sectionTheme';

const ALL_SECTIONS: NavSection[] = [
  'overview',
  'news',
  'events',
  'initiatives',
  'membership',
  'support',
  'guide',
  'resources',
  'calendar',
  'showcase',
  'faculty',
  'committee_hub',
  'tasks',
  'committees_admin',
  'media_admin',
  'media_studio',
  'studio_tech',
  'studio_academic',
  'studio_activities',
  'studio_pr',
  'studio_presidency',
  'official_templates',
  'dashboard',
];

test('every portal section has a distinct blended gradient banner and actionable button style', () => {
  const profiles = getAllSectionVisualProfiles('tri_brand');
  assert.equal(profiles.length, ALL_SECTIONS.length);

  for (const section of ALL_SECTIONS) {
    const profile = resolveSectionVisualProfile(section, 'tri_brand');
    assert.ok(profile.kicker.length > 0);
    assert.ok(profile.title.length > 0);
    assert.ok(profile.subtitle.length > 0);
    assert.ok(profile.gradientCss.includes('linear-gradient'));
    assert.ok(profile.editorialGradientCss.includes('linear-gradient'));
    assert.ok(profile.accentBarGradientCss.includes('linear-gradient'));
    assert.ok(profile.buttonGradientClass.startsWith('itsu-btn-'));
    assert.ok(profile.surfaceCardClass.startsWith('itsu-'));
  }

  const newsProfile = resolveSectionVisualProfile('news', 'horizon_mesh');
  const initiativesProfile = resolveSectionVisualProfile('initiatives', 'horizon_mesh');
  const supportProfile = resolveSectionVisualProfile('support', 'horizon_mesh');
  const tasksProfile = resolveSectionVisualProfile('tasks', 'horizon_mesh');

  assert.equal(newsProfile.headerVariant, 'editorial_tint');
  assert.equal(initiativesProfile.headerVariant, 'showcase_gradient');
  assert.equal(supportProfile.headerVariant, 'calm_trust');
  assert.equal(tasksProfile.headerVariant, 'compact_workspace');

  assert.notEqual(newsProfile.gradientCss, initiativesProfile.gradientCss);
  assert.notEqual(initiativesProfile.gradientCss, supportProfile.gradientCss);
});

