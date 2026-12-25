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
  const statueMarbleMaps = createMarbleTextures(maxAnisotropy, 'Marble021');
  const bronzeRough = createBronzeRoughnessTexture(maxAnisotropy);
  textures.push(
    marbleMaps.colorMap,
    marbleMaps.roughnessMap,
    marbleMaps.bumpMap,
    statueMarbleMaps.colorMap,
    statueMarbleMaps.roughnessMap,
    statueMarbleMaps.bumpMap,
    bronzeRough,
  );

  const plinthMarbleMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: marbleMaps.colorMap,
      roughnessMap: marbleMaps.roughnessMap,
      bumpMap: marbleMaps.bumpMap,
      bumpScale: 0.014,
      roughness: 0.24,
      metalness: 0.06,
      clearcoat: 0.65,
      clearcoatRoughness: 0.16,
      envMapIntensity: 1.2,
    }),
  );
  hydrateTextureSlot(plinthMarbleMat, 'Marble016', [2, 2], maxAnisotropy);

  const sculptMarbleMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe8dfd0,
      map: statueMarbleMaps.colorMap,
      roughnessMap: statueMarbleMaps.roughnessMap,
      bumpMap: statueMarbleMaps.bumpMap,
      bumpScale: 0.01,
      roughness: 0.34,
      metalness: 0.03,
      clearcoat: 0.32,
      clearcoatRoughness: 0.28,
      envMapIntensity: 1.15,
    }),
  );

  const bronzeCapMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xb08d57,
      metalness: 1.0,
      roughness: 0.25,
      roughnessMap: bronzeRough,
      anisotropy: 0.65,
      envMapIntensity: 1.55,
    }),
  );
  hydrateTextureSlot(bronzeCapMat, 'Metal008', [2, 2], maxAnisotropy);

  const darkBronzeMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x6f5430,
      metalness: 0.94,
      roughness: 0.32,
      roughnessMap: bronzeRough,
      envMapIntensity: 1.35,
    }),
  );

  const buildBustSculpture = (
    variant: 'zeus' | 'emperor' | 'classical',
    mat: THREE.Material,
  ): THREE.Group => {
    const g = new THREE.Group();

    // Turned bronze socle base
    const soclePts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.16, 0.0),
      new THREE.Vector2(0.15, 0.04),
      new THREE.Vector2(0.08, 0.08),
      new THREE.Vector2(0.065, 0.14),
      new THREE.Vector2(0.11, 0.17),
    ];
    const socle = new THREE.Mesh(
      trackGeo(new THREE.LatheGeometry(soclePts, 28)),
      bronzeCapMat,
    );
    socle.castShadow = true;
    g.add(socle);

    // Draped chest & shoulders
    const chestGeo = trackGeo(new THREE.SphereGeometry(0.24, 24, 18));
    chestGeo.scale(1.22, 0.78, 0.72);
    const chest = new THREE.Mesh(chestGeo, mat);
    chest.position.set(0, 0.29, 0);
    chest.castShadow = true;
    g.add(chest);

    // Diagonal toga / mantle drape fold
    const foldGeo = trackGeo(new THREE.TorusGeometry(0.17, 0.045, 12, 28));
    const fold = new THREE.Mesh(foldGeo, variant === 'emperor' ? darkBronzeMat : mat);
    fold.position.set(0.03, 0.29, 0.03);
    fold.rotation.set(0.85, 0.2, 0.68);
    g.add(fold);

    // Fibula bronze shoulder clasp on Emperor
    if (variant === 'emperor') {
      const clasp = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.036, 12, 12)),
        bronzeCapMat,
      );
      clasp.position.set(0.16, 0.37, 0.12);
      g.add(clasp);
    }

    // Neck & classical head
    const neck = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.068, 0.082, 0.12, 18)),
      mat,
    );
    neck.position.set(0, 0.46, 0.01);
    g.add(neck);

    const headGeo = trackGeo(new THREE.SphereGeometry(0.135, 24, 20));
    headGeo.scale(0.88, 1.14, 0.96);
    const head = new THREE.Mesh(headGeo, mat);
    head.position.set(0, 0.59, 0.02);
    head.castShadow = true;
    g.add(head);

    // Sculpted nose bridge & brow ridge
    const nose = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.024, 0.075, 6)),
      mat,
    );
    nose.position.set(0, 0.585, 0.145);
    nose.rotation.x = 0.28;
    g.add(nose);

    const hairGeo = trackGeo(new THREE.SphereGeometry(0.142, 20, 16));
    hairGeo.scale(0.95, 0.92, 1.02);
    const hair = new THREE.Mesh(hairGeo, mat);
    hair.position.set(0, 0.635, -0.02);
    g.add(hair);

    if (variant === 'zeus') {
      // Sculpted flowing beard & bronze laurel crown
      const beard = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.1, 0.18, 14)),
        mat,
      );
      beard.position.set(0, 0.465, 0.075);
      beard.rotation.x = Math.PI - 0.18;
      g.add(beard);

      const wreath = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.125, 0.018, 10, 28)),
        bronzeCapMat,
      );
      wreath.position.set(0, 0.675, 0.01);
      wreath.rotation.set(Math.PI / 2 - 0.22, 0, 0);
      g.add(wreath);
    } else if (variant === 'emperor') {
      const diadem = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.122, 0.014, 10, 26)),
        bronzeCapMat,
      );
      diadem.position.set(0, 0.66, 0.01);
      diadem.rotation.set(Math.PI / 2 - 0.15, 0, 0);
      g.add(diadem);
    }

    return g;
  };

  const buildFullFigureSculpture = (
    variant: 'goddess' | 'classical',
    mat: THREE.Material,
  ): THREE.Group => {
    const g = new THREE.Group();

    const plinthStep = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.32, 0.35, 0.08, 28)),
      bronzeCapMat,
    );
    plinthStep.position.y = 0.04;
    g.add(plinthStep);

    // Draped chiton / himation lower robe via Lathe profile
    const robePts = [
      new THREE.Vector2(0.0, 0.08),
      new THREE.Vector2(0.24, 0.08),
      new THREE.Vector2(0.22, 0.38),
      new THREE.Vector2(0.2, 0.72),
      new THREE.Vector2(0.16, 0.94),
      new THREE.Vector2(0.21, 1.18),
      new THREE.Vector2(0.13, 1.38),
      new THREE.Vector2(0.0, 1.4),
    ];
    const body = new THREE.Mesh(
      trackGeo(new THREE.LatheGeometry(robePts, 28)),
      mat,
    );
    body.castShadow = true;
    g.add(body);

    // Sculpted waist belt & diagonal drapery sash
    const belt = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.165, 0.022, 10, 28)),
      variant === 'goddess' ? bronzeCapMat : darkBronzeMat,
    );
    belt.position.set(0, 0.95, 0);
    belt.rotation.x = Math.PI / 2;
    g.add(belt);

    const sash = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.2, 0.036, 10, 28)),
      mat,
    );
    sash.position.set(0, 1.18, 0.02);
    sash.rotation.set(0.62, 0.25, 0.75);
    g.add(sash);

    // Draped arms tucked smoothly along torso silhouette
    const armGeo = trackGeo(new THREE.CapsuleGeometry(0.052, 0.36, 6, 12));
    const leftArm = new THREE.Mesh(armGeo, mat);
    leftArm.position.set(-0.22, 1.12, 0.02);
    leftArm.rotation.z = 0.24;
    g.add(leftArm);

    const rightArm = new THREE.Mesh(armGeo, mat);
    rightArm.position.set(0.22, 1.16, 0.06);
    rightArm.rotation.set(-0.35, 0, -0.28);
    g.add(rightArm);

    // Neck & classical head + chignon crown
    const neck = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.055, 0.068, 0.11, 16)),
      mat,
    );
    neck.position.set(0, 1.44, 0);
    g.add(neck);

    const headGeo = trackGeo(new THREE.SphereGeometry(0.112, 22, 18));
    headGeo.scale(0.88, 1.12, 0.96);
    const head = new THREE.Mesh(headGeo, mat);
    head.position.set(0, 1.56, 0.01);
    head.castShadow = true;
    g.add(head);

    if (variant === 'goddess') {
      const chignon = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.068, 14, 14)),
        mat,
      );
      chignon.position.set(0, 1.62, -0.09);
      g.add(chignon);

      const diadem = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.105, 0.013, 8, 24)),
        bronzeCapMat,
      );
      diadem.position.set(0, 1.63, 0.01);
      diadem.rotation.x = Math.PI / 2 - 0.25;
      g.add(diadem);
    }

    return g;
  };

  const buildLionSculpture = (mat: THREE.Material): THREE.Group => {
    const g = new THREE.Group();

    const plinthStep = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.56, 0.08, 0.92)),
      bronzeCapMat,
    );
    plinthStep.position.set(0, 0.04, 0);
    g.add(plinthStep);

    // Reclining torso & chest
    const torsoGeo = trackGeo(new THREE.SphereGeometry(0.24, 22, 16));
    torsoGeo.scale(0.88, 0.92, 1.65);
    const torso = new THREE.Mesh(torsoGeo, mat);
    torso.position.set(0, 0.34, -0.04);
    torso.castShadow = true;
    g.add(torso);

    // Sculpted mane collar
    const maneGeo = trackGeo(new THREE.SphereGeometry(0.26, 22, 18));
    maneGeo.scale(1.02, 1.12, 0.92);
    const mane = new THREE.Mesh(maneGeo, mat);
    mane.position.set(0, 0.56, 0.24);
    mane.castShadow = true;
    g.add(mane);

    // Noble head & muzzle
    const skull = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.16, 18, 16)),
      mat,
    );
    skull.position.set(0, 0.62, 0.35);
    g.add(skull);

    const muzzle = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.14, 0.12, 0.14)),
      mat,
    );
    muzzle.position.set(0, 0.57, 0.48);
    g.add(muzzle);

    // Front guardian paws extended forward
    const legGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.062, 0.42, 12));
    legGeo.rotateX(Math.PI / 2);
    for (const sx of [-0.14, 0.14]) {
      const paw = new THREE.Mesh(legGeo, mat);
      paw.position.set(sx, 0.14, 0.32);
      g.add(paw);
    }

    return g;
  };

  const buildBronzeBullHead = (): THREE.Group => {
    const g = new THREE.Group();

    const soclePts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.17, 0.0),
      new THREE.Vector2(0.15, 0.05),
      new THREE.Vector2(0.075, 0.11),
      new THREE.Vector2(0.11, 0.2),
    ];
    const socle = new THREE.Mesh(
      trackGeo(new THREE.LatheGeometry(soclePts, 28)),
      plinthMarbleMat,
    );
    g.add(socle);

    // Heavy neck crest & skull
    const neck = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.14, 0.18, 0.24, 18)),
      darkBronzeMat,
    );
    neck.position.set(0, 0.3, -0.02);
    neck.rotation.x = 0.25;
    g.add(neck);

    const craniumGeo = trackGeo(new THREE.SphereGeometry(0.175, 22, 18));
    craniumGeo.scale(1.05, 1.18, 1.1);
    const cranium = new THREE.Mesh(craniumGeo, bronzeCapMat);
    cranium.position.set(0, 0.46, 0.06);
    cranium.castShadow = true;
    g.add(cranium);

    // Sculpted snout & nostrils ridge
    const snoutGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.13, 0.22, 16));
    snoutGeo.rotateX(Math.PI / 2.6);
    const snout = new THREE.Mesh(snoutGeo, bronzeCapMat);
    snout.position.set(0, 0.38, 0.2);
    g.add(snout);

    // Sweeping curved bull horns
    const hornGeo = trackGeo(new THREE.TorusGeometry(0.21, 0.032, 12, 26, Math.PI * 0.72));
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(hornGeo, bronzeCapMat);
      horn.position.set(side * 0.16, 0.54, 0.08);
      horn.rotation.set(-0.35, side < 0 ? 0.45 : Math.PI - 0.45, side * 0.42);
      g.add(horn);
    }

    return g;
  };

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

    // Fluted classical circular marble pedestal (eliminates boxy square blobs)
    const r = slot.plinthHeight > 0.7 ? 0.26 : 0.38;
    const baseFoot = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(r + 0.05, r + 0.08, 0.08, 28)),
      bronzeCapMat,
    );
    baseFoot.position.y = 0.04;
    baseFoot.receiveShadow = true;
    anchor.add(baseFoot);

    const bodyH = Math.max(0.2, slot.plinthHeight - 0.14);
    const column = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(r * 0.92, r, bodyH, 24)),
      plinthMarbleMat,
    );
    column.position.y = 0.08 + bodyH / 2;
    column.castShadow = true;
    column.receiveShadow = true;
    anchor.add(column);

    // Subtle carved bronze fluting collar & top capital
    const topCap = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(r + 0.06, r * 0.94, 0.07, 28)),
      bronzeCapMat,
    );
    const plinthTopY = 0.08 + bodyH + 0.035;
    topCap.position.y = plinthTopY;
    topCap.receiveShadow = true;
    anchor.add(topCap);

    // Build sculpted classical statue immediately so zero empty pedestals appear
    let proceduralStatue: THREE.Group;
    if (slot.id === 'zeus') {
      proceduralStatue = buildBustSculpture('zeus', sculptMarbleMat);
    } else if (slot.id === 'stone-lion') {
      proceduralStatue = buildLionSculpture(sculptMarbleMat);
    } else if (slot.id === 'greek-goddess') {
      proceduralStatue = buildFullFigureSculpture('goddess', sculptMarbleMat);
    } else if (slot.id === 'classical-statue') {
      proceduralStatue = buildFullFigureSculpture('classical', sculptMarbleMat);
    } else if (slot.id === 'roman-emperor-bust') {
      proceduralStatue = buildBustSculpture('emperor', sculptMarbleMat);
    } else if (slot.id === 'bronze-bull-head') {
      proceduralStatue = buildBronzeBullHead();
    } else {
      proceduralStatue = buildBustSculpture('classical', sculptMarbleMat);
    }

    proceduralStatue.position.y = plinthTopY + 0.03;
    anchor.add(proceduralStatue);

    // Optional live GLB swap if a real uploaded model URL is attached
    if (slot.glbUrl) {
      loader.load(slot.glbUrl, (gltf) => {
        if (disposed) return;
        proceduralStatue.visible = false;
        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        box.getSize(size);
        const currentH = Math.max(0.001, size.y);
        const scale = slot.targetHeight / currentH;
        model.scale.setScalar(scale);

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
