import * as THREE from 'three';
import type { PortfolioPiece } from './portfolioData';
import {
  createBacklinerTexture,
  createBronzeRoughnessTexture,
  createDiscLabelTexture,
  createDiscMicroTextures,
  createDiscSurfaceTexture,
  createLeatherTextures,
  createPieceArtworkTexture,
  createPrintPaperTextures,
  createStickerTexture,
  createTrayGrooveTextures,
  hydrateTextureSlot,
} from './textures';

export interface PackageRig {
  root: THREE.Group;
  coverMesh: THREE.Mesh;
  coverHalfWidth: number;
  coverHalfHeight: number;
  discGroup?: THREE.Group;
  setCoverTexture: (tex: THREE.Texture) => void;
  setLidFade: (fade: number) => void;
  setGhostFade: (fade: number) => void;
  dispose: () => void;
}

export function createJewelCase(
  piece: PortfolioPiece,
  maxAnisotropy: number,
  sharedDiscSurface?: THREE.Texture,
): PackageRig {
  const root = new THREE.Group();
  root.name = `JewelCase_${piece.id}`;

  // Offset inner assembly slightly -X so the case + half-slid disc reads dead center around x = 0
  const body = new THREE.Group();
  body.position.x = -0.18;
  root.add(body);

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

  let coverTexture: THREE.Texture;
  if (piece.coverUrl) {
    coverTexture = new THREE.TextureLoader().load(piece.coverUrl, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAnisotropy;
      tex.needsUpdate = true;
    });
    coverTexture.colorSpace = THREE.SRGBColorSpace;
    coverTexture.anisotropy = maxAnisotropy;
  } else {
    coverTexture = createPieceArtworkTexture(piece, maxAnisotropy);
  }
  textures.push(coverTexture);

  const backlinerTex = createBacklinerTexture(maxAnisotropy);
  const discSurfaceTex = sharedDiscSurface || createDiscSurfaceTexture(maxAnisotropy);
  const discMicro = createDiscMicroTextures(maxAnisotropy);
  const discLabelTex = createDiscLabelTexture(piece.title, maxAnisotropy);
  const paperMaps = createPrintPaperTextures(maxAnisotropy);
  const trayMaps = createTrayGrooveTextures(maxAnisotropy);
  const bronzeRough = createBronzeRoughnessTexture(maxAnisotropy);
  const stickerTex = piece.sticker ? createStickerTexture(piece.sticker, maxAnisotropy) : null;
  const leatherMaps = createLeatherTextures(maxAnisotropy, 'Leather030');
  textures.push(
    backlinerTex,
    discMicro.bumpMap,
    discMicro.roughnessMap,
    discLabelTex,
    paperMaps.bumpMap,
    paperMaps.roughnessMap,
    paperMaps.aoMap,
    trayMaps.colorMap,
    trayMaps.bumpMap,
    trayMaps.roughnessMap,
    bronzeRough,
    leatherMaps.colorMap,
    leatherMaps.bumpMap,
    leatherMaps.roughnessMap,
  );
  if (stickerTex) textures.push(stickerTex);

  if (!sharedDiscSurface) textures.push(discSurfaceTex);

  const clearRailMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xd9e1eb,
      metalness: 0.04,
      roughness: 0.045,
      ior: 1.58,
      transparent: true,
      opacity: 0.25,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      envMapIntensity: 2.35,
      depthWrite: false,
    }),
  );

  const frontLidPaneMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xeaf0f7,
      metalness: 0.02,
      roughness: 0.06,
      ior: 1.54,
      transparent: true,
      opacity: 0.042,
      clearcoat: 0.85,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.25,
      depthWrite: false,
    }),
  );

  const edgeLineMat = trackMat(
    new THREE.LineBasicMaterial({
      color: 0xe9eef6,
      transparent: true,
      opacity: 0.32,
    }),
  );

  const spineRibMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xd6dfe8,
      metalness: 0.04,
      roughness: 0.14,
      transparent: true,
      opacity: 0.34,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.85,
      depthWrite: false,
    }),
  );

  const trayMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: trayMaps.colorMap,
      bumpMap: trayMaps.bumpMap,
      bumpScale: 0.008,
      roughnessMap: trayMaps.roughnessMap,
      color: 0xffffff,
      roughness: 0.56,
      metalness: 0.14,
      clearcoat: 0.12,
      clearcoatRoughness: 0.45,
      envMapIntensity: 0.9,
    }),
  );

  // Pebbled Italian leather spine collector wrap & brushed bronze clasps
  const leatherSpineMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: leatherMaps.colorMap,
      bumpMap: leatherMaps.bumpMap,
      bumpScale: 0.018,
      roughnessMap: leatherMaps.roughnessMap,
      roughness: 0.72,
      metalness: 0.04,
      clearcoat: 0.14,
      clearcoatRoughness: 0.48,
      envMapIntensity: 0.85,
    }),
  );
  hydrateTextureSlot(leatherSpineMat, 'Leather030', [1, 4], maxAnisotropy);

  const bronzeTrimMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xb08d57,
      metalness: 1.0,
      roughness: 0.24,
      roughnessMap: bronzeRough,
      anisotropy: 0.7,
      envMapIntensity: 1.65,
    }),
  );

  const caseW = 1.42;
  const caseH = 1.25;
  const caseD = 0.11;
  const coverCenterX = 0.09;

  // 1. Back polycarbonate plate + outer frame rails + crisp edge highlights
  const outerBoxGeo = trackGeo(new THREE.BoxGeometry(caseW, caseH, caseD));
  const outerEdges = new THREE.LineSegments(
    trackGeo(new THREE.EdgesGeometry(outerBoxGeo)),
    edgeLineMat,
  );
  outerEdges.renderOrder = 6;
  body.add(outerEdges);

  const backPlate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(caseW, caseH, 0.008)),
    clearRailMat,
  );
  backPlate.position.set(0, 0, -0.051);
  backPlate.renderOrder = 4;
  backPlate.castShadow = true;
  body.add(backPlate);

  const railTop = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(caseW, 0.02, caseD)),
    clearRailMat,
  );
  railTop.position.set(0, caseH / 2 - 0.01, 0);
  railTop.renderOrder = 4;
  body.add(railTop);

  const railBottom = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(caseW, 0.02, caseD)),
    clearRailMat,
  );
  railBottom.position.set(0, -caseH / 2 + 0.01, 0);
  railBottom.renderOrder = 4;
  body.add(railBottom);

  const railLeft = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.02, caseH - 0.04, caseD)),
    clearRailMat,
  );
  railLeft.position.set(-caseW / 2 + 0.01, 0, 0);
  railLeft.renderOrder = 4;
  body.add(railLeft);

  const rightStopGeo = trackGeo(new THREE.BoxGeometry(0.018, 0.14, caseD));
  const rightStopTop = new THREE.Mesh(rightStopGeo, clearRailMat);
  rightStopTop.position.set(caseW / 2 - 0.009, caseH / 2 - 0.09, 0);
  rightStopTop.renderOrder = 4;
  body.add(rightStopTop);

  const rightStopBottom = new THREE.Mesh(rightStopGeo, clearRailMat);
  rightStopBottom.position.set(caseW / 2 - 0.009, -caseH / 2 + 0.09, 0);
  rightStopBottom.renderOrder = 4;
  body.add(rightStopBottom);

  // 2. Left ribbed frosted spine + stitched Italian leather collector wrap
  const spineGroup = new THREE.Group();
  const spineRibGeo = trackGeo(new THREE.BoxGeometry(0.007, caseH - 0.044, caseD - 0.012));
  for (let i = 0; i < 11; i++) {
    const rib = new THREE.Mesh(spineRibGeo, spineRibMat);
    rib.position.set(-0.686 + i * 0.012, 0, 0);
    rib.renderOrder = 4;
    spineGroup.add(rib);
  }
  const leatherSpineWrap = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.088, caseH - 0.01, caseD + 0.014)),
    leatherSpineMat,
  );
  leatherSpineWrap.position.set(-0.682, 0, 0);
  leatherSpineWrap.castShadow = true;
  spineGroup.add(leatherSpineWrap);

  const claspGeo = trackGeo(new THREE.BoxGeometry(0.115, 0.036, caseD + 0.02));
  for (const cy of [-0.46, 0.46]) {
    const clasp = new THREE.Mesh(claspGeo, bronzeTrimMat);
    clasp.position.set(-0.67, cy, 0);
    spineGroup.add(clasp);
  }
  body.add(spineGroup);

  // 3. Back inlay artwork
  const backInlayMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: backlinerTex,
      roughness: 0.62,
      metalness: 0.05,
    }),
  );
  const backInlay = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.24, 1.19)),
    backInlayMat,
  );
  backInlay.position.set(coverCenterX - 0.01, 0, -0.044);
  backInlay.rotation.y = Math.PI;
  body.add(backInlay);

  // 4. Molded dark disc tray + center spindle hub
  const trayBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.24, 1.19, 0.018)),
    trayMat,
  );
  trayBase.position.set(coverCenterX, 0, -0.026);
  trayBase.castShadow = true;
  trayBase.receiveShadow = true;
  body.add(trayBase);

  const trayRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.605, 0.01, 10, 56)),
    trayMat,
  );
  trayRim.position.set(coverCenterX, 0, -0.015);
  body.add(trayRim);

  const spindleHub = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.072, 0.076, 0.024, 24)),
    trayMat,
  );
  spindleHub.rotation.x = Math.PI / 2;
  spindleHub.position.set(coverCenterX, 0, -0.009);
  body.add(spindleHub);

  // 5. Front cover insert booklet (1.20 x 1.20) on satin litho paper with recessed edge AO
  const coverMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: coverTexture,
      bumpMap: paperMaps.bumpMap,
      bumpScale: 0.004,
      roughnessMap: paperMaps.roughnessMap,
      aoMap: paperMaps.aoMap,
      aoMapIntensity: 0.36,
      roughness: 0.46,
      metalness: 0.0,
      clearcoat: 0.2,
      clearcoatRoughness: 0.36,
      envMapIntensity: 0.42,
    }),
  );
  const coverBackMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: backlinerTex,
      roughness: 0.58,
      metalness: 0.04,
    }),
  );

  const coverGeo = trackGeo(new THREE.PlaneGeometry(1.20, 1.20));
  coverGeo.setAttribute('uv2', coverGeo.attributes.uv);
  const coverMesh = new THREE.Mesh(coverGeo, coverMat);
  coverMesh.position.set(coverCenterX, 0, 0.033);
  coverMesh.castShadow = true;
  coverMesh.receiveShadow = true;
  body.add(coverMesh);

  const bookletBack = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.20, 1.20, 0.006)),
    coverBackMat,
  );
  bookletBack.position.set(coverCenterX, 0, 0.028);
  body.add(bookletBack);

  // 6. Front hinged clear plastic lid + retention tabs + retail wordmark sticker
  const frontLidGeo = trackGeo(new THREE.BoxGeometry(caseW, caseH, 0.008));
  const frontLid = new THREE.Mesh(frontLidGeo, frontLidPaneMat);
  frontLid.position.set(0, 0, 0.051);
  frontLid.renderOrder = 5;
  body.add(frontLid);

  const frontLidEdges = new THREE.LineSegments(
    trackGeo(new THREE.EdgesGeometry(frontLidGeo)),
    edgeLineMat,
  );
  frontLidEdges.position.copy(frontLid.position);
  frontLidEdges.renderOrder = 6;
  body.add(frontLidEdges);

  const tabGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.024, 0.014));
  const tabPositions: [number, number][] = [
    [coverCenterX - 0.33, 0.59],
    [coverCenterX + 0.33, 0.59],
    [coverCenterX - 0.33, -0.59],
    [coverCenterX + 0.33, -0.59],
  ];
  for (const [tx, ty] of tabPositions) {
    const tab = new THREE.Mesh(tabGeo, clearRailMat);
    tab.position.set(tx, ty, 0.043);
    tab.renderOrder = 5;
    body.add(tab);
  }

  // Physical retail sticker chip affixed to front clear lid corner (only when work carries logo)
  let stickerMat: THREE.MeshStandardMaterial | null = null;
  let stickerMesh: THREE.Mesh | null = null;
  if (stickerTex) {
    stickerMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: stickerTex,
        roughness: 0.46,
        metalness: 0.06,
        transparent: true,
        opacity: 1,
      }),
    );
    stickerMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(0.26, 0.088)),
      stickerMat,
    );
    stickerMesh.position.set(-0.34, -0.49, 0.057);
    stickerMesh.rotation.z = -0.04;
    stickerMesh.renderOrder = 7;
    body.add(stickerMesh);
  }

  // 7. Separate CD Disc slid halfway out to the right (+X)
  const discGroup = new THREE.Group();
  discGroup.position.set(0.75, 0.0, 0.004);
  discGroup.rotation.y = -0.04;

  const hubRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.075, 0.195, 48)),
    clearRailMat,
  );
  hubRing.renderOrder = 3;
  discGroup.add(hubRing);

  const discRimGeo = trackGeo(new THREE.CylinderGeometry(0.595, 0.595, 0.013, 64, 1, true));
  discRimGeo.rotateX(Math.PI / 2);
  const discMirrorMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: discSurfaceTex,
      bumpMap: discMicro.bumpMap,
      bumpScale: 0.0028,
      roughnessMap: discMicro.roughnessMap,
      color: 0xffffff,
      metalness: 0.96,
      roughness: 0.11,
      iridescence: 1.0,
      iridescenceIOR: 1.38,
      iridescenceThicknessMinimum: 140,
      iridescenceThicknessMaximum: 560,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 2.1,
      side: THREE.DoubleSide,
    }),
  );
  const discRim = new THREE.Mesh(discRimGeo, discMirrorMat);
  discGroup.add(discRim);

  const dataFaceGeo = trackGeo(new THREE.RingGeometry(0.192, 0.595, 64));
  const dataFront = new THREE.Mesh(dataFaceGeo, discMirrorMat);
  dataFront.position.z = 0.0066;
  dataFront.castShadow = true;
  discGroup.add(dataFront);

  const dataBack = new THREE.Mesh(dataFaceGeo, discMirrorMat);
  dataBack.position.z = -0.0066;
  dataBack.rotation.y = Math.PI;
  discGroup.add(dataBack);

  const mirrorBandRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.184, 0.205, 64)),
    bronzeTrimMat,
  );
  mirrorBandRing.position.z = 0.0072;
  discGroup.add(mirrorBandRing);

  const labelMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: discLabelTex,
      transparent: true,
      roughness: 0.35,
      metalness: 0.25,
      envMapIntensity: 1.1,
    }),
  );
  const labelMesh = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.196, 0.39, 64)),
    labelMat,
  );
  labelMesh.position.z = 0.0076;
  discGroup.add(labelMesh);

  body.add(discGroup);

  // Track opaque materials for smooth idle ghost transparency
  const solidMaterials: THREE.Material[] = [
    trayMat,
    leatherSpineMat,
    bronzeTrimMat,
    backInlayMat,
    coverMat,
    coverBackMat,
    discMirrorMat,
    labelMat,
  ];
  if (stickerMat) solidMaterials.push(stickerMat);
  for (const m of solidMaterials) {
    m.transparent = true;
  }

  let lidFadeValue = 0;
  let ghostFadeValue = 0;

  const applyOpacityState = () => {
    const lidAlpha = 1 - THREE.MathUtils.clamp(lidFadeValue, 0, 1);
    const g = THREE.MathUtils.clamp(ghostFadeValue, 0, 1);
    const solidAlpha = THREE.MathUtils.lerp(1.0, 0.34, g);
    const shellScale = THREE.MathUtils.lerp(1.0, 0.48, g);

    for (const m of solidMaterials) {
      m.opacity = m === stickerMat ? solidAlpha * lidAlpha : solidAlpha;
      m.depthWrite = g < 0.08;
    }

    clearRailMat.opacity = 0.25 * shellScale;
    spineRibMat.opacity = 0.34 * shellScale;
    frontLidPaneMat.opacity = 0.042 * lidAlpha * shellScale;
    edgeLineMat.opacity = 0.32 * lidAlpha * shellScale;

    frontLid.visible = lidAlpha > 0.02;
    frontLidEdges.visible = lidAlpha > 0.02;
    if (stickerMesh) stickerMesh.visible = lidAlpha > 0.02;
  };

  return {
    root,
    coverMesh,
    coverHalfWidth: 0.6,
    coverHalfHeight: 0.6,
    discGroup,
    setCoverTexture: (tex: THREE.Texture) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAnisotropy;
      coverMat.map = tex;
      coverMat.needsUpdate = true;
      if (coverTexture !== tex) {
        coverTexture.dispose();
        coverTexture = tex;
      }
    },
    setLidFade: (fade: number) => {
      lidFadeValue = fade;
      applyOpacityState();
    },
    setGhostFade: (fade: number) => {
      ghostFadeValue = fade;
      applyOpacityState();
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      coverTexture.dispose();
    },
  };
}
