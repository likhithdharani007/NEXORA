import {motion, useReducedMotion} from 'motion/react';
import {useEffect} from 'react';

interface CoinJarAnimationProps {
  coinsEarned: number;
  onComplete: () => void;
}

const DROPPING_COINS = [
  {id: 1, targetX: 82, targetY: 162, delay: 0.15, rotate: -14},
  {id: 2, targetX: 108, targetY: 164, delay: 0.4, rotate: 12},
  {id: 3, targetX: 95, targetY: 150, delay: 0.65, rotate: -6},
  {id: 4, targetX: 74, targetY: 146, delay: 0.9, rotate: 18},
  {id: 5, targetX: 115, targetY: 148, delay: 1.15, rotate: -10},
  {id: 6, targetX: 96, targetY: 134, delay: 1.4, rotate: 8},
  {id: 7, targetX: 84, targetY: 132, delay: 1.65, rotate: -16},
];

export function CoinJarAnimation({coinsEarned, onComplete}: CoinJarAnimationProps) {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      onComplete();
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [onComplete]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#08090B]/70 backdrop-blur-sm p-4"
    >
      <motion.div
        initial={{opacity: 0, scale: 0.9, y: 12}}
        animate={{opacity: 1, scale: 1, y: 0}}
        exit={{opacity: 0, scale: 0.94, y: 8}}
        transition={{duration: 0.25, ease: [0.16, 1, 0.3, 1]}}
        className="w-full max-w-sm rounded-2xl border border-[#2D6A4F] bg-[#08090B] p-7 text-center text-[#FAF8F3] shadow-2xl"
      >
        <div className="mx-auto w-48 h-52 relative">
          <svg viewBox="0 0 190 210" className="w-full h-full overflow-visible">
            <defs>
              <linearGradient id="goldCoinGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="45%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#B45309" />
              </linearGradient>
              <linearGradient id="glassBodyGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#FAF8F3" stopOpacity="0.22" />
                <stop offset="30%" stopColor="#FAF8F3" stopOpacity="0.06" />
                <stop offset="75%" stopColor="#FAF8F3" stopOpacity="0.04" />
                <stop offset="100%" stopColor="#FAF8F3" stopOpacity="0.18" />
              </linearGradient>
              <linearGradient id="jarLidGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#1B4332" />
                <stop offset="50%" stopColor="#2D6A4F" />
                <stop offset="100%" stopColor="#08090B" />
              </linearGradient>
              <clipPath id="jarInteriorClip">
                <rect x="44" y="66" width="102" height="118" rx="18" />
              </clipPath>
            </defs>

            {/* Transparent Glass Jar Back */}
            <rect
              x="44"
              y="66"
              width="102"
              height="118"
              rx="18"
              fill="url(#glassBodyGrad)"
              stroke="#FAF8F3"
              strokeOpacity="0.45"
              strokeWidth="2.5"
            />
            {/* Jar Neck Threads */}
            <rect
              x="58"
              y="52"
              width="74"
              height="14"
              rx="4"
              fill="rgba(250,248,243,0.08)"
              stroke="#FAF8F3"
              strokeOpacity="0.45"
              strokeWidth="2"
            />

            {/* Golden Coins Falling Into the Transparent Jar */}
            <g>
              {DROPPING_COINS.map((coin) => (
                <motion.g
                  key={coin.id}
                  initial={
                    prefersReducedMotion
                      ? {x: coin.targetX, y: coin.targetY, opacity: 1, rotate: coin.rotate}
                      : {x: 95, y: -16, opacity: 0, rotate: 0, scale: 0.9}
                  }
                  animate={{
                    x: coin.targetX,
                    y: coin.targetY,
                    opacity: 1,
                    rotate: coin.rotate,
                    scale: 1,
                  }}
                  transition={
                    prefersReducedMotion
                      ? {duration: 0}
                      : {
                          duration: 0.65,
                          delay: coin.delay,
                          ease: [0.22, 1, 0.36, 1],
                        }
                  }
                >
                  <circle
                    cx="0"
                    cy="0"
                    r="11.5"
                    fill="url(#goldCoinGrad)"
                    stroke="#FEF9C3"
                    strokeWidth="1.5"
                  />
                  <circle
                    cx="0"
                    cy="0"
                    r="7.8"
                    fill="none"
                    stroke="#92400E"
                    strokeOpacity="0.45"
                    strokeWidth="1"
                  />
                  <text
                    x="0"
                    y="3.5"
                    textAnchor="middle"
                    fontSize="9"
                    fontWeight="700"
                    fill="#78350F"
                  >
                    $
                  </text>
                </motion.g>
              ))}
            </g>

            {/* Transparent Glass Front Reflection Highlight */}
            <path
              d="M 55 80 L 55 166"
              stroke="#FAF8F3"
              strokeOpacity="0.38"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <path
              d="M 135 86 L 135 156"
              stroke="#FAF8F3"
              strokeOpacity="0.16"
              strokeWidth="2.5"
              strokeLinecap="round"
            />

            {/* Jar Lid: Starts tilted open above mouth, then lowers & closes firmly */}
            <motion.g
              initial={
                prefersReducedMotion
                  ? {y: 0, rotate: 0, opacity: 1}
                  : {y: -38, rotate: -18, opacity: 0.95}
              }
              animate={{y: 0, rotate: 0, opacity: 1}}
              transition={
                prefersReducedMotion
                  ? {duration: 0}
                  : {
                      delay: 2.35,
                      duration: 0.6,
                      ease: [0.16, 1, 0.3, 1],
                    }
              }
              style={{transformOrigin: '95px 46px'}}
            >
              <rect
                x="52"
                y="37"
                width="86"
                height="16"
                rx="5"
                fill="url(#jarLidGrad)"
                stroke="#52B788"
                strokeWidth="1.8"
              />
              <rect
                x="72"
                y="30"
                width="46"
                height="7"
                rx="3"
                fill="#1B4332"
                stroke="#52B788"
                strokeWidth="1.3"
              />
            </motion.g>
          </svg>
        </div>

        <motion.div
          initial={prefersReducedMotion ? false : {opacity: 0, y: 6}}
          animate={{opacity: 1, y: 0}}
          transition={{delay: 0.3, duration: 0.35}}
          className="mt-2 space-y-1.5"
        >
          <div className="font-mono text-2xl font-bold tabular-nums text-[#FBBF24]">
            +{coinsEarned} Golden Coins!
          </div>
          <p className="text-xs text-[#D1D5DB]">
            Coins dropped into your jar and sealed safely.
          </p>
        </motion.div>

        <button
          type="button"
          onClick={onComplete}
          className="mt-5 inline-flex h-9 items-center justify-center rounded-lg bg-[#1B4332] px-5 text-xs font-semibold text-[#FAF8F3] hover:bg-[#2D6A4F] transition-colors"
        >
          Collect & Continue
        </button>
      </motion.div>
    </div>
  );
}
