import React, { useEffect, useRef, useState } from 'react';
import { ShieldCheck, Flame, AlertTriangle } from 'lucide-react';
import { formatBigNumber } from '../game/bigNumber';
import { getEnhanceRule } from '../game/constants';
import { DerivedStats, GameSaveState } from '../game/engine';
import { soundEngine } from '../game/sound';

interface EnhancePanelProps {
  state: GameSaveState;
  stats: DerivedStats;
  onAttemptEnhance: (useCharm: boolean) => { message: string; kind: 'win' | 'fail' | 'protected' | 'error' };
  onRequestFreeCharms: () => void;
}

export const EnhancePanel: React.FC<EnhancePanelProps> = ({
  state,
  stats,
  onAttemptEnhance,
  onRequestFreeCharms,
}) => {
  const rule = getEnhanceRule(state.enhanceLevel);
  const [useCharm, setUseCharm] = useState(state.enhanceLevel >= 12);
  const [isCharging, setIsCharging] = useState(false);
  const [chargePct, setChargePct] = useState(0);
  const [feedback, setFeedback] = useState<{ text: string; kind: 'win' | 'fail' | 'protected' | 'error' } | null>(null);

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    // Auto-suggest charm when entering the +13 blowup danger zone
    if (state.enhanceLevel >= 12 && state.protectionCharms > 0) {
      setUseCharm(true);
    }
  }, [state.enhanceLevel, state.protectionCharms]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, []);

  const canAfford = state.iron >= rule.ironCost && state.enhanceStones >= rule.stoneCost;
  const charmNeeded = rule.failOutcome !== 'none';
  const charmActive = useCharm && charmNeeded && state.protectionCharms > 0;

  const handleClickEnhance = () => {
    if (isCharging) return;
    if (!canAfford) {
      const res = onAttemptEnhance(charmActive);
      setFeedback({ text: res.message, kind: res.kind });
      return;
    }

    // +1 ~ +7 is instant dopamine rapid-click; +8+ plays accelerating heartbeat tension drum!
    if (!rule.needsTensionBeat) {
      const res = onAttemptEnhance(charmActive);
      setFeedback({ text: res.message, kind: res.kind });
      return;
    }

    setIsCharging(true);
    setChargePct(0);
    setFeedback(null);

    let step = 0;
    const totalSteps = 14;
    soundEngine.playHeartbeat(0.2);

    timerRef.current = window.setInterval(() => {
      step += 1;
      const pct = Math.min(100, Math.round((step / totalSteps) * 100));
      setChargePct(pct);
      if (step === 4 || step === 8 || step === 11 || step === 13) {
        soundEngine.playHeartbeat(step / totalSteps);
      }
      if (step >= totalSteps) {
        if (timerRef.current !== null) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        setIsCharging(false);
        setChargePct(0);
        const res = onAttemptEnhance(charmActive);
        setFeedback({ text: res.message, kind: res.kind });
      }
    }, 65);
  };

  const brokenMinLeft = stats.isBrokenBladeActive
    ? Math.max(1, Math.ceil((state.brokenBladeBuffUntil - Date.now()) / 60000))
    : 0;

  return (
    <div className="flex flex-col gap-4">
      {/* Header status */}
      <div className="flex items-baseline justify-between border-b border-[#342C26] pb-3">
        <div>
          <div className="text-xs font-semibold text-stone-400">当前淬火等级 · {rule.stageLabel}</div>
          <div className="flex items-baseline gap-2 mt-0.5">
            <span className="font-display text-4xl font-extrabold text-amber-400 font-num">
              +{state.enhanceLevel}
            </span>
            <span className="text-stone-500 font-bold">→</span>
            <span className="font-display text-2xl font-extrabold text-[#F5EFE6] font-num">
              +{rule.nextLevel}
            </span>
          </div>
        </div>
        <div className="text-right">
          <div className="text-xs text-stone-400">强化总倍率</div>
          <div className="font-num text-lg font-bold text-amber-300">
            ×{formatBigNumber(stats.enhanceMultiplier)}
          </div>
        </div>
      </div>

      {/* Success Rate & Risk Readout */}
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div className="bg-[#151210] border border-[#342C26] rounded-md p-3">
          <div className="text-xs text-stone-400">本次成功率</div>
          <div className="font-num text-2xl font-bold text-[#F5EFE6] mt-0.5">
            {Math.round(rule.successRate * 100)}%
          </div>
        </div>
        <div className="bg-[#151210] border border-[#342C26] rounded-md p-3">
          <div className="text-xs text-stone-400">材料消耗</div>
          <div className="font-num text-xs font-bold mt-1 flex flex-col gap-0.5">
            <span className={state.iron >= rule.ironCost ? 'text-stone-200' : 'text-rose-400'}>
              铁矿 {formatBigNumber(rule.ironCost)}
            </span>
            <span className={state.enhanceStones >= rule.stoneCost ? 'text-amber-300' : 'text-rose-400'}>
              强化石 {rule.stoneCost} (余 {state.enhanceStones})
            </span>
          </div>
        </div>
      </div>

      {/* Failure consequence notice */}
      <div className="flex items-start gap-2 text-xs text-stone-300 bg-[#251F1A] border border-[#3E352D] rounded-md px-3 py-2.5">
        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
        <span>失败机制：{rule.failDesc}</span>
      </div>

      {/* 玄学防爆保护符 toggle */}
      <div className="flex items-center justify-between gap-2 bg-[#161310] border border-[#3A3129] rounded-md px-3 py-3">
        <label className="flex items-center gap-2.5 cursor-pointer text-sm font-bold text-[#F5EFE6]">
          <input
            type="checkbox"
            checked={useCharm}
            disabled={!charmNeeded}
            onChange={(e) => setUseCharm(e.target.checked)}
            className="w-5 h-5 accent-amber-500 cursor-pointer"
          />
          <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
          <span>贴防爆符</span>
          <span className="font-num text-xs text-amber-300">(余 {state.protectionCharms})</span>
        </label>

        <button
          type="button"
          onClick={onRequestFreeCharms}
          className="px-3 py-2 text-xs font-bold rounded bg-[#2D251E] hover:bg-[#3A3027] text-amber-300 border border-amber-500/40 whitespace-nowrap shrink-0 cursor-pointer"
        >
          补给 +3 符
        </button>
      </div>

      {/* Tension Heartbeat Progress Bar */}
      {isCharging && (
        <div className="w-full h-3 bg-[#110E0C] border border-amber-400 rounded overflow-hidden">
          <div
            className="h-full bg-amber-400 transition-transform duration-75 origin-left"
            style={{ transform: `scaleX(${chargePct / 100})` }}
          />
        </div>
      )}

      {/* Primary Quench Button */}
      <button
        type="button"
        disabled={isCharging || state.enhanceLevel >= 99}
        onClick={handleClickEnhance}
        className={`forge-btn w-full py-3.5 rounded-md font-black text-base flex items-center justify-center gap-2 cursor-pointer ${
          canAfford
            ? 'bg-amber-500 hover:bg-amber-400 text-[#141210]'
            : 'bg-[#2A241E] text-stone-400'
        }`}
      >
        <Flame className="w-5 h-5" aria-hidden="true" />
        <span>
          {isCharging
            ? '心跳淬火中...'
            : charmActive
              ? `防爆冲刺 +${rule.nextLevel}`
              : `硬刚淬火 +${rule.nextLevel}`}
        </span>
      </button>

      {/* Instant Result Feedback */}
      {feedback && (
        <div
          role="status"
          className={`text-xs font-bold px-3 py-2 rounded border ${
            feedback.kind === 'win'
              ? 'bg-amber-500/15 border-amber-400/60 text-amber-200'
              : feedback.kind === 'protected'
                ? 'bg-sky-500/15 border-sky-400/60 text-sky-200'
                : 'bg-stone-800 border-stone-600 text-stone-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Anti-frustration compensation tracker */}
      <div className="border-t border-[#342C26] pt-3 flex flex-col gap-1.5 text-xs text-stone-400">
        <div className="flex items-center justify-between">
          <span>铁匠的怨念（失败补偿 · 无上限）</span>
          <span className="font-num font-bold text-amber-300">
            {state.grudgeStacks} 层 (+{state.grudgeStacks * 3}% 全局攻击)
          </span>
        </div>
        {stats.isBrokenBladeActive && (
          <div className="flex items-center justify-between text-amber-200 font-bold">
            <span>彩蛋生效：战损半截断刃 (+20% 攻击)</span>
            <span className="font-num">剩余约 {brokenMinLeft} 分钟</span>
          </div>
        )}
      </div>
    </div>
  );
};
