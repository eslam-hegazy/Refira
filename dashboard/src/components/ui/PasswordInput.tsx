import { forwardRef, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useLanguage } from '../../app/providers/LanguageContext';

interface PasswordInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  /** Optional leading icon (e.g. <Lock />) rendered at start-3.5 */
  icon?: ReactNode;
  wrapperClassName?: string;
}

/**
 * Password input with an RTL-friendly Show / Hide (Eye / EyeOff) toggle button.
 */
export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(function PasswordInput(
  { icon, className = '', wrapperClassName = '', ...rest },
  ref
) {
  const { lang } = useLanguage();
  const [visible, setVisible] = useState(false);

  return (
    <div className={`relative ${wrapperClassName}`}>
      {icon && (
        <span className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3.5 text-slate-400">
          {icon}
        </span>
      )}
      <input
        ref={ref}
        type={visible ? 'text' : 'password'}
        className={`pe-10 ${icon ? 'ps-10' : ''} ${className}`}
        {...rest}
      />
      <button
        type="button"
        tabIndex={-1}
        onClick={() => setVisible((v) => !v)}
        aria-label={
          visible
            ? lang === 'ar' ? 'إخفاء كلمة المرور' : 'Hide password'
            : lang === 'ar' ? 'إظهار كلمة المرور' : 'Show password'
        }
        className="absolute top-1/2 -translate-y-1/2 end-2.5 p-1 rounded-lg text-slate-400 hover:text-[#0F4C5C] focus:outline-none"
      >
        {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  );
});
