import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FileText, Shield, Scale, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { LEGAL_DOCUMENTS, type LegalDocType } from '../../content/legalContent';

interface LegalModalProps {
  activeDoc: LegalDocType | null;
  onChangeDoc: (doc: LegalDocType | null) => void;
}

export function LegalModal({ activeDoc, onChangeDoc }: LegalModalProps) {
  const { lang } = useLanguage();

  useEffect(() => {
    if (!activeDoc) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onChangeDoc(null);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeDoc, onChangeDoc]);

  const docs = LEGAL_DOCUMENTS[lang];
  const current = activeDoc ? docs[activeDoc] : null;

  const tabs: { id: LegalDocType; label: string; icon: typeof FileText }[] = [
    { id: 'terms', label: docs.terms.title, icon: FileText },
    { id: 'privacy', label: docs.privacy.title, icon: Shield },
    { id: 'medical', label: docs.medical.title, icon: Scale },
  ];

  return (
    <AnimatePresence>
      {activeDoc && current && (
        <div
          className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="legal-modal-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => onChangeDoc(null)}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
          />

          {/* Dialog */}
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="relative z-10 w-full sm:max-w-2xl max-h-[88dvh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-slate-200"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-slate-200 bg-[#F8FAFC]">
              <div>
                <h2 id="legal-modal-title" className="text-lg sm:text-xl font-black text-[#0F4C5C]">
                  {current.title}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">{current.updatedAt}</p>
              </div>
              <button
                type="button"
                onClick={() => onChangeDoc(null)}
                aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
                className="inline-flex items-center justify-center w-11 h-11 rounded-xl text-slate-600 hover:bg-slate-200/70 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Policy Switcher Tabs */}
            <div className="flex items-center gap-1.5 px-5 sm:px-6 py-2.5 bg-white border-b border-slate-200 overflow-x-auto">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = tab.id === activeDoc;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onChangeDoc(tab.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer min-h-[38px] ${
                      active
                        ? 'bg-[#0F4C5C] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Body */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
              {current.sections.map((sec, idx) => (
                <div key={idx}>
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                    {sec.heading}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{sec.body}</p>
                </div>
              ))}
            </div>

            {/* Footer */}
            <div className="px-5 sm:px-6 py-3.5 border-t border-slate-200 bg-[#F8FAFC] flex justify-end">
              <button
                type="button"
                onClick={() => onChangeDoc(null)}
                className="inline-flex items-center justify-center min-h-[44px] px-6 py-2 rounded-xl bg-[#0F4C5C] hover:bg-[#0A3743] text-white text-sm font-bold transition-colors cursor-pointer"
              >
                {lang === 'ar' ? 'فهمت، إغلاق' : 'Got it, Close'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
