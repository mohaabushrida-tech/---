import { Camera, CheckCircle2, Edit3, FileWarning, Lock, UserCheck } from 'lucide-react';
import type { ChangeEvent, FormEvent } from 'react';
import type {
  DepartmentName,
  LostCardRequest,
  ProfileChangeRequest,
  ReplacementPhotoChoice,
  UserProfile,
} from '../../types/itsu';
import type { PhotoAspectAssessment } from '../../utils/committeeIdentity';

export type ApprovedMemberTab = 'profile' | 'change_request' | 'lost_card';

interface ApprovedMemberWorkspaceProps {
  userProfile: UserProfile;
  departments: string[];
  memberTab: ApprovedMemberTab;
  setMemberTab: (tab: ApprovedMemberTab) => void;
  onSyncChangeRequestDefaults: (profile: UserProfile) => void;
  onPrepareLostCardTab: () => void;
  photoPreview: string;
  photoAspectNote: PhotoAspectAssessment | null;
  photoError: string | null;
  photoSuccess: string | null;
  uploadingPhoto: boolean;
  onPhotoFileSelect: (e: ChangeEvent<HTMLInputElement>, target: 'initial' | 'lost_card') => void;
  onSaveInitialPhoto: (e: FormEvent) => void;
  pcrFullName: string;
  setPcrFullName: (v: string) => void;
  pcrStudentId: string;
  setPcrStudentId: (v: string) => void;
  pcrDepartment: DepartmentName;
  setPcrDepartment: (v: DepartmentName) => void;
  pcrSemester: string;
  setPcrSemester: (v: string) => void;
  pcrPhone: string;
  setPcrPhone: (v: string) => void;
  pcrReason: string;
  setPcrReason: (v: string) => void;
  pcrError: string | null;
  pcrSuccess: string | null;
  profileChangeRequests: ProfileChangeRequest[];
  onSubmitProfileChange: (e: FormEvent) => void;
  lostReason: string;
  setLostReason: (v: string) => void;
  photoChoice: ReplacementPhotoChoice;
  setPhotoChoice: (v: ReplacementPhotoChoice) => void;
  lostNewPhoto: string;
  lostPhotoAspectNote: PhotoAspectAssessment | null;
  lostError: string | null;
  lostSuccess: string | null;
  lostCardRequests: LostCardRequest[];
  onSubmitLostCard: (e: FormEvent) => void;
  submitting: boolean;
}

export function ApprovedMemberWorkspace({
  userProfile,
  departments,
  memberTab,
  setMemberTab,
  onSyncChangeRequestDefaults,
  onPrepareLostCardTab,
  photoPreview,
  photoAspectNote,
  photoError,
  photoSuccess,
  uploadingPhoto,
  onPhotoFileSelect,
  onSaveInitialPhoto,
  pcrFullName,
  setPcrFullName,
  pcrStudentId,
  setPcrStudentId,
  pcrDepartment,
  setPcrDepartment,
  pcrSemester,
  setPcrSemester,
  pcrPhone,
  setPcrPhone,
  pcrReason,
  setPcrReason,
  pcrError,
  pcrSuccess,
  profileChangeRequests,
  onSubmitProfileChange,
  lostReason,
  setLostReason,
  photoChoice,
  setPhotoChoice,
  lostNewPhoto,
  lostPhotoAspectNote,
  lostError,
  lostSuccess,
  lostCardRequests,
  onSubmitLostCard,
  submitting,
}: ApprovedMemberWorkspaceProps) {
  return (
    <div className="space-y-6">
      <div className="border-b border-[#E2E8F0] flex items-center gap-5 overflow-x-auto itsu-hide-scrollbar snap-x snap-mandatory">
        <button
          type="button"
          onClick={() => setMemberTab('profile')}
          className={`min-h-[44px] inline-flex items-center gap-1.5 py-2.5 text-xs font-semibold border-b-2 whitespace-nowrap snap-start ${
            memberTab === 'profile'
              ? 'border-[#0284C7] text-[#0F172A]'
              : 'border-transparent text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
          <span>بياناتي والصورة الشخصية</span>
        </button>
        <button
          type="button"
          onClick={() => {
            onSyncChangeRequestDefaults(userProfile);
            setMemberTab('change_request');
          }}
          className={`min-h-[44px] inline-flex items-center gap-1.5 py-2.5 text-xs font-semibold border-b-2 whitespace-nowrap snap-start ${
            memberTab === 'change_request'
              ? 'border-[#0284C7] text-[#0F172A]'
              : 'border-transparent text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>طلب تعديل البيانات</span>
        </button>
        <button
          type="button"
          onClick={onPrepareLostCardTab}
          className={`min-h-[44px] inline-flex items-center gap-1.5 py-2.5 text-xs font-semibold border-b-2 whitespace-nowrap snap-start ${
            memberTab === 'lost_card'
              ? 'border-[#0284C7] text-[#0F172A]'
              : 'border-transparent text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          <FileWarning className="w-3.5 h-3.5" aria-hidden="true" />
          <span>طلب بطاقة جديدة / بدل فاقد</span>
        </button>
      </div>

      {memberTab === 'profile' && (
        <div className="space-y-6">
          <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-[#0F172A] font-semibold">
              <Lock className="w-4 h-4 text-[#0284C7] shrink-0" aria-hidden="true" />
              <span>البيانات الشخصية والأكاديمية مقفلة بعد الاعتماد</span>
            </div>
            <button
              type="button"
              onClick={() => {
                onSyncChangeRequestDefaults(userProfile);
                setMemberTab('change_request');
              }}
              className="text-[#0369A1] font-semibold hover:underline whitespace-nowrap"
            >
              تقديم طلب تعديل
            </button>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
            <div className="p-3.5 rounded-lg border border-[#E2E8F0]">
              <dt className="text-[#475569] mb-1">الاسم الكامل</dt>
              <dd className="font-bold text-[#0F172A]">{userProfile.fullName}</dd>
            </div>
            <div className="p-3.5 rounded-lg border border-[#E2E8F0]">
              <dt className="text-[#475569] mb-1">اسم المستخدم والبريد</dt>
              <dd className="font-mono-tabular font-semibold text-[#0F172A]" dir="ltr">
                @{userProfile.username || '—'} · {userProfile.email}
              </dd>
            </div>
            <div className="p-3.5 rounded-lg border border-[#E2E8F0]">
              <dt className="text-[#475569] mb-1">رقم القيد الجامعي</dt>
              <dd className="font-mono-tabular font-semibold text-[#0F172A]">
                {userProfile.studentId}
              </dd>
            </div>
            <div className="p-3.5 rounded-lg border border-[#E2E8F0]">
              <dt className="text-[#475569] mb-1">القسم والفصل الدراسي</dt>
              <dd className="font-semibold text-[#0F172A]">
                {userProfile.department} · {userProfile.semester}
              </dd>
            </div>
            <div className="p-3.5 rounded-lg border border-[#E2E8F0]">
              <dt className="text-[#475569] mb-1">رقم الهاتف</dt>
              <dd className="font-mono-tabular font-semibold text-[#0F172A]">
                {userProfile.phone || 'غير مسجل'}
              </dd>
            </div>
            <div className="p-3.5 rounded-lg border border-[#E2E8F0]">
              <dt className="text-[#475569] mb-1">اللجنة المكلّف بها من الإدارة</dt>
              <dd className="font-semibold text-[#0F172A]">
                {userProfile.committeeInterest || 'لم تُحدد لجنة بعد (تُحدد من إدارة الاتحاد)'}
              </dd>
            </div>
          </dl>

          <div className="pt-5 border-t border-[#E2E8F0] space-y-4">
            <div className="flex items-center gap-2">
              <Camera className="w-4 h-4 text-[#047857]" aria-hidden="true" />
              <h3 className="font-display text-base font-bold text-[#0F172A]">
                الصورة الشخصية للبطاقة الرسمية
              </h3>
            </div>

            {photoError && (
              <div role="alert" className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                {photoError}
              </div>
            )}
            {photoSuccess && (
              <div role="status" className="p-3 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs text-[#047857]">
                {photoSuccess}
              </div>
            )}

            {userProfile.photoDataUrl ? (
              <div className="p-4 rounded-xl bg-[#ECFDF5]/60 border border-[#A7F3D0] flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <img
                  src={userProfile.photoDataUrl}
                  alt={`الصورة الشخصية للعضو ${userProfile.fullName}`}
                  className="w-20 h-24 rounded-lg object-cover border border-[#CBD5E1] shrink-0 bg-white"
                />
                <div className="space-y-1 text-xs">
                  <div className="font-bold text-[#047857] flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    <span>تم اعتماد الصورة الشخصية للطباعة الرسمية</span>
                  </div>
                  <p className="text-[#475569] leading-relaxed">
                    الصورة محفوظة ومقفلة في ملفك لتضمينها في البطاقة الكاملة التي يطبعها المخول من رئيس الاتحاد. لتغيير الصورة عند إصدار بطاقة جديدة، استخدم تبويب «طلب بطاقة جديدة / بدل فاقد».
                  </p>
                </div>
              </div>
            ) : (
              <form
                onSubmit={onSaveInitialPhoto}
                className="p-4 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] space-y-4"
              >
                <p className="text-[13px] text-[#92400E] leading-relaxed font-medium">
                  تم قبول عضويتك بنجاح! يرجى الآن رفع صورة شخصية طولية واضحة (نسبة 4:5 وبخلفية هادئة) ليتمكن المخول من رئيس الاتحاد من طباعة بطاقتك الرسمية الكاملة وتسليمها لك يداً بيد.
                </p>

                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  {photoPreview ? (
                    <img
                      src={photoPreview}
                      alt="معاينة الصورة الشخصية"
                      className="w-20 aspect-[4/5] rounded-lg object-cover border border-[#CBD5E1] bg-white shrink-0"
                    />
                  ) : (
                    <div className="w-20 aspect-[4/5] rounded-lg border border-dashed border-[#CBD5E1] bg-white flex flex-col items-center justify-center text-[11px] text-[#475569] text-center p-1.5 shrink-0">
                      <span className="font-semibold">4:5</span>
                      <span>معاينة الصورة</span>
                    </div>
                  )}

                  <div className="flex-1 space-y-2.5">
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      aria-label="اختيار الصورة الشخصية للبطاقة"
                      onChange={(e) => onPhotoFileSelect(e, 'initial')}
                      className="block w-full text-xs text-[#475569] file:ml-3 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:bg-[#0284C7] file:text-white file:text-xs file:font-semibold hover:file:bg-[#0369A1]"
                    />
                    {photoAspectNote && (
                      <div
                        className={`text-xs font-medium ${
                          photoAspectNote.isRecommendedPortrait
                            ? 'text-[#047857]'
                            : 'text-[#B45309]'
                        }`}
                      >
                        {photoAspectNote.label}
                      </div>
                    )}
                    <button
                      type="submit"
                      disabled={!photoPreview || uploadingPhoto}
                      className="px-4 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50 transition-colors"
                    >
                      {uploadingPhoto ? 'جارٍ الحفظ...' : 'اعتماد وحفظ الصورة الشخصية'}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {memberTab === 'change_request' && (
        <div className="space-y-6">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              استمارة طلب تعديل البيانات المقيدة
            </h2>
            <p className="text-xs text-[#475569]">
              تُرفع التعديلات المقترحة إلى المخول من رئيس الاتحاد لاعتمادها وتحديث السجل الرسمي.
            </p>
          </div>

          {pcrError && (
            <div role="alert" className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
              {pcrError}
            </div>
          )}
          {pcrSuccess && (
            <div role="status" className="p-3 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs text-[#047857]">
              {pcrSuccess}
            </div>
          )}

          <form onSubmit={onSubmitProfileChange} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="pcr-name" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                الاسم الكامل المعدّل
              </label>
              <input
                id="pcr-name"
                type="text"
                value={pcrFullName}
                onChange={(e) => setPcrFullName(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="pcr-sid" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                رقم القيد الجامعي
              </label>
              <input
                id="pcr-sid"
                type="text"
                value={pcrStudentId}
                onChange={(e) => setPcrStudentId(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label htmlFor="pcr-dept" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                القسم العلمي
              </label>
              <select
                id="pcr-dept"
                value={pcrDepartment}
                onChange={(e) => setPcrDepartment(e.target.value as DepartmentName)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm bg-white"
              >
                {departments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="pcr-sem" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                الفصل الدراسي
              </label>
              <input
                id="pcr-sem"
                type="text"
                value={pcrSemester}
                onChange={(e) => setPcrSemester(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="pcr-phone" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                رقم الهاتف
              </label>
              <input
                id="pcr-phone"
                type="tel"
                value={pcrPhone}
                onChange={(e) => setPcrPhone(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm font-mono-tabular"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="pcr-reason" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                سبب طلب التعديل
              </label>
              <textarea
                id="pcr-reason"
                rows={2}
                value={pcrReason}
                onChange={(e) => setPcrReason(e.target.value)}
                placeholder="مثال: تصحيح حرف في الاسم أو الانتقال لفصل دراسي جديد..."
                className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2 flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50"
              >
                {submitting ? 'جارٍ الإرسال...' : 'إرسال طلب التعديل للمراجعة'}
              </button>
            </div>
          </form>

          {profileChangeRequests.length > 0 && (
            <div className="pt-4 border-t border-[#E2E8F0] space-y-2.5">
              <h3 className="font-display text-sm font-bold text-[#0F172A]">
                سجل طلبات التعديل السابقة
              </h3>
              <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-lg">
                {profileChangeRequests.map((req) => (
                  <div key={req.id} className="p-3.5 text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#0F172A]">{req.reason}</span>
                      <span
                        className={`font-semibold ${
                          req.status === 'approved'
                            ? 'text-[#047857]'
                            : req.status === 'rejected'
                              ? 'text-[#B91C1C]'
                              : 'text-[#0369A1]'
                        }`}
                      >
                        {req.status === 'approved'
                          ? 'تم التنفيذ'
                          : req.status === 'rejected'
                            ? 'مرفوض'
                            : 'قيد المراجعة'}
                      </span>
                    </div>
                    {req.reviewNote && (
                      <div className="text-[#475569]">ملاحظة المسؤول: {req.reviewNote}</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {memberTab === 'lost_card' && (
        <div className="space-y-6">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              طلب إخراج بطاقة جديدة / بدل فاقد
            </h2>
            <p className="text-xs text-[#475569] leading-relaxed">
              عند اعتماد الطلب، يُلغى رقم بطاقتك السابقة تلقائياً في سجل التحقق وتُصدر بطاقة برمز جديد تُسلّم لك يداً بيد من المخول بالطباعة.
            </p>
          </div>

          {lostError && (
            <div role="alert" className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
              {lostError}
            </div>
          )}
          {lostSuccess && (
            <div role="status" className="p-3 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs text-[#047857]">
              {lostSuccess}
            </div>
          )}

          <form onSubmit={onSubmitLostCard} className="space-y-4">
            <div>
              <label htmlFor="lost-reason" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                سبب طلب البطاقة البديلة / الجديدة
              </label>
              <textarea
                id="lost-reason"
                rows={2}
                value={lostReason}
                onChange={(e) => setLostReason(e.target.value)}
                placeholder="مثال: فقدان البطاقة داخل الحرم الجامعي أو تلفها أو الحاجة لتحديث الصورة..."
                className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm"
              />
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-[#0F172A]">
                خيار الصورة الشخصية في البطاقة الجديدة
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label
                  className={`p-3 rounded-lg border text-xs flex items-start gap-2 cursor-pointer ${
                    !userProfile.photoDataUrl ? 'opacity-50 cursor-not-allowed' : ''
                  } ${
                    photoChoice === 'keep_existing'
                      ? 'border-[#0284C7] bg-[#F0F9FF]'
                      : 'border-[#E2E8F0]'
                  }`}
                >
                  <input
                    type="radio"
                    name="lost-photo-choice"
                    value="keep_existing"
                    disabled={!userProfile.photoDataUrl}
                    checked={photoChoice === 'keep_existing'}
                    onChange={() => setPhotoChoice('keep_existing')}
                    className="mt-0.5"
                  />
                  <div>
                    <div className="font-bold text-[#0F172A]">استخدام الصورة القديمة</div>
                    <div className="text-[#475569]">
                      {userProfile.photoDataUrl
                        ? 'الإبقاء على صورتك الشخصية المعتمدة حالياً.'
                        : 'لا توجد صورة قديمة محفوظة.'}
                    </div>
                  </div>
                </label>

                <label
                  className={`p-3 rounded-lg border text-xs flex items-start gap-2 cursor-pointer ${
                    photoChoice === 'new_photo'
                      ? 'border-[#0284C7] bg-[#F0F9FF]'
                      : 'border-[#E2E8F0]'
                  }`}
                >
                  <input
                    type="radio"
                    name="lost-photo-choice"
                    value="new_photo"
                    checked={photoChoice === 'new_photo'}
                    onChange={() => setPhotoChoice('new_photo')}
                    className="mt-0.5"
                  />
                  <div>
                    <div className="font-bold text-[#0F172A]">رفع صورة شخصية جديدة</div>
                    <div className="text-[#475569]">
                      تحديث الصورة الشخصية عند طباعة البطاقة الجديدة.
                    </div>
                  </div>
                </label>
              </div>
            </div>

            {photoChoice === 'new_photo' && (
              <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center gap-4">
                {lostNewPhoto ? (
                  <img
                    src={lostNewPhoto}
                    alt="معاينة الصورة الجديدة"
                    className="w-16 aspect-[4/5] rounded-lg object-cover border border-[#CBD5E1] shrink-0"
                  />
                ) : (
                  <div className="w-16 aspect-[4/5] rounded-lg border border-dashed border-[#CBD5E1] bg-white flex flex-col items-center justify-center text-[10px] text-[#475569] text-center p-1 shrink-0">
                    <span className="font-semibold">4:5</span>
                    <span>صورة جديدة</span>
                  </div>
                )}
                <div className="flex-1 space-y-1.5">
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    aria-label="رفع صورة شخصية جديدة للبطاقة البديلة"
                    onChange={(e) => onPhotoFileSelect(e, 'lost_card')}
                    className="block w-full text-xs text-[#475569] file:ml-3 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:bg-[#0284C7] file:text-white file:text-xs file:font-semibold hover:file:bg-[#0369A1]"
                  />
                  {lostPhotoAspectNote && (
                    <p
                      className={`text-xs font-medium ${
                        lostPhotoAspectNote.isRecommendedPortrait
                          ? 'text-[#047857]'
                          : 'text-[#B45309]'
                      }`}
                    >
                      {lostPhotoAspectNote.label}
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50"
              >
                {submitting ? 'جارٍ الإرسال...' : 'إرسال طلب بطاقة بدل فاقد'}
              </button>
            </div>
          </form>

          {lostCardRequests.length > 0 && (
            <div className="pt-4 border-t border-[#E2E8F0] space-y-2.5">
              <h3 className="font-display text-sm font-bold text-[#0F172A]">
                سجل طلبات البطاقات البديلة
              </h3>
              <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-lg">
                {lostCardRequests.map((req) => (
                  <div key={req.id} className="p-3.5 text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#0F172A]">{req.reason}</span>
                      <span
                        className={`font-semibold ${
                          req.status === 'delivered'
                            ? 'text-[#047857]'
                            : req.status === 'issued'
                              ? 'text-[#0369A1]'
                              : req.status === 'rejected'
                                ? 'text-[#B91C1C]'
                                : 'text-[#B45309]'
                        }`}
                      >
                        {req.status === 'delivered'
                          ? 'تم التسليم يداً بيد'
                          : req.status === 'issued'
                            ? 'صُدرت — بانتظار التسليم يداً بيد'
                            : req.status === 'rejected'
                              ? 'مرفوض'
                              : 'قيد المراجعة'}
                      </span>
                    </div>
                    <div className="font-mono-tabular text-[#475569]">
                      الرمز السابق الملغى: {req.oldCardNumber}
                      {req.newCardNumber ? ` → الرمز الجديد: ${req.newCardNumber}` : ''}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
