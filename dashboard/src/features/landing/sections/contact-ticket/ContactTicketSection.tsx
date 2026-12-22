import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Check,
  CheckCircle2,
  Copy,
  Headphones,
  LogIn,
  Mail,
  MessageCircle,
  Send,
  Ticket,
  UserPlus,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import {
  buildBusinessMailtoUrl,
  buildPlatformWhatsAppUrl,
  OFFICIAL_BUSINESS_EMAIL,
  OFFICIAL_BUSINESS_NAME,
  PLATFORM_WHATSAPP_LOCAL,
} from '../../lib/constants/contact';

const inputClasses =
  'w-full min-h-[48px] px-4 py-3 rounded-xl bg-white border border-slate-300 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0F4C5C] focus:ring-3 focus:ring-[#0F4C5C]/15 transition-all';

export function ContactTicketSection() {
  const { lang } = useLanguage();
  const ar = lang === 'ar';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState('GENERAL');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [submittedTicket, setSubmittedTicket] = useState<{
    code: string;
    mailtoUrl: string;
    name: string;
  } | null>(null);

  const categories = ar
    ? [
        { value: 'GENERAL', label: 'استفسار عام' },
        { value: 'CLINIC', label: 'شراكة عيادة / دكتور' },
        { value: 'BLOGGER', label: 'استفسار بلوجر / صانع محتوى' },
        { value: 'SUPPORT', label: 'دعم فني أو مشكلة في حساب' },
        { value: 'BUSINESS', label: 'تعاون تجاري / مقترحات' },
      ]
    : [
        { value: 'GENERAL', label: 'General Inquiry' },
        { value: 'CLINIC', label: 'Clinic / Doctor Partnership' },
        { value: 'BLOGGER', label: 'Blogger / Creator Inquiry' },
        { value: 'SUPPORT', label: 'Technical Support / Account Issue' },
        { value: 'BUSINESS', label: 'Business Collaboration' },
      ];

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(OFFICIAL_BUSINESS_EMAIL);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim() || !email.trim() || !message.trim()) {
      setError(
        ar
          ? 'يرجى كتابة الاسم والبريد الإلكتروني وتفاصيل الرسالة.'
          : 'Please enter your name, email, and message details.'
      );
      return;
    }

    const ticketCode = `TKT-${Math.floor(100000 + Math.random() * 900000)}`;
    const categoryLabel = categories.find((c) => c.value === category)?.label || category;
    const subject = `[${OFFICIAL_BUSINESS_NAME}] [${ticketCode}] ${categoryLabel} — ${fullName.trim()}`;
    const body = [
      `Ticket ID: ${ticketCode}`,
      `Name: ${fullName.trim()}`,
      `Email: ${email.trim()}`,
      phone.trim() ? `Phone / WhatsApp: ${phone.trim()}` : null,
      `Category: ${categoryLabel}`,
      '',
      'Message:',
      message.trim(),
    ]
      .filter(Boolean)
      .join('\n');

    const mailtoUrl = buildBusinessMailtoUrl(subject, body);
    setSubmittedTicket({ code: ticketCode, mailtoUrl, name: fullName.trim() });

    // Open user's mail client pre-filled to businessrefira@gmail.com
    window.location.href = mailtoUrl;
  };

  const handleReset = () => {
    setSubmittedTicket(null);
    setFullName('');
    setEmail('');
    setPhone('');
    setCategory('GENERAL');
    setMessage('');
    setError(null);
  };

  return (
    <section
      id="contact"
      className="py-16 sm:py-20 lg:py-24 bg-gradient-to-b from-[#F8FAFC] to-white scroll-mt-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#EAF4F6] text-[#0F4C5C] text-xs sm:text-sm font-bold mb-3">
            <Headphones className="w-4 h-4" />
            <span>{ar ? 'الدعم الفني والتواصل المباشر' : 'Direct Support & Business Contact'}</span>
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-[#0F4C5C] leading-snug">
            {ar ? 'تواصل معنا أو ابعت تذكرة دعم' : 'Contact Us or Submit a Support Ticket'}
          </h2>
          <p className="mt-3 text-base sm:text-lg text-slate-600">
            {ar
              ? 'عندك استفسار أو اقتراح أو محتاج مساعدة؟ ابعتلنا رسالة مباشرة على الإيميل الرسمي وهنرد عليك في أسرع وقت.'
              : 'Have a question, business inquiry, or need support? Send us a direct ticket to our official email.'}
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.45 }}
          className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
        >
          {/* Official Contact Info Card */}
          <div className="lg:col-span-5 rounded-3xl bg-[#0F4C5C] text-white p-6 sm:p-8 shadow-xl shadow-[#0F4C5C]/15 flex flex-col justify-between gap-6">
            <div className="space-y-6">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#FCD34D]">
                  {OFFICIAL_BUSINESS_NAME}
                </p>
                <h3 className="mt-1 text-2xl font-black">
                  {ar ? 'قنوات التواصل الرسمية' : 'Official Contact Channels'}
                </h3>
                <p className="mt-2 text-sm text-white/80 leading-relaxed">
                  {ar
                    ? 'للتعاقدات، استفسارات العيادات والبلوجرز، أو أي تذكرة دعم فني — تواصل معنا مباشرة.'
                    : 'For clinic partnerships, creator inquiries, or support tickets — reach out directly.'}
                </p>
              </div>

              {/* Official Email Box */}
              <div className="rounded-2xl bg-white/10 border border-white/15 p-4 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#F59E0B] text-slate-950 flex items-center justify-center shrink-0">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-white/75 font-semibold">
                      {ar ? 'البريد الإلكتروني الرسمي' : 'Official Email'}
                    </p>
                    <p className="text-sm font-black text-white">{OFFICIAL_BUSINESS_NAME}</p>
                    <a
                      href={`mailto:${OFFICIAL_BUSINESS_EMAIL}`}
                      className="text-sm font-mono text-[#FCD34D] hover:underline break-all"
                      dir="ltr"
                    >
                      {OFFICIAL_BUSINESS_EMAIL}
                    </a>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold text-white transition cursor-pointer"
                >
                  {copiedEmail ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
                  <span>
                    {copiedEmail
                      ? ar
                        ? 'تم نسخ الإيميل!'
                        : 'Email copied!'
                      : ar
                        ? 'نسخ البريد الإلكتروني'
                        : 'Copy Email Address'}
                  </span>
                </button>
              </div>

              {/* WhatsApp Support */}
              <a
                href={buildPlatformWhatsAppUrl(
                  ar
                    ? 'مرحباً فريق Refira Business، لدي استفسار بخصوص المنصة'
                    : 'Hello Refira Business team, I have a question about the platform'
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-2xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 p-4 transition"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-emerald-200 font-semibold">
                    {ar ? 'واتساب الدعم المباشر' : 'Direct WhatsApp Support'}
                  </p>
                  <p className="text-base font-black text-white" dir="ltr">
                    {PLATFORM_WHATSAPP_LOCAL}
                  </p>
                </div>
              </a>
            </div>

            {/* Direct Account Shortcut */}
            <div className="pt-5 border-t border-white/15 space-y-2.5">
              <p className="text-xs font-semibold text-white/80">
                {ar ? 'جاهز تبدأ على المنصة مباشرة؟' : 'Ready to get started right away?'}
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-white text-[#0F4C5C] hover:bg-slate-100 text-xs sm:text-sm font-extrabold transition"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{ar ? 'تسجيل الدخول' : 'Sign In'}</span>
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#F59E0B] text-slate-950 hover:bg-[#D97706] hover:text-white text-xs sm:text-sm font-extrabold transition"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{ar ? 'إنشاء حساب' : 'Create Account'}</span>
                </Link>
              </div>
            </div>
          </div>

          {/* Ticket / Message Form Card */}
          <div className="lg:col-span-7 bg-white rounded-3xl shadow-xl shadow-slate-200/70 border border-slate-200/90 p-6 sm:p-8 lg:p-10">
            {submittedTicket ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-6 space-y-5">
                <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <CheckCircle2 className="w-9 h-9" />
                </div>
                <div>
                  <h3 className="text-2xl font-black text-[#0F4C5C]">
                    {ar ? `تم تجهيز تذكرتك يا ${submittedTicket.name}!` : `Your ticket is ready, ${submittedTicket.name}!`}
                  </h3>
                  <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-md mx-auto">
                    {ar
                      ? `تم فتح برنامج الإيميل لإرسال رسالتك إلى ${OFFICIAL_BUSINESS_EMAIL}. لو مافتحش تلقائياً، اضغط على الزرار تحت.`
                      : `Your email app was opened to send this ticket to ${OFFICIAL_BUSINESS_EMAIL}. If it didn't open automatically, click below.`}
                  </p>
                </div>

                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm font-bold text-slate-700">
                  <Ticket className="w-4 h-4 text-[#0F4C5C]" />
                  <span>{ar ? 'رقم التذكرة:' : 'Ticket ID:'}</span>
                  <span className="font-mono text-[#0F4C5C]" dir="ltr">
                    #{submittedTicket.code}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full sm:w-auto pt-2">
                  <a
                    href={submittedTicket.mailtoUrl}
                    className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-xl bg-[#0F4C5C] hover:bg-[#0A3743] text-white font-extrabold text-sm transition w-full sm:w-auto"
                  >
                    <Mail className="w-4 h-4 text-[#FCD34D]" />
                    <span>{ar ? 'إرسال عبر البريد الإلكتروني' : 'Open Email App'}</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center justify-center min-h-[48px] px-5 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm transition w-full sm:w-auto cursor-pointer"
                  >
                    {ar ? 'إرسال رسالة أخرى' : 'Send Another Message'}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="flex items-center gap-2.5 pb-2 border-b border-slate-100">
                  <Ticket className="w-5 h-5 text-[#F59E0B]" />
                  <h3 className="text-lg sm:text-xl font-black text-[#0F4C5C]">
                    {ar ? 'ابعت رسالة أو تذكرة إلى Refira Business' : 'Send a Message / Ticket to Refira Business'}
                  </h3>
                </div>

                {error && (
                  <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-semibold">
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="tkt-name" className="block text-sm font-bold text-slate-800 mb-1.5">
                      {ar ? 'الاسم الكامل' : 'Full Name'} <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="tkt-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={ar ? 'مثال: د. أحمد منصور' : 'e.g. Dr. Ahmed Mansour'}
                      className={inputClasses}
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="tkt-email" className="block text-sm font-bold text-slate-800 mb-1.5">
                      {ar ? 'البريد الإلكتروني' : 'Your Email'} <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="tkt-email"
                      type="email"
                      dir="ltr"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className={`${inputClasses} text-start`}
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="tkt-phone" className="block text-sm font-bold text-slate-800 mb-1.5">
                      {ar ? 'رقم الموبايل / واتساب (اختياري)' : 'Phone / WhatsApp (Optional)'}
                    </label>
                    <input
                      id="tkt-phone"
                      type="tel"
                      dir="ltr"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="01012345678"
                      className={`${inputClasses} text-start`}
                    />
                  </div>

                  <div>
                    <label htmlFor="tkt-category" className="block text-sm font-bold text-slate-800 mb-1.5">
                      {ar ? 'نوع الرسالة' : 'Subject / Category'}
                    </label>
                    <select
                      id="tkt-category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className={inputClasses}
                    >
                      {categories.map((c) => (
                        <option key={c.value} value={c.value}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="tkt-message" className="block text-sm font-bold text-slate-800 mb-1.5">
                    {ar ? 'تفاصيل الرسالة أو التذكرة' : 'Message / Ticket Details'}{' '}
                    <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    id="tkt-message"
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={
                      ar
                        ? 'اكتب استفسارك أو تفاصيل المشكلة هنا وهنتواصل معاك فوراً...'
                        : 'Write your message or inquiry here and our team will respond promptly...'
                    }
                    className={`${inputClasses} resize-y min-h-[120px]`}
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 min-h-[54px] px-6 py-3.5 rounded-2xl bg-[#0F4C5C] hover:bg-[#0A3743] text-white font-extrabold text-base shadow-md shadow-[#0F4C5C]/20 transition-all cursor-pointer"
                >
                  <Send className="w-5 h-5 text-[#FCD34D]" />
                  <span>{ar ? 'إرسال الرسالة إلى Refira Business' : 'Send Ticket to Refira Business'}</span>
                </button>
              </form>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
