import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EngravedTicks } from './components/EngravedTicks';
import {
  FastTravelEffect,
  type FastTravelVisualHandle,
} from './components/FastTravelEffect';
import { LevelIndicator } from './components/LevelIndicator';
import { createFramedPoster } from './scene/framedPoster';
import { createHeroGate3D } from './scene/heroGate3d';
import { createJewelCase, type PackageRig } from './scene/jewelCase';
import { createLogoChip, type LogoChipRig } from './scene/logoChip';
import { FLOOR_SPACING, PORTFOLIO_PIECES } from './scene/portfolioData';
import { createStatues } from './scene/statues';
import { createDiscSurfaceTexture } from './scene/textures';
import { createTowerHouse } from './scene/towerHouse';
import { createWallProjection } from './scene/wallProjection';

// Pre-allocated math helpers (zero GC inside animation loop)
const _camPos = new THREE.Vector3();
const _lookAt = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _pointerNdc = new THREE.Vector2(99, 99);

const TOTAL_HALLS = PORTFOLIO_PIECES.length; // 0 = THE GATE, 1..6 = Work Halls
const TRAVEL_DURATION = 0.78; // Under 1 second, smooth & heavy
const ROMAN_LEVELS = ['', 'I', 'II', 'III', 'IV', 'V', 'VI'];

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Monotonic fast-travel curve: rapid surge into motion, then smooth heavy settle (zero bounce)
function easeFastTravel(u: number): number {
  const s = smoothstep(0, 1, u);
  return 1 - Math.pow(1 - s, 1.85);
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const subInfoRef = useRef<HTMLParagraphElement | null>(null);
  const levelWrapperRef = useRef<HTMLDivElement | null>(null);
  const levelTextRef = useRef<HTMLSpanElement | null>(null);
  const levelTicksRef = useRef<HTMLDivElement | null>(null);
  const fastTravelRef = useRef<FastTravelVisualHandle | null>(null);

  useEffect(() => {
    const mount = mountRef.current;
    const stageEl = stageRef.current;
    if (!mount || !stageEl) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = window.innerWidth;
    const height = window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    mount.appendChild(renderer.domElement);

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    const scene = new THREE.Scene();
    const bgColor = new THREE.Color(0x1b1510);
    scene.background = bgColor;
    scene.fog = new THREE.FogExp2(0x1b1510, 0.017);

    const baseFov = 42;
    const camera = new THREE.PerspectiveCamera(baseFov, width / height, 0.04, 88);
    camera.position.set(0, 0.25, 4.6);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    // Golden-hour lighting rig
    const hemiLight = new THREE.HemisphereLight(0xffe0b2, 0x201d1a, 1.05);
    scene.add(hemiLight);

    const sunKeyLight = new THREE.DirectionalLight(0xffbe72, 2.65);
    sunKeyLight.position.set(-4.6, 5.4, 4.2);
    sunKeyLight.castShadow = !isSoftwareGl;
    sunKeyLight.shadow.mapSize.set(1024, 1024);
    sunKeyLight.shadow.camera.near = 0.5;
    sunKeyLight.shadow.camera.far = 24;
    sunKeyLight.shadow.camera.left = -5.5;
    sunKeyLight.shadow.camera.right = 5.5;
    sunKeyLight.shadow.camera.top = 5.5;
    sunKeyLight.shadow.camera.bottom = -5.5;
    sunKeyLight.shadow.radius = 3;
    sunKeyLight.shadow.bias = -0.0004;
    sunKeyLight.shadow.normalBias = 0.02;
    scene.add(sunKeyLight);
    scene.add(sunKeyLight.target);

    const rimLight = new THREE.DirectionalLight(0xff9c4e, 1.5);
    rimLight.position.set(3.8, 3.2, -4.4);
    scene.add(rimLight);

    const sideKickerLight = new THREE.DirectionalLight(0xdde6f2, 0.92);
    sideKickerLight.position.set(5.2, 1.3, 2.2);
    scene.add(sideKickerLight);
    scene.add(sideKickerLight.target);

    const frontFillLight = new THREE.DirectionalLight(0xffe8ca, 0.22);
    frontFillLight.position.set(-2.8, 2.2, 4.6);
    scene.add(frontFillLight);

    // Tall multi-story marble & bronze tower-house
    const towerHouse = createTowerHouse(isSoftwareGl, maxAnisotropy);
    scene.add(towerHouse.root);

    // 3D Volumetric Bronze Gate (Floor 0: JOLAADE ADELEYE + Onyx015 + fast-cut clean reel)
    const heroGate3D = createHeroGate3D(maxAnisotropy);
    scene.add(heroGate3D.root);

    // Marble/Bronze plinths & GLTFLoader statue slots across Gate & Levels I..V
    const statues = createStatues(maxAnisotropy);
    scene.add(statues.root);

    // Back-wall cinema projector casting video onto each hall's marble wall
    const wallProjection = createWallProjection(PORTFOLIO_PIECES, maxAnisotropy);
    scene.add(wallProjection.root);

    // Physical 3D packages floating dead-center in each work hall (Levels I..VI)
    // paired with a mini rounded-square company logo chip beside them where genuine
    const sharedDiscSurface = createDiscSurfaceTexture(maxAnisotropy);
    const hallAnchors: THREE.Group[] = [];
    const packages: PackageRig[] = [];
    const chips: (LogoChipRig | null)[] = [];

    for (const piece of PORTFOLIO_PIECES) {
      const anchor = new THREE.Group();
      anchor.position.set(0, -piece.floorIndex * FLOOR_SPACING, 0);

      const rig =
        piece.packageKind === 'jewel-case'
          ? createJewelCase(piece, maxAnisotropy, sharedDiscSurface)
          : createFramedPoster(piece, maxAnisotropy);
      rig.root.position.set(0, 0, 0);
      rig.setLidFade(0);
      anchor.add(rig.root);

      let chip: LogoChipRig | null = null;
      if (piece.sticker !== null) {
        chip = createLogoChip(piece.sticker, maxAnisotropy);
        chip.root.position.set(
          piece.packageKind === 'jewel-case' ? 1.42 : 0.76,
          piece.packageKind === 'jewel-case' ? 0.34 : 0.42,
          0.02,
        );
        anchor.add(chip.root);
      }

      scene.add(anchor);
      hallAnchors.push(anchor);
      packages.push(rig);
      chips.push(chip);
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Strictly discrete single-hall navigation state (0 = THE GATE, 1..6 = Work Halls)
    let currentFloor = 0;
    let fromFloor = 0;
    let targetFloor = 0;
    let isTransitioning = false;
    let transitionProgress = 1;
    let arrivalFade = 0; // Smoothly fades in label + back-wall projection upon arrival
    let arrivalCloseBoost = 0; // Pulls close to hero package on arrival, then settles back slowly
    let towerY = 0;

    // Strict wheel & touch momentum absorption: 1 gesture = strictly 1 hall
    let wheelAccum = 0;
    let lastWheelEventTime = 0;
    let lastWheelAbsDelta = 0;
    let wheelGestureCooldownUntil = 0;

    let dragYaw = 0;
    let dragPitch = 0;
    let targetDragYaw = 0;
    let targetDragPitch = 0;

    let isPointerDown = false;
    let pointerType = 'mouse';
    let lastPointerX = 0;
    let lastPointerY = 0;
    let touchStartY = 0;
    let touchStepped = false;
    let activePieceIdForDrop = PORTFOLIO_PIECES[0].id;

    let prevTowerY = 0;
    let velY = 0;
    let visualSpeed = 0;
    let travelDir = -1;
    let lastFov = baseFov;
    let lastRenderedLevel = -1;

    // Idle transparency state (package ghosts after ~1.25s; title + sub info fade out after ~2.2s)
    let lastInteractionTime = -10;
    let ghostFade = 0;
    let labelIdleFade = 1;
    let wakeRequested = false;
    let prevCurrentFloor = 0;
    let hasPointerMoved = false;

    const stepHall = (deltaFloor: 1 | -1) => {
      wakeRequested = true;
      if (isTransitioning) return;
      const nextFloor = Math.max(0, Math.min(TOTAL_HALLS, currentFloor + deltaFloor));
      if (nextFloor === currentFloor) return;

      fromFloor = currentFloor;
      targetFloor = nextFloor;
      isTransitioning = true;
      transitionProgress = 0;
      arrivalFade = 0;
      wheelAccum = 0;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const now = performance.now();
      const absDelta = Math.abs(e.deltaY);
      const timeSinceLast = now - lastWheelEventTime;
      lastWheelEventTime = now;

      // Absorb inertial tail events from a hard/fast wheel flick so we NEVER skip a hall
      if (isTransitioning || now < wheelGestureCooldownUntil) {
        if (timeSinceLast < 175 && absDelta <= Math.max(24, lastWheelAbsDelta * 1.25)) {
          lastWheelAbsDelta = absDelta;
          wheelGestureCooldownUntil = Math.max(wheelGestureCooldownUntil, now + 185);
          wheelAccum = 0;
          return;
        }
        if (isTransitioning) {
          lastWheelAbsDelta = absDelta;
          wheelGestureCooldownUntil = Math.max(wheelGestureCooldownUntil, now + 185);
          wheelAccum = 0;
          return;
        }
      }

      lastWheelAbsDelta = absDelta;
      if (timeSinceLast > 180) {
        wheelAccum = 0;
      }

      wheelAccum += e.deltaY;
      if (Math.abs(wheelAccum) >= 12) {
        const dir: 1 | -1 = wheelAccum > 0 ? 1 : -1;
        stepHall(dir);
        wheelGestureCooldownUntil = now + TRAVEL_DURATION * 1000 + 240;
        wheelAccum = 0;
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        stepHall(1);
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        stepHall(-1);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      wakeRequested = true;
      hasPointerMoved = true;
      _pointerNdc.set(
        (e.clientX / window.innerWidth) * 2 - 1,
        -(e.clientY / window.innerHeight) * 2 + 1,
      );
      isPointerDown = true;
      pointerType = e.pointerType;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      touchStartY = e.clientY;
      touchStepped = false;
    };

    const onPointerMove = (e: PointerEvent) => {
      _pointerNdc.set(
        (e.clientX / window.innerWidth) * 2 - 1,
        -(e.clientY / window.innerHeight) * 2 + 1,
      );
      hasPointerMoved = true;

      if (!isPointerDown) return;
      wakeRequested = true;
      const dx = e.clientX - lastPointerX;
      const dy = e.clientY - lastPointerY;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;

      if (pointerType === 'touch' && !touchStepped) {
        const swipeDy = e.clientY - touchStartY;
        if (Math.abs(swipeDy) >= 36) {
          touchStepped = true;
          stepHall(swipeDy < 0 ? 1 : -1);
          return;
        }
      }

      targetDragYaw = THREE.MathUtils.clamp(targetDragYaw - dx * 0.0038, -0.64, 0.64);
      targetDragPitch = THREE.MathUtils.clamp(targetDragPitch - dy * 0.0028, -0.32, 0.32);
    };

    const onPointerUp = () => {
      isPointerDown = false;
      touchStepped = false;
    };

    const onPointerLeave = () => {
      hasPointerMoved = false;
    };

    const onClick = () => {
      wakeRequested = true;
    };

    const onDragOver = (e: DragEvent) => {
      e.preventDefault();
    };

    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      const file = e.dataTransfer?.files?.[0];
      if (!file) return;

      const idx = PORTFOLIO_PIECES.findIndex((p) => p.id === activePieceIdForDrop);
      const targetIdx = idx >= 0 ? idx : 0;

      if (file.type.startsWith('image/')) {
        const url = URL.createObjectURL(file);
        new THREE.TextureLoader().load(url, (tex) => {
          packages[targetIdx].setCoverTexture(tex);
          URL.revokeObjectURL(url);
        });
      } else if (file.type.startsWith('video/')) {
        const url = URL.createObjectURL(file);
        wallProjection.setPieceVideo(PORTFOLIO_PIECES[targetIdx].id, url);
      }
    };

    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.setSize(w, h);
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };

    stageEl.addEventListener('wheel', onWheel, { passive: false });
    stageEl.addEventListener('pointerdown', onPointerDown);
    stageEl.addEventListener('pointerleave', onPointerLeave);
    stageEl.addEventListener('click', onClick);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('drop', onDrop);
    window.addEventListener('resize', onResize);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;

      const delta = Math.min(0.05, clock.getDelta());
      const elapsed = clock.getElapsedTime();

      // Advance single-hall camera transition if active
      if (isTransitioning) {
        transitionProgress = Math.min(1, transitionProgress + delta / TRAVEL_DURATION);
        const eased = easeFastTravel(transitionProgress);
        towerY = THREE.MathUtils.lerp(
          -fromFloor * FLOOR_SPACING,
          -targetFloor * FLOOR_SPACING,
          eased,
        );

        // Object first: pull slightly closer as the destination work hall settles in
        if (targetFloor >= 1) {
          const arrivalApproach = smoothstep(0.55, 1.0, transitionProgress);
          arrivalCloseBoost = Math.max(arrivalCloseBoost, arrivalApproach);
        } else {
          arrivalCloseBoost = THREE.MathUtils.damp(arrivalCloseBoost, 0, 8.0, delta);
        }

        if (transitionProgress >= 1) {
          isTransitioning = false;
          currentFloor = targetFloor;
          towerY = -currentFloor * FLOOR_SPACING;
        }
      } else {
        towerY = -currentFloor * FLOOR_SPACING;
        // Slowly settle back to reveal full luminous wall projection behind the centered package
        arrivalCloseBoost = THREE.MathUtils.damp(arrivalCloseBoost, 0, 1.8, delta);
        if (arrivalCloseBoost < 0.002) arrivalCloseBoost = 0;
      }

      // Smoothly ramp hall projection & museum label in on arrival, off immediately on departure
      const targetArrival = !isTransitioning && currentFloor >= 1 ? 1 : 0;
      const arrivalLambda = targetArrival > 0 ? 5.5 : 14.0;
      arrivalFade = THREE.MathUtils.damp(arrivalFade, targetArrival, arrivalLambda, delta);
      if (Math.abs(arrivalFade - targetArrival) < 0.002) {
        arrivalFade = targetArrival;
      }

      // Compute active piece (pre-bind target work piece during transition so playback starts crisp)
      const exactFloor = THREE.MathUtils.clamp(-towerY / FLOOR_SPACING, 0, TOTAL_HALLS);
      const selectedFloorIdx = isTransitioning
        ? targetFloor >= 1
          ? targetFloor
          : currentFloor
        : Math.round(exactFloor);
      const activeWorkIdx = Math.max(
        0,
        Math.min(PORTFOLIO_PIECES.length - 1, selectedFloorIdx - 1),
      );
      const activePiece = PORTFOLIO_PIECES[activeWorkIdx];
      activePieceIdForDrop = activePiece.id;

      // Measure vertical travel velocity & direction (negative = descending deep, positive = ascending high)
      const rawVelY = delta > 0.0001 ? (towerY - prevTowerY) / delta : 0;
      prevTowerY = towerY;
      velY = THREE.MathUtils.damp(velY, rawVelY, 13, delta);
      if (Math.abs(velY) > 0.45) {
        travelDir = velY > 0 ? 1 : -1;
      }

      const rawSpeedNorm = THREE.MathUtils.clamp(Math.abs(velY) / 36, 0, 1);
      const speedLambda = rawSpeedNorm > visualSpeed ? 12 : 6.8;
      visualSpeed = THREE.MathUtils.damp(visualSpeed, rawSpeedNorm, speedLambda, delta);
      if (visualSpeed < 0.004 && rawSpeedNorm === 0) visualSpeed = 0;

      // Damped pointer drag parallax (relaxes slightly during high-speed travel)
      const dragWeight = 1 - visualSpeed * 0.85;
      dragYaw = THREE.MathUtils.damp(dragYaw, targetDragYaw * dragWeight, 6.0, delta);
      dragPitch = THREE.MathUtils.damp(dragPitch, targetDragPitch * dragWeight, 6.0, delta);

      // Update foreground hero packages & adjacent logo chips on a shared sway anchor:
      // Cases ALWAYS FACE FRONT toward camera with gentle sway (no full spin, never back-first)
      for (let i = 0; i < packages.length; i++) {
        const anchor = hallAnchors[i];
        const rig = packages[i];
        const floorY = -PORTFOLIO_PIECES[i].floorIndex * FLOOR_SPACING;
        const isVisible = Math.abs(floorY - towerY) < 26;
        anchor.visible = isVisible;
        if (!isVisible) continue;

        const bobY = Math.sin(elapsed * 0.92 + i * 1.1) * 0.042;
        const swayPitch = Math.sin(elapsed * 0.56 + i) * 0.028;
        const swayYaw = Math.sin(elapsed * 0.36 + i * 1.15) * 0.16;
        const swayRoll = Math.cos(elapsed * 0.62 + i) * 0.018;

        anchor.position.set(0, floorY + bobY, 0);
        anchor.rotation.set(swayPitch, swayYaw, swayRoll);

        if (rig.discGroup) {
          rig.discGroup.rotation.z = elapsed * 0.15 + i * 0.4;
        }
      }

      // Restrained FOV widening during transit
      const nextFov = baseFov + visualSpeed * 5.2;
      if (Math.abs(nextFov - lastFov) > 0.02) {
        camera.fov = nextFov;
        camera.updateProjectionMatrix();
        lastFov = nextFov;
      }

      // Close on arrival (3.28m) -> settle back slowly (4.42m) while package stays dead center
      const dist = 4.42 + visualSpeed * 0.65 - arrivalCloseBoost * 1.14;
      const az = dragYaw;
      const el = 0.07 + dragPitch;

      const dirX = Math.sin(az) * Math.cos(el);
      const dirY = Math.sin(el);
      const dirZ = Math.cos(az) * Math.cos(el);

      // Directional gaze shift: weighted descent look vs upward canopy gaze
      const pitchLookShift =
        travelDir > 0 ? visualSpeed * 1.05 : -visualSpeed * 0.92;
      const pitchCamShift =
        travelDir > 0 ? -visualSpeed * 0.34 : visualSpeed * 0.34;

      // Constant, gentle handheld camera sway ("the room breathing") underneath everything
      const swayPosX =
        Math.sin(elapsed * 0.21) * 0.032 +
        Math.sin(elapsed * 0.34 + 1.1) * 0.012;
      const swayPosY =
        Math.sin(elapsed * 0.17 + 0.7) * 0.022 +
        Math.cos(elapsed * 0.29 + 2.3) * 0.008;
      const swayPosZ = Math.cos(elapsed * 0.13 + 1.9) * 0.024;

      const swayLookX = Math.sin(elapsed * 0.16 + 2.1) * 0.014;
      const swayLookY = Math.cos(elapsed * 0.14 + 0.4) * 0.01;
      const swayRoll = Math.sin(elapsed * 0.12 + 0.8) * 0.0042;

      _lookAt.set(
        swayLookX,
        towerY - 0.02 + pitchLookShift + swayLookY,
        0,
      );

      _camPos.set(
        dirX * dist + swayPosX,
        towerY - 0.02 + pitchCamShift + dirY * dist + swayPosY,
        dirZ * dist + swayPosZ,
      );

      camera.position.copy(_camPos);
      camera.lookAt(_lookAt);
      camera.rotateZ(swayRoll);
      camera.updateMatrixWorld(true);

      // Golden-hour light tracks camera height & blooms gently during transit
      sunKeyLight.position.set(-4.6, towerY + 5.6, 4.2);
      sunKeyLight.target.position.set(0, towerY, 0);
      sunKeyLight.target.updateMatrixWorld();
      sunKeyLight.intensity =
        2.65 + visualSpeed * (travelDir > 0 ? 0.65 : 0.42);
      rimLight.position.set(3.8, towerY + 3.2, -4.4);
      rimLight.intensity = 1.5 + visualSpeed * 0.48;
      sideKickerLight.position.set(5.2, towerY + 1.3, 2.2);
      sideKickerLight.target.position.set(0, towerY, 0);
      sideKickerLight.target.updateMatrixWorld();
      frontFillLight.position.set(-2.8, towerY + 2.2, 4.6);

      // Update 3D Gate, Tower House, and Back-Wall Projection
      heroGate3D.update(elapsed, towerY);

      const activeFloorY = -activePiece.floorIndex * FLOOR_SPACING;
      towerHouse.update(elapsed, delta, activeFloorY, camera.position.y, velY);

      // Back-wall projection autoplays muted on arrival, stops immediately on departure
      const projectionPlaying = !isTransitioning && currentFloor >= 1;
      wallProjection.update(
        activePiece,
        activeFloorY,
        arrivalFade,
        projectionPlaying,
        elapsed,
      );

      fastTravelRef.current?.update(visualSpeed, travelDir, elapsed);

      // Hover / touch / click / scroll wake & ~1.25s idle ghost fade
      if (
        wakeRequested ||
        isTransitioning ||
        isPointerDown ||
        currentFloor === 0 ||
        currentFloor !== prevCurrentFloor
      ) {
        lastInteractionTime = elapsed;
        wakeRequested = false;
        prevCurrentFloor = currentFloor;
      } else if (currentFloor >= 1 && hasPointerMoved) {
        const activeAnchor = hallAnchors[activeWorkIdx];
        activeAnchor.updateMatrixWorld(true);
        _raycaster.setFromCamera(_pointerNdc, camera);
        const hits = _raycaster.intersectObject(activeAnchor, true);
        if (hits.length > 0) {
          lastInteractionTime = elapsed;
        }
      }

      const ghostTarget =
        !isTransitioning && currentFloor >= 1 && elapsed - lastInteractionTime >= 1.25
          ? 1
          : 0;
      const ghostLambda = ghostTarget > ghostFade ? 2.2 : 8.5;
      ghostFade = THREE.MathUtils.damp(ghostFade, ghostTarget, ghostLambda, delta);
      if (Math.abs(ghostFade - ghostTarget) < 0.002) {
        ghostFade = ghostTarget;
      }

      for (let i = 0; i < packages.length; i++) {
        const fadeForHall = i === activeWorkIdx && currentFloor >= 1 ? ghostFade : 0;
        packages[i].setGhostFade(fadeForHall);
        chips[i]?.setGhostFade(fadeForHall);
      }

      renderer.render(scene, camera);

      // Bronze inscription level counter (hidden at THE GATE, counts LEVEL I .. LEVEL VI)
      const levelInt = Math.max(0, Math.min(TOTAL_HALLS, Math.round(exactFloor)));
      if (levelWrapperRef.current && levelTextRef.current) {
        const indicatorOpacity = smoothstep(0.24, 0.62, exactFloor);
        levelWrapperRef.current.style.opacity = indicatorOpacity.toFixed(3);

        if (levelInt >= 1 && levelInt !== lastRenderedLevel) {
          lastRenderedLevel = levelInt;
          levelTextRef.current.textContent = `LEVEL ${ROMAN_LEVELS[levelInt]}`;
          if (levelTicksRef.current) {
            const ticks = levelTicksRef.current.children;
            for (let t = 0; t < ticks.length; t++) {
              const tickEl = ticks[t] as HTMLSpanElement;
              const reached = t < levelInt;
              tickEl.style.backgroundColor = reached
                ? '#b08d57'
                : 'rgba(176, 141, 87, 0.25)';
              tickEl.style.height = t === levelInt - 1 ? '11px' : '7px';
            }
          }
        }
      }

      // Title text & Sub Info: crisp on arrival / wake, smoothly fades out on all halls after ~2.2s idle
      const idleDuration = elapsed - lastInteractionTime;
      const labelIdleTarget =
        !isTransitioning && currentFloor >= 1 && idleDuration >= 2.2 ? 0 : 1;
      const labelLambda = labelIdleTarget > labelIdleFade ? 7.5 : 2.1;
      labelIdleFade = THREE.MathUtils.damp(
        labelIdleFade,
        labelIdleTarget,
        labelLambda,
        delta,
      );
      if (Math.abs(labelIdleFade - labelIdleTarget) < 0.002) {
        labelIdleFade = labelIdleTarget;
      }

      if (labelRef.current && titleRef.current && subInfoRef.current) {
        if (titleRef.current.textContent !== activePiece.title) {
          titleRef.current.textContent = activePiece.title;
        }
        if (subInfoRef.current.textContent !== activePiece.subInfo) {
          subInfoRef.current.textContent = activePiece.subInfo;
        }
        labelRef.current.style.opacity = (arrivalFade * labelIdleFade).toFixed(3);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      tick();
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);

      stageEl.removeEventListener('wheel', onWheel);
      stageEl.removeEventListener('pointerdown', onPointerDown);
      stageEl.removeEventListener('pointerleave', onPointerLeave);
      stageEl.removeEventListener('click', onClick);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('drop', onDrop);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);

      wallProjection.dispose();
      packages.forEach((p) => p.dispose());
      chips.forEach((c) => c?.dispose());
      sharedDiscSurface.dispose();
      statues.dispose();
      heroGate3D.dispose();
      towerHouse.dispose();
      envTexture.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <main className="relative h-full w-full overflow-hidden bg-[#14100d]">
      <div
        ref={mountRef}
        className="pointer-events-none fixed inset-0 z-0 h-full w-full"
      />

      <FastTravelEffect ref={fastTravelRef} />
      <EngravedTicks />
      <LevelIndicator
        wrapperRef={levelWrapperRef}
        levelTextRef={levelTextRef}
        ticksRef={levelTicksRef}
      />

      <div
        ref={stageRef}
        tabIndex={0}
        className="relative z-20 h-full w-full cursor-grab touch-none outline-none active:cursor-grabbing"
      />

      <div
        ref={labelRef}
        className="pointer-events-none fixed bottom-7 left-7 z-30 flex max-w-[82vw] flex-col opacity-0 sm:bottom-8 sm:left-9"
      >
        <div className="mb-2 h-px w-8 bg-[#c9a165]/75" />
        <h2
          ref={titleRef}
          className="font-roman text-base tracking-[0.22em] text-[#f7ecda] uppercase sm:text-[21px]"
          style={{
            textShadow: '0 2px 14px rgba(0,0,0,0.94), 0 1px 3px rgba(0,0,0,0.98)',
          }}
        />
        <p
          ref={subInfoRef}
          className="font-label mt-1 text-[10px] font-medium tracking-[0.26em] text-[#d6b17b] uppercase sm:text-[11px]"
          style={{
            textShadow: '0 1px 10px rgba(0,0,0,0.94), 0 1px 2px rgba(0,0,0,0.98)',
          }}
        />
      </div>
    </main>
  );
}
