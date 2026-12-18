import React, { useEffect, useRef } from 'react';
import { formatBigNumber, formatMeters } from '../game/bigNumber';
import { DerivedStats, GameSaveState } from '../game/engine';
import { drawWeaponComic } from '../game/weaponRenderer';

interface SparkParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface FloatPopup {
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

export interface ForgeVisualEvent {
  id: number;
  type: 'strike' | 'crit' | 'enhance_win' | 'enhance_fail' | 'evolve';
  label?: string;
}

interface ForgeCanvasProps {
  state: GameSaveState;
  stats: DerivedStats;
  paused: boolean;
  visualEvent: ForgeVisualEvent | null;
  onForgeStrike: (inSweetSpot: boolean) => void;
}

const SPARK_POOL_SIZE = 140;
const POPUP_POOL_SIZE = 28;

// Sweet spot zone on the 0..1 furnace temperature gauge
const SWEET_START = 0.64;
const SWEET_END = 0.84;

export const ForgeCanvas: React.FC<ForgeCanvasProps> = ({
  state,
  stats,
  paused,
  visualEvent,
  onForgeStrike,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Store latest props in refs so the 60Hz loop never tears down on React state changes
  const stateRef = useRef(state);
  const statsRef = useRef(stats);
  const pausedRef = useRef(paused);
  const strikeCbRef = useRef(onForgeStrike);
  stateRef.current = state;
  statsRef.current = stats;
  pausedRef.current = paused;
  strikeCbRef.current = onForgeStrike;

  // Imperative simulation state
  const simRef = useRef({
    timeSec: 0,
    tempPos: 0.25,
    tempDir: 1,
    hammerAngle: -0.65,
    hammerVel: 0,
    hammerSwingPhase: 0, // 0 idle, >0 swinging
    anvilSquash: 0,
    hitGlow: 0,
    trauma: 0,
    hitstop: 0,
    cameraZoom: 1,
    holding: false,
    holdCooldown: 0,
    autoCooldown: 0,
    goldenFlash: 0,
    sweetStreak: 0,
    streakFade: 0,
    lastEventId: 0,
    sparkCursor: 0,
    popupCursor: 0,
    sparks: Array.from({ length: SPARK_POOL_SIZE }, (): SparkParticle => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.5,
      size: 3,
      color: '#FBBF24',
    })),
    popups: Array.from({ length: POPUP_POOL_SIZE }, (): FloatPopup => ({
      active: false,
      x: 0,
      y: 0,
      vy: -60,
      life: 0,
      maxLife: 0.9,
      text: '',
      color: '#FEF08A',
      big: false,
    })),
  });

  const spawnSparks = (cx: number, cy: number, count: number, palette: string[], speedScale = 1) => {
    const sim = simRef.current;
    for (let i = 0; i < count; i++) {
      const p = sim.sparks[sim.sparkCursor];
      sim.sparkCursor = (sim.sparkCursor + 1) % SPARK_POOL_SIZE;
      const angle = -Math.PI * (0.1 + Math.random() * 0.8);
      const speed = (110 + Math.random() * 290) * speedScale;
      p.active = true;
      p.x = cx + (Math.random() - 0.5) * 34;
      p.y = cy + (Math.random() - 0.5) * 14;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed - 40;
      p.life = 0;
      p.maxLife = 0.35 + Math.random() * 0.45;
      p.size = 2.2 + Math.random() * 3.8;
      p.color = palette[Math.floor(Math.random() * palette.length)];
    }
  };

  const spawnPopup = (x: number, y: number, text: string, color: string, big = false) => {
    const sim = simRef.current;
    const pop = sim.popups[sim.popupCursor];
    sim.popupCursor = (sim.popupCursor + 1) % POPUP_POOL_SIZE;
    pop.active = true;
    pop.x = x + (Math.random() - 0.5) * 44;
    pop.y = y;
    pop.vy = big ? -95 : -68;
    pop.life = 0;
    pop.maxLife = big ? 1.15 : 0.8;
    pop.text = text;
    pop.color = color;
    pop.big = big;
  };

  const triggerManualStrike = (isAuto = false) => {
    if (pausedRef.current) return;
    const sim = simRef.current;
    const inSweet = sim.tempPos >= SWEET_START && sim.tempPos <= SWEET_END;
    const isOverdrive = statsRef.current.isOverdriveActive;
    const isCrit = inSweet || isOverdrive;

    if (isCrit) {
      sim.sweetStreak = Math.min(99, sim.sweetStreak + 1);
      sim.streakFade = 2.8;
    } else if (!isAuto) {
      sim.sweetStreak = 0;
      sim.streakFade = 0;
    }

    sim.hammerSwingPhase = 1;
    sim.hammerAngle = 0.32;
    sim.anvilSquash = isCrit ? 1.0 : 0.55;
    sim.hitGlow = isCrit ? 1.0 : 0.45;
    sim.trauma = Math.min(1, sim.trauma + (isCrit ? 0.55 : 0.2));
    if (isCrit) {
      sim.hitstop = 0.045;
    }

    const canvas = canvasRef.current;
    const w = canvas ? canvas.clientWidth : 600;
    const h = canvas ? canvas.clientHeight : 500;
    const impactX = w * 0.52;
    const impactY = h * 0.68;

    const sparkCount = isCrit ? Math.min(44, 24 + sim.sweetStreak * 3) : 10;
    spawnSparks(
      impactX,
      impactY,
      sparkCount,
      isCrit ? ['#FFFFFF', '#FEF08A', '#F59E0B', '#FB923C'] : ['#FDE68A', '#F59E0B', '#D97706'],
      isCrit ? 1.35 : 0.9
    );

    if (isCrit) {
      const label =
        sim.sweetStreak >= 2
          ? `白炽连击 ×${sim.sweetStreak} · 暴击×5!`
          : '白炽暴击锻造 ×5!';
      spawnPopup(impactX, impactY - 56, label, '#FEF08A', true);
    } else {
      spawnPopup(impactX, impactY - 40, '+1 锻造 · 变长!', '#F5EFE6', false);
    }

    strikeCbRef.current(inSweet);
  };

  // React to external visual events (enhancement success/blowup, evolution)
  useEffect(() => {
    if (!visualEvent || visualEvent.id === simRef.current.lastEventId) return;
    simRef.current.lastEventId = visualEvent.id;
    const sim = simRef.current;
    const canvas = canvasRef.current;
    const w = canvas ? canvas.clientWidth : 600;
    const h = canvas ? canvas.clientHeight : 500;
    const cx = w * 0.52;
    const cy = h * 0.6;

    if (visualEvent.type === 'enhance_win' || visualEvent.type === 'evolve') {
      sim.goldenFlash = 0.9;
      sim.trauma = 0.7;
      sim.hitstop = 0.05;
      spawnSparks(cx, cy, 42, ['#FFFFFF', '#FEF08A', '#FBBF24', '#38BDF8'], 1.6);
      if (visualEvent.label) {
        spawnPopup(cx, cy - 80, visualEvent.label, '#FDE047', true);
      }
    } else if (visualEvent.type === 'enhance_fail') {
      // Comedic smoky puff & metallic debris (NO red screen flash!)
      sim.trauma = 0.6;
      spawnSparks(cx, cy, 24, ['#94A3B8', '#CBD5E1', '#F59E0B', '#64748B'], 1.1);
      if (visualEvent.label) {
        spawnPopup(cx, cy - 75, visualEvent.label, '#E2E8F0', true);
      }
    }
  }, [visualEvent]);

  // Mount canvas loop once
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = container.clientWidth || 640;
    let height = container.clientHeight || 520;
    const resize = () => {
      const rect = container.getBoundingClientRect();
      const nextW = Math.max(280, Math.floor(rect.width));
      const nextH = Math.max(280, Math.floor(rect.height));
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
      if (pausedRef.current) return;
      if (e.code === 'Space' && !e.repeat) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON') return;
        e.preventDefault();
        triggerManualStrike();
      }
    };
    const onBlur = () => {
      simRef.current.holding = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('blur', onBlur);

    let rafId = 0;
    let lastTs = performance.now();

    const drawFrame = (ts: number) => {
      const rawDt = (ts - lastTs) / 1000;
      lastTs = ts;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      const sim = simRef.current;
      const st = stateRef.current;
      const ds = statsRef.current;

      if (!pausedRef.current) {
        // Real-time decay for shake & flash even during hitstop
        sim.trauma = Math.max(0, sim.trauma - dt * 2.2);
        sim.goldenFlash = Math.max(0, sim.goldenFlash - dt * 1.9);

        if (sim.hitstop > 0) {
          sim.hitstop = Math.max(0, sim.hitstop - dt);
        } else {
          sim.timeSec += dt;

          // Oscillate furnace temperature sweet-spot cursor smoothly
          const speed = ds.isOverdriveActive ? 1.55 : 0.92 + Math.min(0.45, st.weaponTier * 0.06);
          sim.tempPos += sim.tempDir * speed * dt;
          if (sim.tempPos >= 0.98) {
            sim.tempPos = 0.98;
            sim.tempDir = -1;
          } else if (sim.tempPos <= 0.02) {
            sim.tempPos = 0.02;
            sim.tempDir = 1;
          }

          // Sweet-spot temperature needle is rendered directly on canvas at 60Hz (zero DOM churn)

          // Decay sweet-spot streak banner gracefully
          if (sim.streakFade > 0) {
            sim.streakFade = Math.max(0, sim.streakFade - dt);
          }

          // Hold-to-forge repeat
          if (sim.holding) {
            sim.holdCooldown -= dt;
            if (sim.holdCooldown <= 0) {
              sim.holdCooldown = st.hasAdFreeCard ? 0.14 : 0.2;
              triggerManualStrike(false);
            }
          }

          // Auto-forge assembly line or Overdrive automatic strikes!
          const autoActive = (st.hasAutoForgeLine && st.autoForgeEnabled) || ds.isOverdriveActive || ds.isFusionActive;
          if (autoActive) {
            sim.autoCooldown -= dt;
            const inSweet = sim.tempPos >= SWEET_START && sim.tempPos <= SWEET_END;
            const wantsSweet = st.hasAutoForgeLine && !ds.isOverdriveActive;
            if (sim.autoCooldown <= 0 && (!wantsSweet || inSweet || sim.autoCooldown < -0.65)) {
              sim.autoCooldown = ds.isOverdriveActive ? 0.17 : ds.isFusionActive ? 0.22 : 0.42;
              triggerManualStrike(true);
            }
          }

          // Hammer return spring
          sim.hammerAngle += (-0.68 - sim.hammerAngle) * Math.min(1, dt * 13);
          sim.anvilSquash += (0 - sim.anvilSquash) * Math.min(1, dt * 14);
          sim.hitGlow = Math.max(0, sim.hitGlow - dt * 2.8);

          // Update pooled sparks
          for (let i = 0; i < SPARK_POOL_SIZE; i++) {
            const p = sim.sparks[i];
            if (!p.active) continue;
            p.life += dt;
            if (p.life >= p.maxLife) {
              p.active = false;
              continue;
            }
            p.vy += 580 * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
          }

          // Update pooled popups
          for (let i = 0; i < POPUP_POOL_SIZE; i++) {
            const pop = sim.popups[i];
            if (!pop.active) continue;
            pop.life += dt;
            if (pop.life >= pop.maxLife) {
              pop.active = false;
              continue;
            }
            pop.y += pop.vy * dt;
            pop.vy *= 0.96;
          }
        }
      }

      // Compute dynamic camera zoom based on weapon length!
      // Small weapon (< 1.5m) -> close workshop view; > 4m -> punches roof; > 15m -> skyline/cosmos zoom out!
      const lenM = ds.visualLengthMeters;
      const targetZoom =
        lenM <= 1.2
          ? 1.0
          : lenM <= 5
            ? 1.0 - ((lenM - 1.2) / 3.8) * 0.25
            : lenM <= 20
              ? 0.75 - ((lenM - 5) / 15) * 0.28
              : Math.max(0.36, 0.47 - Math.min(0.11, ((lenM - 20) / 50) * 0.11));
      sim.cameraZoom += (targetZoom - sim.cameraZoom) * Math.min(1, dt * 4);

      // Render scene
      ctx.clearRect(0, 0, width, height);

      // Background evolves from smoky forge interior -> punctured roof -> starry Dyson skyline!
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      if (lenM >= 22) {
        bgGrad.addColorStop(0, '#0B0E1A');
        bgGrad.addColorStop(0.5, '#171419');
        bgGrad.addColorStop(1, '#1E1612');
      } else if (lenM >= 4) {
        bgGrad.addColorStop(0, '#13161E');
        bgGrad.addColorStop(0.45, '#1A1614');
        bgGrad.addColorStop(1, '#241B15');
      } else {
        bgGrad.addColorStop(0, '#141210');
        bgGrad.addColorStop(0.6, '#1E1814');
        bgGrad.addColorStop(1, '#291F18');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Stars when zoomed out past workshop roof
      if (lenM >= 6) {
        const starAlpha = Math.min(0.85, (lenM - 6) / 18);
        ctx.fillStyle = `rgba(254, 243, 199, ${starAlpha})`;
        for (let i = 0; i < 28; i++) {
          const sx = ((i * 193.7) % width);
          const sy = ((i * 71.3) % (height * 0.45));
          const r = (i % 3 === 0 ? 2 : 1.2);
          ctx.fillRect(sx, sy, r, r);
        }
      }

      // Camera shake offset (trauma^2)
      const shakeMag = sim.trauma * sim.trauma * 14;
      const shakeX = (Math.random() - 0.5) * 2 * shakeMag;
      const shakeY = (Math.random() - 0.5) * 2 * shakeMag;

      ctx.save();
      ctx.translate(shakeX, shakeY);

      const isMobile = width < 520;
      const isCompact = height < 460 || isMobile;
      const floorY = isMobile ? height * 0.77 : isCompact ? height * 0.77 : height * 0.83;
      const anvilX = isMobile ? width * 0.48 : width * 0.5;
      const anvilY = isMobile ? height * 0.69 : isCompact ? height * 0.65 : height * 0.72;
      const stageScale = isMobile ? 0.84 : isCompact ? 0.78 : 1.0;

      // Industrial rafters / hanging chains / broken roof & roaring furnace
      drawWorkshopRoofAndFurnace(ctx, width, height, floorY, st.weaponTier, lenM, sim.timeSec, isMobile);

      // Ground floor slab with forged iron floor plates
      ctx.fillStyle = '#181411';
      ctx.fillRect(0, floorY, width, height - floorY);
      ctx.strokeStyle = '#3A3028';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, floorY);
      ctx.lineTo(width, floorY);
      ctx.stroke();

      // Scale Ruler on left edge showing real weapon height vs 1.75m blacksmith reference (never overlaps title!)
      const rulerTopY = isMobile ? Math.max(96, height * 0.22) : Math.max(104, height * 0.2);
      drawScaleRuler(ctx, isMobile ? 14 : 22, anvilY - 14, rulerTopY, lenM);

      // Compute visual weapon dimensions before drawing off-hand rack and main-hand blade
      const maxVisualPx = Math.max(120, (anvilY - (isMobile ? 96 : 56)) * 0.9);
      const bladePxLength = Math.min(
        maxVisualPx,
        (isCompact ? 76 : 92) + Math.pow(lenM, 0.62) * (isCompact ? 42 : 52)
      );
      const bladePxWidth = Math.min(
        isCompact ? 44 : 56,
        (isCompact ? 24 : 28) + st.weaponTier * 3.0 + Math.min(10, lenM * 0.16)
      );

      // Off-Hand Dual-Wield Weapon Rack to the left-back of the anvil when unlocked!
      if (st.dualWieldUnlocked && ds.offhandStyleKey) {
        const rackX = isMobile ? Math.max(78, anvilX - 110) : Math.max(96, anvilX - 150 * stageScale);
        const rackY = floorY - 6;
        ctx.save();
        ctx.translate(rackX, rackY);

        // Industrial steel weapon rack stand
        ctx.fillStyle = '#2B241E';
        ctx.strokeStyle = '#0D0B09';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(-24 * stageScale, -16 * stageScale, 48 * stageScale, 16 * stageScale, 4);
        ctx.fill();
        ctx.stroke();

        // Off-hand blade mounted at a proud slight tilt
        ctx.save();
        ctx.translate(0, -14 * stageScale);
        ctx.rotate(-0.14);
        drawWeaponComic(ctx, {
          styleKey: ds.offhandStyleKey,
          bladePxLength: Math.min(maxVisualPx * 0.72, bladePxLength * 0.68),
          bladePxWidth: Math.max(16, bladePxWidth * 0.76),
          enhanceLevel: Math.max(0, Math.floor(st.enhanceLevel * 0.75)),
          isBrokenBlade: false,
          hasRainbowSkin: st.hasRainbowSkin,
          timeSec: sim.timeSec + 0.7,
          hitGlow: sim.hitGlow * 0.4,
        });
        ctx.restore();

        // Crisp rack plate caption
        ctx.font = '800 11px "Noto Sans SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#0D0B09';
        ctx.lineWidth = 3;
        const offLabel = `副手 · ${ds.offhandWeaponName ?? ''}`;
        ctx.strokeText(offLabel, 0, 14);
        ctx.fillStyle = '#38BDF8';
        ctx.fillText(offLabel, 0, 14);
        ctx.restore();
      }

      // Draw Weapon standing upright from the Anvil top — growing pixel by pixel!

      ctx.save();
      ctx.translate(anvilX, anvilY - 26 * stageScale + sim.anvilSquash * 6);
      const squashX = 1 + sim.anvilSquash * 0.1;
      const squashY = 1 - sim.anvilSquash * 0.06;
      ctx.scale(squashX, squashY);

      const variant = ds.currentTierDef.variants[st.weaponVariantIndex] ?? ds.currentTierDef.variants[0];
      drawWeaponComic(ctx, {
        styleKey: variant.styleKey,
        bladePxLength,
        bladePxWidth,
        enhanceLevel: st.enhanceLevel,
        isBrokenBlade: ds.isBrokenBladeActive,
        hasRainbowSkin: st.hasRainbowSkin,
        timeSec: sim.timeSec,
        hitGlow: sim.hitGlow,
      });
      ctx.restore();

      // Heavy Comic Iron Anvil at center-bottom (responsively scaled)
      drawAnvil(ctx, anvilX, anvilY, sim.anvilSquash, stageScale);

      // First-strike tactile prompt positioned clearly above the blade tip on mobile or below anvil on desktop
      if (st.forgeLevel === 0) {
        const bob = Math.sin(sim.timeSec * 5) * 3;
        const promptY = isCompact ? anvilY - bladePxLength - 32 : anvilY + 74;
        const promptText = isMobile ? '点按铁砧 敲第一锤!' : '点击铁砧 / 按空格 敲第一锤!';
        ctx.save();
        ctx.font = '900 14px "Noto Sans SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#0D0B09';
        ctx.lineWidth = 4;
        ctx.strokeText(promptText, anvilX, promptY + bob);
        ctx.fillStyle = '#FEF08A';
        ctx.fillText(promptText, anvilX, promptY + bob);
        ctx.restore();
      }

      // Forging Hammer swinging from the right side
      drawHammer(
        ctx,
        anvilX + 114 * stageScale,
        anvilY - 36 * stageScale,
        sim.hammerAngle,
        st.hasFirstTopup,
        ds.isFusionActive,
        sim.timeSec,
        stageScale
      );

      // Sweet-Spot Crit Streak Callout (top-right stage feedback)
      if (sim.sweetStreak >= 2 && sim.streakFade > 0) {
        const fadeAlpha = Math.min(1, sim.streakFade * 0.8);
        ctx.save();
        ctx.globalAlpha = fadeAlpha;
        ctx.font = '900 20px "Barlow Condensed", "Noto Sans SC", sans-serif';
        ctx.textAlign = 'right';
        ctx.strokeStyle = '#0D0B09';
        ctx.lineWidth = 4;
        const streakTxt = `白炽暴击连击 ×${sim.sweetStreak}`;
        ctx.strokeText(streakTxt, width - 20, 42);
        ctx.fillStyle = sim.sweetStreak >= 5 ? '#38BDF8' : '#FDE047';
        ctx.fillText(streakTxt, width - 20, 42);
        ctx.restore();
      }

      // Pooled sparks
      for (let i = 0; i < SPARK_POOL_SIZE; i++) {
        const p = sim.sparks[i];
        if (!p.active) continue;
        const alpha = 1 - p.life / p.maxLife;
        ctx.fillStyle = p.color;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Pooled floating popups
      for (let i = 0; i < POPUP_POOL_SIZE; i++) {
        const pop = sim.popups[i];
        if (!pop.active) continue;
        const alpha = 1 - Math.pow(pop.life / pop.maxLife, 1.8);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = pop.big
          ? '900 22px "Noto Sans SC", sans-serif'
          : '700 15px "Noto Sans SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#0D0B09';
        ctx.lineWidth = 4;
        ctx.strokeText(pop.text, pop.x, pop.y);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.restore();
      }

      // Golden celebration wash on enhance win / evolution (never red!)
      if (sim.goldenFlash > 0.02) {
        ctx.fillStyle = `rgba(253, 224, 71, ${sim.goldenFlash * 0.28})`;
        ctx.fillRect(0, 0, width, height);
      }

      // Draw Furnace Temperature Sweet-Spot Gauge (炉温槽) right on canvas for zero-DOM-churn 60fps smoothness
      drawTempGauge(ctx, width, height, sim.tempPos, ds.isOverdriveActive, lenM, st.forgeLevel);

      ctx.restore();

      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      data-testid="forge-canvas-container"
      className="relative flex-1 min-h-0 w-full h-full overflow-hidden select-none"
    >
      <canvas
        ref={canvasRef}
        data-testid="forge-canvas"
        onPointerDown={(e) => {
          e.preventDefault();
          simRef.current.holding = true;
          simRef.current.holdCooldown = 0.24;
          triggerManualStrike();
        }}
        onPointerUp={() => {
          simRef.current.holding = false;
        }}
        onPointerLeave={() => {
          simRef.current.holding = false;
        }}
        onPointerCancel={() => {
          simRef.current.holding = false;
        }}
        className="absolute inset-0 block w-full h-full cursor-pointer touch-none"
      />

      {/* Top-Left Weapon Scale & Title Callout (world-matched, unboxed clean typography) */}
      <div className="pointer-events-none absolute top-3 left-3.5 md:top-4 md:left-20 right-3.5 flex flex-col gap-0.5">
        <div className="flex items-baseline gap-2">
          <span className="text-lg md:text-2xl font-black tracking-tight text-[#F5EFE6] hud-stroke truncate">
            {stats.currentWeaponName}
          </span>
          {state.enhanceLevel > 0 && (
            <span className="font-display text-xl md:text-3xl font-extrabold text-amber-400 hud-stroke shrink-0">
              +{state.enhanceLevel}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 md:gap-2 text-xs md:text-sm font-semibold text-stone-300 hud-stroke-sm flex-wrap">
          <span>{stats.currentTierDef.tier}阶神兵</span>
          <span aria-hidden="true">·</span>
          <span>{stats.currentTierDef.furnaceName}</span>
          <span aria-hidden="true">·</span>
          <span className="font-num text-amber-300">战力 {formatBigNumber(stats.dps)}/s</span>
        </div>
        {state.dualWieldUnlocked && stats.offhandWeaponName && (
          <div className="text-[11px] md:text-xs font-bold text-sky-300 hud-stroke-sm truncate">
            双持副手：{stats.offhandWeaponName} (+{Math.round(stats.dualWieldBonusPct * 100)}% 攻 · +15% 攻速)
          </div>
        )}
      </div>

      {/* Bottom subtle tap / keyboard hint */}
      <div className="pointer-events-none absolute bottom-1.5 md:bottom-2 left-1/2 -translate-x-1/2 text-[11px] text-stone-400 font-medium whitespace-nowrap">
        <span className="sm:hidden">点按 / 长按铁砧敲铁 · 踩白炽区触发 ×5 暴击</span>
        <span className="hidden sm:inline">点击 / 长按铁砧或按空格敲铁 · 踩中白炽区触发 5 倍暴击锻造</span>
      </div>
    </div>
  );
};

function drawTempGauge(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  tempPos: number,
  isOverdrive: boolean,
  lengthMeters: number,
  forgeLevel: number
): void {
  const isMobile = width < 520;
  const barW = isMobile ? Math.min(440, width - 28) : Math.min(440, width * 0.86);
  const barH = isMobile ? 28 : 24;
  const x = (width - barW) * 0.5;
  const y = height - (isMobile ? 58 : 56);
  const inSweet = (tempPos >= SWEET_START && tempPos <= SWEET_END) || isOverdrive;

  ctx.save();

  // Top label row (concise on narrow mobile so left & right never collide!)
  ctx.font = isMobile ? '800 11px "Noto Sans SC", sans-serif' : '800 12px "Noto Sans SC", sans-serif';
  ctx.textAlign = 'left';
  ctx.strokeStyle = '#0D0B09';
  ctx.lineWidth = 3;
  const leftLabel = isOverdrive
    ? '白炽暴走 · 100%暴击×5'
    : inSweet
      ? isMobile
        ? '白炽区 · 立即敲锤×5!'
        : '白炽爆炎区 · 立即敲锤 ×5!'
      : isMobile
        ? '踩进白炽区 ×5'
        : '把握时机敲进白炽区 ×5';
  ctx.strokeText(leftLabel, x, y - 8);
  ctx.fillStyle = inSweet ? '#FEF08A' : '#FBBF24';
  ctx.fillText(leftLabel, x, y - 8);

  ctx.font = isMobile ? '700 11px "JetBrains Mono", monospace' : '700 12px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  const rightLabel = isMobile
    ? `${formatMeters(lengthMeters)} · Lv.${forgeLevel}`
    : `长度 ${formatMeters(lengthMeters)} · 锻造 Lv.${forgeLevel}`;
  ctx.strokeText(rightLabel, x + barW, y - 8);
  ctx.fillStyle = '#E7E5E4';
  ctx.fillText(rightLabel, x + barW, y - 8);

  // Gauge frame
  ctx.fillStyle = '#120F0D';
  ctx.strokeStyle = '#4A3E35';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(x, y, barW, barH, 5);
  ctx.fill();
  ctx.stroke();

  // Gradient base fill
  const grad = ctx.createLinearGradient(x, y, x + barW, y);
  grad.addColorStop(0, '#451A03');
  grad.addColorStop(0.52, '#9A3412');
  grad.addColorStop(0.74, '#F59E0B');
  grad.addColorStop(1, '#451A03');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 2, barW - 4, barH - 4, 3);
  ctx.fill();

  // Sweet spot zone (白炽爆炎区)
  const sx = x + barW * SWEET_START;
  const sw = barW * (SWEET_END - SWEET_START);
  ctx.fillStyle = isOverdrive ? '#FEF08A' : '#FBBF24';
  ctx.fillRect(sx, y + 2, sw, barH - 4);
  ctx.strokeStyle = '#FEF9C3';
  ctx.lineWidth = 2;
  ctx.strokeRect(sx, y + 2, sw, barH - 4);

  ctx.fillStyle = '#1C140D';
  ctx.font = '900 11px "Noto Sans SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('暴击×5', sx + sw * 0.5, y + barH * 0.5 + 0.5);

  // Moving white needle
  const nx = x + barW * tempPos;
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#0D0B09';
  ctx.lineWidth = 2;
  ctx.fillRect(nx - 4, y - 2, 8, barH + 4);
  ctx.strokeRect(nx - 4, y - 2, 8, barH + 4);

  ctx.restore();
}

function drawWorkshopRoofAndFurnace(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  floorY: number,
  tier: number,
  lengthMeters: number,
  t: number,
  isMobile = false
): void {
  // Subtle industrial steel columns & hanging chains in background for rich foundry depth
  const roofTopY = isMobile ? Math.max(82, h * 0.17) : h * 0.16;
  ctx.save();
  ctx.fillStyle = '#1C1714';
  ctx.strokeStyle = '#0F0D0B';
  ctx.lineWidth = 2;
  const colPositions = [w * 0.22, w * 0.65, w * 0.9];
  for (const cx of colPositions) {
    ctx.fillRect(cx - 10, roofTopY, 20, floorY - roofTopY);
    ctx.strokeRect(cx - 10, roofTopY, 20, floorY - roofTopY);
  }
  // Hanging iron chains from roof rafters
  ctx.strokeStyle = '#332B24';
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 5]);
  for (const chx of [w * 0.34, w * 0.72]) {
    ctx.beginPath();
    ctx.moveTo(chx, roofTopY + 4);
    ctx.lineTo(chx, h * 0.44);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();

  // Background roaring furnace on the right side (scaled cleanly on portrait mobile so it never crowds the anvil)
  const fx = isMobile ? w * 0.86 : w * 0.79;
  const fy = floorY;
  const furnaceScale = isMobile ? 0.6 : 1.0;
  const glowPulse = 0.8 + Math.sin(t * 5.2) * 0.2;

  const auraColor =
    tier >= 6
      ? `rgba(244, 63, 94, ${0.34 * glowPulse})`
      : tier === 5
        ? `rgba(168, 85, 247, ${0.34 * glowPulse})`
        : tier === 4
          ? `rgba(56, 189, 248, ${0.34 * glowPulse})`
          : `rgba(245, 158, 11, ${0.36 * glowPulse})`;

  const glowRadius = 260 * furnaceScale;
  const glow = ctx.createRadialGradient(fx, fy - 90 * furnaceScale, 14, fx, fy - 90 * furnaceScale, glowRadius);
  glow.addColorStop(0, auraColor);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(fx, fy - 90 * furnaceScale, glowRadius, 0, Math.PI * 2);
  ctx.fill();

  // Warm ambient bounce on the anvil floor
  const floorBounce = ctx.createRadialGradient(w * 0.5, fy - 20, 10, w * 0.5, fy - 20, 210);
  floorBounce.addColorStop(0, 'rgba(245, 158, 11, 0.14)');
  floorBounce.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = floorBounce;
  ctx.fillRect(0, fy - 180, w, 200);

  // Furnace body (evolves visually across tiers with bold comic brick/steel details)
  ctx.save();
  ctx.translate(fx, fy);
  ctx.scale(furnaceScale, furnaceScale);
  ctx.translate(-fx, -fy);
  ctx.strokeStyle = '#0D0B09';
  ctx.lineWidth = 4;
  if (tier <= 2) {
    // Chimney stack
    ctx.fillStyle = '#3C2418';
    ctx.fillRect(fx - 26, fy - 220, 52, 70);
    ctx.strokeRect(fx - 26, fy - 220, 52, 70);

    // Heavy red-brick kiln body
    ctx.fillStyle = '#5B3120';
    ctx.beginPath();
    ctx.roundRect(fx - 72, fy - 158, 144, 158, [22, 22, 0, 0]);
    ctx.fill();
    ctx.stroke();

    // Brick course lines
    ctx.strokeStyle = '#361B11';
    ctx.lineWidth = 2;
    for (let by = fy - 132; by < fy - 8; by += 22) {
      ctx.beginPath();
      ctx.moveTo(fx - 68, by);
      ctx.lineTo(fx + 68, by);
      ctx.stroke();
    }

    // Glowing molten hearth arch
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = '#0D0B09';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(fx, fy - 54, 36, Math.PI, 0);
    ctx.lineTo(fx + 36, fy - 6);
    ctx.lineTo(fx - 36, fy - 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner bright flame tongue
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(fx, fy - 34, 18 + Math.sin(t * 9) * 2.5, Math.PI, 0);
    ctx.lineTo(fx + 18, fy - 8);
    ctx.lineTo(fx - 18, fy - 8);
    ctx.closePath();
    ctx.fill();
  } else if (tier <= 4) {
    // High-frequency induction / Cyber plasma reactor
    ctx.fillStyle = '#2A3038';
    ctx.beginPath();
    ctx.roundRect(fx - 76, fy - 185, 152, 185, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = tier === 4 ? '#38BDF8' : '#FB923C';
    ctx.beginPath();
    ctx.roundRect(fx - 42, fy - 135, 84, 88, 8);
    ctx.fill();
    ctx.stroke();
  } else {
    // Tokamak fusion / Dyson Star Forge Core
    ctx.fillStyle = '#1E1B2E';
    ctx.beginPath();
    ctx.arc(fx, fy - 115, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = tier === 6 ? '#FDE047' : '#C084FC';
    ctx.beginPath();
    ctx.arc(fx, fy - 115, 30 + Math.sin(t * 7) * 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = tier === 6 ? '#FB7185' : '#38BDF8';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(fx, fy - 115, 92, 26, t * 0.9, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Workshop Roof Beam (breaks apart dramatically once lengthMeters >= 3.2m!)
  const roofY = roofTopY;
  ctx.save();
  ctx.strokeStyle = '#0D0B09';
  ctx.lineWidth = 3;
  if (lengthMeters < 3.2) {
    ctx.fillStyle = '#28211C';
    ctx.fillRect(0, roofY, w, 18);
    ctx.strokeRect(0, roofY, w, 18);
  } else if (lengthMeters < 14) {
    const holeX = w * 0.52;
    ctx.fillStyle = '#28211C';
    ctx.fillRect(0, roofY, holeX - 62, 18);
    ctx.strokeRect(0, roofY, holeX - 62, 18);
    ctx.fillRect(holeX + 62, roofY, w - (holeX + 62), 18);
    ctx.strokeRect(holeX + 62, roofY, w - (holeX + 62), 18);

    ctx.fillStyle = '#FBBF24';
    ctx.font = '700 12px "Noto Sans SC", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('屋顶已捅穿!', holeX + 70, roofY + 13);
  }
  ctx.restore();
}

function drawScaleRuler(
  ctx: CanvasRenderingContext2D,
  x: number,
  bottomY: number,
  topY: number,
  lengthMeters: number
): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(245, 239, 230, 0.32)';
  ctx.fillStyle = 'rgba(245, 239, 230, 0.72)';
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.moveTo(x, topY);
  ctx.lineTo(x, bottomY);
  ctx.stroke();

  const span = bottomY - topY;
  const ticks = 4;
  ctx.font = '600 11px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  for (let i = 0; i <= ticks; i++) {
    const frac = i / ticks;
    const y = bottomY - frac * span;
    ctx.beginPath();
    ctx.moveTo(x - 5, y);
    ctx.lineTo(x + 5, y);
    ctx.stroke();
    const val = lengthMeters * frac;
    ctx.fillText(formatMeters(val), x + 9, y + 4);
  }

  // Crisp, cleanly-bounded 1.75m blacksmith reference icon (never oversized!)
  const refMaxM = Math.max(2.0, lengthMeters);
  const humanH = Math.min(54, Math.max(16, (1.75 / refMaxM) * 54));
  const headR = Math.min(6, Math.max(2.5, humanH * 0.13));
  const hx = x + 36;
  ctx.fillStyle = 'rgba(251, 191, 36, 0.85)';
  ctx.beginPath();
  ctx.arc(hx, bottomY - humanH + headR, headR, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(hx - headR * 0.85, bottomY - humanH + headR * 2 + 1, headR * 1.7, Math.max(6, humanH - headR * 2 - 2), 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(251, 191, 36, 0.85)';
  ctx.font = '700 10px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('1.75m', hx, bottomY + 13);

  ctx.restore();
}

function drawAnvil(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  squash: number,
  stageScale = 1
): void {
  ctx.save();
  ctx.translate(cx, cy + squash * 5);
  ctx.scale(1.22 * stageScale * (1 + squash * 0.08), 1.22 * stageScale * (1 - squash * 0.08));
  ctx.strokeStyle = '#0D0B09';
  ctx.lineWidth = 3.5;

  // Heavy wooden stump base
  ctx.fillStyle = '#4A2F1D';
  ctx.beginPath();
  ctx.roundRect(-52, 22, 104, 52, 6);
  ctx.fill();
  ctx.stroke();

  // Iron bands on stump
  ctx.fillStyle = '#52525B';
  ctx.fillRect(-53, 34, 106, 8);
  ctx.strokeRect(-53, 34, 106, 8);

  // Anvil cast-iron body
  const grad = ctx.createLinearGradient(0, -28, 0, 26);
  grad.addColorStop(0, '#71717A');
  grad.addColorStop(0.4, '#3F3F46');
  grad.addColorStop(1, '#27272A');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-78, -24);
  ctx.lineTo(66, -24);
  ctx.lineTo(74, -4);
  ctx.lineTo(42, 6);
  ctx.lineTo(54, 24);
  ctx.lineTo(-54, 24);
  ctx.lineTo(-40, 6);
  ctx.lineTo(-56, -8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Specular top edge shine
  ctx.strokeStyle = '#D4D4D8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-64, -20);
  ctx.lineTo(60, -20);
  ctx.stroke();

  ctx.restore();
}

function drawHammer(
  ctx: CanvasRenderingContext2D,
  pivotX: number,
  pivotY: number,
  angle: number,
  isGolden: boolean,
  isFusion: boolean,
  t: number,
  stageScale = 1
): void {
  ctx.save();
  ctx.translate(pivotX, pivotY);
  ctx.rotate(angle);
  ctx.scale(1.18 * stageScale, 1.18 * stageScale);
  ctx.strokeStyle = '#0D0B09';
  ctx.lineWidth = 3.5;

  // Handle extending left toward the anvil
  ctx.fillStyle = isFusion ? '#38BDF8' : '#7C4A27';
  ctx.beginPath();
  ctx.roundRect(-78, -6, 92, 12, 5);
  ctx.fill();
  ctx.stroke();

  // Hammer head
  ctx.fillStyle = isFusion
    ? `hsl(${(t * 240) % 360}, 90%, 62%)`
    : isGolden
      ? '#FBBF24'
      : '#52525B';
  ctx.beginPath();
  ctx.roundRect(-94, -24, 34, 48, 6);
  ctx.fill();
  ctx.stroke();

  // Metallic highlight on hammer face
  ctx.fillStyle = isGolden || isFusion ? '#FEF9C3' : '#A1A1AA';
  ctx.fillRect(-90, -18, 8, 36);

  ctx.restore();
}
