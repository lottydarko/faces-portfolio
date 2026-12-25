import * as THREE from 'three';
import { VIDEO_SLOTS } from './assetManifest';
import {
  createBronzeRoughnessTexture,
  createMarbleTextures,
  createThousandWaysCoverCanvas,
  hydrateTextureSlot,
} from './textures';

export interface HeroGate3DRig {
  root: THREE.Group;
  update: (elapsed: number, towerY: number) => void;
  dispose: () => void;
}

interface TextPlaneSpec {
  canvas: HTMLCanvasElement;
  paintFn: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
}

export function createHeroGate3D(maxAnisotropy: number): HeroGate3DRig {
  const root = new THREE.Group();
  root.name = 'HeroGate3D';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // 1. Dark Onyx (Onyx015) back gate wall + warm backlit halo
  const onyxMaps = createMarbleTextures(maxAnisotropy, 'Onyx015');
  onyxMaps.colorMap.repeat.set(2, 1.5);
  onyxMaps.roughnessMap.repeat.set(2, 1.5);
  onyxMaps.bumpMap.repeat.set(2, 1.5);
  const bronzeRough = createBronzeRoughnessTexture(maxAnisotropy);
  textures.push(onyxMaps.colorMap, onyxMaps.roughnessMap, onyxMaps.bumpMap, bronzeRough);

  const onyxMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: onyxMaps.colorMap,
      roughnessMap: onyxMaps.roughnessMap,
      bumpMap: onyxMaps.bumpMap,
      bumpScale: 0.018,
      roughness: 0.24,
      metalness: 0.1,
      clearcoat: 0.75,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.35,
    }),
  );
  hydrateTextureSlot(onyxMat, 'Onyx015', [2, 1.5], maxAnisotropy);

  const onyxWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(6.4, 4.35, 0.28)),
    onyxMat,
  );
  onyxWall.position.set(0, 0.45, -3.78);
  onyxWall.receiveShadow = true;
  root.add(onyxWall);

  const bronzeTrimMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xb08d57,
      metalness: 1.0,
      roughness: 0.26,
      roughnessMap: bronzeRough,
      envMapIntensity: 1.55,
    }),
  );
  hydrateTextureSlot(bronzeTrimMat, 'Metal017', [2, 2], maxAnisotropy);

  const onyxCrown = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(6.62, 0.16, 0.36)),
    bronzeTrimMat,
  );
  onyxCrown.position.set(0, 2.7, -3.74);
  root.add(onyxCrown);

  const onyxPlinth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(6.58, 0.18, 0.34)),
    bronzeTrimMat,
  );
  onyxPlinth.position.set(0, -1.36, -3.74);
  root.add(onyxPlinth);

  // Warm golden backlight glow washing out behind THE GATE portal
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 256;
  glowCanvas.height = 256;
  const gCtx = glowCanvas.getContext('2d')!;
  const gRad = gCtx.createRadialGradient(128, 128, 16, 128, 128, 126);
  gRad.addColorStop(0, 'rgba(255, 206, 128, 0.65)');
  gRad.addColorStop(0.55, 'rgba(220, 146, 62, 0.26)');
  gRad.addColorStop(1, 'rgba(220, 146, 62, 0)');
  gCtx.fillStyle = gRad;
  gCtx.fillRect(0, 0, 256, 256);
  const gateGlowTex = new THREE.CanvasTexture(glowCanvas);
  gateGlowTex.colorSpace = THREE.SRGBColorSpace;
  textures.push(gateGlowTex);

  const gateGlowMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(7.2, 4.6)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: gateGlowTex,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    ),
  );
  gateGlowMesh.position.set(0, 0.45, -3.59);
  root.add(gateGlowMesh);

  const gateLight = new THREE.PointLight(0xffb866, 2.2, 11.5, 1.5);
  gateLight.position.set(0, 0.65, -2.55);
  root.add(gateLight);

  // 2. Fast-cut silent 3D reel behind the standing bronze letters
  // Clean single images only (no text slides, no collages; sole exception: A Thousand Ways cover)
  const reelTextures: THREE.Texture[] = [];

  // Frame A: Real uploaded Faces cover art
  const facesCoverTex = new THREE.TextureLoader().load(
    '/assets/aistudio/faces-cover-art_82b3e161.jpg',
    (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAnisotropy;
    },
  );
  facesCoverTex.colorSpace = THREE.SRGBColorSpace;
  reelTextures.push(facesCoverTex);
  textures.push(facesCoverTex);

  // Frame B: A Thousand Ways cover (explicitly permitted single-cover exception)
  const thousandWaysCanvas = createThousandWaysCoverCanvas();
  const thousandWaysTex = new THREE.CanvasTexture(thousandWaysCanvas);
  thousandWaysTex.colorSpace = THREE.SRGBColorSpace;
  thousandWaysTex.anisotropy = maxAnisotropy;
  reelTextures.push(thousandWaysTex);
  textures.push(thousandWaysTex);

  // Extract clean single photographic frames from real uploaded work videos (seeking past intros)
  const videoCaptures: { url: string; timeSec: number }[] = [
    { url: VIDEO_SLOTS.faces, timeSec: 1.8 },
    { url: VIDEO_SLOTS.stuckInTheWind, timeSec: 14.0 },
    { url: VIDEO_SLOTS.legacyAmericano, timeSec: 11.5 },
    { url: VIDEO_SLOTS.ninetyNine, timeSec: 22.0 },
    { url: VIDEO_SLOTS.whiteNoiseClip, timeSec: 12.0 },
  ];

  let disposed = false;
  const probeVideos: HTMLVideoElement[] = [];

  for (const cap of videoCaptures) {
    const c = document.createElement('canvas');
    c.width = 640;
    c.height = 360;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    textures.push(tex);

    const v = document.createElement('video');
    v.muted = true;
    v.playsInline = true;
    v.preload = 'metadata';
    v.crossOrigin = 'anonymous';
    v.src = cap.url;
    probeVideos.push(v);

    const onLoadedMeta = () => {
      if (disposed) return;
      const targetTime = Math.min(cap.timeSec, Math.max(0.5, (v.duration || 10) * 0.42));
      v.currentTime = targetTime;
    };
    const onSeeked = () => {
      if (disposed) return;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.drawImage(v, 0, 0, c.width, c.height);
        tex.needsUpdate = true;
        if (!reelTextures.includes(tex)) {
          reelTextures.push(tex);
        }
      }
      v.removeEventListener('loadedmetadata', onLoadedMeta);
      v.removeEventListener('seeked', onSeeked);
      v.removeAttribute('src');
      v.load();
    };
    v.addEventListener('loadedmetadata', onLoadedMeta);
    v.addEventListener('seeked', onSeeked);
  }

  const reelMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: reelTextures[0],
      color: 0xe6d4bc,
      transparent: true,
      opacity: 0.78,
    }),
  );
  const reelPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(5.1, 2.86)),
    reelMat,
  );
  reelPlane.position.set(0, 0.45, -3.48);
  root.add(reelPlane);

  // Subtle bronze aperture frame surrounding the Gate reel
  const apertureFrameMat = bronzeTrimMat;
  const topBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.26, 0.06, 0.08)), apertureFrameMat);
  topBar.position.set(0, 1.9, -3.46);
  root.add(topBar);
  const botBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.26, 0.06, 0.08)), apertureFrameMat);
  botBar.position.set(0, -1.0, -3.46);
  root.add(botBar);

  // 3. Huge 3D Volumetric Bronze Letters Standing Inside THE GATE Hall (z = -1.18)
  // Built as multi-slice solid 3D extruded metallic relief so they catch golden-hour light & cast shadows
  const paintSpecs: TextPlaneSpec[] = [];

  const titleCanvas = document.createElement('canvas');
  titleCanvas.width = 2048;
  titleCanvas.height = 512;
  const paintTitle = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.clearRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 228px "Big Shoulders Stencil Display", Impact, sans-serif';
    ctx.fillText('JOLAADE ADELEYE', w / 2, h / 2 + 8);
  };
  paintSpecs.push({ canvas: titleCanvas, paintFn: paintTitle });

  const subCanvas = document.createElement('canvas');
  subCanvas.width = 1600;
  subCanvas.height = 220;
  const paintSub = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.clearRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = '500 56px "Cinzel", Georgia, serif';
    ctx.fillText('2 0 2 7   P R O F E S S I O N A L   P O R T F O L I O', w / 2, h / 2 + 2);
  };
  paintSpecs.push({ canvas: subCanvas, paintFn: paintSub });

  for (const spec of paintSpecs) {
    spec.paintFn(
      spec.canvas.getContext('2d')!,
      spec.canvas.width,
      spec.canvas.height,
    );
  }

  const titleAlphaTex = new THREE.CanvasTexture(titleCanvas);
  titleAlphaTex.anisotropy = maxAnisotropy;
  const subAlphaTex = new THREE.CanvasTexture(subCanvas);
  subAlphaTex.anisotropy = maxAnisotropy;
  textures.push(titleAlphaTex, subAlphaTex);

  // Refresh cleanly once web fonts finish loading
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    document.fonts.ready.then(() => {
      if (disposed) return;
      for (const spec of paintSpecs) {
        spec.paintFn(
          spec.canvas.getContext('2d')!,
          spec.canvas.width,
          spec.canvas.height,
        );
      }
      titleAlphaTex.needsUpdate = true;
      subAlphaTex.needsUpdate = true;
    });
  }

  const letterFrontMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xc8a368,
      metalness: 1.0,
      roughness: 0.22,
      roughnessMap: bronzeRough,
      clearcoat: 0.4,
      clearcoatRoughness: 0.25,
      alphaMap: titleAlphaTex,
      alphaTest: 0.48,
      envMapIntensity: 1.7,
    }),
  );

  const letterSideMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6f532c,
      metalness: 1.0,
      roughness: 0.42,
      roughnessMap: bronzeRough,
      alphaMap: titleAlphaTex,
      alphaTest: 0.48,
      envMapIntensity: 1.15,
    }),
  );

  const subFrontMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb08d57,
      metalness: 1.0,
      roughness: 0.28,
      roughnessMap: bronzeRough,
      alphaMap: subAlphaTex,
      alphaTest: 0.46,
      envMapIntensity: 1.45,
    }),
  );

  const subSideMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x5c4424,
      metalness: 1.0,
      roughness: 0.45,
      alphaMap: subAlphaTex,
      alphaTest: 0.46,
    }),
  );

  const gateLettersGroup = new THREE.Group();
  gateLettersGroup.position.set(0, 0.28, -1.18);

  // 14 extruded bronze slices forming real 0.14m physical depth
  const titleGeo = trackGeo(new THREE.PlaneGeometry(4.35, 1.08));
  const sliceCount = 14;
  for (let s = 0; s < sliceCount; s++) {
    const isFront = s === sliceCount - 1;
    const m = new THREE.Mesh(titleGeo, isFront ? letterFrontMat : letterSideMat);
    m.position.z = -0.07 + (s / (sliceCount - 1)) * 0.14;
    if (s === 0 || isFront) {
      m.castShadow = true;
    }
    gateLettersGroup.add(m);
  }

  // Carved bronze divider rule below the name
  const dividerBar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.45, 0.016, 0.08)),
    bronzeTrimMat,
  );
  dividerBar.position.set(0, -0.46, 0);
  gateLettersGroup.add(dividerBar);

  // "2027 PROFESSIONAL PORTFOLIO" carved in 3D bronze underneath
  const subGeo = trackGeo(new THREE.PlaneGeometry(3.2, 0.44));
  const subSlices = 6;
  for (let s = 0; s < subSlices; s++) {
    const isFront = s === subSlices - 1;
    const m = new THREE.Mesh(subGeo, isFront ? subFrontMat : subSideMat);
    m.position.set(0, -0.74, -0.03 + (s / (subSlices - 1)) * 0.06);
    gateLettersGroup.add(m);
  }

  root.add(gateLettersGroup);

  let currentSlideIdx = -1;

  return {
    root,
    update: (elapsed: number, towerY: number) => {
      const visible = towerY > -15;
      root.visible = visible;
      if (!visible) return;

      // Subtle architectural presence breathing on the 3D bronze gate lettering
      gateLettersGroup.position.y = 0.28 + Math.sin(elapsed * 0.48) * 0.018;
      gateLight.intensity = 2.0 + Math.sin(elapsed * 0.9) * 0.18;

      if (reelTextures.length > 0) {
        const nextSlide = Math.floor(elapsed / 0.92) % reelTextures.length;
        if (nextSlide !== currentSlideIdx) {
          currentSlideIdx = nextSlide;
          reelMat.map = reelTextures[nextSlide];
          reelMat.needsUpdate = true;
        }
      }
    },
    dispose: () => {
      disposed = true;
      for (const v of probeVideos) {
        v.removeAttribute('src');
        v.load();
      }
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
