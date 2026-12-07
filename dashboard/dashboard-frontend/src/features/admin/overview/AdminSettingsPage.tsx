import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { useLanguage } from '../../../app/providers/LanguageContext';
import { api, extractErrorMessage } from '../../../services/api/client';
import type { ApiResponse, PlatformSetting } from '../../../services/api/types';

export function AdminSettingsPage() {
  const { lang } = useLanguage();
  const [settings, setSettings] = useState<PlatformSetting[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState('');

  useEffect(() => {
    api.get<ApiResponse<PlatformSetting[]>>('/api/v1/admin/settings').then((r) => {
      setSettings(r.data.data);
      const map: Record<string, string> = {};
      r.data.data.forEach((s) => (map[s.key] = s.value));
      setDrafts(map);
    });
  }, []);

  const save = async (key: string) => {
    setMsg('');
    try {
      await api.put(`/api/v1/admin/settings/${key}`, { value: drafts[key] });
      setMsg(lang === 'ar' ? `تم حفظ ${key}` : `Saved ${key}`);
    } catch (err) {
      setMsg(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-[#0F4C5C]">
          {lang === 'ar' ? 'إعدادات المنصة والعمولات' : 'Platform Settings'}
        </h1>
        <p className="text-sm text-slate-500">
          {lang === 'ar' ? 'تحكم في الحد الأدنى لعمولة البلوجر (10%)، نسبة المنصة، وحسابات InstaPay والمحفظة' : 'Configure global minimum commission %, fees, limits, and payment accounts'}
        </p>
      </div>
      {msg && <div className="p-3 rounded-xl bg-[#EAF4F6] text-[#0F4C5C] text-xs font-bold">{msg}</div>}
      <div className="grid gap-3">
        {settings.map((s) => (
          <div key={s.key} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="font-mono text-xs font-extrabold text-[#0F4C5C]">{s.key}</p>
              <p className="text-xs text-slate-500 mt-0.5">{s.description}</p>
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
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F4C5C] text-white text-xs font-bold"
              >
                <Save className="w-4 h-4" />
                <span>{lang === 'ar' ? 'حفظ' : 'Save'}</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
