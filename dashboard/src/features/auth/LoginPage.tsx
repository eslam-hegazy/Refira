import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Globe, Lock, Mail, MessageCircle, ShieldCheck } from 'lucide-react';
import { RefiraLogo } from '../../components/common/RefiraLogo';
import { LoadingButton } from '../../components/ui/Spinner';
import { PasswordInput } from '../../components/ui/PasswordInput';
import { getHomeRouteForRole, useAuth } from '../../app/providers/AuthContext';
import { useLanguage } from '../../app/providers/LanguageContext';
import { buildSupportWhatsappUrl, usePublicPlatformConfig } from '../../lib/utils/supportWhatsapp';
import { extractErrorMessage } from '../../services/api/client';

export function LoginPage() {
  const { login } = useAuth();
  const { lang, toggleLang } = useLanguage();
  const { supportWhatsappPhone } = usePublicPlatformConfig();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      navigate(getHomeRouteForRole(user.role), { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, lang === 'ar' ? 'بيانات الدخول غير صحيحة' : 'Invalid credentials'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      <header className="h-16 px-4 sm:px-8 flex items-center justify-between max-w-6xl w-full mx-auto">
        <Link to="/" className="inline-flex items-center hover:opacity-90 transition">
          <RefiraLogo size="md" showSub />
        </Link>
        <button
          type="button"
          onClick={toggleLang}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-[#0F4C5C] hover:bg-[#EAF4F6]"
        >
          <Globe className="w-4 h-4" />
          <span>{lang === 'ar' ? 'English' : 'العربية'}</span>
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-4xl grid lg:grid-cols-2 bg-white rounded-3xl shadow-xl border border-slate-200/80 overflow-hidden">
          {/* Brand Panel matching Landing Hero */}
          <div className="bg-gradient-to-br from-[#0F4C5C] via-[#0F4C5C] to-[#0A3743] text-white p-8 sm:p-10 flex flex-col justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-[#FCD34D] text-xs font-bold mb-6">
                <ShieldCheck className="w-4 h-4" />
                {lang === 'ar' ? 'بوابة موحدة لكل الأدوار' : 'Unified Multi-Role Portal'}
              </span>
              <h1 className="text-2xl sm:text-3xl font-black leading-snug">
                {lang === 'ar'
                  ? 'أدر عيادتك، عروضك، وحجوزاتك المؤكدة من مكان واحد'
                  : 'Manage clinics, offers, links & verified bookings in one place'}
              </h1>
              <p className="mt-3 text-sm text-white/80 leading-relaxed">
                {lang === 'ar'
                  ? 'دخول موحد للإدارة، الأطباء، موظفي الاستقبال، وصناع المحتوى — يتم توجيهك تلقائياً لمساحتك الخاصة.'
                  : 'Single sign-in for Admins, Doctors, Receptionists, and Bloggers — automatically routed to your workspace.'}
              </p>
            </div>
            <div className="mt-8 pt-6 border-t border-white/15 grid grid-cols-2 gap-3 text-xs text-white/80">
              <div className="bg-white/10 rounded-xl p-3">
                <p className="font-extrabold text-[#F59E0B]">QR + OTP</p>
                <p className="mt-0.5">{lang === 'ar' ? 'تأكيد حضور فوري' : 'Instant check-in'}</p>
              </div>
              <div className="bg-white/10 rounded-xl p-3">
                <p className="font-extrabold text-[#F59E0B]">InstaPay</p>
                <p className="mt-0.5">{lang === 'ar' ? 'تسويات وسحب شفاف' : 'Transparent payouts'}</p>
              </div>
            </div>
          </div>

          {/* Login Form */}
          <div className="p-8 sm:p-10 flex flex-col justify-center">
            <h2 className="text-2xl font-black text-slate-900">
              {lang === 'ar' ? 'تسجيل الدخول' : 'Sign In'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {lang === 'ar' ? 'أدخل بريدك الإلكتروني وكلمة المرور' : 'Enter your email and password'}
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {lang === 'ar' ? 'البريد الإلكتروني' : 'Email'}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@clinic.com"
                    className="w-full ps-10 pe-4 py-3 rounded-xl border border-slate-300 focus:border-[#0F4C5C] focus:ring-2 focus:ring-[#0F4C5C]/15 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    {lang === 'ar' ? 'كلمة المرور' : 'Password'}
                  </label>
                  <a
                    href={buildSupportWhatsappUrl(
                      supportWhatsappPhone,
                      lang === 'ar'
                        ? `مرحباً دعم ريفيرا، نسيت كلمة المرور لحسابي${email ? ` (${email})` : ''} وأحتاج كلمة مرور مؤقتة للدخول.`
                        : `Hello Refira Support, I forgot my password${email ? ` (${email})` : ''} and need a temporary password to sign in.`
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-700 hover:underline"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'نسيت كلمة المرور؟ تواصل مع الدعم' : 'Forgot password? Contact Support'}</span>
                  </a>
                </div>
                <PasswordInput
                  icon={<Lock className="w-4 h-4" />}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full py-3 rounded-xl border border-slate-300 focus:border-[#0F4C5C] focus:ring-2 focus:ring-[#0F4C5C]/15 focus:outline-none"
                />
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
                  {error}
                </div>
              )}

              <LoadingButton
                type="submit"
                loading={submitting}
                loadingText={lang === 'ar' ? 'جاري الدخول...' : 'Signing in...'}
                className="w-full py-3.5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 font-extrabold shadow-sm transition-colors min-h-[48px]"
              >
                {lang === 'ar' ? 'دخول للوحة التحكم' : 'Sign In'}
              </LoadingButton>
            </form>

            <p className="mt-6 text-center text-sm text-slate-600">
              {lang === 'ar' ? 'ليس لديك حساب؟ ' : "Don't have an account? "}
              <Link to="/register" className="font-extrabold text-[#0F4C5C] hover:underline">
                {lang === 'ar' ? 'سجّل كدكتور أو بلوجر' : 'Register as Doctor or Blogger'}
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
