import * as THREE from 'three';
import type { PackageRig } from './jewelCase';
import type { PortfolioPiece } from './portfolioData';
import {
  createBacklinerTexture,
  createBronzeRoughnessTexture,
  createLeatherTextures,
  createPieceArtworkTexture,
  createPrintPaperTextures,
  createStickerTexture,
  hydrateTextureSlot,
} from './textures';

export function createFramedPoster(
  piece: PortfolioPiece,
  maxAnisotropy: number,
): PackageRig {
  const root = new THREE.Group();
  root.name = `FramedPoster_${piece.id}`;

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
  const bronzeRough = createBronzeRoughnessTexture(maxAnisotropy);
  const paperMaps = createPrintPaperTextures(maxAnisotropy);
  const stickerTex = piece.sticker ? createStickerTexture(piece.sticker, maxAnisotropy) : null;
  const leatherMaps = createLeatherTextures(maxAnisotropy, 'Leather037');
  textures.push(
    backlinerTex,
    bronzeRough,
    paperMaps.bumpMap,
    paperMaps.roughnessMap,
    paperMaps.aoMap,
    leatherMaps.colorMap,
    leatherMaps.bumpMap,
    leatherMaps.roughnessMap,
  );
  if (stickerTex) textures.push(stickerTex);

  const frameW = 1.02;
  const frameH = 1.44;
  const frameD = 0.085;
  const railThick = 0.055;

  const posterW = 0.82;
  const posterH = 1.24;

  const bronzeFrameMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xb08d57,
      metalness: 1.0,
      roughness: 0.24,
      roughnessMap: bronzeRough,
      anisotropy: 0.72,
      clearcoat: 0.18,
      clearcoatRoughness: 0.26,
      envMapIntensity: 1.65,
    }),
  );
  hydrateTextureSlot(bronzeFrameMat, 'Metal008', [2, 2], maxAnisotropy);

  const ebonyMatMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: leatherMaps.colorMap,
      bumpMap: leatherMaps.bumpMap,
      bumpScale: 0.016,
      roughnessMap: leatherMaps.roughnessMap,
      roughness: 0.7,
      metalness: 0.04,
      clearcoat: 0.12,
      clearcoatRoughness: 0.5,
      envMapIntensity: 0.86,
    }),
  );
  hydrateTextureSlot(ebonyMatMat, 'Leather037', [3, 3], maxAnisotropy);

  const glassMat = trackMat(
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
      color: 0xefdcb9,
      transparent: true,
      opacity: 0.3,
    }),
  );

  // 1. Brushed bronze outer frame (4 physical rails + crisp edge highlights)
  const topRail = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(frameW, railThick, frameD)),
    bronzeFrameMat,
  );
  topRail.position.set(0, frameH / 2 - railThick / 2, 0);
  topRail.castShadow = true;
  root.add(topRail);

  const bottomRail = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(frameW, railThick, frameD)),
    bronzeFrameMat,
  );
  bottomRail.position.set(0, -frameH / 2 + railThick / 2, 0);
  bottomRail.castShadow = true;
  root.add(bottomRail);

  const sideRailGeo = trackGeo(
    new THREE.BoxGeometry(railThick, frameH - railThick * 2, frameD),
  );
  const leftRail = new THREE.Mesh(sideRailGeo, bronzeFrameMat);
  leftRail.position.set(-frameW / 2 + railThick / 2, 0, 0);
  leftRail.castShadow = true;
  root.add(leftRail);

  const rightRail = new THREE.Mesh(sideRailGeo, bronzeFrameMat);
  rightRail.position.set(frameW / 2 - railThick / 2, 0, 0);
  rightRail.castShadow = true;
  root.add(rightRail);

  // 2. Solid backing case & rear brass archival plaque
  const backingBox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(frameW - 0.04, frameH - 0.04, 0.028)),
    ebonyMatMat,
  );
  backingBox.position.set(0, 0, -0.024);
  backingBox.castShadow = true;
  root.add(backingBox);

  const rearPlaque = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.42, 0.16, 0.008)),
    bronzeFrameMat,
  );
  rearPlaque.position.set(0, 0.12, -0.042);
  root.add(rearPlaque);

  // 3. Recessed matte museum mat border + inner stepped bronze fillet lip around artwork
  const matBoard = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(frameW - railThick * 2, frameH - railThick * 2)),
    ebonyMatMat,
  );
  matBoard.position.set(0, 0, -0.005);
  root.add(matBoard);

  const filletThick = 0.016;
  const filletDepth = 0.014;
  const filletTopBotGeo = trackGeo(
    new THREE.BoxGeometry(posterW + filletThick * 2, filletThick, filletDepth),
  );
  const filletSideGeo = trackGeo(
    new THREE.BoxGeometry(filletThick, posterH, filletDepth),
  );
  const filletTop = new THREE.Mesh(filletTopBotGeo, bronzeFrameMat);
  filletTop.position.set(0, posterH / 2 + filletThick / 2, 0.006);
  root.add(filletTop);
  const filletBot = new THREE.Mesh(filletTopBotGeo, bronzeFrameMat);
  filletBot.position.set(0, -posterH / 2 - filletThick / 2, 0.006);
  root.add(filletBot);
  const filletL = new THREE.Mesh(filletSideGeo, bronzeFrameMat);
  filletL.position.set(-posterW / 2 - filletThick / 2, 0, 0.006);
  root.add(filletL);
  const filletR = new THREE.Mesh(filletSideGeo, bronzeFrameMat);
  filletR.position.set(posterW / 2 + filletThick / 2, 0, 0.006);
  root.add(filletR);

  // 4. Film poster print plane (facing +Z) on fine-art satin archival stock with subtle edge AO
  const posterMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: coverTexture,
      bumpMap: paperMaps.bumpMap,
      bumpScale: 0.0038,
      roughnessMap: paperMaps.roughnessMap,
      aoMap: paperMaps.aoMap,
      aoMapIntensity: 0.34,
      roughness: 0.48,
      metalness: 0.0,
      clearcoat: 0.14,
      clearcoatRoughness: 0.42,
      envMapIntensity: 0.36,
    }),
  );
  const posterGeo = trackGeo(new THREE.PlaneGeometry(posterW, posterH));
  posterGeo.setAttribute('uv2', posterGeo.attributes.uv);
  const coverMesh = new THREE.Mesh(posterGeo, posterMat);
  coverMesh.position.set(0, 0, 0.008);
  coverMesh.castShadow = true;
  coverMesh.receiveShadow = true;
  root.add(coverMesh);

  // 5. Clear museum acrylic front glass + hard specular bevel lines
  const glassGeo = trackGeo(
    new THREE.BoxGeometry(frameW - railThick * 2, frameH - railThick * 2, 0.008),
  );
  const frontGlass = new THREE.Mesh(glassGeo, glassMat);
  frontGlass.position.set(0, 0, 0.036);
  frontGlass.renderOrder = 5;
  root.add(frontGlass);

  const frameEdges = new THREE.LineSegments(
    trackGeo(new THREE.EdgesGeometry(new THREE.BoxGeometry(frameW, frameH, frameD))),
    edgeLineMat,
  );
  frameEdges.renderOrder = 6;
  root.add(frameEdges);

  // 6. Retail / studio sticker chip adhered to lower-left glass corner (only when work carries logo)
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
      trackGeo(new THREE.PlaneGeometry(0.27, 0.088)),
      stickerMat,
    );
    stickerMesh.position.set(-0.24, -0.53, 0.043);
    stickerMesh.rotation.z = -0.03;
    stickerMesh.renderOrder = 7;
    root.add(stickerMesh);
  }

  const solidMaterials: THREE.Material[] = [bronzeFrameMat, ebonyMatMat, posterMat];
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

    glassMat.opacity = 0.042 * lidAlpha * shellScale;
    edgeLineMat.opacity = 0.3 * lidAlpha * shellScale;
    frontGlass.visible = lidAlpha > 0.02;
    frameEdges.visible = lidAlpha > 0.02;
    if (stickerMesh) stickerMesh.visible = lidAlpha > 0.02;
  };

  return {
    root,
    coverMesh,
    coverHalfWidth: posterW / 2,
    coverHalfHeight: posterH / 2,
    setCoverTexture: (tex: THREE.Texture) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAnisotropy;
      posterMat.map = tex;
      posterMat.needsUpdate = true;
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
