import { useEffect, useState } from 'react';
import { UserPlus } from 'lucide-react';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { Pagination, paginateSlice } from '../../../components/ui/Pagination';
import { Skeleton, SkeletonGroup } from '../../../components/ui/Skeleton';
import { LoadingButton } from '../../../components/ui/Spinner';
import { PasswordInput } from '../../../components/ui/PasswordInput';
import { useLanguage } from '../../../app/providers/LanguageContext';
import { api, extractErrorMessage } from '../../../services/api/client';
import type { ApiResponse, StaffMember } from '../../../services/api/types';

export function DoctorStaffPage() {
  const { lang } = useLanguage();
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [whatsappPhone, setWhatsappPhone] = useState('');
  const [error, setError] = useState('');

  const load = (showSkeleton = false) => {
    if (showSkeleton) setLoading(true);
    api
      .get<ApiResponse<StaffMember[]>>('/api/v1/doctor/staff')
      .then((r) => setStaff(r.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load(true);
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSubmitting(true);
    try {
      await api.post('/api/v1/doctor/staff', { fullName, email, password, whatsappPhone });
      setFullName('');
      setEmail('');
      setPassword('');
      setWhatsappPhone('');
      load();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const toggle = async (m: StaffMember) => {
    if (togglingId === m.userId) return;
    setTogglingId(m.userId);
    setError('');
    try {
      await api.patch(`/api/v1/doctor/staff/${m.userId}/status`, { active: !m.active });
      load();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setTogglingId(null);
    }
  };

  const paginated = paginateSlice(staff, page, 10);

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
          <PasswordInput required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={lang === 'ar' ? 'كلمة مرور مؤقتة' : 'Temp Password'} className="w-full ps-3.5 py-2.5 rounded-xl border border-slate-300" />
          <input type="tel" value={whatsappPhone} onChange={(e) => setWhatsappPhone(e.target.value)} placeholder="01xxxxxxxxx" className="px-3.5 py-2.5 rounded-xl border border-slate-300" />
        </div>
        {error && <p className="text-xs font-bold text-rose-600">{error}</p>}
        <LoadingButton
          type="submit"
          loading={submitting}
          loadingText={lang === 'ar' ? 'جاري الإنشاء...' : 'Creating...'}
          className="px-5 py-2.5 rounded-xl bg-[#0F4C5C] text-white font-bold text-sm"
        >
          {lang === 'ar' ? 'إنشاء حساب استقبال' : 'Create Receptionist'}
        </LoadingButton>
      </form>

      {loading ? (
        <SkeletonGroup className="grid gap-3" label={lang === 'ar' ? 'جاري تحميل فريق الاستقبال...' : 'Loading staff...'}>
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-2 flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-5 w-16 rounded-full" />
                </div>
                <Skeleton className="h-3 w-52" />
              </div>
              <Skeleton className="h-9 w-24 rounded-xl shrink-0" />
            </div>
          ))}
        </SkeletonGroup>
      ) : (
        <div className="space-y-3 rf-fade-in">
          <div className="grid gap-3">
            {paginated.slice.map((m) => (
            <div key={m.userId} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-extrabold text-slate-900">{m.fullName}</p>
                  <StatusBadge status={m.active ? 'ACTIVE' : 'INACTIVE'} />
                </div>
                <p className="text-xs text-slate-500">{m.email} {m.whatsappPhone ? `• ${m.whatsappPhone}` : ''}</p>
              </div>
              <LoadingButton
                loading={togglingId === m.userId}
                loadingText={lang === 'ar' ? 'جاري التحديث...' : 'Updating...'}
                onClick={() => toggle(m)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold text-slate-800"
              >
                {m.active ? (lang === 'ar' ? 'تعطيل فوري' : 'Deactivate') : (lang === 'ar' ? 'تفعيل' : 'Activate')}
              </LoadingButton>
            </div>
          ))}
          </div>
          <Pagination
            page={paginated.page}
            totalPages={paginated.totalPages}
            totalElements={paginated.totalElements}
            onPageChange={setPage}
          />
        </div>
      )}
    </div>
  );
}
