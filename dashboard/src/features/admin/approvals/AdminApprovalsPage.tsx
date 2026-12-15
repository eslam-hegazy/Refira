import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, FileCheck2, MapPin, Trash2, Users } from 'lucide-react';
import { AuthImage } from '../../../components/common/AuthImage';
import { Pagination } from '../../../components/ui/Pagination';
import { SkeletonList } from '../../../components/ui/Skeleton';
import { LoadingButton } from '../../../components/ui/Spinner';
import { PasswordInput } from '../../../components/ui/PasswordInput';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { useAuth } from '../../../app/providers/AuthContext';
import { useLanguage } from '../../../app/providers/LanguageContext';
import { useAction } from '../../../lib/hooks/useAction';
import { parseDoctors, tCurrency, tExpectedBookings, tPlatform, tRole, tSpecialty } from '../../../lib/i18n/labels';
import { api, extractErrorMessage, resolveMediaUrl } from '../../../services/api/client';
import type { ApiResponse, ClinicServiceItem, PageResponse, UserProfile } from '../../../services/api/types';

export function AdminApprovalsPage() {
  const { user } = useAuth();
  const { lang } = useLanguage();
  const cur = tCurrency(lang);
  const [pendingUsers, setPendingUsers] = useState<UserProfile[]>([]);
  const [usersPage, setUsersPage] = useState(0);
  const [usersTotalPages, setUsersTotalPages] = useState(1);
  const [usersTotalElements, setUsersTotalElements] = useState(0);
  const [pendingServices, setPendingServices] = useState<ClinicServiceItem[]>([]);
  const [servicesPage, setServicesPage] = useState(0);
  const [servicesTotalPages, setServicesTotalPages] = useState(1);
  const [servicesTotalElements, setServicesTotalElements] = useState(0);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadingServices, setLoadingServices] = useState(true);
  const [busyService, setBusyService] = useState<{ id: number; decision: 'APPROVED' | 'REJECTED' } | null>(null);
  const [busyUser, setBusyUser] = useState<{ id: number; status: 'ACTIVE' | 'SUSPENDED' } | null>(null);
  const [deletingUserId, setDeletingUserId] = useState<number | null>(null);
  const [openingPdfId, setOpeningPdfId] = useState<number | null>(null);
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [staffRole, setStaffRole] = useState<'FINANCE_ADMIN' | 'SUPPORT_AGENT' | 'SUPER_ADMIN'>('FINANCE_ADMIN');
  const [staffMsg, setStaffMsg] = useState('');

  const loadUsers = useCallback(
    (showSkeleton = false) => {
      if (showSkeleton) setLoadingUsers(true);
      api
        .get<ApiResponse<PageResponse<UserProfile>>>('/api/v1/admin/users', {
          params: { status: 'PENDING_APPROVAL', page: usersPage, size: 10 },
        })
        .then((r) => {
          const data = r.data.data;
          setPendingUsers(data.content);
          setUsersTotalPages(data.totalPages);
          setUsersTotalElements(data.totalElements);
        })
        .catch(() => {})
        .finally(() => setLoadingUsers(false));
    },
    [usersPage]
  );

  const loadServices = useCallback(
    (showSkeleton = false) => {
      if (showSkeleton) setLoadingServices(true);
      api
        .get<ApiResponse<PageResponse<ClinicServiceItem>>>('/api/v1/admin/services', {
          params: { approvalStatus: 'PENDING_REVIEW', page: servicesPage, size: 10 },
        })
        .then((r) => {
          const data = r.data.data;
          setPendingServices(data.content);
          setServicesTotalPages(data.totalPages);
          setServicesTotalElements(data.totalElements);
        })
        .catch(() => {})
        .finally(() => setLoadingServices(false));
    },
    [servicesPage]
  );

  useEffect(() => {
    loadUsers(true);
  }, [loadUsers]);

  useEffect(() => {
    loadServices(true);
  }, [loadServices]);

  const decideUser = async (id: number, status: 'ACTIVE' | 'SUSPENDED') => {
    if (busyUser?.id === id) return;
    setBusyUser({ id, status });
    try {
      await api.patch(`/api/v1/admin/users/${id}/status`, { status });
      if (pendingUsers.length === 1 && usersPage > 0) {
        setUsersPage((p) => Math.max(0, p - 1));
      } else {
        loadUsers(false);
      }
    } finally {
      setBusyUser(null);
    }
  };

  const decideService = async (id: number, decision: 'APPROVED' | 'REJECTED') => {
    if (busyService?.id === id) return;
    setBusyService({ id, decision });
    try {
      await api.post(`/api/v1/admin/services/${id}/review`, {
        decision,
        rejectionReason: decision === 'REJECTED' ? 'Rejected by admin review' : undefined,
      });
      if (pendingServices.length === 1 && servicesPage > 0) {
        setServicesPage((p) => Math.max(0, p - 1));
      } else {
        loadServices(false);
      }
    } finally {
      setBusyService(null);
    }
  };

  const softDeleteUser = async (userId: number, fullName: string) => {
    if (deletingUserId !== null) return;
    const ok = window.confirm(
      lang === 'ar'
        ? `هل تريد حذف/إخفاء "${fullName}" من القائمة؟ (ستظل بياناته محفوظة في قاعدة البيانات للأرشفة)`
        : `Hide "${fullName}" from the dashboard? (Record stays preserved in the database)`
    );
    if (!ok) return;
    setDeletingUserId(userId);
    try {
      await api.delete(`/api/v1/admin/users/${userId}`);
      setPendingUsers((prev) => prev.filter((u) => u.id !== userId));
      setUsersTotalElements((c) => Math.max(0, c - 1));
    } finally {
      setDeletingUserId(null);
    }
  };

  const openVerificationPdf = async (userId: number, url: string) => {
    if (openingPdfId === userId) return;
    setOpeningPdfId(userId);
    try {
      const res = await api.get<Blob>(url, { responseType: 'blob' });
      const blobUrl = URL.createObjectURL(res.data);
      window.open(blobUrl, '_blank', 'noopener,noreferrer');
    } finally {
      setOpeningPdfId(null);
    }
  };

  const [runCreateStaff, creatingStaff] = useAction(async () => {
    setStaffMsg('');
    try {
      await api.post('/api/v1/admin/users/internal', {
        fullName: staffName,
        email: staffEmail,
        password: staffPassword,
        role: staffRole,
      });
      setStaffName('');
      setStaffEmail('');
      setStaffPassword('');
      setStaffMsg(lang === 'ar' ? 'تم إنشاء حساب الموظف بنجاح (سيُطلب منه تغيير كلمة المرور عند الدخول)' : 'Internal staff created (must change password on first login)');
    } catch (err) {
      setStaffMsg(extractErrorMessage(err));
    }
  });

  const createInternalStaff = (e: React.FormEvent) => {
    e.preventDefault();
    void runCreateStaff();
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-black text-[#0F4C5C]">
          {lang === 'ar' ? 'الموافقات المعلقة' : 'Pending Approvals'}
        </h1>
      </div>

      {/* Pending Services */}
      <section className="space-y-3">
        <h2 className="text-lg font-extrabold text-slate-900">
          {lang === 'ar' ? 'عروض وسيرفس بانتظار الاعتماد' : 'Pending Services'}
          {!loadingServices ? ` (${servicesTotalElements})` : ''}
        </h2>
        {loadingServices ? (
          <SkeletonList rows={3} withAction />
        ) : (
          <div className="space-y-4 rf-fade-in">
            <div className="grid gap-3">
            {pendingServices.map((s) => (
              <div key={s.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-extrabold text-slate-900">{s.title}</h3>
                    <StatusBadge status={s.approvalStatus} />
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    {tSpecialty(s.specialty, lang)} • {s.offerPrice} {cur} • {lang === 'ar' ? 'عمولة البلوجر:' : 'Blogger:'} <strong>{s.bloggerCommissionPercent}%</strong>
                  </p>
                </div>
                <div className="flex gap-2">
                  <LoadingButton
                    type="button"
                    loading={busyService?.id === s.id && busyService.decision === 'APPROVED'}
                    disabled={busyService?.id === s.id}
                    loadingText={lang === 'ar' ? 'جاري الاعتماد...' : 'Approving...'}
                    onClick={() => void decideService(s.id, 'APPROVED')}
                    className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                  >
                    {lang === 'ar' ? 'اعتماد' : 'Approve'}
                  </LoadingButton>
                  <LoadingButton
                    type="button"
                    loading={busyService?.id === s.id && busyService.decision === 'REJECTED'}
                    disabled={busyService?.id === s.id}
                    loadingText={lang === 'ar' ? 'جاري الرفض...' : 'Rejecting...'}
                    onClick={() => void decideService(s.id, 'REJECTED')}
                    className="px-4 py-2 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold"
                  >
                    {lang === 'ar' ? 'رفض' : 'Reject'}
                  </LoadingButton>
                </div>
              </div>
            ))}
              {pendingServices.length === 0 && (
                <p className="text-sm text-slate-500 bg-white rounded-2xl border border-slate-200 p-6 text-center">
                  {lang === 'ar' ? 'لا توجد عروض معلقة' : 'No pending services'}
                </p>
              )}
            </div>
            <Pagination
              page={servicesPage}
              totalPages={servicesTotalPages}
              totalElements={servicesTotalElements}
              onPageChange={setServicesPage}
              loading={loadingServices}
            />
          </div>
        )}
      </section>

      {/* Pending Users */}
      <section className="space-y-3">
        <h2 className="text-lg font-extrabold text-slate-900">
          {lang === 'ar' ? 'حسابات مسجلة بانتظار التفعيل' : 'Pending Accounts'}
          {!loadingUsers ? ` (${usersTotalElements})` : ''}
        </h2>
        {loadingUsers ? (
          <SkeletonList rows={3} withAction />
        ) : (
          <div className="space-y-4 rf-fade-in">
            <div className="grid gap-3">
            {pendingUsers.map((u) => {
              let socials: { platform: string; url: string; followers: number }[] = [];
              if (u.socialAccounts) {
                try {
                  const parsed = JSON.parse(u.socialAccounts);
                  if (Array.isArray(parsed)) socials = parsed;
                } catch { /* ignore */ }
              }
              const clinicDocs = parseDoctors(u.clinicDoctorsJson);
              return (
                <div key={u.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      {u.role === 'DOCTOR' && u.clinicImageUrl && (
                        <img
                          src={resolveMediaUrl(u.clinicImageUrl)}
                          alt={u.clinicName || u.fullName}
                          className="w-12 h-12 rounded-xl object-cover border border-slate-200 bg-slate-50 shrink-0"
                        />
                      )}
                      <div className="space-y-1">
                        <p className="font-extrabold text-slate-900">
                          {u.fullName} <span className="text-xs text-[#0F4C5C]">({tRole(u.role, lang)})</span>
                        </p>
                        <p className="text-xs text-slate-500">{u.email} • {u.whatsappPhone}</p>
                        {u.role === 'DOCTOR' && (u.clinicName || u.clinicAddress || u.clinicLocationUrl) && (
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-700 pt-0.5">
                            {u.clinicName && <span className="font-bold text-[#0F4C5C]">{u.clinicName}</span>}
                            {u.clinicAddress && (
                              <span className="inline-flex items-center gap-1 text-slate-600">
                                <MapPin className="w-3.5 h-3.5 text-[#0F4C5C]" />
                                {u.clinicAddress}
                              </span>
                            )}
                            {u.clinicLocationUrl && (
                              <a
                                href={u.clinicLocationUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-[#EAF4F6] text-[#0F4C5C] font-extrabold hover:underline"
                              >
                                <MapPin className="w-3.5 h-3.5" />
                                <span>{lang === 'ar' ? 'فتح اللوكيشن على خرائط جوجل' : 'Open Clinic Map'}</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        )}
                        {u.referredByUserId && (
                          <span className="inline-block px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold">
                            {lang === 'ar' ? `مسجّل عبر دعوة شريك (#${u.referredByUserId})` : `Invited by Partner #${u.referredByUserId}`}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <LoadingButton
                        type="button"
                        loading={busyUser?.id === u.id && busyUser.status === 'ACTIVE'}
                        disabled={busyUser?.id === u.id}
                        loadingText={lang === 'ar' ? 'جاري التفعيل...' : 'Activating...'}
                        onClick={() => void decideUser(u.id, 'ACTIVE')}
                        className="px-4 py-2 rounded-xl bg-[#0F4C5C] text-white text-xs font-bold"
                      >
                        {lang === 'ar' ? 'تفعيل' : 'Activate'}
                      </LoadingButton>
                      <LoadingButton
                        type="button"
                        loading={busyUser?.id === u.id && busyUser.status === 'SUSPENDED'}
                        disabled={busyUser?.id === u.id}
                        loadingText={lang === 'ar' ? 'جاري الرفض...' : 'Rejecting...'}
                        onClick={() => void decideUser(u.id, 'SUSPENDED')}
                        className="px-4 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold"
                      >
                        {lang === 'ar' ? 'رفض' : 'Reject'}
                      </LoadingButton>
                      {user?.role === 'SUPER_ADMIN' && (
                        <LoadingButton
                          type="button"
                          loading={deletingUserId === u.id}
                          onClick={() => void softDeleteUser(u.id, u.fullName)}
                          className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-rose-100 text-slate-700 hover:text-rose-700 text-xs font-bold"
                          title={lang === 'ar' ? 'حذف / إخفاء الطلب (يبقى في قاعدة البيانات)' : 'Hide request (preserved in DB)'}
                        >
                          <Trash2 className="w-4 h-4" />
                        </LoadingButton>
                      )}
                    </div>
                  </div>

                  {/* Blogger Socials & Expected Bookings */}
                  {u.role === 'BLOGGER' && (socials.length > 0 || u.expectedMonthlyBookings || u.contentBio) && (
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-2 text-xs">
                      <div className="flex flex-wrap gap-3 font-bold text-[#0F4C5C]">
                        {u.totalFollowers != null && (
                          <span>{lang === 'ar' ? `إجمالي المتابعين: ${u.totalFollowers.toLocaleString()}` : `Total Followers: ${u.totalFollowers.toLocaleString()}`}</span>
                        )}
                        {u.expectedMonthlyBookings && (
                          <span>{lang === 'ar' ? `توقع الحجوزات/شهر: ${tExpectedBookings(u.expectedMonthlyBookings, lang)}` : `Expected bookings/mo: ${tExpectedBookings(u.expectedMonthlyBookings, lang)}`}</span>
                        )}
                      </div>
                      {socials.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {socials.map((s, idx) => (
                            <a key={idx} href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[#0F4C5C] font-bold hover:underline">
                              <span>{tPlatform(s.platform, lang)} ({Number(s.followers || 0).toLocaleString()})</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          ))}
                        </div>
                      )}
                      {u.contentBio && <p className="text-slate-600">{u.contentBio}</p>}
                    </div>
                  )}

                  {/* National ID Card (Front & Back) — shown for BOTH Doctors and Bloggers */}
                  {(u.idCardFrontUrl || u.idCardBackUrl || u.ownerIdCardUrl) && (
                    <div className="p-3 rounded-xl bg-amber-50/50 border border-amber-200 space-y-2 text-xs">
                      <p className="font-extrabold text-amber-900 inline-flex items-center gap-1">
                        <FileCheck2 className="w-4 h-4" />
                        <span>{lang === 'ar' ? 'البطاقة الشخصية المرفقة (وش وضهر):' : 'Attached National ID Card (Front & Back):'}</span>
                      </p>
                      <div className="grid sm:grid-cols-2 gap-3">
                        {(u.idCardFrontUrl || u.ownerIdCardUrl) && (
                          <div className="space-y-1">
                            <span className="text-[11px] font-bold text-amber-800">{lang === 'ar' ? 'وش البطاقة (Front)' : 'ID Front'}</span>
                            <AuthImage
                              src={(u.idCardFrontUrl || u.ownerIdCardUrl)!}
                              alt="National ID Front"
                              className="w-full max-h-48 object-contain rounded-xl border border-amber-200 bg-white"
                            />
                          </div>
                        )}
                        {u.idCardBackUrl && (
                          <div className="space-y-1">
                            <span className="text-[11px] font-bold text-amber-800">{lang === 'ar' ? 'ضهر البطاقة (Back)' : 'ID Back'}</span>
                            <AuthImage
                              src={u.idCardBackUrl}
                              alt="National ID Back"
                              className="w-full max-h-48 object-contain rounded-xl border border-amber-200 bg-white"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Doctor Verification Doc & Multi-Doctor Roster */}
                  {u.role === 'DOCTOR' && (u.verificationDocUrl || u.isMultiDoctor) && (
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-2 text-xs">
                      {u.verificationDocUrl && (
                        <div className="space-y-1.5">
                          <p className="font-extrabold text-emerald-700 inline-flex items-center gap-1">
                            <FileCheck2 className="w-4 h-4" />
                            <span>{lang === 'ar' ? 'مستند إثبات العيادة المرفق:' : 'Attached Clinic Verification Document:'}</span>
                          </p>
                          {u.verificationDocUrl.endsWith('.pdf') ? (
                            <LoadingButton
                              type="button"
                              loading={openingPdfId === u.id}
                              loadingText={lang === 'ar' ? 'جاري الفتح...' : 'Opening...'}
                              onClick={() => void openVerificationPdf(u.id, u.verificationDocUrl!)}
                              className="px-3 py-1.5 rounded-lg bg-[#0F4C5C] text-white text-xs font-bold hover:bg-[#0A3743]"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>{lang === 'ar' ? 'فتح ومعاينة ملف PDF' : 'Open PDF Document'}</span>
                            </LoadingButton>
                          ) : (
                            <div className="max-w-xs">
                              <AuthImage src={u.verificationDocUrl} alt="Clinic verification document" className="w-full max-h-52 object-contain rounded-xl border border-slate-200 bg-white" />
                            </div>
                          )}
                        </div>
                      )}
                      {u.isMultiDoctor && (
                        <div className="space-y-1 pt-1">
                          <p className="font-extrabold text-[#0F4C5C] inline-flex items-center gap-1">
                            <Users className="w-3.5 h-3.5" />
                            <span>{lang === 'ar' ? 'عيادة متعددة الأطباء:' : 'Multi-Doctor Clinic:'}</span>
                          </p>
                          {clinicDocs.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {clinicDocs.map((d, i) => (
                                <span key={i} className="px-2 py-0.5 rounded-md bg-white border border-slate-200 font-bold text-slate-700">
                                  {d.name}{d.title ? ` — ${d.title}` : ''}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
              {pendingUsers.length === 0 && (
                <p className="text-sm text-slate-500 bg-white rounded-2xl border border-slate-200 p-6 text-center">
                  {lang === 'ar' ? 'لا توجد حسابات معلقة' : 'No pending accounts'}
                </p>
              )}
            </div>
            <Pagination
              page={usersPage}
              totalPages={usersTotalPages}
              totalElements={usersTotalElements}
              onPageChange={setUsersPage}
              loading={loadingUsers}
            />
          </div>
        )}
      </section>

      {/* Create Internal Admin Staff (SUPER_ADMIN only) */}
      {user?.role === 'SUPER_ADMIN' && (
        <section className="space-y-3">
          <h2 className="text-lg font-extrabold text-slate-900">
            {lang === 'ar' ? 'إضافة موظف إدارة داخلي (RBAC)' : 'Create Internal Admin Staff (RBAC)'}
          </h2>
          <form onSubmit={createInternalStaff} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input required value={staffName} onChange={(e) => setStaffName(e.target.value)} placeholder={lang === 'ar' ? 'الاسم الكامل' : 'Full Name'} className="px-3.5 py-2.5 rounded-xl border border-slate-300" />
              <input type="email" required value={staffEmail} onChange={(e) => setStaffEmail(e.target.value)} placeholder="staff@refira.com" className="px-3.5 py-2.5 rounded-xl border border-slate-300" />
              <PasswordInput required minLength={8} value={staffPassword} onChange={(e) => setStaffPassword(e.target.value)} placeholder={lang === 'ar' ? 'كلمة مرور مؤقتة' : 'Temp Password'} className="w-full ps-3.5 py-2.5 rounded-xl border border-slate-300" />
              <select value={staffRole} onChange={(e) => setStaffRole(e.target.value as 'FINANCE_ADMIN' | 'SUPPORT_AGENT' | 'SUPER_ADMIN')} className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white">
                <option value="FINANCE_ADMIN">{tRole('FINANCE_ADMIN', lang)}</option>
                <option value="SUPPORT_AGENT">{tRole('SUPPORT_AGENT', lang)}</option>
                <option value="SUPER_ADMIN">{tRole('SUPER_ADMIN', lang)}</option>
              </select>
            </div>
            {staffMsg && <p className="text-xs font-bold text-[#0F4C5C]">{staffMsg}</p>}
            <LoadingButton
              type="submit"
              loading={creatingStaff}
              loadingText={lang === 'ar' ? 'جاري الإنشاء...' : 'Creating...'}
              className="px-5 py-2.5 rounded-xl bg-[#0F4C5C] text-white text-xs font-extrabold"
            >
              {lang === 'ar' ? 'إنشاء حساب الموظف' : 'Create Staff Account'}
            </LoadingButton>
          </form>
        </section>
      )}
    </div>
  );
}
