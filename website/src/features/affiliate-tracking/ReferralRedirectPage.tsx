import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { WebsiteLayout } from '../../components/layout/WebsiteLayout';
import { Skeleton, SkeletonGroup } from '../../components/ui/Skeleton';
import { Spinner } from '../../components/ui/Spinner';
import { saveAttribution, saveClinicAttribution } from './attribution';
import { useLanguage } from '../../app/providers/LanguageContext';
import { api, extractErrorMessage } from '../../services/api/client';
import type { ApiResponse, ResolveReferral } from '../../services/api/types';

export function ReferralRedirectPage() {
  const { refCode } = useParams();
  const navigate = useNavigate();
  const { lang } = useLanguage();
  const [error, setError] = useState('');

  useEffect(() => {
    if (!refCode) {
      setError(lang === 'ar' ? 'رابط الإحالة غير صالح أو منتهي' : 'Referral link is invalid or expired');
      return;
    }
    setError('');
    api
      .get<ApiResponse<ResolveReferral>>(`/api/v1/public/r/${encodeURIComponent(refCode)}`)
      .then((res) => {
        const d = res.data.data;
        if (d.linkType === 'CLINIC' || (!d.offerToken && d.clinicToken)) {
          if (d.clinicToken) {
            saveClinicAttribution(d.clinicToken, d.refCode, d.attributionWindowDays || 14);
            navigate(`/clinics/${encodeURIComponent(d.clinicToken)}`, { replace: true });
            return;
          }
        }
        if (d.offerToken) {
          saveAttribution(d.offerToken, d.refCode, d.attributionWindowDays || 14);
          navigate(`/offers/${encodeURIComponent(d.offerToken)}`, { replace: true });
          return;
        }
        navigate('/offers', { replace: true });
      })
      .catch((err) => {
        setError(extractErrorMessage(err, lang === 'ar' ? 'رابط الإحالة غير صالح أو منتهي' : 'Referral link is invalid or expired'));
      });
  }, [refCode, navigate, lang]);

  return (
    <WebsiteLayout>
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        {error ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-xs space-y-4 rf-fade-in">
            <h1 className="text-xl font-black text-rose-700">{error}</h1>
            <Link to="/offers" className="inline-block px-6 py-3 rounded-xl bg-[#0F4C5C] text-white font-bold text-sm">
              {lang === 'ar' ? 'تصفح جميع العروض' : 'Browse All Offers'}
            </Link>
          </div>
        ) : (
          <SkeletonGroup
            className="bg-white rounded-3xl border border-slate-200 p-8 shadow-xs space-y-5"
            label={lang === 'ar' ? 'جاري توجيهك للعرض...' : 'Redirecting to your offer...'}
          >
            <div className="mx-auto w-14 h-14 rounded-2xl bg-[#EAF4F6] text-[#0F4C5C] flex items-center justify-center">
              <Spinner className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <p className="text-base font-black text-[#0F4C5C]">
                {lang === 'ar' ? 'جاري توجيهك للعرض...' : 'Redirecting to your offer...'}
              </p>
              <p className="text-xs text-slate-500">
                {lang === 'ar' ? 'يتم التحقق من رابط الإحالة وتجهيز تفاصيل العرض' : 'Verifying referral link and preparing offer details'}
              </p>
            </div>
            <div className="space-y-2.5 pt-2 max-w-xs mx-auto">
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-3/4 mx-auto" />
            </div>
          </SkeletonGroup>
        )}
      </div>
    </WebsiteLayout>
  );
}
