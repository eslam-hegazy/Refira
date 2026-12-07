import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Globe, Megaphone, Stethoscope } from 'lucide-react';
import { RefiraLogo } from '../../components/common/RefiraLogo';
import { useLanguage } from '../../app/providers/LanguageContext';
import { api, extractErrorMessage } from '../../services/api/client';

export function RegisterPage() {
  const { lang, toggleLang } = useLanguage();
  const [accountType, setAccountType] = useState<'DOCTOR' | 'BLOGGER'>('DOCTOR');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [whatsappPhone, setWhatsappPhone] = useState('');
  const [clinicName, setClinicName] = useState('');
  const [specialty, setSpecialty] = useState('DERMATOLOGY');
  const [city, setCity] = useState('Cairo');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.post('/api/v1/auth/register', {
        accountType,
        fullName,
        email,
        password,
        whatsappPhone,
        ...(accountType === 'DOCTOR' ? { clinicName, specialty, city, licenseNumber } : {}),
      });
      setSuccess(true);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      <header className="h-16 px-4 sm:px-8 flex items-center justify-between max-w-4xl w-full mx-auto">
        <RefiraLogo size="md" showSub />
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
        <div className="w-full max-w-xl bg-white rounded-3xl shadow-xl border border-slate-200/80 p-6 sm:p-8">
          {success ? (
            <div className="text-center py-8 space-y-4">
              <CheckCircle2 className="w-16 h-16 text-emerald-600 mx-auto" />
              <h2 className="text-2xl font-black text-[#0F4C5C]">
                {lang === 'ar' ? 'تم استلام طلب التسجيل!' : 'Registration Submitted!'}
              </h2>
              <p className="text-sm text-slate-600">
                {lang === 'ar'
                  ? 'حسابك الآن قيد مراجعة الإدارة لتوثيق البيانات، وسنتواصل معك فور التفعيل.'
                  : 'Your account is pending admin verification. We will notify you once activated.'}
              </p>
              <Link
                to="/login"
                className="inline-block px-6 py-3 rounded-xl bg-[#0F4C5C] text-white font-bold"
              >
                {lang === 'ar' ? 'العودة لتسجيل الدخول' : 'Back to Sign In'}
              </Link>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-black text-[#0F4C5C]">
                {lang === 'ar' ? 'إنشاء حساب جديد' : 'Create Account'}
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                {lang === 'ar'
                  ? 'اختر نوع الحساب (الاستقبال يتم إنشاؤه من داخل حساب الدكتور)'
                  : 'Choose your account type (Receptionists are added by the Doctor)'}
              </p>

              {/* Tabs */}
              <div className="grid grid-cols-2 gap-3 mt-5 p-1.5 bg-[#EAF4F6] rounded-2xl">
                <button
                  type="button"
                  onClick={() => setAccountType('DOCTOR')}
                  className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-extrabold transition-all ${
                    accountType === 'DOCTOR' ? 'bg-[#0F4C5C] text-white shadow-sm' : 'text-[#0F4C5C]'
                  }`}
                >
                  <Stethoscope className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'دكتور / عيادة' : 'Doctor / Clinic'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAccountType('BLOGGER')}
                  className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-extrabold transition-all ${
                    accountType === 'BLOGGER' ? 'bg-[#0F4C5C] text-white shadow-sm' : 'text-[#0F4C5C]'
                  }`}
                >
                  <Megaphone className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'بلوجر / صانع محتوى' : 'Blogger / Creator'}</span>
                </button>
              </div>

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {lang === 'ar' ? 'الاسم الكامل' : 'Full Name'}
                    </label>
                    <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0F4C5C] focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {lang === 'ar' ? 'رقم الواتساب' : 'WhatsApp Phone'}
                    </label>
                    <input type="tel" required value={whatsappPhone} onChange={(e) => setWhatsappPhone(e.target.value)} placeholder="01xxxxxxxxx" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0F4C5C] focus:outline-none" />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {lang === 'ar' ? 'البريد الإلكتروني' : 'Email'}
                    </label>
                    <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0F4C5C] focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {lang === 'ar' ? 'كلمة المرور' : 'Password'}
                    </label>
                    <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0F4C5C] focus:outline-none" />
                  </div>
                </div>

                {accountType === 'DOCTOR' && (
                  <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {lang === 'ar' ? 'اسم العيادة' : 'Clinic Name'}
                      </label>
                      <input required value={clinicName} onChange={(e) => setClinicName(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0F4C5C] focus:outline-none" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {lang === 'ar' ? 'التخصص' : 'Specialty'}
                      </label>
                      <select value={specialty} onChange={(e) => setSpecialty(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0F4C5C] focus:outline-none bg-white">
                        <option value="DERMATOLOGY">{lang === 'ar' ? 'جلدية وليزر' : 'Dermatology & Laser'}</option>
                        <option value="DENTAL">{lang === 'ar' ? 'أسنان وتجميل' : 'Dental & Cosmetic'}</option>
                        <option value="PLASTIC_SURGERY">{lang === 'ar' ? 'جراحة تجميل' : 'Plastic Surgery'}</option>
                        <option value="NUTRITION">{lang === 'ar' ? 'تغذية وعلاج السمنة' : 'Nutrition'}</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {lang === 'ar' ? 'المدينة' : 'City'}
                      </label>
                      <input required value={city} onChange={(e) => setCity(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0F4C5C] focus:outline-none" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {lang === 'ar' ? 'رقم الترخيص / الكارنيه' : 'License Number'}
                      </label>
                      <input value={licenseNumber} onChange={(e) => setLicenseNumber(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0F4C5C] focus:outline-none" />
                    </div>
                  </div>
                )}

                {error && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 font-extrabold transition-colors disabled:opacity-60"
                >
                  {submitting ? '...' : lang === 'ar' ? 'إرسال طلب التسجيل' : 'Submit Registration'}
                </button>
              </form>

              <p className="mt-5 text-center text-sm text-slate-600">
                {lang === 'ar' ? 'لديك حساب بالفعل؟ ' : 'Already have an account? '}
                <Link to="/login" className="font-extrabold text-[#0F4C5C] hover:underline">
                  {lang === 'ar' ? 'تسجيل الدخول' : 'Sign In'}
                </Link>
              </p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
