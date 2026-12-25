import * as THREE from 'three';
import { FLOOR_SPACING, PORTFOLIO_PIECES } from './portfolioData';

export interface RainforestAtriumRig {
  root: THREE.Group;
  update: (elapsed: number, delta: number, cameraY: number) => void;
  dispose: () => void;
}

interface SwayNode {
  group: THREE.Object3D;
  phase: number;
  freq: number;
  ampZ: number;
  ampX: number;
  baseRotZ: number;
  baseRotX: number;
}

interface RainDropSeed {
  x: number;
  z: number;
  yOffset: number;
  speed: number;
  len: number;
  phase: number;
}

function createGlassRainStreaksTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, w, h);
  for (let i = 0; i < 65; i++) {
    const x = ((i * 53) % 997) / 997 * w;
    const y = ((i * 137) % 991) / 991 * h;
    const len = 18 + (i % 7) * 14;
    const g = ctx.createLinearGradient(x, y, x - 3, y + len);
    g.addColorStop(0, 'rgba(220, 238, 245, 0)');
    g.addColorStop(0.7, 'rgba(220, 238, 245, 0.16)');
    g.addColorStop(1, 'rgba(240, 250, 255, 0.32)');
    ctx.strokeStyle = g;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 3, y + len);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2.5);
  return tex;
}

function createMistSpriteTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(232, 242, 238, 0.55)');
  grad.addColorStop(0.45, 'rgba(190, 215, 210, 0.22)');
  grad.addColorStop(1, 'rgba(170, 200, 198, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMountainRidgeGeometry(
  width: number,
  height: number,
  seed: number,
  peaks: number,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const halfW = width / 2;
  const halfH = height / 2;

  shape.moveTo(-halfW, -halfH);
  shape.lineTo(-halfW, halfH * 0.25);

  const segs = 48;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const x = -halfW + t * width;
    const ridge =
      Math.sin(t * Math.PI * peaks + seed) * (halfH * 0.28) +
      Math.sin(t * Math.PI * (peaks * 2.3) + seed * 1.7) * (halfH * 0.14) +
      Math.cos(t * Math.PI * 5.1 + seed * 0.6) * (halfH * 0.08);
    const y = halfH * 0.36 + ridge;
    shape.lineTo(x, y);
  }

  shape.lineTo(halfW, -halfH);
  shape.closePath();

  return new THREE.ShapeGeometry(shape);
}

export function createRainforestAtrium(
  bronzeMat: THREE.Material,
): RainforestAtriumRig {
  const root = new THREE.Group();
  root.name = 'RainforestGlassAtrium';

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

  const totalFloors = PORTFOLIO_PIECES.length + 1; // Floor 0 + Levels I..VI
  const topY = 12;
  const bottomY = -(totalFloors - 1) * FLOOR_SPACING - 12;
  const fullSpanH = topY - bottomY;
  const midY = (topY + bottomY) / 2;

  // 1. Exterior Misty Mountain Ranges & Dark Rainforest Cliffs behind the glass
  const farMountainMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x243432,
      roughness: 0.92,
      metalness: 0.02,
      envMapIntensity: 0.45,
    }),
  );
  const midMountainMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1b2b25,
      roughness: 0.88,
      metalness: 0.03,
      envMapIntensity: 0.5,
    }),
  );
  const cliffFaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1b211d,
      roughness: 0.94,
      metalness: 0.04,
      envMapIntensity: 0.4,
    }),
  );

  // Far & mid mountain ridges stacked vertically along the tall tower outside view
  const farRidgeGeo = trackGeo(createMountainRidgeGeometry(34, 24, 1.2, 2.4));
  const midRidgeGeo = trackGeo(createMountainRidgeGeometry(28, 22, 3.8, 3.1));

  for (let m = 0; m < totalFloors + 1; m++) {
    const ry = 2 - m * FLOOR_SPACING;
    const farPeak = new THREE.Mesh(farRidgeGeo, farMountainMat);
    farPeak.position.set(m % 2 === 0 ? -1.4 : 1.6, ry - 4.0, -23.5);
    root.add(farPeak);

    const midPeak = new THREE.Mesh(midRidgeGeo, midMountainMat);
    midPeak.position.set(m % 2 === 0 ? 2.2 : -2.0, ry - 5.5, -17.5);
    root.add(midPeak);
  }

  // Tall sheer basalt cliff crags flanking the waterfall canyon
  const cliffGeo = trackGeo(new THREE.BoxGeometry(7.2, fullSpanH, 4.5));
  const leftCliff = new THREE.Mesh(cliffGeo, cliffFaceMat);
  leftCliff.position.set(-7.6, midY, -14.8);
  leftCliff.rotation.y = 0.22;
  root.add(leftCliff);

  const rightCliff = new THREE.Mesh(cliffGeo, cliffFaceMat);
  rightCliff.position.set(7.4, midY, -15.2);
  rightCliff.rotation.y = -0.24;
  root.add(rightCliff);

  // 2. Continuous Multi-Tier Cascading Waterfall Outside the Glass (animated GLSL shader)
  const waterfallUniforms = {
    uTime: { value: 0 },
  };
  const waterfallMat = trackMat(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: waterfallUniforms,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        void main() {
          // Soft horizontal taper so water curtain blends organically against dark rock cliff
          float edgeX = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);

          // Fast downward rushing cascades (multiple layered speeds)
          vec2 uvFast = vec2(vUv.x * 9.0, vUv.y * 28.0 + uTime * 3.4);
          vec2 uvSlow = vec2(vUv.x * 5.0 + 1.3, vUv.y * 16.0 + uTime * 2.1);

          float streakA = noise(uvFast);
          float streakB = noise(uvSlow);
          float ribbon = smoothstep(0.35, 0.85, streakA * 0.6 + streakB * 0.45);

          // Periodic ledge foam surges down the tall tower height
          float tierWave = pow(max(0.0, sin(vUv.y * 24.0 + uTime * 1.4)), 6.0);

          vec3 deepWater = vec3(0.32, 0.48, 0.49);
          vec3 foamCol = vec3(0.88, 0.94, 0.93);
          vec3 sunlitFoam = vec3(1.0, 0.93, 0.82);

          vec3 col = mix(deepWater, foamCol, clamp(ribbon * 0.85 + tierWave * 0.45, 0.0, 1.0));
          col = mix(col, sunlitFoam, streakA * 0.24);

          float alpha = edgeX * clamp(0.45 + ribbon * 0.48 + tierWave * 0.2, 0.0, 0.92);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }),
  );

  const mainFall = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(3.2, fullSpanH, 1, 1)),
    waterfallMat,
  );
  mainFall.position.set(2.35, midY, -14.2);
  root.add(mainFall);

  const secondaryFall = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.65, fullSpanH, 1, 1)),
    waterfallMat,
  );
  secondaryFall.position.set(-2.95, midY, -16.4);
  root.add(secondaryFall);

  // Soft rising waterfall mist clouds outside glass corridors
  const mistTex = createMistSpriteTexture();
  textures.push(mistTex);
  const mistMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: mistTex,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    }),
  );
  const mistGeo = trackGeo(new THREE.PlaneGeometry(6.8, 3.6));
  const mistNodes: { mesh: THREE.Mesh; baseX: number; baseY: number; phase: number }[] = [];

  for (let b = 0; b < totalFloors - 1; b++) {
    const corrMidY = -(b + 0.5) * FLOOR_SPACING;
    const mist = new THREE.Mesh(mistGeo, mistMat);
    const mx = b % 2 === 0 ? 1.8 : -2.2;
    mist.position.set(mx, corrMidY - 2.6, -12.6);
    root.add(mist);
    mistNodes.push({ mesh: mist, baseX: mx, baseY: corrMidY - 2.6, phase: b * 1.9 });
  }

  // 3. Wind-Swaying Rainforest Trees & Tropical Fronds Outside the Glass Bays
  const trunkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2a1f16,
      roughness: 0.9,
      metalness: 0.02,
    }),
  );
  const foliageDarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e3c24,
      roughness: 0.68,
      metalness: 0.03,
      side: THREE.DoubleSide,
    }),
  );
  const foliageLushMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2d542e,
      roughness: 0.62,
      metalness: 0.04,
      side: THREE.DoubleSide,
    }),
  );
  const foliageSunMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x456b32,
      roughness: 0.58,
      metalness: 0.04,
      side: THREE.DoubleSide,
    }),
  );

  // Curved tropical palm/fern frond geometry
  const frondShape = new THREE.Shape();
  frondShape.moveTo(0, 0);
  frondShape.bezierCurveTo(0.28, 0.45, 0.42, 1.35, 0.0, 2.35);
  frondShape.bezierCurveTo(-0.42, 1.35, -0.28, 0.45, 0, 0);
  const frondGeo = trackGeo(new THREE.ShapeGeometry(frondShape, 6));
  // Arch the frond outward gracefully along Y
  const fPos = frondGeo.attributes.position;
  for (let i = 0; i < fPos.count; i++) {
    const fy = fPos.getY(i);
    const t = fy / 2.35;
    fPos.setZ(i, t * t * 0.72);
  }
  frondGeo.computeVertexNormals();

  const canopyBlobGeo = trackGeo(new THREE.DodecahedronGeometry(1.15, 1));
  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.19, 6.2, 8));

  const swayNodes: SwayNode[] = [];

  for (let b = 0; b < totalFloors - 1; b++) {
    const corrMidY = -(b + 0.5) * FLOOR_SPACING;

    // 4 rainforest tree clusters flanking each glass corridor outside (-5.8 .. -11.8)
    const treeSpecs: [number, number, number, number, number][] = [
      [-3.9, corrMidY - 5.2, -6.4, 1.05, 0.25],
      [3.95, corrMidY - 4.8, -6.8, 1.12, 1.45],
      [-2.1, corrMidY - 6.0, -9.8, 1.35, 2.75],
      [1.2, corrMidY - 5.7, -10.6, 1.28, 4.1],
    ];

    for (const [tx, ty, tz, scale, phase] of treeSpecs) {
      const treeGroup = new THREE.Group();
      treeGroup.position.set(tx, ty, tz);
      treeGroup.scale.setScalar(scale);

      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = 3.0;
      trunk.rotation.z = (tx < 0 ? -1 : 1) * 0.09;
      treeGroup.add(trunk);

      const crownGroup = new THREE.Group();
      crownGroup.position.set((tx < 0 ? -1 : 1) * -0.25, 5.8, 0);

      // Multi-layered lush canopy clusters
      const crownOffsets: [number, number, number, number, THREE.Material][] = [
        [0, 0.4, 0, 1.15, foliageLushMat],
        [-0.85, 0.15, 0.25, 0.88, foliageDarkMat],
        [0.85, 0.22, -0.2, 0.92, foliageSunMat],
        [0.1, 0.85, -0.15, 0.78, foliageSunMat],
      ];
      for (const [cx, cy, cz, cs, mat] of crownOffsets) {
        const blob = new THREE.Mesh(canopyBlobGeo, mat);
        blob.position.set(cx, cy, cz);
        blob.scale.set(cs * 1.15, cs * 0.72, cs);
        crownGroup.add(blob);
      }

      // 6 tropical palm fronds radiating from crown that flutter in wind
      for (let f = 0; f < 6; f++) {
        const fPivot = new THREE.Group();
        fPivot.rotation.y = (f / 6) * Math.PI * 2 + phase;
        const frond = new THREE.Mesh(
          frondGeo,
          f % 2 === 0 ? foliageLushMat : foliageSunMat,
        );
        frond.rotation.x = 0.78 + (f % 3) * 0.12;
        fPivot.add(frond);
        crownGroup.add(fPivot);

        swayNodes.push({
          group: fPivot,
          phase: phase + f * 0.9,
          freq: 1.65 + (f % 3) * 0.35,
          ampZ: 0.045,
          ampX: 0.075,
          baseRotZ: 0,
          baseRotX: 0,
        });
      }

      treeGroup.add(crownGroup);
      root.add(treeGroup);

      swayNodes.push({
        group: crownGroup,
        phase,
        freq: 0.95 + (b % 2) * 0.2,
        ampZ: 0.055,
        ampX: 0.032,
        baseRotZ: 0,
        baseRotX: 0,
      });
    }
  }

  // 4. Floor-to-Ceiling Bronze-Mullioned Glass Panes in the In-Between Corridors
  const rainGlassTex = createGlassRainStreaksTexture();
  textures.push(rainGlassTex);

  const glassPaneMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xb0cad0,
      map: rainGlassTex,
      metalness: 0.04,
      roughness: 0.06,
      ior: 1.52,
      transparent: true,
      opacity: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.9,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  // Between each work hall (say -2.65 below upper hall down to +3.76 above lower hall -> ~11.6m bay)
  const bayHeight = FLOOR_SPACING - 6.35; // ~11.65m tall glass bay between halls
  const glassBayGeo = trackGeo(new THREE.PlaneGeometry(8.9, bayHeight));
  const vMullionGeo = trackGeo(new THREE.BoxGeometry(0.065, bayHeight, 0.09));
  const hTransomGeo = trackGeo(new THREE.BoxGeometry(8.9, 0.075, 0.11));

  for (let b = 0; b < totalFloors - 1; b++) {
    const upperFloorY = -b * FLOOR_SPACING;
    const lowerFloorY = -(b + 1) * FLOOR_SPACING;
    const upperLimit = b === 0 ? upperFloorY - 1.5 : upperFloorY - 2.65;
    const lowerLimit = lowerFloorY + 3.76;
    const bayH = upperLimit - lowerLimit;
    const bayCenterY = (upperLimit + lowerLimit) / 2;

    const glassMesh = new THREE.Mesh(glassBayGeo, glassPaneMat);
    glassMesh.position.set(0, bayCenterY, -3.86);
    glassMesh.scale.y = bayH / bayHeight;
    glassMesh.renderOrder = 2;
    root.add(glassMesh);

    // Tall vertical bronze mullions framing the architectural glass bay
    for (const mx of [-3.3, -1.1, 1.1, 3.3]) {
      const m = new THREE.Mesh(vMullionGeo, bronzeMat);
      m.position.set(mx, bayCenterY, -3.84);
      m.scale.y = bayH / bayHeight;
      root.add(m);
    }

    // Horizontal bronze transoms splitting the tall corridor glass
    for (const frac of [-0.28, 0.28]) {
      const t = new THREE.Mesh(hTransomGeo, bronzeMat);
      t.position.set(0, bayCenterY + bayH * frac, -3.84);
      root.add(t);
    }
  }

  // 5. Continuous Wind-Driven Rainfall Outside the Glass (wraps relative to cameraY)
  const rainCount = 460;
  const rainGeo = trackGeo(new THREE.PlaneGeometry(0.0085, 0.62));
  const rainMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xdcebf2,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const rainInstanced = new THREE.InstancedMesh(rainGeo, rainMat, rainCount);
  rainInstanced.frustumCulled = false;

  const rainSeeds: RainDropSeed[] = [];
  for (let i = 0; i < rainCount; i++) {
    rainSeeds.push({
      x: (((i * 73) % 1000) / 1000 - 0.5) * 14.5,
      z: -4.4 - (((i * 41) % 1000) / 1000) * 9.5,
      yOffset: (((i * 197) % 1000) / 1000 - 0.5) * 26.0,
      speed: 14.5 + ((i * 29) % 100) * 0.08,
      len: 0.72 + ((i * 17) % 100) / 140,
      phase: ((i * 31) % 100) * 0.06,
    });
  }
  root.add(rainInstanced);

  const dummy = new THREE.Object3D();

  return {
    root,
    update: (elapsed: number, _delta: number, cameraY: number) => {
      waterfallUniforms.uTime.value = elapsed;

      // Scroll subtle rain streaks slowly down the glass panes
      rainGlassTex.offset.y = -(elapsed * 0.22) % 1;
      rainGlassTex.offset.x = (elapsed * 0.025) % 1;

      // Sway rainforest crowns & fronds in natural wind gusts
      for (let i = 0; i < swayNodes.length; i++) {
        const node = swayNodes[i];
        const gust =
          Math.sin(elapsed * node.freq + node.phase) +
          0.42 * Math.sin(elapsed * node.freq * 1.85 + node.phase * 1.4);
        node.group.rotation.z = node.baseRotZ + gust * node.ampZ;
        node.group.rotation.x =
          node.baseRotX + Math.cos(elapsed * node.freq * 0.8 + node.phase) * node.ampX;
      }

      // Gentle rising mist plumes near waterfalls
      for (let i = 0; i < mistNodes.length; i++) {
        const m = mistNodes[i];
        m.mesh.position.x = m.baseX + Math.sin(elapsed * 0.24 + m.phase) * 0.45;
        m.mesh.position.y = m.baseY + Math.cos(elapsed * 0.32 + m.phase) * 0.22;
      }

      // Diagonal wind-driven rainfall falling continuously outside the glass
      const windTilt = -0.14 - Math.sin(elapsed * 0.45) * 0.03;
      const span = 26;
      for (let i = 0; i < rainCount; i++) {
        const s = rainSeeds[i];
        const rawY = (((s.yOffset - elapsed * s.speed) % span) + span) % span - span / 2;
        const ry = cameraY + rawY;
        const rx = s.x + Math.sin(elapsed * 0.6 + s.phase) * 0.25 + rawY * 0.14;

        dummy.position.set(rx, ry, s.z);
        dummy.rotation.set(0, 0, windTilt);
        dummy.scale.set(1, s.len, 1);
        dummy.updateMatrix();
        rainInstanced.setMatrixAt(i, dummy.matrix);
      }
      rainInstanced.instanceMatrix.needsUpdate = true;
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
