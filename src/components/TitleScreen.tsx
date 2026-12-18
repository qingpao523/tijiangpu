import React, { useEffect, useRef } from 'react';
import { TITLE_BG_IMAGE } from '../game/constants';
import { formatMeters } from '../game/bigNumber';

interface TitleScreenProps {
  hasProgress: boolean;
  savedLengthMeters: number;
  savedEnhanceLevel: number;
  onStart: () => void;
  onResetSave: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasProgress,
  savedLengthMeters,
  savedEnhanceLevel,
  onStart,
  onResetSave,
}) => {
  const emberCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStart]);

  // Subtle live rising forge embers over the key art backdrop
  useEffect(() => {
    const canvas = emberCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const embers = Array.from({ length: 42 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vy: 0.04 + Math.random() * 0.08,
      vx: (Math.random() - 0.5) * 0.025,
      r: 1.4 + Math.random() * 2.6,
      alpha: 0.35 + Math.random() * 0.65,
    }));

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let last = performance.now();
    const tick = (ts: number) => {
      const dt = Math.min(0.05, (ts - last) / 1000);
      last = ts;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      for (const em of embers) {
        em.y -= em.vy * dt;
        em.x += em.vx * dt + Math.sin(ts * 0.002 + em.y * 8) * 0.0004;
        if (em.y < -0.05) {
          em.y = 1.05;
          em.x = 0.35 + Math.random() * 0.65;
        }
        ctx.fillStyle = em.r > 2.8 ? '#FEF08A' : '#F59E0B';
        ctx.globalAlpha = em.alpha * Math.min(1, em.y * 2);
        ctx.beginPath();
        ctx.arc(em.x * w, em.y * h, em.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#141210]">
      {/* Illustrated Key-Art Backdrop with calm dark soot negative space on left */}
      <img
        src={TITLE_BG_IMAGE}
        alt="重工打铁工坊场景"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-right select-none pointer-events-none"
      />
      {/* Measured readability scrim: left-third on desktop, bottom-heavier on portrait mobile */}
      <div
        className="absolute inset-0 pointer-events-none hidden md:block"
        style={{
          background:
            'linear-gradient(95deg, rgba(16,13,11,0.92) 0%, rgba(16,13,11,0.72) 38%, rgba(16,13,11,0.18) 70%, rgba(16,13,11,0.45) 100%)',
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none md:hidden"
        style={{
          background:
            'linear-gradient(180deg, rgba(16,13,11,0.42) 0%, rgba(16,13,11,0.72) 52%, rgba(16,13,11,0.95) 84%, rgba(16,13,11,0.98) 100%)',
        }}
      />

      {/* Ambient embers canvas */}
      <canvas
        ref={emberCanvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />

      {/* Left-third (desktop) / Bottom-anchored (mobile) Title Lockup & Actions */}
      <div className="relative z-10 h-full max-w-6xl mx-auto px-5 md:px-14 flex flex-col justify-end md:justify-between py-8 md:py-14 gap-6 safe-bottom">
        <div className="hidden md:block h-4" />

        <div className="w-full max-w-lg flex flex-col items-start gap-5 md:gap-6">
          {/* Custom Inline SVG Industrial Forged-Steel Title Lockup */}
          <svg
            viewBox="0 0 470 158"
            className="w-full max-w-[360px] md:max-w-[460px] h-auto drop-shadow-[0_6px_0_rgba(10,8,6,0.95)]"
            role="img"
            aria-label="一锤四十米：打铁夺首破"
          >
            <defs>
              <linearGradient id="steelTextGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FEF9C3" />
                <stop offset="48%" stopColor="#FBBF24" />
                <stop offset="100%" stopColor="#D97706" />
              </linearGradient>
            </defs>
            {/* Forged iron top anvil crest bar */}
            <path
              d="M12 22 L120 22 L134 10 L326 10 L340 22 L448 22 L438 30 L22 30 Z"
              fill="#383029"
              stroke="#0D0B09"
              strokeWidth="3"
            />
            <rect x="148" y="15" width="164" height="7" rx="2" fill="#F59E0B" />
            {/* Main bold industrial display title */}
            <text
              x="12"
              y="96"
              fill="url(#steelTextGrad)"
              stroke="#0D0B09"
              strokeWidth="9"
              paintOrder="stroke fill"
              fontFamily="'Noto Sans SC', sans-serif"
              fontWeight="900"
              fontSize="66"
              letterSpacing="2"
            >
              一锤四十米
            </text>
            {/* Subtitle stamped steel plaque */}
            <path
              d="M14 114 L436 114 L420 150 L14 150 Z"
              fill="#231D18"
              stroke="#F59E0B"
              strokeWidth="2.5"
            />
            <text
              x="28"
              y="139"
              fill="#F5EFE6"
              fontFamily="'Noto Sans SC', sans-serif"
              fontWeight="900"
              fontSize="21"
              letterSpacing="3"
            >
              打铁进化 · 冲星防爆 · 夺首破
            </text>
          </svg>

          {hasProgress && (
            <div className="flex items-center gap-2.5 text-sm font-semibold text-amber-200/95">
              <span>已存档神兵</span>
              <span aria-hidden="true">·</span>
              <span className="font-num">{formatMeters(savedLengthMeters)}</span>
              <span aria-hidden="true">·</span>
              <span className="font-num">淬火 +{savedEnhanceLevel}</span>
            </div>
          )}

          {/* Primary Start CTA + Optional Reset */}
          <div className="flex items-center gap-3 md:gap-4 pt-1 w-full sm:w-auto">
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="forge-btn flex-1 sm:flex-none px-8 py-4 md:py-3.5 rounded-md bg-amber-500 hover:bg-amber-400 text-[#141210] font-black text-lg tracking-wide whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
            >
              {hasProgress ? '继续打铁' : '开始打铁'}
            </button>

            {hasProgress && (
              <button
                type="button"
                onClick={onResetSave}
                className="forge-btn px-5 py-4 md:py-3.5 rounded-md bg-[#26211C] hover:bg-[#332C26] text-stone-200 font-bold text-sm whitespace-nowrap shrink-0 cursor-pointer"
              >
                重新开档
              </button>
            )}
          </div>
        </div>

        {/* Single flat borderless control hint in bottom safe margin */}
        <div className="text-xs md:text-sm text-stone-400 font-medium tracking-wide leading-relaxed">
          <span className="md:hidden">点按敲铁变长 · 踩中白炽区 ×5 暴击 · 冲星防爆 · 抢 Boss 首破</span>
          <span className="hidden md:inline">
            点击 / 空格 敲铁变长 · 踩中白炽区 ×5 暴击 · 冲高强贴防爆符 · 同屏 Boss 抢首破 · P 暂停 · M 静音
          </span>
        </div>
      </div>
    </div>
  );
};
