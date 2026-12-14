import {Leaf} from 'lucide-react';
import {motion, useReducedMotion} from 'motion/react';
import {useEffect, useState} from 'react';

interface OpeningAnimationProps {
  mode: 'site-open' | 'member-enter';
  memberName?: string;
  onComplete: () => void;
}

const DURATION_MS = 3000;

export function OpeningAnimation({mode, memberName, onComplete}: OpeningAnimationProps) {
  const prefersReducedMotion = useReducedMotion();
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      onComplete();
    }, prefersReducedMotion ? 1000 : DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [onComplete, prefersReducedMotion]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="NEXORA intro animation"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#08090B] text-[#FAF8F3] px-6"
    >
      {/* Subtle forest green aura expanding softly behind the center graphic */}
      <motion.div
        aria-hidden="true"
        initial={prefersReducedMotion ? false : {scale: 0.65, opacity: 0}}
        animate={{scale: 1, opacity: 1}}
        transition={{duration: 0.9, ease: [0.16, 1, 0.3, 1]}}
        className="pointer-events-none absolute h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(63,165,53,0.22)_0%,rgba(11,59,74,0.14)_45%,transparent_72%)]"
      />

      {/* Whole-page pop in, then rock-steady stabilization across 3 seconds */}
      <motion.div
        initial={prefersReducedMotion ? false : {scale: 0.72, opacity: 0, y: 18}}
        animate={
          prefersReducedMotion
            ? {scale: 1, opacity: 1, y: 0}
            : {
                scale: [0.72, 1.07, 0.985, 1, 1],
                opacity: [0, 1, 1, 1, 1],
                y: [18, -4, 2, 0, 0],
              }
        }
        transition={{
          duration: 3,
          times: [0, 0.22, 0.34, 0.45, 1],
          ease: [0.16, 1, 0.3, 1],
        }}
        className="relative z-10 flex flex-col items-center text-center max-w-lg w-full will-change-transform"
      >
        <div className="relative w-56 h-56 sm:w-72 sm:h-72 flex items-center justify-center">
          {imageError ? (
            <div className="flex h-56 w-56 items-center justify-center rounded-full border border-[#3FA535]/60 bg-[#0B1410]">
              <Leaf className="h-16 w-16 text-[#3FA535]" />
            </div>
          ) : (
            <img
              src="/assets/aistudio/image_a24bfae4.png"
              alt="NEXORA logo emblem"
              referrerPolicy="no-referrer"
              onError={() => setImageError(true)}
              className="h-full w-full object-contain select-none"
            />
          )}

          {/* Crisp pop ring flash on arrival, then settles completely still */}
          {!prefersReducedMotion && (
            <motion.div
              aria-hidden="true"
              initial={{scale: 0.75, opacity: 0.75}}
              animate={{scale: 1.32, opacity: 0}}
              transition={{duration: 1.0, ease: [0.16, 1, 0.3, 1]}}
              className="pointer-events-none absolute inset-4 rounded-full border-2 border-[#3FA535]"
            />
          )}
        </div>

        {/* Name below the logo, fading in smoothly after the logo appears */}
        <motion.div
          initial={
            prefersReducedMotion
              ? false
              : {opacity: 0, y: 12, letterSpacing: '0.16em'}
          }
          animate={{opacity: 1, y: 0, letterSpacing: '0.08em'}}
          transition={
            prefersReducedMotion
              ? {duration: 0}
              : {delay: 0.45, duration: 0.65, ease: [0.16, 1, 0.3, 1]}
          }
          className="mt-4 flex flex-col items-center text-center"
        >
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-[0.08em] text-[#FAF8F3]">
            NE<span className="text-[#3FA535]">X</span>ORA
          </h1>
        </motion.div>

        {/* Tagline directly below NEXORA */}
        <motion.p
          initial={prefersReducedMotion ? false : {opacity: 0, y: 8}}
          animate={{opacity: 1, y: 0}}
          transition={
            prefersReducedMotion
              ? {duration: 0}
              : {delay: 0.85, duration: 0.55, ease: [0.16, 1, 0.3, 1]}
          }
          className="mt-2 max-w-xs sm:max-w-none text-[11px] sm:text-xs font-medium uppercase tracking-[0.2em] text-[#8FC9A3] text-center leading-relaxed"
        >
          INTELLIGENCE FOR A CLEANER TOMORROW
        </motion.p>

        {mode === 'member-enter' && memberName && (
          <motion.p
            initial={prefersReducedMotion ? false : {opacity: 0}}
            animate={{opacity: 1}}
            transition={prefersReducedMotion ? {duration: 0} : {delay: 1.1, duration: 0.4}}
            className="mt-3 text-sm text-[#B7C4BC]"
          >
            Welcome, {memberName}
          </motion.p>
        )}
      </motion.div>

      <button
        type="button"
        onClick={onComplete}
        className="absolute bottom-7 right-7 rounded-lg border border-[#3FA535]/50 bg-[#08090B]/80 px-4 py-2 text-xs font-medium text-[#FAF8F3] hover:bg-[#1B4332] transition-colors"
      >
        Skip
      </button>
    </div>
  );
}
