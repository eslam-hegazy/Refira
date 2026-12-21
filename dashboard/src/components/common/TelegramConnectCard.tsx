import { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCircle2, ExternalLink, RefreshCw, Send, Unlink } from 'lucide-react';
import { LoadingButton } from '../ui/Spinner';
import { useLanguage } from '../../app/providers/LanguageContext';
import { api, extractErrorMessage } from '../../services/api/client';
import type { ApiResponse } from '../../services/api/types';

interface TelegramStatus {
  configured: boolean;
  botUsername?: string | null;
  linked: boolean;
  telegramUsername?: string | null;
  linkUrl?: string | null;
}

export function TelegramConnectCard({
  subtitleAr,
  subtitleEn,
}: {
  subtitleAr?: string;
  subtitleEn?: string;
}) {
  const { lang } = useLanguage();
  const [status, setStatus] = useState<TelegramStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [testing, setTesting] = useState(false);
  const [unlinking, setUnlinking] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    api
      .get<ApiResponse<TelegramStatus>>('/api/v1/telegram/status')
      .then((r) => setStatus(r.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const sendTest = async () => {
    if (testing) return;
    setTesting(true);
    setMsg(null);
    try {
      await api.post('/api/v1/telegram/test');
      setMsg({
        type: 'ok',
        text: lang === 'ar' ? 'تم إرسال رسالة تجريبية على تليجرام بنجاح ✓' : 'Test Telegram message sent ✓',
      });
    } catch (err) {
      setMsg({ type: 'err', text: extractErrorMessage(err) });
    } finally {
      setTesting(false);
    }
  };

  const handleUnlink = async () => {
    if (unlinking) return;
    setUnlinking(true);
    setMsg(null);
    try {
      await api.delete('/api/v1/telegram/unlink');
      load();
      setMsg({
        type: 'ok',
        text: lang === 'ar' ? 'تم فصل ربط تليجرام' : 'Telegram unlinked',
      });
    } catch (err) {
      setMsg({ type: 'err', text: extractErrorMessage(err) });
    } finally {
      setUnlinking(false);
    }
  };

  if (loading && !status) return null;

  return (
    <section className="bg-white rounded-2xl border border-sky-200 p-5 space-y-3 shadow-2xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-extrabold text-[#0F4C5C] text-sm">
                {lang === 'ar' ? 'إشعارات تليجرام الفورية (مجانية 100%)' : 'Instant Telegram Notifications (100% Free)'}
              </h2>
              {status?.linked ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-extrabold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'ar' ? 'مربوط' : 'Linked'}
                    {status.telegramUsername ? ` (@${status.telegramUsername})` : ''}
                  </span>
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-bold">
                  {lang === 'ar' ? 'غير مربوط بعد' : 'Not linked yet'}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {lang === 'ar'
                ? subtitleAr || 'اربط حسابك ببوت تليجرام بضغطة واحدة لتصلك إشعارات الحجوزات والتنبيهات فوراً.'
                : subtitleEn || 'Link your Telegram in one click to receive instant booking and alert notifications.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={load}
          className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-500"
          title={lang === 'ar' ? 'تحديث الحالة' : 'Refresh status'}
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {!status?.configured ? (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-bold">
          {lang === 'ar'
            ? 'بوت تليجرام غير مفعّل على السيرفر بعد — أضف متغيري TELEGRAM_BOT_TOKEN و TELEGRAM_BOT_USERNAME في Railway لتفعيله فوراً.'
            : 'Telegram Bot is not configured on the server yet — add TELEGRAM_BOT_TOKEN and TELEGRAM_BOT_USERNAME in Railway.'}
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          {!status.linked && status.linkUrl && (
            <a
              href={status.linkUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold shadow-xs"
            >
              <Send className="w-4 h-4" />
              <span>{lang === 'ar' ? 'ربط تليجرام الآن (اضغط Start في البوت)' : 'Connect Telegram Now (Click Start)'}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
          {status.linked && (
            <>
              <LoadingButton
                type="button"
                loading={testing}
                loadingText={lang === 'ar' ? 'جاري الإرسال...' : 'Sending...'}
                onClick={() => void sendTest()}
                className="px-4 py-2 rounded-xl bg-[#0F4C5C] hover:bg-[#0A3743] text-white text-xs font-extrabold"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'إرسال إشعار تجريبي' : 'Send Test Notification'}</span>
              </LoadingButton>
              <LoadingButton
                type="button"
                loading={unlinking}
                loadingText={lang === 'ar' ? 'جاري الفصل...' : 'Unlinking...'}
                onClick={() => void handleUnlink()}
                className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-extrabold"
              >
                <Unlink className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'فصل تليجرام' : 'Unlink'}</span>
              </LoadingButton>
            </>
          )}
        </div>
      )}

      {msg && (
        <p className={`text-xs font-bold ${msg.type === 'ok' ? 'text-emerald-700' : 'text-rose-600'}`}>
          {msg.text}
        </p>
      )}
    </section>
  );
}
