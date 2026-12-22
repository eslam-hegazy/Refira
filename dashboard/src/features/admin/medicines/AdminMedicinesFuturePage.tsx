import {
  Building2,
  CheckCircle2,
  Clock,
  Link2,
  Package,
  Pill,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import { useLanguage } from '../../../app/providers/LanguageContext';

export function AdminMedicinesFuturePage() {
  const { lang } = useLanguage();
  const ar = lang === 'ar';

  const features = [
    {
      icon: <Package className="w-6 h-6 text-[#0F4C5C]" />,
      title: ar ? 'كتالوج الأدوية ومنتجات العناية الطبية' : 'Medicines & Cosmeceuticals Catalog',
      desc: ar
        ? 'إضافة الأدوية المصرح بها (OTC) ومنتجات العناية بالبشرة والشعر والأسنان بالصور، الأسعار، والوصف الطبي الكامل.'
        : 'List approved OTC medicines, dermatology & dental care products with photos, pricing, and medical details.',
    },
    {
      icon: <Link2 className="w-6 h-6 text-amber-600" />,
      title: ar ? 'تسويق بالعمولة للمنتجات والروشتات' : 'Affiliate Commissions on Products',
      desc: ar
        ? 'نفس نظام الروابط الذكية للبلوجرز والأطباء — كل منتج له نسبة عمولة واضحة تُضاف تلقائياً للمحفظة بعد إتمام الطلب.'
        : 'Same smart affiliate links for bloggers and doctors — transparent commissions credited upon order delivery.',
    },
    {
      icon: <Truck className="w-6 h-6 text-emerald-600" />,
      title: ar ? 'الربط مع الصيدليات المعتمدة والتوصيل' : 'Partner Pharmacies & Delivery',
      desc: ar
        ? 'توجيه الطلبات تلقائياً لأقرب صيدلية شريكة وتوصيل المنتجات للمريض بعد زيارة العيادة أو من خلال الموقع مباشرة.'
        : 'Auto-route orders to partner pharmacies with fast delivery directly to patients after clinic visits.',
    },
    {
      icon: <ShieldCheck className="w-6 h-6 text-indigo-600" />,
      title: ar ? 'الاعتماد والرقابة الدوائية' : 'Medical & Regulatory Compliance',
      desc: ar
        ? 'مراجعة واعتماد كل منتج وصيدلية قبل النشر لضمان الأصالة والالتزام الكامل بمعايير هيئة الدواء المصرية.'
        : 'Every product and pharmacy partner is verified prior to listing to ensure authenticity and regulatory compliance.',
    },
  ];

  const roadmap = [
    {
      done: true,
      phase: ar ? 'المرحلة الأولى (مكتملة وشغالة الآن)' : 'Phase 1 (Live & Completed)',
      items: ar
        ? 'إدارة العيادات والأطباء، العروض والحجوزات، نظام البلوجرز والعمولات، المحافظ والتسويات، وإشعارات تليجرام.'
        : 'Clinics & doctors management, offers & bookings, blogger affiliate engine, wallets & settlements, and Telegram alerts.',
    },
    {
      done: false,
      phase: ar ? 'المرحلة الثانية (قريباً — Future Plan)' : 'Phase 2 (Coming Soon — Future Plan)',
      items: ar
        ? 'إطلاق متجر الأدوية ومستحضرات التجميل الطبية، لوحة إدارة المنتجات، ربط الصيدليات، وتتبع شحنات المرضى.'
        : 'Launch Medicines & Cosmeceuticals store, product management dashboard, pharmacy onboarding, and order tracking.',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Future Plan Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-[#0F4C5C] via-[#135D70] to-[#0B3B47] text-white p-6 sm:p-8 shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-400 text-slate-950 text-xs font-black shadow-sm">
              <Sparkles className="w-4 h-4" />
              <span>{ar ? 'قريباً — خطة التطوير المستقبلية (Future Plan)' : 'Coming Soon — Future Plan'}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black leading-snug flex items-center gap-3">
              <Pill className="w-8 h-8 text-[#FCD34D] shrink-0" />
              <span>
                {ar
                  ? 'قسم الأدوية ومنتجات العناية الطبية'
                  : 'Medicines & Medical Products Store'}
              </span>
            </h1>
            <p className="text-sm sm:text-base text-white/85 leading-relaxed">
              {ar
                ? 'توسّع مستقبلي لمنصة ريفيرا يتيح إضافة وبيع الأدوية المصرح بها ومستحضرات التجميل الطبية بالتعاون مع الصيدليات المعتمدة، مع نفس نظام العمولات الذكي للأطباء والبلوجرز.'
                : 'Upcoming expansion of Refira enabling approved medicines and medical skincare products in partnership with licensed pharmacies, powered by Refira’s affiliate commission engine.'}
            </p>
          </div>

          <div className="shrink-0 bg-white/10 border border-white/20 rounded-2xl p-5 min-w-[230px] text-center space-y-2">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-[#F59E0B]/20 text-[#FCD34D] flex items-center justify-center">
              <Clock className="w-6 h-6" />
            </div>
            <p className="text-xs font-bold text-white/75 uppercase tracking-wider">
              {ar ? 'الحالة الحالية' : 'Current Status'}
            </p>
            <p className="text-lg font-black text-[#FCD34D]">
              {ar ? 'قريباً في المرحلة 2' : 'Coming in Phase 2'}
            </p>
          </div>
        </div>
      </div>

      {/* Planned Capabilities Grid */}
      <div>
        <h2 className="text-lg font-black text-slate-900 mb-3 flex items-center gap-2">
          <Building2 className="w-5 h-5 text-[#0F4C5C]" />
          <span>{ar ? 'المميزات المخطط إطلاقها في هذا القسم' : 'Planned Capabilities'}</span>
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {features.map((feat, idx) => (
            <div
              key={idx}
              className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs hover:border-[#0F4C5C]/30 transition flex items-start gap-4"
            >
              <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0">
                {feat.icon}
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-extrabold text-slate-900">{feat.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{feat.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Roadmap Card */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-4">
        <h2 className="text-base font-black text-slate-900">
          {ar ? 'خارطة الطريق (Product Roadmap)' : 'Product Roadmap'}
        </h2>
        <div className="space-y-3">
          {roadmap.map((step, idx) => (
            <div
              key={idx}
              className={`rounded-2xl p-4 border flex items-start gap-3.5 ${
                step.done
                  ? 'bg-emerald-50/70 border-emerald-200'
                  : 'bg-amber-50/70 border-amber-200'
              }`}
            >
              {step.done ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              )}
              <div>
                <p className="text-sm font-black text-slate-900">{step.phase}</p>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">{step.items}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
