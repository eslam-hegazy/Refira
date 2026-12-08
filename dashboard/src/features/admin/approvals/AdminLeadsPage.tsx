import { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, UserCheck, X } from 'lucide-react';
import { useLanguage } from '../../../app/providers/LanguageContext';
import { tCity, tPlatform, tRole, tSpecialty } from '../../../lib/i18n/labels';
import { api, extractErrorMessage } from '../../../services/api/client';
import type { ApiResponse, LandingLead } from '../../../services/api/types';

export function AdminLeadsPage() {
  const { lang } = useLanguage();
  const [leads, setLeads] = useState<LandingLead[]>([]);
  const [filter, setFilter] = useState<string>('');
  const [selectedLead, setSelectedLead] = useState<LandingLead | null>(null);
  const [email, setEmail] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [creditLimit, setCreditLimit] = useState('5000');
  const [error, setError] = useState('');
  const [convertedCreds, setConvertedCreds] = useState<{ email: string; temporaryPassword: string; phone: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const load = () => {
    api
      .get<ApiResponse<LandingLead[]>>('/api/v1/admin/leads', { params: filter ? { type: filter } : {} })
      .then((r) => setLeads(r.data.data ?? []));
  };

  useEffect(load, [filter]);

  const handleConvert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead) return;
    setError('');
    try {
      const res = await api.post<ApiResponse<{ email: string; temporaryPassword: string }>>(
        `/api/v1/admin/leads/${selectedLead.id}/convert`,
        {
          email,
          licenseNumber: selectedLead.leadType === 'DOCTOR' ? licenseNumber : undefined,
          creditLimit: selectedLead.leadType === 'DOCTOR' ? Number(creditLimit) : undefined,
        }
      );
      setConvertedCreds({
        email: res.data.data.email,
        temporaryPassword: res.data.data.temporaryPassword,
        phone: selectedLead.whatsappPhone,
      });
      setSelectedLead(null);
      setEmail('');
      setLicenseNumber('');
      load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-[#0F4C5C]">
            {lang === 'ar' ? 'تسجيلات صفحة الهبوط' : 'Landing Pre-Launch Leads'}
          </h1>
          <p className="text-sm text-slate-500">
            {lang === 'ar' ? 'حوّل الدكاترة والبلوجرز المسجلين إلى حسابات مفعّلة بضغطة زر' : 'Convert registered doctors & bloggers into active accounts'}
          </p>
        </div>
        <div className="flex gap-2">
          {['', 'DOCTOR', 'BLOGGER'].map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
                filter === f ? 'bg-[#0F4C5C] text-white border-[#0F4C5C]' : 'bg-white text-slate-700 border-slate-200'
              }`}
            >
              {f === '' ? (lang === 'ar' ? 'الكل' : 'All') : tRole(f, lang)}
            </button>
          ))}
        </div>
      </div>

      {convertedCreds && (
        <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-extrabold text-emerald-800">
              {lang === 'ar' ? 'تم إنشاء الحساب بنجاح! ابعت بيانات الدخول على واتساب:' : 'Account created! Send credentials via WhatsApp:'}
            </p>
            <p className="text-sm text-emerald-900 mt-1 font-mono">
              {lang === 'ar' ? 'البريد:' : 'Email:'} {convertedCreds.email} | {lang === 'ar' ? 'كلمة المرور المؤقتة:' : 'Temp Password:'} {convertedCreds.temporaryPassword}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(`Email: ${convertedCreds.email}\nPassword: ${convertedCreds.temporaryPassword}`);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-emerald-300 text-xs font-bold text-emerald-800"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? (lang === 'ar' ? 'تم النسخ' : 'Copied') : (lang === 'ar' ? 'نسخ' : 'Copy')}</span>
            </button>
            <a
              href={`https://wa.me/2${convertedCreds.phone}?text=${encodeURIComponent(
                `مرحباً بك في ريفيرا!\nبيانات الدخول للوحة التحكم:\nEmail: ${convertedCreds.email}\nPassword: ${convertedCreds.temporaryPassword}`
              )}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
            >
              <ExternalLink className="w-4 h-4" />
              <span>{lang === 'ar' ? 'واتساب' : 'WhatsApp'}</span>
            </a>
          </div>
        </div>
      )}

      <div className="grid gap-3">
        {leads.map((lead) => (
          <div key={lead.id} className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${lead.leadType === 'DOCTOR' ? 'bg-[#EAF4F6] text-[#0F4C5C]' : 'bg-[#FEF3C7] text-[#B45309]'}`}>
                  {tRole(lead.leadType, lang)}
                </span>
                <h3 className="font-extrabold text-slate-900">{lead.fullName}</h3>
                {lead.entityName && <span className="text-xs text-slate-500">({lead.entityName})</span>}
              </div>
              <p className="text-xs text-slate-600">
                {lang === 'ar' ? 'واتساب:' : 'WhatsApp:'} <span className="font-mono font-bold">{lead.whatsappPhone}</span>
                {lead.city ? ` • ${tCity(lead.city, lang)}` : ''}
                {lead.specialtyOrNiche ? ` • ${tSpecialty(lead.specialtyOrNiche, lang)}` : ''}
              </p>
              {lead.socialAccounts?.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {lead.socialAccounts.map((sa, idx) => (
                    <a
                      key={idx}
                      href={sa.profileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-[#0F4C5C] hover:bg-[#EAF4F6]"
                    >
                      {tPlatform(sa.platform, lang)} ({sa.followersCount.toLocaleString()})
                    </a>
                  ))}
                </div>
              )}
            </div>

            <div>
              {lead.converted ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold">
                  <UserCheck className="w-4 h-4" />
                  {lang === 'ar' ? 'تم التحويل لحساب' : 'Converted'}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedLead(lead);
                    setError('');
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 text-xs font-extrabold"
                >
                  {lang === 'ar' ? 'تفعيل وتحويل لحساب' : 'Approve & Convert'}
                </button>
              )}
            </div>
          </div>
        ))}
        {leads.length === 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
            {lang === 'ar' ? 'لا توجد تسجيلات حالياً' : 'No leads found'}
          </div>
        )}
      </div>

      {/* Convert Modal */}
      {selectedLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-extrabold text-[#0F4C5C]">
                {lang === 'ar' ? `تحويل ${selectedLead.fullName}` : `Convert ${selectedLead.fullName}`}
              </h3>
              <button type="button" onClick={() => setSelectedLead(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleConvert} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'ar' ? 'البريد الإلكتروني للحساب' : 'Account Email'}
                </label>
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300" />
              </div>
              {selectedLead.leadType === 'DOCTOR' && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {lang === 'ar' ? 'رقم الترخيص / الكارنيه' : 'License Number'}
                    </label>
                    <input value={licenseNumber} onChange={(e) => setLicenseNumber(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {lang === 'ar' ? 'الحد الائتماني (جنيه)' : 'Credit Limit (EGP)'}
                    </label>
                    <input type="number" value={creditLimit} onChange={(e) => setCreditLimit(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300" />
                  </div>
                </>
              )}
              {error && <p className="text-xs font-bold text-rose-600">{error}</p>}
              <button type="submit" className="w-full py-3 rounded-xl bg-[#0F4C5C] text-white font-bold">
                {lang === 'ar' ? 'إنشاء الحساب وتوليد كلمة مرور مؤقتة' : 'Create Account'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
