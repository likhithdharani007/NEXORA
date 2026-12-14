import {Eye, EyeOff} from 'lucide-react';
import {useId, useState} from 'react';

interface PasswordInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  helperText?: string;
  autoComplete?: string;
}

export function PasswordInput({
  label,
  value,
  onChange,
  placeholder = 'Type any password',
  disabled = false,
  required = true,
  helperText,
  autoComplete = 'current-password',
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const inputId = useId();

  return (
    <div className="space-y-1.5">
      <label htmlFor={inputId} className="block text-sm font-medium text-[#08090B]">
        {label}
      </label>
      <div className="relative">
        <input
          id={inputId}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          autoComplete={autoComplete}
          className="w-full h-11 rounded-lg border border-[#D8D2C5] bg-[#FAF8F3] pl-3.5 pr-24 text-sm text-[#08090B] placeholder:text-[#78756E] focus:border-[#1B4332] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20 disabled:cursor-not-allowed disabled:opacity-50"
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          disabled={disabled}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-[#4B524D] hover:bg-[#EAE5DA] hover:text-[#08090B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332] disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          {visible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          <span>{visible ? 'Hide' : 'Show'}</span>
        </button>
      </div>
      {helperText && <p className="text-xs text-[#5A5750]">{helperText}</p>}
    </div>
  );
}
