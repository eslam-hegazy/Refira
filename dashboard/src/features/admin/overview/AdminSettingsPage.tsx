import { useEffect, useState } from 'react';
import { Award, Calculator, DatabaseBackup, Download, Layers, Percent, Save, Upload } from 'lucide-react';
import { Skeleton, SkeletonGroup } from '../../../components/ui/Skeleton';
import { LoadingButton, Spinner } from '../../../components/ui/Spinner';
import { TelegramConnectCard } from '../../../components/common/TelegramConnectCard';
import { useAuth } from '../../../app/providers/AuthContext';
import { useLanguage } from '../../../app/providers/LanguageContext';
import { tCurrency, tSetting } from '../../../lib/i18n/labels';
import { api, extractErrorMessage } from '../../../services/api/client';
import type { ApiResponse, PlatformSetting } from '../../../services/api/types';

export function AdminSettingsPage() {
  const { user } = useAuth();
  const { lang } = useLanguage();
  const cur = tCurrency(lang);
  const [settings, setSettings] = useState<PlatformSetting[]>([]);
  const [loading, setLoading] = useState(true);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [samplePrice, setSamplePrice] = useState<number>(1000);
  const [savingSplit, setSavingSplit] = useState(false);
  const [savingTiers, setSavingTiers] = useState(false);
  const [tierStats, setTierStats] = useState<{
    tier1Count: number;
    tier2Count: number;
    tier3Count: number;
    tier1MaxSeats: number;
  } | null>(null);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get<ApiResponse<PlatformSetting[]>>('/api/v1/admin/settings')
      .then((r) => {
        if (!active) return;
        setSettings(r.data.data);
        const map: Record<string, string> = {};
        r.data.data.forEach((s) => (map[s.key] = s.value));
        setDrafts(map);
      })
      .catch((err) => {
        if (active) setMsg({ type: 'err', text: extractErrorMessage(err) });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    api
      .get<ApiResponse<{ tier1Count: number; tier2Count: number; tier3Count: number; tier1MaxSeats: number }>>(
        '/api/v1/admin/users/blogger-tier-stats'
      )
      .then((r) => {
        if (active) setTierStats(r.data.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const save = async (key: string) => {
    if (savingKey === key) return;
    setMsg(null);
    setSavingKey(key);
    const meta = tSetting(key, undefined, lang);
    try {
      await api.put(`/api/v1/admin/settings/${key}`, { value: drafts[key] });
      setMsg({ type: 'ok', text: lang === 'ar' ? `تم حفظ "${meta.title}" بنجاح` : `Saved "${meta.title}"` });
    } catch (err) {
      setMsg({ type: 'err', text: extractErrorMessage(err) });
    } finally {
      setSavingKey(null);
    }
  };

  const saveCommissionSplit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingSplit) return;
    setMsg(null);
    setSavingSplit(true);
    try {
      await Promise.all([
        api.put('/api/v1/admin/settings/platform_fee_percent', { value: drafts['platform_fee_percent'] ?? '5.00' }),
        api.put('/api/v1/admin/settings/min_blogger_commission_percent', {
          value: drafts['min_blogger_commission_percent'] ?? '10.00',
        }),
      ]);
      setMsg({
        type: 'ok',
        text:
          lang === 'ar'
            ? 'تم حفظ توزيع العمولات (نسبة المنصة + الحد الأدنى للبلوجر) بنجاح ✓'
            : 'Commission split (Platform Fee + Min Blogger Commission) saved ✓',
      });
    } catch (err) {
      setMsg({ type: 'err', text: extractErrorMessage(err) });
    } finally {
      setSavingSplit(false);
    }
  };

  const saveTierSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingTiers) return;
    setMsg(null);
    setSavingTiers(true);
    try {
      await Promise.all([
        api.put('/api/v1/admin/settings/blogger_tier1_max_seats', { value: drafts['blogger_tier1_max_seats'] ?? '20' }),
        api.put('/api/v1/admin/settings/blogger_tier_step_percent', { value: drafts['blogger_tier_step_percent'] ?? '1.50' }),
        api.put('/api/v1/admin/settings/doctor_referral_percent', { value: drafts['doctor_referral_percent'] ?? '0.50' }),
      ]);
      const statsRes = await api.get<ApiResponse<{ tier1Count: number; tier2Count: number; tier3Count: number; tier1MaxSeats: number }>>(
        '/api/v1/admin/users/blogger-tier-stats'
      );
      setTierStats(statsRes.data.data);
      setMsg({
        type: 'ok',
        text:
          lang === 'ar'
            ? 'تم حفظ إعدادات ليفلات البلوجرز وإحالة الدكاترة بنجاح ✓'
            : 'Blogger tiers & doctor referral settings saved ✓',
      });
    } catch (err) {
      setMsg({ type: 'err', text: extractErrorMessage(err) });
    } finally {
      setSavingTiers(false);
    }
  };

  const platformPct = Number(drafts['platform_fee_percent'] ?? 4) || 0;
  const bloggerPct = Number(drafts['min_blogger_commission_percent'] ?? 12) || 0;
  const tierStepPct = Number(drafts['blogger_tier_step_percent'] ?? 1.5) || 0;
  const doctorRefPct = Number(drafts['doctor_referral_percent'] ?? 0.5) || 0;
  const tier1SeatsCap = Number(drafts['blogger_tier1_max_seats'] ?? 20) || 0;
  const l1Rate = bloggerPct;
  const l2Rate = Math.max(0, Math.round((bloggerPct - tierStepPct) * 100) / 100);
  const l3Rate = Math.max(0, Math.round((bloggerPct - tierStepPct * 2) * 100) / 100);
  const totalPct = platformPct + bloggerPct;
  const platformShare = Math.round(samplePrice * (platformPct / 100) * 100) / 100;
  const bloggerShare = Math.round(samplePrice * (bloggerPct / 100) * 100) / 100;
  const totalClinicCharge = Math.round((platformShare + bloggerShare) * 100) / 100;
  const clinicNet = Math.max(0, Math.round((samplePrice - totalClinicCharge) * 100) / 100);

  const downloadBackup = async () => {
    if (exporting) return;
    setExporting(true);
    setMsg(null);
    try {
      const res = await api.get<Blob>('/api/v1/admin/backup/export', { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `refira-backup-${new Date().toISOString().slice(0, 10)}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setMsg({
        type: 'ok',
        text: lang === 'ar'
          ? 'تم تحميل النسخة الاحتياطية المضغوطة (.ZIP) بنجاح! احتفظ بها في مكان آمن أو Google Drive.'
          : 'Compressed database backup (.ZIP) downloaded successfully!',
      });
    } catch (err) {
      setMsg({ type: 'err', text: extractErrorMessage(err) });
    } finally {
      setExporting(false);
    }
  };

  const importBackup = async (file: File | undefined) => {
    if (!file || importing) return;
    setImporting(true);
    setMsg(null);
    try {
      const form = new FormData();
      form.append('file', file);
      await api.post('/api/v1/admin/backup/import', form);
      setMsg({
        type: 'ok',
        text: lang === 'ar' ? 'تم استعادة البيانات من النسخة الاحتياطية بنجاح ✓' : 'Backup data imported successfully ✓',
      });
    } catch (err) {
      setMsg({ type: 'err', text: extractErrorMessage(err) });
    } finally {
      setImporting(false);
    }
  };

  const otherSettings = settings.filter(
    (s) =>
      s.key !== 'platform_fee_percent' &&
      s.key !== 'min_blogger_commission_percent' &&
      s.key !== 'blogger_tier1_max_seats' &&
      s.key !== 'blogger_tier_step_percent' &&
      s.key !== 'doctor_referral_percent'
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-[#0F4C5C]">
          {lang === 'ar' ? 'إعدادات المنصة والعمولات' : 'Platform Settings & Commissions'}
        </h1>
        <p className="text-sm text-slate-500">
          {lang === 'ar'
            ? 'تحكم في توزيع العمولات بين المنصة والبلوجر، الحدود الائتمانية، وحسابات إنستاباي والمحفظة'
            : 'Configure platform + blogger commission split, credit limits, and payment accounts'}
        </p>
      </div>

      <TelegramConnectCard
        subtitleAr="اربط حساب السوبر أدمن ببوت تليجرام لتصلك إشعارات فورية ومجانية عند تسجيل دكتور/بلوجر جديد أو طلب سحب أو تسوية."
        subtitleEn="Link Super Admin Telegram to get instant free alerts for new signups, payouts, and settlements."
      />

      {msg && (
        <div
          className={`p-3.5 rounded-xl text-xs font-bold ${
            msg.type === 'ok' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'
          }`}
        >
          {msg.text}
        </div>
      )}

      {loading ? (
        <SkeletonGroup className="space-y-6" label={lang === 'ar' ? 'جاري تحميل الإعدادات...' : 'Loading settings...'}>
          {/* Commission Split Card Skeleton */}
          <div className="bg-white rounded-2xl border-2 border-slate-200 p-5 sm:p-6 space-y-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Skeleton className="w-10 h-10 rounded-xl shrink-0" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-56" />
                  <Skeleton className="h-3 w-80 max-w-full" />
                </div>
              </div>
              <Skeleton className="h-6 w-36 rounded-full" />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              {Array.from({ length: 2 }).map((_, i) => (
                <div key={i} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <Skeleton className="h-3 w-40" />
                  <Skeleton className="h-11 w-full rounded-xl" />
                  <Skeleton className="h-2.5 w-3/4" />
                </div>
              ))}
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <Skeleton className="h-3.5 w-40" />
                <Skeleton className="h-7 w-32 rounded-lg" />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="bg-white rounded-xl p-3 border border-slate-200 space-y-2">
                    <Skeleton className="h-2.5 w-20" />
                    <Skeleton className="h-4 w-24" />
                  </div>
                ))}
              </div>
            </div>
            <Skeleton className="h-10 w-44 rounded-xl" />
          </div>

          {/* Remaining Settings Skeleton */}
          <div className="space-y-3">
            <Skeleton className="h-5 w-52" />
            <div className="grid gap-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-4 w-44" />
                    <Skeleton className="h-3 w-72 max-w-full" />
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <Skeleton className="h-10 w-44 rounded-xl" />
                    <Skeleton className="h-10 w-20 rounded-xl" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </SkeletonGroup>
      ) : (
        <div className="space-y-6 rf-fade-in">
          {/* Commission Split Control Card (Platform % + Blogger %) */}
          <form onSubmit={saveCommissionSplit} className="bg-white rounded-2xl border-2 border-[#0F4C5C]/20 p-5 sm:p-6 space-y-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-xl bg-[#EAF4F6] text-[#0F4C5C] flex items-center justify-center">
                  <Percent className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-black text-[#0F4C5C]">
                    {lang === 'ar' ? 'توزيع العمولات (عمولة المنصة + عمولة البلوجر)' : 'Commission Split (Platform Fee + Blogger Commission)'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {lang === 'ar'
                      ? 'حدد نسبتك كمنصة (مثلاً 5%) والحد الأدنى لعمولة البلوجر (مثلاً 15%) — تُخصم الإثنين معاً من العيادة عند اكتمال الكشف'
                      : 'Set your platform fee (e.g. 5%) + minimum blogger commission (e.g. 15%) — both are charged to the clinic on completed visits'}
                  </p>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-[#FEF3C7] text-[#B45309] text-xs font-extrabold">
                {lang === 'ar' ? `إجمالي الحد الأدنى للخصم: ${totalPct}%` : `Min Total Charge: ${totalPct}%`}
              </span>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <label className="block text-xs font-extrabold text-[#0F4C5C]">
                  {lang === 'ar' ? 'نسبة أرباح منصة ريفيرا (%)' : 'Refira Platform Fee (%)'}
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max="50"
                  required
                  value={drafts['platform_fee_percent'] ?? ''}
                  onChange={(e) => setDrafts((p) => ({ ...p, platform_fee_percent: e.target.value }))}
                  dir="ltr"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white font-mono font-extrabold text-base"
                />
                <p className="text-[11px] text-slate-500">
                  {lang === 'ar' ? 'تُضاف لصافي أرباح المنصة على كل حجز مكتمل' : 'Added directly to platform profit on each completed visit'}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <label className="block text-xs font-extrabold text-[#D97706]">
                  {lang === 'ar' ? 'الحد الأدنى لعمولة البلوجر (%)' : 'Minimum Blogger Commission (%)'}
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="1"
                  max="70"
                  required
                  value={drafts['min_blogger_commission_percent'] ?? ''}
                  onChange={(e) => setDrafts((p) => ({ ...p, min_blogger_commission_percent: e.target.value }))}
                  dir="ltr"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white font-mono font-extrabold text-base"
                />
                <p className="text-[11px] text-slate-500">
                  {lang === 'ar' ? 'لا يمكن لأي دكتور وضع عمولة للبلوجر أقل من هذه النسبة' : 'Doctors cannot set blogger commission below this floor'}
                </p>
              </div>
            </div>

            {/* Live Split Simulator */}
            <div className="p-4 rounded-xl bg-[#EAF4F6]/60 border border-[#0F4C5C]/15 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0F4C5C]">
                  <Calculator className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'مثال حي على حجز بقيمة:' : 'Live Preview on Booking Price:'}</span>
                </span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min="100"
                    step="100"
                    value={samplePrice}
                    onChange={(e) => setSamplePrice(Math.max(0, Number(e.target.value)))}
                    dir="ltr"
                    className="w-28 px-2.5 py-1 rounded-lg border border-slate-300 bg-white font-mono text-xs font-bold"
                  />
                  <span className="text-xs font-bold text-slate-700">{cur}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="bg-white rounded-xl p-3 border border-slate-200">
                  <p className="text-slate-500">{lang === 'ar' ? `ربح المنصة (${platformPct}%)` : `Platform (${platformPct}%)`}</p>
                  <p className="font-black text-emerald-700 text-sm mt-0.5">{platformShare} {cur}</p>
                </div>
                <div className="bg-white rounded-xl p-3 border border-slate-200">
                  <p className="text-slate-500">{lang === 'ar' ? `عمولة البلوجر (${bloggerPct}%)` : `Blogger (${bloggerPct}%)`}</p>
                  <p className="font-black text-[#D97706] text-sm mt-0.5">{bloggerShare} {cur}</p>
                </div>
                <div className="bg-white rounded-xl p-3 border border-slate-200">
                  <p className="text-slate-500">{lang === 'ar' ? `إجمالي على العيادة (${totalPct}%)` : `Clinic Total (${totalPct}%)`}</p>
                  <p className="font-black text-[#0F4C5C] text-sm mt-0.5">{totalClinicCharge} {cur}</p>
                </div>
                <div className="bg-white rounded-xl p-3 border border-slate-200">
                  <p className="text-slate-500">{lang === 'ar' ? 'صافي للعيادة' : 'Clinic Keeps'}</p>
                  <p className="font-black text-slate-900 text-sm mt-0.5">{clinicNet} {cur}</p>
                </div>
              </div>
            </div>

            <LoadingButton
              type="submit"
              loading={savingSplit}
              loadingText={lang === 'ar' ? 'جاري الحفظ...' : 'Saving...'}
              className="px-6 py-2.5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 font-extrabold text-xs"
            >
              <Save className="w-4 h-4" />
              <span>{lang === 'ar' ? 'حفظ توزيع العمولات' : 'Save Commission Split'}</span>
            </LoadingButton>
          </form>

          {/* Dedicated 3-Level Silent Blogger Tiers & Doctor Referral Control Card */}
          <form onSubmit={saveTierSettings} className="bg-white rounded-2xl border-2 border-indigo-200 p-6 space-y-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-black text-slate-900">
                    {lang === 'ar' ? 'التحكم في ليفلات البلوجرز (3 مستويات) وإحالة الدكاترة' : 'Blogger Tiers (3 Levels) & Doctor Referral Control'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {lang === 'ar'
                      ? 'الفرق بين الليفلات صامت تماماً ومموّل من البلوجرز بدون لمس نسبة المنصة، بينما عمولة إحالة الدكتور تُخصم من حصة المنصة'
                      : 'Silent blogger tier steps fund upline referrals without touching Refira fee; doctor referral is funded from Refira fee'}
                  </p>
                </div>
              </div>
              {tierStats && (
                <div className="flex flex-wrap items-center gap-1.5 text-xs font-extrabold">
                  <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-900 inline-flex items-center gap-1">
                    <Award className="w-3.5 h-3.5" />
                    {lang === 'ar'
                      ? `مقاعد Level 1: ${tierStats.tier1Count} / ${tier1SeatsCap}`
                      : `L1 Seats: ${tierStats.tier1Count} / ${tier1SeatsCap}`}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                    L2: {tierStats.tier2Count}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                    L3: {tierStats.tier3Count}
                  </span>
                </div>
              )}
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <label className="block text-xs font-extrabold text-indigo-900">
                  {lang === 'ar' ? 'عدد مقاعد Level 1 (المؤسسين)' : 'Level 1 Max Seats'}
                </label>
                <input
                  type="number"
                  min="0"
                  max="10000"
                  required
                  value={drafts['blogger_tier1_max_seats'] ?? '20'}
                  onChange={(e) => setDrafts((p) => ({ ...p, blogger_tier1_max_seats: e.target.value }))}
                  dir="ltr"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white font-mono font-extrabold text-base"
                />
                <p className="text-[11px] text-slate-500">
                  {lang === 'ar' ? 'بعد اكتمال العدد يدخل المسجل الجديد تلقائياً على Level 2' : 'Direct signups after this cap enter Level 2'}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <label className="block text-xs font-extrabold text-indigo-900">
                  {lang === 'ar' ? 'فرق النسبة الصامت بين الليفلات (%)' : 'Silent Tier Step (%)'}
                </label>
                <input
                  type="number"
                  step="0.25"
                  min="0"
                  max="10"
                  required
                  value={drafts['blogger_tier_step_percent'] ?? '1.50'}
                  onChange={(e) => setDrafts((p) => ({ ...p, blogger_tier_step_percent: e.target.value }))}
                  dir="ltr"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white font-mono font-extrabold text-base"
                />
                <p className="text-[11px] text-slate-500">
                  {lang === 'ar' ? 'تذهب تلقائياً لمحفظة البلوجر الداعي عند كل حجز مكتمل' : 'Credited to upline blogger on every completed visit'}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <label className="block text-xs font-extrabold text-emerald-900">
                  {lang === 'ar' ? 'عمولة إحالة الدكتور/العيادة (%)' : 'Doctor Referral Commission (%)'}
                </label>
                <input
                  type="number"
                  step="0.25"
                  min="0"
                  max="10"
                  required
                  value={drafts['doctor_referral_percent'] ?? '0.50'}
                  onChange={(e) => setDrafts((p) => ({ ...p, doctor_referral_percent: e.target.value }))}
                  dir="ltr"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white font-mono font-extrabold text-base"
                />
                <p className="text-[11px] text-slate-500">
                  {lang === 'ar' ? 'تُخصم من حصة المنصة بدون أي تكلفة إضافية على العيادة' : 'Funded from Refira platform fee (zero extra clinic cost)'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                <p className="font-extrabold text-amber-900">{lang === 'ar' ? 'Level 1 (مباشر / مؤسسين)' : 'Level 1 (Direct / Founding)'}</p>
                <p className="text-lg font-black text-amber-800 mt-0.5">{l1Rate}%</p>
                <p className="text-[11px] text-amber-700">{lang === 'ar' ? 'يأخذ كامل العمولة المعلنة' : 'Full advertised rate'}</p>
              </div>
              <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200">
                <p className="font-extrabold text-indigo-900">{lang === 'ar' ? 'Level 2 (مدعو من L1)' : 'Level 2 (Invited by L1)'}</p>
                <p className="text-lg font-black text-indigo-800 mt-0.5">{l2Rate}%</p>
                <p className="text-[11px] text-indigo-700">
                  {lang === 'ar' ? `+ ${tierStepPct}% تلقائياً للداعي (L1)` : `+ ${tierStepPct}% silently to L1 inviter`}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-100 border border-slate-200">
                <p className="font-extrabold text-slate-900">{lang === 'ar' ? 'Level 3 (مدعو من L2)' : 'Level 3 (Invited by L2)'}</p>
                <p className="text-lg font-black text-slate-800 mt-0.5">{l3Rate}%</p>
                <p className="text-[11px] text-slate-600">
                  {lang === 'ar'
                    ? `+ ${tierStepPct}% لـ L2 و ${tierStepPct}% لـ L1`
                    : `+ ${tierStepPct}% to L2 & ${tierStepPct}% to L1`}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] text-slate-500">
                {lang === 'ar'
                  ? `عمولة إحالة العيادة الحالية: ${doctorRefPct}% (صافي المنصة في حالة إحالة العيادة: ${Math.max(0, Math.round((platformPct - doctorRefPct) * 100) / 100)}%) — يمكنك أيضاً تعديل ليفل أي بلوجر فردياً من قائمة البلوجرز.`
                  : `Doctor referral: ${doctorRefPct}% (Net platform when referred: ${Math.max(0, Math.round((platformPct - doctorRefPct) * 100) / 100)}%). You can also override any blogger's tier from the Bloggers directory.`}
              </p>
              <LoadingButton
                type="submit"
                loading={savingTiers}
                loadingText={lang === 'ar' ? 'جاري الحفظ...' : 'Saving...'}
                className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs"
              >
                <Save className="w-4 h-4" />
                <span>{lang === 'ar' ? 'حفظ إعدادات الليفلات والإحالة' : 'Save Tier & Referral Settings'}</span>
              </LoadingButton>
            </div>
          </form>

          {/* Remaining Platform Settings */}
          <div className="space-y-3">
            <h2 className="text-base font-extrabold text-slate-900">
              {lang === 'ar' ? 'إعدادات النظام والحسابات البنكية' : 'Other System & Payment Settings'}
            </h2>
            <div className="grid gap-3">
              {otherSettings.map((s) => {
                const meta = tSetting(s.key, s.description, lang);
                const isSaving = savingKey === s.key;
                return (
                  <div key={s.key} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-extrabold text-[#0F4C5C]">{meta.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{meta.desc}</p>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <input
                        value={drafts[s.key] ?? ''}
                        onChange={(e) => setDrafts((p) => ({ ...p, [s.key]: e.target.value }))}
                        dir="ltr"
                        className="px-3 py-2 rounded-xl border border-slate-300 text-sm w-44 font-mono"
                      />
                      <LoadingButton
                        loading={isSaving}
                        loadingText={lang === 'ar' ? 'جاري الحفظ...' : 'Saving...'}
                        onClick={() => void save(s.key)}
                        className="px-4 py-2 rounded-xl bg-[#0F4C5C] hover:bg-[#0A3743] text-white text-xs font-bold"
                      >
                        <Save className="w-4 h-4" />
                        <span>{lang === 'ar' ? 'حفظ' : 'Save'}</span>
                      </LoadingButton>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Super Admin Portable Database Backup & Restore */}
      {user?.role === 'SUPER_ADMIN' && (
        <div className="bg-white rounded-2xl border-2 border-emerald-200 p-5 sm:p-6 space-y-4 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <DatabaseBackup className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#0F4C5C]">
                {lang === 'ar' ? 'النسخ الاحتياطي واستعادة قاعدة البيانات (Backup & Export)' : 'Database Backup & Restore (.ZIP)'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {lang === 'ar'
                  ? 'حمّل نسخة احتياطية مضغوطة (.ZIP) لكل جداول المنصة (JSON + ملف SQL جاهز لـ MySQL Workbench) بضغطة زر عشان بياناتك ما تضيعش أبداً وتقدر تنقلها لأي سيرفر في أي وقت.'
                  : 'Download a compressed .ZIP snapshot of all platform tables (NDJSON + MySQL Workbench restore-mysql.sql) or restore from a previous backup anytime.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <LoadingButton
              onClick={() => void downloadBackup()}
              loading={exporting}
              loadingText={lang === 'ar' ? 'جاري تجهيز النسخة الاحتياطية...' : 'Generating backup...'}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-xs min-h-[42px]"
            >
              <Download className="w-4 h-4" />
              <span>{lang === 'ar' ? 'تحميل نسخة احتياطية كاملة (.ZIP)' : 'Download Full Backup (.ZIP)'}</span>
            </LoadingButton>

            <label
              aria-busy={importing || undefined}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-slate-800 text-xs font-extrabold min-h-[42px] ${
                importing ? 'opacity-70 cursor-not-allowed pointer-events-none' : 'hover:bg-slate-100 cursor-pointer'
              }`}
            >
              {importing ? <Spinner className="w-4 h-4 text-[#0F4C5C]" /> : <Upload className="w-4 h-4 text-[#0F4C5C]" />}
              <span>
                {importing
                  ? lang === 'ar' ? 'جاري استعادة البيانات...' : 'Restoring backup...'
                  : lang === 'ar' ? 'استعادة من ملف Backup (.ZIP)' : 'Restore from Backup (.ZIP)'}
              </span>
              <input
                type="file"
                accept=".zip,application/zip"
                className="hidden"
                disabled={importing}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  void importBackup(file);
                }}
              />
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
