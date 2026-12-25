import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import {
  createBronzeRoughnessTexture,
  createDustSpriteTexture,
  createMarbleTextures,
} from './textures';

export interface MuseumRoomRig {
  root: THREE.Group;
  update: (elapsed: number, delta: number) => void;
  dispose: () => void;
}

function createGoldenGardenSkyTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#362822');
  grad.addColorStop(0.32, '#8a5833');
  grad.addColorStop(0.65, '#dfa05b');
  grad.addColorStop(0.86, '#f6c87e');
  grad.addColorStop(1.0, '#b9783e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const sun = ctx.createRadialGradient(w * 0.42, h * 0.72, 12, w * 0.42, h * 0.72, w * 0.56);
  sun.addColorStop(0, 'rgba(255, 242, 204, 0.78)');
  sun.addColorStop(0.4, 'rgba(255, 198, 118, 0.34)');
  sun.addColorStop(1, 'rgba(255, 198, 118, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = 'rgba(26, 33, 20, 0.58)';
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w; x += 14) {
    const mound = Math.sin(x * 0.032) * 20 + Math.cos(x * 0.075) * 14;
    ctx.lineTo(x, h * 0.85 + mound);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMuseumRoom(
  isSoftwareGl: boolean,
  maxAnisotropy: number,
): MuseumRoomRig {
  const root = new THREE.Group();
  root.name = 'MuseumGardenRoom';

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

  const { colorMap: marbleColor, roughnessMap: marbleRough } =
    createMarbleTextures(maxAnisotropy);
  const bronzeRough = createBronzeRoughnessTexture(maxAnisotropy);
  const dustTex = createDustSpriteTexture();
  const skyTex = createGoldenGardenSkyTexture();
  textures.push(marbleColor, marbleRough, bronzeRough, dustTex, skyTex);

  // Repeat marble texture more finely across extended floor
  marbleColor.repeat.set(4, 6);
  marbleRough.repeat.set(4, 6);

  const darkMarbleMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: marbleColor,
      roughnessMap: marbleRough,
      roughness: 0.22,
      metalness: 0.08,
      clearcoat: 0.7,
      clearcoatRoughness: 0.14,
      envMapIntensity: 1.25,
    }),
  );

  const floorMarbleMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: marbleColor,
      roughnessMap: marbleRough,
      roughness: 0.14,
      metalness: 0.12,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08,
      transparent: !isSoftwareGl,
      opacity: isSoftwareGl ? 1.0 : 0.72,
      envMapIntensity: 1.35,
    }),
  );

  const agedBronzeMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xc28f52,
      metalness: 0.9,
      roughness: 0.3,
      roughnessMap: bronzeRough,
      anisotropy: 0.65,
      envMapIntensity: 1.45,
    }),
  );

  const darkPlasterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x221c17,
      roughness: 0.72,
      metalness: 0.08,
    }),
  );

  const gardenSkyMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: skyTex,
      fog: false,
    }),
  );

  const gardenMossMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x20291b,
      roughness: 0.88,
      metalness: 0.02,
    }),
  );

  // 1. Reflective Veined Dark Marble Floor extending through the room & garden walkway
  const floorW = 16;
  const floorD = 26;
  let reflector: Reflector | null = null;
  if (!isSoftwareGl) {
    const reflGeo = trackGeo(new THREE.PlaneGeometry(floorW, floorD));
    reflector = new Reflector(reflGeo, {
      clipBias: 0.003,
      textureWidth: 512,
      textureHeight: 512,
      color: 0x6b5842,
      multisample: 0,
    });
    reflector.rotation.x = -Math.PI / 2;
    reflector.position.set(0, 0, -5);
    root.add(reflector);
  }

  const floorTop = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(floorW, floorD)),
    floorMarbleMat,
  );
  floorTop.rotation.x = -Math.PI / 2;
  floorTop.position.set(0, isSoftwareGl ? 0 : 0.006, -5);
  floorTop.receiveShadow = true;
  root.add(floorTop);

  // 2. Grounding Bronze Floor Medallion directly beneath the floating case
  const medallionGroup = new THREE.Group();
  medallionGroup.position.set(0, 0.022, 0);

  const outerBronzeRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(1.18, 1.25, 64)),
    agedBronzeMat,
  );
  outerBronzeRing.rotation.x = -Math.PI / 2;
  outerBronzeRing.receiveShadow = true;
  medallionGroup.add(outerBronzeRing);

  const innerBronzeRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.64, 0.67, 64)),
    agedBronzeMat,
  );
  innerBronzeRing.rotation.x = -Math.PI / 2;
  medallionGroup.add(innerBronzeRing);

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

  const contactShadowMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2.1, 1.25)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.78,
      }),
    ),
  );
  contactShadowMesh.rotation.x = -Math.PI / 2;
  contactShadowMesh.position.y = 0.004;
  medallionGroup.add(contactShadowMesh);
  root.add(medallionGroup);

  // 3. Multi-part Veined Marble & Bronze Architectural Columns (Room + Outer Garden Colonnade)
  function createColumn(x: number, z: number): THREE.Group {
    const col = new THREE.Group();
    col.position.set(x, 0, z);

    const baseLower = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.96, 0.2, 0.96)),
      agedBronzeMat,
    );
    baseLower.position.y = 0.1;
    baseLower.castShadow = true;
    baseLower.receiveShadow = true;
    col.add(baseLower);

    const baseUpper = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.78, 0.18, 0.78)),
      darkMarbleMat,
    );
    baseUpper.position.y = 0.29;
    baseUpper.castShadow = true;
    baseUpper.receiveShadow = true;
    col.add(baseUpper);

    const shaft = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.28, 0.31, 4.15, 24)),
      darkMarbleMat,
    );
    shaft.position.y = 2.45;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    col.add(shaft);

    const collarLow = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.32, 0.034, 12, 32)),
      agedBronzeMat,
    );
    collarLow.rotation.x = Math.PI / 2;
    collarLow.position.y = 0.4;
    col.add(collarLow);

    const collarHigh = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.295, 0.032, 12, 32)),
      agedBronzeMat,
    );
    collarHigh.rotation.x = Math.PI / 2;
    collarHigh.position.y = 4.48;
    col.add(collarHigh);

    const capital = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.86, 0.24, 0.86)),
      agedBronzeMat,
    );
    capital.position.y = 4.64;
    capital.castShadow = true;
    col.add(capital);

    return col;
  }

  const colPositions: [number, number][] = [
    [-4.1, 0.8],
    [4.1, 0.8],
    [-3.1, -3.2],
    [3.1, -3.2],
    // Extended outer garden colonnade columns
    [-3.1, -7.0],
    [3.1, -7.0],
    [-3.1, -10.8],
    [3.1, -10.8],
  ];
  for (const [cx, cz] of colPositions) {
    root.add(createColumn(cx, cz));
  }

  // 4. Golden-Hour Garden Vista & Architectural Room Framing
  const gardenBackdrop = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(26, 12)),
    gardenSkyMat,
  );
  gardenBackdrop.position.set(0, 4.4, -15.6);
  root.add(gardenBackdrop);

  // Split back parapet with open central garden threshold (x in [-1.8, 1.8])
  const parapetSideGeo = trackGeo(new THREE.BoxGeometry(3.8, 0.72, 0.48));
  const parapetCapGeo = trackGeo(new THREE.BoxGeometry(3.88, 0.08, 0.56));
  for (const sx of [-3.7, 3.7]) {
    const pWall = new THREE.Mesh(parapetSideGeo, darkMarbleMat);
    pWall.position.set(sx, 0.36, -4.8);
    pWall.receiveShadow = true;
    root.add(pWall);

    const pCap = new THREE.Mesh(parapetCapGeo, agedBronzeMat);
    pCap.position.set(sx, 0.76, -4.8);
    root.add(pCap);
  }

  // Mossy garden planting beds flanking the outer marble walkway (z = -5.0 to -14.0)
  const gardenBedGeo = trackGeo(new THREE.BoxGeometry(4.6, 0.14, 9.8));
  const leftGardenBed = new THREE.Mesh(gardenBedGeo, gardenMossMat);
  leftGardenBed.position.set(-4.6, 0.07, -9.8);
  leftGardenBed.receiveShadow = true;
  root.add(leftGardenBed);

  const rightGardenBed = new THREE.Mesh(gardenBedGeo, gardenMossMat);
  rightGardenBed.position.set(4.6, 0.07, -9.8);
  rightGardenBed.receiveShadow = true;
  root.add(rightGardenBed);

  // Flanking dark marble side walls of the museum room
  const sideWallGeo = trackGeo(new THREE.BoxGeometry(0.32, 5.2, 10.5));
  const leftWall = new THREE.Mesh(sideWallGeo, darkPlasterMat);
  leftWall.position.set(-5.0, 2.6, -0.4);
  leftWall.receiveShadow = true;
  root.add(leftWall);

  const rightWall = new THREE.Mesh(sideWallGeo, darkPlasterMat);
  rightWall.position.set(5.0, 2.6, -0.4);
  rightWall.receiveShadow = true;
  root.add(rightWall);

  const wainscotGeo = trackGeo(new THREE.BoxGeometry(0.36, 1.05, 10.5));
  const leftWainscot = new THREE.Mesh(wainscotGeo, darkMarbleMat);
  leftWainscot.position.set(-4.98, 0.525, -0.4);
  leftWainscot.receiveShadow = true;
  root.add(leftWainscot);

  const rightWainscot = new THREE.Mesh(wainscotGeo, darkMarbleMat);
  rightWainscot.position.set(4.98, 0.525, -0.4);
  rightWainscot.receiveShadow = true;
  root.add(rightWainscot);

  const sideBronzeTrimGeo = trackGeo(new THREE.BoxGeometry(0.4, 0.07, 10.5));
  for (const sx of [-4.95, 4.95]) {
    const baseTrim = new THREE.Mesh(sideBronzeTrimGeo, agedBronzeMat);
    baseTrim.position.set(sx, 0.035, -0.4);
    root.add(baseTrim);

    const railTrim = new THREE.Mesh(sideBronzeTrimGeo, agedBronzeMat);
    railTrim.position.set(sx, 1.08, -0.4);
    root.add(railTrim);
  }

  // Overhead bronze architrave & garden pergola beams
  const beamCrossGeo = trackGeo(new THREE.BoxGeometry(7.6, 0.34, 0.56));
  for (const bz of [-3.2, -7.0, -10.8]) {
    const crossBeam = new THREE.Mesh(beamCrossGeo, agedBronzeMat);
    crossBeam.position.set(0, 4.92, bz);
    root.add(crossBeam);
  }

  const beamLeft = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.58, 0.36, 15.2)),
    agedBronzeMat,
  );
  beamLeft.position.set(-3.1, 4.92, -5.2);
  root.add(beamLeft);

  const beamRight = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.58, 0.36, 15.2)),
    agedBronzeMat,
  );
  beamRight.position.set(3.1, 4.92, -5.2);
  root.add(beamRight);

  // Bronze floor walkway border inlays extending cleanly into the garden
  const inlayLongGeo = trackGeo(new THREE.BoxGeometry(0.055, 0.016, 16.5));
  const inlayLeft = new THREE.Mesh(inlayLongGeo, agedBronzeMat);
  inlayLeft.position.set(-2.35, 0.018, -5.2);
  root.add(inlayLeft);

  const inlayRight = new THREE.Mesh(inlayLongGeo, agedBronzeMat);
  inlayRight.position.set(2.35, 0.018, -5.2);
  root.add(inlayRight);

  // 5. Green Vines Creeping at the Edges & Across the Garden Colonnade
  const vineStemMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2e4524,
      roughness: 0.74,
      metalness: 0.04,
    }),
  );

  const vinePaths: THREE.CatmullRomCurve3[] = [
    // Left foreground column vine
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-4.65, 0.04, 2.5),
      new THREE.Vector3(-4.2, 0.16, 1.75),
      new THREE.Vector3(-3.82, 0.85, 0.82),
      new THREE.Vector3(-4.35, 1.75, 0.72),
      new THREE.Vector3(-3.85, 2.85, 0.96),
      new THREE.Vector3(-4.22, 3.9, 0.78),
      new THREE.Vector3(-3.8, 4.75, 0.65),
    ]),
    // Right foreground column vine
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(4.65, 0.04, 2.4),
      new THREE.Vector3(4.2, 0.18, 1.68),
      new THREE.Vector3(3.82, 0.95, 0.8),
      new THREE.Vector3(4.36, 1.9, 0.72),
      new THREE.Vector3(3.85, 2.95, 0.95),
      new THREE.Vector3(4.2, 4.0, 0.76),
      new THREE.Vector3(3.78, 4.75, 0.55),
    ]),
    // Midground left column vine
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-3.6, 0.05, -2.0),
      new THREE.Vector3(-3.25, 0.35, -3.05),
      new THREE.Vector3(-2.85, 1.15, -3.15),
      new THREE.Vector3(-3.34, 2.2, -3.35),
      new THREE.Vector3(-2.88, 3.25, -3.12),
      new THREE.Vector3(-3.16, 4.35, -3.22),
      new THREE.Vector3(-2.35, 4.82, -3.15),
    ]),
    // Midground right column vine
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(3.6, 0.05, -2.0),
      new THREE.Vector3(3.25, 0.38, -3.05),
      new THREE.Vector3(2.86, 1.2, -3.15),
      new THREE.Vector3(3.35, 2.25, -3.35),
      new THREE.Vector3(2.88, 3.3, -3.12),
      new THREE.Vector3(3.15, 4.4, -3.2),
      new THREE.Vector3(2.25, 4.82, -3.15),
    ]),
    // Outer garden colonnade vines (z = -7 & -10.8)
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-3.45, 0.08, -6.1),
      new THREE.Vector3(-2.88, 0.9, -6.95),
      new THREE.Vector3(-3.32, 2.1, -7.15),
      new THREE.Vector3(-2.9, 3.4, -6.92),
      new THREE.Vector3(-3.08, 4.78, -7.05),
      new THREE.Vector3(-1.85, 4.86, -7.0),
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(3.45, 0.08, -6.1),
      new THREE.Vector3(2.88, 0.95, -6.95),
      new THREE.Vector3(3.32, 2.15, -7.15),
      new THREE.Vector3(2.9, 3.45, -6.92),
      new THREE.Vector3(3.08, 4.78, -7.05),
      new THREE.Vector3(1.8, 4.86, -7.0),
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.85, 0.14, -9.2),
      new THREE.Vector3(-2.55, 0.2, -10.5),
      new THREE.Vector3(-2.92, 1.4, -10.75),
      new THREE.Vector3(-3.28, 2.8, -10.9),
      new THREE.Vector3(-2.92, 4.3, -10.75),
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(2.85, 0.14, -9.2),
      new THREE.Vector3(2.55, 0.22, -10.5),
      new THREE.Vector3(2.92, 1.45, -10.75),
      new THREE.Vector3(3.28, 2.85, -10.9),
      new THREE.Vector3(2.92, 4.35, -10.75),
    ]),
  ];

  for (const curve of vinePaths) {
    const stem = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(curve, 32, 0.024, 6, false)),
      vineStemMat,
    );
    stem.castShadow = true;
    root.add(stem);
  }

  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.bezierCurveTo(0.065, 0.045, 0.082, 0.14, 0.0, 0.24);
  leafShape.bezierCurveTo(-0.082, 0.14, -0.065, 0.045, 0, 0);
  const leafGeo = trackGeo(new THREE.ShapeGeometry(leafShape, 5));
  const posAttr = leafGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const ly = posAttr.getY(i);
    posAttr.setZ(i, Math.sin((ly / 0.24) * Math.PI) * 0.032);
  }
  leafGeo.computeVertexNormals();

  const leafMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.44,
      metalness: 0.04,
      side: THREE.DoubleSide,
    }),
  );

  const leavesPerVine = 50;
  const totalLeaves = vinePaths.length * leavesPerVine;
  const leafInstanced = new THREE.InstancedMesh(leafGeo, leafMat, totalLeaves);
  leafInstanced.castShadow = true;
  leafInstanced.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const pt = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  let instanceIdx = 0;

  for (let v = 0; v < vinePaths.length; v++) {
    const curve = vinePaths[v];
    for (let i = 0; i < leavesPerVine; i++) {
      const t = (i + 0.3) / leavesPerVine;
      curve.getPointAt(t, pt);
      curve.getTangentAt(t, tangent);

      const angle = i * 2.39996 + v * 1.1;
      const radialOffset = 0.032 + (i % 3) * 0.018;
      dummy.position.set(
        pt.x + Math.cos(angle) * radialOffset,
        pt.y + Math.sin(angle * 0.7) * 0.02,
        pt.z + Math.sin(angle) * radialOffset,
      );

      dummy.rotation.set(
        0.55 + Math.sin(i * 1.7) * 0.45,
        angle + tangent.x * 0.4,
        Math.cos(i * 2.3) * 0.55,
      );
      const scale = 0.78 + ((i * 37 + v * 13) % 100) / 145;
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      leafInstanced.setMatrixAt(instanceIdx, dummy.matrix);

      const hue = 0.255 + ((i * 19 + v * 7) % 100) / 1000;
      const sat = 0.44 + ((i * 23) % 100) / 340;
      const light = 0.24 + ((i * 29) % 100) / 420;
      color.setHSL(hue, sat, light);
      leafInstanced.setColorAt(instanceIdx, color);
      instanceIdx++;
    }
  }
  leafInstanced.instanceMatrix.needsUpdate = true;
  if (leafInstanced.instanceColor) leafInstanced.instanceColor.needsUpdate = true;
  leafInstanced.computeBoundingSphere();
  root.add(leafInstanced);

  // 6. Floating Golden-Hour Dust Motes across the room & garden
  const dustCount = 240;
  const dustPositions = new Float32Array(dustCount * 3);
  const dustSeeds = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPositions[i * 3] = (Math.random() - 0.5) * 7.8;
    dustPositions[i * 3 + 1] = 0.2 + Math.random() * 4.2;
    dustPositions[i * 3 + 2] = -12.0 + Math.random() * 14.8;

    dustSeeds[i * 3] = Math.random() * Math.PI * 2;
    dustSeeds[i * 3 + 1] = 0.14 + Math.random() * 0.32;
    dustSeeds[i * 3 + 2] = 0.035 + Math.random() * 0.075;
  }

  const dustGeo = trackGeo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));

  const dustMat = trackMat(
    new THREE.PointsMaterial({
      map: dustTex,
      color: 0xffd79b,
      size: 0.052,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );

  const dustPoints = new THREE.Points(dustGeo, dustMat);
  dustPoints.frustumCulled = false;
  root.add(dustPoints);

  return {
    root,
    update: (elapsed: number, delta: number) => {
      const attr = dustGeo.attributes.position as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < dustCount; i++) {
        const phase = dustSeeds[i * 3];
        const speed = dustSeeds[i * 3 + 1];
        const drift = dustSeeds[i * 3 + 2];

        arr[i * 3] += Math.sin(elapsed * 0.45 + phase) * drift * delta;
        arr[i * 3 + 1] += speed * 0.055 * delta;
        arr[i * 3 + 2] += Math.cos(elapsed * 0.38 + phase) * drift * delta;

        if (arr[i * 3 + 1] > 4.4) {
          arr[i * 3 + 1] = 0.2;
        }
      }
      attr.needsUpdate = true;
    },
    dispose: () => {
      if (reflector) {
        reflector.dispose();
      }
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
