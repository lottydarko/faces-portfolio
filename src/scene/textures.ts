import * as THREE from 'three';
import { TEXTURE_PACK_SLOTS, type TextureMapSlot } from './assetManifest';
import type { PortfolioPiece, StickerBrand } from './portfolioData';

function hash2(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function smoothNoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number, octaves = 4): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amp * smoothNoise(x * freq, y * freq);
    freq *= 2.02;
    amp *= 0.5;
  }
  return value;
}

export interface PbrTextureSet {
  colorMap: THREE.Texture;
  bumpMap: THREE.Texture;
  roughnessMap: THREE.Texture;
}

export interface PaperPrintTextureSet {
  bumpMap: THREE.Texture;
  roughnessMap: THREE.Texture;
  aoMap: THREE.Texture;
}

// Optional live hydration hook: when hortus-texture-pack.zip assets populate TEXTURE_PACK_SLOTS,
// this swaps real PBR maps onto the material without touching geometry.
export function hydrateTextureSlot(
  material: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial,
  slotId: keyof typeof TEXTURE_PACK_SLOTS,
  repeat: [number, number],
  maxAnisotropy: number,
): void {
  const slot: TextureMapSlot | undefined = TEXTURE_PACK_SLOTS[slotId];
  if (!slot) return;
  const loader = new THREE.TextureLoader();

  const configure = (tex: THREE.Texture, isColor: boolean) => {
    tex.wrapS = THREE.MirroredRepeatWrapping;
    tex.wrapT = THREE.MirroredRepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
    tex.anisotropy = maxAnisotropy;
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
  };

  if (slot.colorUrl) {
    loader.load(slot.colorUrl, (tex) => {
      configure(tex, true);
      material.map = tex;
      material.needsUpdate = true;
    });
  }
  if (slot.normalUrl) {
    loader.load(slot.normalUrl, (tex) => {
      configure(tex, false);
      material.normalMap = tex;
      material.needsUpdate = true;
    });
  }
  if (slot.roughnessUrl) {
    loader.load(slot.roughnessUrl, (tex) => {
      configure(tex, false);
      material.roughnessMap = tex;
      material.needsUpdate = true;
    });
  }
}

export function createBacklinerTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#181411';
  ctx.fillRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(size * 0.5, size * 0.5, 20, size * 0.5, size * 0.5, size * 0.65);
  grad.addColorStop(0, 'rgba(176, 141, 87, 0.16)');
  grad.addColorStop(1, 'rgba(12, 10, 9, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(216, 174, 114, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(24, 24, size - 48, size - 48);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createStickerTexture(
  brand: StickerBrand,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const w = 512;
  const h = 176;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const isDark = brand === 'EMPIRE' || brand === 'Warner Bros.';
  ctx.fillStyle = isDark ? '#151210' : '#f2eadc';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = isDark ? 'rgba(176, 141, 87, 0.85)' : 'rgba(28, 22, 18, 0.78)';
  ctx.lineWidth = 5;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  ctx.fillStyle = isDark ? '#f4ead7' : '#171310';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (brand === 'Warner Bros.') {
    ctx.font = '700 44px "Cinzel", Georgia, serif';
    ctx.fillText('WARNER BROS.', w / 2, h / 2 + 2);
  } else if (brand === 'EMPIRE') {
    ctx.font = '700 54px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('E M P I R E', w / 2, h / 2 + 2);
  } else if (brand === 'vevo') {
    ctx.font = '700 62px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('vevo', w / 2, h / 2 + 2);
  } else {
    ctx.font = '600 30px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('KIDS IN THE SPOTLIGHT', w / 2, h / 2 + 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createLogoChipTexture(
  brand: StickerBrand,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const isDark = brand === 'EMPIRE' || brand === 'Warner Bros.';
  const bg = ctx.createLinearGradient(0, 0, size, size);
  if (isDark) {
    bg.addColorStop(0, '#1e1915');
    bg.addColorStop(1, '#100d0b');
  } else {
    bg.addColorStop(0, '#f5efe2');
    bg.addColorStop(1, '#e5dac3');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = isDark ? 'rgba(176, 141, 87, 0.72)' : 'rgba(28, 22, 18, 0.55)';
  ctx.lineWidth = 10;
  ctx.strokeRect(22, 22, size - 44, size - 44);

  ctx.fillStyle = isDark ? '#f4ead7' : '#171310';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (brand === 'Warner Bros.') {
    ctx.strokeStyle = 'rgba(176, 141, 87, 0.9)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(size * 0.5, size * 0.16);
    ctx.lineTo(size * 0.74, size * 0.24);
    ctx.quadraticCurveTo(size * 0.74, size * 0.62, size * 0.5, size * 0.76);
    ctx.quadraticCurveTo(size * 0.26, size * 0.62, size * 0.26, size * 0.24);
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = '#e7cf9e';
    ctx.font = '700 108px "Cinzel", Georgia, serif';
    ctx.fillText('WB', size * 0.5, size * 0.45);
    ctx.font = '600 30px "Cinzel", Georgia, serif';
    ctx.fillText('WARNER BROS.', size * 0.5, size * 0.85);
  } else if (brand === 'EMPIRE') {
    ctx.fillStyle = '#f4ead7';
    ctx.font = '700 84px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('EMPIRE', size * 0.5, size * 0.5);
    ctx.fillStyle = 'rgba(176, 141, 87, 0.9)';
    ctx.fillRect(size * 0.22, size * 0.62, size * 0.56, 5);
  } else if (brand === 'vevo') {
    ctx.fillStyle = '#14110f';
    ctx.font = '700 124px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('vevo', size * 0.5, size * 0.5);
  } else {
    // Kids In The Spotlight (KITS)
    ctx.fillStyle = '#181410';
    ctx.font = '700 112px "Cinzel", Georgia, serif';
    ctx.fillText('KITS', size * 0.5, size * 0.42);
    ctx.fillStyle = 'rgba(140, 102, 52, 0.95)';
    ctx.fillRect(size * 0.22, size * 0.58, size * 0.56, 4);
    ctx.fillStyle = '#181410';
    ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('KIDS IN THE', size * 0.5, size * 0.70);
    ctx.fillText('SPOTLIGHT', size * 0.5, size * 0.79);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function paintPieceArtworkCanvas(
  piece: PortfolioPiece,
  canvas: HTMLCanvasElement,
  _timeOffset = 0,
): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d')!;

  // Matte deep obsidian-slate archival plate for unreleased cover slots (e.g. Minimum Wage)
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#161412');
  bg.addColorStop(0.55, '#12100e');
  bg.addColorStop(1, '#0b0a09');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle bronze vignette framing
  const glow = ctx.createRadialGradient(w * 0.5, h * 0.42, w * 0.05, w * 0.5, h * 0.46, w * 0.6);
  glow.addColorStop(0, 'rgba(176, 141, 87, 0.12)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(176, 141, 87, 0.42)';
  ctx.lineWidth = 3;
  ctx.strokeRect(42, 42, w - 84, h - 84);

  ctx.strokeStyle = 'rgba(176, 141, 87, 0.18)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(56, 56, w - 112, h - 112);

  ctx.fillStyle = '#e7d7bd';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fontSize = piece.title.length > 12 ? 52 : 68;
  ctx.font = `500 ${fontSize}px "Cinzel", Georgia, serif`;
  ctx.fillText(piece.title.toUpperCase(), w * 0.5, h * 0.48);

  ctx.fillStyle = 'rgba(176, 141, 87, 0.8)';
  ctx.font = '400 22px "Cinzel", Georgia, serif';
  ctx.fillText(`${piece.format.toUpperCase()}  •  ${piece.year}`, w * 0.5, h * 0.56);
}

export function createPieceArtworkTexture(
  piece: PortfolioPiece,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const isPoster = piece.packageKind === 'framed-poster';
  const canvas = document.createElement('canvas');
  canvas.width = isPoster ? 768 : 1024;
  canvas.height = isPoster ? 1152 : 1024;
  paintPieceArtworkCanvas(piece, canvas, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createThousandWaysCoverCanvas(): HTMLCanvasElement {
  // Sole cover exception requested for the Hero fast-cut reel behind THE GATE
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 576;
  const ctx = c.getContext('2d')!;
  const bg = ctx.createRadialGradient(512, 278, 24, 512, 288, 600);
  bg.addColorStop(0, '#5a3a22');
  bg.addColorStop(0.55, '#241811');
  bg.addColorStop(1, '#0d0907');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.strokeStyle = 'rgba(176, 141, 87, 0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(56, 48, c.width - 112, c.height - 96);

  ctx.fillStyle = '#f2e5ce';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '500 58px "Cinzel", Georgia, serif';
  ctx.fillText('A THOUSAND WAYS', c.width / 2, c.height / 2);
  return c;
}

export function createPrintPaperTextures(maxAnisotropy: number): PaperPrintTextureSet {
  const size = 512;
  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  const aoCanvas = document.createElement('canvas');
  aoCanvas.width = size;
  aoCanvas.height = size;
  const aoCtx = aoCanvas.getContext('2d')!;

  const bImg = bCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const bd = bImg.data;
  const rd = rImg.data;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Subtle silk-coated litho print fiber + micro-tooth
      const weaveX = Math.sin(x * 0.85) * 0.5 + 0.5;
      const weaveY = Math.sin(y * 0.85) * 0.5 + 0.5;
      const tooth = hash2(x * 1.3, y * 1.7);
      const fiber = fbm(x * 0.08, y * 0.08, 3);
      const idx = (y * size + x) * 4;

      const bump = Math.floor(114 + (weaveX * 0.35 + weaveY * 0.35 + tooth * 0.3) * 32);
      bd[idx] = bump;
      bd[idx + 1] = bump;
      bd[idx + 2] = bump;
      bd[idx + 3] = 255;

      const rough = Math.floor(94 + fiber * 42 + tooth * 24);
      rd[idx] = rough;
      rd[idx + 1] = rough;
      rd[idx + 2] = rough;
      rd[idx + 3] = 255;
    }
  }
  bCtx.putImageData(bImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  // Crisp subtle edge ambient occlusion framing the recessed booklet/poster perimeter
  aoCtx.fillStyle = '#ffffff';
  aoCtx.fillRect(0, 0, size, size);
  const edgeGrad = aoCtx.createRadialGradient(
    size * 0.5,
    size * 0.5,
    size * 0.34,
    size * 0.5,
    size * 0.5,
    size * 0.72,
  );
  edgeGrad.addColorStop(0, 'rgba(255,255,255,0)');
  edgeGrad.addColorStop(0.72, 'rgba(195,186,174,0.22)');
  edgeGrad.addColorStop(1, 'rgba(115,105,94,0.52)');
  aoCtx.fillStyle = edgeGrad;
  aoCtx.fillRect(0, 0, size, size);

  const mk = (c: HTMLCanvasElement) => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.ClampToEdgeWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
    t.anisotropy = maxAnisotropy;
    return t;
  };

  return {
    bumpMap: mk(bCanvas),
    roughnessMap: mk(rCanvas),
    aoMap: mk(aoCanvas),
  };
}

export function createDiscSurfaceTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  // Photoreal silver-aluminum reflective substrate
  ctx.fillStyle = '#cfd4dc';
  ctx.fillRect(0, 0, size, size);

  const img = ctx.createImageData(size, size);
  const d = img.data;

  for (let y = 0; y < size; y++) {
    const dy = (y - cy) / (size * 0.5);
    for (let x = 0; x < size; x++) {
      const dx = (x - cx) / (size * 0.5);
      const r = Math.hypot(dx, dy);
      const theta = Math.atan2(dy, dx);

      // Anisotropic radial specular blades (authentic pressed optical CD sheen)
      const bladeA = Math.pow(Math.abs(Math.cos(theta * 2 - 0.55)), 5.0);
      const bladeB = Math.pow(Math.abs(Math.sin(theta * 2 + 0.35)), 8.0) * 0.55;
      const microTrack = Math.sin(r * 460) * 0.045 + Math.sin(r * 130) * 0.025;

      // Subtle cool diffraction tint locked near specular blades (never loud matte wedges)
      const spec = bladeA + bladeB;
      const prism = Math.sin(theta * 4 + r * 9.0) * spec * 18;

      let base = 196 + spec * 54 + microTrack * 45;
      // Inner mirror band & outer edge bevel darkening
      if (r < 0.385) base -= 14;
      if (r > 0.965) base -= (r - 0.965) * 900;

      const idx = (y * size + x) * 4;
      d[idx] = Math.min(255, Math.max(95, base + prism * 0.7));
      d[idx + 1] = Math.min(255, Math.max(95, base + 2 + prism * 0.15));
      d[idx + 2] = Math.min(255, Math.max(100, base + 7 - prism * 0.65));
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Subtle mirror-band ring separation & outer disc bevel line
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.194, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(70, 76, 86, 0.32)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.492, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createDiscMicroTextures(maxAnisotropy: number): {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  const bImg = bCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const bd = bImg.data;
  const rd = rImg.data;
  const half = size * 0.5;

  for (let y = 0; y < size; y++) {
    const dy = (y - half) / half;
    for (let x = 0; x < size; x++) {
      const dx = (x - half) / half;
      const r = Math.hypot(dx, dy);
      const groove = Math.sin(r * 520) * 0.5 + 0.5;
      const trackBand = Math.sin(r * 68) * 0.5 + 0.5;
      const idx = (y * size + x) * 4;

      const bumpVal = Math.floor(110 + groove * 36);
      bd[idx] = bumpVal;
      bd[idx + 1] = bumpVal;
      bd[idx + 2] = bumpVal;
      bd[idx + 3] = 255;

      // Mirror band smoother, pit zone subtly satin-microgrooved
      const roughVal = Math.floor((r < 0.39 ? 16 : 28) + groove * 16 + trackBand * 12);
      rd[idx] = roughVal;
      rd[idx + 1] = roughVal;
      rd[idx + 2] = roughVal;
      rd[idx + 3] = 255;
    }
  }
  bCtx.putImageData(bImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const mk = (c: HTMLCanvasElement) => {
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = maxAnisotropy;
    return t;
  };

  return { bumpMap: mk(bCanvas), roughnessMap: mk(rCanvas) };
}

export function createTrayGrooveTextures(maxAnisotropy: number): PbrTextureSet {
  const size = 512;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  const cImg = cCtx.createImageData(size, size);
  const bImg = bCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const cd = cImg.data;
  const bd = bImg.data;
  const rd = rImg.data;
  const half = size * 0.5;

  for (let y = 0; y < size; y++) {
    const dy = (y - half) / half;
    for (let x = 0; x < size; x++) {
      const dx = (x - half) / half;
      const r = Math.hypot(dx, dy);
      const stipple = hash2(x * 0.9, y * 0.9);
      const inWell = r < 0.93;
      const wellRim = Math.exp(-Math.pow((r - 0.93) / 0.032, 2));
      const rib = inWell ? Math.sin(r * 160) * 0.5 + 0.5 : 0;

      const idx = (y * size + x) * 4;
      const lum = (inWell ? 18 + rib * 3 : 24 + stipple * 8) + wellRim * 14;
      cd[idx] = lum + 2;
      cd[idx + 1] = lum + 1;
      cd[idx + 2] = lum;
      cd[idx + 3] = 255;

      const bump = inWell ? 112 + rib * 24 - wellRim * 45 : 136 + stipple * 28;
      bd[idx] = bump;
      bd[idx + 1] = bump;
      bd[idx + 2] = bump;
      bd[idx + 3] = 255;

      // Satin-smooth inner well, micro-stippled matte outer corners
      const rough = inWell ? 96 + rib * 20 : 158 + stipple * 34;
      rd[idx] = rough;
      rd[idx + 1] = rough;
      rd[idx + 2] = rough;
      rd[idx + 3] = 255;
    }
  }
  cCtx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const mk = (c: HTMLCanvasElement, isColor: boolean) => {
    const t = new THREE.CanvasTexture(c);
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAnisotropy;
    return t;
  };

  return {
    colorMap: mk(cCanvas, true),
    bumpMap: mk(bCanvas, false),
    roughnessMap: mk(rCanvas, false),
  };
}

export function createDiscLabelTexture(
  title: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.34, 0, Math.PI * 2);
  ctx.arc(cx, cy, size * 0.17, 0, Math.PI * 2, true);
  ctx.clip();

  const rad = ctx.createRadialGradient(cx, cy, size * 0.16, cx, cy, size * 0.35);
  rad.addColorStop(0, '#221a14');
  rad.addColorStop(0.6, '#1a1511');
  rad.addColorStop(1, '#2b2017');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(228, 190, 128, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.335, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#f3e7d1';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fontSize = title.length > 12 ? 26 : 36;
  ctx.font = `500 ${fontSize}px "Cinzel", Georgia, serif`;
  ctx.fillText(title.toUpperCase(), cx, cy - size * 0.245);
  ctx.font = '400 17px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = 'rgba(228, 198, 148, 0.78)';
  ctx.fillText('HORTUS ARCHIVE', cx, cy + size * 0.245);
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createMarbleTextures(
  maxAnisotropy: number,
  variant: 'Marble012' | 'Marble016' | 'Marble021' | 'Onyx015' = 'Marble012',
): {
  colorMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const cImg = cCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const bImg = bCtx.createImageData(size, size);
  const cd = cImg.data;
  const rd = rImg.data;
  const bd = bImg.data;

  const isOnyx = variant === 'Onyx015';
  const isWarmMarble = variant === 'Marble016';
  const isAshMarble = variant === 'Marble021';
  const seedShift = isOnyx ? 14.3 : isWarmMarble ? 6.4 : isAshMarble ? 11.1 : 1.7;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * (isOnyx ? 3.2 : 4.5);
      const ny = (y / size) * (isOnyx ? 5.8 : 4.5);
      const warp = fbm(nx + seedShift, ny + 3.2, 4);

      const freqArg = isOnyx
        ? ny * 2.1 + warp * 4.4
        : nx * 1.6 + ny * 0.9 + warp * 3.8;
      const v1 = Math.abs(Math.sin(freqArg * Math.PI));
      const veinPrimary = Math.pow(1.0 - Math.min(v1, 1.0), isOnyx ? 6.0 : 9.0);

      const v2 = Math.abs(Math.sin((nx * 3.1 - ny * 2.2 + warp * 5.2) * Math.PI));
      const veinSecondary = Math.pow(1.0 - Math.min(v2, 1.0), 15.0);

      const baseCloud = fbm(nx * 2.2 + 8.1 + seedShift, ny * 2.2 + 4.3, 3);

      let r = isOnyx ? 11 + baseCloud * 18 : isAshMarble ? 26 + baseCloud * 26 : 20 + baseCloud * 24;
      let g = isOnyx ? 10 + baseCloud * 15 : isAshMarble ? 24 + baseCloud * 23 : 19 + baseCloud * 21;
      let b = isOnyx ? 11 + baseCloud * 13 : isAshMarble ? 23 + baseCloud * 21 : 20 + baseCloud * 19;

      if (isWarmMarble) {
        r += veinPrimary * 145;
        g += veinPrimary * 124;
        b += veinPrimary * 92;
      } else if (isOnyx) {
        r += veinPrimary * 118 + veinSecondary * 165;
        g += veinPrimary * 86 + veinSecondary * 116;
        b += veinPrimary * 48 + veinSecondary * 52;
      } else {
        r += veinPrimary * 130 + veinSecondary * 175;
        g += veinPrimary * 114 + veinSecondary * 132;
        b += veinPrimary * 88 + veinSecondary * 72;
      }

      const idx = (y * size + x) * 4;
      cd[idx] = Math.min(255, r);
      cd[idx + 1] = Math.min(255, g);
      cd[idx + 2] = Math.min(255, b);
      cd[idx + 3] = 255;

      const roughVal = Math.min(
        255,
        Math.max(20, (isOnyx ? 26 : 36) + baseCloud * 28 + veinPrimary * 52),
      );
      rd[idx] = roughVal;
      rd[idx + 1] = roughVal;
      rd[idx + 2] = roughVal;
      rd[idx + 3] = 255;

      const bumpVal = Math.min(255, Math.max(0, 128 + baseCloud * 42 - veinPrimary * 64));
      bd[idx] = bumpVal;
      bd[idx + 1] = bumpVal;
      bd[idx + 2] = bumpVal;
      bd[idx + 3] = 255;
    }
  }

  cCtx.putImageData(cImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.MirroredRepeatWrapping;
  colorMap.wrapT = THREE.MirroredRepeatWrapping;
  colorMap.repeat.set(3, 3);
  colorMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.MirroredRepeatWrapping;
  roughnessMap.wrapT = THREE.MirroredRepeatWrapping;
  roughnessMap.repeat.set(3, 3);
  roughnessMap.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.MirroredRepeatWrapping;
  bumpMap.wrapT = THREE.MirroredRepeatWrapping;
  bumpMap.repeat.set(3, 3);
  bumpMap.anisotropy = maxAnisotropy;

  return { colorMap, roughnessMap, bumpMap };
}

export function createBronzeRoughnessTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const img = ctx.createImageData(size, size);
  const d = img.data;
  for (let y = 0; y < size; y++) {
    const streak = fbm(0.4, y * 0.14, 3);
    for (let x = 0; x < size; x++) {
      const micro = fbm(x * 0.04, y * 0.35, 2);
      const val = Math.min(255, Math.max(40, Math.floor(66 + streak * 55 + micro * 35)));
      const idx = (y * size + x) * 4;
      d[idx] = val;
      d[idx + 1] = val;
      d[idx + 2] = val;
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createLeatherTextures(
  maxAnisotropy: number,
  variant: 'Leather030' | 'Leather037' = 'Leather030',
): PbrTextureSet {
  const size = 512;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  const cImg = cCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const bImg = bCtx.createImageData(size, size);
  const cd = cImg.data;
  const rd = rImg.data;
  const bd = bImg.data;

  const isEspresso = variant === 'Leather030';
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const grain = fbm(x * 0.14, y * 0.14, 4);
      const cell = Math.pow(
        Math.abs(Math.sin(x * 0.34 + grain * 5.2) * Math.cos(y * 0.34 + grain * 5.2)),
        0.72,
      );
      const crease = smoothNoise(x * 0.045, y * 0.045);
      const idx = (y * size + x) * 4;

      const baseR = isEspresso ? 30 : 48;
      const baseG = isEspresso ? 19 : 28;
      const baseB = isEspresso ? 13 : 17;

      const shade = grain * 18 + cell * 18 + crease * 8;
      cd[idx] = Math.min(255, baseR + shade * 1.15);
      cd[idx + 1] = Math.min(255, baseG + shade * 0.78);
      cd[idx + 2] = Math.min(255, baseB + shade * 0.52);
      cd[idx + 3] = 255;

      // Pebble tops catch subtle wax sheen, creases stay deep & velvety
      const roughVal = Math.floor(118 + (1 - cell) * 76 + (1 - crease) * 20);
      rd[idx] = roughVal;
      rd[idx + 1] = roughVal;
      rd[idx + 2] = roughVal;
      rd[idx + 3] = 255;

      const bumpVal = Math.floor(72 + cell * 148 + crease * 24);
      bd[idx] = bumpVal;
      bd[idx + 1] = bumpVal;
      bd[idx + 2] = bumpVal;
      bd[idx + 3] = 255;
    }
  }

  cCtx.putImageData(cImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  const mkTex = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const t = new THREE.CanvasTexture(canvas);
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3, 3);
    t.anisotropy = maxAnisotropy;
    return t;
  };

  return {
    colorMap: mkTex(cCanvas, true),
    bumpMap: mkTex(bCanvas, false),
    roughnessMap: mkTex(rCanvas, false),
  };
}

export function createFurRugTextures(maxAnisotropy: number): PbrTextureSet {
  const size = 256;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  const cImg = cCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const bImg = bCtx.createImageData(size, size);
  const cd = cImg.data;
  const rd = rImg.data;
  const bd = bImg.data;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Heavy woven shearling fur tufts (Fabric084 aesthetic)
      const tuft = fbm(x * 0.34, y * 0.34, 4);
      const fiber = hash2(x * 1.7, y * 1.9);
      const shade = tuft * 0.72 + fiber * 0.28;
      const idx = (y * size + x) * 4;

      cd[idx] = Math.floor(24 + shade * 38);
      cd[idx + 1] = Math.floor(20 + shade * 31);
      cd[idx + 2] = Math.floor(17 + shade * 24);
      cd[idx + 3] = 255;

      const roughVal = Math.floor(215 + fiber * 36);
      rd[idx] = roughVal;
      rd[idx + 1] = roughVal;
      rd[idx + 2] = roughVal;
      rd[idx + 3] = 255;

      const bumpVal = Math.floor(40 + shade * 205);
      bd[idx] = bumpVal;
      bd[idx + 1] = bumpVal;
      bd[idx + 2] = bumpVal;
      bd[idx + 3] = 255;
    }
  }

  cCtx.putImageData(cImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  const mkTex = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const t = new THREE.CanvasTexture(canvas);
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(4, 4);
    t.anisotropy = maxAnisotropy;
    return t;
  };

  return {
    colorMap: mkTex(cCanvas, true),
    bumpMap: mkTex(bCanvas, false),
    roughnessMap: mkTex(rCanvas, false),
  };
}

export function createDustSpriteTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 232, 185, 1.0)');
  grad.addColorStop(0.28, 'rgba(248, 198, 120, 0.55)');
  grad.addColorStop(0.65, 'rgba(218, 152, 74, 0.14)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
