import React, { useState } from 'react';
import { Lock, Unlock, RefreshCw, Bookmark, Download } from 'lucide-react';
import { AFFIX_RARITY_META } from '../game/constants';
import { DerivedStats, GameSaveState } from '../game/engine';

interface AffixPanelProps {
  state: GameSaveState;
  stats: DerivedStats;
  onToggleLock: (slotIndex: number) => void;
  onRollAffixes: () => { ok: boolean; message: string };
  onRequestLockCharges: () => void;
  onSavePreset: (slotId: number) => { ok: boolean; message: string };
  onLoadPreset: (slotId: number) => { ok: boolean; message: string };
}

export const AffixPanel: React.FC<AffixPanelProps> = ({
  state,
  stats,
  onToggleLock,
  onRollAffixes,
  onRequestLockCharges,
  onSavePreset,
  onLoadPreset,
}) => {
  const [notice, setNotice] = useState<string | null>(null);
  const lockedCount = state.affixes.filter((a) => a.locked).length;

  const handleRoll = () => {
    const res = onRollAffixes();
    setNotice(res.message);
  };

  return (
    <div className="flex flex-col gap-3.5">
      {/* Header summary */}
      <div className="flex items-center justify-between border-b border-[#342C26] pb-2.5 text-xs">
        <div className="text-stone-300 font-semibold">
          回火石 <span className="font-num text-amber-300 font-bold">{state.temperStones}</span>
          <span className="mx-1.5 text-stone-600">·</span>
          词条锁 <span className="font-num text-sky-300 font-bold">{state.affixLockCharges}</span> 次
        </div>
        <button
          type="button"
          onClick={onRequestLockCharges}
          className="px-2.5 py-1 text-xs font-bold rounded bg-[#2D251E] hover:bg-[#3A3027] text-sky-300 border border-sky-400/40 whitespace-nowrap shrink-0 cursor-pointer"
        >
          补给 +5 词条锁
        </button>
      </div>

      {/* Affix Slots (1-6 based on weapon tier) */}
      <div className="flex flex-col gap-2">
        {state.affixes.map((slot) => {
          const meta = AFFIX_RARITY_META[slot.template.rarity];
          return (
            <div
              key={slot.slotIndex}
              className="flex items-start justify-between gap-2.5 p-2.5 rounded-md border border-[#383029]"
              style={{ backgroundColor: meta.bgTint }}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span
                    className="text-xs font-black shrink-0"
                    style={{ color: meta.color }}
                  >
                    [{meta.label}]
                  </span>
                  <span
                    className="text-sm font-black truncate"
                    style={{ color: meta.color }}
                  >
                    {slot.template.name}
                  </span>
                </div>
                <p className="text-xs text-stone-300 mt-1 leading-relaxed">
                  {slot.template.description}
                </p>
              </div>

              <button
                type="button"
                aria-label={slot.locked ? `解锁词条 ${slot.template.name}` : `锁定词条 ${slot.template.name}`}
                onClick={() => onToggleLock(slot.slotIndex)}
                className={`p-2 rounded border shrink-0 cursor-pointer transition-colors ${
                  slot.locked
                    ? 'bg-amber-500 text-[#141210] border-amber-300'
                    : 'bg-[#181411] text-stone-400 border-[#3A3129] hover:text-stone-100'
                }`}
              >
                {slot.locked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
              </button>
            </div>
          );
        })}

        {state.affixes.length < 6 && (
          <div className="text-xs text-stone-500 text-center py-1.5 border border-dashed border-[#342C26] rounded">
            铸魂进化至更高阶神兵，最多解锁 6 条词条（当前 {state.affixes.length}/6）
          </div>
        )}
      </div>

      {/* Roll Action */}
      <button
        type="button"
        onClick={handleRoll}
        className="forge-btn w-full py-3 rounded-md bg-amber-500 hover:bg-amber-400 text-[#141210] font-black text-sm flex items-center justify-center gap-2 cursor-pointer"
      >
        <RefreshCw className="w-4 h-4" aria-hidden="true" />
        <span>
          洗炼抽象词条（消耗 2 回火石{lockedCount > 0 ? ` + ${lockedCount} 锁` : ''}）
        </span>
      </button>

      {notice && (
        <div role="status" className="text-xs font-semibold text-amber-200 bg-[#231D18] border border-[#3E352D] rounded px-3 py-2">
          {notice}
        </div>
      )}

      {/* Affix Loadout Presets (+3 词条方案预存位) */}
      <div className="border-t border-[#342C26] pt-3 flex flex-col gap-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-stone-200 flex items-center gap-1.5">
            <Bookmark className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
            <span>词条方案预存位</span>
          </span>
          <span className="text-[11px] text-stone-400 font-num">
            可用 {stats.maxPresetSlots}/3 套
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {[1, 2, 3].map((slotId) => {
            const unlocked = slotId <= stats.maxPresetSlots;
            const saved = state.affixPresets.find((p) => p.id === slotId);
            return (
              <div
                key={slotId}
                className={`p-2 rounded border flex flex-col gap-1.5 ${
                  unlocked
                    ? 'bg-[#171310] border-[#383029]'
                    : 'bg-[#13100E] border-[#26201B] opacity-60'
                }`}
              >
                <div className="text-[11px] font-black text-stone-200 truncate">
                  {unlocked ? `方案 ${slotId}` : `方案 ${slotId} (流水线解锁)`}
                </div>
                <div className="text-[10px] text-stone-400 truncate">
                  {saved ? `${saved.affixes.length}条 · ${saved.affixes[0]?.template.name ?? ''}` : '空槽位'}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={!unlocked}
                    onClick={() => setNotice(onSavePreset(slotId).message)}
                    className="py-2 rounded bg-[#28221D] hover:bg-[#342C25] text-amber-300 text-xs font-bold cursor-pointer disabled:cursor-not-allowed"
                  >
                    存
                  </button>
                  <button
                    type="button"
                    disabled={!unlocked || !saved}
                    onClick={() => setNotice(onLoadPreset(slotId).message)}
                    className="py-2 rounded bg-[#1E252D] hover:bg-[#27303A] text-sky-300 text-xs font-bold flex items-center justify-center gap-0.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <Download className="w-3 h-3" aria-hidden="true" />
                    <span>换</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Iconic Red/Prismatic Affix Guide */}
      <div className="border-t border-[#342C26] pt-2.5 text-[11px] text-stone-400 leading-relaxed">
        极品红/彩词条一览：【四十米先跑三十九米】长度+60% · 【物理超度】护盾Boss×3.5 · 【偷鸡摸狗抢尾刀】15%残血伤害×3.2 · 【大力出奇迹】必出8倍暴击 · 【蹭饭之王】白嫖前3分红 · 【黑洞吸金磁场】全伤×1.9+双倍收益
      </div>
    </div>
  );
};
