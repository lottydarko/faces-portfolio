import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { FLOOR_SPACING, PORTFOLIO_PIECES } from './portfolioData';
import { createRainforestAtrium } from './rainforestAtrium';
import {
  createBronzeRoughnessTexture,
  createDustSpriteTexture,
  createFurRugTextures,
  createMarbleTextures,
  hydrateTextureSlot,
} from './textures';
import { createCurvedRibbonGeometry, createHallWrapCurve } from './wallProjection';

export interface TowerHouseRig {
  root: THREE.Group;
  update: (
    elapsed: number,
    delta: number,
    activeFloorY: number,
    cameraY: number,
    travelVelY: number,
  ) => void;
  dispose: () => void;
}

function createTallGoldenSkyTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#2a2a2a');
  grad.addColorStop(0.14, '#6e6456');
  grad.addColorStop(0.32, '#ba9968');
  grad.addColorStop(0.5, '#7e7d74');
  grad.addColorStop(0.72, '#4a534c');
  grad.addColorStop(0.9, '#27312c');
  grad.addColorStop(1.0, '#161b18');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 7; i++) {
    const sy = h * (0.08 + i * 0.13);
    const sx = w * (0.32 + (i % 2) * 0.3);
    const alpha = Math.max(0.14, 0.44 - i * 0.04);
    const sun = ctx.createRadialGradient(sx, sy, 12, sx, sy, w * 0.62);
    sun.addColorStop(0, `rgba(255, 232, 192, ${alpha})`);
    sun.addColorStop(0.45, `rgba(218, 178, 126, ${alpha * 0.38})`);
    sun.addColorStop(1, 'rgba(180, 170, 150, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, w, h);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTowerHouse(
  isSoftwareGl: boolean,
  maxAnisotropy: number,
): TowerHouseRig {
  const root = new THREE.Group();
  root.name = 'HortusTowerHouse';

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

  // Distinct PBR texture sets (zero untextured flat materials)
  const marble012 = createMarbleTextures(maxAnisotropy, 'Marble012');
  marble012.colorMap.repeat.set(3, 22);
  marble012.roughnessMap.repeat.set(3, 22);
  marble012.bumpMap.repeat.set(3, 22);

  const marble016 = createMarbleTextures(maxAnisotropy, 'Marble016');
  marble016.colorMap.repeat.set(2, 2);
  marble016.roughnessMap.repeat.set(2, 2);
  marble016.bumpMap.repeat.set(2, 2);

  const marble021 = createMarbleTextures(maxAnisotropy, 'Marble021');
  marble021.colorMap.repeat.set(4, 24);
  marble021.roughnessMap.repeat.set(4, 24);
  marble021.bumpMap.repeat.set(4, 24);

  const furRugMaps = createFurRugTextures(maxAnisotropy);
  const bronzeRough = createBronzeRoughnessTexture(maxAnisotropy);
  const dustTex = createDustSpriteTexture();
  const skyTex = createTallGoldenSkyTexture();

  textures.push(
    marble012.colorMap,
    marble012.roughnessMap,
    marble012.bumpMap,
    marble016.colorMap,
    marble016.roughnessMap,
    marble016.bumpMap,
    marble021.colorMap,
    marble021.roughnessMap,
    marble021.bumpMap,
    furRugMaps.colorMap,
    furRugMaps.roughnessMap,
    furRugMaps.bumpMap,
    bronzeRough,
    dustTex,
    skyTex,
  );

  const darkMarbleMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: marble012.colorMap,
      roughnessMap: marble012.roughnessMap,
      bumpMap: marble012.bumpMap,
      bumpScale: 0.014,
      roughness: 0.44,
      metalness: 0.06,
      clearcoat: 0.2,
      clearcoatRoughness: 0.38,
      envMapIntensity: 0.56,
    }),
  );
  hydrateTextureSlot(darkMarbleMat, 'Marble012', [3, 22], maxAnisotropy);

  const floorMarbleMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: marble016.colorMap,
      roughnessMap: marble016.roughnessMap,
      bumpMap: marble016.bumpMap,
      bumpScale: 0.012,
      roughness: 0.15,
      metalness: 0.12,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08,
      transparent: !isSoftwareGl,
      opacity: isSoftwareGl ? 1.0 : 0.76,
      envMapIntensity: 1.35,
    }),
  );
  hydrateTextureSlot(floorMarbleMat, 'Marble016', [2, 2], maxAnisotropy);

  const sideMarbleWallMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: marble021.colorMap,
      roughnessMap: marble021.roughnessMap,
      bumpMap: marble021.bumpMap,
      bumpScale: 0.016,
      roughness: 0.34,
      metalness: 0.06,
      clearcoat: 0.45,
      clearcoatRoughness: 0.22,
      envMapIntensity: 1.05,
    }),
  );
  hydrateTextureSlot(sideMarbleWallMat, 'Marble021', [4, 24], maxAnisotropy);

  // Warm metallic bronze (Metal008 / Metal017, #b08d57, metalness: 1)
  const agedBronzeMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xb08d57,
      metalness: 1.0,
      roughness: 0.28,
      roughnessMap: bronzeRough,
      anisotropy: 0.65,
      envMapIntensity: 1.5,
    }),
  );
  hydrateTextureSlot(agedBronzeMat, 'Metal008', [2, 6], maxAnisotropy);

  // Heavy textured fur gallery rug (Fabric084) resting beneath hero packages
  const furRugMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: furRugMaps.colorMap,
      bumpMap: furRugMaps.bumpMap,
      bumpScale: 0.042,
      roughnessMap: furRugMaps.roughnessMap,
      roughness: 0.94,
      metalness: 0.02,
      envMapIntensity: 0.45,
    }),
  );
  hydrateTextureSlot(furRugMat, 'Fabric084', [4, 4], maxAnisotropy);

  const skyMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: skyTex,
      fog: false,
    }),
  );

  const totalFloors = PORTFOLIO_PIECES.length + 1; // Floor 0 (THE GATE) + Levels I..VI
  const storiesPerFloor = 3; // Intermediate pass-through architectural stories between each hall
  const storySpacing = FLOOR_SPACING / storiesPerFloor;
  const totalStories = (totalFloors - 1) * storiesPerFloor + 1;

  const topY = 9.0;
  const bottomY = -(totalFloors - 1) * FLOOR_SPACING - 9.0;
  const shaftHeight = topY - bottomY;
  const shaftMidY = (topY + bottomY) / 2;

  // 1. Tall Misty Golden-Hour Sky Backdrop & Exterior Glass-Bay Rainforest Landscape
  const gardenSky = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(68, shaftHeight + 48)),
    skyMat,
  );
  gardenSky.position.set(0, shaftMidY, -28.5);
  root.add(gardenSky);

  const rainforestAtrium = createRainforestAtrium(agedBronzeMat);
  root.add(rainforestAtrium.root);

  // 2. Four Continuous Tower Columns (rear marble recessed cleanly behind curved wrap + front bronze)
  const rearMarbleCols: [number, number][] = [
    [-3.95, -4.15],
    [3.95, -4.15],
  ];
  const frontBronzeCols: [number, number][] = [
    [-4.1, 1.0],
    [4.1, 1.0],
  ];
  const allCols: [number, number][] = [...rearMarbleCols, ...frontBronzeCols];

  const columnShaftGeo = trackGeo(
    new THREE.CylinderGeometry(0.28, 0.31, shaftHeight, 24),
  );
  for (const [cx, cz] of rearMarbleCols) {
    const shaft = new THREE.Mesh(columnShaftGeo, darkMarbleMat);
    shaft.position.set(cx, shaftMidY, cz);
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    root.add(shaft);
  }
  for (const [cx, cz] of frontBronzeCols) {
    const shaft = new THREE.Mesh(columnShaftGeo, agedBronzeMat);
    shaft.position.set(cx, shaftMidY, cz);
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    root.add(shaft);
  }

  // Tall flanking side walls enclosing the marble tower-house (textured Marble021)
  const sideWallGeo = trackGeo(new THREE.BoxGeometry(0.32, shaftHeight, 10.4));
  const leftWall = new THREE.Mesh(sideWallGeo, sideMarbleWallMat);
  leftWall.position.set(-4.95, shaftMidY, -0.8);
  leftWall.receiveShadow = true;
  root.add(leftWall);

  const rightWall = new THREE.Mesh(sideWallGeo, sideMarbleWallMat);
  rightWall.position.set(4.95, shaftMidY, -0.8);
  rightWall.receiveShadow = true;
  root.add(rightWall);

  // Bronze vertical trim strips running continuously down the tall shaft
  const vertTrimGeo = trackGeo(new THREE.BoxGeometry(0.08, shaftHeight, 0.14));
  for (const [cx, cz] of [
    [-4.76, -3.6],
    [4.76, -3.6],
    [-4.76, 1.6],
    [4.76, 1.6],
  ] as [number, number][]) {
    const vt = new THREE.Mesh(vertTrimGeo, agedBronzeMat);
    vt.position.set(cx, shaftMidY, cz);
    root.add(vt);
  }

  // 3. Clean Open-Shaft Multi-Story Architecture (ZERO side shelf ledges!)
  const dummy = new THREE.Object3D();

  const collarGeo = trackGeo(new THREE.TorusGeometry(0.32, 0.036, 10, 28));
  collarGeo.rotateX(Math.PI / 2);
  const collarInst = new THREE.InstancedMesh(
    collarGeo,
    agedBronzeMat,
    totalStories * allCols.length,
  );

  // Horizontal bronze string-courses along the side marble walls (depth markers during fast travel, no shelf overhang)
  const wallStringGeo = trackGeo(new THREE.BoxGeometry(0.09, 0.14, 9.6));
  const wallStringInst = new THREE.InstancedMesh(
    wallStringGeo,
    agedBronzeMat,
    totalStories * 2,
  );

  const backBalconyGeo = trackGeo(new THREE.BoxGeometry(9.6, 0.2, 1.5));
  const backBalconyInst = new THREE.InstancedMesh(
    backBalconyGeo,
    darkMarbleMat,
    totalStories,
  );
  backBalconyInst.receiveShadow = true;

  const parapetGeo = trackGeo(new THREE.BoxGeometry(6.8, 0.56, 0.34));
  const parapetInst = new THREE.InstancedMesh(
    parapetGeo,
    darkMarbleMat,
    totalStories,
  );

  const parapetCapGeo = trackGeo(new THREE.BoxGeometry(6.9, 0.06, 0.42));
  const parapetCapInst = new THREE.InstancedMesh(
    parapetCapGeo,
    agedBronzeMat,
    totalStories,
  );

  const crossBeamGeo = trackGeo(new THREE.BoxGeometry(7.5, 0.28, 0.46));
  const crossBeamInst = new THREE.InstancedMesh(
    crossBeamGeo,
    agedBronzeMat,
    totalStories,
  );

  let collarIdx = 0;
  let stringIdx = 0;
  let balconyIdx = 0;

  for (let s = 0; s < totalStories; s++) {
    const storyY = -s * storySpacing;
    const deckY = storyY - 1.46;
    const isWorkHall = s > 0 && s % storiesPerFloor === 0;

    for (const [cx, cz] of allCols) {
      dummy.position.set(cx, storyY + 2.8, cz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      collarInst.setMatrixAt(collarIdx++, dummy.matrix);
    }

    // Flush bronze string-courses embedded along left/right walls (no shelf protrusion)
    dummy.position.set(-4.76, deckY, -0.8);
    dummy.updateMatrix();
    wallStringInst.setMatrixAt(stringIdx++, dummy.matrix);
    dummy.position.set(4.76, deckY, -0.8);
    dummy.updateMatrix();
    wallStringInst.setMatrixAt(stringIdx++, dummy.matrix);

    // Intermediate stories & Gate keep balconies/crossbeams; Work Halls keep a clean full-level wrap screen
    if (!isWorkHall) {
      dummy.position.set(0, deckY, -3.95);
      dummy.updateMatrix();
      backBalconyInst.setMatrixAt(balconyIdx, dummy.matrix);

      dummy.position.set(0, deckY + 0.36, -4.55);
      dummy.updateMatrix();
      parapetInst.setMatrixAt(balconyIdx, dummy.matrix);

      dummy.position.set(0, deckY + 0.67, -4.55);
      dummy.updateMatrix();
      parapetCapInst.setMatrixAt(balconyIdx, dummy.matrix);

      dummy.position.set(0, storyY + 3.05, -3.5);
      dummy.updateMatrix();
      crossBeamInst.setMatrixAt(balconyIdx, dummy.matrix);

      balconyIdx++;
    }
  }

  backBalconyInst.count = balconyIdx;
  parapetInst.count = balconyIdx;
  parapetCapInst.count = balconyIdx;
  crossBeamInst.count = balconyIdx;

  for (const inst of [
    collarInst,
    wallStringInst,
    backBalconyInst,
    parapetInst,
    parapetCapInst,
    crossBeamInst,
  ]) {
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    root.add(inst);
  }

  // Hero Gate Lintel at Floor 0 (top of the house)
  const gateLintel = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(8.4, 0.44, 0.56)),
    agedBronzeMat,
  );
  gateLintel.position.set(0, 2.95, -2.2);
  root.add(gateLintel);

  // Hero Gate floor marble plinth deck (grounds Zeus & Stone Lion flanking statues)
  const gateFloorDeck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(7.8, 0.16, 4.4)),
    floorMarbleMat,
  );
  gateFloorDeck.position.set(0, -1.46, -2.05);
  gateFloorDeck.receiveShadow = true;
  root.add(gateFloorDeck);

  // Shared contact shadow texture & destination floor pedestals + Fabric084 heavy fur rugs (Levels I..VI)
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 256;
  shadowCanvas.height = 256;
  const sCtx = shadowCanvas.getContext('2d')!;
  const sGrad = sCtx.createRadialGradient(128, 128, 12, 128, 128, 120);
  sGrad.addColorStop(0, 'rgba(0, 0, 0, 0.62)');
  sGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
  sGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 256, 256);
  const contactShadowTex = new THREE.CanvasTexture(shadowCanvas);
  textures.push(contactShadowTex);

  const contactMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
    }),
  );

  const pedestalSlabGeo = trackGeo(new THREE.CylinderGeometry(1.62, 1.72, 0.16, 48));
  const furRugGeo = trackGeo(new THREE.CylinderGeometry(1.12, 1.15, 0.032, 48));
  const bronzeRingGeo = trackGeo(new THREE.RingGeometry(1.18, 1.25, 64));
  bronzeRingGeo.rotateX(-Math.PI / 2);
  const contactGeo = trackGeo(new THREE.PlaneGeometry(2.1, 1.25));
  contactGeo.rotateX(-Math.PI / 2);

  // Curved dark marble theatre alcoves spanning the full level floor-to-ceiling (Levels I..VI)
  const wrapCurve = createHallWrapCurve();
  const curvedBackWallGeo = trackGeo(
    createCurvedRibbonGeometry(wrapCurve, 6.45, 0.55, 0.0, 88),
  );
  const curvedCrownGeo = trackGeo(
    createCurvedRibbonGeometry(wrapCurve, 0.18, 3.76, 0.06, 72),
  );
  const curvedPlinthGeo = trackGeo(
    createCurvedRibbonGeometry(wrapCurve, 0.18, -2.65, 0.06, 72),
  );

  for (let i = 1; i < totalFloors; i++) {
    const floorY = -i * FLOOR_SPACING;
    const deckY = floorY - 1.46;

    const pedestal = new THREE.Mesh(pedestalSlabGeo, floorMarbleMat);
    pedestal.position.set(0, deckY, 0);
    pedestal.receiveShadow = true;
    root.add(pedestal);

    const furRug = new THREE.Mesh(furRugGeo, furRugMat);
    furRug.position.set(0, deckY + 0.088, 0);
    furRug.receiveShadow = true;
    root.add(furRug);

    const outerRing = new THREE.Mesh(bronzeRingGeo, agedBronzeMat);
    outerRing.position.set(0, deckY + 0.095, 0);
    root.add(outerRing);

    const contact = new THREE.Mesh(contactGeo, contactMat);
    contact.position.set(0, deckY + 0.108, 0);
    root.add(contact);

    // Curved dark veined marble screen backing wrapping seamlessly across full level height
    const curvedWall = new THREE.Mesh(curvedBackWallGeo, darkMarbleMat);
    curvedWall.position.y = floorY;
    curvedWall.receiveShadow = true;
    root.add(curvedWall);

    const curvedCrown = new THREE.Mesh(curvedCrownGeo, agedBronzeMat);
    curvedCrown.position.y = floorY;
    root.add(curvedCrown);

    const curvedPlinth = new THREE.Mesh(curvedPlinthGeo, agedBronzeMat);
    curvedPlinth.position.y = floorY;
    root.add(curvedPlinth);
  }

  // Single dynamic Reflector snapped to active floor's marble pedestal perimeter
  let activeReflector: Reflector | null = null;
  if (!isSoftwareGl) {
    const reflGeo = trackGeo(new THREE.RingGeometry(1.15, 1.58, 48));
    activeReflector = new Reflector(reflGeo, {
      clipBias: 0.003,
      textureWidth: 512,
      textureHeight: 512,
      color: 0x6b5842,
      multisample: 0,
    });
    activeReflector.rotation.x = -Math.PI / 2;
    activeReflector.position.set(0, -FLOOR_SPACING - 1.375, 0);
    root.add(activeReflector);
  }

  // 4. Thin Botanical Vine Strands Along Outer Shaft Edges Only (never crossing center view)
  const vineStemMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x263a1f,
      roughness: 0.78,
      metalness: 0.03,
    }),
  );

  const vinePaths: THREE.CatmullRomCurve3[] = [];
  const vineAnchors: [number, number, number][] = [
    [-4.56, -2.15, 0.3],
    [4.56, -2.15, 1.7],
    [-4.48, 0.45, 2.8],
    [4.48, 0.45, 3.9],
  ];

  for (const [vx, vz, phase] of vineAnchors) {
    const pts: THREE.Vector3[] = [];
    const steps = 32;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const py = THREE.MathUtils.lerp(topY - 0.8, bottomY + 1.2, t);
      const swayX = Math.sin(t * Math.PI * 16 + phase) * 0.11;
      const swayZ = Math.cos(t * Math.PI * 12 + phase) * 0.12;
      pts.push(new THREE.Vector3(vx + swayX, py, vz + swayZ));
    }
    vinePaths.push(new THREE.CatmullRomCurve3(pts));
  }

  for (const curve of vinePaths) {
    const stem = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(curve, 160, 0.011, 5, false)),
      vineStemMat,
    );
    root.add(stem);
  }

  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.bezierCurveTo(0.05, 0.035, 0.062, 0.11, 0.0, 0.19);
  leafShape.bezierCurveTo(-0.062, 0.11, -0.05, 0.035, 0, 0);
  const leafGeo = trackGeo(new THREE.ShapeGeometry(leafShape, 4));
  const posAttr = leafGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const ly = posAttr.getY(i);
    posAttr.setZ(i, Math.sin((ly / 0.19) * Math.PI) * 0.02);
  }
  leafGeo.computeVertexNormals();

  const leafMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.48,
      metalness: 0.03,
      side: THREE.DoubleSide,
    }),
  );

  const leavesPerVine = 150;
  const totalLeaves = vinePaths.length * leavesPerVine;
  const leafInstanced = new THREE.InstancedMesh(leafGeo, leafMat, totalLeaves);

  const color = new THREE.Color();
  const pt = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  let leafIdx = 0;

  for (let v = 0; v < vinePaths.length; v++) {
    const curve = vinePaths[v];
    for (let i = 0; i < leavesPerVine; i++) {
      const t = (i + 0.25) / leavesPerVine;
      curve.getPointAt(t, pt);
      curve.getTangentAt(t, tangent);

      const angle = i * 2.39996 + v * 1.3;
      const radialOffset = 0.018 + (i % 3) * 0.012;
      dummy.position.set(
        pt.x + Math.cos(angle) * radialOffset,
        pt.y,
        pt.z + Math.sin(angle) * radialOffset,
      );
      dummy.rotation.set(
        0.55 + Math.sin(i * 1.7) * 0.45,
        angle + tangent.x * 0.4,
        Math.cos(i * 2.3) * 0.55,
      );
      const scale = 0.65 + ((i * 37 + v * 13) % 100) / 180;
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      leafInstanced.setMatrixAt(leafIdx, dummy.matrix);

      const hue = 0.255 + ((i * 19 + v * 7) % 100) / 1000;
      const sat = 0.4 + ((i * 23) % 100) / 360;
      const light = 0.22 + ((i * 29) % 100) / 460;
      color.setHSL(hue, sat, light);
      leafInstanced.setColorAt(leafIdx, color);
      leafIdx++;
    }
  }
  leafInstanced.instanceMatrix.needsUpdate = true;
  if (leafInstanced.instanceColor) leafInstanced.instanceColor.needsUpdate = true;
  leafInstanced.computeBoundingSphere();
  root.add(leafInstanced);

  // 5. Camera-Relative Golden-Hour Dust Motes
  const dustCount = 240;
  const dustPositions = new Float32Array(dustCount * 3);
  const dustSeeds = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPositions[i * 3] = (Math.random() - 0.5) * 7.8;
    dustPositions[i * 3 + 1] = (Math.random() - 0.5) * 18;
    dustPositions[i * 3 + 2] = -4.2 + Math.random() * 6.8;

    dustSeeds[i * 3] = Math.random() * Math.PI * 2;
    dustSeeds[i * 3 + 1] = 0.14 + Math.random() * 0.34;
    dustSeeds[i * 3 + 2] = 0.035 + Math.random() * 0.075;
  }

  const dustGeo = trackGeo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));

  const dustMat = trackMat(
    new THREE.PointsMaterial({
      map: dustTex,
      color: 0xffd79b,
      size: 0.05,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );

  const dustPoints = new THREE.Points(dustGeo, dustMat);
  dustPoints.frustumCulled = false;
  root.add(dustPoints);

  // 6. 3D Atrium Fast-Travel Speed Streak Ribbons
  const streakCount = 88;
  const streakGeo = trackGeo(new THREE.PlaneGeometry(0.016, 1.0));
  const streakMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffe4b8,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const streakInstanced = new THREE.InstancedMesh(streakGeo, streakMat, streakCount);
  streakInstanced.frustumCulled = false;
  streakInstanced.visible = false;

  const streakSeeds: {
    x: number;
    z: number;
    yOffset: number;
    lengthFactor: number;
    widthFactor: number;
  }[] = [];

  for (let i = 0; i < streakCount; i++) {
    const theta = (i / streakCount) * Math.PI * 2 + (i % 5) * 0.37;
    const radius = 1.85 + ((i * 29) % 100) / 38;
    const x = Math.cos(theta) * radius * 1.15;
    const z = Math.sin(theta) * radius * 0.9 - 0.6;
    const yOffset = (((i * 43) % 100) / 100) * 24 - 12;
    const lengthFactor = 0.65 + ((i * 17) % 100) / 90;
    const widthFactor = 0.6 + ((i * 13) % 100) / 110;
    streakSeeds.push({ x, z, yOffset, lengthFactor, widthFactor });

    const tint = i % 3 === 0 ? 0xfff0d4 : i % 2 === 0 ? 0xb08d57 : 0x89a870;
    color.setHex(tint);
    streakInstanced.setColorAt(i, color);
  }
  if (streakInstanced.instanceColor) streakInstanced.instanceColor.needsUpdate = true;
  root.add(streakInstanced);

  return {
    root,
    update: (
      elapsed: number,
      delta: number,
      activeFloorY: number,
      cameraY: number,
      travelVelY: number,
    ) => {
      if (activeReflector) {
        activeReflector.position.y = activeFloorY - 1.375;
        activeReflector.visible = activeFloorY < -0.5;
      }

      rainforestAtrium.update(elapsed, delta, cameraY);

      const speedNorm = Math.min(1, Math.abs(travelVelY) / 38);

      const attr = dustGeo.attributes.position as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < dustCount; i++) {
        const phase = dustSeeds[i * 3];
        const speed = dustSeeds[i * 3 + 1];
        const drift = dustSeeds[i * 3 + 2];

        arr[i * 3] += Math.sin(elapsed * 0.45 + phase) * drift * delta;
        arr[i * 3 + 1] += speed * 0.055 * delta;
        arr[i * 3 + 2] += Math.cos(elapsed * 0.38 + phase) * drift * delta;

        const dy = arr[i * 3 + 1] - cameraY;
        if (dy > 9) arr[i * 3 + 1] = cameraY - 9 + (dy % 9);
        else if (dy < -9) arr[i * 3 + 1] = cameraY + 9 + (dy % 9);
      }
      attr.needsUpdate = true;

      if (speedNorm > 0.03) {
        streakInstanced.visible = true;
        streakMat.opacity = speedNorm * 0.32;
        const streakStretch = 0.45 + speedNorm * 3.6;

        for (let i = 0; i < streakCount; i++) {
          const s = streakSeeds[i];
          let ry = (((s.yOffset - cameraY * 0.65) % 24) + 24) % 24 - 12 + cameraY;
          if (!Number.isFinite(ry)) ry = cameraY;

          dummy.position.set(s.x, ry, s.z);
          dummy.rotation.set(0, Math.atan2(-s.x, 4.5 - s.z) * 0.45, 0);
          dummy.scale.set(s.widthFactor, streakStretch * s.lengthFactor, 1);
          dummy.updateMatrix();
          streakInstanced.setMatrixAt(i, dummy.matrix);
        }
        streakInstanced.instanceMatrix.needsUpdate = true;
      } else {
        streakInstanced.visible = false;
      }
    },
    dispose: () => {
      if (activeReflector) {
        activeReflector.dispose();
      }
      rainforestAtrium.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
