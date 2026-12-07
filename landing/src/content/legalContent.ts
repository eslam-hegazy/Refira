import type { Language } from '../context/LanguageContext';

export type LegalDocType = 'terms' | 'privacy' | 'medical';

interface LegalSection {
  heading: string;
  body: string;
}

interface LegalDocument {
  title: string;
  updatedAt: string;
  sections: LegalSection[];
}

export const LEGAL_DOCUMENTS: Record<Language, Record<LegalDocType, LegalDocument>> = {
  ar: {
    terms: {
      title: 'الشروط والأحكام',
      updatedAt: 'آخر تحديث: ديسمبر 2026',
      sections: [
        {
          heading: '1. طبيعة المنصة ونطاق الخدمة',
          body: 'منصة ريفيرا (Refira) هي منصة تقنية وسيطة لتسهيل حجز الخدمات الطبية والتجميلية وإدارة حملات التسويق بالأداء بين العيادات المعتمدة وصناع المحتوى. لا تقدم ريفيرا أي استشارات أو خدمات طبية مباشرة، وتقع المسؤولية المهنية والطبية الكاملة على العيادة والطبيب المختص.',
        },
        {
          heading: '2. التسجيل المبكر والأهلية',
          body: 'يجب أن تكون جميع العيادات المسجلة مرخصة أصولاً لمزاولة النشاط الطبي داخل جمهورية مصر العربية. كما يجب أن تكون حسابات صناع المحتوى حقيقية وتلتزم بمعايير المحتوى المهني والأخلاقي. تحتفظ ريفيرا بحق مراجعة أو رفض أي طلب تسجيل لا يستوفي معايير الجودة.',
        },
        {
          heading: '3. آلية الحجوزات والعمولات',
          body: 'تُحتسب رسوم الخدمة والعمولات فقط عند تأكيد حضور المريض فعلياً وإتمام الخدمة في العيادة. لا تُفرض أي رسوم على الحجوزات الملغاة أو حالات عدم الحضور (No-Show). تلتزم العيادات بالدقة والنزاهة عند تحديث حالات الحجوزات.',
        },
        {
          heading: '4. التسويات المالية وسحب الأرباح',
          body: 'تتم تسوية مستحقات المنصة مع العيادات دورياً وفقاً لحد الائتمان المتفق عليه، وتُصرف أرباح صناع المحتوى عبر وسائل الدفع المعتمدة (مثل InstaPay أو المحافظ الإلكترونية) بعد انتهاء فترة المراجعة والضمان المحددة.',
        },
        {
          heading: '5. القانون الحاكم',
          body: 'تخضع هذه الشروط والأحكام وتُفسر وفقاً لقوانين جمهورية مصر العربية، وتختص المحاكم المصرية المختصة بأي نزاع قد ينشأ عنها.',
        },
      ],
    },
    privacy: {
      title: 'سياسة الخصوصية وحماية البيانات',
      updatedAt: 'آخر تحديث: ديسمبر 2026',
      sections: [
        {
          heading: '1. الالتزام القانوني',
          body: 'تلتزم منصة ريفيرا بحماية خصوصية بياناتك الشخصية وفقاً لأحكام قانون حماية البيانات الشخصية المصري رقم 151 لسنة 2020 ولائحته التنفيذية.',
        },
        {
          heading: '2. البيانات التي نجمعها في مرحلة التسجيل المبكر',
          body: 'نجمع فقط البيانات التي تدخلها طوعياً في نموذج التسجيل المبكر، وتشمل: الاسم الكامل، رقم الواتساب، اسم العيادة والتخصص والمدينة (للأطباء)، أو روابط حسابات التواصل وعدد المتابعين ومجال المحتوى (للبلوجرز).',
        },
        {
          heading: '3. كيف نستخدم بياناتك',
          body: 'تُستخدم بياناتك حصرياً للتواصل معك عبر واتساب لتفعيل حسابك عند الإطلاق، وتجهيز عروض العيادة أو روابط الإحالة، ومنع الطلبات المكررة أو الوهمية. لن نقوم أبداً ببيع أو تأجير أو مشاركة رقم هاتفك مع أي أطراف تسويقية خارجية.',
        },
        {
          heading: '4. أمن البيانات وحقوقك',
          body: 'نطبق ضوابط حماية تقنية وتنظيمية تشمل التشفير، وتقييد الوصول، والحماية ضد الطلبات العشوائية (Rate Limiting). يحق لك في أي وقت طلب الاطلاع على بياناتك أو تصحيحها أو حذفها نهائياً بالتواصل معنا.',
        },
      ],
    },
    medical: {
      title: 'سياسة الإعلان الطبي والعمولات',
      updatedAt: 'آخر تحديث: ديسمبر 2026',
      sections: [
        {
          heading: '1. احترام آداب المهنة الطبية',
          body: 'يلتزم جميع صناع المحتوى والعيادات المشتركة على ريفيرا بتقديم معلومات دقيقة وغير مضللة عن الخدمات التجميلية والطبية، وعدم تقديم وعود علاجية مبالغ فيها أو نشر صور مرضى بدون موافقة كتابية صريحة.',
        },
        {
          heading: '2. شفافية الترويج',
          body: 'تعمل ريفيرا كمنصة حجز وتسويق رقمي تحصل على رسوم خدمة حجز وتنظيم حملات، وتتولى التعاقد المستقل مع صناع المحتوى للترويج لعروض المنصة وفقاً للضوابط التنظيمية المعمول بها.',
        },
        {
          heading: '3. مكافحة التلاعب والاحتيال',
          body: 'يُحظر تماماً إنشاء حجوزات وهمية أو التلاعب بحالات الحضور. أي محاولة تلاعب تؤدي إلى إيقاف الحساب فوراً وإلغاء أي عمولات غير مستحقة.',
        },
      ],
    },
  },
  en: {
    terms: {
      title: 'Terms & Conditions',
      updatedAt: 'Last updated: December 2026',
      sections: [
        {
          heading: '1. Platform Role & Scope',
          body: 'Refira is a technology marketplace facilitating medical and aesthetic service bookings and performance-based marketing between verified clinics and content creators. Refira does not provide medical advice or clinical services; all clinical responsibility rests solely with the licensed clinic and physician.',
        },
        {
          heading: '2. Early Access & Eligibility',
          body: 'Registered clinics must hold valid operating licenses in the Arab Republic of Egypt. Content creator accounts must be authentic and adhere to ethical content guidelines. Refira reserves the right to review or decline applications that do not meet quality standards.',
        },
        {
          heading: '3. Bookings & Commission Rules',
          body: 'Service fees and affiliate commissions apply strictly after a patient attends and completes their visit at the clinic. Cancelled appointments and No-Shows incur zero commission. Clinics agree to update booking statuses accurately and in good faith.',
        },
        {
          heading: '4. Settlements & Creator Payouts',
          body: 'Clinic dues are settled periodically per the agreed credit limit. Creator earnings become withdrawable via approved payout channels (such as InstaPay or mobile wallets) after the standard verification escrow window.',
        },
        {
          heading: '5. Governing Law',
          body: 'These Terms & Conditions are governed by and construed in accordance with the laws of the Arab Republic of Egypt.',
        },
      ],
    },
    privacy: {
      title: 'Privacy Policy',
      updatedAt: 'Last updated: December 2026',
      sections: [
        {
          heading: '1. Legal Compliance',
          body: 'Refira is committed to protecting your personal data in accordance with Egypt’s Personal Data Protection Law No. 151 of 2020.',
        },
        {
          heading: '2. Data Collected During Early Access',
          body: 'We collect only the information you voluntarily submit: full name, WhatsApp number, clinic name/specialty/city (for doctors), or social media profile URLs, approximate followers, and niche (for creators).',
        },
        {
          heading: '3. How We Use Your Data',
          body: 'Your information is used strictly to contact you via WhatsApp regarding launch onboarding, setting up clinic offers or creator referral codes, and preventing duplicate or spam submissions. We never sell or share your phone number with third-party marketers.',
        },
        {
          heading: '4. Security & Your Rights',
          body: 'We enforce strict technical safeguards including transport encryption, access controls, and rate limiting. You may request access, correction, or permanent deletion of your data at any time.',
        },
      ],
    },
    medical: {
      title: 'Medical Advertising & Affiliate Policy',
      updatedAt: 'Last updated: December 2026',
      sections: [
        {
          heading: '1. Ethical Medical Promotion',
          body: 'All clinics and creators on Refira must provide accurate, non-misleading descriptions of medical and aesthetic procedures, avoid exaggerated clinical promises, and never publish patient photos without explicit written consent.',
        },
        {
          heading: '2. Transparent Platform Structure',
          body: 'Refira operates as a digital booking and campaign management platform charging structured booking service fees, while independently contracting content creators to promote platform offers in compliance with local regulations.',
        },
        {
          heading: '3. Anti-Fraud Enforcement',
          body: 'Fake bookings, self-referrals, or falsifying attendance statuses are strictly prohibited and result in immediate account suspension and forfeiture of invalid commissions.',
        },
      ],
    },
  },
};
