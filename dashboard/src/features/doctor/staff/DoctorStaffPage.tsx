import { useEffect, useState } from 'react';
import { UserPlus } from 'lucide-react';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { useLanguage } from '../../../app/providers/LanguageContext';
import { api, extractErrorMessage } from '../../../services/api/client';
import type { ApiResponse, StaffMember } from '../../../services/api/types';

export function DoctorStaffPage() {
  const { lang } = useLanguage();
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [whatsappPhone, setWhatsappPhone] = useState('');
  const [error, setError] = useState('');

  const load = () => {
    api.get<ApiResponse<StaffMember[]>>('/api/v1/doctor/staff').then((r) => setStaff(r.data.data));
  };

  useEffect(load, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/api/v1/doctor/staff', { fullName, email, password, whatsappPhone });
      setFullName('');
      setEmail('');
      setPassword('');
      setWhatsappPhone('');
      load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const toggle = async (m: StaffMember) => {
    await api.patch(`/api/v1/doctor/staff/${m.userId}/status`, { active: !m.active });
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-[#0F4C5C]">
          {lang === 'ar' ? 'فريق الاستقبال (Receptionists)' : 'Clinic Receptionists'}
        </h1>
        <p className="text-sm text-slate-500">
          {lang === 'ar'
            ? 'أنشئ حسابات لموظفي الاستقبال لمتابعة الحجوزات وتأكيد حضور المرضى، ويمكنك تعطيل أي حساب فوراً'
            : 'Create receptionist accounts for your clinic; deactivating revokes their session immediately'}
        </p>
      </div>

      <form onSubmit={handleAdd} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <h2 className="font-extrabold text-[#0F4C5C] flex items-center gap-2">
          <UserPlus className="w-4 h-4" />
          <span>{lang === 'ar' ? 'إضافة موظف استقبال' : 'Add Receptionist'}</span>
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder={lang === 'ar' ? 'الاسم الكامل' : 'Full Name'} className="px-3.5 py-2.5 rounded-xl border border-slate-300" />
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@clinic.com" className="px-3.5 py-2.5 rounded-xl border border-slate-300" />
          <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={lang === 'ar' ? 'كلمة مرور مؤقتة' : 'Temp Password'} className="px-3.5 py-2.5 rounded-xl border border-slate-300" />
          <input type="tel" value={whatsappPhone} onChange={(e) => setWhatsappPhone(e.target.value)} placeholder="01xxxxxxxxx" className="px-3.5 py-2.5 rounded-xl border border-slate-300" />
        </div>
        {error && <p className="text-xs font-bold text-rose-600">{error}</p>}
        <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#0F4C5C] text-white font-bold text-sm">
          {lang === 'ar' ? 'إنشاء حساب استقبال' : 'Create Receptionist'}
        </button>
      </form>

      <div className="grid gap-3">
        {staff.map((m) => (
          <div key={m.userId} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <p className="font-extrabold text-slate-900">{m.fullName}</p>
                <StatusBadge status={m.active ? 'ACTIVE' : 'INACTIVE'} />
              </div>
              <p className="text-xs text-slate-500">{m.email} {m.whatsappPhone ? `• ${m.whatsappPhone}` : ''}</p>
            </div>
            <button type="button" onClick={() => toggle(m)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold text-slate-800">
              {m.active ? (lang === 'ar' ? 'تعطيل فوري' : 'Deactivate') : (lang === 'ar' ? 'تفعيل' : 'Activate')}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
