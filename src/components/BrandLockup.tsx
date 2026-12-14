import {Leaf} from 'lucide-react';
import {useState} from 'react';

interface BrandLockupProps {
  variant?: 'compact' | 'large';
  tone?: 'light' | 'dark';
  className?: string;
}

export function BrandLockup({
  variant = 'large',
  tone = 'light',
  className = '',
}: BrandLockupProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const isCompact = variant === 'compact';
  const isDark = tone === 'dark';

  const nameColor = isDark ? 'text-[#FAF8F3]' : 'text-[#0B3B4A]';
  const taglineColor = isDark ? 'text-[#8FC9A3]' : 'text-[#3E6873]';

  return (
    <div
      className={`inline-flex items-center ${isCompact ? 'gap-2.5 sm:gap-3' : 'gap-3.5 sm:gap-4'} ${className}`}
    >
      <div
        className={`shrink-0 overflow-hidden rounded-full bg-[#08090B] ring-1 ring-[#0B3B4A]/15 ${
          isCompact ? 'h-9 w-9 sm:h-10 sm:w-10' : 'h-14 w-14 sm:h-16 sm:w-16'
        }`}
      >
        {imgFailed ? (
          <div className="flex h-full w-full items-center justify-center text-[#3FA535]">
            <Leaf className={isCompact ? 'h-5 w-5' : 'h-7 w-7'} />
          </div>
        ) : (
          <img
            src="/assets/aistudio/image_0981d2fe.png"
            alt="NEXORA logo"
            title="NEXORA | Intelligence for a cleaner tomorrow"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover select-none"
          />
        )}
      </div>

      <div className="flex flex-col items-center text-center min-w-0">
        <span
          className={`font-display font-extrabold uppercase tracking-[0.08em] leading-none whitespace-nowrap ${nameColor} ${
            isCompact ? 'text-lg sm:text-xl' : 'text-2xl sm:text-3xl'
          }`}
        >
          NE<span className="text-[#3FA535]">X</span>ORA
        </span>
        <span
          className={`uppercase font-medium tracking-[0.2em] leading-snug text-center ${taglineColor} ${
            isCompact
              ? 'hidden sm:block mt-1 text-[9px] max-w-[230px]'
              : 'mt-1.5 text-[10px] sm:text-xs max-w-[260px] sm:max-w-none'
          }`}
        >
          INTELLIGENCE FOR A CLEANER TOMORROW
        </span>
      </div>
    </div>
  );
}
