import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bot,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  Film,
  Image as ImageIcon,
  Link2,
  Mic,
  RefreshCw,
  Send,
  Settings2,
  Sparkles,
  Square,
  Trash2,
  Unlink,
  Upload,
  X,
} from 'lucide-react';
import { Pagination, paginateSlice } from '../../../components/ui/Pagination';
import { SkeletonList } from '../../../components/ui/Skeleton';
import { LoadingButton } from '../../../components/ui/Spinner';
import { useLanguage } from '../../../app/providers/LanguageContext';
import { api, extractErrorMessage } from '../../../services/api/client';
import type { ApiResponse } from '../../../services/api/types';

interface BrandProfile {
  id: number;
  brandName: string;
  businessIdea: string;
  targetAudience: string;
  brandTone: string;
  brandColors: string;
  defaultLanguage: string;
  postsPerWeek: number;
  weekStartDay: string;
  autopilotEnabled: boolean;
  autoGenerateImages: boolean;
  ownerWhatsappPhone: string;
  defaultPlatforms: string[];
}

interface BrandAccount {
  id: number;
  platform: 'FACEBOOK' | 'INSTAGRAM' | 'LINKEDIN' | 'TIKTOK';
  externalAccountId: string;
  accountName: string;
  accountHandle?: string | null;
  status: string;
  tokenExpiresAt?: string | null;
  lastError?: string | null;
}

interface WeeklySprint {
  id: number;
  weekStartDate: string;
  targetPlatforms: string[];
  strategySummary?: string | null;
  promptTokens?: number | null;
  outputTokens?: number | null;
  triggeredBy: string;
  status: string;
  createdAt: string;
}

interface ScheduledPost {
  id: number;
  sprintId: number;
  brandAccountId?: number | null;
  platform: string;
  audienceSegment?: string | null;
  scheduledAt: string;
  hook?: string | null;
  captionBody: string;
  callToAction?: string | null;
  hashtags?: string | null;
  utmUrl?: string | null;
  mediaType: 'IMAGE' | 'VIDEO';
  mediaUrl?: string | null;
  visualDirection?: string | null;
  mediaBuyerReason?: string | null;
  status: 'PENDING_REVIEW' | 'APPROVED' | 'PUBLISHING' | 'PUBLISHED' | 'FAILED' | 'CANCELLED';
  retryCount: number;
  externalPostUrl?: string | null;
  lastError?: string | null;
}

const ALL_PLATFORMS = ['FACEBOOK', 'INSTAGRAM', 'LINKEDIN', 'TIKTOK'] as const;

const PLATFORM_META: Record<string, { ar: string; en: string; badge: string }> = {
  FACEBOOK: { ar: 'فيسبوك (صفحة)', en: 'Facebook Page', badge: 'bg-blue-50 text-blue-700 border-blue-200' },
  INSTAGRAM: { ar: 'إنستجرام بيزنس', en: 'Instagram Business', badge: 'bg-pink-50 text-pink-700 border-pink-200' },
  LINKEDIN: { ar: 'لينكدإن', en: 'LinkedIn', badge: 'bg-sky-50 text-sky-800 border-sky-200' },
  TIKTOK: { ar: 'تيك توك', en: 'TikTok', badge: 'bg-slate-100 text-slate-900 border-slate-300' },
};

const AUDIENCE_LABEL: Record<string, { ar: string; en: string }> = {
  PATIENTS: { ar: 'جمهور المرضى', en: 'Patients' },
  DOCTORS: { ar: 'الدكاترة والعيادات', en: 'Doctors & Clinics' },
  BLOGGERS: { ar: 'البلوجرز', en: 'Bloggers' },
};

const STATUS_META: Record<string, { ar: string; en: string; cls: string }> = {
  PENDING_REVIEW: { ar: 'بانتظار المراجعة', en: 'Pending Review', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  APPROVED: { ar: 'معتمد للنشر التلقائي', en: 'Approved (Scheduled)', cls: 'bg-[#EAF4F6] text-[#0F4C5C] border-[#0F4C5C]/25' },
  PUBLISHING: { ar: 'جاري النشر...', en: 'Publishing...', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  PUBLISHED: { ar: 'تم النشر ✓', en: 'Published ✓', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  FAILED: { ar: 'فشل النشر', en: 'Failed', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  CANCELLED: { ar: 'ملغي', en: 'Cancelled', cls: 'bg-slate-100 text-slate-500 border-slate-200' },
};

export function SocialAgentPage() {
  const { lang } = useLanguage();
  const ar = lang === 'ar';

  const [loading, setLoading] = useState(true);
  const [geminiConfigured, setGeminiConfigured] = useState(false);
  const [platformConfigs, setPlatformConfigs] = useState<Record<string, boolean>>({});
  const [accounts, setAccounts] = useState<BrandAccount[]>([]);
  const [profile, setProfile] = useState<BrandProfile | null>(null);
  const [sprints, setSprints] = useState<WeeklySprint[]>([]);
  const [posts, setPosts] = useState<ScheduledPost[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(0);

  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [showProfilePanel, setShowProfilePanel] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  // Sprint generator modal
  const [sprintOpen, setSprintOpen] = useState(false);
  const [weekStartDate, setWeekStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [sprintPlatforms, setSprintPlatforms] = useState<string[]>(['FACEBOOK', 'INSTAGRAM', 'LINKEDIN']);
  const [sprintLang, setSprintLang] = useState('AR_EG');
  const [textNotes, setTextNotes] = useState('');
  const [sprintImages, setSprintImages] = useState<File[]>([]);
  const [voiceBlob, setVoiceBlob] = useState<Blob | null>(null);
  const [recording, setRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const voiceChunksRef = useRef<Blob[]>([]);
  const [generating, setGenerating] = useState(false);

  // Post edit modal & busy trackers
  const [editPost, setEditPost] = useState<ScheduledPost | null>(null);
  const [savingPost, setSavingPost] = useState(false);
  const [busyPostId, setBusyPostId] = useState<number | null>(null);
  const [connectingPlatform, setConnectingPlatform] = useState<string | null>(null);
  const [approvingSprintId, setApprovingSprintId] = useState<number | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const loadAll = useCallback(async (showLoader = false) => {
    if (showLoader) setLoading(true);
    try {
      const [ovRes, spRes, poRes] = await Promise.all([
        api.get<
          ApiResponse<{
            geminiConfigured: boolean;
            platformConfigs: Record<string, boolean>;
            profile: BrandProfile;
            accounts: BrandAccount[];
          }>
        >('/api/v1/super-admin/social-agent/overview'),
        api.get<ApiResponse<WeeklySprint[]>>('/api/v1/super-admin/social-agent/sprints'),
        api.get<ApiResponse<ScheduledPost[]>>('/api/v1/super-admin/social-agent/posts', {
          params: statusFilter ? { status: statusFilter } : {},
        }),
      ]);
      const ov = ovRes.data.data;
      setGeminiConfigured(Boolean(ov.geminiConfigured));
      setPlatformConfigs(ov.platformConfigs ?? {});
      setProfile(ov.profile);
      setAccounts(ov.accounts ?? []);
      if (ov.profile?.defaultPlatforms?.length) setSprintPlatforms(ov.profile.defaultPlatforms);
      if (ov.profile?.defaultLanguage) setSprintLang(ov.profile.defaultLanguage);
      setSprints(spRes.data.data ?? []);
      setPosts(poRes.data.data ?? []);
    } catch (e) {
      setMsg({ type: 'err', text: extractErrorMessage(e) });
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void loadAll(true);
  }, [loadAll]);

  // ---- OAuth2 Connect / Disconnect ----
  const handleConnect = async (platform: string) => {
    if (connectingPlatform) return;
    setConnectingPlatform(platform);
    setMsg(null);
    try {
      const res = await api.post<ApiResponse<{ authorizeUrl: string }>>(
        `/api/v1/super-admin/social-agent/oauth/${platform.toLowerCase()}/authorize`
      );
      window.location.href = res.data.data.authorizeUrl;
    } catch (e) {
      setMsg({ type: 'err', text: extractErrorMessage(e) });
      setConnectingPlatform(null);
    }
  };

  const handleDisconnect = async (accountId: number) => {
    setMsg(null);
    try {
      await api.delete(`/api/v1/super-admin/social-agent/accounts/${accountId}`);
      setMsg({ type: 'ok', text: ar ? 'تم فصل الحساب بنجاح' : 'Account disconnected' });
      await loadAll(false);
    } catch (e) {
      setMsg({ type: 'err', text: extractErrorMessage(e) });
    }
  };

  // ---- Brand Profile Save ----
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || savingProfile) return;
    setSavingProfile(true);
    setMsg(null);
    try {
      const res = await api.put<ApiResponse<BrandProfile>>('/api/v1/super-admin/social-agent/profile', profile);
      setProfile(res.data.data);
      setMsg({ type: 'ok', text: ar ? 'تم حفظ بروفايل البيزنس وإعدادات التشغيل التلقائي بنجاح' : 'Brand profile & autopilot settings saved!' });
      setShowProfilePanel(false);
    } catch (err) {
      setMsg({ type: 'err', text: extractErrorMessage(err) });
    } finally {
      setSavingProfile(false);
    }
  };

  // ---- Voice Recorder (Browser MediaRecorder) ----
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      voiceChunksRef.current = [];
      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) voiceChunksRef.current.push(ev.data);
      };
      mr.onstop = () => {
        const blob = new Blob(voiceChunksRef.current, { type: 'audio/webm' });
        setVoiceBlob(blob);
        stream.getTracks().forEach((t) => t.stop());
      };
      mediaRecorderRef.current = mr;
      mr.start();
      setRecording(true);
    } catch {
      setMsg({ type: 'err', text: ar ? 'يرجى السماح بالوصول للميكروفون لتسجيل فويس نوت' : 'Please allow microphone access to record a voice note' });
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  };

  // ---- Generate Weekly Sprint ----
  const handleGenerateSprint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (generating) return;
    setGenerating(true);
    setMsg(null);
    try {
      const fd = new FormData();
      fd.append('weekStartDate', weekStartDate);
      fd.append('languageMode', sprintLang);
      sprintPlatforms.forEach((p) => fd.append('platforms', p));
      if (textNotes.trim()) fd.append('textNotes', textNotes.trim());
      if (voiceBlob) fd.append('voiceNote', new File([voiceBlob], 'weekly-note.webm', { type: 'audio/webm' }));
      sprintImages.forEach((img) => fd.append('images', img));

      await api.post('/api/v1/super-admin/social-agent/sprints/generate', fd);
      setSprintOpen(false);
      setTextNotes('');
      setVoiceBlob(null);
      setSprintImages([]);
      setMsg({
        type: 'ok',
        text: ar
          ? 'تم توليد خطة الأسبوع بنجاح في وضع المراجعة! راجع البوستات والصور واضغط «اعتماد الأسبوع» للنشر التلقائي.'
          : 'Weekly plan generated in Pending Review! Review posts and click Approve Week for autonomous publishing.',
      });
      await loadAll(false);
    } catch (err) {
      setMsg({ type: 'err', text: extractErrorMessage(err) });
    } finally {
      setGenerating(false);
    }
  };

  // ---- Post Actions (Approve, Publish Now, Upload Custom Video/Image, Regenerate AI Image, Edit, Delete) ----
  const handleApproveAll = async (sprintId: number) => {
    if (approvingSprintId) return;
    setApprovingSprintId(sprintId);
    setMsg(null);
    try {
      await api.post(`/api/v1/super-admin/social-agent/sprints/${sprintId}/approve-all`);
      setMsg({ type: 'ok', text: ar ? 'تم اعتماد جميع بوستات الأسبوع للنشر التلقائي في مواعيدها!' : 'All weekly posts approved for auto-publishing!' });
      await loadAll(false);
    } catch (err) {
      setMsg({ type: 'err', text: extractErrorMessage(err) });
    } finally {
      setApprovingSprintId(null);
    }
  };

  const handleSaveEditPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editPost || savingPost) return;
    setSavingPost(true);
    try {
      await api.patch(`/api/v1/super-admin/social-agent/posts/${editPost.id}`, {
        hook: editPost.hook,
        captionBody: editPost.captionBody,
        callToAction: editPost.callToAction,
        hashtags: editPost.hashtags,
        scheduledAt: editPost.scheduledAt,
        status: editPost.status,
      });
      setEditPost(null);
      setMsg({ type: 'ok', text: ar ? 'تم تحديث البوست بنجاح' : 'Post updated' });
      await loadAll(false);
    } catch (err) {
      setMsg({ type: 'err', text: extractErrorMessage(err) });
    } finally {
      setSavingPost(false);
    }
  };

  const handleCustomMediaUpload = async (postId: number, file: File | undefined) => {
    if (!file || busyPostId !== null) return;
    setBusyPostId(postId);
    setMsg(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      await api.post(`/api/v1/super-admin/social-agent/posts/${postId}/media`, fd);
      setMsg({
        type: 'ok',
        text: ar ? 'تم إرفاق الفيديو/الصورة بنجاح (وسيُحذف تلقائياً من السيرفر فور النشر)' : 'Custom media attached (auto-purged after publish)',
      });
      await loadAll(false);
    } catch (err) {
      setMsg({ type: 'err', text: extractErrorMessage(err) });
    } finally {
      setBusyPostId(null);
    }
  };

  const handleRegenerateImage = async (postId: number) => {
    if (busyPostId !== null) return;
    setBusyPostId(postId);
    setMsg(null);
    try {
      await api.post(`/api/v1/super-admin/social-agent/posts/${postId}/regenerate-image`);
      setMsg({ type: 'ok', text: ar ? 'تم توليد صورة تسويقية جديدة بالـ AI بنجاح' : 'New AI marketing image generated!' });
      await loadAll(false);
    } catch (err) {
      setMsg({ type: 'err', text: extractErrorMessage(err) });
    } finally {
      setBusyPostId(null);
    }
  };

  const handlePublishNow = async (postId: number) => {
    if (busyPostId !== null) return;
    setBusyPostId(postId);
    setMsg(null);
    try {
      await api.post(`/api/v1/super-admin/social-agent/posts/${postId}/publish-now`);
      setMsg({ type: 'ok', text: ar ? 'تم نشر البوست بنجاح وحذف الصورة المؤقتة تلقائياً!' : 'Post published & temporary media auto-purged!' });
      await loadAll(false);
    } catch (err) {
      setMsg({ type: 'err', text: extractErrorMessage(err) });
    } finally {
      setBusyPostId(null);
    }
  };

  const handleQuickApprove = async (postId: number) => {
    if (busyPostId !== null) return;
    setBusyPostId(postId);
    try {
      await api.patch(`/api/v1/super-admin/social-agent/posts/${postId}`, { status: 'APPROVED' });
      await loadAll(false);
    } catch (err) {
      setMsg({ type: 'err', text: extractErrorMessage(err) });
    } finally {
      setBusyPostId(null);
    }
  };

  const handleDeletePost = async (postId: number) => {
    if (busyPostId !== null) return;
    setBusyPostId(postId);
    try {
      await api.delete(`/api/v1/super-admin/social-agent/posts/${postId}`);
      await loadAll(false);
    } catch (err) {
      setMsg({ type: 'err', text: extractErrorMessage(err) });
    } finally {
      setBusyPostId(null);
    }
  };

  const latestSprint = sprints[0] ?? null;
  const pendingReviewCount = posts.filter((p) => p.status === 'PENDING_REVIEW').length;
  const { slice: visiblePosts, page: safePage, totalPages, totalElements } = paginateSlice(posts, page, 10);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black text-[#0F4C5C] flex items-center gap-2">
              <Bot className="w-7 h-7 text-[#F59E0B]" />
              <span>{ar ? 'التسويق الذكي والنشر التلقائي (AI Social Agent)' : 'AI Social Marketing & Auto-Publisher'}</span>
            </h1>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            {ar
              ? 'حصري للسوبر أدمن — يولّد خطة أسبوعية (4–5 بوستات + صور AI) تلقائياً وينشرها في أفضل أوقات الذروة مع حذف الصور فوراً بعد النشر'
              : 'Super Admin only — generates weekly organic growth plans (4–5 posts + AI images) and auto-publishes with zero-bloat media auto-purge'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowProfilePanel((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-slate-300 hover:border-[#0F4C5C] text-[#0F4C5C] text-xs font-extrabold"
          >
            <Settings2 className="w-4 h-4" />
            <span>{ar ? 'فكرة المشروع وإعدادات Auto-Pilot' : 'Brand Profile & Auto-Pilot'}</span>
          </button>
          <button
            type="button"
            onClick={() => setSprintOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 text-xs font-extrabold shadow-xs"
          >
            <Sparkles className="w-4 h-4" />
            <span>{ar ? 'توليد خطة الأسبوع الآن' : 'Generate Weekly Plan'}</span>
          </button>
        </div>
      </div>

      {/* Gemini status banner */}
      {!loading && !geminiConfigured && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-bold">
          {ar
            ? 'ملاحظة: أضف متغير GEMINI_API_KEY في Railway لتفعيل التوليد التلقائي بـ Gemini 2.5 Flash وتوليد الصور.'
            : 'Note: Add GEMINI_API_KEY in Railway environment variables to enable Gemini 2.5 Flash weekly planning & image generation.'}
        </div>
      )}

      {msg && (
        <div
          className={`p-4 rounded-2xl border text-xs font-extrabold flex items-center justify-between gap-2 rf-fade-in ${
            msg.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          <span>{msg.text}</span>
          <button type="button" onClick={() => setMsg(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 1. Connected Official Refira Brand Accounts (OAuth2 Buttons) */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-[#0F4C5C] flex items-center gap-2">
            <Link2 className="w-4 h-4" />
            <span>{ar ? 'حسابات Refira الرسمية المربوطة (OAuth2)' : 'Connected Official Brand Accounts (OAuth2)'}</span>
          </h2>
          <span className="text-[11px] text-slate-500">
            {ar ? 'التوكنز مشفّرة بـ AES-256-GCM وتتجدد تلقائياً يومياً' : 'AES-256-GCM encrypted tokens with automated daily refresh'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {ALL_PLATFORMS.map((plat) => {
            const connected = accounts.find((a) => a.platform === plat && a.status === 'ACTIVE');
            const meta = PLATFORM_META[plat];
            const isConfigured = platformConfigs[plat];
            return (
              <div key={plat} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${meta.badge}`}>
                      {ar ? meta.ar : meta.en}
                    </span>
                    {connected ? (
                      <span className="text-[11px] font-extrabold text-emerald-700 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {ar ? 'مربوط' : 'Connected'}
                      </span>
                    ) : (
                      <span className="text-[11px] font-bold text-slate-400">{ar ? 'غير مربوط' : 'Not linked'}</span>
                    )}
                  </div>
                  {connected ? (
                    <p className="text-xs font-extrabold text-slate-900 truncate">
                      {connected.accountName} {connected.accountHandle ? `(${connected.accountHandle})` : ''}
                    </p>
                  ) : (
                    <p className="text-[11px] text-slate-500">
                      {isConfigured
                        ? ar ? 'جاهز للربط بضغطة زر' : 'Ready for 1-click OAuth2 connect'
                        : ar ? 'أضف مفاتيح OAuth في Railway للربط' : 'Add OAuth keys in Railway to connect'}
                    </p>
                  )}
                </div>

                {connected ? (
                  <button
                    type="button"
                    onClick={() => void handleDisconnect(connected.id)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 text-rose-700 text-xs font-extrabold"
                  >
                    <Unlink className="w-3.5 h-3.5" />
                    <span>{ar ? 'فصل الحساب' : 'Disconnect'}</span>
                  </button>
                ) : (
                  <LoadingButton
                    type="button"
                    loading={connectingPlatform === plat}
                    loadingText={ar ? 'جاري التحويل...' : 'Redirecting...'}
                    onClick={() => void handleConnect(plat)}
                    className="px-3 py-2 rounded-xl bg-[#0F4C5C] hover:bg-[#0A3743] text-white text-xs font-extrabold"
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    <span>{ar ? `ربط ${meta.ar}` : `Connect ${meta.en}`}</span>
                  </LoadingButton>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. One-Time Business Brand Profile & Auto-Pilot Setup */}
      {showProfilePanel && profile && (
        <form onSubmit={handleSaveProfile} className="bg-white rounded-2xl border border-[#0F4C5C]/25 p-5 sm:p-6 space-y-4 rf-fade-in">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-black text-[#0F4C5C]">
              {ar ? 'بروفايل البيزنس وفكرة المشروع (تُكتب مرة واحدة للعمل التلقائي)' : 'Business Brand Profile (One-Time Setup for Auto-Pilot)'}
            </h2>
            <button type="button" onClick={() => setShowProfilePanel(false)} className="text-slate-400 hover:text-slate-700">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{ar ? 'اسم البراند / المنصة' : 'Brand Name'}</label>
              <input
                value={profile.brandName}
                onChange={(e) => setProfile({ ...profile, brandName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{ar ? 'رقم واتساب صاحب المنصة (للتنبيهات)' : 'Owner WhatsApp Phone (Notifications)'}</label>
              <input
                value={profile.ownerWhatsappPhone ?? ''}
                onChange={(e) => setProfile({ ...profile, ownerWhatsappPhone: e.target.value })}
                placeholder="+201xxxxxxxxx"
                dir="ltr"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {ar ? 'فكرة المشروع والبيزنس بالكامل * (الـ AI هيعتمد عليها تلقائياً كل أسبوع)' : 'Core Business & Project Idea *'}
            </label>
            <textarea
              required
              rows={3}
              value={profile.businessIdea}
              onChange={(e) => setProfile({ ...profile, businessIdea: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">{ar ? 'الجمهور المستهدف' : 'Target Audience'}</label>
            <textarea
              rows={2}
              value={profile.targetAudience ?? ''}
              onChange={(e) => setProfile({ ...profile, targetAudience: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{ar ? 'عدد البوستات أسبوعياً' : 'Posts Per Week'}</label>
              <select
                value={profile.postsPerWeek}
                onChange={(e) => setProfile({ ...profile, postsPerWeek: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
              >
                {[3, 4, 5, 6, 7].map((n) => (
                  <option key={n} value={n}>
                    {ar ? `${n} بوستات / أسبوع` : `${n} posts / week`}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{ar ? 'يوم بداية الأسبوع التلقائي' : 'Weekly Auto-Start Day'}</label>
              <select
                value={profile.weekStartDay}
                onChange={(e) => setProfile({ ...profile, weekStartDay: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
              >
                {['SATURDAY', 'SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'].map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{ar ? 'لغة المحتوى الافتراضية' : 'Default Language'}</label>
              <select
                value={profile.defaultLanguage}
                onChange={(e) => setProfile({ ...profile, defaultLanguage: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
              >
                <option value="AR_EG">{ar ? 'عربي مصري' : 'Egyptian Arabic'}</option>
                <option value="BILINGUAL">{ar ? 'ثنائي (عربي + إنجليزي)' : 'Bilingual (AR + EN)'}</option>
                <option value="EN">English</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-5 pt-1">
            <label className="flex items-center gap-2 text-xs font-extrabold text-[#0F4C5C] cursor-pointer">
              <input
                type="checkbox"
                checked={profile.autopilotEnabled}
                onChange={(e) => setProfile({ ...profile, autopilotEnabled: e.target.checked })}
                className="w-4 h-4 accent-[#0F4C5C]"
              />
              <span>{ar ? 'تفعيل التوليد التلقائي كل بداية أسبوع (Auto-Pilot)' : 'Enable Weekly Auto-Pilot Generation'}</span>
            </label>
            <label className="flex items-center gap-2 text-xs font-extrabold text-[#0F4C5C] cursor-pointer">
              <input
                type="checkbox"
                checked={profile.autoGenerateImages}
                onChange={(e) => setProfile({ ...profile, autoGenerateImages: e.target.checked })}
                className="w-4 h-4 accent-[#0F4C5C]"
              />
              <span>{ar ? 'توليد صور تسويقية بالـ AI تلقائياً (وتُحذف فور النشر)' : 'Auto-Generate AI Marketing Images (Auto-Purged After Publish)'}</span>
            </label>
          </div>

          <LoadingButton
            type="submit"
            loading={savingProfile}
            loadingText={ar ? 'جاري الحفظ...' : 'Saving...'}
            className="px-6 py-2.5 rounded-xl bg-[#0F4C5C] hover:bg-[#0A3743] text-white text-xs font-extrabold"
          >
            {ar ? 'حفظ بروفايل البيزنس' : 'Save Brand Profile'}
          </LoadingButton>
        </form>
      )}

      {/* 3. Weekly Posts Review & Schedule Board */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-[#0F4C5C] flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              <span>{ar ? 'جدول بوستات الأسبوع والمراجعة' : 'Weekly Posts Review & Schedule'}</span>
            </h2>
            {latestSprint?.strategySummary && (
              <p className="text-xs text-slate-600 mt-1 max-w-3xl">{latestSprint.strategySummary}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {latestSprint && pendingReviewCount > 0 && (
              <LoadingButton
                type="button"
                loading={approvingSprintId === latestSprint.id}
                loadingText={ar ? 'جاري الاعتماد...' : 'Approving...'}
                onClick={() => void handleApproveAll(latestSprint.id)}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{ar ? `اعتماد الأسبوع كله (${pendingReviewCount})` : `Approve All (${pendingReviewCount})`}</span>
              </LoadingButton>
            )}

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(0);
              }}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700"
            >
              <option value="">{ar ? 'كل الحالات' : 'All Statuses'}</option>
              <option value="PENDING_REVIEW">{ar ? 'بانتظار المراجعة' : 'Pending Review'}</option>
              <option value="APPROVED">{ar ? 'معتمد ومجدول' : 'Approved'}</option>
              <option value="PUBLISHED">{ar ? 'تم النشر' : 'Published'}</option>
              <option value="FAILED">{ar ? 'فشل النشر' : 'Failed'}</option>
            </select>
          </div>
        </div>

        {loading ? (
          <SkeletonList rows={4} withAction />
        ) : visiblePosts.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <Sparkles className="w-10 h-10 text-[#F59E0B] mx-auto opacity-80" />
            <p className="text-sm font-bold text-slate-600">
              {ar
                ? 'لا توجد بوستات حالياً — اضغط «توليد خطة الأسبوع الآن» ليجهز لك الـ AI خطة الأسبوع بالصور!'
                : 'No scheduled posts yet — click "Generate Weekly Plan" to let AI create your weekly posts & visuals!'}
            </p>
          </div>
        ) : (
          <div className="space-y-4 rf-fade-in">
            <div className="grid gap-4">
              {visiblePosts.map((post) => {
                const pMeta = PLATFORM_META[post.platform] ?? { ar: post.platform, en: post.platform, badge: 'bg-slate-100 text-slate-800 border-slate-200' };
                const sMeta = STATUS_META[post.status] ?? STATUS_META.PENDING_REVIEW;
                const aud = post.audienceSegment ? AUDIENCE_LABEL[post.audienceSegment] : null;
                const isBusy = busyPostId === post.id;
                const fullCopy = [post.hook, post.captionBody, post.callToAction, post.utmUrl, post.hashtags].filter(Boolean).join('\n\n');

                return (
                  <div key={post.id} className="rounded-2xl border border-slate-200 p-4 sm:p-5 bg-slate-50/40 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${pMeta.badge}`}>
                          {ar ? pMeta.ar : pMeta.en}
                        </span>
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${sMeta.cls}`}>
                          {ar ? sMeta.ar : sMeta.en}
                        </span>
                        {aud && (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white border border-slate-200 text-slate-700">
                            {ar ? aud.ar : aud.en}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500">
                          <Clock className="w-3.5 h-3.5" />
                          {new Date(post.scheduledAt).toLocaleString(ar ? 'ar-EG' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(fullCopy);
                            setCopiedId(post.id);
                            setTimeout(() => setCopiedId(null), 1500);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                        >
                          {copiedId === post.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedId === post.id ? (ar ? 'نُسخ' : 'Copied') : ar ? 'نسخ النص' : 'Copy'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditPost(post)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-[#0F4C5C] hover:bg-[#EAF4F6]"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>{ar ? 'تعديل' : 'Edit'}</span>
                        </button>
                        {post.status === 'PENDING_REVIEW' && (
                          <LoadingButton
                            loading={isBusy}
                            onClick={() => void handleQuickApprove(post.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{ar ? 'اعتماد' : 'Approve'}</span>
                          </LoadingButton>
                        )}
                        {post.status !== 'PUBLISHED' && (
                          <LoadingButton
                            loading={isBusy}
                            onClick={() => void handlePublishNow(post.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#0F4C5C] hover:bg-[#0A3743] text-white text-[11px] font-extrabold"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>{ar ? 'نشر الآن' : 'Publish Now'}</span>
                          </LoadingButton>
                        )}
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDeletePost(post.id)}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                          aria-label="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid md:grid-cols-12 gap-4 items-start">
                      {/* Media Preview + Custom Video/Image Upload + Regenerate AI Image */}
                      <div className="md:col-span-4 space-y-2">
                        {post.mediaUrl ? (
                          post.mediaType === 'VIDEO' ? (
                            <video src={post.mediaUrl} controls className="w-full max-h-52 rounded-xl border border-slate-200 bg-black" />
                          ) : (
                            <img src={post.mediaUrl} alt={post.hook || 'Post visual'} className="w-full max-h-52 object-cover rounded-xl border border-slate-200 bg-white" />
                          )
                        ) : (
                          <div className="h-36 rounded-xl border border-dashed border-slate-300 bg-white flex flex-col items-center justify-center p-3 text-center text-[11px] text-slate-500 gap-1">
                            <ImageIcon className="w-6 h-6 text-slate-400" />
                            <span>
                              {post.status === 'PUBLISHED'
                                ? ar ? 'تم حذف الصورة المؤقتة تلقائياً بعد النشر ✓' : 'Temporary media auto-purged after publish ✓'
                                : ar ? 'لا توجد صورة بعد — ولّد صورة بالـ AI أو ارفع فيديو/صورة' : 'No media yet — generate AI image or upload video/image'}
                            </span>
                          </div>
                        )}

                        {post.status !== 'PUBLISHED' && (
                          <div className="flex flex-wrap gap-1.5">
                            <label className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 hover:border-[#0F4C5C] text-[11px] font-bold text-[#0F4C5C] cursor-pointer">
                              <Film className="w-3.5 h-3.5" />
                              <span>{ar ? 'رفع فيديو أو صورة' : 'Upload Video/Img'}</span>
                              <input
                                type="file"
                                accept="image/*,video/mp4,video/quicktime,video/webm"
                                className="hidden"
                                disabled={isBusy}
                                onChange={(e) => void handleCustomMediaUpload(post.id, e.target.files?.[0])}
                              />
                            </label>
                            <LoadingButton
                              loading={isBusy}
                              onClick={() => void handleRegenerateImage(post.id)}
                              className="px-2.5 py-1.5 rounded-lg bg-[#FEF3C7] hover:bg-[#FDE68A] text-[#92400E] text-[11px] font-extrabold"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              <span>{ar ? 'صورة AI' : 'AI Image'}</span>
                            </LoadingButton>
                          </div>
                        )}
                      </div>

                      {/* Copy & Strategy Details */}
                      <div className="md:col-span-8 space-y-2 text-xs">
                        {post.hook && <p className="font-black text-slate-900 text-sm">{post.hook}</p>}
                        <p className="text-slate-700 whitespace-pre-line leading-relaxed">{post.captionBody}</p>
                        {post.callToAction && <p className="font-extrabold text-[#0F4C5C]">{post.callToAction}</p>}
                        {post.hashtags && <p className="text-sky-700 font-bold">{post.hashtags}</p>}
                        {post.mediaBuyerReason && (
                          <p className="text-[11px] text-slate-500 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
                            <strong>{ar ? 'سبب اختيار الميعاد:' : 'Media Buyer Note:'}</strong> {post.mediaBuyerReason}
                          </p>
                        )}
                        {post.visualDirection && (
                          <p className="text-[11px] text-slate-500 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
                            <strong>{ar ? 'توجيه التصميم (Art Director):' : 'Visual Direction:'}</strong> {post.visualDirection}
                          </p>
                        )}
                        {post.lastError && (
                          <p className="text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5">
                            {post.lastError}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <Pagination page={safePage} totalPages={totalPages} totalElements={totalElements} onPageChange={setPage} />
          </div>
        )}
      </section>

      {/* Generate Weekly Sprint Modal */}
      {sprintOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60" onClick={() => setSprintOpen(false)}>
          <div className="bg-white rounded-3xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-[#0F4C5C] flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#F59E0B]" />
                <span>{ar ? 'توليد خطة الأسبوع بالـ AI' : 'Generate Weekly Content Sprint'}</span>
              </h3>
              <button type="button" onClick={() => setSprintOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleGenerateSprint} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{ar ? 'بداية الأسبوع' : 'Week Start Date'}</label>
                  <input
                    type="date"
                    value={weekStartDate}
                    onChange={(e) => setWeekStartDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{ar ? 'لغة المحتوى' : 'Language'}</label>
                  <select
                    value={sprintLang}
                    onChange={(e) => setSprintLang(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                  >
                    <option value="AR_EG">{ar ? 'عربي مصري' : 'Egyptian Arabic'}</option>
                    <option value="BILINGUAL">{ar ? 'ثنائي (عربي + إنجليزي)' : 'Bilingual'}</option>
                    <option value="EN">English</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">{ar ? 'المنصات المستهدفة' : 'Target Platforms'}</label>
                <div className="flex flex-wrap gap-2">
                  {ALL_PLATFORMS.map((p) => {
                    const active = sprintPlatforms.includes(p);
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() =>
                          setSprintPlatforms((prev) =>
                            prev.includes(p) ? (prev.length > 1 ? prev.filter((x) => x !== p) : prev) : [...prev, p]
                          )
                        }
                        className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border ${
                          active ? 'bg-[#0F4C5C] text-white border-[#0F4C5C]' : 'bg-white text-slate-600 border-slate-300'
                        }`}
                      >
                        {ar ? PLATFORM_META[p].ar : PLATFORM_META[p].en}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {ar ? 'أفكار أو عروض خاصة للأسبوع ده (اختياري — لو سبتها فاضية الـ AI هيكمل تلقائياً)' : 'Weekly Notes / Offers (Optional)'}
                </label>
                <textarea
                  rows={3}
                  value={textNotes}
                  onChange={(e) => setTextNotes(e.target.value)}
                  placeholder={ar ? 'مثال: ركز الأسبوع ده على عروض الليزر قبل الصيف وجذب عيادات الأسنان في المعادي...' : 'Optional weekly campaign focus...'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs"
                />
              </div>

              {/* Voice Note Recorder (Optional) */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-slate-700 flex items-center gap-2">
                  <Mic className="w-4 h-4 text-[#0F4C5C]" />
                  <span>{ar ? 'فويس نوت بأفكارك (اختياري)' : 'Voice Note (Optional)'}</span>
                </div>
                <div className="flex items-center gap-2">
                  {!recording ? (
                    <button
                      type="button"
                      onClick={() => void startRecording()}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0F4C5C] text-white text-xs font-bold"
                    >
                      <Mic className="w-3.5 h-3.5" />
                      <span>{voiceBlob ? (ar ? 'إعادة التسجيل' : 'Re-record') : ar ? 'تسجيل صوت' : 'Record'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={stopRecording}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold animate-pulse"
                    >
                      <Square className="w-3.5 h-3.5" />
                      <span>{ar ? 'إيقاف التسجيل' : 'Stop'}</span>
                    </button>
                  )}
                  {voiceBlob && (
                    <button type="button" onClick={() => setVoiceBlob(null)} className="text-xs font-bold text-rose-600">
                      {ar ? 'حذف' : 'Clear'}
                    </button>
                  )}
                </div>
              </div>

              {/* Optional Images Upload */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-[#0F4C5C] cursor-pointer">
                  <Upload className="w-4 h-4" />
                  <span>
                    {sprintImages.length > 0
                      ? ar ? `تم اختيار ${sprintImages.length} صورة (اضغط للتغيير)` : `${sprintImages.length} image(s) selected`
                      : ar ? 'رفع صور جاهزة للأسبوع (اختياري — وإلا الـ AI هيولّد الصور)' : 'Upload Images (Optional — otherwise AI generates images)'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => setSprintImages(Array.from(e.target.files ?? []).slice(0, 6))}
                  />
                </label>
              </div>

              <LoadingButton
                type="submit"
                loading={generating}
                loadingText={ar ? 'جاري تحليل البيزنس وتوليد خطة الأسبوع والصور...' : 'Generating weekly plan & visuals...'}
                className="w-full py-3 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 font-extrabold text-sm"
              >
                <Sparkles className="w-4 h-4" />
                <span>{ar ? 'توليد خطة الأسبوع الآن (Single-Shot Gemini 2.5)' : 'Generate Weekly Plan'}</span>
              </LoadingButton>
            </form>
          </div>
        </div>
      )}

      {/* Edit Post Modal */}
      {editPost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60" onClick={() => setEditPost(null)}>
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-[#0F4C5C]">{ar ? 'تعديل البوست وميعاد النشر' : 'Edit Scheduled Post'}</h3>
              <button type="button" onClick={() => setEditPost(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEditPost} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{ar ? 'الجملة الافتتاحية (Hook)' : 'Hook'}</label>
                <input
                  value={editPost.hook ?? ''}
                  onChange={(e) => setEditPost({ ...editPost, hook: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{ar ? 'محتوى البوست' : 'Caption Body'}</label>
                <textarea
                  rows={5}
                  value={editPost.captionBody}
                  onChange={(e) => setEditPost({ ...editPost, captionBody: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{ar ? 'الدعوة للإجراء (CTA)' : 'Call To Action'}</label>
                <input
                  value={editPost.callToAction ?? ''}
                  onChange={(e) => setEditPost({ ...editPost, callToAction: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{ar ? 'الهاشتاجات' : 'Hashtags'}</label>
                <input
                  value={editPost.hashtags ?? ''}
                  onChange={(e) => setEditPost({ ...editPost, hashtags: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <LoadingButton
                type="submit"
                loading={savingPost}
                loadingText={ar ? 'جاري الحفظ...' : 'Saving...'}
                className="w-full py-2.5 rounded-xl bg-[#0F4C5C] text-white font-extrabold text-xs"
              >
                {ar ? 'حفظ التعديلات' : 'Save Changes'}
              </LoadingButton>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
