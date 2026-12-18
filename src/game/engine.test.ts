import test from 'node:test';
import assert from 'node:assert/strict';
import { formatBigNumber, formatMeters } from './bigNumber';
import {
  AFFIX_POOL,
  FUNNY_BROADCAST_TEMPLATES,
  WEAPON_TIERS,
  WORLD_BOSSES,
  getEnhanceRule,
} from './constants';
import {
  calculateBossHit,
  computeBossSettlement,
  computeStats,
  createInitialState,
  evolveWeapon,
  exportSaveCode,
  importSaveCode,
  loadAffixPreset,
  resolveEnhance,
  resolveForgeStrike,
  rollAffixes,
  saveAffixPreset,
  unlockDualWield,
} from './engine';

test('BigNumber formats large values cleanly without overflow', () => {
  assert.equal(formatBigNumber(950), '950');
  assert.equal(formatBigNumber(1500), '1.5K');
  assert.equal(formatBigNumber(2_450_000), '2.45M');
  assert.equal(formatBigNumber(3.5e15), '3.5aa');
  assert.equal(formatBigNumber(NaN), '0');
  assert.equal(formatMeters(0.3), '30cm');
  assert.equal(formatMeters(40.5), '40.50m');
});

test('Zero forbidden characters (杀) exist in weapons, affixes, bosses, or broadcasts', () => {
  const allText = JSON.stringify({
    WEAPON_TIERS,
    AFFIX_POOL,
    WORLD_BOSSES,
    FUNNY_BROADCAST_TEMPLATES,
  });
  assert.equal(allText.includes('杀'), false, 'Must not contain forbidden audit character 杀');
  assert.equal(WORLD_BOSSES.length, 8, 'Should have 8 tiered Boss rooms');
});

test('Sweet-spot forging triggers 5x gain and grows weapon length visibly', () => {
  const s0 = createInitialState(1000);
  const normal = resolveForgeStrike(s0, false, 1000, () => 0.99);
  const crit = resolveForgeStrike(s0, true, 1000, () => 0.99);

  assert.equal(normal.isCritForge, false);
  assert.equal(normal.forgeGain, 1);
  assert.equal(crit.isCritForge, true);
  assert.equal(crit.forgeGain, 5);
  assert.ok(crit.lengthGain > normal.lengthGain * 4.5);
  assert.ok(crit.nextState.weaponLengthMeters > s0.weaponLengthMeters);
});

test('Weapon evolution unlocks next tier and expands affix slots', () => {
  const s0 = {
    ...createInitialState(1000),
    forgeLevel: 35,
    iron: 500,
  };
  const { nextState, evolvedTo } = evolveWeapon(s0, 1000);
  assert.equal(evolvedTo?.tier, 2);
  assert.equal(nextState.weaponTier, 2);
  assert.ok(nextState.unlockedTiers.includes(2));
  assert.ok(nextState.affixes.length >= 2);
});

test('Dual-wield unlock increases ATK and equips off-hand weapon', () => {
  const s0 = { ...createInitialState(1000), weaponTier: 3 as const };
  const statsBefore = computeStats(s0, 1000);
  const unlocked = unlockDualWield(s0, 1000);
  assert.equal(unlocked.error, undefined);
  assert.equal(unlocked.nextState.dualWieldUnlocked, true);
  const statsAfter = computeStats(unlocked.nextState, 1000);
  assert.ok(statsAfter.effectiveAtk > statsBefore.effectiveAtk * 1.4);
  assert.ok(statsAfter.offhandWeaponName !== null);
});

test('Quench enhancement follows +1~+7 100%, blowup compensation, and protection charm rules', () => {
  assert.equal(getEnhanceRule(0).successRate, 1.0);
  assert.equal(getEnhanceRule(6).successRate, 1.0);
  assert.equal(getEnhanceRule(12).failOutcome, 'reset_10');
  assert.equal(getEnhanceRule(18).failOutcome, 'reset_15');

  const s14 = {
    ...createInitialState(1000),
    enhanceLevel: 14,
    iron: 999_999,
    enhanceStones: 999,
    protectionCharms: 2,
  };
  const blowup = resolveEnhance(s14, false, 1000, () => 0.99);
  assert.equal(blowup.succeeded, false);
  assert.equal(blowup.exploded, true);
  assert.equal(blowup.newLevel, 10);
  assert.ok(blowup.nextState.grudgeStacks >= 2);
  assert.equal(blowup.broadcast?.kind, 'silver');

  const shielded = resolveEnhance(s14, true, 1000, () => 0.99);
  assert.equal(shielded.succeeded, false);
  assert.equal(shielded.protectedByCharm, true);
  assert.equal(shielded.exploded, false);
  assert.equal(shielded.newLevel, 14);
  assert.equal(shielded.nextState.protectionCharms, 1);
});

test('Affix rolling, presets save/load, and iconic red affixes work accurately', () => {
  const fortyMeterAffix = AFFIX_POOL.find((a) => a.effectKey === 'length_40m')!;
  const armorShredAffix = AFFIX_POOL.find((a) => a.effectKey === 'armor_shred')!;

  const s0 = {
    ...createInitialState(1000),
    weaponTier: 3 as const,
    weaponLengthMeters: 10,
    temperStones: 10,
    affixLockCharges: 3,
    hasAutoForgeLine: true,
    affixes: [
      { slotIndex: 0, template: fortyMeterAffix, locked: true },
      { slotIndex: 1, template: armorShredAffix, locked: false },
    ],
  };

  const statsBefore = computeStats(s0, 1000);
  assert.equal(statsBefore.visualLengthMeters, 16);
  assert.equal(statsBefore.armorBossMultiplier, 3.5);

  // Save Preset 1 -> Roll -> Load Preset 1 restores original affixes
  const saved = saveAffixPreset(s0, 1, '破甲四十米流', 1000);
  assert.equal(saved.error, undefined);
  const rolled = rollAffixes(saved.nextState, 1000, () => 0.2);
  assert.equal(rolled.error, undefined);
  assert.equal(rolled.nextState.affixes[0].template.id, fortyMeterAffix.id);

  const restored = loadAffixPreset(rolled.nextState, 1, 1000);
  assert.equal(restored.error, undefined);
  assert.equal(restored.nextState.affixes[1].template.id, armorShredAffix.id);

  const hit = calculateBossHit(statsBefore, true, 5000, false, false, () => 0.99, 0.5);
  assert.equal(hit.isArmorShred, true);
  assert.ok(hit.shieldDamage > 0);
});

test('Boss settlement applies Carnival double loot and grants Top 1 statue claim', () => {
  // Use a weekday timestamp (Wednesday) and toggle carnivalEventUntil manually
  const wednesdayTs = Date.UTC(2026, 11, 16, 12, 0, 0);
  const sNormal = createInitialState(wednesdayTs);
  const sCarnival = { ...sNormal, carnivalEventUntil: wednesdayTs + 3600_000 };

  const normalSummary = computeBossSettlement(sNormal, 'truck_king', 1, 25000, true, false, 0, wednesdayTs);
  const carnivalSummary = computeBossSettlement(sCarnival, 'truck_king', 1, 25000, true, false, 0, wednesdayTs);

  assert.equal(normalSummary.carnivalDoubled, false);
  assert.equal(carnivalSummary.carnivalDoubled, true);
  assert.equal(carnivalSummary.goldEarned, normalSummary.goldEarned * 2);
  assert.equal(carnivalSummary.becameNewStatueHolder, true);
});

test('Save code export/import round-trips player progress safely', () => {
  const s0 = {
    ...createInitialState(1000),
    playerName: '铁锤战神',
    forgeLevel: 120,
    weaponTier: 3 as const,
    enhanceLevel: 15,
    dualWieldUnlocked: true,
  };
  const code = exportSaveCode(s0);
  assert.ok(code.startsWith('OH40M_'));
  const imported = importSaveCode(code, 2000);
  assert.equal(imported.error, undefined);
  assert.equal(imported.state?.playerName, '铁锤战神');
  assert.equal(imported.state?.enhanceLevel, 15);
  assert.equal(imported.state?.dualWieldUnlocked, true);

  const bad = importSaveCode('INVALID_CODE', 2000);
  assert.equal(bad.state, null);
  assert.ok(bad.error);
});
