import {
  AFFIX_POOL,
  AFFIX_RARITY_META,
  AffixRarity,
  AffixTemplate,
  BossId,
  FUNNY_BROADCAST_TEMPLATES,
  WEAPON_TIERS,
  WeaponTierDef,
  WeaponTierId,
  WORLD_BOSSES,
  getEnhanceRule,
} from './constants';

export interface RolledAffix {
  slotIndex: number;
  template: AffixTemplate;
  locked: boolean;
}

export interface AffixPreset {
  id: number;
  name: string;
  affixes: RolledAffix[];
}

export interface BroadcastMessage {
  id: string;
  kind: 'gold' | 'silver' | 'cyan';
  text: string;
  timestamp: number;
}

export interface StatueRecord {
  holderName: string;
  weaponName: string;
  weaponTier: WeaponTierId;
  enhanceLevel: number;
  lengthMeters: number;
  likes: number;
  worshipedToday: boolean;
  hasNeonPedestal: boolean;
}

export interface GameSaveState {
  playerName: string;
  forgeLevel: number;
  weaponTier: WeaponTierId;
  weaponVariantIndex: 0 | 1;
  unlockedTiers: WeaponTierId[];
  weaponLengthMeters: number;
  enhanceLevel: number;
  maxEnhanceReached: number;

  // Dual-Wield Off-Hand Weapon Slot (v1.0.6+ 双武器双持槽位)
  dualWieldUnlocked: boolean;
  offhandTier: WeaponTierId;
  offhandVariantIndex: 0 | 1;

  // Resources
  iron: number;
  gold: number;
  enhanceStones: number;
  temperStones: number;
  partyCoins: number;
  protectionCharms: number;
  affixLockCharges: number;
  stealthHammerShards: number;

  // Anti-frustration & rebirth
  grudgeStacks: number; // 铁匠的怨念: +3% permanent global ATK each
  brokenBladeBuffUntil: number; // 战损半截断刃: +20% ATK for 10 min
  rebirthCount: number; // 转生重铸次数

  // Affixes & Presets (+3 词条预存位)
  affixes: RolledAffix[];
  affixPresets: AffixPreset[];

  // Shop / Boosts / Convenience
  hasFirstTopup: boolean; // 1元: 黄金大锤 +15% forge crit +10 charms
  hasAutoForgeLine: boolean; // 6元: 全自动流水线打铁机 + 词条预存位+3
  hasAdFreeCard: boolean; // 12元: 免广告 & 2x speed
  hasRainbowSkin: boolean; // 18元: 炫彩黑洞幻化 + 霓虹底座
  autoForgeEnabled: boolean;
  incandescentOverdriveUntil: number;
  fusionTrialUntil: number;
  fusionTrialUsed: boolean;
  fusionBuyoutOwned: boolean; // 聚变十连敲永久买断
  hideOtherEffects: boolean;
  carnivalEventUntil: number; // 百吨王狂欢双倍爆率活动 (周末自动开启或号角触发)

  // Social & Boss
  statue: StatueRecord;
  bossClears: Record<BossId, number>;
  firstBreaks: number;

  // Timestamps
  lastSavedAt: number;
  pendingOfflineIron: number;
  pendingOfflineGold: number;
  pendingOfflineSeconds: number;
}

export interface DerivedStats {
  baseAtk: number;
  effectiveAtk: number;
  critChance: number;
  critMultiplier: number;
  attackIntervalSec: number;
  dps: number;
  visualLengthMeters: number;
  rangeMultiplier: number;
  armorBossMultiplier: number;
  lowHpExecuteMultiplier: number;
  peerSiphonRate: number;
  rapidClickMaxStacks: number;
  forgeIronBonus: number;
  bossLootBonus: number;
  enhanceMultiplier: number;
  grudgeMultiplier: number;
  rebirthMultiplier: number;
  dualWieldBonusPct: number;
  isBrokenBladeActive: boolean;
  isOverdriveActive: boolean;
  isFusionActive: boolean;
  isCarnivalActive: boolean;
  currentTierDef: WeaponTierDef;
  currentWeaponName: string;
  offhandWeaponName: string | null;
  offhandStyleKey: WeaponTierDef['variants'][0]['styleKey'] | null;
  nextTierDef: WeaponTierDef | null;
  canEvolve: boolean;
  maxPresetSlots: number;
}

export const SAVE_STORAGE_KEY = 'one_hammer_40m_save_v1';
export const DUAL_WIELD_GOLD_COST = 25000;

export function isWeekendDay(now = Date.now()): boolean {
  const day = new Date(now).getDay();
  return day === 0 || day === 6;
}

export function createInitialBossClears(): Record<BossId, number> {
  return {
    truck_king: 0,
    gold_vault: 0,
    signal_tower: 0,
    space_drill: 0,
    truck_king_carnival: 0,
    gold_vault_ultra: 0,
    signal_tower_999: 0,
    space_drill_dyson: 0,
  };
}

export function createInitialState(now = Date.now()): GameSaveState {
  return {
    playerName: '铁血锻造师',
    forgeLevel: 0,
    weaponTier: 1,
    weaponVariantIndex: 0,
    unlockedTiers: [1],
    weaponLengthMeters: 0.3,
    enhanceLevel: 0,
    maxEnhanceReached: 0,

    dualWieldUnlocked: false,
    offhandTier: 1,
    offhandVariantIndex: 1,

    iron: 60,
    gold: 200,
    enhanceStones: 12,
    temperStones: 8,
    partyCoins: 2400,
    protectionCharms: 3,
    affixLockCharges: 5,
    stealthHammerShards: 0,

    grudgeStacks: 0,
    brokenBladeBuffUntil: 0,
    rebirthCount: 0,

    affixes: [
      {
        slotIndex: 0,
        template: AFFIX_POOL[0],
        locked: false,
      },
    ],
    affixPresets: [],

    hasFirstTopup: false,
    hasAutoForgeLine: false,
    hasAdFreeCard: false,
    hasRainbowSkin: false,
    autoForgeEnabled: false,
    incandescentOverdriveUntil: 0,
    fusionTrialUntil: 0,
    fusionTrialUsed: false,
    fusionBuyoutOwned: false,
    hideOtherEffects: false,
    carnivalEventUntil: 0,

    statue: {
      holderName: '五金厂吴彦祖',
      weaponName: '黑洞斩舰刀',
      weaponTier: 6,
      enhanceLevel: 21,
      lengthMeters: 52.4,
      likes: 1286,
      worshipedToday: false,
      hasNeonPedestal: true,
    },
    bossClears: createInitialBossClears(),
    firstBreaks: 0,

    lastSavedAt: now,
    pendingOfflineIron: 0,
    pendingOfflineGold: 0,
    pendingOfflineSeconds: 0,
  };
}

export function getTierDef(tier: WeaponTierId): WeaponTierDef {
  return WEAPON_TIERS.find((t) => t.tier === tier) ?? WEAPON_TIERS[0];
}

export function computeStats(
  state: GameSaveState,
  now = Date.now(),
  rapidClickStacks = 0
): DerivedStats {
  const tierDef = getTierDef(state.weaponTier);
  const nextTierDef = WEAPON_TIERS.find((t) => t.tier === state.weaponTier + 1) ?? null;
  const variant = tierDef.variants[state.weaponVariantIndex] ?? tierDef.variants[0];

  const offhandTierDef = state.dualWieldUnlocked ? getTierDef(state.offhandTier) : null;
  const offhandVariant = offhandTierDef
    ? offhandTierDef.variants[state.offhandVariantIndex] ?? offhandTierDef.variants[0]
    : null;

  const isBrokenBladeActive = state.brokenBladeBuffUntil > now;
  const isOverdriveActive = state.incandescentOverdriveUntil > now;
  const isFusionActive = state.fusionBuyoutOwned || state.fusionTrialUntil > now;
  const isCarnivalActive = isWeekendDay(now) || state.carnivalEventUntil > now;

  // Aggregate affix modifiers
  let atkPctBonus = 0;
  let critDmgBonus = 0;
  let lengthPctBonus = 0;
  let rangeMultiplier = 1;
  let armorBossMultiplier = 1;
  let lowHpExecuteMultiplier = 1;
  let heavyCritMult = 0;
  let peerSiphonRate = 0;
  let rapidClickMaxStacks = 0;
  let forgeIronBonus = 0;
  let bossLootBonus = 0;
  let prismaticMult = 1;

  for (const slot of state.affixes) {
    const t = slot.template;
    switch (t.effectKey) {
      case 'atk_flat_pct':
        atkPctBonus += t.value;
        if (t.id === 'weld_god') bossLootBonus += 0.45;
        break;
      case 'crit_dmg':
        critDmgBonus += t.value;
        break;
      case 'length_40m':
        lengthPctBonus += t.value;
        rangeMultiplier *= 2;
        atkPctBonus += 0.8;
        break;
      case 'armor_shred':
        armorBossMultiplier = Math.max(armorBossMultiplier, t.value);
        break;
      case 'low_hp_execute':
        lowHpExecuteMultiplier = Math.max(lowHpExecuteMultiplier, t.value);
        break;
      case 'heavy_crit':
        heavyCritMult = Math.max(heavyCritMult, t.value);
        break;
      case 'peer_siphon':
        peerSiphonRate += t.value;
        break;
      case 'rapid_click_crit':
        rapidClickMaxStacks = Math.max(rapidClickMaxStacks, t.value);
        break;
      case 'forge_iron_gain':
        forgeIronBonus += t.value;
        break;
      case 'boss_loot':
        bossLootBonus += t.value;
        if (t.id === 'blackhole_gold') {
          prismaticMult *= 1.9;
          forgeIronBonus += 1.0;
        }
        break;
      case 'prismatic_overdrive':
        prismaticMult *= t.value;
        lengthPctBonus += 0.4;
        break;
    }
  }

  // Dual-wield adds 45% + 8% per off-hand tier synergy
  const dualWieldBonusPct = offhandTierDef ? 0.45 + (offhandTierDef.tier - 1) * 0.08 : 0;

  // Base attack grows from forgeLevel + weaponTier
  const baseAtk = (12 + state.forgeLevel * 2.8) * tierDef.baseAtkMultiplier;

  // Exponential quench enhancement multiplier
  const milestoneBonus =
    (state.enhanceLevel >= 10 ? 1.35 : 1) *
    (state.enhanceLevel >= 15 ? 1.8 : 1) *
    (state.enhanceLevel >= 19 ? 2.6 : 1);
  const enhanceMultiplier = Math.pow(1.22, state.enhanceLevel) * milestoneBonus;

  const grudgeMultiplier = 1 + state.grudgeStacks * 0.03;
  const brokenBladeMult = isBrokenBladeActive ? 1.2 : 1;
  const rebirthMultiplier = 1 + state.rebirthCount * 1.5;

  const effectiveAtk =
    baseAtk *
    enhanceMultiplier *
    grudgeMultiplier *
    brokenBladeMult *
    rebirthMultiplier *
    (1 + dualWieldBonusPct) *
    (1 + atkPctBonus) *
    prismaticMult;

  const baseCritChance =
    0.12 +
    Math.min(0.35, state.forgeLevel * 0.0008) +
    (state.hasFirstTopup ? 0.15 : 0) +
    (rapidClickMaxStacks > 0 ? Math.min(rapidClickMaxStacks, rapidClickStacks) * 0.01 : 0);

  const critChance = heavyCritMult > 0 ? 1.0 : Math.min(1.0, baseCritChance);
  const critMultiplier = heavyCritMult > 0 ? heavyCritMult + critDmgBonus : 2.0 + critDmgBonus;

  const baseInterval = heavyCritMult > 0 ? 0.65 / 0.6 : 0.65;
  const speedMult =
    (state.hasAdFreeCard ? 1.35 : 1) *
    (isFusionActive ? 1.6 : 1) *
    (state.dualWieldUnlocked ? 1.15 : 1);
  const attackIntervalSec = Math.max(0.16, baseInterval / speedMult);

  const expectedHit = effectiveAtk * (1 - critChance + critChance * critMultiplier);
  const dps = expectedHit / attackIntervalSec;

  const visualLengthMeters = state.weaponLengthMeters * (1 + lengthPctBonus);

  const canEvolve = Boolean(
    nextTierDef &&
      state.forgeLevel >= nextTierDef.minForgeLevel &&
      state.iron >= nextTierDef.evolveIronCost
  );

  return {
    baseAtk,
    effectiveAtk,
    critChance,
    critMultiplier,
    attackIntervalSec,
    dps,
    visualLengthMeters,
    rangeMultiplier,
    armorBossMultiplier,
    lowHpExecuteMultiplier,
    peerSiphonRate,
    rapidClickMaxStacks,
    forgeIronBonus,
    bossLootBonus,
    enhanceMultiplier,
    grudgeMultiplier,
    rebirthMultiplier,
    dualWieldBonusPct,
    isBrokenBladeActive,
    isOverdriveActive,
    isFusionActive,
    isCarnivalActive,
    currentTierDef: tierDef,
    currentWeaponName: variant.name,
    offhandWeaponName: offhandVariant ? offhandVariant.name : null,
    offhandStyleKey: offhandVariant ? offhandVariant.styleKey : null,
    nextTierDef,
    canEvolve,
    maxPresetSlots: state.hasAutoForgeLine ? 3 : 1,
  };
}

export interface ForgeStrikeResult {
  nextState: GameSaveState;
  isCritForge: boolean;
  forgeGain: number;
  lengthGain: number;
  ironGain: number;
  goldGain: number;
  stoneDrop: number;
}

export function resolveForgeStrike(
  state: GameSaveState,
  inSweetSpot: boolean,
  now = Date.now(),
  rng = Math.random
): ForgeStrikeResult {
  const stats = computeStats(state, now);
  const isOverdrive = stats.isOverdriveActive;
  const isFusion = stats.isFusionActive;
  const luckyCrit = state.hasFirstTopup && rng() < 0.15;
  const isCritForge = inSweetSpot || isOverdrive || luckyCrit;

  const critFactor = isCritForge ? 5 : 1;
  const fusionFactor = isFusion ? 2 : 1;
  const forgeGain = critFactor * fusionFactor;

  const tierGrowthBase = 0.014 * Math.pow(1.45, state.weaponTier - 1);
  const lengthGain = tierGrowthBase * forgeGain;

  const speedGainMult = state.hasAdFreeCard ? 1.5 : 1;
  const ironGain = Math.round(
    (4 + state.weaponTier * 4 + state.forgeLevel * 0.25) *
      critFactor *
      (1 + stats.forgeIronBonus) *
      speedGainMult
  );
  const goldGain = Math.round(
    (6 + state.weaponTier * 6 + state.enhanceLevel * 3) * critFactor * speedGainMult
  );

  const stoneDrop = isCritForge && rng() < 0.24 ? 1 : 0;

  const nextState: GameSaveState = {
    ...state,
    forgeLevel: state.forgeLevel + forgeGain,
    weaponLengthMeters: Number((state.weaponLengthMeters + lengthGain).toFixed(4)),
    iron: state.iron + ironGain,
    gold: state.gold + goldGain,
    enhanceStones: state.enhanceStones + stoneDrop,
    lastSavedAt: now,
  };

  return {
    nextState,
    isCritForge,
    forgeGain,
    lengthGain,
    ironGain,
    goldGain,
    stoneDrop,
  };
}

export function evolveWeapon(state: GameSaveState, now = Date.now()): {
  nextState: GameSaveState;
  evolvedTo: WeaponTierDef | null;
} {
  const stats = computeStats(state, now);
  if (!stats.canEvolve || !stats.nextTierDef) {
    return { nextState: state, evolvedTo: null };
  }
  const target = stats.nextTierDef;
  const unlocked = state.unlockedTiers.includes(target.tier)
    ? state.unlockedTiers
    : [...state.unlockedTiers, target.tier];

  const targetSlots = Math.min(6, target.tier);
  const nextAffixes = [...state.affixes];
  while (nextAffixes.length < targetSlots) {
    nextAffixes.push({
      slotIndex: nextAffixes.length,
      template: AFFIX_POOL[nextAffixes.length % 3],
      locked: false,
    });
  }

  return {
    evolvedTo: target,
    nextState: {
      ...state,
      weaponTier: target.tier,
      unlockedTiers: unlocked,
      iron: Math.max(0, state.iron - target.evolveIronCost),
      weaponLengthMeters: Math.max(state.weaponLengthMeters, target.baseLengthMeters),
      affixes: nextAffixes,
      lastSavedAt: now,
    },
  };
}

export function unlockDualWield(
  state: GameSaveState,
  now = Date.now()
): { nextState: GameSaveState; error?: string } {
  if (state.dualWieldUnlocked) {
    return { nextState: state, error: '已解锁双持槽位' };
  }
  const freeByTierOrRebirth = state.weaponTier >= 3 || state.rebirthCount >= 1;
  if (!freeByTierOrRebirth && state.gold < DUAL_WIELD_GOLD_COST) {
    return {
      nextState: state,
      error: `需达到 3 阶神兵免费开启，或消耗 ${DUAL_WIELD_GOLD_COST} 金币提前解锁`,
    };
  }
  return {
    nextState: {
      ...state,
      gold: freeByTierOrRebirth ? state.gold : state.gold - DUAL_WIELD_GOLD_COST,
      dualWieldUnlocked: true,
      offhandTier: state.weaponTier,
      offhandVariantIndex: state.weaponVariantIndex === 0 ? 1 : 0,
      lastSavedAt: now,
    },
  };
}

export function saveAffixPreset(
  state: GameSaveState,
  slotId: number,
  customName?: string,
  now = Date.now()
): { nextState: GameSaveState; error?: string } {
  const maxSlots = state.hasAutoForgeLine ? 3 : 1;
  if (slotId < 1 || slotId > maxSlots) {
    return { nextState: state, error: '解锁【全自动流水线打铁机】可扩容至 3 套词条方案！' };
  }
  const label = (customName?.trim() || `词条方案 #${slotId}`).slice(0, 14);
  const cloned = state.affixes.map((a) => ({ ...a, template: { ...a.template } }));
  const others = state.affixPresets.filter((p) => p.id !== slotId);
  return {
    nextState: {
      ...state,
      affixPresets: [...others, { id: slotId, name: label, affixes: cloned }].sort((a, b) => a.id - b.id),
      lastSavedAt: now,
    },
  };
}

export function loadAffixPreset(
  state: GameSaveState,
  slotId: number,
  now = Date.now()
): { nextState: GameSaveState; error?: string } {
  const preset = state.affixPresets.find((p) => p.id === slotId);
  if (!preset || preset.affixes.length === 0) {
    return { nextState: state, error: '该预存槽位还是空的，请先保存当前词条' };
  }
  return {
    nextState: {
      ...state,
      affixes: preset.affixes.map((a, idx) => ({ ...a, slotIndex: idx })),
      lastSavedAt: now,
    },
  };
}

export interface EnhanceOutcome {
  nextState: GameSaveState;
  succeeded: boolean;
  protectedByCharm: boolean;
  exploded: boolean;
  triggeredBrokenBlade: boolean;
  previousLevel: number;
  newLevel: number;
  broadcast: BroadcastMessage | null;
  error?: string;
}

export function resolveEnhance(
  state: GameSaveState,
  useProtectionCharm: boolean,
  now = Date.now(),
  rng = Math.random
): EnhanceOutcome {
  const rule = getEnhanceRule(state.enhanceLevel);
  if (state.enhanceLevel >= 99) {
    return {
      nextState: state,
      succeeded: false,
      protectedByCharm: false,
      exploded: false,
      triggeredBrokenBlade: false,
      previousLevel: state.enhanceLevel,
      newLevel: state.enhanceLevel,
      broadcast: null,
      error: '已达 +99 绝世神铸上限',
    };
  }
  if (state.iron < rule.ironCost || state.enhanceStones < rule.stoneCost) {
    return {
      nextState: state,
      succeeded: false,
      protectedByCharm: false,
      exploded: false,
      triggeredBrokenBlade: false,
      previousLevel: state.enhanceLevel,
      newLevel: state.enhanceLevel,
      broadcast: null,
      error: state.iron < rule.ironCost ? '铁矿不足，去敲几锤吧！' : '强化石不足，打 Boss 或暴击敲铁掉落！',
    };
  }

  const canUseCharm = useProtectionCharm && rule.failOutcome !== 'none' && state.protectionCharms > 0;
  const roll = rng();
  const succeeded = roll < rule.successRate;

  const stats = computeStats(state, now);
  const weaponName = stats.currentWeaponName;

  let newLevel = state.enhanceLevel;
  let exploded = false;
  let grudgeGain = 0;
  let triggeredBrokenBlade = false;
  let brokenBladeUntil = state.brokenBladeBuffUntil;
  let broadcast: BroadcastMessage | null = null;

  if (succeeded) {
    newLevel = state.enhanceLevel + 1;
    if (newLevel >= 13) {
      const tpl = FUNNY_BROADCAST_TEMPLATES.enhanceWin[
        Math.floor(rng() * FUNNY_BROADCAST_TEMPLATES.enhanceWin.length)
      ];
      broadcast = {
        id: `bc_${now}_${Math.floor(rng() * 9999)}`,
        kind: 'gold',
        text: tpl
          .replace('{player}', state.playerName)
          .replace('{weapon}', weaponName)
          .replace('{level}', String(newLevel)),
        timestamp: now,
      };
    }
  } else if (!canUseCharm) {
    if (rule.failOutcome === 'minus_one') {
      newLevel = Math.max(0, state.enhanceLevel - 1);
      grudgeGain = 1;
    } else if (rule.failOutcome === 'reset_10') {
      newLevel = 10;
      exploded = true;
      grudgeGain = 2;
    } else if (rule.failOutcome === 'reset_15') {
      newLevel = 15;
      exploded = true;
      grudgeGain = 3;
    }

    if (exploded) {
      if (rng() < 0.4) {
        triggeredBrokenBlade = true;
        brokenBladeUntil = now + 10 * 60 * 1000;
      }
      const tpl = FUNNY_BROADCAST_TEMPLATES.blowup[
        Math.floor(rng() * FUNNY_BROADCAST_TEMPLATES.blowup.length)
      ];
      broadcast = {
        id: `bc_${now}_${Math.floor(rng() * 9999)}`,
        kind: 'silver',
        text: tpl
          .replace('{player}', state.playerName)
          .replace('{weapon}', weaponName)
          .replace('{level}', String(rule.nextLevel)),
        timestamp: now,
      };
    }
  }

  const nextState: GameSaveState = {
    ...state,
    iron: state.iron - rule.ironCost,
    enhanceStones: state.enhanceStones - rule.stoneCost,
    protectionCharms: canUseCharm ? state.protectionCharms - 1 : state.protectionCharms,
    enhanceLevel: newLevel,
    maxEnhanceReached: Math.max(state.maxEnhanceReached, newLevel),
    grudgeStacks: state.grudgeStacks + grudgeGain,
    brokenBladeBuffUntil: brokenBladeUntil,
    lastSavedAt: now,
  };

  return {
    nextState,
    succeeded,
    protectedByCharm: !succeeded && canUseCharm,
    exploded,
    triggeredBrokenBlade,
    previousLevel: state.enhanceLevel,
    newLevel,
    broadcast,
  };
}

function pickWeightedRarity(rng: () => number): AffixRarity {
  const entries = Object.values(AFFIX_RARITY_META);
  const total = entries.reduce((sum, item) => sum + item.weight, 0);
  let r = rng() * total;
  for (const item of entries) {
    r -= item.weight;
    if (r <= 0) return item.rarity;
  }
  return 'white';
}

export function rollAffixes(
  state: GameSaveState,
  now = Date.now(),
  rng = Math.random
): { nextState: GameSaveState; error?: string; highRarityRolled: boolean } {
  const cost = 2;
  if (state.temperStones < cost) {
    return { nextState: state, error: '回火石不足，快去世界Boss房刷一轮！', highRarityRolled: false };
  }

  const lockedCount = state.affixes.filter((a) => a.locked).length;
  if (lockedCount > 0 && state.affixLockCharges < lockedCount) {
    return {
      nextState: state,
      error: `红字词条锁次数不足（需 ${lockedCount} 次），可免费补给锁次数`,
      highRarityRolled: false,
    };
  }

  const slotCount = Math.min(6, Math.max(state.affixes.length, state.weaponTier));
  const nextAffixes: RolledAffix[] = [];
  let highRarityRolled = false;

  for (let i = 0; i < slotCount; i++) {
    const existing = state.affixes[i];
    if (existing && existing.locked) {
      nextAffixes.push({ ...existing, slotIndex: i });
      continue;
    }
    const rarity = pickWeightedRarity(rng);
    const candidates = AFFIX_POOL.filter((a) => a.rarity === rarity);
    const chosen = candidates[Math.floor(rng() * candidates.length)] ?? AFFIX_POOL[0];
    if (rarity === 'gold' || rarity === 'red' || rarity === 'prismatic') {
      highRarityRolled = true;
    }
    nextAffixes.push({
      slotIndex: i,
      template: chosen,
      locked: false,
    });
  }

  return {
    highRarityRolled,
    nextState: {
      ...state,
      temperStones: state.temperStones - cost,
      affixLockCharges: Math.max(0, state.affixLockCharges - lockedCount),
      affixes: nextAffixes,
      lastSavedAt: now,
    },
  };
}

export interface BossHitResult {
  damage: number;
  shieldDamage: number;
  hpDamage: number;
  isCrit: boolean;
  isArmorShred: boolean;
  isLowHpSnipe: boolean;
}

export function calculateBossHit(
  stats: DerivedStats,
  bossHasArmor: boolean,
  currentShield: number,
  isWeakened: boolean,
  isBurstActive: boolean,
  rng = Math.random,
  bossHpRatio = 1
): BossHitResult {
  const isCrit = rng() < stats.critChance;
  let dmg = stats.effectiveAtk * (isCrit ? stats.critMultiplier : 1);
  const isArmorShred = (bossHasArmor || currentShield > 0) && stats.armorBossMultiplier > 1;
  if (isArmorShred) {
    dmg *= stats.armorBossMultiplier;
  }
  const isLowHpSnipe = bossHpRatio <= 0.15 && stats.lowHpExecuteMultiplier > 1;
  if (isLowHpSnipe) {
    dmg *= stats.lowHpExecuteMultiplier;
  }
  if (isWeakened) {
    dmg *= 2.5;
  }
  if (isBurstActive) {
    dmg *= 1.8;
  }
  dmg *= 0.94 + rng() * 0.12;
  const total = Math.max(1, Math.round(dmg));

  if (currentShield > 0) {
    const shieldDamage = Math.min(currentShield, total);
    const overflow = Math.max(0, total - shieldDamage);
    return {
      damage: total,
      shieldDamage,
      hpDamage: overflow,
      isCrit,
      isArmorShred,
      isLowHpSnipe,
    };
  }

  return {
    damage: total,
    shieldDamage: 0,
    hpDamage: total,
    isCrit,
    isArmorShred,
    isLowHpSnipe,
  };
}

export interface BossSettlementSummary {
  bossId: BossId;
  bossName: string;
  playerRank: number;
  playerTotalDamage: number;
  gotFirstBreak: boolean;
  gotLaborAward: boolean;
  gotTop3Award: boolean;
  carnivalDoubled: boolean;
  goldEarned: number;
  ironEarned: number;
  temperStonesEarned: number;
  enhanceStonesEarned: number;
  stealthHammerShardsEarned: number;
  becameNewStatueHolder: boolean;
}

export function computeBossSettlement(
  state: GameSaveState,
  bossId: BossId,
  playerRank: number,
  playerTotalDamage: number,
  gotFirstBreak: boolean,
  weakenedDoubleLoot: boolean,
  bonusCoinsCollected: number,
  now = Date.now()
): BossSettlementSummary {
  const boss = WORLD_BOSSES.find((b) => b.id === bossId) ?? WORLD_BOSSES[0];
  const stats = computeStats(state, now);
  const carnivalDoubled = Boolean(boss.isCarnivalFeatured && stats.isCarnivalActive);
  const lootMult =
    (1 + stats.bossLootBonus) *
    (weakenedDoubleLoot ? 2 : 1) *
    (carnivalDoubled ? 2 : 1);

  const laborThreshold = Math.max(100, boss.maxHp * 0.03);
  const gotLaborAward = playerTotalDamage >= laborThreshold;
  const gotTop3Award = playerRank <= 3 && playerTotalDamage > 0;

  const rankMult = playerRank === 1 ? 1.8 : playerRank === 2 ? 1.45 : playerRank === 3 ? 1.25 : 1.0;

  const goldEarned = Math.round(boss.rewardGold * rankMult * lootMult + bonusCoinsCollected);
  const ironEarned = Math.round(boss.rewardIron * rankMult * lootMult);
  const temperStonesEarned = Math.max(
    2,
    Math.round(
      boss.rewardTemperStones *
        (gotTop3Award ? 1.5 : 1) *
        (gotLaborAward ? 1.2 : 0.7) *
        (carnivalDoubled ? 2 : 1)
    )
  );
  const enhanceStonesEarned = Math.max(
    2,
    Math.round(boss.rewardEnhanceStones * (gotTop3Award ? 1.5 : 1) * (carnivalDoubled ? 2 : 1))
  );
  const stealthHammerShardsEarned = gotFirstBreak ? Math.max(3, boss.roomTier) : 0;

  return {
    bossId,
    bossName: boss.name,
    playerRank,
    playerTotalDamage,
    gotFirstBreak,
    gotLaborAward,
    gotTop3Award,
    carnivalDoubled,
    goldEarned,
    ironEarned,
    temperStonesEarned,
    enhanceStonesEarned,
    stealthHammerShardsEarned,
    becameNewStatueHolder: playerRank === 1,
  };
}

export function performRebirth(state: GameSaveState, now = Date.now()): GameSaveState | null {
  if (state.weaponTier < 4 && state.forgeLevel < 200) {
    return null;
  }
  const fresh = createInitialState(now);
  return {
    ...fresh,
    playerName: state.playerName,
    rebirthCount: state.rebirthCount + 1,
    unlockedTiers: state.unlockedTiers,
    dualWieldUnlocked: true,
    offhandTier: state.offhandTier,
    offhandVariantIndex: state.offhandVariantIndex,
    affixPresets: state.affixPresets,
    grudgeStacks: state.grudgeStacks,
    maxEnhanceReached: state.maxEnhanceReached,
    partyCoins: state.partyCoins,
    protectionCharms: state.protectionCharms + 5,
    affixLockCharges: state.affixLockCharges + 5,
    stealthHammerShards: state.stealthHammerShards,
    hasFirstTopup: state.hasFirstTopup,
    hasAutoForgeLine: state.hasAutoForgeLine,
    hasAdFreeCard: state.hasAdFreeCard,
    hasRainbowSkin: state.hasRainbowSkin,
    fusionBuyoutOwned: state.fusionBuyoutOwned,
    autoForgeEnabled: state.autoForgeEnabled,
    statue: state.statue,
    bossClears: state.bossClears,
    firstBreaks: state.firstBreaks,
    temperStones: state.temperStones + 15,
    enhanceStones: state.enhanceStones + 25,
  };
}

export function exportSaveCode(state: GameSaveState): string {
  const payload = JSON.stringify({ ...state, lastSavedAt: Date.now() });
  const bytes = new TextEncoder().encode(payload);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `OH40M_${btoa(binary)}`;
}

export function importSaveCode(code: string, now = Date.now()): { state: GameSaveState | null; error?: string } {
  const trimmed = code.trim();
  if (!trimmed.startsWith('OH40M_')) {
    return { state: null, error: '存档码格式不正确（应以 OH40M_ 开头）' };
  }
  try {
    const rawB64 = trimmed.slice(6);
    const binary = atob(rawB64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as Partial<GameSaveState>;
    if (typeof parsed.forgeLevel !== 'number' || typeof parsed.weaponTier !== 'number') {
      return { state: null, error: '存档数据已损坏，无法导入' };
    }
    const base = createInitialState(now);
    return {
      state: {
        ...base,
        ...parsed,
        statue: { ...base.statue, ...(parsed.statue ?? {}) },
        bossClears: { ...base.bossClears, ...(parsed.bossClears ?? {}) },
        affixes: Array.isArray(parsed.affixes) && parsed.affixes.length > 0 ? parsed.affixes : base.affixes,
        affixPresets: Array.isArray(parsed.affixPresets) ? parsed.affixPresets : [],
        lastSavedAt: now,
      },
    };
  } catch {
    return { state: null, error: '存档码解析失败，请确认完整复制' };
  }
}

export function loadSavedState(now = Date.now()): GameSaveState {
  if (typeof window === 'undefined') return createInitialState(now);
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return createInitialState(now);
    const parsed = JSON.parse(raw) as Partial<GameSaveState>;
    const base = createInitialState(now);
    const merged: GameSaveState = {
      ...base,
      ...parsed,
      statue: { ...base.statue, ...(parsed.statue ?? {}) },
      bossClears: { ...base.bossClears, ...(parsed.bossClears ?? {}) },
      affixes: Array.isArray(parsed.affixes) && parsed.affixes.length > 0 ? parsed.affixes : base.affixes,
      affixPresets: Array.isArray(parsed.affixPresets) ? parsed.affixPresets : [],
    };

    const elapsedSec = Math.min(12 * 3600, Math.max(0, Math.floor((now - (merged.lastSavedAt || now)) / 1000)));
    if (elapsedSec >= 30) {
      const ratePerSec = (2 + merged.weaponTier * 4 + merged.enhanceLevel * 2) * (merged.hasAutoForgeLine ? 2.5 : 1);
      merged.pendingOfflineSeconds = elapsedSec;
      merged.pendingOfflineIron = Math.round(elapsedSec * ratePerSec);
      merged.pendingOfflineGold = Math.round(elapsedSec * ratePerSec * 1.4);
    }

    return merged;
  } catch {
    return createInitialState(now);
  }
}

export function saveGameState(state: GameSaveState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify({ ...state, lastSavedAt: Date.now() }));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
