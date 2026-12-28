import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildUnifiedVerificationVerdict,
  detectVerificationInputKind,
  looksLikeVerificationCode,
  searchUnionGuide,
} from './guideSearch';

describe('guideSearch & unified verifier verdicts', () => {
  it('searches across services, departments, FAQ, roadmap, committees, and bylaws with Arabic normalization', () => {
    const results = searchUnionGuide({
      query: 'الشبكات',
      services: [
        {
          id: 's1',
          title: 'دعم المشاريع',
          summary: 'مراجعة مشاريع البرمجة',
          targetSection: 'initiatives',
        },
      ],
      departments: [
        {
          id: 'networks',
          name: 'قسم الشبكات والاتصالات',
          englishName: 'Computer Networks',
          summary: 'تصميم البنية التحتية وأمن الشبكات.',
          coreFocus: ['بروتوكولات التوجيه'],
          careerTracks: ['مهندس شبكات'],
          unionSupport: 'ورش عملية',
        },
      ],
      faqs: [
        {
          question: 'كيف أنضم للجنة؟',
          answer: 'قدّم من صفحة العضوية.',
        },
      ],
      roadmapSteps: [{ step: 1, title: 'التقديم', description: 'إرسال الطلب الأولي' }],
      committees: [
        {
          id: 'technical',
          name: 'اللجنة التقنية',
          englishName: 'Technical Committee',
          description: 'إدارة المنصة وورش الشبكات والبرمجة.',
        },
      ],
      bylaws: [
        {
          title: 'الالتزام باللوائح',
          details: 'احترام ضوابط المشاركة والسرية.',
        },
      ],
    });

    assert.equal(results.length, 2);
    // Title match (department) comes before body-only match (committee)
    assert.equal(results[0].kind, 'department');
    assert.equal(results[0].targetTab, 'departments');
    assert.equal(results[1].kind, 'committee');
    assert.equal(results[1].anchorId, 'guide-committees');

    // Normalized Arabic match (أ/إ/ا and ة/ه)
    const normalizedHits = searchUnionGuide({
      query: 'الالتزام باللوايح',
      services: [],
      departments: [],
      faqs: [],
      roadmapSteps: [],
      committees: [],
      bylaws: [{ title: 'الالتزام باللوائح', details: 'ضوابط العضوية' }],
    });
    assert.equal(normalizedHits.length, 1);
    assert.equal(normalizedHits[0].kind, 'bylaw');
  });

  it('detects card vs certificate verification codes cleanly including QR URLs', () => {
    assert.equal(looksLikeVerificationCode('ITSU-2026-0001'), true);
    assert.equal(looksLikeVerificationCode('ITSU-CERT-2026-AB12'), true);
    assert.equal(looksLikeVerificationCode('العضوية'), false);

    assert.equal(
      detectVerificationInputKind('https://itsu.fit.sebhau.edu.ly/?verify=itsu-cert-2026-xyz').kind,
      'certificate'
    );
    assert.equal(detectVerificationInputKind('ITSU:ITSU-2026-0042:أحمد').kind, 'card');
    assert.equal(detectVerificationInputKind('   ').kind, 'unknown');
  });

  it('produces unmistakable unified verdicts for active, suspended, revoked, and not_found states', () => {
    const activeCard = buildUnifiedVerificationVerdict({
      docKind: 'card',
      queriedCode: 'ITSU-2026-0001',
      card: {
        uid: 'u1',
        cardNumber: 'ITSU-2026-0001',
        holderName: 'أحمد سالم',
        department: 'علوم الحاسوب',
        roleTitle: 'عضو نشط',
        status: 'active',
        issuedYear: '2026',
        updatedAt: '2026-01-01T00:00:00Z',
      },
    });
    assert.equal(activeCard.state, 'active');
    assert.equal(activeCard.statusHeadline, 'سارية ومعتمدة');

    const suspendedCard = buildUnifiedVerificationVerdict({
      docKind: 'card',
      queriedCode: 'ITSU-2026-0002',
      card: {
        uid: 'u2',
        cardNumber: 'ITSU-2026-0002',
        holderName: 'سارة علي',
        department: 'نظم المعلومات',
        roleTitle: 'عضو',
        status: 'suspended',
        issuedYear: '2026',
        updatedAt: '2026-01-01T00:00:00Z',
      },
    });
    assert.equal(suspendedCard.state, 'suspended');
    assert.equal(suspendedCard.statusHeadline, 'موقوفة مؤقتاً');

    const revokedCert = buildUnifiedVerificationVerdict({
      docKind: 'certificate',
      queriedCode: 'ITSU-CERT-2026-9999',
      cert: {
        certCode: 'ITSU-CERT-2026-9999',
        recipientName: 'علي محمد',
        eventTitle: 'دورة Python',
        roleSummary: 'متدرب',
        committeeName: 'اللجنة العلمية',
        issuedDateLabel: '2026-04-01',
        issuedByUid: 'admin-1',
        issuedByName: 'الرئاسة',
        issuedYear: '2026',
        status: 'revoked',
        createdAt: '2026-04-01T00:00:00Z',
        updatedAt: '2026-04-02T00:00:00Z',
      },
    });
    assert.equal(revokedCert.state, 'revoked');
    assert.equal(revokedCert.docKindLabel, 'شهادة رسمية معتمدة');

    const missing = buildUnifiedVerificationVerdict({
      docKind: 'card',
      queriedCode: 'ITSU-2026-XXXX',
      card: null,
    });
    assert.equal(missing.state, 'not_found');
    assert.equal(missing.statusHeadline, 'غير موجودة في السجلات الرسمية');
  });
});
