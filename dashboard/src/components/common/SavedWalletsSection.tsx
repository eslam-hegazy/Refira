import { useCallback, useEffect, useState } from 'react';
import { CreditCard, Pencil, Plus, Smartphone, Trash2, Wallet as WalletIcon, X } from 'lucide-react';
import { LoadingButton } from '../ui/Spinner';
import { useLanguage } from '../../app/providers/LanguageContext';
import { api, extractErrorMessage } from '../../services/api/client';
import type { ApiResponse } from '../../services/api/types';

export interface SavedWalletItem {
  id: string;
  label: string;
  method: 'INSTAPAY' | 'E_WALLET';
  account: string;
}

function parseSavedWallets(raw?: string | null): SavedWalletItem[] {
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr.filter((x) => x && typeof x.account === 'string' && x.account.trim());
  } catch {
    return [];
  }
}

export function useSavedWallets() {
  const [wallets, setWallets] = useState<SavedWalletItem[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(() => {
    api
      .get<ApiResponse<string>>('/api/v1/auth/saved-wallets')
      .then((r) => setWallets(parseSavedWallets(r.data.data)))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const persist = async (next: SavedWalletItem[]) => {
    const res = await api.put<ApiResponse<string>>('/api/v1/auth/saved-wallets', {
      walletsJson: JSON.stringify(next),
    });
    const parsed = parseSavedWallets(res.data.data);
    setWallets(parsed);
    return parsed;
  };

  return { wallets, loading, reload, persist };
}

export function SavedWalletDropdown({
  wallets,
  onSelect,
}: {
  wallets: SavedWalletItem[];
  onSelect: (wallet: SavedWalletItem) => void;
}) {
  const { lang } = useLanguage();
  if (wallets.length === 0) return null;

  return (
    <div className="space-y-1">
      <label className="block text-xs font-extrabold text-[#0F4C5C]">
        {lang === 'ar'
          ? 'اختيار سريع من محافظك المحفوظة (إنستاباي / فودافون كاش):'
          : 'Quick Select from Your Saved Wallets (InstaPay / Vodafone Cash):'}
      </label>
      <select
        defaultValue=""
        onChange={(e) => {
          const picked = wallets.find((w) => w.id === e.target.value);
          if (picked) onSelect(picked);
        }}
        className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F4C5C]/30 bg-[#EAF4F6]/50 text-xs font-bold text-[#0F4C5C]"
      >
        <option value="">
          {lang === 'ar'
            ? '— اختر محفظة محفوظة لتعبئة البيانات تلقائياً —'
            : '— Select a saved wallet to auto-fill —'}
        </option>
        {wallets.map((w) => (
          <option key={w.id} value={w.id}>
            {w.method === 'INSTAPAY'
              ? (lang === 'ar' ? 'إنستاباي' : 'InstaPay')
              : (lang === 'ar' ? 'فودافون كاش / محفظة' : 'Vodafone Cash / E-Wallet')}
            {w.label ? ` (${w.label})` : ''} — {w.account}
          </option>
        ))}
      </select>
    </div>
  );
}

export function SavedWalletsManager({
  wallets,
  onSave,
}: {
  wallets: SavedWalletItem[];
  onSave: (next: SavedWalletItem[]) => Promise<SavedWalletItem[]>;
}) {
  const { lang } = useLanguage();
  const [method, setMethod] = useState<'INSTAPAY' | 'E_WALLET'>('INSTAPAY');
  const [label, setLabel] = useState('');
  const [account, setAccount] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const startEdit = (w: SavedWalletItem) => {
    setEditingId(w.id);
    setMethod(w.method);
    setLabel(w.label);
    setAccount(w.account);
    setMsg(null);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setMethod('INSTAPAY');
    setLabel('');
    setAccount('');
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || !account.trim()) return;
    setSaving(true);
    setMsg(null);
    try {
      const resolvedLabel =
        label.trim() ||
        (method === 'INSTAPAY'
          ? lang === 'ar' ? 'حساب إنستاباي' : 'InstaPay'
          : lang === 'ar' ? 'فودافون كاش' : 'Vodafone Cash');
      const next: SavedWalletItem[] = editingId
        ? wallets.map((w) =>
            w.id === editingId ? { ...w, label: resolvedLabel, method, account: account.trim() } : w
          )
        : [
            ...wallets,
            {
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              label: resolvedLabel,
              method,
              account: account.trim(),
            },
          ];
      await onSave(next);
      cancelEdit();
      setMsg({
        type: 'ok',
        text: editingId
          ? lang === 'ar' ? 'تم تعديل المحفظة بنجاح ✓' : 'Wallet updated ✓'
          : lang === 'ar' ? 'تم حفظ المحفظة بنجاح ✓' : 'Wallet saved ✓',
      });
    } catch (err) {
      setMsg({ type: 'err', text: extractErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (saving) return;
    setSaving(true);
    setMsg(null);
    try {
      await onSave(wallets.filter((w) => w.id !== id));
    } catch (err) {
      setMsg({ type: 'err', text: extractErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
      <div className="flex items-center gap-2">
        <WalletIcon className="w-5 h-5 text-[#0F4C5C]" />
        <div>
          <h2 className="font-extrabold text-[#0F4C5C] text-sm">
            {lang === 'ar' ? 'إعدادات محافظك المحفوظة (إنستاباي / فودافون كاش)' : 'Your Saved Wallets (InstaPay / Vodafone Cash)'}
          </h2>
          <p className="text-[11px] text-slate-500">
            {lang === 'ar'
              ? 'احفظ محافظك مرة واحدة عشان تظهرلك مباشرة في قائمة منسدلة وقت التسوية أو السحب.'
              : 'Save your accounts once so you can pick them quickly from a dropdown during settlements or payouts.'}
          </p>
        </div>
      </div>

      {wallets.length > 0 && (
        <div className="grid sm:grid-cols-2 gap-2.5">
          {wallets.map((w) => (
            <div
              key={w.id}
              className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  w.method === 'INSTAPAY' ? 'bg-[#EAF4F6] text-[#0F4C5C]' : 'bg-rose-50 text-rose-700'
                }`}>
                  {w.method === 'INSTAPAY' ? <CreditCard className="w-4 h-4" /> : <Smartphone className="w-4 h-4" />}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-slate-900 truncate">
                    {w.label}{' '}
                    <span className="text-[10px] font-bold text-[#0F4C5C]">
                      ({w.method === 'INSTAPAY' ? (lang === 'ar' ? 'إنستاباي' : 'InstaPay') : (lang === 'ar' ? 'فودافون كاش / محفظة' : 'Vodafone Cash')})
                    </span>
                  </p>
                  <p className="text-xs font-mono text-slate-600 truncate" dir="ltr">
                    {w.account}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => startEdit(w)}
                  className="p-1.5 rounded-lg text-[#0F4C5C] hover:bg-[#EAF4F6]"
                  aria-label={lang === 'ar' ? 'تعديل المحفظة' : 'Edit wallet'}
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleDelete(w.id)}
                  className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                  aria-label={lang === 'ar' ? 'حذف المحفظة' : 'Remove wallet'}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleAdd} className="grid sm:grid-cols-12 gap-2.5 items-center pt-1">
        <select
          value={method}
          onChange={(e) => setMethod(e.target.value as 'INSTAPAY' | 'E_WALLET')}
          className="sm:col-span-3 px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-bold"
        >
          <option value="INSTAPAY">{lang === 'ar' ? 'إنستاباي (InstaPay)' : 'InstaPay'}</option>
          <option value="E_WALLET">{lang === 'ar' ? 'فودافون كاش / محفظة' : 'Vodafone Cash / E-Wallet'}</option>
        </select>
        <input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder={lang === 'ar' ? 'اسم مميز (مثال: محفظتي الأساسية)' : 'Label (e.g. Primary Wallet)'}
          className="sm:col-span-3 px-3 py-2.5 rounded-xl border border-slate-300 text-xs"
        />
        <input
          required
          value={account}
          onChange={(e) => setAccount(e.target.value)}
          placeholder={
            method === 'INSTAPAY'
              ? (lang === 'ar' ? 'عنوان إنستاباي (name@instapay) *' : 'InstaPay IPA (name@instapay) *')
              : (lang === 'ar' ? 'رقم فودافون كاش / المحفظة (010...) *' : 'Vodafone Cash / Wallet Number *')
          }
          dir="ltr"
          className="sm:col-span-4 px-3 py-2.5 rounded-xl border border-slate-300 text-xs"
        />
        <div className="sm:col-span-2 flex items-center gap-1.5">
          <LoadingButton
            type="submit"
            loading={saving}
            loadingText={lang === 'ar' ? 'حفظ...' : 'Saving...'}
            className="flex-1 py-2.5 px-3 rounded-xl bg-[#0F4C5C] hover:bg-[#0A3743] text-white text-xs font-extrabold"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{editingId ? (lang === 'ar' ? 'تحديث' : 'Update') : (lang === 'ar' ? 'إضافة' : 'Add')}</span>
          </LoadingButton>
          {editingId && (
            <button
              type="button"
              onClick={cancelEdit}
              className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600"
              aria-label={lang === 'ar' ? 'إلغاء' : 'Cancel'}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </form>

      {msg && (
        <p className={`text-xs font-bold ${msg.type === 'ok' ? 'text-emerald-700' : 'text-rose-600'}`}>
          {msg.text}
        </p>
      )}
    </section>
  );
}
