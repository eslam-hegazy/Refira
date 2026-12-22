import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Flame,
  Gift,
  Link2,
  Megaphone,
  Stethoscope,
  Users,
  Wallet,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import type { LeadType } from '../../services/api/leadsApi';

interface SimplePromoSectionProps {
  onSelectLeadType: (type: LeadType) => void;
}

export function SimplePromoSection({ onSelectLeadType }: SimplePromoSectionProps) {
  const { lang } = useLanguage();
  const ar = lang === 'ar';
  const ArrowIcon = ar ? ArrowLeft : ArrowRight;

  return (
    <section id="simple-guide" className="py-14 sm:py-20 bg-gradient-to-b from-[#F5FAFB] via-white to-[#FFFBEB]/50 border-y border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Founding 20 Bloggers Urgency Banner */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-[#0F4C5C] via-[#135D70] to-[#0B3B47] text-white p-6 sm:p-8 shadow-xl">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3 max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-400 text-slate-950 text-xs sm:text-sm font-black shadow-sm">
                <Flame className="w-4 h-4 shrink-0" />
                <span>
                  {ar
                    ? 'فرصة لأول 20 بلوجر بس — احجز مكانك في المجموعة الأولى!'
                    : 'Limited to the First 20 Bloggers — Claim Founding Tier 1!'}
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black leading-snug">
                {ar
                  ? 'سجّل بدري وخد أعلى عمولة على كل حجز (تبدأ من 12% وتوصل لأكتر!)'
                  : 'Join early to lock in the highest commission on every booking (12%+)'}
              </h2>
              <p className="text-sm sm:text-base text-white/90 leading-relaxed">
                {ar
                  ? 'أول 20 بلوجر يسجلوا على ريفيرا بياخدوا أعلى نسبة عمولة على كل عيادة. بعد ما الـ 20 مكان يخلصوا، النسبة للجداد بتكون أقل — فالحق مكانك دلوقتي مجاناً!'
                  : 'The first 20 founding bloggers receive the full advertised commission rate on every clinic offer. Once those 20 seats fill, new signups join at lower tiers.'}
              </p>
            </div>
            <div className="shrink-0">
              <button
                type="button"
                onClick={() => onSelectLeadType('BLOGGER')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-4 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-base shadow-lg transition cursor-pointer"
              >
                <span>{ar ? 'احجز مكانك في أول 20 بلوجر' : 'Claim Your Founding Spot'}</span>
                <ArrowIcon className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Ultra-Simple 2-Card Explanation: Blogger vs Doctor */}
        <div className="grid lg:grid-cols-2 gap-6">
          {/* BLOGGER CARD — Dead Simple Everyday Egyptian Arabic */}
          <div className="rounded-3xl bg-white border-2 border-amber-200 p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                <Megaphone className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-extrabold text-amber-700 uppercase">
                  {ar ? 'للبلوجرز وصناع المحتوى' : 'For Bloggers & Creators'}
                </span>
                <h3 className="text-xl sm:text-2xl font-black text-slate-900">
                  {ar ? 'إزاي تكسب من ريفيرا في 3 خطوات سهلة؟' : 'Earn with Refira in 3 Simple Steps'}
                </h3>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-amber-50/70 border border-amber-100">
                <div className="w-8 h-8 rounded-full bg-amber-400 text-slate-950 font-black text-sm flex items-center justify-center shrink-0">
                  1
                </div>
                <div>
                  <p className="font-black text-slate-900 text-sm sm:text-base">
                    {ar ? 'سجّل في دقيقة واحدة مجاناً' : 'Sign up free in 1 minute'}
                  </p>
                  <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                    {ar
                      ? 'اكتب اسمك ورقم واتسابك ولينك صفحتك على تيك توك أو إنستجرام أو فيسبوك — من غير أي شروط صعبة.'
                      : 'Enter your name, WhatsApp number, and your TikTok, Instagram, or Facebook page.'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-amber-50/70 border border-amber-100">
                <div className="w-8 h-8 rounded-full bg-amber-400 text-slate-950 font-black text-sm flex items-center justify-center shrink-0">
                  2
                </div>
                <div>
                  <p className="font-black text-slate-900 text-sm sm:text-base flex items-center gap-1.5">
                    <Link2 className="w-4 h-4 text-amber-700" />
                    <span>{ar ? 'خد لينكك الجاهز وشاركه بضغطة زر' : 'Copy your permanent link & share in 1 click'}</span>
                  </p>
                  <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                    {ar
                      ? 'لكل خدمة لينك واحد ثابت ليك وكود خصم جاهز — تشاركه على طول على واتساب وتيك توك وإنستجرام وفيسبوك في ستوري أو ريلز.'
                      : 'Every service gives you one permanent link and promo code with 1-click sharing to WhatsApp, TikTok, Instagram & Facebook.'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200">
                <div className="w-8 h-8 rounded-full bg-emerald-600 text-white font-black text-sm flex items-center justify-center shrink-0">
                  3
                </div>
                <div>
                  <p className="font-black text-emerald-950 text-sm sm:text-base flex items-center gap-1.5">
                    <Wallet className="w-4 h-4 text-emerald-700" />
                    <span>{ar ? 'اسحب فلوسك في أي وقت ومن غير حد أدنى!' : 'Withdraw anytime with zero minimum!'}</span>
                  </p>
                  <p className="text-xs sm:text-sm text-emerald-900/80 mt-0.5">
                    {ar
                      ? 'كل ما حد يحجز من لينكك ويروح العيادة، عمولتك تنزلك فوراً في محفظتك — وتسحبها على إنستا باي أو فودافون كاش في أي وقت حتى لو 50 جنيه!'
                      : 'Every completed visit credits your wallet immediately — withdraw any amount anytime via InstaPay or Vodafone Cash.'}
                  </p>
                </div>
              </div>
            </div>

            {/* Extra Passive Income Highlight */}
            <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-start gap-3">
              <Gift className="w-5 h-5 text-indigo-700 shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm text-indigo-950 space-y-1">
                <p className="font-black">
                  {ar ? 'مكسب إضافي: اكسب حتى من صحابك! 💸' : 'Bonus Income: Invite Friends & Earn!'}
                </p>
                <p className="text-indigo-900/90 leading-relaxed">
                  {ar
                    ? 'ابعت لينك الدعوة بتاعك لأصحابك البلوجرز -> تكسب 1.5% على كل حجز يجيبوه تلقائياً! ولو رشحت دكتور أو عيادة -> تكسب 0.5% على كل حجز يتم في العيادة!'
                    : 'Share your invite link with fellow bloggers to earn 1.5% on their completed bookings, or invite a clinic/doctor to earn 0.5% on every visit!'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSelectLeadType('BLOGGER')}
              className="w-full py-3.5 rounded-2xl bg-amber-400 hover:bg-amber-500 text-slate-950 font-black text-sm sm:text-base inline-flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <span>{ar ? 'سجّل كبلوجر دلوقتي مجاناً' : 'Join Free as a Blogger'}</span>
              <ArrowIcon className="w-4 h-4" />
            </button>
          </div>

          {/* DOCTOR / CLINIC CARD — Clear, Transparent, Zero Risk */}
          <div className="rounded-3xl bg-white border-2 border-[#0F4C5C]/20 p-6 sm:p-8 shadow-sm space-y-6 flex flex-col justify-between">
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-[#EAF4F6] text-[#0F4C5C] flex items-center justify-center shrink-0">
                  <Stethoscope className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-xs font-extrabold text-[#0F4C5C] uppercase">
                    {ar ? 'للدكاترة وأصحاب العيادات' : 'For Doctors & Clinics'}
                  </span>
                  <h3 className="text-xl sm:text-2xl font-black text-slate-900">
                    {ar ? 'حجوزات حقيقية لعيادتك بدون إعلانات مقدمة' : 'Real Clinic Bookings With Zero Ad Spend'}
                  </h3>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-[#F5FAFB] border border-[#0F4C5C]/15">
                  <Banknote className="w-5 h-5 text-[#0F4C5C] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-black text-slate-900 text-sm sm:text-base">
                      {ar ? 'عمولة واضحة وشفافة 100% — مفيش أي رسوم خفية' : '100% Transparent Commission — Zero Hidden Fees'}
                    </p>
                    <p className="text-xs sm:text-sm text-slate-600 mt-0.5 leading-relaxed">
                      {ar
                        ? 'المنصة بتاخد 4% بس على الحجز المكتمل + عمولة البلوجر اللي حضرتك تحددها (تبدأ من 12%). وكل ما تزود نسبة البلوجر، صناع المحتوى بيتحمسوا يعلنوا لعيادتك أكتر!'
                        : 'Refira charges a flat 4% platform fee + your chosen blogger commission (starting at 12%). Higher blogger rates motivate more creators to promote your offers.'}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-[#F5FAFB] border border-[#0F4C5C]/15">
                  <Users className="w-5 h-5 text-[#0F4C5C] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-black text-slate-900 text-sm sm:text-base">
                      {ar ? 'ادفع فقط لما المريض يحضر الكشف فعلاً' : 'Pay Only When the Patient Actually Arrives'}
                    </p>
                    <p className="text-xs sm:text-sm text-slate-600 mt-0.5 leading-relaxed">
                      {ar
                        ? 'لا اشتراك شهري ولا ميزانية إعلانات بتضيع. المريض بيوصلك بكود QR ورسالة تأكيد على الواتساب، والعمولة بتتحسب بعد تأكيد الحضور في الريسبشن فقط.'
                        : 'No monthly subscriptions or wasted ad spend. Patients arrive with a QR code & WhatsApp confirmation, and commission applies only after check-in.'}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200">
                  <Gift className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-black text-emerald-950 text-sm sm:text-base">
                      {ar ? 'اربح 0.5% على كل عيادة ترشحها لريفيرا' : 'Earn 0.5% When You Refer Fellow Clinics'}
                    </p>
                    <p className="text-xs sm:text-sm text-emerald-900/80 mt-0.5 leading-relaxed">
                      {ar
                        ? 'بعت رابط الدعوة لزميلك الدكتور؟ بتكسب 0.5% على كل حجز يتم في عيادته (بتتدفع من حصة المنصة مش من عيادته) وتقدر تسحب أرباحك في أي وقت بدون حد أدنى!'
                        : 'Invite a fellow doctor using your referral link and earn 0.5% on every completed visit at their clinic — withdrawable anytime with zero minimum!'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSelectLeadType('DOCTOR')}
              className="w-full py-3.5 rounded-2xl bg-[#0F4C5C] hover:bg-[#0A3743] text-white font-black text-sm sm:text-base inline-flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <span>{ar ? 'سجّل عيادتك مجاناً الآن' : 'Register Your Clinic Free'}</span>
              <ArrowIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
