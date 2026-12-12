'use client';

import { useEffect, useRef } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CSS3DRenderer, CSS3DObject } from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { getTheme, subscribeTheme } from '../theme';
import { createReflections, type Torch } from './reflections';
import MacScreen, { SCREEN_PX_W, SCREEN_PX_H } from './MacScreen';

const MODEL_DESKTOP = '/macbook/Highpoly.fbx';
const MODEL_MOBILE = '/macbook/Lowpoly.fbx';

// Authored lid stands vertical. Closed folds it onto the deck; open leans it back
// to the same angle the previous mesh used.
const LID_CLOSED = Math.PI / 2;
const LID_OPEN = -Math.PI * 0.12;
const TARGET_WIDTH = 3.3;

function materialName(mesh: THREE.Mesh): string {
  const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  return material?.name ?? '';
}

function isLidMesh(mesh: THREE.Mesh): boolean {
  return mesh.name.startsWith('lid') || mesh.name.startsWith('top');
}

function configureTexture(texture: THREE.Texture, color = true) {
  texture.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
}

type MacBookProps = {
  /** Work mode: face the display toward the viewer beside the project list. */
  paused: boolean;
  focused?: boolean;
  project?: number;
  torch: React.RefObject<Torch>;
};

/** Camera framing: spherical offset around a look target, plus an image-space shift. */
type Frame = {
  az: number;
  pol: number;
  dist: number;
  target: THREE.Vector3;
  ox: number;
  oy: number;
};

const easeInOutCubic = (x: number) =>
  x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

export default function MacBook({ focused = false, project, torch, paused }: MacBookProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const displayRoot = useRef<{ root: Root; paint: (canvas: HTMLCanvasElement) => void } | null>(null);
  const focusedRef = useRef(focused);
  const pausedRef = useRef(paused);
  const invalidate = useRef<() => void>(() => {});

  useEffect(() => {
    focusedRef.current = focused;
    pausedRef.current = paused;
    invalidate.current();
  }, [focused, paused]);

  useEffect(() => {
    const mount = mountRef.current!;
    const width = mount.clientWidth;
    const height = mount.clientHeight;
    const compact = window.matchMedia('(max-width: 1023px), (pointer: coarse)');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const isMobile = compact.matches;
    const isLg = () => window.innerWidth >= 1024;
    let disposed = false;

    mount.style.position = 'relative';

    const renderer = new THREE.WebGLRenderer({
      antialias: !isMobile,
      alpha: true,
      powerPreference: isMobile ? 'low-power' : 'high-performance',
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.25 : 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.position = 'absolute';
    renderer.domElement.style.inset = '0';
    mount.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const environment = pmrem.fromScene(room, 0.04, 0.1, 100, { size: isMobile ? 128 : 256 });
    room.dispose();
    pmrem.dispose();

    const cssRenderer = new CSS3DRenderer();
    cssRenderer.setSize(width, height);
    cssRenderer.domElement.style.position = 'absolute';
    cssRenderer.domElement.style.inset = '0';
    cssRenderer.domElement.style.pointerEvents = 'none';
    mount.appendChild(cssRenderer.domElement);

    const scene = new THREE.Scene();
    scene.environment = environment.texture;

    const camera = new THREE.PerspectiveCamera(38, width / Math.max(height, 1), 0.1, 100);
    camera.position.set(2.4, 1.8, 4.2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = false;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.target.set(0, 0.7, 0);
    controls.minPolarAngle = Math.PI * 0.28;
    controls.maxPolarAngle = Math.PI * 0.62;
    controls.minAzimuthAngle = -Math.PI * 0.45;
    controls.maxAzimuthAngle = Math.PI * 0.45;
    controls.enabled = isLg();
    controls.update();

    // Preferred hero 3/4 view.
    const VIEW_AZIMUTH = 0.48;
    const VIEW_POLAR = 1.15;
    // Work view: square-on to the laptop, looking slightly down onto the keyboard.
    const WORK_POLAR = 1.27;
    const MODEL_YAW = -0.22;

    let modelReady = false;
    const sphere = new THREE.Sphere(new THREE.Vector3(0, 0.7, 0), 2.2);
    // Oriented corners of the open laptop (world space), for tight work framing.
    let corners: THREE.Vector3[] = [];

    const viewSize = () => ({
      w: Math.max(mount.clientWidth, 1),
      h: Math.max(mount.clientHeight, 1),
    });
    const tanHalfV = () => Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);

    const placeCamera = (cam: THREE.PerspectiveCamera, f: Frame) => {
      cam.position.set(
        f.target.x + f.dist * Math.sin(f.pol) * Math.sin(f.az),
        f.target.y + f.dist * Math.cos(f.pol),
        f.target.z + f.dist * Math.sin(f.pol) * Math.cos(f.az)
      );
      cam.lookAt(f.target);
    };

    /** Hero framing: oversized, parked right of centre so it bleeds off the edge. */
    const indexFrame = (sway: number): Frame => {
      const { w, h } = viewSize();
      const lg = isLg();
      // Mobile: big backdrop, sitting low and bleeding off the right behind the hero.
      const rPx = lg ? Math.min(0.42 * w, 0.82 * h) : Math.min(1.05 * w, 0.55 * h);
      const dist = (sphere.radius * h) / (2 * rPx * tanHalfV());
      return {
        az: VIEW_AZIMUTH + sway,
        pol: VIEW_POLAR,
        dist,
        target: sphere.center.clone(),
        ox: (lg ? 0.74 : 0.72) * w - w / 2,
        oy: (lg ? 0.56 : 0.42) * h - h / 2,
      };
    };

    /** Work framing: reserve space for the project list beside or below the lid. */
    const probe = new THREE.PerspectiveCamera();
    const ndc = new THREE.Vector3();
    let workCache: { key: string; frame: Frame } | null = null;
    const workFrame = (): Frame => {
      const { w, h } = viewSize();
      const key = `${w}x${h}`;
      if (workCache?.key === key) return workCache.frame;

      const lg = isLg();
      const target = sphere.center.clone();
      probe.fov = camera.fov;
      probe.aspect = w / h;
      probe.near = camera.near;
      probe.far = camera.far;
      probe.updateProjectionMatrix();

      const extents = (dist: number) => {
        placeCamera(probe, { az: MODEL_YAW, pol: WORK_POLAR, dist, target, ox: 0, oy: 0 });
        probe.updateMatrixWorld(true);
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (const c of corners) {
          ndc.copy(c).project(probe);
          minX = Math.min(minX, ndc.x);
          maxX = Math.max(maxX, ndc.x);
          minY = Math.min(minY, ndc.y);
          maxY = Math.max(maxY, ndc.y);
        }
        return { minX, maxX, minY, maxY };
      };

      // Reserve the lower half for readable experience rows on small screens.
      const fits = (dist: number) => {
        const e = extents(dist);
        const hFill = (e.maxY - e.minY) / (lg ? 1.62 : Math.max(0.25, 0.96 - 160 / h));
        const wFill = (e.maxX - e.minX) / (lg ? 1.21 : 1.74);
        return Math.max(hFill, wFill) <= 1;
      };
      let lo = 0.5;
      let hi = 40;
      for (let i = 0; i < 32; i++) {
        const mid = (lo + hi) / 2;
        if (fits(mid)) hi = mid;
        else lo = mid;
      }
      const dist = hi;
      const e = extents(dist);
      const midX = (e.minX + e.maxX) / 2;
      const bottom = lg ? -(e.maxY - e.minY) / 2 - 0.12 : 0.04;
      const frame: Frame = {
        az: MODEL_YAW,
        pol: WORK_POLAR,
        dist,
        target,
        ox: ((lg ? 0.205 : -0.055) - midX / 2) * w,
        oy: (-(bottom - e.minY) * h) / 2,
      };
      workCache = { key, frame };
      return frame;
    };

    scene.add(new THREE.AmbientLight(0xffffff, 0.25));

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.4);
    keyLight.position.set(4, 7, 5);
    scene.add(keyLight);

    const fill = new THREE.DirectionalLight(0xd7e4ff, 0.85);
    fill.position.set(-5, 3, 2);
    scene.add(fill);

    const rim = new THREE.DirectionalLight(0xffffff, 1.1);
    rim.position.set(0, 3, -5);
    scene.add(rim);

    const reflections = createReflections();
    const spot = new THREE.PointLight(0xff8844, 0, 4, 2);
    scene.add(spot);
    const raycaster = new THREE.Raycaster();
    const cursor = new THREE.Vector2();
    const localRay = new THREE.Ray();
    const hit = new THREE.Vector3();
    const worldToScreen = new THREE.Matrix4();

    const macbook = new THREE.Group();
    scene.add(macbook);

    const textures = new THREE.LoadingManager();
    textures.onLoad = () => invalidate.current();
    const texLoader = new THREE.TextureLoader(textures);
    const keysMap = texLoader.load('/macbook/kys_x16.jpg');
    const grillMap = texLoader.load('/macbook/gryl.png');
    const cameraMap = texLoader.load('/macbook/cam.png');
    configureTexture(keysMap);
    configureTexture(grillMap);
    configureTexture(cameraMap);

    const materials = new Map<string, THREE.Material>();
    const materialFor = (name: string) => {
      const cached = materials.get(name);
      if (cached) return cached;

      const standard = (params: THREE.MeshStandardMaterialParameters) =>
        new THREE.MeshStandardMaterial({ envMapIntensity: 0.85, ...params });

      let material: THREE.Material;
      switch (name) {
        case 'bod':
          material = standard({ color: '#303136', metalness: 1, roughness: 0.42, envMapIntensity: 0.48 });
          break;
        case 'chrome':
          material = standard({ color: '#6e6f73', metalness: 1, roughness: 0.18 });
          break;
        case 'metal':
          material = standard({ color: '#8a8b90', metalness: 1, roughness: 0.32 });
          break;
        case 'gold':
          material = standard({ color: '#d4af37', metalness: 1, roughness: 0.22 });
          break;
        case 'bezel':
          material = standard({ color: '#050505', metalness: 0.4, roughness: 0.25 });
          break;
        case 'black':
        case 'mlack':
          material = standard({ color: '#070708', metalness: 0.15, roughness: 0.62 });
          break;
        case 'rubba':
          material = standard({ color: '#121214', metalness: 0, roughness: 0.82 });
          break;
        case 'keys':
          material = standard({
            map: keysMap,
            color: '#c4c6cf',
            envMapIntensity: 0.32,
            metalness: 0.04,
            roughness: 0.55,
          });
          break;
        case 'gryl':
          material = standard({
            map: grillMap,
            color: '#2c2d31',
            metalness: 0.8,
            roughness: 0.45,
          });
          break;
        case 'cam':
          material = standard({
            map: cameraMap,
            metalness: 0.15,
            roughness: 0.2,
          });
          break;
        case 'cam-mat':
          material = standard({ color: '#111114', metalness: 0.7, roughness: 0.28 });
          break;
        case 'light':
          material = standard({
            color: '#9fffe8',
            emissive: '#7dffe0',
            emissiveIntensity: 0.85,
            metalness: 0,
            roughness: 0.35,
          });
          break;
        case 'backlight':
          material = standard({
            color: '#000000',
            emissive: '#ffb089',
            emissiveIntensity: 0.35,
            metalness: 0,
            roughness: 1,
          });
          break;
        case 'glass':
          material = standard({
            color: '#cfd3dc',
            metalness: 0,
            roughness: 0.04,
            transparent: true,
            opacity: 0.14,
            depthWrite: false,
          });
          break;
        case 'disp':
          material = new THREE.MeshBasicMaterial({ color: '#05060a' });
          break;
        default:
          material = standard({ color: '#222226', metalness: 0.6, roughness: 0.45 });
      }

      if (material instanceof THREE.MeshStandardMaterial && ['bod', 'metal', 'keys'].includes(name)) {
        reflections.apply(material, name === 'keys' ? 0.18 : 0.38);
      }
      material.name = name;
      materials.set(name, material);
      return material;
    };

    const screenDiv = document.createElement('div');
    screenDiv.style.width = `${SCREEN_PX_W}px`;
    screenDiv.style.height = `${SCREEN_PX_H}px`;
    screenDiv.style.pointerEvents = 'none';
    screenDiv.style.backfaceVisibility = 'hidden';
    (
      screenDiv.style as CSSStyleDeclaration & { webkitBackfaceVisibility?: string }
    ).webkitBackfaceVisibility = 'hidden';
    const screenRoot: Root = createRoot(screenDiv);
    displayRoot.current = {
      root: screenRoot,
      paint: (canvas) => {
        reflections.paint(canvas);
        invalidate.current();
      },
    };

    const screenObject = new CSS3DObject(screenDiv);
    let lidGroup: THREE.Group | null = null;
    let openedAt = 0;

    const manager = new THREE.LoadingManager();
    manager.setURLModifier((url) => {
      const file = url.split(/[/\\]/).pop()?.split('?')[0] ?? '';
      if (file === 'kys_x16.jpg' || file === 'gryl.png' || file === 'cam.png') {
        return `/macbook/${file}`;
      }
      return url;
    });

    const loader = new FBXLoader(manager);
    loader.load(isMobile ? MODEL_MOBILE : MODEL_DESKTOP, (fbx) => {
      if (disposed) return;

      const lidMeshes: THREE.Mesh[] = [];
      const lidBox = new THREE.Box3();

      fbx.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.material = materialFor(materialName(mesh));
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        if (isLidMesh(mesh)) lidMeshes.push(mesh);
      });

      macbook.add(fbx);
      fbx.updateMatrixWorld(true);

      for (const mesh of lidMeshes) lidBox.expandByObject(mesh);

      lidGroup = new THREE.Group();
      lidGroup.position.set(
        (lidBox.min.x + lidBox.max.x) / 2,
        lidBox.min.y,
        (lidBox.min.z + lidBox.max.z) / 2
      );
      macbook.add(lidGroup);
      lidGroup.updateMatrixWorld(true);
      for (const mesh of lidMeshes) lidGroup.attach(mesh);

      const display = lidMeshes.find((mesh) => materialName(mesh) === 'disp');
      if (display) {
        const displayBox = new THREE.Box3().setFromObject(display);
        const displaySize = displayBox.getSize(new THREE.Vector3());
        const displayCenter = displayBox.getCenter(new THREE.Vector3());
        displayCenter.z += 0.0015;
        lidGroup.worldToLocal(displayCenter);
        screenObject.position.copy(displayCenter);
        screenObject.scale.set(
          displaySize.x / SCREEN_PX_W,
          displaySize.y / SCREEN_PX_H,
          1
        );
        lidGroup.add(screenObject);
      }

      lidGroup.rotation.x = LID_OPEN;
      lidGroup.updateMatrixWorld(true);

      const fitted = new THREE.Box3().setFromObject(macbook);
      const fittedSize = fitted.getSize(new THREE.Vector3());
      const fittedCenter = fitted.getCenter(new THREE.Vector3());
      const scale = TARGET_WIDTH / fittedSize.x;
      macbook.scale.setScalar(scale);
      macbook.position.set(
        -fittedCenter.x * scale,
        -fittedCenter.y * scale,
        -fittedCenter.z * scale
      );

      // Oriented bounds (before yaw) of what Work should frame: the open lid plus the
      // keyboard — the trackpad and front lip are allowed to crop off the bottom.
      macbook.updateMatrixWorld(true);
      const local = new THREE.Box3();
      if (lidGroup) local.expandByObject(lidGroup);
      fbx.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh && materialName(m) === 'keys') local.expandByObject(m);
      });
      if (local.isEmpty()) local.setFromObject(macbook);
      corners = [];
      for (const x of [local.min.x, local.max.x])
        for (const y of [local.min.y, local.max.y])
          for (const z of [local.min.z, local.max.z]) corners.push(new THREE.Vector3(x, y, z));

      // Slight yaw baked into the model so the default 3/4 view reads like the mock.
      macbook.rotation.y = MODEL_YAW;
      macbook.updateMatrixWorld(true);
      const yaw = new THREE.Matrix4().makeRotationY(MODEL_YAW);
      corners.forEach((c) => c.applyMatrix4(yaw));

      new THREE.Box3().setFromObject(macbook).getBoundingSphere(sphere);
      sphere.radius = Math.max(sphere.radius, 0.01);
      workCache = null;
      modelReady = true;

      lidGroup.rotation.x = LID_CLOSED;
      openedAt = performance.now();
      invalidate.current();
    });

    const screenWorldPos = new THREE.Vector3();
    const screenWorldNormal = new THREE.Vector3();
    const camToScreen = new THREE.Vector3();
    const spherical = new THREE.Spherical();
    let rafId = 0;
    let userOrbiting = false;

    // Current camera framing + tween state.
    let cur: Frame | null = null;
    let tween: { from: Frame; start: number; duration: number } | null = null;
    let lastFocused = focusedRef.current;

    const startTween = (duration: number) => {
      if (cur) tween = { from: { ...cur, target: cur.target.clone() }, start: performance.now(), duration };
    };

    const onControlStart = () => {
      userOrbiting = true;
      tween = null;
    };
    const onControlEnd = () => {
      userOrbiting = false;
      startTween(900);
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('end', onControlEnd);

    const lerpFrame = (a: Frame, b: Frame, k: number): Frame => ({
      az: a.az + (b.az - a.az) * k,
      pol: a.pol + (b.pol - a.pol) * k,
      dist: a.dist + (b.dist - a.dist) * k,
      target: a.target.clone().lerp(b.target, k),
      ox: a.ox + (b.ox - a.ox) * k,
      oy: a.oy + (b.oy - a.oy) * k,
    });

    const applyFrame = (f: Frame) => {
      const { w, h } = viewSize();
      placeCamera(camera, f);
      controls.target.copy(f.target);
      // Image-space shift (CSS3DRenderer honours camera.view too).
      camera.setViewOffset(w, h, -f.ox, -f.oy, w, h);
    };

    // A stationary mobile laptop needs no frames between interaction and resize.
    const requestFrame = () => {
      if (!disposed && !rafId && !pausedRef.current && !document.hidden && modelReady) {
        rafId = requestAnimationFrame(animate);
      }
    };
    const animate = (now: number) => {
      rafId = 0;
      if (pausedRef.current || document.hidden) return;

      let elapsed = 0;
      if (lidGroup && openedAt) {
        elapsed = (now - openedAt) / 1000;
        const progress = reduce.matches ? 1 : Math.min(1, elapsed / 2.5);
        const eased = 1 - Math.pow(1 - progress, 3);
        lidGroup.rotation.x = LID_CLOSED + (LID_OPEN - LID_CLOSED) * eased;
      }

      const focusedNow = focusedRef.current;
      controls.enabled = isLg() && !focusedNow;
      if (focusedNow !== lastFocused) {
        lastFocused = focusedNow;
        userOrbiting = false;
        if (!reduce.matches) startTween(1300);
        else { cur = null; tween = null; }
      }

      if (modelReady) {
        const sway = !compact.matches && !reduce.matches && elapsed > 1 ? Math.sin((elapsed - 1) * 0.22) * 0.1 : 0;
        const goal = focusedNow ? workFrame() : indexFrame(sway);

        if (userOrbiting && cur) {
          controls.update();
          spherical.setFromVector3(camera.position.clone().sub(cur.target));
          cur = { ...cur, az: spherical.theta, pol: spherical.phi };
        } else if (!cur) {
          cur = goal;
        } else if (tween) {
          const p = Math.min(1, (now - tween.start) / tween.duration);
          cur = lerpFrame(tween.from, goal, easeInOutCubic(p));
          if (p >= 1) tween = null;
        } else {
          cur = goal;
        }
        applyFrame(cur);
      }

      if (lidGroup) {
        screenObject.getWorldPosition(screenWorldPos);
        screenObject.getWorldDirection(screenWorldNormal);
        camToScreen.copy(camera.position).sub(screenWorldPos).normalize();
        const facing = screenWorldNormal.dot(camToScreen);
        screenDiv.style.visibility = facing > 0.05 ? 'visible' : 'hidden';
        camera.updateMatrixWorld();
        worldToScreen.copy(screenObject.matrixWorld).invert();
        reflections.viewToScreen.multiplyMatrices(worldToScreen, camera.matrixWorld);

        // Project the same smoothed pointer (or touch sweep) onto the tilted glass.
        const { x, y, opacity } = torch.current;
        const light = getTheme() === 'dark' ? opacity : 0;
        spot.intensity = light * 1.1;
        if (light > 0.001) {
          cursor.set(2 * x / window.innerWidth - 1, 1 - 2 * y / window.innerHeight);
          raycaster.setFromCamera(cursor, camera);
          raycaster.ray.at(Math.max(0, screenWorldPos.distanceTo(camera.position) - 0.9), spot.position);
          localRay.copy(raycaster.ray).applyMatrix4(worldToScreen);
          if (localRay.direction.z < -0.00001) {
            localRay.at(-localRay.origin.z / localRay.direction.z, hit);
            screenDiv.style.setProperty('--beam-x', `${SCREEN_PX_W / 2 + hit.x}px`);
            screenDiv.style.setProperty('--beam-y', `${SCREEN_PX_H / 2 - hit.y}px`);
          }
        }
        screenDiv.style.setProperty('--beam', light.toFixed(3));
        const viewX = reflections.viewToScreen.elements[12];
        screenDiv.style.setProperty('--shift', `${Math.round(viewX * -0.12)}px`);
        screenDiv.style.setProperty('--gloss', (0.18 + 0.45 * (1 - facing)).toFixed(3));
      }

      renderer.render(scene, camera);
      if (lidGroup) cssRenderer.render(scene, camera);
      if (tween || userOrbiting || (!reduce.matches && (elapsed < 2.5 || !compact.matches))) {
        requestFrame();
      }
    };
    invalidate.current = requestFrame;
    controls.addEventListener('change', requestFrame);
    renderer.domElement.addEventListener('webglcontextrestored', requestFrame);
    document.addEventListener('visibilitychange', requestFrame);
    compact.addEventListener('change', requestFrame);
    reduce.addEventListener('change', requestFrame);
    const updates = torch.current.updates;
    updates.addEventListener('change', requestFrame);
    const unsubscribe = subscribeTheme(requestFrame);
    requestFrame();

    const onResize = () => {
      const { w, h } = viewSize();
      renderer.setSize(w, h);
      cssRenderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      workCache = null;
      requestFrame();
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(mount);

    return () => {
      disposed = true;
      invalidate.current = () => {};
      updates.removeEventListener('change', requestFrame);
      unsubscribe();
      document.removeEventListener('visibilitychange', requestFrame);
      compact.removeEventListener('change', requestFrame);
      reduce.removeEventListener('change', requestFrame);
      controls.removeEventListener('change', requestFrame);
      renderer.domElement.removeEventListener('webglcontextrestored', requestFrame);
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('end', onControlEnd);
      controls.dispose();
      displayRoot.current = null;
      queueMicrotask(() => screenRoot.unmount());
      materials.forEach((material) => material.dispose());
      keysMap.dispose();
      grillMap.dispose();
      cameraMap.dispose();
      reflections.dispose();
      environment.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode) mount.removeChild(renderer.domElement);
      if (cssRenderer.domElement.parentNode) mount.removeChild(cssRenderer.domElement);
    };
  }, [torch]);

  useEffect(() => {
    const display = displayRoot.current;
    display?.root.render(<MacScreen index={project} onPaint={display.paint} />);
  }, [project]);

  return (
    <div
      ref={mountRef}
      className="w-full h-full overflow-hidden pointer-events-none lg:pointer-events-auto"
      style={{ cursor: focused ? 'default' : 'grab' }}
    />
  );
}
