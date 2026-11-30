import assert from 'node:assert/strict';
import test from 'node:test';
import type { RoleAssignment, UnionSettings, UserProfile } from '../types/itsu';
import {
  buildUnionPlanData,
  buildVisualIdentityBlueprint,
  formatUnionPlanJson,
  formatUnionPlanMarkdown,
  formatUnionPlanPlainText,
  resolveActivePresidentName,
  UNION_STRUCTURE_TIERS,
  WEBSITE_ARCHITECTURE_LAYERS,
} from './unionPlan';

const BASE_SETTINGS: UnionSettings = {
  id: 'general',
  membershipRegistrationOpen: false,
  membershipClosedReason: 'بانتظار افتتاح الفصل',
  departments: ['علوم الحاسوب', 'هندسة البرمجيات'],
  updatedByUid: 'pres-1',
  updatedAt: '2026-11-28T10:00:00.000Z',
};

test('resolveActivePresidentName picks super_admin name from users/roles with clean fallback', () => {
  const roles: RoleAssignment[] = [
    { uid: 'u1', role: 'executive', displayName: 'نائب', updatedAt: '2026-11-28T00:00:00Z' },
    { uid: 'u2', role: 'super_admin', displayName: 'محمد أبوشريدة', updatedAt: '2026-11-28T00:00:00Z' },
  ];
  const users: Pick<UserProfile, 'uid' | 'fullName'>[] = [
    { uid: 'u2', fullName: 'محمد علي أبوشريدة' },
  ];
  assert.equal(
    resolveActivePresidentName({ allRoles: roles, allUsers: users }),
    'محمد علي أبوشريدة'
  );
  assert.equal(
    resolveActivePresidentName({ allRoles: [], allUsers: [], fallbackName: 'أحمد' }),
    'أحمد'
  );
  assert.equal(
    resolveActivePresidentName({ allRoles: [], allUsers: [] }),
    'رئيس الاتحاد'
  );
});

test('default foundational blueprint excludes college-specific departments and explains union, website, and visual identity structure', () => {
  const data = buildUnionPlanData({
    unionSettings: BASE_SETTINGS,
    committees: [],
    taskForces: [],
    initiatives: [],
    allUsers: [],
    allRoles: [],
    safetyValveGovernance: null,
    nowIso: '2026-11-30T12:00:00.000Z',
  });

  assert.equal(data.mode, 'foundational');
  assert.equal(data.unionStructureTiers.length, UNION_STRUCTURE_TIERS.length);
  assert.equal(data.websiteArchitectureLayers.length, WEBSITE_ARCHITECTURE_LAYERS.length);
  assert.equal(data.visualIdentity.slots.length, 3);
  assert.deepEqual(
    data.visualIdentity.slots.map((s) => s.ratio),
    [60, 30, 10]
  );

  const md = formatUnionPlanMarkdown(data);
  const txt = formatUnionPlanPlainText(data);

  assert.match(md, /هيكل الاتحاد الأساسي/);
  assert.match(md, /هيكلة الموقع والمنصة الرقمية/);
  assert.match(md, /هيكلة الهوية البصرية ونظام اختيار ودمج الألوان/);
  assert.match(md, /60%/);
  assert.match(md, /30%/);
  assert.match(md, /10%/);

  // Must NOT embed IT-college-specific or Sebha-specific departments into the generic foundational blueprint
  assert.doesNotMatch(md, /علوم الحاسوب/);
  assert.doesNotMatch(md, /هندسة البرمجيات/);
  assert.doesNotMatch(md, /تقنية المعلومات/);
  assert.doesNotMatch(txt, /علوم الحاسوب/);
  assert.doesNotMatch(txt, /^# /m);
});

test('buildVisualIdentityBlueprint supports custom primary and secondary color selection while preserving 60/30/10 ratios', () => {
  const vi = buildVisualIdentityBlueprint({
    neutralColorHex: '#faf9f6',
    primaryColorHex: '#581c2e',
    secondaryColorHex: '#d97706',
  });

  assert.equal(vi.slots[0].hex, '#FAF9F6');
  assert.equal(vi.slots[0].ratio, 60);
  assert.equal(vi.slots[1].hex, '#581C2E');
  assert.equal(vi.slots[1].ratio, 30);
  assert.equal(vi.slots[2].hex, '#D97706');
  assert.equal(vi.slots[2].ratio, 10);
});

test('buildUnionPlanData supports customizing colors, departments, committees, and JSON v3 export', () => {
  const data = buildUnionPlanData({
    unionSettings: BASE_SETTINGS,
    committees: [],
    taskForces: [],
    initiatives: [],
    allUsers: [],
    allRoles: [],
    safetyValveGovernance: null,
    overrides: {
      mode: 'custom',
      unionName: 'اتحاد الطلبة النموذجي',
      unionCode: 'STD-U',
      institutionLabel: 'مؤسسة تعليمية مستقلة',
      universityLabel: 'الجامعة الوطنية',
      primaryColorHex: '#064E3B',
      secondaryColorHex: '#10B981',
      departments: ['القسم الإداري', 'القسم التطبيقي'],
      safetyValveDays: 21,
      enabledModuleIds: ['membership_cards', 'initiatives_engine', 'rbac_safety_valve'],
      customNotes: 'خطة تأسيس مرنة',
    },
    nowIso: '2026-11-30T12:00:00.000Z',
  });

  assert.equal(data.isCustomizedBlueprint, true);
  assert.equal(data.unionCode, 'STD-U');
  assert.equal(data.visualIdentity.slots[1].hex, '#064E3B');
  assert.equal(data.visualIdentity.slots[2].hex, '#10B981');
  assert.equal(data.safetyValve.inactivityDaysThreshold, 21);
  assert.equal(data.modules.filter((m) => m.enabled).length, 3);

  const json = JSON.parse(formatUnionPlanJson(data));
  assert.equal(json.schemaVersion, '3.0-foundational');
  assert.equal(json.identity.unionCode, 'STD-U');
  assert.equal(json.visualIdentityArchitecture.colors[1].hex, '#064E3B');
  assert.equal(json.visualIdentityArchitecture.colors[2].hex, '#10B981');
});
