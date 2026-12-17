import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Save } from 'lucide-react';
import { useLanguage } from '../../../app/providers/LanguageContext';
import { api, extractErrorMessage } from '../../../services/api/client';
import type { ApiResponse, PlatformSetting } from '../../../services/api/types';

const SETTING_LABELS: Record<string, { ar: string; en: string }> = {
  min_payout_amount: { ar: 'الحد الأدنى لسحب البلوجر (جنيه)', en: 'Blogger Minimum Withdrawal (EGP)' },
  max_payout_amount: { ar: 'الحد الأقصى لسحب البلوجر الواحد (جنيه)', en: 'Blogger Maximum Single Withdrawal (EGP)' },
  min_settlement_amount: { ar: 'الحد الأدنى لتحويل/شحن الدكتور (جنيه)', en: 'Doctor Minimum Transfer / Top-up (EGP)' },
  max_settlement_amount: { ar: 'الحد الأقصى لتحويل/شحن الدكتور الواحد (جنيه)', en: 'Doctor Maximum Single Transfer (EGP)' },
  default_clinic_credit_limit: { ar: 'الحد الائتماني الافتراضي للعيادات (جنيه)', en: 'Default Clinic Credit Limit (EGP)' },
  max_featured_services_per_clinic: { ar: 'الحد الأقصى للعروض المميزة لكل عيادة', en: 'Max Featured Services per Clinic' },
  min_blogger_commission_percent: { ar: 'الحد الأدنى لعمولة البلوجر (%)', en: 'Minimum Blogger Commission (%)' },
  platform_fee_percent: { ar: 'نسبة عمولة المنصة (%)', en: 'Refira Platform Fee (%)' },
  max_strikes_before_suspend: { ar: 'عدد المخالفات قبل إيقاف العيادة', en: 'Max Strikes Before Clinic Suspension' },
  no_show_alert_threshold_percent: { ar: 'نسبة الـ No-Show لتنبيه الإدارة (%)', en: 'No-Show Alert Threshold (%)' },
  refira_instapay_account: { ar: 'حساب InstaPay الرسمي للمنصة', en: 'Official Refira InstaPay Account' },
  refira_ewallet_number: { ar: 'رقم المحفظة الإلكترونية الرسمي للمنصة', en: 'Official Refira E-Wallet Number' },
};

export function AdminSettingsPage() {
  const { lang } = useLanguage();
  const [settings, setSettings] = useState<PlatformSetting[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    api.get<ApiResponse<PlatformSetting[]>>('/api/v1/admin/settings').then((r) => {
      setSettings(r.data.data);
      const map: Record<string, string> = {};
      r.data.data.forEach((s) => (map[s.key] = s.value));
      setDrafts(map);
    });
  }, []);

  const save = async (key: string) => {
    setFeedback(null);
    try {
      await api.put(`/api/v1/admin/settings/${key}`, { value: drafts[key] });
      const label = SETTING_LABELS[key]?.[lang] ?? key;
      setFeedback({
        type: 'ok',
        text: lang === 'ar' ? `تم حفظ "${label}" بنجاح` : `Saved "${label}" successfully`,
      });
    } catch (err) {
      setFeedback({ type: 'err', text: extractErrorMessage(err) });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-[#0F4C5C]">
          {lang === 'ar' ? 'إعدادات المنصة والحدود والعمولات' : 'Platform Settings, Limits & Fees'}
        </h1>
        <p className="text-sm text-slate-500">
          {lang === 'ar'
            ? 'تحكم في حدود السحب للبلوجر، حدود التحويل والائتمان للدكتور، حد العروض المميزة، والعمولات وحسابات الدفع'
            : 'Configure Blogger withdrawal limits, Doctor transfer & credit limits, featured offers cap, commissions, and payment accounts'}
        </p>
      </div>

      {feedback && (
        <div
          role="alert"
          className={`flex items-center gap-2 p-3.5 rounded-2xl text-xs font-bold border ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="grid gap-3">
        {settings.map((s) => {
          const title = SETTING_LABELS[s.key]?.[lang];
          return (
            <div
              key={s.key}
              className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <p className="text-sm font-extrabold text-slate-900">{title ?? s.key}</p>
                <p className="font-mono text-[11px] font-bold text-[#0F4C5C]">{s.key}</p>
                {s.description && <p className="text-xs text-slate-500 mt-0.5">{s.description}</p>}
              </div>
              <div className="flex gap-2">
                <input
                  value={drafts[s.key] ?? ''}
                  onChange={(e) => setDrafts((p) => ({ ...p, [s.key]: e.target.value }))}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm w-44"
                />
                <button
                  type="button"
                  onClick={() => save(s.key)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F4C5C] hover:bg-[#0A3743] text-white text-xs font-bold cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'حفظ' : 'Save'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
