import React, { useState } from 'react';
import { Flame, Sparkles, Zap, RotateCcw, Check, Hammer, Swords } from 'lucide-react';
import { formatBigNumber } from '../game/bigNumber';
import { WEAPON_TIERS, WeaponTierId } from '../game/constants';
import { DUAL_WIELD_GOLD_COST, DerivedStats, GameSaveState } from '../game/engine';

interface WorkshopShopPanelProps {
  mode: 'shop' | 'gallery';
  state: GameSaveState;
  stats: DerivedStats;
  onTriggerOverdrive: () => void;
  onTriggerFusionTrial: () => void;
  onActivateCarnival: () => void;
  onBuyPack: (packId: 'first_topup' | 'auto_forge' | 'ad_free' | 'rainbow_skin' | 'fusion_buyout') => void;
  onToggleAutoForge: () => void;
  onSelectVariant: (tier: WeaponTierId, variantIdx: 0 | 1) => void;
  onUnlockDualWield: () => { ok: boolean; message: string };
  onSelectOffhand: (tier: WeaponTierId, variantIdx: 0 | 1) => void;
  onRebirth: () => void;
  onClaimOffline: (triple: boolean) => void;
}

export const WorkshopShopPanel: React.FC<WorkshopShopPanelProps> = ({
  mode,
  state,
  stats,
  onTriggerOverdrive,
  onTriggerFusionTrial,
  onActivateCarnival,
  onBuyPack,
  onToggleAutoForge,
  onSelectVariant,
  onUnlockDualWield,
  onSelectOffhand,
  onRebirth,
  onClaimOffline,
}) => {
  const [galleryMsg, setGalleryMsg] = useState<string | null>(null);

  if (mode === 'gallery') {
    const canRebirth = state.weaponTier >= 4 || state.forgeLevel >= 200;
    const canUnlockFree = state.weaponTier >= 3 || state.rebirthCount >= 1;
    return (
      <div className="flex flex-col gap-3.5">
        <div className="flex items-center justify-between border-b border-[#342C26] pb-2.5 text-xs text-stone-300">
          <span>
            已解锁神兵图鉴 <span className="font-num text-amber-300 font-bold">{state.unlockedTiers.length}/6</span> 阶
          </span>
          <span>
            偷鸡神锤碎片 <span className="font-num text-amber-300 font-bold">{state.stealthHammerShards}</span>
          </span>
        </div>

        {/* Dual-Wield Off-Hand Weapon Slot Card (双武器双持槽位) */}
        <div
          className={`p-3 rounded-md border flex flex-col gap-2 ${
            state.dualWieldUnlocked
              ? 'bg-[#192028] border-sky-400/70'
              : 'bg-[#181411] border-[#3C332B]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-black text-sky-300 flex items-center gap-1.5">
              <Swords className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>双武器双持槽位（主手 + 副手）</span>
            </span>
            {state.dualWieldUnlocked && (
              <span className="font-num text-[11px] font-bold text-amber-300">
                +{Math.round(stats.dualWieldBonusPct * 100)}% 攻 · +15% 攻速
              </span>
            )}
          </div>

          {state.dualWieldUnlocked ? (
            <div className="text-xs text-stone-300">
              当前副手：<strong className="text-sky-200">{stats.offhandWeaponName}</strong>（下方点击任意已解锁神兵旁的「副手」即可随时切换）
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <div className="text-[11px] text-stone-400 leading-snug">
                同时挥舞双神兵！3 阶 / 转生后免费解锁，或消耗 {formatBigNumber(DUAL_WIELD_GOLD_COST)} 金币提前开启
              </div>
              <button
                type="button"
                data-testid="unlock-dual-wield-btn"
                onClick={() => setGalleryMsg(onUnlockDualWield().message)}
                className={`forge-btn px-3 py-1.5 rounded text-xs font-black whitespace-nowrap shrink-0 cursor-pointer ${
                  canUnlockFree || state.gold >= DUAL_WIELD_GOLD_COST
                    ? 'bg-sky-400 hover:bg-sky-300 text-[#141210]'
                    : 'bg-[#28221D] text-stone-400'
                }`}
              >
                {canUnlockFree ? '免费解锁双持' : `${formatBigNumber(DUAL_WIELD_GOLD_COST)}金开启`}
              </button>
            </div>
          )}

          {galleryMsg && (
            <div role="status" className="text-[11px] font-bold text-amber-200">
              {galleryMsg}
            </div>
          )}
        </div>

        {/* 6 Weapon Evolution Tiers + Main/Off-hand Selector */}
        <div className="flex flex-col gap-2">
          {WEAPON_TIERS.map((t) => {
            const unlocked = state.unlockedTiers.includes(t.tier);
            const isCurrentTier = state.weaponTier === t.tier;
            return (
              <div
                key={t.tier}
                className={`p-2.5 rounded-md border ${
                  isCurrentTier
                    ? 'bg-[#28211A] border-amber-400'
                    : unlocked
                      ? 'bg-[#181411] border-[#3A3129]'
                      : 'bg-[#14110F] border-[#26201B] opacity-65'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-black text-[#F5EFE6]">
                    {t.tier}阶 · {t.furnaceName}
                  </span>
                  <span className="font-num text-stone-400">
                    {unlocked ? `基础倍率 ×${t.baseAtkMultiplier}` : `需锻造 Lv.${t.minForgeLevel}`}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5 mt-2">
                  {t.variants.map((v, vIdx) => {
                    const activeMain = isCurrentTier && state.weaponVariantIndex === vIdx;
                    const activeOff =
                      state.dualWieldUnlocked &&
                      state.offhandTier === t.tier &&
                      state.offhandVariantIndex === vIdx;
                    return (
                      <div key={v.id} className="flex items-stretch gap-1">
                        <button
                          type="button"
                          disabled={!unlocked}
                          onClick={() => onSelectVariant(t.tier, vIdx as 0 | 1)}
                          className={`flex-1 min-w-0 text-left px-2 py-1.5 rounded border text-xs transition-colors cursor-pointer disabled:cursor-not-allowed ${
                            activeMain
                              ? 'bg-amber-500 text-[#141210] border-amber-300 font-black'
                              : unlocked
                                ? 'bg-[#211C17] text-stone-200 border-[#3B322A] hover:border-amber-400/60 font-bold'
                                : 'bg-[#171310] text-stone-500 border-[#28221D]'
                          }`}
                        >
                          <div className="truncate">{v.name}</div>
                        </button>
                        {state.dualWieldUnlocked && unlocked && (
                          <button
                            type="button"
                            onClick={() => onSelectOffhand(t.tier, vIdx as 0 | 1)}
                            className={`px-1.5 rounded border text-[10px] font-black shrink-0 cursor-pointer ${
                              activeOff
                                ? 'bg-sky-400 text-[#141210] border-sky-200'
                                : 'bg-[#192028] text-sky-300 border-sky-400/40 hover:bg-[#222C36]'
                            }`}
                          >
                            副手
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* 转生重铸 (Rebirth Prestige) */}
        <div className="border-t border-[#342C26] pt-3 flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-stone-200">转生重铸（保留神兵图鉴、双持与怨念）</span>
            <span className="font-num text-amber-300 font-bold">
              已转生 {state.rebirthCount} 次 (×{stats.rebirthMultiplier.toFixed(1)})
            </span>
          </div>
          <button
            type="button"
            disabled={!canRebirth}
            onClick={onRebirth}
            className={`forge-btn w-full py-2.5 rounded-md font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              canRebirth
                ? 'bg-amber-500 hover:bg-amber-400 text-[#141210]'
                : 'bg-[#26201B] text-stone-400'
            }`}
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>
              {canRebirth
                ? '立即转生重铸（永久全局攻击 +150% + 赠 5 防爆符）'
                : '达到 4 阶神兵或锻造 Lv.200 解锁转生重铸'}
            </span>
          </button>
        </div>
      </div>
    );
  }

  // Shop & Incentive Supply Panel
  const overdriveSecLeft = stats.isOverdriveActive
    ? Math.max(1, Math.ceil((state.incandescentOverdriveUntil - Date.now()) / 1000))
    : 0;
  const fusionSecLeft =
    !state.fusionBuyoutOwned && state.fusionTrialUntil > Date.now()
      ? Math.max(1, Math.ceil((state.fusionTrialUntil - Date.now()) / 1000))
      : 0;

  return (
    <div className="flex flex-col gap-3.5">
      {/* Offline Forging Claim Banner */}
      {state.pendingOfflineIron > 0 && (
        <div className="p-3 rounded-md bg-[#261E15] border-2 border-amber-400 flex flex-col gap-2">
          <div className="text-xs font-black text-amber-300">
            离线打铁收益待领取（离线 {Math.floor(state.pendingOfflineSeconds / 60)} 分钟）
          </div>
          <div className="font-num text-xs text-stone-200">
            基础产出：{formatBigNumber(state.pendingOfflineIron)} 铁矿 · {formatBigNumber(state.pendingOfflineGold)} 金币
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onClaimOffline(false)}
              className="forge-btn py-1.5 rounded bg-[#332B24] text-stone-100 text-xs font-bold cursor-pointer"
            >
              直接领 1 倍
            </button>
            <button
              type="button"
              onClick={() => onClaimOffline(true)}
              className="forge-btn py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-[#141210] text-xs font-black cursor-pointer"
            >
              免费 3 倍翻倍领
            </button>
          </div>
        </div>
      )}

      {/* High-Frequency Incentive Boosts */}
      <div className="flex flex-col gap-2">
        <div className="text-xs font-bold text-stone-400">免费激励补给</div>

        <button
          type="button"
          onClick={onTriggerOverdrive}
          className="forge-btn w-full p-3 rounded-md bg-[#282018] hover:bg-[#32271D] border-amber-500/50 text-left flex items-center justify-between gap-2 cursor-pointer"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-sm font-black text-amber-300">
              <Flame className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>白炽炉温暴走（3分钟）</span>
            </div>
            <div className="text-xs text-stone-300 mt-0.5">
              100% 暴击锻造 ×5 + 自动狂敲火星四溅
            </div>
          </div>
          <span className="font-num text-xs font-black px-2.5 py-1 rounded bg-amber-500 text-[#141210] whitespace-nowrap shrink-0">
            {overdriveSecLeft > 0 ? `${overdriveSecLeft}s` : '免费开启'}
          </span>
        </button>

        {!state.fusionBuyoutOwned && (
          <button
            type="button"
            disabled={state.fusionTrialUsed && fusionSecLeft <= 0}
            onClick={onTriggerFusionTrial}
            className="forge-btn w-full p-3 rounded-md bg-[#1C2128] hover:bg-[#242B34] text-left flex items-center justify-between gap-2 cursor-pointer disabled:opacity-55"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-sm font-black text-sky-300">
                <Zap className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>免费试用 · 聚变十连敲光效大锤</span>
              </div>
              <div className="text-xs text-stone-300 mt-0.5">
                3 分钟双倍锻造长度 + 炫彩光效，体验拉满
              </div>
            </div>
            <span className="font-num text-xs font-black px-2.5 py-1 rounded bg-sky-400 text-[#141210] whitespace-nowrap shrink-0">
              {fusionSecLeft > 0 ? `${fusionSecLeft}s` : state.fusionTrialUsed ? '已试用' : '立即试用'}
            </span>
          </button>
        )}

        <button
          type="button"
          disabled={stats.isCarnivalActive}
          onClick={onActivateCarnival}
          className="forge-btn w-full p-2.5 rounded-md bg-[#231B14] hover:bg-[#2D2219] text-left flex items-center justify-between gap-2 cursor-pointer disabled:opacity-70"
        >
          <div className="min-w-0">
            <div className="text-xs font-black text-amber-300">百吨王狂欢号角（10分钟双倍爆率）</div>
            <div className="text-[11px] text-stone-400 mt-0.5">
              {stats.isCarnivalActive ? '当前双倍爆率狂欢已生效中' : '激活后百吨王房间金币/铁矿/石头全额 ×2'}
            </div>
          </div>
          <span className="text-xs font-black px-2.5 py-1 rounded bg-amber-500 text-[#141210] whitespace-nowrap shrink-0">
            {stats.isCarnivalActive ? '生效中' : '免费开启'}
          </span>
        </button>
      </div>

      {/* Party Coin Light Workshop (1/6/12/18元 派对币工坊) */}
      <div className="border-t border-[#342C26] pt-3 flex flex-col gap-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-stone-400">派对币轻工坊（不卖数值墙）</span>
          <span className="font-num font-black text-amber-300">
            派对币 {formatBigNumber(state.partyCoins)}
          </span>
        </div>

        {/* 1元 首充 */}
        <ShopPackCard
          title="黄金大锤破冰包"
          desc="黄金大锤皮肤 · 永久暴击率 +15% · 赠 10 张防爆符"
          priceLabel="100 派对币"
          owned={state.hasFirstTopup}
          canAfford={state.partyCoins >= 100}
          onBuy={() => onBuyPack('first_topup')}
        />

        {/* 6元 聚变十连敲永久买断 */}
        <ShopPackCard
          title="聚变十连敲光效大锤（永久买断）"
          desc="永久双倍锻造拉伸 + 1.6 倍攻速 + 炫彩聚变大锤"
          priceLabel="600 派对币"
          owned={state.fusionBuyoutOwned}
          canAfford={state.partyCoins >= 600}
          highlight={state.fusionTrialUsed && !state.fusionBuyoutOwned}
          onBuy={() => onBuyPack('fusion_buyout')}
        />

        {/* 6元 全自动流水线 */}
        <div className="flex flex-col gap-1.5">
          <ShopPackCard
            title="全自动流水线打铁机"
            desc="永久自动精准踩白炽暴击 ×5 · 词条预存位扩容至 3 套"
            priceLabel="600 派对币"
            owned={state.hasAutoForgeLine}
            canAfford={state.partyCoins >= 600}
            onBuy={() => onBuyPack('auto_forge')}
          />
          {state.hasAutoForgeLine && (
            <button
              type="button"
              onClick={onToggleAutoForge}
              className={`w-full py-1.5 rounded text-xs font-bold border cursor-pointer flex items-center justify-center gap-1.5 ${
                state.autoForgeEnabled
                  ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                  : 'bg-[#181411] border-[#3A3129] text-stone-400'
              }`}
            >
              <Hammer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{state.autoForgeEnabled ? '自动流水线运行中（点击暂停）' : '自动流水线已暂停（点击开启）'}</span>
            </button>
          )}
        </div>

        {/* 12元 免广告2倍加速 */}
        <ShopPackCard
          title="免等待特权 · 2倍锻造加速"
          desc="补给秒领无需等待 · 锻造产出与攻速全面提升"
          priceLabel="1200 派对币"
          owned={state.hasAdFreeCard}
          canAfford={state.partyCoins >= 1200}
          onBuy={() => onBuyPack('ad_free')}
        />

        {/* 18元 全服排面装 */}
        <ShopPackCard
          title="全服炫彩黑洞排面装"
          desc="全武器炫彩雷电拖尾 · 榜一雕像专属霓虹底座"
          priceLabel="1800 派对币"
          owned={state.hasRainbowSkin}
          canAfford={state.partyCoins >= 1800}
          onBuy={() => onBuyPack('rainbow_skin')}
          highlight
        />
      </div>
    </div>
  );
};

interface ShopPackCardProps {
  title: string;
  desc: string;
  priceLabel: string;
  owned: boolean;
  canAfford: boolean;
  highlight?: boolean;
  onBuy: () => void;
}

const ShopPackCard: React.FC<ShopPackCardProps> = ({
  title,
  desc,
  priceLabel,
  owned,
  canAfford,
  highlight,
  onBuy,
}) => (
  <div
    className={`p-2.5 rounded-md border flex items-center justify-between gap-2.5 ${
      highlight ? 'bg-[#241B26] border-purple-400/50' : 'bg-[#161310] border-[#342C26]'
    }`}
  >
    <div className="min-w-0">
      <div className="text-xs font-black text-[#F5EFE6] flex items-center gap-1">
        {highlight && <Sparkles className="w-3.5 h-3.5 text-purple-300 shrink-0" aria-hidden="true" />}
        <span className="truncate">{title}</span>
      </div>
      <div className="text-[11px] text-stone-400 mt-0.5 leading-snug">{desc}</div>
    </div>

    <button
      type="button"
      disabled={owned || !canAfford}
      onClick={onBuy}
      className={`forge-btn px-3 py-1.5 rounded text-xs font-black whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-default ${
        owned
          ? 'bg-[#28221D] text-emerald-300'
          : canAfford
            ? 'bg-amber-500 hover:bg-amber-400 text-[#141210]'
            : 'bg-[#25201B] text-stone-500'
      }`}
    >
      {owned ? (
        <span className="flex items-center gap-1">
          <Check className="w-3.5 h-3.5" aria-hidden="true" />
          已拥有
        </span>
      ) : (
        priceLabel
      )}
    </button>
  </div>
);
