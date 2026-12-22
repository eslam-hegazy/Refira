import { Link } from 'react-router-dom';
import { useLanguage } from '../../app/providers/LanguageContext';

export function NotFoundPage() {
  const { lang } = useLanguage();
  return (
    <div className="max-w-lg mx-auto px-4 py-24 text-center space-y-4">
      <h1 className="text-5xl font-black text-[#0F4C5C]">404</h1>
      <p className="text-sm text-slate-600">
        {lang === 'ar' ? 'الصفحة غير موجودة' : 'Page not found'}
      </p>
      <Link to="/" className="inline-block px-6 py-3 rounded-xl bg-[#F59E0B] text-slate-950 font-extrabold text-sm">
        {lang === 'ar' ? 'العودة للرئيسية' : 'Back Home'}
      </Link>
    </div>
  );
}
