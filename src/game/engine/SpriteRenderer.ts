import { ObstacleKind } from '../types';

export interface PlayerRenderState {
  x: number;
  y: number;
  scale: number;
  tiltRad: number;
  bobOffset: number;
  invulnTimer: number;
  time: number;
}

export function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export function drawNuraAuto(
  ctx: CanvasRenderingContext2D,
  state: PlayerRenderState
): void {
  const { x, y, scale, tiltRad, bobOffset, invulnTimer, time } = state;

  // Blink during invulnerability frames
  if (invulnTimer > 0 && Math.floor(invulnTimer * 16) % 2 === 0) {
    ctx.save();
    ctx.globalAlpha = 0.42;
    drawNuraAutoBody(ctx, x, y, scale, tiltRad, bobOffset, time, true);
    ctx.restore();
    return;
  }

  drawNuraAutoBody(ctx, x, y, scale, tiltRad, bobOffset, time, invulnTimer > 0);
}

function drawNuraAutoBody(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  tiltRad: number,
  bobOffset: number,
  time: number,
  showShield: boolean
): void {
  ctx.save();
  ctx.translate(x, y + bobOffset * s);
  ctx.rotate(tiltRad);

  const w = 68 * s;
  const h = 64 * s;

  // EV Emerald underglow + contact shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.beginPath();
  ctx.ellipse(0, 4 * s, w * 0.62, 11 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  const pulse = 0.16 + Math.sin(time * 7) * 0.04;
  ctx.fillStyle = `rgba(16, 185, 129, ${pulse})`;
  ctx.beginPath();
  ctx.ellipse(0, 2 * s, w * 0.56, 9 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Twin rear wheels + mudguards
  const wheelW = 12 * s;
  const wheelH = 18 * s;
  ctx.fillStyle = '#090d10';
  drawRoundedRect(ctx, -w * 0.48, -wheelH + 2 * s, wheelW, wheelH, 3 * s);
  ctx.fill();
  drawRoundedRect(ctx, w * 0.48 - wheelW, -wheelH + 2 * s, wheelW, wheelH, 3 * s);
  ctx.fill();

  // Tire tread tick animation
  const treadY = ((time * 40) % 6) * s;
  ctx.fillStyle = '#334155';
  ctx.fillRect(-w * 0.46, -wheelH + 4 * s + treadY, wheelW - 4 * s, 2 * s);
  ctx.fillRect(w * 0.48 - wheelW + 2 * s, -wheelH + 4 * s + treadY, wheelW - 4 * s, 2 * s);

  // Lower Auto Body (Deep Charcoal / NURA Dark Green)
  ctx.fillStyle = '#0d261d';
  drawRoundedRect(ctx, -w * 0.44, -h * 0.54, w * 0.88, h * 0.44, 8 * s);
  ctx.fill();

  // Emerald Accent Bumper Trim
  ctx.fillStyle = '#10b981';
  drawRoundedRect(ctx, -w * 0.42, -h * 0.2, w * 0.84, 6 * s, 3 * s);
  ctx.fill();

  // Canopy / Roof (Curved Auto-Rickshaw Hood)
  ctx.fillStyle = '#064e3b';
  ctx.beginPath();
  ctx.moveTo(-w * 0.42, -h * 0.5);
  ctx.lineTo(-w * 0.34, -h * 0.96);
  ctx.quadraticCurveTo(0, -h * 1.07, w * 0.34, -h * 0.96);
  ctx.lineTo(w * 0.42, -h * 0.5);
  ctx.closePath();
  ctx.fill();

  // Roof Emerald Racing Stripe
  ctx.fillStyle = '#34d399';
  ctx.beginPath();
  ctx.moveTo(-w * 0.09, -h * 1.01);
  ctx.lineTo(w * 0.09, -h * 1.01);
  ctx.lineTo(w * 0.13, -h * 0.52);
  ctx.lineTo(-w * 0.13, -h * 0.52);
  ctx.closePath();
  ctx.fill();

  // Rear Windshield Window
  ctx.fillStyle = '#0f172a';
  drawRoundedRect(ctx, -w * 0.25, -h * 0.86, w * 0.5, h * 0.24, 5 * s);
  ctx.fill();
  ctx.strokeStyle = '#6ee7b7';
  ctx.lineWidth = Math.max(1, 1.5 * s);
  ctx.stroke();

  // Windshield glare
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.moveTo(-w * 0.21, -h * 0.83);
  ctx.lineTo(-w * 0.06, -h * 0.83);
  ctx.lineTo(-w * 0.14, -h * 0.64);
  ctx.lineTo(-w * 0.22, -h * 0.64);
  ctx.closePath();
  ctx.fill();

  // Rear LED Taillights (Glowing Red/Amber)
  ctx.fillStyle = '#ef4444';
  drawRoundedRect(ctx, -w * 0.39, -h * 0.44, 11 * s, 7 * s, 2 * s);
  ctx.fill();
  drawRoundedRect(ctx, w * 0.39 - 11 * s, -h * 0.44, 11 * s, 7 * s, 2 * s);
  ctx.fill();

  // NURA Branding Plate
  ctx.fillStyle = '#04140e';
  drawRoundedRect(ctx, -16 * s, -h * 0.45, 32 * s, 11 * s, 2.5 * s);
  ctx.fill();
  ctx.fillStyle = '#6ee7b7';
  ctx.font = `800 ${Math.max(6, Math.round(7.5 * s))}px Outfit, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('NURA', 0, -h * 0.395);

  // Subtle EV Shield Ring when invulnerable
  if (showShield) {
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.85)';
    ctx.lineWidth = Math.max(1.5, 2.5 * s);
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.48, w * 0.62, h * 0.64, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawObstacle(
  ctx: CanvasRenderingContext2D,
  kind: ObstacleKind,
  x: number,
  y: number,
  s: number,
  variant: number,
  time: number
): void {
  if (s < 0.08) return;
  ctx.save();
  ctx.translate(x, y);

  switch (kind) {
    case 'bus':
      drawMtcBus(ctx, s, variant);
      break;
    case 'car':
      drawCar(ctx, s, variant);
      break;
    case 'motorcycle':
      drawMotorcycle(ctx, s, variant);
      break;
    case 'barricade':
      drawBarricade(ctx, s);
      break;
    case 'pothole':
      drawPothole(ctx, s);
      break;
    case 'road_repair':
      drawRoadRepair(ctx, s, time);
      break;
    case 'parked_vehicle':
      drawParkedVehicle(ctx, s, time);
      break;
  }

  ctx.restore();
}

function drawMtcBus(ctx: CanvasRenderingContext2D, s: number, variant: number): void {
  const w = 82 * s;
  const h = 88 * s;

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 3 * s, w * 0.56, 10 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tires
  ctx.fillStyle = '#090d10';
  ctx.fillRect(-w * 0.44, -12 * s, 13 * s, 14 * s);
  ctx.fillRect(w * 0.44 - 13 * s, -12 * s, 13 * s, 14 * s);

  // Iconic Chennai MTC Bus Body (Red/Cream or Blue/White Deluxe)
  const primary = variant % 2 === 0 ? '#dc2626' : '#0284c7';
  const roof = variant % 2 === 0 ? '#fef3c7' : '#e0f2fe';

  ctx.fillStyle = primary;
  drawRoundedRect(ctx, -w * 0.46, -h, w * 0.92, h - 6 * s, 7 * s);
  ctx.fill();

  // Upper Cream/White Band
  ctx.fillStyle = roof;
  drawRoundedRect(ctx, -w * 0.44, -h + 3 * s, w * 0.88, h * 0.44, 5 * s);
  ctx.fill();

  // Rear Window
  ctx.fillStyle = '#1e293b';
  drawRoundedRect(ctx, -w * 0.34, -h + 12 * s, w * 0.68, h * 0.25, 4 * s);
  ctx.fill();

  // Route Board
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-w * 0.22, -h + 4 * s, w * 0.44, 7 * s);
  if (s > 0.34) {
    ctx.fillStyle = '#facc15';
    ctx.font = `bold ${Math.max(6, Math.round(6.5 * s))}px Outfit, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('MTC 21G', 0, -h + 10 * s);
  }

  // Tail lights + Bumper
  ctx.fillStyle = '#fca5a5';
  ctx.fillRect(-w * 0.4, -22 * s, 10 * s, 7 * s);
  ctx.fillRect(w * 0.4 - 10 * s, -22 * s, 10 * s, 7 * s);

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-w * 0.47, -13 * s, w * 0.94, 7 * s);
}

function drawCar(ctx: CanvasRenderingContext2D, s: number, variant: number): void {
  const palette = ['#3b82f6', '#f59e0b', '#e2e8f0', '#ec4899'];
  const color = palette[variant % palette.length];
  const w = 68 * s;
  const h = 48 * s;

  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 2 * s, w * 0.56, 9 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wheels
  ctx.fillStyle = '#090d10';
  ctx.fillRect(-w * 0.45, -10 * s, 11 * s, 11 * s);
  ctx.fillRect(w * 0.45 - 11 * s, -10 * s, 11 * s, 11 * s);

  // Lower chassis
  ctx.fillStyle = color;
  drawRoundedRect(ctx, -w * 0.46, -h * 0.58, w * 0.92, h * 0.46, 6 * s);
  ctx.fill();

  // Cabin roof
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-w * 0.36, -h * 0.56);
  ctx.lineTo(-w * 0.25, -h);
  ctx.lineTo(w * 0.25, -h);
  ctx.lineTo(w * 0.36, -h * 0.56);
  ctx.closePath();
  ctx.fill();

  // Rear window
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.moveTo(-w * 0.27, -h * 0.6);
  ctx.lineTo(-w * 0.2, -h * 0.92);
  ctx.lineTo(w * 0.2, -h * 0.92);
  ctx.lineTo(w * 0.27, -h * 0.6);
  ctx.closePath();
  ctx.fill();

  // Taillights
  ctx.fillStyle = '#ef4444';
  drawRoundedRect(ctx, -w * 0.41, -h * 0.48, 12 * s, 6 * s, 2 * s);
  ctx.fill();
  drawRoundedRect(ctx, w * 0.41 - 12 * s, -h * 0.48, 12 * s, 6 * s, 2 * s);
  ctx.fill();
}

function drawMotorcycle(ctx: CanvasRenderingContext2D, s: number, variant: number): void {
  const w = 34 * s;
  const h = 48 * s;

  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(0, 2 * s, 14 * s, 6 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rear Tire
  ctx.fillStyle = '#090d10';
  drawRoundedRect(ctx, -4.5 * s, -17 * s, 9 * s, 17 * s, 3 * s);
  ctx.fill();

  // Bike fender / tail
  ctx.fillStyle = variant % 2 === 0 ? '#f97316' : '#38bdf8';
  drawRoundedRect(ctx, -8 * s, -28 * s, 16 * s, 14 * s, 4 * s);
  ctx.fill();

  // Tail light
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(-3.5 * s, -22 * s, 7 * s, 4 * s);

  // Rider torso + jacket
  ctx.fillStyle = '#1e293b';
  drawRoundedRect(ctx, -w * 0.34, -h * 0.78, w * 0.68, 18 * s, 5 * s);
  ctx.fill();

  // Bright Helmet
  ctx.fillStyle = variant % 2 === 0 ? '#facc15' : '#f43f5e';
  ctx.beginPath();
  ctx.arc(0, -h * 0.88, 8.5 * s, 0, Math.PI * 2);
  ctx.fill();
}

function drawBarricade(ctx: CanvasRenderingContext2D, s: number): void {
  const w = 68 * s;
  const h = 34 * s;

  // Legs
  ctx.fillStyle = '#334155';
  ctx.fillRect(-w * 0.42, -h, 5 * s, h);
  ctx.fillRect(w * 0.42 - 5 * s, -h, 5 * s, h);

  // Yellow Chennai Police Barricade Board
  ctx.fillStyle = '#eab308';
  drawRoundedRect(ctx, -w * 0.46, -h + 2 * s, w * 0.92, 16 * s, 3 * s);
  ctx.fill();

  // Black hazard stripes
  ctx.fillStyle = '#0f172a';
  for (let i = -2; i <= 2; i++) {
    ctx.fillRect(i * 11 * s - 2 * s, -h + 3 * s, 5 * s, 14 * s);
  }
}

function drawPothole(ctx: CanvasRenderingContext2D, s: number): void {
  const rx = 28 * s;
  const ry = 10 * s;

  // Cracked outer rim
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.ellipse(0, -2 * s, rx * 1.15, ry * 1.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Deep asphalt pit
  ctx.fillStyle = '#090d12';
  ctx.beginPath();
  ctx.ellipse(0, -2 * s, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Water sheen
  ctx.fillStyle = 'rgba(56, 189, 248, 0.38)';
  ctx.beginPath();
  ctx.ellipse(-rx * 0.15, -2.5 * s, rx * 0.62, ry * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawRoadRepair(ctx: CanvasRenderingContext2D, s: number, time: number): void {
  const w = 66 * s;

  // Orange & white striped roadwork barrier
  ctx.fillStyle = '#f97316';
  drawRoundedRect(ctx, -w * 0.38, -28 * s, w * 0.76, 13 * s, 3 * s);
  ctx.fill();

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(-w * 0.22, -28 * s, 8 * s, 13 * s);
  ctx.fillRect(w * 0.1, -28 * s, 8 * s, 13 * s);

  ctx.fillStyle = '#334155';
  ctx.fillRect(-w * 0.34, -16 * s, 4 * s, 16 * s);
  ctx.fillRect(w * 0.34 - 4 * s, -16 * s, 4 * s, 16 * s);

  // Two orange cones flanking the barrier
  for (const cx of [-w * 0.44, w * 0.44]) {
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.moveTo(cx - 7 * s, 0);
    ctx.lineTo(cx, -20 * s);
    ctx.lineTo(cx + 7 * s, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 3.5 * s, -11 * s, 7 * s, 3.5 * s);
  }

  // Blinking amber beacon
  if (Math.sin(time * 8) > 0) {
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(0, -32 * s, 4.5 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParkedVehicle(ctx: CanvasRenderingContext2D, s: number, time: number): void {
  const w = 66 * s;
  const h = 54 * s;

  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 2 * s, w * 0.56, 9 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Delivery / Cargo Van body
  ctx.fillStyle = '#cbd5e1';
  drawRoundedRect(ctx, -w * 0.45, -h, w * 0.9, h - 5 * s, 6 * s);
  ctx.fill();

  // Rear doors seam
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = Math.max(1, 1.5 * s);
  ctx.beginPath();
  ctx.moveTo(0, -h + 6 * s);
  ctx.lineTo(0, -10 * s);
  ctx.stroke();

  // Flashing amber hazard blinkers
  const blinkOn = Math.sin(time * 9) > 0;
  ctx.fillStyle = blinkOn ? '#fbbf24' : '#78350f';
  ctx.fillRect(-w * 0.4, -18 * s, 10 * s, 6 * s);
  ctx.fillRect(w * 0.4 - 10 * s, -18 * s, 10 * s, 6 * s);

  if (blinkOn) {
    ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
    ctx.beginPath();
    ctx.arc(-w * 0.35, -15 * s, 9 * s, 0, Math.PI * 2);
    ctx.arc(w * 0.35, -15 * s, 9 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawEnergyCell(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  time: number
): void {
  if (s < 0.08) return;
  ctx.save();
  const bob = Math.sin(time * 5.5 + x * 0.05) * 4 * s;
  ctx.translate(x, y - 18 * s + bob);

  // Ground shadow
  ctx.fillStyle = 'rgba(16, 185, 129, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 18 * s - bob, 14 * s, 4.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Outer energy aura (fast alpha circles instead of shadowBlur)
  const auraR = (22 + Math.sin(time * 6) * 2.5) * s;
  ctx.fillStyle = 'rgba(16, 185, 129, 0.2)';
  ctx.beginPath();
  ctx.arc(0, 0, auraR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(52, 211, 153, 0.32)';
  ctx.beginPath();
  ctx.arc(0, 0, 15 * s, 0, Math.PI * 2);
  ctx.fill();

  // Capsule battery cell
  const cw = 18 * s;
  const ch = 26 * s;
  ctx.fillStyle = '#065f46';
  drawRoundedRect(ctx, -cw * 0.5, -ch * 0.5, cw, ch, 5 * s);
  ctx.fill();

  // Glowing emerald core
  ctx.fillStyle = '#10b981';
  drawRoundedRect(ctx, -cw * 0.38, -ch * 0.36, cw * 0.76, ch * 0.72, 3 * s);
  ctx.fill();

  // Top terminal cap
  ctx.fillStyle = '#a7f3d0';
  ctx.fillRect(-4 * s, -ch * 0.5 - 3 * s, 8 * s, 3 * s);

  // Lightning bolt glyph
  ctx.fillStyle = '#ecfdf5';
  ctx.beginPath();
  ctx.moveTo(2 * s, -6 * s);
  ctx.lineTo(-4 * s, 1 * s);
  ctx.lineTo(0.5 * s, 1 * s);
  ctx.lineTo(-2 * s, 7 * s);
  ctx.lineTo(4.5 * s, -1 * s);
  ctx.lineTo(0, -1 * s);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}
