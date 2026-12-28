/**
 * المنطق المساعد · الصلاحيات والأمان والوصول
 * أبرز الصادرات: DEFAULT_DEPARTMENTS، DEPARTMENTS، resolveDepartments، validateDepartmentName، isParticipantPassActive
 */
import type {
  DepartmentName,
  Initiative,
  InitiativeApplication,
  InitiativeFormField,
  NotificationItem,
  ReplacementPhotoChoice,
  UnionSettings,
  UserProfile,
} from '../../types/itsu';

export const DEFAULT_DEPARTMENTS: DepartmentName[] = [
  'الاتجاه العام',
  'الشبكات',
  'الذكاء الاصطناعي',
  'نظم المعلومات',
];

const LEGACY_FIVE_DEPARTMENTS_SET = new Set([
  'علوم الحاسوب',
  'هندسة البرمجيات',
  'نظم المعلومات',
  'الشبكات والأمن السيبراني',
  'الذكاء الاصطناعي',
]);

export const DEPARTMENTS: DepartmentName[] = DEFAULT_DEPARTMENTS;

export function resolveDepartments(
  settings?: Pick<UnionSettings, 'departments'> | null
): string[] {
  const raw = settings?.departments;
  if (!Array.isArray(raw) || raw.length === 0) {
    return DEFAULT_DEPARTMENTS;
  }
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const cleaned = item.trim();
    if (cleaned.length < 2 || cleaned.length > 80) continue;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(cleaned);
    }
  }
  if (
    unique.length === LEGACY_FIVE_DEPARTMENTS_SET.size &&
    unique.every((item) => LEGACY_FIVE_DEPARTMENTS_SET.has(item))
  ) {
    return DEFAULT_DEPARTMENTS;
  }
  return unique.length > 0 ? unique : DEFAULT_DEPARTMENTS;
}

export function validateDepartmentName(
  name: string,
  existingDepartments: string[],
  ignoreIndex?: number
): string | null {
  const cleaned = name.trim();
  if (cleaned.length < 2 || cleaned.length > 80) {
    return 'اسم القسم العلمي أو التخصص يجب أن يكون بين حرفين و80 حرفاً.';
  }
  const lower = cleaned.toLowerCase();
  const duplicate = existingDepartments.some(
    (item, idx) => idx !== ignoreIndex && item.trim().toLowerCase() === lower
  );
  if (duplicate) {
    return 'هذا القسم أو التخصص مضاف مسبقاً في القائمة.';
  }
  return null;
}

export function isParticipantPassActive(
  application: InitiativeApplication | null | undefined,
  initiative: Initiative | null | undefined
): boolean {
  if (!application || !initiative) {
    return false;
  }
  return application.status === 'active' && initiative.status !== 'ended';
}

export function getActiveParticipantInitiativeIds(
  applications: InitiativeApplication[],
  initiatives: Initiative[]
): string[] {
  const byId = new Map(initiatives.map((i) => [i.id, i]));
  const ids: string[] = [];
  for (const app of applications) {
    const init = byId.get(app.initiativeId);
    if (isParticipantPassActive(app, init)) {
      ids.push(app.initiativeId);
    }
  }
  return ids;
}

export function filterVisibleNotifications(params: {
  notifications: NotificationItem[];
  isApprovedMember: boolean;
  isCouncilMember: boolean;
  activeParticipantInitiativeIds: string[];
  userUid?: string | null;
  isExecutiveAdmin?: boolean;
  userCommitteeId?: string | null;
  userCommitteeName?: string | null;
  rsvpEventIds?: string[];
}): NotificationItem[] {
  const activeInitSet = new Set(params.activeParticipantInitiativeIds);
  const rsvpEventSet = new Set(params.rsvpEventIds ?? []);
  return params.notifications.filter((n) => {
    if (n.targetAudience === 'all_students') {
      return true;
    }
    if (n.targetAudience === 'members_only') {
      return params.isApprovedMember;
    }
    if (n.targetAudience === 'council_only') {
      return params.isApprovedMember && params.isCouncilMember;
    }
    if (n.targetAudience === 'initiative_participants') {
      if (params.isApprovedMember && params.isCouncilMember) {
        return true;
      }
      return Boolean(n.initiativeId && activeInitSet.has(n.initiativeId));
    }
    if (n.targetAudience === 'committee_members') {
      if (params.isExecutiveAdmin || (params.userUid && n.authorUid === params.userUid)) {
        return true;
      }
      if (!params.isApprovedMember) {
        return false;
      }
      const idMatch = Boolean(
        n.committeeId && params.userCommitteeId && n.committeeId === params.userCommitteeId
      );
      const nameMatch = Boolean(
        n.committeeName &&
          params.userCommitteeName &&
          n.committeeName.trim() === params.userCommitteeName.trim()
      );
      return idMatch || nameMatch;
    }
    if (n.targetAudience === 'event_attendees') {
      if (params.isExecutiveAdmin || (params.userUid && n.authorUid === params.userUid)) {
        return true;
      }
      if (n.eventId && rsvpEventSet.has(n.eventId)) {
        return true;
      }
      return Boolean(
        params.isApprovedMember &&
          params.isCouncilMember &&
          n.committeeId &&
          params.userCommitteeId === n.committeeId
      );
    }
    if (n.targetAudience === 'user_direct') {
      return Boolean(params.userUid && n.targetUid === params.userUid);
    }
    return false;
  });
}

export function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}

export function validateUsernameInput(username: string): string | null {
  const normalized = normalizeUsername(username);
  if (normalized.length < 3 || normalized.length > 24 || !/^[a-z0-9_\-]+$/.test(normalized)) {
    return 'اسم المستخدم يجب أن يكون من 3 إلى 24 خانة (أحرف إنجليزية صغيرة، أرقام، _ أو - فقط).';
  }
  return null;
}

export function validateMembershipInput(input: {
  fullName: string;
  studentId: string;
  department: string;
  semester: string;
  phone?: string;
  allowedDepartments?: string[];
}): string | null {
  const name = input.fullName.trim();
  const sid = input.studentId.trim();
  const sem = input.semester.trim();
  const dept = input.department.trim();
  const validDepts =
    input.allowedDepartments && input.allowedDepartments.length > 0
      ? input.allowedDepartments
      : DEFAULT_DEPARTMENTS;
  if (name.length < 2 || name.length > 120) {
    return 'يرجى إدخال الاسم الكامل (من 2 إلى 120 حرفاً).';
  }
  if (sid.length < 4 || sid.length > 24 || !/^[a-zA-Z0-9\-]+$/.test(sid)) {
    return 'يرجى إدخال رقم قيد جامعي صحيح (4 إلى 24 حرفاً/رقماً).';
  }
  if (dept.length < 2 || dept.length > 80 || !validDepts.includes(dept)) {
    return 'يرجى اختيار القسم العلمي من القائمة المعتمدة.';
  }
  if (sem.length < 1 || sem.length > 40) {
    return 'يرجى تحديد الفصل الدراسي.';
  }
  if (input.phone && input.phone.trim().length > 30) {
    return 'رقم الهاتف يجب ألا يتجاوز 30 خانة.';
  }
  return null;
}

export function validateMembershipRegistrationWithCredentials(input: {
  fullName: string;
  email: string;
  username: string;
  password?: string;
  confirmPassword?: string;
  requiresCredentials: boolean;
  studentId: string;
  department: string;
  semester: string;
  phone?: string;
  allowedDepartments?: string[];
}): string | null {
  const baseErr = validateMembershipInput(input);
  if (baseErr) {
    return baseErr;
  }
  const email = input.email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
    return 'يرجى إدخال بريد إلكتروني جامعي أو شخصي صالح.';
  }
  const cleanedUsername = input.username.trim();
  if (input.requiresCredentials || cleanedUsername.length > 0) {
    const usernameErr = validateUsernameInput(cleanedUsername);
    if (usernameErr) {
      return usernameErr;
    }
  }
  if (input.requiresCredentials) {
    const pass = input.password ?? '';
    const confirm = input.confirmPassword ?? '';
    if (pass.length < 6 || pass.length > 64) {
      return 'الرمز السري (كلمة المرور) يجب أن يكون 6 خانات على الأقل.';
    }
    if (pass !== confirm) {
      return 'تأكيد الرمز السري غير مطابق للرمز المدخل.';
    }
  }
  return null;
}

export function isValidStoredImageValue(value: string): boolean {
  if (/^https:\/\/\S+$/i.test(value) && value.length <= 1024) {
    return true;
  }
  return /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value) && value.length <= 400000;
}

export function validatePersonalPhotoDataUrl(dataUrl: string): string | null {
  if (/^https:\/\/\S+$/i.test(dataUrl)) {
    if (dataUrl.length > 1024) {
      return 'رابط الصورة الشخصية يتجاوز الطول المسموح.';
    }
    return null;
  }
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(dataUrl)) {
    return 'يرجى اختيار صورة شخصية صالحة بصيغة JPEG أو PNG أو WebP.';
  }
  if (dataUrl.length > 400000) {
    return 'حجم الصورة الشخصية بعد الضغط يتجاوز الحد المسموح (300 كيلوبايت).';
  }
  return null;
}

export function validateProfileChangeRequestInput(input: {
  current: Pick<
    UserProfile,
    'fullName' | 'studentId' | 'department' | 'semester' | 'phone'
  >;
  proposedFullName: string;
  proposedStudentId: string;
  proposedDepartment: DepartmentName;
  proposedSemester: string;
  proposedPhone: string;
  reason: string;
  allowedDepartments?: string[];
}): string | null {
  const baseErr = validateMembershipInput({
    fullName: input.proposedFullName,
    studentId: input.proposedStudentId,
    department: input.proposedDepartment,
    semester: input.proposedSemester,
    phone: input.proposedPhone,
    allowedDepartments: input.allowedDepartments,
  });
  if (baseErr) {
    return baseErr;
  }
  const changed =
    input.proposedFullName.trim() !== input.current.fullName.trim() ||
    input.proposedStudentId.trim() !== input.current.studentId.trim() ||
    input.proposedDepartment !== input.current.department ||
    input.proposedSemester.trim() !== input.current.semester.trim() ||
    input.proposedPhone.trim() !== (input.current.phone ?? '').trim();

  if (!changed) {
    return 'يرجى تعديل حقل واحد على الأقل قبل إرسال طلب التعديل.';
  }
  const reason = input.reason.trim();
  if (reason.length < 5 || reason.length > 400) {
    return 'يرجى كتابة سبب واضح لطلب تعديل البيانات (من 5 إلى 400 حرف).';
  }
  return null;
}

export function validateLostCardRequestInput(input: {
  reason: string;
  photoChoice: ReplacementPhotoChoice;
  newPhotoDataUrl?: string;
  hasExistingPhoto: boolean;
}): string | null {
  const reason = input.reason.trim();
  if (reason.length < 5 || reason.length > 400) {
    return 'يرجى توضيح سبب طلب البطاقة البديلة أو الجديدة (من 5 إلى 400 حرف).';
  }
  if (input.photoChoice === 'keep_existing' && !input.hasExistingPhoto) {
    return 'لا توجد صورة شخصية قديمة محفوظة؛ يرجى اختيار رفع صورة شخصية جديدة.';
  }
  if (input.photoChoice === 'new_photo') {
    if (!input.newPhotoDataUrl) {
      return 'يرجى رفع الصورة الشخصية الجديدة لإدراجها في البطاقة.';
    }
    const photoErr = validatePersonalPhotoDataUrl(input.newPhotoDataUrl);
    if (photoErr) {
      return photoErr;
    }
  }
  return null;
}

export function validateTaskInput(input: {
  title: string;
  committeeId: string;
  assigneeName: string;
  dueDate: string;
}): string | null {
  if (input.title.trim().length < 3 || input.title.trim().length > 160) {
    return 'عنوان المهمة يجب أن يكون بين 3 و160 حرفاً.';
  }
  if (!input.committeeId.trim()) {
    return 'يرجى تحديد اللجنة المسؤولة.';
  }
  if (input.assigneeName.trim().length < 2) {
    return 'يرجى تحديد العضو المكلف بالتنفيذ.';
  }
  if (input.dueDate.trim().length < 3 || input.dueDate.trim().length > 40) {
    return 'يرجى تحديد تاريخ التسليم / الموعد النهائي.';
  }
  return null;
}

export function validateNotificationInput(input: {
  title: string;
  body: string;
}): string | null {
  if (input.title.trim().length < 3 || input.title.trim().length > 140) {
    return 'عنوان التنبيه يجب أن يكون بين 3 و140 حرفاً.';
  }
  if (input.body.trim().length < 5 || input.body.trim().length > 600) {
    return 'نص التنبيه يجب أن يكون بين 5 و600 حرف.';
  }
  return null;
}

export function validateCommitteeInput(input: {
  name: string;
  englishName: string;
  headName: string;
  description: string;
  plannedGoal: number;
}): string | null {
  if (input.name.trim().length < 2 || input.name.trim().length > 100) {
    return 'اسم اللجنة يجب أن يكون بين 2 و100 حرف.';
  }
  if (input.englishName.trim().length < 2 || input.englishName.trim().length > 100) {
    return 'الاسم الإنجليزي المختصر مطلوب (من 2 إلى 100 حرف).';
  }
  if (input.headName.trim().length < 2 || input.headName.trim().length > 100) {
    return 'اسم رئيس اللجنة مطلوب.';
  }
  if (input.description.trim().length < 5 || input.description.trim().length > 500) {
    return 'وصف مهام اللجنة يجب أن يكون بين 5 و500 حرف.';
  }
  if (!Number.isFinite(input.plannedGoal) || input.plannedGoal < 1 || input.plannedGoal > 1000) {
    return 'الهدف المخطط يجب أن يكون رقماً بين 1 و1000.';
  }
  return null;
}

export function validateMediaPhotoInput(input: {
  title: string;
  projectTag: string;
  caption: string;
  imageDataUrl: string;
}): string | null {
  if (input.title.trim().length < 3 || input.title.trim().length > 120) {
    return 'عنوان الصورة أو المشروع يجب أن يكون بين 3 و120 حرفاً.';
  }
  if (input.projectTag.trim().length < 2 || input.projectTag.trim().length > 60) {
    return 'يرجى تحديد تصنيف المشروع أو الفعالية.';
  }
  if (input.caption.trim().length < 5 || input.caption.trim().length > 300) {
    return 'وصف الصورة يجب أن يكون بين 5 و300 حرف.';
  }
  if (/^https:\/\/\S+$/i.test(input.imageDataUrl)) {
    if (input.imageDataUrl.length > 1024) {
      return 'رابط الصورة يتجاوز الطول المسموح.';
    }
    return null;
  }
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(input.imageDataUrl)) {
    return 'يرجى رفع صورة صالحة بصيغة JPEG أو PNG أو WebP.';
  }
  if (input.imageDataUrl.length > 400000) {
    return 'حجم الصورة بعد الضغط يتجاوز الحد المسموح (300 كيلوبايت).';
  }
  return null;
}

export function validateInitiativeInput(input: {
  title: string;
  description: string;
  dateLabel: string;
  location: string;
  capacity: number;
  formFields: InitiativeFormField[];
}): string | null {
  if (input.title.trim().length < 3 || input.title.trim().length > 140) {
    return 'عنوان المبادرة أو الدورة يجب أن يكون بين 3 و140 حرفاً.';
  }
  if (input.description.trim().length < 10 || input.description.trim().length > 1200) {
    return 'وصف المبادرة يجب أن يكون بين 10 و1200 حرف.';
  }
  if (input.dateLabel.trim().length < 3 || input.dateLabel.trim().length > 60) {
    return 'يرجى تحديد الموعد أو الفترة الزمنية للمبادرة.';
  }
  if (input.location.trim().length < 2 || input.location.trim().length > 120) {
    return 'يرجى تحديد مكان الانعقاد أو المعمل.';
  }
  if (!Number.isFinite(input.capacity) || input.capacity < 1 || input.capacity > 2000) {
    return 'السعة الاستيعابية يجب أن تكون بين 1 و2000 مشارك.';
  }
  if (!Array.isArray(input.formFields) || input.formFields.length < 1 || input.formFields.length > 10) {
    return 'يجب إضافة حقل واحد على الأقل وبحد أقصى 10 حقول في استمارة المبادرة.';
  }
  for (const field of input.formFields) {
    if (!field.id.trim() || !/^[a-zA-Z0-9_]+$/.test(field.id.trim())) {
      return 'معرّف أحد حقول الاستمارة غير صالح.';
    }
    if (field.label.trim().length < 2 || field.label.trim().length > 80) {
      return 'عنوان كل حقل في الاستمارة يجب أن يكون بين 2 و80 حرفاً.';
    }
    if (field.type === 'select' && (!field.options || field.options.length < 2)) {
      return `حقل الاختيار «${field.label}» يجب أن يحتوي على خيارين على الأقل.`;
    }
  }
  return null;
}

export function normalizeStudentId(studentId: string): string {
  return studentId
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9\-_]/g, '');
}

export function validateFourPartName(fullName: string): string | null {
  const cleaned = fullName.trim().replace(/\s+/g, ' ');
  if (cleaned.length < 8 || cleaned.length > 120) {
    return 'يرجى إدخال الاسم الرباعي كاملاً (من 8 إلى 120 حرفاً).';
  }
  const parts = cleaned.split(' ').filter((p) => p.length >= 2);
  if (parts.length < 4) {
    return 'يرجى كتابة الاسم الرباعي كاملاً (4 مقاطع اسم على الأقل).';
  }
  return null;
}

export function validatePhoneNumber(phone: string): string | null {
  const cleaned = phone.trim();
  const digitsOnly = cleaned.replace(/\D/g, '');
  if (digitsOnly.length < 7 || cleaned.length > 25 || !/^[0-9+\-\s()]+$/.test(cleaned)) {
    return 'يرجى إدخال رقم هاتف صحيح للتواصل (7 أرقام على الأقل).';
  }
  return null;
}

export function validateInitiativeApplicationInput(
  input: {
    applicantName: string;
    studentId: string;
    phone: string;
    applicantEmail?: string;
    department?: string;
    responses: Record<string, string>;
    allowedDepartments?: string[];
  },
  initiative: Initiative
): string | null {
  if (initiative.status !== 'open') {
    return initiative.status === 'ended'
      ? 'انتهت هذه المبادرة وأُغلق التسجيل بها.'
      : 'باب التسجيل لهذه المبادرة مغلق حالياً.';
  }
  const nameErr = validateFourPartName(input.applicantName);
  if (nameErr) {
    return nameErr;
  }
  const sid = input.studentId.trim();
  if (sid.length < 4 || sid.length > 24 || !/^[a-zA-Z0-9\-]+$/.test(sid)) {
    return 'يرجى إدخال رقم قيد جامعي / أكاديمي صحيح (4 إلى 24 خانة).';
  }
  const phoneErr = validatePhoneNumber(input.phone);
  if (phoneErr) {
    return phoneErr;
  }

  const email = (input.applicantEmail ?? '').trim();
  if (email.length > 0 && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160)) {
    return 'البريد الإلكتروني الاختياري المدخل غير صالح.';
  }

  const dept = (input.department ?? '').trim();
  if (dept.length > 0) {
    const validDepts =
      input.allowedDepartments && input.allowedDepartments.length > 0
        ? input.allowedDepartments
        : DEFAULT_DEPARTMENTS;
    if (dept.length < 2 || dept.length > 80 || !validDepts.includes(dept)) {
      return 'يرجى اختيار القسم العلمي من القائمة المعتمدة.';
    }
  }

  for (const field of initiative.formFields) {
    const val = (input.responses[field.id] ?? '').trim();
    if (field.required && !val) {
      return `يرجى تعبئة الحقل المطلوب: ${field.label}`;
    }
    if (val.length > 500) {
      return `النص المدخل في حقل «${field.label}» يتجاوز 500 حرف.`;
    }
    if (val && field.type === 'select' && field.options && !field.options.includes(val)) {
      return `يرجى اختيار قيمة معتمدة لحقل «${field.label}».`;
    }
    if (val && field.type === 'number' && !/^-?\d+(\.\d+)?$/.test(val)) {
      return `الحقل «${field.label}» يتطلب قيمة رقمية صحيحة.`;
    }
  }
  return null;
}

export function validateTaskCommentInput(body: string): string | null {
  const cleaned = body.trim();
  if (cleaned.length < 2 || cleaned.length > 800) {
    return 'نص التعليق أو التحديث يجب أن يكون بين حرفين و800 حرف.';
  }
  return null;
}

export function validateDeliverableInput(input: {
  deliverableUrl?: string;
  deliverableNote?: string;
}): string | null {
  const url = (input.deliverableUrl ?? '').trim();
  const note = (input.deliverableNote ?? '').trim();
  if (!url && !note) {
    return 'يرجى إدخال رابط المخرج أو ملاحظة التسليم على الأقل.';
  }
  if (url && (!/^https?:\/\/\S+$/i.test(url) || url.length > 400)) {
    return 'رابط المخرج يجب أن يبدأ بـ http:// أو https:// ولا يتجاوز 400 حرف.';
  }
  if (note.length > 500) {
    return 'ملاحظة التسليم يجب ألا تتجاوز 500 حرف.';
  }
  return null;
}

export function validateNewsPostInput(input: {
  title: string;
  summary: string;
  body: string;
  committeeId: string;
}): string | null {
  if (input.title.trim().length < 4 || input.title.trim().length > 160) {
    return 'عنوان الخبر أو البيان يجب أن يكون بين 4 و160 حرفاً.';
  }
  if (input.summary.trim().length < 10 || input.summary.trim().length > 320) {
    return 'ملخص الخبر يجب أن يكون بين 10 و320 حرفاً.';
  }
  if (input.body.trim().length < 15 || input.body.trim().length > 3500) {
    return 'نص البيان أو الخبر يجب أن يكون بين 15 و3500 حرف.';
  }
  if (!input.committeeId.trim()) {
    return 'يرجى تحديد اللجنة أو الجهة المصدرة للبيان.';
  }
  return null;
}

export function validateSupportMessageInput(body: string): string | null {
  const cleaned = body.trim();
  if (cleaned.length < 3 || cleaned.length > 1200) {
    return 'نص الرسالة يجب أن يكون بين 3 و1200 حرف.';
  }
  return null;
}

export const DEFAULT_TERM_LABELS = ['خريف 2026', 'ربيع 2026', 'صيف 2026'];

export function resolveAvailableTerms(
  settings?: Pick<UnionSettings, 'activeTermLabel' | 'availableTerms'> | null
): string[] {
  const raw = Array.isArray(settings?.availableTerms) ? settings.availableTerms : [];
  const active = settings?.activeTermLabel?.trim();
  const list = [...raw, ...(active ? [active] : []), ...DEFAULT_TERM_LABELS];
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const item of list) {
    if (typeof item !== 'string') continue;
    const cleaned = item.trim();
    if (cleaned.length < 2 || cleaned.length > 40) continue;
    if (!seen.has(cleaned)) {
      seen.add(cleaned);
      unique.push(cleaned);
    }
  }
  return unique;
}

export const VOLUNTEER_PROGRESSION_STEPS: {
  step: string;
  title: string;
  description: string;
}[] = [
  {
    step: '01',
    title: 'طالب مستكشف ومستفيد من الخدمات',
    description:
      'يستعرض الفعاليات والأخبار والبيانات الرسمية، ويحضر الورش والندوات، ويستخدم صندوق الشكاوى السري بخصوصية تامة.',
  },
  {
    step: '02',
    title: 'مشارك نشط في المبادرات التطوعية والتدريبية',
    description:
      'يسجل برقم قيده الأكاديمي دون الحاجة لعضوية مسبقة، ويحصل على بطاقة مشارك QR ويراكم خبرة عملية داخل لجان الأنشطة.',
  },
  {
    step: '03',
    title: 'عضو منتسب ومعتمد في لجنة متخصصة',
    description:
      'يتقدم بطلب الانتساب عبر البوابة مع تحديد اللجنة الأقرب لمهاراته، وبعد الاعتماد يستلم البطاقة الرسمية وتُفتح له تنبيهات الأعضاء.',
  },
  {
    step: '04',
    title: 'عضو فاعل ومنسق مهام إدارية',
    description:
      'بناءً على الالتزام التطوعي وكفاءة تنفيذ التكليفات في اللجان، يُكلّف إدارياً بمهام تنسيقية أو قيادة فرق العمل المؤقتة لخدمة طلبة الكلية.',
  },
];

export const UNION_BYLAWS_ITEMS: { title: string; details: string }[] = [
  {
    title: '1. رسالة الاتحاد ودوره في خدمة طلبة الكلية',
    details:
      'يعمل اتحاد طلبة كلية تقنية المعلومات على تمثيل الطلبة أكاديمياً وطلابياً، وتسهيل التواصل مع الأقسام العلمية، وتنظيم الأنشطة والدورات التقنية المصاحبة للدراسة.',
  },
  {
    title: '2. شروط الأهلية والانتساب التطوعي للاتحاد',
    details:
      'يُفتح الانتساب لجميع طلبة كلية تقنية المعلومات المقيدين نظامياً من خلال تعبئة استمارة العضوية بالرقم الجامعي واختيار اللجنة الأقرب لاهتماماتهم ومهاراتهم.',
  },
  {
    title: '3. مسار التطوع والعمل داخل اللجان الطلابية',
    details:
      'تتيح اللجان الطلابية مساحة تطوعية منظمة للتدريب العملي، تنظيم المسابقات، التغطية الإعلامية، والمبادرات التقنية وفق ميثاق التعاون والالتزام الأخلاقي.',
  },
  {
    title: '4. حقوق وواجبات العضو والبطاقة الرقمية',
    details:
      'يحصل العضو المعتمد على البطاقة الرقمية الرسمية برمز QR موثّق، ويحق له المشاركة الفاعلة في البرامج واللجان مع إمكانية تحديث بياناته أو طلب بدل فاقد عند الحاجة.',
  },
  {
    title: '5. المشاركة غير المشروطة في المبادرات والدورات',
    details:
      'يمكن لكل طالب في الكلية التقديم والمشاركة في الدورات والمعسكرات والمبادرات المتاحة برقم قيده الجامعي مباشرة دون اشتراط امتلاك عضوية مسبقة في الاتحاد.',
  },
  {
    title: '6. سرية الشكاوى وحماية خصوصية الطلبة',
    details:
      'تُرفع الشكاوى والمقترحات عبر قناتين معزولتين لوحدتي شؤون الطلاب وشؤون الطالبات برقم متابعة ورمز تحقق سري، مع التزام كامل بعدم كشف هوية مقدم البلاغ.',
  },
  {
    title: '7. دعم المسارات والأقسام العلمية الأربعة بالكلية',
    details:
      'يساند الاتحاد طلبة الاتجاه العام، الشبكات، الذكاء الاصطناعي، ونظم المعلومات عبر ورش التهيئة التخصصية ومجموعات المراجعة ومبادرات مشاريع التخرج.',
  },
];
