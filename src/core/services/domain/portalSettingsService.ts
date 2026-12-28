/**
 * الأساس المشترك · خدمات المجالات التخصصية
 * أبرز الصادرات: updateMembershipRegistrationStatus، updateUnionDepartments، updateUnionTermSettings، updateUnionPublicMetricsConfig، updateUnionBrandIdentity
 */
import { auth, handleFirestoreError, OperationType } from '../../../lib/firebase';
import type {
  BrandIdentityConfig,
  HomeCustomizationConfig,
  PublicMetricsConfig,
} from '../../../types/itsu';
import {
  sanitizeBrandIdentityConfig,
  sanitizeHomeCustomizationConfig,
} from '../../../utils/portal/homeConfig';
import { sanitizePublicMetricsConfig } from '../../../utils/portal/unionSettings';
import { recordAuditLog, writeUnionSettingsNormalized } from '../serviceHelpers';

export async function updateMembershipRegistrationStatus(params: {
  isOpen: boolean;
  closedReason?: string;
  updatedByUid: string;
}): Promise<void> {
  const activeUser = auth.currentUser;
  if (!activeUser) {
    throw new Error('انتهت جلسة الدخول؛ يرجى إعادة تسجيل الدخول والمحاولة مرة أخرى.');
  }
  const actorUid = activeUser.uid;
  const closedReason = (params.closedReason ?? '').trim().slice(0, 300);
  try {
    await writeUnionSettingsNormalized({
      actorUid,
      actorEmail: activeUser.email,
      patch: {
        membershipRegistrationOpen: params.isOpen,
        membershipClosedReason: closedReason,
      },
      scopedFields: {
        membershipRegistrationOpen: params.isOpen,
        membershipClosedReason: closedReason,
      },
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'union_settings/general');
  }
}

export async function updateUnionDepartments(params: {
  departments: string[];
  updatedByUid: string;
}): Promise<void> {
  const activeUser = auth.currentUser;
  if (!activeUser) {
    throw new Error('انتهت جلسة الدخول؛ يرجى إعادة تسجيل الدخول والمحاولة مرة أخرى.');
  }
  const actorUid = activeUser.uid;
  const cleaned = params.departments
    .map((d) => d.trim())
    .filter((d) => d.length >= 2 && d.length <= 80)
    .slice(0, 30);
  if (cleaned.length === 0) {
    throw new Error('يجب أن تحتوي الكلية على قسم علمي واحد على الأقل.');
  }
  try {
    await writeUnionSettingsNormalized({
      actorUid,
      actorEmail: activeUser.email,
      patch: { departments: cleaned },
      scopedFields: { departments: cleaned },
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'union_settings/general');
  }
}

export async function updateUnionTermSettings(params: {
  activeTermLabel: string;
  availableTerms: string[];
  updatedByUid: string;
}): Promise<void> {
  const activeUser = auth.currentUser;
  if (!activeUser) {
    throw new Error('انتهت جلسة الدخول؛ يرجى إعادة تسجيل الدخول والمحاولة مرة أخرى.');
  }
  const actorUid = activeUser.uid;
  const cleanActive = params.activeTermLabel.trim().slice(0, 40);
  const cleanTerms = Array.from(
    new Set(
      [cleanActive, ...params.availableTerms]
        .map((t) => t.trim().slice(0, 40))
        .filter((t) => t.length >= 2)
    )
  ).slice(0, 20);
  if (!cleanActive || cleanTerms.length === 0) {
    throw new Error('يرجى إدخال اسم فصل دراسي صالح.');
  }
  try {
    await writeUnionSettingsNormalized({
      actorUid,
      actorEmail: activeUser.email,
      patch: {
        activeTermLabel: cleanActive,
        availableTerms: cleanTerms,
      },
      scopedFields: {
        activeTermLabel: cleanActive,
        availableTerms: cleanTerms,
      },
    });
    await recordAuditLog({
      action: 'تحديث الفصل الدراسي النشط',
      actorUid,
      targetLabel: cleanActive,
      details: `الفصول المتاحة: ${cleanTerms.join('، ')}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'union_settings/general');
  }
}

export async function updateUnionPublicMetricsConfig(params: {
  config: PublicMetricsConfig;
  updatedByUid: string;
}): Promise<void> {
  const activeUser = auth.currentUser;
  if (!activeUser) {
    throw new Error('انتهت جلسة الدخول؛ يرجى إعادة تسجيل الدخول والمحاولة مرة أخرى.');
  }
  const actorUid = activeUser.uid;
  const cleanConfig = sanitizePublicMetricsConfig(params.config);

  try {
    await writeUnionSettingsNormalized({
      actorUid,
      actorEmail: activeUser.email,
      patch: { publicMetricsConfig: cleanConfig },
      scopedFields: { publicMetricsConfig: cleanConfig },
    });
    await recordAuditLog({
      action: 'تحديث إعدادات عرض المؤشرات العامة',
      actorUid,
      targetLabel: cleanConfig.mode,
      details: cleanConfig.headline ?? undefined,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'union_settings/general');
  }
}

export async function updateUnionBrandIdentity(params: {
  brandIdentity: BrandIdentityConfig;
  updatedByUid: string;
}): Promise<void> {
  const activeUser = auth.currentUser;
  if (!activeUser) {
    throw new Error('انتهت جلسة الدخول؛ يرجى إعادة تسجيل الدخول والمحاولة مرة أخرى.');
  }
  const actorUid = activeUser.uid;
  const cleanBrand = sanitizeBrandIdentityConfig(params.brandIdentity);

  try {
    await writeUnionSettingsNormalized({
      actorUid,
      actorEmail: activeUser.email,
      patch: { brandIdentity: cleanBrand },
      scopedFields: { brandIdentity: cleanBrand },
    });
    await recordAuditLog({
      action: 'اعتماد وتحديث الهوية البصرية والمؤسسية للاتحاد',
      actorUid,
      targetLabel: `${cleanBrand.unionName} (${cleanBrand.unionCode})`,
      details: `${cleanBrand.neutralColorHex} / ${cleanBrand.primaryColorHex} / ${cleanBrand.secondaryColorHex}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'union_settings/general');
  }
}

export async function updateHomeCustomizationSettings(params: {
  homeConfig: HomeCustomizationConfig;
  brandIdentity?: BrandIdentityConfig;
  updatedByUid: string;
}): Promise<void> {
  const activeUser = auth.currentUser;
  if (!activeUser) {
    throw new Error('انتهت جلسة الدخول؛ يرجى إعادة تسجيل الدخول والمحاولة مرة أخرى.');
  }
  const actorUid = activeUser.uid;
  const cleanHome = sanitizeHomeCustomizationConfig(params.homeConfig);
  const cleanBrand = params.brandIdentity
    ? sanitizeBrandIdentityConfig(params.brandIdentity)
    : undefined;

  try {
    await writeUnionSettingsNormalized({
      actorUid,
      actorEmail: activeUser.email,
      patch: {
        homeConfig: cleanHome,
        ...(cleanBrand ? { brandIdentity: cleanBrand } : {}),
      },
      scopedFields: {
        homeConfig: cleanHome,
        ...(cleanBrand ? { brandIdentity: cleanBrand } : {}),
      },
    });
    await recordAuditLog({
      action: 'تحديث وتخصيص محتوى وتخطيط الواجهة الرئيسية',
      actorUid,
      targetLabel: 'unified_theme',
      details: cleanHome.heroTitle || cleanBrand?.unionName || 'الواجهة الرئيسية',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'union_settings/general');
  }
}
