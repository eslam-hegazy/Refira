import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { WebsiteLayout } from '../../components/layout/WebsiteLayout';
import { saveAttribution } from './attribution';
import { useLanguage } from '../../app/providers/LanguageContext';
import { api, extractErrorMessage } from '../../services/api/client';
import type { ApiResponse, ResolveReferral } from '../../services/api/types';

export function ReferralRedirectPage() {
  const { refCode } = useParams();
  const navigate = useNavigate();
  const { lang } = useLanguage();
  const [error, setError] = useState('');

  useEffect(() => {
    if (!refCode) return;
    api
      .get<ApiResponse<ResolveReferral>>(`/api/v1/public/r/${encodeURIComponent(refCode)}`)
      .then((res) => {
        const d = res.data.data;
        saveAttribution(d.offerToken, d.refCode, d.attributionWindowDays || 14);
        // Strictly navigate to clean, encrypted internal offer path (no raw IDs, no open redirect)
        navigate(`/offers/${encodeURIComponent(d.offerToken)}`, { replace: true });
      })
      .catch((err) => {
        setError(extractErrorMessage(err, lang === 'ar' ? 'رابط الإحالة غير صالح أو منتهي' : 'Referral link is invalid or expired'));
      });
  }, [refCode, navigate, lang]);

  return (
    <WebsiteLayout>
      <div className="max-w-lg mx-auto px-4 py-24 text-center space-y-4">
        {error ? (
          <>
            <h1 className="text-xl font-black text-rose-700">{error}</h1>
            <Link to="/offers" className="inline-block px-6 py-3 rounded-xl bg-[#0F4C5C] text-white font-bold text-sm">
              {lang === 'ar' ? 'تصفح جميع العروض' : 'Browse All Offers'}
            </Link>
          </>
        ) : (
          <p className="text-sm font-bold text-[#0F4C5C] animate-pulse">
            {lang === 'ar' ? 'جاري توجيهك للعرض...' : 'Redirecting to your offer...'}
          </p>
        )}
      </div>
    </WebsiteLayout>
  );
}
