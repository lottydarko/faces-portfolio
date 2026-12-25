import * as THREE from 'three';
import type { StickerBrand } from './portfolioData';
import { createLogoChipTexture } from './textures';

export interface LogoChipRig {
  root: THREE.Group;
  setGhostFade: (fade: number) => void;
  dispose: () => void;
}

function createRoundedSquareShape(size: number, radius: number): THREE.Shape {
  const half = size / 2;
  const r = Math.min(radius, half * 0.48);
  const s = new THREE.Shape();
  s.moveTo(-half + r, -half);
  s.lineTo(half - r, -half);
  s.quadraticCurveTo(half, -half, half, -half + r);
  s.lineTo(half, half - r);
  s.quadraticCurveTo(half, half, half - r, half);
  s.lineTo(-half + r, half);
  s.quadraticCurveTo(-half, half, -half, half - r);
  s.lineTo(-half, -half + r);
  s.quadraticCurveTo(-half, -half, -half + r, -half);
  return s;
}

export function createLogoChip(
  brand: StickerBrand,
  maxAnisotropy: number,
): LogoChipRig {
  const root = new THREE.Group();
  root.name = `LogoChip_${brand.replace(/\s+/g, '_')}`;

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

  const chipSize = 0.255;
  const cornerRadius = 0.055;
  const depth = 0.022;

  const chipTex = createLogoChipTexture(brand, maxAnisotropy);
  textures.push(chipTex);

  // Rounded-square bronze bezel body (mini app-icon style)
  const bezelShape = createRoundedSquareShape(chipSize + 0.018, cornerRadius + 0.008);
  const bezelGeo = trackGeo(
    new THREE.ExtrudeGeometry(bezelShape, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.007,
      bevelSize: 0.007,
      bevelSegments: 3,
      curveSegments: 10,
    }),
  );
  bezelGeo.translate(0, 0, -depth / 2);

  const bezelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb08d57,
      metalness: 1.0,
      roughness: 0.26,
      transparent: true,
      opacity: 1,
      envMapIntensity: 1.45,
    }),
  );

  const bezelMesh = new THREE.Mesh(bezelGeo, bezelMat);
  bezelMesh.castShadow = true;
  root.add(bezelMesh);

  // Rounded-square icon face inset on +Z
  const faceShape = createRoundedSquareShape(chipSize - 0.008, cornerRadius);
  const faceGeo = trackGeo(new THREE.ShapeGeometry(faceShape, 10));
  // Normalize shape UVs cleanly into [0..1]
  const uv = faceGeo.attributes.uv;
  const pos = faceGeo.attributes.position;
  const span = chipSize - 0.008;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) / span + 0.5, pos.getY(i) / span + 0.5);
  }
  uv.needsUpdate = true;

  const faceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: chipTex,
      roughness: 0.42,
      metalness: 0.06,
      transparent: true,
      opacity: 1,
      envMapIntensity: 0.55,
    }),
  );

  const faceMesh = new THREE.Mesh(faceGeo, faceMat);
  faceMesh.position.z = depth / 2 + 0.0085;
  root.add(faceMesh);

  // Mirror subtle crest backing on -Z so bevel reads complete from any slight sway
  const backMesh = new THREE.Mesh(faceGeo, bezelMat);
  backMesh.position.z = -(depth / 2 + 0.0085);
  backMesh.rotation.y = Math.PI;
  root.add(backMesh);

  return {
    root,
    setGhostFade: (fade: number) => {
      const g = THREE.MathUtils.clamp(fade, 0, 1);
      const alpha = THREE.MathUtils.lerp(1.0, 0.36, g);
      bezelMat.opacity = alpha;
      faceMat.opacity = alpha;
      bezelMat.depthWrite = g < 0.08;
      faceMat.depthWrite = g < 0.08;
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
