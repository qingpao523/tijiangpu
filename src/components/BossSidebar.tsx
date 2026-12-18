import React from 'react';
import { Crown, Eye, EyeOff, Flame, ThumbsUp, Trophy } from 'lucide-react';
import { formatBigNumber, formatMeters } from '../game/bigNumber';
import { BossId, WORLD_BOSSES } from '../game/constants';
import { DerivedStats, GameSaveState } from '../game/engine';
import { DpsLeaderboardEntry } from './BossArenaCanvas';

export type BossSidebarSection = 'all' | 'rooms' | 'leaderboard' | 'statue';

interface BossSidebarProps {
  activeBossId: BossId;
  state: GameSaveState;
  stats: DerivedStats;
  leaderboard: DpsLeaderboardEntry[];
  rapidClickStacks: number;
  section?: BossSidebarSection;
  onSelectBoss: (id: BossId) => void;
  onWorshipStatue: () => void;
  onToggleHideEffects: () => void;
  onActivateCarnival: () => void;
}

export const BossSidebar: React.FC<BossSidebarProps> = ({
  activeBossId,
  state,
  stats,
  leaderboard,
  rapidClickStacks,
  section = 'all',
  onSelectBoss,
  onWorshipStatue,
  onToggleHideEffects,
  onActivateCarnival,
}) => {
  const { statue } = state;
  const carnivalMinsLeft =
    state.carnivalEventUntil > Date.now()
      ? Math.max(1, Math.ceil((state.carnivalEventUntil - Date.now()) / 60000))
      : 0;

  const showStatue = section === 'all' || section === 'statue';
  const showRooms = section === 'all' || section === 'rooms';
  const showLeaderboard = section === 'all' || section === 'leaderboard';
  const isFocusedSheet = section !== 'all';

  return (
    <div className="flex flex-col gap-3.5">
      {/* #1 Golden Statue Monument (榜一大哥 1:1 黄金雕像 + 专属雕塑徽记) */}
      {showStatue && (
        <div
          className={`rounded-md p-3.5 border-2 ${
            statue.hasNeonPedestal
              ? 'bg-[#221B13] border-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.18)]'
              : 'bg-[#181411] border-[#44392F]'
          }`}
        >
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-center gap-3 min-w-0">
              {/* Golden Statue 1:1 Monument SVG Emblem */}
              <div
                className={`w-12 h-14 rounded border shrink-0 flex items-center justify-center ${
                  statue.hasNeonPedestal
                    ? 'bg-[#2E2212] border-amber-300'
                    : 'bg-[#14110E] border-[#3C332B]'
                }`}
                aria-hidden="true"
              >
                <svg viewBox="0 0 48 56" className="w-10 h-12">
                  <rect x="7" y="44" width="34" height="8" rx="2" fill={statue.hasNeonPedestal ? '#38BDF8' : '#57534E'} stroke="#0D0B09" strokeWidth="2" />
                  <rect x="11" y="38" width="26" height="6" rx="1" fill="#F59E0B" stroke="#0D0B09" strokeWidth="2" />
                  <circle cx="21" cy="17" r="5" fill="#FDE047" stroke="#0D0B09" strokeWidth="2" />
                  <rect x="15" y="23" width="12" height="15" rx="3" fill="#FBBF24" stroke="#0D0B09" strokeWidth="2" />
                  <path d="M31 36 L31 6 L37 11 L36 36 Z" fill="#FEF08A" stroke="#0D0B09" strokeWidth="2" />
                  <rect x="28" y="31" width="11" height="3.5" rx="1" fill="#D97706" stroke="#0D0B09" strokeWidth="1.5" />
                </svg>
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                  <Crown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>榜一 1:1 黄金雕像</span>
                </div>
                <div className="text-sm font-black text-[#F5EFE6] mt-0.5 truncate">
                  {statue.holderName}
                </div>
                <div className="text-xs text-stone-400 mt-0.5 truncate">
                  {statue.weaponName} +{statue.enhanceLevel} ·{' '}
                  <span className="font-num text-amber-300">{formatMeters(statue.lengthMeters)}</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={statue.worshipedToday}
              onClick={onWorshipStatue}
              className={`forge-btn px-3 py-2 rounded text-xs font-black whitespace-nowrap shrink-0 flex items-center gap-1 cursor-pointer ${
                statue.worshipedToday
                  ? 'bg-[#28221D] text-stone-400 cursor-default'
                  : 'bg-amber-500 hover:bg-amber-400 text-[#141210]'
              }`}
            >
              <ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{statue.worshipedToday ? '已膜拜' : '膜拜领金'}</span>
            </button>
          </div>

          <div className="mt-2.5 pt-2 border-t border-[#342C26] flex items-center justify-between text-xs text-stone-400">
            <span>{statue.hasNeonPedestal ? '霓虹荣耀底座已点亮' : '榜一首破可独占雕像位'}</span>
            <span className="font-num font-bold text-amber-200">{formatBigNumber(statue.likes)} 赞</span>
          </div>
        </div>
      )}

      {/* Weekend / Horn Hundred-Ton King Carnival Banner */}
      {(showRooms || section === 'statue') && (
        <div
          className={`rounded-md p-3 border flex items-center justify-between gap-2.5 ${
            stats.isCarnivalActive
              ? 'bg-[#261E14] border-amber-400/80'
              : 'bg-[#171310] border-[#342C26]'
          }`}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-black text-amber-300">
              <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">百吨王狂欢 · 双倍爆率</span>
            </div>
            <div className="text-xs text-stone-300 mt-0.5 leading-snug">
              {stats.isCarnivalActive
                ? carnivalMinsLeft > 0
                  ? `狂欢号角生效中（剩 ${carnivalMinsLeft} 分钟）· 狂欢房掉落 ×2`
                  : '周末狂欢已自动开启 · 百吨王房掉落全额 ×2!'
                : '周末自动双倍，平时可吹响号角免费开 10 分钟 ×2'}
            </div>
          </div>
          {!stats.isCarnivalActive && (
            <button
              type="button"
              onClick={onActivateCarnival}
              className="forge-btn px-3 py-2 rounded bg-amber-500 hover:bg-amber-400 text-[#141210] text-xs font-black whitespace-nowrap shrink-0 cursor-pointer"
            >
              吹响号角
            </button>
          )}
        </div>
      )}

      {/* 8 Tiered World Boss Rooms */}
      {showRooms && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs font-bold text-stone-400">
            <span>世界 Boss 房间（8 阶梯随进随打）</span>
            <button
              type="button"
              onClick={onToggleHideEffects}
              className="flex items-center gap-1 py-1 px-2 rounded bg-[#231D18] text-xs text-stone-200 hover:text-amber-300 cursor-pointer"
            >
              {state.hideOtherEffects ? (
                <>
                  <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>已屏蔽他人特效</span>
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>屏蔽他人特效</span>
                </>
              )}
            </button>
          </div>

          <div
            className={`grid grid-cols-2 gap-2 ${
              isFocusedSheet ? '' : 'max-h-[212px] overflow-y-auto pr-0.5'
            }`}
          >
            {WORLD_BOSSES.map((b) => {
              const selected = b.id === activeBossId;
              const showDouble = b.isCarnivalFeatured && stats.isCarnivalActive;
              return (
                <button
                  key={b.id}
                  type="button"
                  data-testid={`boss-room-${b.id}`}
                  onClick={() => onSelectBoss(b.id)}
                  className={`text-left p-2.5 rounded-md border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#2B231B] border-amber-400 text-[#F5EFE6]'
                      : 'bg-[#161310] border-[#322B25] text-stone-300 hover:border-[#50453B]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <img
                      src={b.imageUrl}
                      alt={b.name}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded object-cover border border-[#3E352D] shrink-0 bg-[#141210]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-black truncate">
                        {b.roomTier}号·{b.name.split('·')[0]}
                      </div>
                      <div className="font-num text-[11px] text-stone-400 truncate mt-0.5">
                        推荐 {formatBigNumber(b.recommendedPower)}
                        {showDouble && <span className="text-sky-300 font-black ml-1">×2</span>}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Real-Time Top 10 DPS Leaderboard */}
      {showLeaderboard && (
        <div
          className={`flex flex-col gap-2 ${
            isFocusedSheet ? '' : 'border-t border-[#342C26] pt-3'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="flex items-center gap-1.5 text-stone-200">
              <Trophy className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              <span>实时伤害榜 (Top 10)</span>
            </span>
            {rapidClickStacks > 0 && (
              <span className="font-num text-amber-300">甲方连环催 {rapidClickStacks}层</span>
            )}
          </div>

          <div
            className={`flex flex-col gap-1.5 ${
              isFocusedSheet ? '' : 'max-h-[210px] overflow-y-auto pr-0.5'
            }`}
          >
            {leaderboard.length === 0 ? (
              <div className="text-xs text-stone-500 py-4 text-center">等待伤害同步...</div>
            ) : (
              leaderboard.map((row, idx) => (
                <div
                  key={row.id}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded text-xs ${
                    row.isPlayer
                      ? 'bg-amber-500/20 border border-amber-400/60 text-amber-100 font-bold'
                      : 'bg-[#161310] text-stone-300'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`font-num w-5 text-center font-black shrink-0 ${
                        idx === 0
                          ? 'text-amber-400'
                          : idx === 1
                            ? 'text-slate-200'
                            : idx === 2
                              ? 'text-orange-400'
                              : 'text-stone-500'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span className="truncate">{row.name}</span>
                    <span className="font-num text-[11px] text-stone-400 shrink-0">
                      {formatMeters(row.weaponLength)}
                    </span>
                  </div>
                  <span className="font-num font-bold text-amber-300 shrink-0">
                    {formatBigNumber(row.damage)}
                  </span>
                </div>
              ))
            )}
          </div>

          <div className="text-xs text-stone-400 leading-relaxed pt-1">
            前3名拿神铸宝箱 · 第1名立黄金雕像 · 最后1滴血夺【首破】必掉偷鸡神锤碎片
          </div>
        </div>
      )}
    </div>
  );
};
