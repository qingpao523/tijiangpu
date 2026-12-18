import React, { useEffect, useRef, useState } from 'react';
import { formatBigNumber, formatMeters } from '../game/bigNumber';
import { BossId, SIMULATED_PEERS, WEAPON_TIERS, WORLD_BOSSES, WorldBossDef } from '../game/constants';
import {
  BossSettlementSummary,
  DerivedStats,
  GameSaveState,
  calculateBossHit,
  computeBossSettlement,
} from '../game/engine';
import { soundEngine } from '../game/sound';
import { drawWeaponComic } from '../game/weaponRenderer';

export interface DpsLeaderboardEntry {
  id: string;
  name: string;
  damage: number;
  isPlayer: boolean;
  weaponLength: number;
  enhanceLevel: number;
}

interface FloatingDmg {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  text: string;
  color: string;
  big: boolean;
}

interface CoinPickup {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  value: number;
  life: number;
}

interface WeakpointTarget {
  id: number;
  rx: number; // relative to boss center X (-1..1)
  ry: number; // relative to boss center Y (-1..1)
  hp: number;
  maxHp: number;
  label: string;
}

interface BossArenaCanvasProps {
  bossId: BossId;
  state: GameSaveState;
  stats: DerivedStats;
  paused: boolean;
  burstActiveUntil: number;
  onTriggerBurstOffer: () => void;
  onLeaderboardUpdate: (entries: DpsLeaderboardEntry[], rapidStacks: number) => void;
  onBonusCoinGain: (gold: number) => void;
  onBossDefeated: (summary: BossSettlementSummary) => void;
}

const DMG_POOL_SIZE = 44;
const COIN_POOL_SIZE = 32;

export const BossArenaCanvas: React.FC<BossArenaCanvasProps> = ({
  bossId,
  state,
  stats,
  paused,
  burstActiveUntil,
  onTriggerBurstOffer,
  onLeaderboardUpdate,
  onBonusCoinGain,
  onBossDefeated,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hpBarRef = useRef<HTMLDivElement | null>(null);
  const hpGhostRef = useRef<HTMLDivElement | null>(null);
  const shieldBarRef = useRef<HTMLDivElement | null>(null);
  const hpTextRef = useRef<HTMLSpanElement | null>(null);
  const statusBannerRef = useRef<HTMLDivElement | null>(null);

  const [showLastHitRush, setShowLastHitRush] = useState(false);

  const stateRef = useRef(state);
  const statsRef = useRef(stats);
  const pausedRef = useRef(paused);
  const burstRef = useRef(burstActiveUntil);
  const cbLeaderboardRef = useRef(onLeaderboardUpdate);
  const cbCoinRef = useRef(onBonusCoinGain);
  const cbDefeatedRef = useRef(onBossDefeated);
  stateRef.current = state;
  statsRef.current = stats;
  pausedRef.current = paused;
  burstRef.current = burstActiveUntil;
  cbLeaderboardRef.current = onLeaderboardUpdate;
  cbCoinRef.current = onBonusCoinGain;
  cbDefeatedRef.current = onBossDefeated;

  const bossDef: WorldBossDef = WORLD_BOSSES.find((b) => b.id === bossId) ?? WORLD_BOSSES[0];
  const bossDefRef = useRef(bossDef);
  bossDefRef.current = bossDef;

  const bossImgRef = useRef<HTMLImageElement | null>(null);

  // Load boss sprite image cleanly when bossId changes
  useEffect(() => {
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.src = bossDef.imageUrl;
    bossImgRef.current = img;
  }, [bossDef.imageUrl]);

  const simRef = useRef({
    bossId: bossId as BossId,
    hp: bossDef.maxHp,
    ghostHp: bossDef.maxHp,
    shield: bossDef.maxShield,
    timeSec: 0,
    playerSwingTimer: 0,
    playerSwingAnim: 0,
    peerTickTimer: 0,
    leaderboardSyncTimer: 0,
    bossHitFlash: 0,
    trauma: 0,
    hitstop: 0,
    mechanicTimer: 7,
    weakenedUntil: 0,
    weakenedOccurred: false,
    lagWaveUntil: 0,
    lastCoinThreshold: 90,
    bonusCoinsCollected: 0,
    playerDamage: 0,
    rapidStacks: 0,
    rapidDecayTimer: 0,
    lastHitByPlayer: false,
    defeated: false,
    koTimer: 0,
    weakpoints: [] as WeakpointTarget[],
    peerDamages: new Map<string, number>(),
    peerSwingAngles: new Map<string, number>(),
    dmgCursor: 0,
    dmgPool: Array.from({ length: DMG_POOL_SIZE }, (): FloatingDmg => ({
      active: false,
      x: 0,
      y: 0,
      vy: -75,
      life: 0,
      maxLife: 0.9,
      text: '',
      color: '#FEF08A',
      big: false,
    })),
    coins: Array.from({ length: COIN_POOL_SIZE }, (): CoinPickup => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      value: 0,
      life: 0,
    })),
  });

  // Reset battle state cleanly whenever bossId changes
  useEffect(() => {
    const b = WORLD_BOSSES.find((x) => x.id === bossId) ?? WORLD_BOSSES[0];
    const sim = simRef.current;
    sim.bossId = bossId;
    sim.hp = b.maxHp;
    sim.ghostHp = b.maxHp;
    sim.shield = b.maxShield;
    sim.playerDamage = 0;
    sim.bonusCoinsCollected = 0;
    sim.lastCoinThreshold = 90;
    sim.mechanicTimer = 6;
    sim.weakenedUntil = 0;
    sim.weakenedOccurred = false;
    sim.lagWaveUntil = 0;
    sim.defeated = false;
    sim.koTimer = 0;
    sim.rapidStacks = 0;
    sim.weakpoints = [];
    sim.peerDamages.clear();
    SIMULATED_PEERS.forEach((p) => {
      sim.peerDamages.set(p.id, 0);
      sim.peerSwingAngles.set(p.id, 0);
    });
    sim.coins.forEach((c) => {
      c.active = false;
    });
    setShowLastHitRush(false);
  }, [bossId]);

  const spawnDmg = (x: number, y: number, text: string, color: string, big = false) => {
    const sim = simRef.current;
    const d = sim.dmgPool[sim.dmgCursor];
    sim.dmgCursor = (sim.dmgCursor + 1) % DMG_POOL_SIZE;
    d.active = true;
    d.x = x + (Math.random() - 0.5) * 70;
    d.y = y + (Math.random() - 0.5) * 32;
    d.vy = big ? -98 : -72;
    d.life = 0;
    d.maxLife = big ? 1.1 : 0.78;
    d.text = text;
    d.color = color;
    d.big = big;
  };

  const spawnCoinShower = (cx: number, cy: number, goldPerCoin: number) => {
    const sim = simRef.current;
    let spawned = 0;
    for (let i = 0; i < COIN_POOL_SIZE && spawned < 12; i++) {
      const c = sim.coins[i];
      if (!c.active) {
        c.active = true;
        c.x = cx + (Math.random() - 0.5) * 60;
        c.y = cy;
        c.vx = (Math.random() - 0.5) * 280;
        c.vy = -180 - Math.random() * 170;
        c.value = goldPerCoin;
        c.life = 8.5;
        spawned++;
      }
    }
  };

  const executePlayerSwing = (isManualTap: boolean) => {
    const sim = simRef.current;
    if (sim.defeated || pausedRef.current) return;

    const b = bossDefRef.current;
    const now = Date.now();
    const isBurst = burstRef.current > now;
    const isWeakened = sim.weakenedUntil > now;

    if (isManualTap && statsRef.current.rapidClickMaxStacks > 0) {
      sim.rapidStacks = Math.min(statsRef.current.rapidClickMaxStacks, sim.rapidStacks + 3);
      sim.rapidDecayTimer = 2.0;
    }

    const bossHpRatio = b.maxHp > 0 ? sim.hp / b.maxHp : 1;
    const hit = calculateBossHit(
      statsRef.current,
      b.hasHeavyArmor,
      sim.shield,
      isWeakened,
      isBurst,
      Math.random,
      bossHpRatio
    );

    const prevShield = sim.shield;
    sim.shield = Math.max(0, sim.shield - hit.shieldDamage);
    sim.hp = Math.max(0, sim.hp - hit.hpDamage);
    sim.playerDamage += hit.damage;
    sim.playerSwingAnim = 1;
    sim.bossHitFlash = hit.isCrit || hit.isArmorShred || hit.isLowHpSnipe ? 1.0 : 0.45;
    sim.lastHitByPlayer = true;

    const canvas = canvasRef.current;
    const w = canvas ? canvas.clientWidth : 640;
    const h = canvas ? canvas.clientHeight : 440;
    const bx = w * 0.68;
    const by = h * 0.48;

    // Shield shatter shockwave!
    if (prevShield > 0 && sim.shield === 0) {
      sim.trauma = 0.85;
      sim.hitstop = 0.06;
      soundEngine.playBossBreak();
      spawnDmg(bx, by - 72, '护盾击碎 · 全屏震动!', '#38BDF8', true);
    } else if (hit.isLowHpSnipe) {
      sim.trauma = Math.min(1, sim.trauma + 0.4);
      spawnDmg(bx, by - 44, `抢尾刀 ×3.2 · ${formatBigNumber(hit.damage)}!`, '#38BDF8', true);
    } else if (hit.isArmorShred) {
      sim.trauma = Math.min(1, sim.trauma + 0.35);
      spawnDmg(bx, by - 36, `物理超度 ${formatBigNumber(hit.damage)}!`, '#FB7185', true);
    } else if (hit.isCrit) {
      sim.trauma = Math.min(1, sim.trauma + 0.25);
      spawnDmg(bx, by - 28, `暴击 ${formatBigNumber(hit.damage)}!`, '#FDE047', true);
    } else {
      spawnDmg(bx, by - 16, formatBigNumber(hit.damage), '#F5EFE6', false);
    }

    if (isManualTap) {
      soundEngine.playStrike(hit.isCrit);
    }

    // Check Vault 10% coin shower threshold across all gold_vault archetype rooms
    if (b.archetype === 'gold_vault') {
      const hpPct = (sim.hp / b.maxHp) * 100;
      while (hpPct <= sim.lastCoinThreshold && sim.lastCoinThreshold > 0) {
        sim.lastCoinThreshold -= 10;
        spawnCoinShower(bx, by - 20, Math.round(b.rewardGold * 0.04));
        soundEngine.playCoinPickup();
      }
    }

    if (sim.hp <= 0 && !sim.defeated) {
      sim.defeated = true;
      sim.koTimer = 0.55;
      sim.trauma = 0.9;
      soundEngine.playEvolution();
    }
  };

  // Pointer interaction on canvas: collect coins, smash weakpoints, or manual heavy swing!
  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (pausedRef.current || simRef.current.defeated) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const sim = simRef.current;

    // 1. Check clickable coins first (generous thumb tap radius on mobile!)
    const isMobile = rect.width < 520;
    const coinTapRadius = isMobile ? 44 : 34;
    let collectedCoin = false;
    for (let i = 0; i < COIN_POOL_SIZE; i++) {
      const c = sim.coins[i];
      if (!c.active) continue;
      const dist = Math.hypot(c.x - x, c.y - y);
      if (dist <= coinTapRadius) {
        c.active = false;
        sim.bonusCoinsCollected += c.value;
        soundEngine.playCoinPickup();
        cbCoinRef.current(c.value);
        spawnDmg(c.x, c.y - 12, `+${formatBigNumber(c.value)} 金币`, '#FBBF24', false);
        collectedCoin = true;
      }
    }
    if (collectedCoin) return;

    // 2. Check clickable weakpoints (Truck tire / Signal tower antennas)
    const bx = isMobile ? rect.width * 0.62 : rect.width * 0.68;
    const by = isMobile ? rect.height * 0.44 : rect.height * 0.52;
    const bossSize = isMobile
      ? Math.min(rect.width * 0.54, rect.height * 0.38, 230)
      : Math.min(rect.width * 0.38, rect.height * 0.58, 280);
    const wpTapRadius = isMobile ? 46 : 36;
    for (let i = 0; i < sim.weakpoints.length; i++) {
      const wp = sim.weakpoints[i];
      if (wp.hp <= 0) continue;
      const wx = bx + wp.rx * bossSize * 0.5;
      const wy = by + wp.ry * bossSize * 0.5;
      if (Math.hypot(wx - x, wy - y) <= wpTapRadius) {
        wp.hp -= 1;
        sim.bossHitFlash = 0.9;
        sim.trauma = 0.45;
        soundEngine.playStrike(true);
        spawnDmg(wx, wy - 18, wp.hp <= 0 ? `${wp.label}击碎!` : `弱点命中!`, '#38BDF8', true);

        if (sim.weakpoints.every((w) => w.hp <= 0)) {
          sim.weakpoints = [];
          sim.weakenedUntil = Date.now() + 10000;
          sim.weakenedOccurred = true;
          sim.lagWaveUntil = 0;
          sim.trauma = 0.85;
          sim.hitstop = 0.06;
          soundEngine.playBossBreak();
          spawnDmg(bx, by - 88, '全屏破防 · 伤害×2.5 + 双倍掉宝!', '#FDE047', true);
        }
        return;
      }
    }

    // 3. Otherwise execute manual weapon strike!
    executePlayerSwing(true);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = container.clientWidth || 640;
    let height = container.clientHeight || 440;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const nextW = Math.max(280, Math.floor(rect.width));
      const nextH = Math.max(260, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const bufW = Math.floor(nextW * dpr);
      const bufH = Math.floor(nextH * dpr);
      width = nextW;
      height = nextH;
      if (canvas.width !== bufW || canvas.height !== bufH) {
        canvas.width = bufW;
        canvas.height = bufH;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const onKeyDown = (e: KeyboardEvent) => {
      if (pausedRef.current || simRef.current.defeated) return;
      if (e.code === 'Space' && !e.repeat) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON') return;
        e.preventDefault();
        executePlayerSwing(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    let rafId = 0;
    let lastTs = performance.now();

    const frame = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      const sim = simRef.current;
      const b = bossDefRef.current;
      const st = stateRef.current;
      const ds = statsRef.current;
      const now = Date.now();

      if (!pausedRef.current) {
        sim.trauma = Math.max(0, sim.trauma - dt * 2.4);
        sim.bossHitFlash = Math.max(0, sim.bossHitFlash - dt * 6);

        if (sim.hitstop > 0) {
          sim.hitstop = Math.max(0, sim.hitstop - dt);
        } else {
          sim.timeSec += dt;

          // Trailing HP ghost bar smooth drain
          sim.ghostHp += (sim.hp - sim.ghostHp) * Math.min(1, dt * 4.5);

          // Rapid click stacks decay
          if (sim.rapidStacks > 0) {
            sim.rapidDecayTimer -= dt;
            if (sim.rapidDecayTimer <= 0) {
              sim.rapidStacks = Math.max(0, sim.rapidStacks - 2);
              sim.rapidDecayTimer = 0.25;
            }
          }

          // KO beat before triggering settlement modal
          if (sim.defeated) {
            if (sim.koTimer > 0) {
              sim.koTimer -= dt;
              if (sim.koTimer <= 0) {
                const entries = buildLeaderboard(sim, st.playerName, ds.visualLengthMeters, st.enhanceLevel);
                const rankIdx = entries.findIndex((e) => e.isPlayer);
                const summary = computeBossSettlement(
                  st,
                  b.id,
                  rankIdx >= 0 ? rankIdx + 1 : entries.length,
                  sim.playerDamage,
                  sim.lastHitByPlayer,
                  sim.weakenedOccurred,
                  sim.bonusCoinsCollected,
                  now
                );
                cbDefeatedRef.current(summary);
              }
            }
          } else {
            // Player automatic swing cadence
            const isBurst = burstRef.current > now;
            const isLagged = sim.lagWaveUntil > now;
            const swingCd =
              ds.attackIntervalSec * (isBurst ? 0.22 : 1) * (isLagged ? 1.5 : 1);
            sim.playerSwingTimer += dt;
            if (sim.playerSwingTimer >= swingCd) {
              sim.playerSwingTimer = 0;
              executePlayerSwing(false);
            }

            // Boss signature mechanics cadence (matched by archetype so all 8 rooms have full mechanics!)
            sim.mechanicTimer -= dt;
            if (sim.mechanicTimer <= 0 && sim.weakpoints.length === 0) {
              if (b.archetype === 'truck_king') {
                soundEngine.playBossHorn();
                sim.weakpoints = [
                  { id: 1, rx: -0.32, ry: 0.42, hp: 3, maxHp: 3, label: '前巨轮' },
                  { id: 2, rx: 0.35, ry: 0.42, hp: 3, maxHp: 3, label: '后巨轮' },
                ];
                sim.mechanicTimer = 18;
              } else if (b.archetype === 'signal_tower') {
                soundEngine.playBossHorn();
                sim.lagWaveUntil = now + 10000;
                sim.weakpoints = [
                  { id: 1, rx: -0.42, ry: -0.62, hp: 2, maxHp: 2, label: '左天线' },
                  { id: 2, rx: 0, ry: -0.74, hp: 2, maxHp: 2, label: '中天线' },
                  { id: 3, rx: 0.42, ry: -0.62, hp: 2, maxHp: 2, label: '右天线' },
                ];
                sim.mechanicTimer = 22;
              } else if (b.archetype === 'space_drill' && sim.shield <= 0) {
                sim.shield = Math.round(b.maxShield * 0.45);
                soundEngine.playBossHorn();
                sim.mechanicTimer = 24;
              } else {
                sim.mechanicTimer = 15;
              }
            }

            // Simulated lightweight online peers dealing scaled damage every 0.45s
            sim.peerTickTimer += dt;
            if (sim.peerTickTimer >= 0.45) {
              sim.peerTickTimer = 0;
              // Scale peer DPS around the Boss room tier so fights stay exciting & competitive
              const roomScale = Math.max(0.35, b.maxHp / 180000);
              let top3TickTotal = 0;
              SIMULATED_PEERS.forEach((p, idx) => {
                const tickDmg = Math.round(
                  p.baseDps * 0.16 * roomScale * (0.75 + Math.random() * 0.5)
                );
                sim.peerDamages.set(p.id, (sim.peerDamages.get(p.id) ?? 0) + tickDmg);
                sim.peerSwingAngles.set(p.id, 1);
                if (idx < 3) top3TickTotal += tickDmg;

                // Apply peer damage cleanly (leave small last-hit window for player excitement if near 0)
                if (sim.shield > 0) {
                  sim.shield = Math.max(0, sim.shield - Math.round(tickDmg * 0.5));
                } else {
                  const nextHp = sim.hp - Math.round(tickDmg * 0.55);
                  if (nextHp <= 0 && !sim.defeated) {
                    sim.hp = 0;
                    sim.lastHitByPlayer = false;
                    sim.defeated = true;
                    sim.koTimer = 0.55;
                    soundEngine.playEvolution();
                  } else {
                    sim.hp = Math.max(0, nextHp);
                  }
                }
              });

              // 【蹭饭之王】 Affix: siphon bonus splash dividend from top 3 peers!
              if (ds.peerSiphonRate > 0 && top3TickTotal > 0 && !sim.defeated) {
                const dividend = Math.max(10, Math.round(top3TickTotal * ds.peerSiphonRate * 4));
                sim.playerDamage += dividend;
                spawnDmg(width * 0.36, height * 0.44, `蹭饭分红 +${formatBigNumber(dividend)}`, '#C084FC', false);
              }
            }

            // Check 5% low-HP rush button
            const hpPct = (sim.hp / b.maxHp) * 100;
            if (hpPct <= 12 && hpPct > 0) {
              setShowLastHitRush(true);
            }
          }

          // Smooth swing return animations
          sim.playerSwingAnim = Math.max(0, sim.playerSwingAnim - dt * 5.2);
          sim.peerSwingAngles.forEach((val, key) => {
            sim.peerSwingAngles.set(key, Math.max(0, val - dt * 4.5));
          });

          // Update coins physics
          const floorY = height * 0.84;
          for (let i = 0; i < COIN_POOL_SIZE; i++) {
            const c = sim.coins[i];
            if (!c.active) continue;
            c.life -= dt;
            if (c.life <= 0) {
              c.active = false;
              continue;
            }
            c.vy += 520 * dt;
            c.x += c.vx * dt;
            c.y += c.vy * dt;
            if (c.y > floorY) {
              c.y = floorY;
              c.vy *= -0.52;
              c.vx *= 0.82;
            }
            c.x = Math.max(30, Math.min(width - 30, c.x));
          }

          // Update floating damage texts
          for (let i = 0; i < DMG_POOL_SIZE; i++) {
            const d = sim.dmgPool[i];
            if (!d.active) continue;
            d.life += dt;
            if (d.life >= d.maxLife) {
              d.active = false;
              continue;
            }
            d.y += d.vy * dt;
            d.vy *= 0.95;
          }

          // Sync Top-10 leaderboard to sidebar at ~1.5Hz (low-frequency state sync, zero 60Hz setState!)
          sim.leaderboardSyncTimer += dt;
          if (sim.leaderboardSyncTimer >= 0.7) {
            sim.leaderboardSyncTimer = 0;
            const entries = buildLeaderboard(sim, st.playerName, ds.visualLengthMeters, st.enhanceLevel);
            cbLeaderboardRef.current(entries, sim.rapidStacks);
          }
        }
      }

      // Update DOM HP/Shield bars only when values meaningfully change (zero redundant DOM writes)
      const hpFrac = Math.max(0, Math.min(1, sim.hp / b.maxHp));
      const ghostFrac = Math.max(0, Math.min(1, sim.ghostHp / b.maxHp));
      const hpTransform = `scaleX(${hpFrac.toFixed(3)})`;
      const ghostTransform = `scaleX(${ghostFrac.toFixed(3)})`;
      if (hpBarRef.current && hpBarRef.current.style.transform !== hpTransform) {
        hpBarRef.current.style.transform = hpTransform;
      }
      if (hpGhostRef.current && hpGhostRef.current.style.transform !== ghostTransform) {
        hpGhostRef.current.style.transform = ghostTransform;
      }
      if (shieldBarRef.current) {
        const sFrac = b.maxShield > 0 ? Math.max(0, Math.min(1, sim.shield / b.maxShield)) : 0;
        const sTransform = `scaleX(${sFrac.toFixed(3)})`;
        if (shieldBarRef.current.style.transform !== sTransform) {
          shieldBarRef.current.style.transform = sTransform;
        }
      }
      if (hpTextRef.current) {
        const nextHpText = `${formatBigNumber(sim.hp)} / ${formatBigNumber(b.maxHp)} (${(hpFrac * 100).toFixed(1)}%)`;
        if (hpTextRef.current.textContent !== nextHpText) {
          hpTextRef.current.textContent = nextHpText;
        }
      }
      if (statusBannerRef.current) {
        let nextBanner = '';
        if (sim.weakenedUntil > now) {
          nextBanner = `破防虚弱中 · 全员伤害×2.5 + 双倍掉宝 (${Math.ceil((sim.weakenedUntil - now) / 1000)}s)`;
        } else if (sim.lagWaveUntil > now) {
          nextBanner = '460ms 卡顿波干扰中 · 快点碎头顶三根天线!';
        } else if (sim.weakpoints.length > 0) {
          nextBanner = '弱点暴露 · 点击 Boss 身上的高亮靶环击碎!';
        }
        if (nextBanner) {
          if (statusBannerRef.current.textContent !== nextBanner) {
            statusBannerRef.current.textContent = nextBanner;
          }
          if (statusBannerRef.current.style.opacity !== '1') {
            statusBannerRef.current.style.opacity = '1';
          }
        } else if (statusBannerRef.current.style.opacity !== '0') {
          statusBannerRef.current.style.opacity = '0';
        }
      }

      // === RENDER ARENA ===
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#141210';
      ctx.fillRect(0, 0, width, height);

      // Subtle arena radial spotlight behind Boss (portrait-tuned on narrow mobile!)
      const isMobile = width < 520;
      const bx = isMobile ? width * 0.62 : width * 0.68;
      const by = isMobile ? height * 0.44 : height * 0.52;
      const spot = ctx.createRadialGradient(bx, by, 24, bx, by, Math.max(width, height) * 0.52);
      spot.addColorStop(0, `${b.accentColor}26`);
      spot.addColorStop(0.55, '#1A1613');
      spot.addColorStop(1, '#141210');
      ctx.fillStyle = spot;
      ctx.fillRect(0, 0, width, height);

      const shakeMag = sim.trauma * sim.trauma * 14;
      ctx.save();
      ctx.translate((Math.random() - 0.5) * 2 * shakeMag, (Math.random() - 0.5) * 2 * shakeMag);

      // Arena industrial floor line
      const floorY = height * 0.85;
      ctx.fillStyle = '#1C1814';
      ctx.fillRect(0, floorY, width, height - floorY);
      ctx.strokeStyle = '#383028';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, floorY);
      ctx.lineTo(width, floorY);
      ctx.stroke();

      // 1. Draw Boss Comic Sprite with seamless charcoal blend
      const bossSize = isMobile
        ? Math.min(width * 0.54, height * 0.38, 230)
        : Math.min(width * 0.4, height * 0.58, 285);
      const bobY = sim.defeated ? (0.55 - sim.koTimer) * 70 : Math.sin(sim.timeSec * 3.2) * 6;
      const koTilt = sim.defeated ? (0.55 - sim.koTimer) * 0.65 : 0;

      ctx.save();
      ctx.translate(bx, by + bobY);
      ctx.rotate(koTilt);
      if (sim.defeated) {
        ctx.globalAlpha = Math.max(0.15, sim.koTimer / 0.55);
      }

      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.beginPath();
      ctx.ellipse(0, bossSize * 0.46, bossSize * 0.42, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      const img = bossImgRef.current;
      if (img && img.complete && img.naturalWidth > 0) {
        // Clip into soft rounded frame so #141210 edges merge invisibly
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, bossSize * 0.52, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(img, -bossSize * 0.52, -bossSize * 0.52, bossSize * 1.04, bossSize * 1.04);
        ctx.restore();
      } else {
        ctx.fillStyle = '#2A241E';
        ctx.strokeStyle = b.accentColor;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, bossSize * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Shield bubble overlay if Boss has active shield
      if (sim.shield > 0) {
        ctx.strokeStyle = '#38BDF8';
        ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, bossSize * 0.51, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // White/Gold emissive impact flash on Boss (NEVER full-screen red!)
      if (sim.bossHitFlash > 0.05) {
        ctx.fillStyle = `rgba(254, 249, 195, ${sim.bossHitFlash * 0.42})`;
        ctx.beginPath();
        ctx.arc(0, 0, bossSize * 0.46, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      // 2. Clickable Boss Weakpoints (glowing target rings)
      for (const wp of sim.weakpoints) {
        if (wp.hp <= 0) continue;
        const wx = bx + wp.rx * bossSize * 0.5;
        const wy = by + wp.ry * bossSize * 0.5;
        const pulse = 1 + Math.sin(sim.timeSec * 12) * 0.14;
        ctx.save();
        ctx.strokeStyle = '#FDE047';
        ctx.fillStyle = 'rgba(245, 158, 11, 0.25)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(wx, wy, 24 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '900 11px "Noto Sans SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`点碎(${wp.hp})`, wx, wy);
        ctx.restore();
      }

      // 3. Online Peers (show 3 cleanest contrast peers on narrow phones, 5 on desktop)
      if (!st.hideOtherEffects) {
        const visiblePeers = SIMULATED_PEERS.slice(0, isMobile ? 3 : 5);
        visiblePeers.forEach((peer, idx) => {
          const px = isMobile ? width * (0.12 + idx * 0.14) : width * (0.1 + (idx % 3) * 0.11);
          const py = isMobile
            ? floorY - 56 - (idx % 2) * 22
            : floorY - 12 - (idx >= 3 ? 44 : 0);
          const swing = sim.peerSwingAngles.get(peer.id) ?? 0;
          const peerTierDef = WEAPON_TIERS[peer.weaponTier - 1] ?? WEAPON_TIERS[0];
          const weaponPx = Math.min(isMobile ? 120 : 180, 22 + Math.pow(peer.lengthMeters, 0.56) * (isMobile ? 14 : 19));

          ctx.save();
          ctx.translate(px, py);
          ctx.globalAlpha = 0.85;

          // Peer comic silhouette
          ctx.fillStyle = peer.isNewbie ? '#64748B' : '#44403C';
          ctx.strokeStyle = '#0D0B09';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, -34, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.roundRect(-9, -24, 18, 24, 5);
          ctx.fill();
          ctx.stroke();

          // Peer's weapon swinging right toward the Boss
          ctx.save();
          ctx.translate(8, -14);
          ctx.rotate(0.45 + swing * 0.95);
          drawWeaponComic(ctx, {
            styleKey: peerTierDef.variants[0].styleKey,
            bladePxLength: weaponPx,
            bladePxWidth: Math.min(24, 12 + peer.weaponTier * 1.8),
            enhanceLevel: peer.enhanceLevel,
            isBrokenBlade: false,
            hasRainbowSkin: peer.enhanceLevel >= 19,
            timeSec: sim.timeSec,
            hitGlow: swing * 0.5,
          });
          ctx.restore();

          // Peer nameplate
          ctx.fillStyle = peer.isNewbie ? '#94A3B8' : '#E7E5E4';
          ctx.font = '700 10px "Noto Sans SC", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`${peer.name} (${formatMeters(peer.lengthMeters)})`, 0, 14);
          ctx.restore();
        });
      }

      // 4. Player Blacksmith & HERO Elongated Weapon in foreground left-center!
      const heroX = width * 0.28;
      const heroY = floorY - 6;
      const heroWeaponPx = Math.min(width * 0.52, 46 + Math.pow(ds.visualLengthMeters, 0.62) * 32);
      const variant = ds.currentTierDef.variants[st.weaponVariantIndex] ?? ds.currentTierDef.variants[0];

      ctx.save();
      ctx.translate(heroX, heroY);

      // Dual-wield off-hand weapon swinging in a counter-arc behind the hero!
      if (st.dualWieldUnlocked && ds.offhandStyleKey) {
        ctx.save();
        ctx.translate(-8, -24);
        ctx.rotate(-0.18 + sim.playerSwingAnim * 1.48);
        drawWeaponComic(ctx, {
          styleKey: ds.offhandStyleKey,
          bladePxLength: heroWeaponPx * 0.72,
          bladePxWidth: Math.min(28, 13 + st.offhandTier * 2.1),
          enhanceLevel: Math.max(0, Math.floor(st.enhanceLevel * 0.75)),
          isBrokenBlade: false,
          hasRainbowSkin: st.hasRainbowSkin,
          timeSec: sim.timeSec + 0.5,
          hitGlow: sim.playerSwingAnim * 0.65,
        });
        ctx.restore();
      }

      // Player comic body
      ctx.fillStyle = '#F59E0B';
      ctx.strokeStyle = '#0D0B09';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -44, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#292524';
      ctx.beginPath();
      ctx.roundRect(-13, -31, 26, 31, 6);
      ctx.fill();
      ctx.stroke();

      // Player main-hand weapon sweeping across toward the Boss!
      ctx.save();
      ctx.translate(10, -20);
      ctx.rotate(0.32 + sim.playerSwingAnim * 1.15);
      drawWeaponComic(ctx, {
        styleKey: variant.styleKey,
        bladePxLength: heroWeaponPx,
        bladePxWidth: Math.min(36, 17 + st.weaponTier * 2.6),
        enhanceLevel: st.enhanceLevel,
        isBrokenBlade: ds.isBrokenBladeActive,
        hasRainbowSkin: st.hasRainbowSkin,
        timeSec: sim.timeSec,
        hitGlow: sim.playerSwingAnim * 0.85,
      });
      ctx.restore();

      // Player label
      ctx.fillStyle = '#FDE047';
      ctx.font = '900 12px "Noto Sans SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        `${st.dualWieldUnlocked ? '双持·我' : '我'} · ${formatMeters(ds.visualLengthMeters)}`,
        0,
        16
      );
      ctx.restore();

      // 5. Clickable Gold Coin Shower (吞金兽)
      for (let i = 0; i < COIN_POOL_SIZE; i++) {
        const c = sim.coins[i];
        if (!c.active) continue;
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.fillStyle = '#FBBF24';
        ctx.strokeStyle = '#0D0B09';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#78350F';
        ctx.font = '900 12px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('¥', 0, 1);
        ctx.restore();
      }

      // 6. Pooled Damage Popups
      for (let i = 0; i < DMG_POOL_SIZE; i++) {
        const d = sim.dmgPool[i];
        if (!d.active) continue;
        const alpha = 1 - Math.pow(d.life / d.maxLife, 1.8);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = d.big
          ? '900 21px "Noto Sans SC", sans-serif'
          : '700 14px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#0D0B09';
        ctx.lineWidth = 4;
        ctx.strokeText(d.text, d.x, d.y);
        ctx.fillStyle = d.color;
        ctx.fillText(d.text, d.x, d.y);
        ctx.restore();
      }

      ctx.restore();
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      data-testid="boss-arena-container"
      className="relative flex-1 min-h-0 w-full h-full overflow-hidden select-none"
    >
      <canvas
        ref={canvasRef}
        data-testid="boss-arena-canvas"
        onPointerDown={handleCanvasPointerDown}
        className="absolute inset-0 block w-full h-full cursor-crosshair touch-none"
      />

      {/* Top Boss Health & Shield Header (World-Matched Industrial Gauge) */}
      <div className="pointer-events-none absolute top-3 left-4 right-4 flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-2 min-w-0">
            <span className="text-lg md:text-xl font-black text-[#F5EFE6] truncate hud-stroke">
              {bossDef.name}
            </span>
            <span className="text-xs font-semibold text-amber-300 whitespace-nowrap shrink-0 hud-stroke-sm">
              {bossDef.roomLabel}
            </span>
            {bossDef.isCarnivalFeatured && stats.isCarnivalActive && (
              <span className="text-xs font-black text-sky-300 whitespace-nowrap shrink-0 hud-stroke-sm">
                · 百吨王狂欢双倍爆率 ×2
              </span>
            )}
          </div>
          <span ref={hpTextRef} className="font-num text-xs md:text-sm font-bold text-stone-200 whitespace-nowrap shrink-0 hud-stroke-sm">
            {formatBigNumber(bossDef.maxHp)} / {formatBigNumber(bossDef.maxHp)} (100%)
          </span>
        </div>

        {/* Continuous HP Bar with Trailing Ghost Drain Bar */}
        <div className="relative w-full h-5 rounded bg-[#110E0C] border-2 border-[#4B3F35] overflow-hidden shadow-[0_3px_0_#0A0907]">
          <div
            ref={hpGhostRef}
            className="absolute inset-0 origin-left bg-amber-200/75"
            style={{ transform: 'scaleX(1)' }}
          />
          <div
            ref={hpBarRef}
            className="absolute inset-0 origin-left"
            style={{
              transform: 'scaleX(1)',
              background: 'linear-gradient(90deg, #D97706 0%, #F59E0B 60%, #FBBF24 100%)',
            }}
          />
          {bossDef.maxShield > 0 && (
            <div
              ref={shieldBarRef}
              className="absolute bottom-0 left-0 right-0 h-1.5 origin-left bg-sky-400"
              style={{ transform: 'scaleX(1)' }}
            />
          )}
        </div>

        {/* Mechanic Alert Strip */}
        <div
          ref={statusBannerRef}
          className="self-center px-3 py-1 rounded bg-[#1E1915] border border-amber-400/70 text-xs font-bold text-amber-300 transition-opacity duration-150"
          style={{ opacity: 0 }}
        />
      </div>

      {/* Low-HP 5% Last-Hit Rush Prompt (抢首破狂暴加速) */}
      {showLastHitRush && burstActiveUntil <= Date.now() && (
        <div className="absolute bottom-14 left-1/2 -translate-x-1/2 z-10">
          <button
            type="button"
            onClick={onTriggerBurstOffer}
            className="forge-btn px-4 py-2 rounded-md bg-amber-500 hover:bg-amber-400 text-[#141210] font-black text-sm whitespace-nowrap cursor-pointer"
          >
            Boss 残血！免费开 10 秒 5 倍攻速抢首破
          </button>
        </div>
      )}

      {/* Bottom Interactive Hint */}
      <div className="pointer-events-none absolute bottom-2.5 left-3 right-3 md:bottom-3 md:left-4 md:right-4 flex items-center justify-between gap-2 text-[11px] md:text-xs text-stone-300 hud-stroke-sm">
        <span className="truncate">
          <span className="sm:hidden">狂点屏幕加速挥砍 · 点金币与弱点</span>
          <span className="hidden sm:inline">狂点屏幕 / 按空格加速挥砍 · 点击金币与高亮弱点</span>
        </span>
        <span className="text-amber-300 font-bold whitespace-nowrap shrink-0">{bossDef.mechanicTitle}</span>
      </div>
    </div>
  );
};

function buildLeaderboard(
  sim: {
    playerDamage: number;
    peerDamages: Map<string, number>;
  },
  playerName: string,
  playerLength: number,
  playerEnhance: number
): DpsLeaderboardEntry[] {
  const list: DpsLeaderboardEntry[] = SIMULATED_PEERS.map((p) => ({
    id: p.id,
    name: p.name,
    damage: sim.peerDamages.get(p.id) ?? 0,
    isPlayer: false,
    weaponLength: p.lengthMeters,
    enhanceLevel: p.enhanceLevel,
  }));
  list.push({
    id: 'player',
    name: playerName,
    damage: sim.playerDamage,
    isPlayer: true,
    weaponLength: playerLength,
    enhanceLevel: playerEnhance,
  });
  list.sort((a, b) => b.damage - a.damage);
  return list.slice(0, 10);
}
