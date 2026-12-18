import { WeaponVariant } from './constants';

export interface WeaponDrawOptions {
  styleKey: WeaponVariant['styleKey'];
  bladePxLength: number; // pixel length of the elongating blade/shaft
  bladePxWidth: number;
  enhanceLevel: number;
  isBrokenBlade: boolean;
  hasRainbowSkin: boolean;
  timeSec: number;
  hitGlow: number; // 0..1 white-hot glow pulse
}

/**
 * Draws a thick-outline 2D industrial-comic weapon anchored at hilt (0, 0),
 * extending straight UP along the negative Y axis by `bladePxLength`.
 */
export function drawWeaponComic(ctx: CanvasRenderingContext2D, opts: WeaponDrawOptions): void {
  const {
    styleKey,
    bladePxLength,
    bladePxWidth,
    enhanceLevel,
    isBrokenBlade,
    hasRainbowSkin,
    timeSec,
    hitGlow,
  } = opts;

  const L = Math.max(46, bladePxLength);
  const W = Math.max(18, bladePxWidth);

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // 1. Enhancement / Prismatic Aura behind weapon
  if (enhanceLevel >= 4 || hasRainbowSkin) {
    drawEnhancementAura(ctx, L, W, enhanceLevel, hasRainbowSkin, timeSec);
  }

  // 2. Hilt / Handle at (0, 0) extending slightly downward (+Y)
  ctx.fillStyle = '#3B281E';
  ctx.strokeStyle = '#0D0B09';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(-W * 0.24, -4, W * 0.48, 34, 5);
  ctx.fill();
  ctx.stroke();

  // Grip tape stripes
  ctx.strokeStyle = '#D97706';
  ctx.lineWidth = 2.5;
  for (let gy = 4; gy <= 22; gy += 7) {
    ctx.beginPath();
    ctx.moveTo(-W * 0.22, gy);
    ctx.lineTo(W * 0.22, gy + 3);
    ctx.stroke();
  }

  // Pommel cap
  ctx.fillStyle = '#6B5F54';
  ctx.strokeStyle = '#0D0B09';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 32, W * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 3. Weapon-specific silhouette extending from y = -4 up to y = -L
  switch (styleKey) {
    case 'cleaver':
      drawCleaver(ctx, L, W);
      break;
    case 'rebar':
      drawRebar(ctx, L, W);
      break;
    case 'greatsword':
      drawWeldedGreatsword(ctx, L, W);
      break;
    case 'stool':
      drawSteelStool(ctx, L, W);
      break;
    case 'pliers':
      drawHydraulicPliers(ctx, L, W, timeSec);
      break;
    case 'gatling':
      drawGatlingHammer(ctx, L, W, timeSec);
      break;
    case 'neon':
      drawNeonLightsaber(ctx, L, W, timeSec);
      break;
    case 'crane':
      drawCraneSword(ctx, L, W);
      break;
    case 'brick':
      drawQuantumBrick(ctx, L, W, timeSec);
      break;
    case 'router':
      drawRouterAxe(ctx, L, W, timeSec);
      break;
    case 'blackhole':
      drawBlackholeBlade(ctx, L, W, timeSec);
      break;
    case 'dyson':
      drawDysonSword(ctx, L, W, timeSec);
      break;
  }

  // 4. White-hot forge heat overlay on recent strike
  if (hitGlow > 0.02) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.7, hitGlow * 0.65);
    const grad = ctx.createLinearGradient(0, 0, 0, -L);
    grad.addColorStop(0, '#F59E0B');
    grad.addColorStop(0.55, '#FEF08A');
    grad.addColorStop(1, '#FFFFFF');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(-W * 0.45, -L, W * 0.9, L, 6);
    ctx.fill();
    ctx.restore();
  }

  // 5. Hilarious "战损半截断刃" cracked tape sticker overlay!
  if (isBrokenBlade) {
    const crackY = -L * 0.62;
    ctx.save();
    // Jagged snap crack
    ctx.strokeStyle = '#0D0B09';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-W * 0.65, crackY - 4);
    ctx.lineTo(-W * 0.15, crackY + 6);
    ctx.lineTo(W * 0.2, crackY - 6);
    ctx.lineTo(W * 0.65, crackY + 4);
    ctx.stroke();

    // Crossed comic band-aid / duct tape sticker
    ctx.translate(0, crackY);
    ctx.rotate(-0.18);
    ctx.fillStyle = '#FDE68A';
    ctx.strokeStyle = '#0D0B09';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-W * 0.85, -10, W * 1.7, 20, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#B45309';
    ctx.font = '900 10px "Noto Sans SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('战损胶带+20%', 0, 0.5);
    ctx.restore();
  }

  // 6. Lightning arcs for +13 and higher
  if (enhanceLevel >= 13 || hasRainbowSkin) {
    drawLightningArcs(ctx, L, W, enhanceLevel, hasRainbowSkin, timeSec);
  }

  ctx.restore();
}

function drawEnhancementAura(
  ctx: CanvasRenderingContext2D,
  L: number,
  W: number,
  level: number,
  rainbow: boolean,
  t: number
): void {
  ctx.save();
  let color = 'rgba(148, 163, 184, 0.25)';
  if (rainbow || level >= 19) {
    const hue = (t * 140) % 360;
    color = `hsla(${hue}, 92%, 62%, 0.42)`;
  } else if (level >= 13) {
    color = 'rgba(251, 191, 36, 0.42)';
  } else if (level >= 7) {
    color = 'rgba(168, 85, 247, 0.35)';
  } else if (level >= 4) {
    color = 'rgba(56, 189, 248, 0.3)';
  }

  const pulse = 1 + Math.sin(t * 7) * 0.08;
  const grad = ctx.createRadialGradient(0, -L * 0.5, W * 0.2, 0, -L * 0.5, Math.max(L * 0.65, W * 2.2) * pulse);
  grad.addColorStop(0, color);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, -L * 0.5, W * 1.9 * pulse, L * 0.62 * pulse, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLightningArcs(
  ctx: CanvasRenderingContext2D,
  L: number,
  W: number,
  level: number,
  rainbow: boolean,
  t: number
): void {
  ctx.save();
  const hue = (t * 210) % 360;
  ctx.strokeStyle = rainbow || level >= 19 ? `hsl(${hue}, 95%, 68%)` : '#FDE047';
  ctx.lineWidth = 2.2;
  const bolts = level >= 19 || rainbow ? 3 : 2;
  for (let b = 0; b < bolts; b++) {
    ctx.beginPath();
    const steps = 6;
    for (let i = 0; i <= steps; i++) {
      const frac = i / steps;
      const y = -8 - frac * (L - 12);
      const jitter = Math.sin(t * 18 + b * 4.1 + i * 2.7) * (W * 0.72);
      if (i === 0) ctx.moveTo(jitter * 0.3, y);
      else ctx.lineTo(jitter, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawCleaver(ctx: CanvasRenderingContext2D, L: number, W: number): void {
  const bw = W * 1.45;
  ctx.fillStyle = '#8C857D';
  ctx.strokeStyle = '#0D0B09';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-bw * 0.42, -4);
  ctx.lineTo(bw * 0.55, -4);
  ctx.lineTo(bw * 0.62, -L);
  ctx.lineTo(-bw * 0.42, -L + 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Sharp metallic cutting edge
  ctx.fillStyle = '#D6D1C9';
  ctx.beginPath();
  ctx.moveTo(bw * 0.36, -6);
  ctx.lineTo(bw * 0.53, -6);
  ctx.lineTo(bw * 0.6, -L + 2);
  ctx.lineTo(bw * 0.42, -L + 4);
  ctx.closePath();
  ctx.fill();

  // Rust patches & iron patch plate
  ctx.fillStyle = '#9A4B22';
  ctx.beginPath();
  ctx.ellipse(-bw * 0.1, -L * 0.35, bw * 0.2, Math.min(18, L * 0.14), 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(bw * 0.05, -L * 0.72, bw * 0.16, Math.min(14, L * 0.1), -0.4, 0, Math.PI * 2);
  ctx.fill();

  // Hanging hole near top
  ctx.fillStyle = '#141210';
  ctx.beginPath();
  ctx.arc(-bw * 0.18, -L + 22, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawRebar(ctx: CanvasRenderingContext2D, L: number, W: number): void {
  const rw = W * 0.56;
  ctx.fillStyle = '#7A543E';
  ctx.strokeStyle = '#0D0B09';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-rw * 0.5, -L, rw, L, 4);
  ctx.fill();
  ctx.stroke();

  // Threaded steel ribs along the full length
  ctx.strokeStyle = '#4B3021';
  ctx.lineWidth = 3;
  const step = 12;
  for (let y = -12; y > -L + 8; y -= step) {
    ctx.beginPath();
    ctx.moveTo(-rw * 0.52, y);
    ctx.lineTo(rw * 0.52, y - 5);
    ctx.stroke();
  }
}

function drawWeldedGreatsword(ctx: CanvasRenderingContext2D, L: number, W: number): void {
  // Wrench crossguard
  ctx.fillStyle = '#B45309';
  ctx.strokeStyle = '#0D0B09';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(-W * 1.1, -14, W * 2.2, 12, 4);
  ctx.fill();
  ctx.stroke();

  // Heavy slab blade
  const grad = ctx.createLinearGradient(-W, 0, W, 0);
  grad.addColorStop(0, '#57534E');
  grad.addColorStop(0.5, '#D6D3D1');
  grad.addColorStop(1, '#78716C');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-W * 0.65, -14);
  ctx.lineTo(W * 0.65, -14);
  ctx.lineTo(W * 0.55, -L + 26);
  ctx.lineTo(0, -L);
  ctx.lineTo(-W * 0.55, -L + 26);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Welded seam & rivets down the center
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(0, -L + 24);
  ctx.stroke();
}

function drawSteelStool(ctx: CanvasRenderingContext2D, L: number, W: number): void {
  // Girder shaft
  ctx.fillStyle = '#64748B';
  ctx.strokeStyle = '#0D0B09';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.rect(-W * 0.28, -L + 36, W * 0.56, L - 36);
  ctx.fill();
  ctx.stroke();

  // Heavy welded folding stool head
  const seatW = W * 2.0;
  const seatH = Math.min(72, Math.max(42, L * 0.32));
  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.roundRect(-seatW * 0.5, -L, seatW, seatH, 6);
  ctx.fill();
  ctx.stroke();

  // Steel reinforcement X-weld
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-seatW * 0.38, -L + 10);
  ctx.lineTo(seatW * 0.38, -L + seatH - 10);
  ctx.moveTo(seatW * 0.38, -L + 10);
  ctx.lineTo(-seatW * 0.38, -L + seatH - 10);
  ctx.stroke();
}

function drawHydraulicPliers(ctx: CanvasRenderingContext2D, L: number, W: number, t: number): void {
  // Hydraulic shaft with hazard stripes
  ctx.fillStyle = '#EAB308';
  ctx.strokeStyle = '#0D0B09';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(-W * 0.45, -L + 42, W * 0.9, L - 42, 4);
  ctx.fill();
  ctx.stroke();

  // Exhaust pipes on sides
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.roundRect(-W * 0.85, -L * 0.45, W * 0.35, 36, 3);
  ctx.roundRect(W * 0.5, -L * 0.45, W * 0.35, 36, 3);
  ctx.fill();
  ctx.stroke();

  // Pincer jaws at top
  const jawOpen = Math.sin(t * 5) * 4;
  ctx.fillStyle = '#94A3B8';
  ctx.beginPath();
  ctx.moveTo(-W * 0.6, -L + 42);
  ctx.lineTo(-W * 0.95 - jawOpen, -L + 12);
  ctx.lineTo(-W * 0.25, -L);
  ctx.lineTo(-W * 0.15, -L + 36);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(W * 0.6, -L + 42);
  ctx.lineTo(W * 0.95 + jawOpen, -L + 12);
  ctx.lineTo(W * 0.25, -L);
  ctx.lineTo(W * 0.15, -L + 36);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawGatlingHammer(ctx: CanvasRenderingContext2D, L: number, W: number, t: number): void {
  ctx.fillStyle = '#475569';
  ctx.strokeStyle = '#0D0B09';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.rect(-W * 0.3, -L + 46, W * 0.6, L - 46);
  ctx.fill();
  ctx.stroke();

  // Oversized rotary hammer head
  const hw = W * 2.3;
  const hh = 52;
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.roundRect(-hw * 0.5, -L, hw, hh, 8);
  ctx.fill();
  ctx.stroke();

  // Glowing rotating barrels
  const glow = 0.5 + 0.5 * Math.sin(t * 10);
  ctx.fillStyle = `rgba(249, 115, 22, ${0.55 + glow * 0.45})`;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.roundRect(-hw * 0.44, -L + 22 + i * 8, hw * 0.88, 4, 2);
    ctx.fill();
  }
}

function drawNeonLightsaber(ctx: CanvasRenderingContext2D, L: number, W: number, t: number): void {
  // Heavy ballast emitter
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#0D0B09';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(-W * 0.62, -26, W * 1.24, 26, 5);
  ctx.fill();
  ctx.stroke();

  // Outer plasma tube glow
  const pulse = 1 + Math.sin(t * 14) * 0.08;
  ctx.fillStyle = 'rgba(56, 189, 248, 0.32)';
  ctx.beginPath();
  ctx.roundRect(-W * 0.68 * pulse, -L - 4, W * 1.36 * pulse, L - 18, 12);
  ctx.fill();

  // Core incandescent neon blade
  ctx.fillStyle = '#E0F2FE';
  ctx.strokeStyle = '#0284C7';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(-W * 0.38, -L, W * 0.76, L - 24, 8);
  ctx.fill();
  ctx.stroke();
}

function drawCraneSword(ctx: CanvasRenderingContext2D, L: number, W: number): void {
  const cw = W * 1.05;
  ctx.strokeStyle = '#0D0B09';
  ctx.fillStyle = '#F59E0B';
  ctx.lineWidth = 3.5;

  // Outer truss rails
  ctx.beginPath();
  ctx.rect(-cw * 0.5, -L, 8, L - 6);
  ctx.rect(cw * 0.5 - 8, -L, 8, L - 6);
  ctx.fill();
  ctx.stroke();

  // Cross-bracing X-truss
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 3;
  const seg = 24;
  for (let y = -12; y > -L + seg; y -= seg) {
    ctx.beginPath();
    ctx.moveTo(-cw * 0.45, y);
    ctx.lineTo(cw * 0.45, y - seg);
    ctx.moveTo(cw * 0.45, y);
    ctx.lineTo(-cw * 0.45, y - seg);
    ctx.stroke();
  }

  // Crane hook tip
  ctx.fillStyle = '#DC2626';
  ctx.strokeStyle = '#0D0B09';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-cw * 0.55, -L);
  ctx.lineTo(cw * 0.55, -L);
  ctx.lineTo(0, -L - 22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawQuantumBrick(ctx: CanvasRenderingContext2D, L: number, W: number, t: number): void {
  const bw = W * 1.55;
  ctx.fillStyle = '#991B1B';
  ctx.strokeStyle = '#0D0B09';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-bw * 0.5, -L, bw, L - 4, 6);
  ctx.fill();
  ctx.stroke();

  // Flowing quantum data bars
  ctx.strokeStyle = '#C084FC';
  ctx.lineWidth = 2.5;
  for (let y = -20; y > -L + 16; y -= 22) {
    const shift = Math.sin(t * 6 + y * 0.1) * (bw * 0.18);
    ctx.beginPath();
    ctx.moveTo(-bw * 0.32 + shift, y);
    ctx.lineTo(bw * 0.22 + shift, y);
    ctx.stroke();
  }
}

function drawRouterAxe(ctx: CanvasRenderingContext2D, L: number, W: number, t: number): void {
  // Shaft
  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = '#0D0B09';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.rect(-W * 0.32, -L + 50, W * 0.64, L - 50);
  ctx.fill();
  ctx.stroke();

  // Giant router axe head
  const rw = W * 2.4;
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(-rw * 0.5, -L + 12, rw, 44, 6);
  ctx.fill();
  ctx.stroke();

  // Blinking status LEDs
  for (let i = -2; i <= 2; i++) {
    const on = Math.sin(t * 9 + i * 1.4) > 0;
    ctx.fillStyle = on ? '#38BDF8' : '#F59E0B';
    ctx.beginPath();
    ctx.arc(i * (rw * 0.15), -L + 34, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4 high-gain antennas pointing up
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 3.5;
  for (const ax of [-rw * 0.42, -rw * 0.16, rw * 0.16, rw * 0.42]) {
    ctx.beginPath();
    ctx.moveTo(ax, -L + 12);
    ctx.lineTo(ax * 1.18, -L - 18);
    ctx.stroke();
  }
}

function drawBlackholeBlade(ctx: CanvasRenderingContext2D, L: number, W: number, t: number): void {
  // Gravitational distortion halo
  ctx.save();
  ctx.strokeStyle = 'rgba(244, 63, 94, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(0, -L * 0.55, W * 1.65, W * 0.6, t * 0.8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Obsidian cruiser blade
  const grad = ctx.createLinearGradient(-W, 0, W, -L);
  grad.addColorStop(0, '#09090B');
  grad.addColorStop(0.5, '#31102F');
  grad.addColorStop(1, '#F43F5E');
  ctx.fillStyle = grad;
  ctx.strokeStyle = '#FDE047';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-W * 0.72, -10);
  ctx.lineTo(W * 0.72, -10);
  ctx.lineTo(W * 0.92, -L + 38);
  ctx.lineTo(0, -L - 16);
  ctx.lineTo(-W * 0.65, -L + 22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Singularity core near guard
  ctx.fillStyle = '#000000';
  ctx.strokeStyle = '#FB7185';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -L * 0.25, W * 0.46, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawDysonSword(ctx: CanvasRenderingContext2D, L: number, W: number, t: number): void {
  // Broad star-titanium blade
  const grad = ctx.createLinearGradient(0, 0, 0, -L);
  grad.addColorStop(0, '#78350F');
  grad.addColorStop(0.5, '#F59E0B');
  grad.addColorStop(1, '#FEF3C7');
  ctx.fillStyle = grad;
  ctx.strokeStyle = '#0D0B09';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-W * 0.75, -14);
  ctx.lineTo(W * 0.75, -14);
  ctx.lineTo(W * 0.65, -L + 32);
  ctx.lineTo(0, -L - 14);
  ctx.lineTo(-W * 0.65, -L + 32);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Orbiting miniature Dyson sphere star near base
  ctx.save();
  ctx.translate(0, -L * 0.3);
  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.arc(0, 0, W * 0.36, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#FBBF24';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, W * 1.35, W * 0.42, t * 1.6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 0, W * 1.25, W * 0.38, -t * 1.3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
