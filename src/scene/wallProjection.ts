import * as THREE from 'three';
import type { PortfolioPiece } from './portfolioData';
import { createMarbleTextures } from './textures';

export interface WallProjectionRig {
  root: THREE.Group;
  setPieceVideo: (pieceId: string, url: string) => void;
  update: (
    piece: PortfolioPiece | null,
    floorY: number,
    opacity: number,
    playing: boolean,
    elapsed: number,
  ) => void;
  dispose: () => void;
}

export function createHallWrapCurve(): THREE.CatmullRomCurve3 {
  return new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-4.68, 0, 0.45),
      new THREE.Vector3(-4.56, 0, -1.75),
      new THREE.Vector3(-3.32, 0, -3.45),
      new THREE.Vector3(0.0, 0, -3.62),
      new THREE.Vector3(3.32, 0, -3.45),
      new THREE.Vector3(4.56, 0, -1.75),
      new THREE.Vector3(4.68, 0, 0.45),
    ],
    false,
    'catmullrom',
    0.45,
  );
}

export function createCurvedRibbonGeometry(
  curve: THREE.CatmullRomCurve3,
  height: number,
  centerY: number,
  normalOffset: number,
  segments = 76,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const halfH = height / 2;
  const pt = new THREE.Vector3();
  const tan = new THREE.Vector3();

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    curve.getPointAt(t, pt);
    curve.getTangentAt(t, tan);

    // Inward normal pointing into the hall atrium
    const nx = -tan.z;
    const nz = tan.x;
    const invLen = 1 / Math.max(0.0001, Math.hypot(nx, nz));
    const inX = nx * invLen;
    const inZ = nz * invLen;

    const px = pt.x + inX * normalOffset;
    const pz = pt.z + inZ * normalOffset;

    // Bottom vertex, then Top vertex
    positions.push(px, centerY - halfH, pz);
    normals.push(inX, 0, inZ);
    uvs.push(t, 0);

    positions.push(px, centerY + halfH, pz);
    normals.push(inX, 0, inZ);
    uvs.push(t, 1);
  }

  for (let i = 0; i < segments; i++) {
    const b0 = i * 2;
    const t0 = i * 2 + 1;
    const b1 = (i + 1) * 2;
    const t1 = (i + 1) * 2 + 1;
    indices.push(b0, b1, t1, b0, t1, t0);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}

export function createWallProjection(
  pieces: PortfolioPiece[],
  maxAnisotropy: number,
): WallProjectionRig {
  const root = new THREE.Group();
  root.name = 'HallCurvedWallProjector';

  const { colorMap: marbleTex, roughnessMap: marbleRough } =
    createMarbleTextures(maxAnisotropy);
  marbleTex.repeat.set(3.2, 1.0);

  // Offscreen <video> playing real uploaded MP4 files per hall
  const video = document.createElement('video');
  video.loop = true;
  video.playsInline = true;
  video.muted = true;
  video.preload = 'auto';
  video.crossOrigin = 'anonymous';

  const videoTexture = new THREE.VideoTexture(video);
  videoTexture.colorSpace = THREE.SRGBColorSpace;
  videoTexture.minFilter = THREE.LinearFilter;
  videoTexture.magFilter = THREE.LinearFilter;
  videoTexture.generateMipmaps = false;

  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = 256;
  haloCanvas.height = 256;
  const hCtx = haloCanvas.getContext('2d')!;
  const haloGrad = hCtx.createRadialGradient(128, 128, 44, 128, 128, 126);
  haloGrad.addColorStop(0, 'rgba(255, 218, 168, 0.04)');
  haloGrad.addColorStop(0.68, 'rgba(232, 174, 102, 0.09)');
  haloGrad.addColorStop(1, 'rgba(232, 174, 102, 0)');
  hCtx.fillStyle = haloGrad;
  hCtx.fillRect(0, 0, 256, 256);
  const haloTexture = new THREE.CanvasTexture(haloCanvas);
  haloTexture.colorSpace = THREE.SRGBColorSpace;

  const wrapCurve = createHallWrapCurve();
  const wallH = 3.84;
  const screenCenterY = 0.685;

  // Curved cyclorama screen wrapping smoothly from left side wall -> back wall -> right side wall
  const projGeo = createCurvedRibbonGeometry(wrapCurve, wallH, screenCenterY, 0.08, 76);

  const projMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    uniforms: {
      uMap: { value: videoTexture },
      uMarble: { value: marbleTex },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uVideoAspect: { value: 16 / 9 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform sampler2D uMarble;
      uniform float uTime;
      uniform float uOpacity;
      uniform float uVideoAspect;
      varying vec2 vUv;

      void main() {
        // Gentle optical edge feather along top/bottom bronze trim & front-column side borders
        float edgeX = smoothstep(0.0, 0.035, vUv.x) * smoothstep(1.0, 0.965, vUv.x);
        float edgeY = smoothstep(0.0, 0.024, vUv.y) * smoothstep(1.0, 0.976, vUv.y);
        vec2 centered = vUv - 0.5;
        float sideSoft = 1.0 - smoothstep(0.32, 0.52, abs(centered.x)) * 0.16;
        float mask = edgeX * edgeY * sideSoft;

        // Immersive curved theatre mapping:
        // Keep central portrait/back-wall composition natural & undistorted while letting
        // the wide wings bend naturally around the curved side walls.
        vec2 sampleUv = vUv;
        if (uVideoAspect < 1.0) {
          // Portrait source (e.g. Faces 9:16): smoothly span the central horizon vertically
          float ySpan = mix(1.0, uVideoAspect, 0.48);
          sampleUv.y = (vUv.y - 0.5) * ySpan + 0.5;
        } else {
          // Landscape source: slight gentle panoramic stretch across wings so heads/actors stay uncropped
          float xEase = mix(vUv.x, smoothstep(0.0, 1.0, vUv.x), 0.12);
          sampleUv.x = xEase;
        }
        sampleUv = clamp(sampleUv, 0.002, 0.998);

        // Subtle cinema projector lamp breath
        float flicker = 1.0
          + 0.01 * sin(uTime * 11.4)
          + 0.006 * sin(uTime * 27.9);

        vec3 videoCol = texture2D(uMap, sampleUv).rgb;
        vec3 cinemaCol = pow(max(videoCol, vec3(0.0)), vec3(1.02)) * 1.08;

        // Projector-on-marble stone texture stronger at center back wall, softer on curved wings
        vec3 marbleSample = texture2D(uMarble, vUv * vec2(3.2, 1.0) + vec2(0.1, 0.15)).rgb;
        float stoneLuma = dot(marbleSample, vec3(0.299, 0.587, 0.114));
        float centerWeight = 1.0 - smoothstep(0.15, 0.48, abs(centered.x));
        float grainStrength = mix(0.65, 1.0, centerWeight);
        float stoneGrain = mix(0.84, 1.10, smoothstep(0.03, 0.22, stoneLuma) * grainStrength);

        vec3 projected = cinemaCol * stoneGrain * flicker;
        float alpha = mask * uOpacity * 0.92;

        gl_FragColor = vec4(projected, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

  const projMesh = new THREE.Mesh(projGeo, projMat);
  root.add(projMesh);

  // Subtle curved perimeter glow across back & sides
  const haloGeo = createCurvedRibbonGeometry(wrapCurve, wallH + 0.4, screenCenterY, 0.055, 64);
  const haloMat = new THREE.MeshBasicMaterial({
    map: haloTexture,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const haloMesh = new THREE.Mesh(haloGeo, haloMat);
  root.add(haloMesh);

  // Gentle warm spill light casting back-edge illumination onto the foreground package
  const spillLight = new THREE.PointLight(0xffd79e, 0, 8.8, 1.65);
  spillLight.position.set(0, 0.55, -2.35);
  root.add(spillLight);

  const customVideoUrls = new Map<string, string>();
  for (const p of pieces) {
    if (p.videoUrl) customVideoUrls.set(p.id, p.videoUrl);
  }

  let activePieceId: string | null = null;
  let hasRealVideo = false;
  let isPlaying = false;
  let playPending = false;
  const objectUrls: string[] = [];

  const updateVideoAspect = () => {
    if (video.videoWidth > 0 && video.videoHeight > 0) {
      projMat.uniforms.uVideoAspect.value = video.videoWidth / video.videoHeight;
    }
  };
  video.addEventListener('loadedmetadata', updateVideoAspect);

  const onCanPlay = () => {
    updateVideoAspect();
    if (playPending && hasRealVideo && video.paused) {
      video.muted = true;
      video.play().catch(() => {});
    }
  };
  video.addEventListener('canplay', onCanPlay);

  const firstVideo = customVideoUrls.values().next().value;
  if (firstVideo) {
    video.src = firstVideo;
    video.load();
  }

  const syncPieceSource = (piece: PortfolioPiece) => {
    const mp4 = customVideoUrls.get(piece.id);
    if (mp4) {
      hasRealVideo = true;
      if (video.getAttribute('data-piece') !== piece.id) {
        video.setAttribute('data-piece', piece.id);
        video.src = mp4;
        video.muted = true;
        video.load();
      }
    } else {
      hasRealVideo = false;
      if (!video.paused) video.pause();
      video.removeAttribute('data-piece');
    }
  };

  return {
    root,
    setPieceVideo: (pieceId: string, url: string) => {
      if (url.startsWith('blob:')) objectUrls.push(url);
      customVideoUrls.set(pieceId, url);
      if (activePieceId === pieceId) {
        const match = pieces.find((p) => p.id === pieceId);
        if (match) {
          video.removeAttribute('data-piece');
          syncPieceSource(match);
          if (isPlaying && hasRealVideo) {
            video.muted = true;
            video.play().catch(() => {});
          }
        }
      }
    },
    update: (
      piece: PortfolioPiece | null,
      floorY: number,
      opacity: number,
      playing: boolean,
      elapsed: number,
    ) => {
      if (piece && activePieceId !== piece.id) {
        if (!video.paused) video.pause();
        activePieceId = piece.id;
        isPlaying = false;
        playPending = false;
        syncPieceSource(piece);
      }

      const clampedOpacity = Math.max(0, Math.min(1, opacity));
      const visible =
        Boolean(piece) && hasRealVideo && clampedOpacity > 0.004 && floorY < -1;
      root.visible = visible;
      root.position.y = floorY;

      if (!piece || !hasRealVideo || !visible) {
        playPending = false;
        if (isPlaying) {
          isPlaying = false;
          if (!video.paused) video.pause();
        }
        spillLight.intensity = 0;
        return;
      }

      playPending = playing;
      if (playing && !isPlaying) {
        isPlaying = true;
        video.muted = true;
        video.play().catch(() => {});
      } else if (!playing && isPlaying) {
        isPlaying = false;
        if (!video.paused) {
          video.pause();
        }
      }

      const flicker =
        1 +
        0.012 * Math.sin(elapsed * 11.4) +
        0.007 * Math.sin(elapsed * 27.9);

      projMat.uniforms.uTime.value = elapsed;
      projMat.uniforms.uOpacity.value = clampedOpacity;
      haloMat.opacity = clampedOpacity * 0.32 * flicker;
      spillLight.intensity = clampedOpacity * 0.48 * flicker;
    },
    dispose: () => {
      video.removeEventListener('loadedmetadata', updateVideoAspect);
      video.removeEventListener('canplay', onCanPlay);
      video.pause();
      video.removeAttribute('src');
      video.load();
      videoTexture.dispose();
      haloTexture.dispose();
      marbleTex.dispose();
      marbleRough.dispose();
      projGeo.dispose();
      projMat.dispose();
      haloGeo.dispose();
      haloMat.dispose();
      for (const u of objectUrls) URL.revokeObjectURL(u);
    },
  };
}
