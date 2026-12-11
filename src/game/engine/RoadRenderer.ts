import { ObjectPool, Poolable } from './ObjectPool';

/**
 * Pseudo-3D perspective constants for Chennai road rendering.
 * z = 0 is at the bottom camera edge; z = Z_MAX is at the horizon.
 */
export const Z_MAX = 115;
export const Z_OFFSET = 18;
export const PLAYER_Z = 6;

export interface PerspectivePoint {
  y: number;
  scale: number;
  roadHalfW: number;
  centerX: number;
}

export type RoadsidePropKind =
  | 'streetlight'
  | 'palm_tree'
  | 'neem_tree'
  | 'shop'
  | 'building'
  | 'bus_stop'
  | 'signboard';

export interface RoadsideProp extends Poolable {
  kind: RoadsidePropKind;
  side: -1 | 1; // -1 = left, 1 = right
  z: number;
  variant: number;
  labelIndex: number;
}

const CHENNAI_SIGNBOARDS = [
  'ANNA SALAI',
  'MARINA BEACH',
  'T. NAGAR',
  'OMR TECH PARK',
  'ADYAR',
  'GUINDY',
];

const CHENNAI_SHOPS = [
  { name: 'FILTER KAAPI', awning: '#059669', wall: '#1e293b' },
  { name: 'CHENNAI TIFFIN', awning: '#d97706', wall: '#292524' },
  { name: 'NURA CHARGE', awning: '#10b981', wall: '#064e3b' },
  { name: 'MYLAPORE SILKS', awning: '#dc2626', wall: '#312e81' },
];

export class RoadRenderer {
  private propPool: ObjectPool<RoadsideProp>;
  private dashOffset = 0;
  private propSpawnCursor = 0;
  private nextLabelIdx = 0;

  // Cached sky & road gradients rebuilt only on resize
  private cachedW = 0;
  private cachedH = 0;
  private skyGrad: CanvasGradient | null = null;
  private roadGrad: CanvasGradient | null = null;
  private groundGrad: CanvasGradient | null = null;

  constructor() {
    this.propPool = new ObjectPool<RoadsideProp>(36, () => ({
      active: false,
      kind: 'streetlight',
      side: -1,
      z: 0,
      variant: 0,
      labelIndex: 0,
    }));
  }

  reset(): void {
    this.propPool.releaseAll();
    this.dashOffset = 0;
    this.propSpawnCursor = 0;
    // Pre-populate road sides so the world looks rich immediately on frame 1
    for (let z = 12; z < Z_MAX; z += 14) {
      this.spawnPropPair(z);
    }
  }

  private spawnPropPair(z: number): void {
    this.spawnSideProp(-1, z);
    this.spawnSideProp(1, z);
  }

  private spawnSideProp(side: -1 | 1, z: number): void {
    const prop = this.propPool.acquire();
    if (!prop) return;

    const r = Math.random();
    let kind: RoadsidePropKind = 'streetlight';
    if (r < 0.28) kind = 'streetlight';
    else if (r < 0.48) kind = 'palm_tree';
    else if (r < 0.62) kind = 'neem_tree';
    else if (r < 0.77) kind = 'shop';
    else if (r < 0.9) kind = 'building';
    else if (r < 0.95) kind = 'bus_stop';
    else kind = 'signboard';

    prop.side = side;
    prop.z = z;
    prop.kind = kind;
    prop.variant = Math.floor(Math.random() * 4);
    prop.labelIndex = this.nextLabelIdx++;
  }

  update(dt: number, speed: number): void {
    this.dashOffset = (this.dashOffset + speed * dt) % 16;

    const items = this.propPool.items;
    for (let i = 0; i < items.length; i++) {
      const p = items[i];
      if (!p.active) continue;
      p.z -= speed * dt;
      if (p.z < -4) {
        p.active = false;
      }
    }

    this.propSpawnCursor += speed * dt;
    if (this.propSpawnCursor >= 13) {
      this.propSpawnCursor -= 13;
      this.spawnPropPair(Z_MAX - 2);
    }
  }

  project(z: number, w: number, h: number, cameraShakeX = 0): PerspectivePoint {
    const horizonY = h * 0.23;
    const minProj = Z_OFFSET / (Z_MAX + Z_OFFSET);
    const clampedZ = Math.max(-2, Math.min(Z_MAX, z));
    const proj = Z_OFFSET / (clampedZ + Z_OFFSET);
    const norm = (proj - minProj) / (1 - minProj);
    const y = horizonY + (h - horizonY) * norm;
    const roadHalfW = w * 0.56 * proj;
    const centerX = w * 0.5 + cameraShakeX * (1 - norm * 0.35);

    return { y, scale: proj, roadHalfW, centerX };
  }

  laneToX(laneFloat: number, pt: PerspectivePoint): number {
    // Three lanes centered at -0.66, 0, +0.66 of roadHalfW
    return pt.centerX + (laneFloat - 1) * (pt.roadHalfW * 0.655);
  }

  private ensureGradients(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    if (this.cachedW === w && this.cachedH === h && this.skyGrad) return;
    this.cachedW = w;
    this.cachedH = h;

    const horizonY = h * 0.23;

    const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
    sky.addColorStop(0, '#04120e');
    sky.addColorStop(0.55, '#0b2b22');
    sky.addColorStop(0.88, '#144736');
    sky.addColorStop(1, '#1d6b4f');
    this.skyGrad = sky;

    const ground = ctx.createLinearGradient(0, horizonY, 0, h);
    ground.addColorStop(0, '#0c231a');
    ground.addColorStop(0.4, '#081812');
    ground.addColorStop(1, '#050e0b');
    this.groundGrad = ground;

    const road = ctx.createLinearGradient(0, horizonY, 0, h);
    road.addColorStop(0, '#1f2937');
    road.addColorStop(0.35, '#19222d');
    road.addColorStop(1, '#111820');
    this.roadGrad = road;
  }

  renderBackground(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    cameraShakeX: number,
    cameraShakeY: number
  ): void {
    this.ensureGradients(ctx, w, h);
    const horizonY = h * 0.23 + cameraShakeY * 0.3;

    // 1. Chennai Twilight Sky
    ctx.fillStyle = this.skyGrad!;
    ctx.fillRect(0, 0, w, horizonY + 2);

    // Subtle warm sun/moon glow behind skyline
    const sunX = w * 0.52;
    const sunY = horizonY - h * 0.04;
    ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
    ctx.beginPath();
    ctx.arc(sunX, sunY, w * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(251, 191, 36, 0.18)';
    ctx.beginPath();
    ctx.arc(sunX, sunY, w * 0.11, 0, Math.PI * 2);
    ctx.fill();

    // 2. Chennai Skyline Silhouettes (Central Tower, Gopuram, LIC Tower, Palms)
    this.drawChennaiSkyline(ctx, w, horizonY, cameraShakeX);

    // 3. Roadside Ground
    ctx.fillStyle = this.groundGrad!;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    // 4. Perspective Asphalt Road Trapezoid
    const farPt = this.project(Z_MAX, w, h, cameraShakeX);
    const nearPt = this.project(0, w, h, cameraShakeX);

    // Shoulder / footpath strips
    ctx.fillStyle = '#0f2920';
    ctx.beginPath();
    ctx.moveTo(farPt.centerX - farPt.roadHalfW * 1.24, farPt.y);
    ctx.lineTo(farPt.centerX + farPt.roadHalfW * 1.24, farPt.y);
    ctx.lineTo(nearPt.centerX + nearPt.roadHalfW * 1.24, nearPt.y);
    ctx.lineTo(nearPt.centerX - nearPt.roadHalfW * 1.24, nearPt.y);
    ctx.closePath();
    ctx.fill();

    // Main Asphalt
    ctx.fillStyle = this.roadGrad!;
    ctx.beginPath();
    ctx.moveTo(farPt.centerX - farPt.roadHalfW, farPt.y);
    ctx.lineTo(farPt.centerX + farPt.roadHalfW, farPt.y);
    ctx.lineTo(nearPt.centerX + nearPt.roadHalfW, nearPt.y);
    ctx.lineTo(nearPt.centerX - nearPt.roadHalfW, nearPt.y);
    ctx.closePath();
    ctx.fill();

    // Emerald & Charcoal Curbs (animated segments)
    const segmentSize = 8;
    for (let z = 0; z < Z_MAX; z += segmentSize) {
      const z0 = Math.max(0, z - this.dashOffset * 0.5);
      const z1 = Math.min(Z_MAX, z0 + segmentSize * 0.55);
      if (z1 <= z0) continue;

      const p0 = this.project(z0, w, h, cameraShakeX);
      const p1 = this.project(z1, w, h, cameraShakeX);
      const isAlt = Math.floor((z + this.dashOffset * 0.5) / segmentSize) % 2 === 0;

      // Curb edge glow
      ctx.fillStyle = isAlt ? '#10b981' : '#334155';
      // Left curb
      ctx.beginPath();
      ctx.moveTo(p1.centerX - p1.roadHalfW * 1.05, p1.y);
      ctx.lineTo(p1.centerX - p1.roadHalfW * 0.99, p1.y);
      ctx.lineTo(p0.centerX - p0.roadHalfW * 0.99, p0.y);
      ctx.lineTo(p0.centerX - p0.roadHalfW * 1.05, p0.y);
      ctx.closePath();
      ctx.fill();

      // Right curb
      ctx.beginPath();
      ctx.moveTo(p1.centerX + p1.roadHalfW * 0.99, p1.y);
      ctx.lineTo(p1.centerX + p1.roadHalfW * 1.05, p1.y);
      ctx.lineTo(p0.centerX + p0.roadHalfW * 1.05, p0.y);
      ctx.lineTo(p0.centerX + p0.roadHalfW * 0.99, p0.y);
      ctx.closePath();
      ctx.fill();
    }

    // 5. Three-lane Road Dividers (2 dashed divider lines at -0.33 and +0.33 of roadHalfW)
    const dashPeriod = 16;
    const dashLen = 8.5;
    ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';

    for (let z = -dashPeriod; z < Z_MAX; z += dashPeriod) {
      const zNear = z + (dashPeriod - this.dashOffset);
      const zFar = zNear + dashLen;
      if (zFar <= 0 || zNear >= Z_MAX) continue;

      const clampedNear = Math.max(0, zNear);
      const clampedFar = Math.min(Z_MAX, zFar);
      const p0 = this.project(clampedNear, w, h, cameraShakeX);
      const p1 = this.project(clampedFar, w, h, cameraShakeX);

      for (const dividerOffset of [-0.33, 0.33]) {
        const w0 = Math.max(1.2, 4.5 * p0.scale);
        const w1 = Math.max(0.8, 4.5 * p1.scale);
        const x0 = p0.centerX + p0.roadHalfW * dividerOffset;
        const x1 = p1.centerX + p1.roadHalfW * dividerOffset;

        ctx.beginPath();
        ctx.moveTo(x1 - w1 * 0.5, p1.y);
        ctx.lineTo(x1 + w1 * 0.5, p1.y);
        ctx.lineTo(x0 + w0 * 0.5, p0.y);
        ctx.lineTo(x0 - w0 * 0.5, p0.y);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  private drawChennaiSkyline(
    ctx: CanvasRenderingContext2D,
    w: number,
    horizonY: number,
    cameraShakeX: number
  ): void {
    const px = cameraShakeX * 0.12;
    ctx.fillStyle = '#082219';

    // Left modern & heritage blocks
    ctx.fillRect(w * 0.04 + px, horizonY - 26, w * 0.09, 26);
    ctx.fillRect(w * 0.14 + px, horizonY - 40, w * 0.08, 40);

    // Temple Gopuram silhouette (Mylapore style)
    const gx = w * 0.27 + px;
    ctx.beginPath();
    ctx.moveTo(gx - 14, horizonY);
    ctx.lineTo(gx - 9, horizonY - 34);
    ctx.lineTo(gx, horizonY - 44);
    ctx.lineTo(gx + 9, horizonY - 34);
    ctx.lineTo(gx + 14, horizonY);
    ctx.closePath();
    ctx.fill();

    // Central Station Clock Tower silhouette
    const cx = w * 0.44 + px;
    ctx.fillRect(cx - 16, horizonY - 24, 32, 24);
    ctx.fillRect(cx - 6, horizonY - 46, 12, 22);
    ctx.beginPath();
    ctx.arc(cx, horizonY - 46, 6, Math.PI, 0);
    ctx.fill();

    // High-rise / LIC-style tower
    const lx = w * 0.61 + px;
    ctx.fillRect(lx, horizonY - 52, w * 0.075, 52);
    ctx.fillStyle = 'rgba(16, 185, 129, 0.45)';
    ctx.fillRect(lx + 4, horizonY - 46, w * 0.075 - 8, 2);
    ctx.fillRect(lx + 4, horizonY - 38, w * 0.075 - 8, 2);

    // Marina Lighthouse silhouette
    ctx.fillStyle = '#082219';
    const mx = w * 0.78 + px;
    ctx.beginPath();
    ctx.moveTo(mx - 6, horizonY);
    ctx.lineTo(mx - 4, horizonY - 48);
    ctx.lineTo(mx + 4, horizonY - 48);
    ctx.lineTo(mx + 6, horizonY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(253, 224, 71, 0.7)';
    ctx.beginPath();
    ctx.arc(mx, horizonY - 50, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Right city block
    ctx.fillStyle = '#082219';
    ctx.fillRect(w * 0.85 + px, horizonY - 30, w * 0.12, 30);
  }

  /**
   * Collect active roadside props sorted far-to-near so painter's algorithm looks crisp.
   */
  renderProps(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    cameraShakeX: number
  ): void {
    // Sort active props far to near (insertion sort on <=36 items = zero alloc)
    const active: RoadsideProp[] = [];
    const items = this.propPool.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].active) active.push(items[i]);
    }
    active.sort((a, b) => b.z - a.z);

    for (let i = 0; i < active.length; i++) {
      const prop = active[i];
      const pt = this.project(prop.z, w, h, cameraShakeX);
      const s = pt.scale;
      if (s < 0.12) continue;

      const edgeOffset = prop.kind === 'streetlight' ? 1.1 : 1.38;
      const x = pt.centerX + prop.side * pt.roadHalfW * edgeOffset;
      const y = pt.y;

      switch (prop.kind) {
        case 'streetlight':
          this.drawStreetlight(ctx, x, y, s, prop.side);
          break;
        case 'palm_tree':
          this.drawPalmTree(ctx, x, y, s, prop.side);
          break;
        case 'neem_tree':
          this.drawNeemTree(ctx, x, y, s);
          break;
        case 'shop':
          this.drawShop(ctx, x, y, s, prop.side, prop.labelIndex);
          break;
        case 'building':
          this.drawBuilding(ctx, x, y, s, prop.side, prop.variant);
          break;
        case 'bus_stop':
          this.drawBusStop(ctx, x, y, s, prop.side);
          break;
        case 'signboard':
          this.drawSignboard(ctx, x, y, s, prop.side, prop.labelIndex);
          break;
      }
    }
  }

  private drawStreetlight(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    s: number,
    side: -1 | 1
  ): void {
    const poleH = 92 * s;
    const armW = 24 * s * -side;

    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = Math.max(1.5, 4 * s);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - poleH);
    ctx.lineTo(x + armW, y - poleH + 4 * s);
    ctx.stroke();

    // Warm LED lamp & glow
    const lx = x + armW;
    const ly = y - poleH + 5 * s;
    ctx.fillStyle = 'rgba(253, 224, 71, 0.22)';
    ctx.beginPath();
    ctx.arc(lx, ly, 12 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(lx, ly, Math.max(1.5, 4 * s), 0, Math.PI * 2);
    ctx.fill();
  }

  private drawPalmTree(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    s: number,
    side: -1 | 1
  ): void {
    const h = 88 * s;
    ctx.strokeStyle = '#5c4033';
    ctx.lineWidth = Math.max(2, 6 * s);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + side * 8 * s, y - h * 0.5, x + side * 4 * s, y - h);
    ctx.stroke();

    const tx = x + side * 4 * s;
    const ty = y - h;
    ctx.fillStyle = '#15803d';
    for (let a = 0; a < 5; a++) {
      const ang = -Math.PI + (a / 4) * Math.PI * 1.1 - 0.15;
      ctx.beginPath();
      ctx.ellipse(
        tx + Math.cos(ang) * 16 * s,
        ty + Math.sin(ang) * 8 * s + 4 * s,
        18 * s,
        4.5 * s,
        ang * 0.4,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }

  private drawNeemTree(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    s: number
  ): void {
    const trunkH = 34 * s;
    ctx.fillStyle = '#4a3525';
    ctx.fillRect(x - 3.5 * s, y - trunkH, 7 * s, trunkH);

    ctx.fillStyle = '#0f5132';
    ctx.beginPath();
    ctx.arc(x, y - trunkH - 14 * s, 22 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#198754';
    ctx.beginPath();
    ctx.arc(x - 7 * s, y - trunkH - 20 * s, 14 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawShop(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    s: number,
    side: -1 | 1,
    labelIndex: number
  ): void {
    const shop = CHENNAI_SHOPS[labelIndex % CHENNAI_SHOPS.length];
    const bw = 72 * s;
    const bh = 62 * s;
    const left = side === -1 ? x - bw * 0.85 : x - bw * 0.15;

    ctx.fillStyle = shop.wall;
    ctx.fillRect(left, y - bh, bw, bh);

    // Awning
    ctx.fillStyle = shop.awning;
    ctx.fillRect(left - 3 * s, y - bh * 0.58, bw + 6 * s, 12 * s);

    // Warm shop interior glow
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(left + 10 * s, y - bh * 0.4, bw - 20 * s, bh * 0.36);

    if (s > 0.32) {
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${Math.max(7, Math.round(8.5 * s))}px Outfit, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(shop.name, left + bw * 0.5, y - bh * 0.72);
    }
  }

  private drawBuilding(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    s: number,
    side: -1 | 1,
    variant: number
  ): void {
    const bw = (78 + variant * 10) * s;
    const bh = (105 + variant * 18) * s;
    const left = side === -1 ? x - bw * 0.9 : x - bw * 0.1;

    ctx.fillStyle = variant % 2 === 0 ? '#11221c' : '#172530';
    ctx.fillRect(left, y - bh, bw, bh);

    // Lit windows
    ctx.fillStyle = variant % 2 === 0 ? 'rgba(52, 211, 153, 0.35)' : 'rgba(251, 191, 36, 0.35)';
    const cols = 3;
    const rows = 4;
    const padX = bw * 0.16;
    const winW = (bw - padX * 2) / cols - 4 * s;
    const winH = 9 * s;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillRect(
          left + padX + c * (winW + 4 * s),
          y - bh + 14 * s + r * 18 * s,
          winW,
          winH
        );
      }
    }
  }

  private drawBusStop(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    s: number,
    side: -1 | 1
  ): void {
    const bw = 64 * s;
    const bh = 54 * s;
    const left = side === -1 ? x - bw * 0.75 : x - bw * 0.25;

    // Shelter pillars
    ctx.fillStyle = '#475569';
    ctx.fillRect(left + 4 * s, y - bh, 4 * s, bh);
    ctx.fillRect(left + bw - 8 * s, y - bh, 4 * s, bh);

    // Roof
    ctx.fillStyle = '#059669';
    ctx.fillRect(left - 2 * s, y - bh - 6 * s, bw + 4 * s, 9 * s);

    // MTC Bus Stop Sign
    if (s > 0.3) {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(left + 8 * s, y - bh + 4 * s, bw - 16 * s, 12 * s);
      ctx.fillStyle = '#0f172a';
      ctx.font = `bold ${Math.max(6, Math.round(7.5 * s))}px Outfit, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('MTC BUS STOP', left + bw * 0.5, y - bh + 13 * s);
    }
  }

  private drawSignboard(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    s: number,
    side: -1 | 1,
    labelIndex: number
  ): void {
    const label = CHENNAI_SIGNBOARDS[labelIndex % CHENNAI_SIGNBOARDS.length];
    const poleH = 66 * s;
    const boardW = 66 * s;
    const boardH = 22 * s;
    const bx = side === -1 ? x - boardW * 0.65 : x - boardW * 0.35;

    ctx.fillStyle = '#64748b';
    ctx.fillRect(x - 2 * s, y - poleH, 4 * s, poleH);

    // Highway green Chennai signboard
    ctx.fillStyle = '#047857';
    ctx.fillRect(bx, y - poleH - boardH * 0.5, boardW, boardH);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = Math.max(1, 1.5 * s);
    ctx.strokeRect(bx + 2 * s, y - poleH - boardH * 0.5 + 2 * s, boardW - 4 * s, boardH - 4 * s);

    if (s > 0.3) {
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${Math.max(6, Math.round(7.5 * s))}px Outfit, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(label, bx + boardW * 0.5, y - poleH + 3 * s);
    }
  }
}
