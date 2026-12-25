import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { STATUE_SLOTS } from './assetManifest';
import { FLOOR_SPACING } from './portfolioData';
import {
  createBronzeRoughnessTexture,
  createMarbleTextures,
  hydrateTextureSlot,
} from './textures';

export interface StatuesRig {
  root: THREE.Group;
  dispose: () => void;
}

export function createStatues(maxAnisotropy: number): StatuesRig {
  const root = new THREE.Group();
  root.name = 'HortusStatuesAndPlinths';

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

  const marbleMaps = createMarbleTextures(maxAnisotropy, 'Marble016');
  const bronzeRough = createBronzeRoughnessTexture(maxAnisotropy);
  textures.push(marbleMaps.colorMap, marbleMaps.roughnessMap, marbleMaps.bumpMap, bronzeRough);

  const plinthMarbleMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: marbleMaps.colorMap,
      roughnessMap: marbleMaps.roughnessMap,
      bumpMap: marbleMaps.bumpMap,
      bumpScale: 0.014,
      roughness: 0.22,
      metalness: 0.08,
      clearcoat: 0.72,
      clearcoatRoughness: 0.14,
      envMapIntensity: 1.25,
    }),
  );
  hydrateTextureSlot(plinthMarbleMat, 'Marble016', [2, 2], maxAnisotropy);

  const bronzeCapMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xb08d57,
      metalness: 1.0,
      roughness: 0.28,
      roughnessMap: bronzeRough,
      envMapIntensity: 1.48,
    }),
  );
  hydrateTextureSlot(bronzeCapMat, 'Metal008', [2, 2], maxAnisotropy);

  let disposed = false;
  const loader = new GLTFLoader();

  for (const slot of STATUE_SLOTS) {
    const floorY = -slot.floorIndex * FLOOR_SPACING;
    const [sx, offsetY, sz] = slot.position;
    const baseY = floorY + offsetY + 0.08;

    const anchor = new THREE.Group();
    anchor.position.set(sx, baseY, sz);
    anchor.rotation.y = slot.rotationY;
    anchor.name = `StatueAnchor_${slot.id}`;
    root.add(anchor);

    const w = slot.plinthHeight > 0.7 ? 0.56 : 0.78;
    const baseFoot = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w + 0.12, 0.08, w + 0.12)),
      bronzeCapMat,
    );
    baseFoot.position.y = 0.04;
    baseFoot.receiveShadow = true;
    anchor.add(baseFoot);

    const bodyH = Math.max(0.18, slot.plinthHeight - 0.14);
    const column = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w, bodyH, w)),
      plinthMarbleMat,
    );
    column.position.y = 0.08 + bodyH / 2;
    column.castShadow = true;
    column.receiveShadow = true;
    anchor.add(column);

    const topCap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w + 0.08, 0.06, w + 0.08)),
      bronzeCapMat,
    );
    const plinthTopY = 0.08 + bodyH + 0.03;
    topCap.position.y = plinthTopY;
    topCap.receiveShadow = true;
    anchor.add(topCap);

    // Load real GLB statue onto plinth when slot.glbUrl is populated;
    // when null, leave the marble/bronze plinth cleanly ready without fake placeholders.
    if (slot.glbUrl) {
      loader.load(slot.glbUrl, (gltf) => {
        if (disposed) return;
        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        box.getSize(size);
        const currentH = Math.max(0.001, size.y);
        const scale = slot.targetHeight / currentH;
        model.scale.setScalar(scale);

        // Recompute bounds after scaling and ground cleanly onto topCap
        model.updateMatrixWorld(true);
        const scaledBox = new THREE.Box3().setFromObject(model);
        const center = new THREE.Vector3();
        scaledBox.getCenter(center);

        model.position.x -= center.x;
        model.position.z -= center.z;
        model.position.y += plinthTopY + 0.03 - scaledBox.min.y;

        model.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.castShadow = true;
            child.receiveShadow = true;
            if (child.geometry) geometries.push(child.geometry);
            if (Array.isArray(child.material)) {
              child.material.forEach((m) => materials.push(m));
            } else if (child.material) {
              materials.push(child.material);
            }
          }
        });

        anchor.add(model);
      });
    }
  }

  return {
    root,
    dispose: () => {
      disposed = true;
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
