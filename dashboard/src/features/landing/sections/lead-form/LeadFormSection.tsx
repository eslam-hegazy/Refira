import { useEffect, useMemo, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  MessageCircle,
  Plus,
  Sparkles,
  Stethoscope,
  Trash2,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { getTranslations } from '../../content/i18n';
import type { LegalDocType } from '../../content/legalContent';
import {
  createBloggerLeadSchema,
  createDoctorLeadSchema,
  normalizeEgyptPhone,
  type BloggerLeadFormValues,
  type DoctorLeadFormValues,
} from '../../lib/validators/leadSchema';
import { LeadApiError, submitLead, type LeadType } from '../../services/api/leadsApi';
import { buildPlatformWhatsAppUrl } from '../../lib/constants/contact';

interface LeadFormSectionProps {
  activeTab: LeadType;
  onTabChange: (tab: LeadType) => void;
  preselectedSpecialty?: string;
  onOpenLegal: (doc: LegalDocType) => void;
}

const ALL_PLATFORMS = ['INSTAGRAM', 'TIKTOK', 'YOUTUBE', 'FACEBOOK'] as const;

const inputClasses =
  'w-full min-h-[48px] px-4 py-3 rounded-xl bg-white border border-slate-300 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0F4C5C] focus:ring-3 focus:ring-[#0F4C5C]/15 transition-all';

function SubmitSpinner() {
  return (
    <svg className="w-5 h-5 animate-spin shrink-0" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
      <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function LeadFormSection({
  activeTab,
  onTabChange,
  preselectedSpecialty,
  onOpenLegal,
}: LeadFormSectionProps) {
  const { lang } = useLanguage();
  const t = getTranslations(lang);
  const f = t.form;

  const [submittedInfo, setSubmittedInfo] = useState<{
    id: number;
    type: LeadType;
    name: string;
    message: string;
  } | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const doctorSchema = useMemo(() => createDoctorLeadSchema(lang), [lang]);
  const bloggerSchema = useMemo(() => createBloggerLeadSchema(lang), [lang]);

  const doctorForm = useForm<DoctorLeadFormValues>({
    resolver: zodResolver(doctorSchema),
    defaultValues: {
      fullName: '',
      entityName: '',
      specialtyOrNiche: preselectedSpecialty || '',
      city: '',
      whatsappPhone: '',
      socialUrl: '',
      termsAccepted: false,
      website: '',
    },
  });

  const bloggerForm = useForm<BloggerLeadFormValues>({
    resolver: zodResolver(bloggerSchema),
    defaultValues: {
      fullName: '',
      specialtyOrNiche: '',
      whatsappPhone: '',
      socialAccounts: [{ platform: 'INSTAGRAM', profileUrl: '', followersCount: '' }],
      termsAccepted: false,
      website: '',
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: bloggerForm.control,
    name: 'socialAccounts',
  });

  useEffect(() => {
    if (preselectedSpecialty) {
      doctorForm.setValue('specialtyOrNiche', preselectedSpecialty, { shouldValidate: true });
    }
  }, [preselectedSpecialty, doctorForm]);

  // Clear stale errors when switching language so new language messages show cleanly
  useEffect(() => {
    setServerError(null);
    doctorForm.clearErrors();
    bloggerForm.clearErrors();
  }, [lang, doctorForm, bloggerForm]);

  const handleTabSwitch = (tab: LeadType) => {
    setServerError(null);
    onTabChange(tab);
  };

  const handleAddPlatform = () => {
    const current = bloggerForm.getValues('socialAccounts');
    const used = new Set(current.map((a) => a.platform));
    const nextPlatform = ALL_PLATFORMS.find((p) => !used.has(p)) ?? 'TIKTOK';
    append({ platform: nextPlatform, profileUrl: '', followersCount: '' });
  };

  const onSubmitDoctor = async (values: DoctorLeadFormValues) => {
    setServerError(null);
    try {
      const res = await submitLead(
        {
          leadType: 'DOCTOR',
          fullName: values.fullName.trim(),
          entityName: values.entityName.trim(),
          specialtyOrNiche: values.specialtyOrNiche,
          city: values.city,
          whatsappPhone: normalizeEgyptPhone(values.whatsappPhone),
          socialUrl: values.socialUrl?.trim() || undefined,
          termsAccepted: values.termsAccepted,
          website: values.website || undefined,
        },
        lang
      );
      setSubmittedInfo({
        id: res.id,
        type: 'DOCTOR',
        name: values.fullName.trim(),
        message: res.message,
      });
      doctorForm.reset();
    } catch (err) {
      if (err instanceof LeadApiError) {
        setServerError(err.message);
        if (err.fieldErrors) {
          Object.entries(err.fieldErrors).forEach(([field, message]) => {
            if (field in doctorForm.getValues()) {
              doctorForm.setError(field as keyof DoctorLeadFormValues, { message });
            }
          });
        }
      } else {
        setServerError(f.unexpectedError);
      }
    }
  };

  const onSubmitBlogger = async (values: BloggerLeadFormValues) => {
    setServerError(null);
    try {
      const res = await submitLead(
        {
          leadType: 'BLOGGER',
          fullName: values.fullName.trim(),
          specialtyOrNiche: values.specialtyOrNiche,
          whatsappPhone: normalizeEgyptPhone(values.whatsappPhone),
          socialAccounts: values.socialAccounts.map((acc) => ({
            platform: acc.platform,
            profileUrl: acc.profileUrl.trim(),
            followersCount: Number(acc.followersCount),
          })),
          termsAccepted: values.termsAccepted,
          website: values.website || undefined,
        },
        lang
      );
      setSubmittedInfo({
        id: res.id,
        type: 'BLOGGER',
        name: values.fullName.trim(),
        message: res.message,
      });
      bloggerForm.reset({
        fullName: '',
        specialtyOrNiche: '',
        whatsappPhone: '',
        socialAccounts: [{ platform: 'INSTAGRAM', profileUrl: '', followersCount: '' }],
        termsAccepted: false,
        website: '',
      });
    } catch (err) {
      if (err instanceof LeadApiError) {
        setServerError(err.message);
        if (err.fieldErrors) {
          Object.entries(err.fieldErrors).forEach(([field, message]) => {
            if (field in bloggerForm.getValues()) {
              bloggerForm.setError(field as keyof BloggerLeadFormValues, { message });
            }
          });
        }
      } else {
        setServerError(f.unexpectedError);
      }
    }
  };

  const isSubmitting =
    activeTab === 'DOCTOR'
      ? doctorForm.formState.isSubmitting
      : bloggerForm.formState.isSubmitting;

  const renderTermsCheckbox = (
    id: string,
    registerProps: ReturnType<typeof doctorForm.register> | ReturnType<typeof bloggerForm.register>,
    errorMsg?: string
  ) => (
    <div className="pt-1">
      <label htmlFor={id} className="flex items-start gap-3 cursor-pointer select-none">
        <input
          id={id}
          type="checkbox"
          className="mt-1 w-5 h-5 rounded border-slate-300 text-[#0F4C5C] accent-[#0F4C5C] focus:ring-[#0F4C5C] shrink-0 cursor-pointer"
          {...registerProps}
        />
        <span className="text-sm text-slate-700 leading-relaxed">
          {f.termsPrefix}
          <button
            type="button"
            onClick={() => onOpenLegal('terms')}
            className="font-bold text-[#0F4C5C] underline underline-offset-2 hover:text-[#D97706] cursor-pointer"
          >
            {f.termsLink}
          </button>
          {f.termsAnd}
          <button
            type="button"
            onClick={() => onOpenLegal('privacy')}
            className="font-bold text-[#0F4C5C] underline underline-offset-2 hover:text-[#D97706] cursor-pointer"
          >
            {f.privacyLink}
          </button>
          {f.termsSuffix}
        </span>
      </label>
      {errorMsg && <p className="mt-1.5 text-xs font-semibold text-rose-600">{errorMsg}</p>}
    </div>
  );

  return (
    <section
      id="early-access"
      className="py-16 sm:py-20 lg:py-24 bg-gradient-to-b from-[#F8FAFC] to-white scroll-mt-20"
    >
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <span className="inline-block px-3.5 py-1 rounded-full bg-[#FEF3C7] text-[#92400E] text-xs sm:text-sm font-bold mb-3">
            {f.badge}
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-[#0F4C5C] leading-snug">
            {f.title}
          </h2>
          <p className="mt-3 text-base sm:text-lg text-slate-600">{f.subtitle}</p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.45 }}
          className="mt-10 bg-white rounded-3xl shadow-xl shadow-slate-200/70 border border-slate-200/90 overflow-hidden"
        >
          {submittedInfo ? (
            <div className="p-8 sm:p-12 text-center">
              <div className="mx-auto w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <h3 className="mt-5 text-2xl font-black text-[#0F4C5C]">
                {f.successWelcome} {submittedInfo.name}!
              </h3>
              <p className="mt-2 text-base text-slate-600 max-w-md mx-auto">
                {submittedInfo.message}
              </p>

              {submittedInfo.id > 0 && (
                <div className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm font-bold text-slate-700">
                  <span>{f.refLabel}</span>
                  <span className="font-mono text-[#0F4C5C]" dir="ltr">
                    #RF-{String(submittedInfo.id).padStart(4, '0')}
                  </span>
                </div>
              )}

              <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
                <a
                  href={buildPlatformWhatsAppUrl(
                    lang === 'ar'
                      ? `مرحباً فريق ريفيرا، سجلت الآن (${
                          submittedInfo.type === 'DOCTOR' ? 'طبيب / عيادة' : 'بلوجر'
                        }) برقم طلب #RF-${String(submittedInfo.id).padStart(4, '0')}`
                      : `Hello Refira team, I just registered (${
                          submittedInfo.type === 'DOCTOR' ? 'Doctor / Clinic' : 'Blogger / Creator'
                        }) with reference #RF-${String(submittedInfo.id).padStart(4, '0')}`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm sm:text-base transition-colors w-full sm:w-auto"
                >
                  <MessageCircle className="w-5 h-5" />
                  <span>{f.whatsappCta}</span>
                </a>
                <button
                  type="button"
                  onClick={() => setSubmittedInfo(null)}
                  className="inline-flex items-center justify-center min-h-[48px] px-5 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm transition-colors w-full sm:w-auto cursor-pointer"
                >
                  {f.registerAnother}
                </button>
              </div>
            </div>
          ) : (
            <>
              <div
                role="tablist"
                aria-label="Account type"
                className="grid grid-cols-2 bg-[#F8FAFC] p-2 gap-2 border-b border-slate-200/80"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'DOCTOR'}
                  onClick={() => handleTabSwitch('DOCTOR')}
                  className={`flex items-center justify-center gap-2 min-h-[52px] px-3 py-3 rounded-2xl text-sm sm:text-base font-extrabold transition-all cursor-pointer ${
                    activeTab === 'DOCTOR'
                      ? 'bg-[#0F4C5C] text-white shadow-md shadow-[#0F4C5C]/20'
                      : 'text-slate-600 hover:text-[#0F4C5C] hover:bg-white'
                  }`}
                >
                  <Stethoscope className="w-5 h-5 shrink-0" />
                  <span>{f.doctorTab}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'BLOGGER'}
                  onClick={() => handleTabSwitch('BLOGGER')}
                  className={`flex items-center justify-center gap-2 min-h-[52px] px-3 py-3 rounded-2xl text-sm sm:text-base font-extrabold transition-all cursor-pointer ${
                    activeTab === 'BLOGGER'
                      ? 'bg-[#0F4C5C] text-white shadow-md shadow-[#0F4C5C]/20'
                      : 'text-slate-600 hover:text-[#0F4C5C] hover:bg-white'
                  }`}
                >
                  <Sparkles className="w-5 h-5 shrink-0 text-[#F59E0B]" />
                  <span>{f.bloggerTab}</span>
                </button>
              </div>

              <div className="p-6 sm:p-8 lg:p-10">
                {serverError && (
                  <div
                    role="alert"
                    className="mb-6 flex items-start gap-2.5 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-semibold"
                  >
                    <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-600" />
                    <span>{serverError}</span>
                  </div>
                )}

                {activeTab === 'DOCTOR' ? (
                  <form
                    onSubmit={doctorForm.handleSubmit(onSubmitDoctor)}
                    noValidate
                    className="space-y-5"
                  >
                    <input
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      aria-hidden="true"
                      className="hidden"
                      {...doctorForm.register('website')}
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div>
                        <label htmlFor="doc-fullName" className="block text-sm font-bold text-slate-800 mb-1.5">
                          {f.fullName} <span className="text-rose-500">*</span>
                        </label>
                        <input
                          id="doc-fullName"
                          type="text"
                          placeholder={f.docFullNamePh}
                          className={inputClasses}
                          {...doctorForm.register('fullName')}
                        />
                        {doctorForm.formState.errors.fullName && (
                          <p className="mt-1.5 text-xs font-semibold text-rose-600">
                            {doctorForm.formState.errors.fullName.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="doc-entityName" className="block text-sm font-bold text-slate-800 mb-1.5">
                          {f.clinicName} <span className="text-rose-500">*</span>
                        </label>
                        <input
                          id="doc-entityName"
                          type="text"
                          placeholder={f.clinicNamePh}
                          className={inputClasses}
                          {...doctorForm.register('entityName')}
                        />
                        {doctorForm.formState.errors.entityName && (
                          <p className="mt-1.5 text-xs font-semibold text-rose-600">
                            {doctorForm.formState.errors.entityName.message}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div>
                        <label htmlFor="doc-specialty" className="block text-sm font-bold text-slate-800 mb-1.5">
                          {f.specialty} <span className="text-rose-500">*</span>
                        </label>
                        <select
                          id="doc-specialty"
                          className={inputClasses}
                          {...doctorForm.register('specialtyOrNiche')}
                        >
                          <option value="">{f.chooseSpecialty}</option>
                          {t.specialties.items.map((s) => (
                            <option key={s.value} value={s.value}>
                              {s.title}
                            </option>
                          ))}
                        </select>
                        {doctorForm.formState.errors.specialtyOrNiche && (
                          <p className="mt-1.5 text-xs font-semibold text-rose-600">
                            {doctorForm.formState.errors.specialtyOrNiche.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="doc-city" className="block text-sm font-bold text-slate-800 mb-1.5">
                          {f.city} <span className="text-rose-500">*</span>
                        </label>
                        <select id="doc-city" className={inputClasses} {...doctorForm.register('city')}>
                          <option value="">{f.chooseCity}</option>
                          {f.cities.map((c) => (
                            <option key={c.value} value={c.value}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                        {doctorForm.formState.errors.city && (
                          <p className="mt-1.5 text-xs font-semibold text-rose-600">
                            {doctorForm.formState.errors.city.message}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div>
                        <label htmlFor="doc-phone" className="block text-sm font-bold text-slate-800 mb-1.5">
                          {f.whatsapp} <span className="text-rose-500">*</span>
                        </label>
                        <input
                          id="doc-phone"
                          type="tel"
                          inputMode="tel"
                          dir="ltr"
                          placeholder="01012345678"
                          className={`${inputClasses} text-start`}
                          {...doctorForm.register('whatsappPhone')}
                        />
                        {doctorForm.formState.errors.whatsappPhone && (
                          <p className="mt-1.5 text-xs font-semibold text-rose-600">
                            {doctorForm.formState.errors.whatsappPhone.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="doc-social" className="block text-sm font-bold text-slate-800 mb-1.5">
                          {f.clinicSocial}
                        </label>
                        <input
                          id="doc-social"
                          type="url"
                          dir="ltr"
                          placeholder="https://instagram.com/clinic"
                          className={`${inputClasses} text-start`}
                          {...doctorForm.register('socialUrl')}
                        />
                        {doctorForm.formState.errors.socialUrl && (
                          <p className="mt-1.5 text-xs font-semibold text-rose-600">
                            {doctorForm.formState.errors.socialUrl.message}
                          </p>
                        )}
                      </div>
                    </div>

                    {renderTermsCheckbox(
                      'doc-terms',
                      doctorForm.register('termsAccepted'),
                      doctorForm.formState.errors.termsAccepted?.message
                    )}

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      aria-busy={isSubmitting || undefined}
                      className="w-full inline-flex items-center justify-center gap-2 min-h-[54px] px-6 py-3.5 rounded-2xl bg-[#F59E0B] hover:bg-[#D97706] disabled:opacity-70 disabled:cursor-not-allowed text-slate-950 hover:text-white font-extrabold text-base shadow-md shadow-[#F59E0B]/25 transition-all cursor-pointer"
                    >
                      {isSubmitting ? (
                        <>
                          <SubmitSpinner />
                          <span>{f.submittingDoctor}</span>
                        </>
                      ) : (
                        <span>{f.submitDoctor}</span>
                      )}
                    </button>
                  </form>
                ) : (
                  <form
                    onSubmit={bloggerForm.handleSubmit(onSubmitBlogger)}
                    noValidate
                    className="space-y-5"
                  >
                    <input
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      aria-hidden="true"
                      className="hidden"
                      {...bloggerForm.register('website')}
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div>
                        <label htmlFor="blg-fullName" className="block text-sm font-bold text-slate-800 mb-1.5">
                          {f.fullName} <span className="text-rose-500">*</span>
                        </label>
                        <input
                          id="blg-fullName"
                          type="text"
                          placeholder={f.blgFullNamePh}
                          className={inputClasses}
                          {...bloggerForm.register('fullName')}
                        />
                        {bloggerForm.formState.errors.fullName && (
                          <p className="mt-1.5 text-xs font-semibold text-rose-600">
                            {bloggerForm.formState.errors.fullName.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="blg-niche" className="block text-sm font-bold text-slate-800 mb-1.5">
                          {f.niche} <span className="text-rose-500">*</span>
                        </label>
                        <select
                          id="blg-niche"
                          className={inputClasses}
                          {...bloggerForm.register('specialtyOrNiche')}
                        >
                          <option value="">{f.chooseNiche}</option>
                          {f.niches.map((n) => (
                            <option key={n.value} value={n.value}>
                              {n.label}
                            </option>
                          ))}
                        </select>
                        {bloggerForm.formState.errors.specialtyOrNiche && (
                          <p className="mt-1.5 text-xs font-semibold text-rose-600">
                            {bloggerForm.formState.errors.specialtyOrNiche.message}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Multi-Platform Accounts Section */}
                    <div className="rounded-2xl bg-[#F8FAFC] border border-slate-200/90 p-4 sm:p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-extrabold text-[#0F4C5C]">
                          {f.platformsSectionTitle} <span className="text-rose-500">*</span>
                        </p>
                        {fields.length < 4 && (
                          <button
                            type="button"
                            onClick={handleAddPlatform}
                            className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-xl bg-white border border-[#0F4C5C]/25 hover:border-[#0F4C5C] text-xs font-extrabold text-[#0F4C5C] transition-colors cursor-pointer"
                          >
                            <Plus className="w-4 h-4" />
                            <span>{f.addPlatform}</span>
                          </button>
                        )}
                      </div>

                      <div className="space-y-3.5">
                        {fields.map((field, index) => {
                          const rowErrors = bloggerForm.formState.errors.socialAccounts?.[index];
                          return (
                            <div
                              key={field.id}
                              className="bg-white rounded-2xl p-3.5 sm:p-4 border border-slate-200/90 space-y-3"
                            >
                              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
                                <div className="sm:col-span-4">
                                  <label
                                    htmlFor={`blg-platform-${index}`}
                                    className="block text-xs font-bold text-slate-700 mb-1"
                                  >
                                    {f.platformLabel}
                                  </label>
                                  <select
                                    id={`blg-platform-${index}`}
                                    className={inputClasses}
                                    {...bloggerForm.register(`socialAccounts.${index}.platform`)}
                                  >
                                    {f.platforms.map((p) => (
                                      <option key={p.value} value={p.value}>
                                        {p.label}
                                      </option>
                                    ))}
                                  </select>
                                  {rowErrors?.platform && (
                                    <p className="mt-1 text-xs font-semibold text-rose-600">
                                      {rowErrors.platform.message}
                                    </p>
                                  )}
                                </div>

                                <div className="sm:col-span-5">
                                  <label
                                    htmlFor={`blg-url-${index}`}
                                    className="block text-xs font-bold text-slate-700 mb-1"
                                  >
                                    {f.profileUrlLabel}
                                  </label>
                                  <input
                                    id={`blg-url-${index}`}
                                    type="url"
                                    dir="ltr"
                                    placeholder="https://instagram.com/username"
                                    className={`${inputClasses} text-start`}
                                    {...bloggerForm.register(`socialAccounts.${index}.profileUrl`)}
                                  />
                                  {rowErrors?.profileUrl && (
                                    <p className="mt-1 text-xs font-semibold text-rose-600">
                                      {rowErrors.profileUrl.message}
                                    </p>
                                  )}
                                </div>

                                <div className="sm:col-span-3">
                                  <div className="flex items-center justify-between mb-1">
                                    <label
                                      htmlFor={`blg-followers-${index}`}
                                      className="block text-xs font-bold text-slate-700"
                                    >
                                      {f.followersLabel}
                                    </label>
                                    {fields.length > 1 && (
                                      <button
                                        type="button"
                                        onClick={() => remove(index)}
                                        aria-label={f.removePlatform}
                                        className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    )}
                                  </div>
                                  <input
                                    id={`blg-followers-${index}`}
                                    type="number"
                                    inputMode="numeric"
                                    min={500}
                                    placeholder={f.followersPh}
                                    className={inputClasses}
                                    {...bloggerForm.register(`socialAccounts.${index}.followersCount`)}
                                  />
                                  {rowErrors?.followersCount && (
                                    <p className="mt-1 text-xs font-semibold text-rose-600">
                                      {rowErrors.followersCount.message}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label htmlFor="blg-phone" className="block text-sm font-bold text-slate-800 mb-1.5">
                        {f.whatsapp} <span className="text-rose-500">*</span>
                      </label>
                      <input
                        id="blg-phone"
                        type="tel"
                        inputMode="tel"
                        dir="ltr"
                        placeholder="01012345678"
                        className={`${inputClasses} text-start`}
                        {...bloggerForm.register('whatsappPhone')}
                      />
                      {bloggerForm.formState.errors.whatsappPhone && (
                        <p className="mt-1.5 text-xs font-semibold text-rose-600">
                          {bloggerForm.formState.errors.whatsappPhone.message}
                        </p>
                      )}
                    </div>

                    {renderTermsCheckbox(
                      'blg-terms',
                      bloggerForm.register('termsAccepted'),
                      bloggerForm.formState.errors.termsAccepted?.message
                    )}

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      aria-busy={isSubmitting || undefined}
                      className="w-full inline-flex items-center justify-center gap-2 min-h-[54px] px-6 py-3.5 rounded-2xl bg-[#F59E0B] hover:bg-[#D97706] disabled:opacity-70 disabled:cursor-not-allowed text-slate-950 hover:text-white font-extrabold text-base shadow-md shadow-[#F59E0B]/25 transition-all cursor-pointer"
                    >
                      {isSubmitting ? (
                        <>
                          <SubmitSpinner />
                          <span>{f.submittingBlogger}</span>
                        </>
                      ) : (
                        <span>{f.submitBlogger}</span>
                      )}
                    </button>
                  </form>
                )}

                <p className="mt-4 text-center text-xs text-slate-500">{f.privacyNote}</p>
              </div>
            </>
          )}
        </motion.div>
      </div>
    </section>
  );
}
