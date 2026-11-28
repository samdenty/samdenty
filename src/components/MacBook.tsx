'use client';

import { useEffect, useRef } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CSS3DRenderer, CSS3DObject } from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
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

export default function MacBook() {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current!;
    const width = mount.clientWidth;
    const height = mount.clientHeight;
    const isMobile = window.matchMedia('(max-width: 1023px)').matches;
    let disposed = false;

    mount.style.position = 'relative';

    const renderer = new THREE.WebGLRenderer({
      antialias: !isMobile,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.position = 'absolute';
    renderer.domElement.style.inset = '0';
    mount.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const cssRenderer = new CSS3DRenderer();
    cssRenderer.setSize(width, height);
    cssRenderer.domElement.style.position = 'absolute';
    cssRenderer.domElement.style.inset = '0';
    cssRenderer.domElement.style.pointerEvents = 'none';
    mount.appendChild(cssRenderer.domElement);

    const scene = new THREE.Scene();
    scene.environment = envMap;

    const camera = new THREE.PerspectiveCamera(42, width / Math.max(height, 1), 0.1, 100);
    camera.position.set(0.15, 1.55, 4.15);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.6;
    controls.maxDistance = 9;
    controls.target.set(0, 0.72, 0);
    controls.maxPolarAngle = Math.PI * 0.72;
    controls.enabled = !isMobile;
    controls.update();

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

    const macbook = new THREE.Group();
    scene.add(macbook);

    const texLoader = new THREE.TextureLoader();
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
          material = standard({ color: '#3a3b3f', metalness: 1, roughness: 0.34 });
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
            color: '#ffffff',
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
    screenRoot.render(<MacScreen />);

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

      const placed = new THREE.Box3().setFromObject(macbook);
      const placedSize = placed.getSize(new THREE.Vector3());
      const placedCenter = placed.getCenter(new THREE.Vector3());
      // Sit the deck a little below center so the open lid has room.
      const lift = placedSize.y * 0.06;
      macbook.position.y -= lift;
      placedCenter.y -= lift;

      controls.target.copy(placedCenter);
      const fov = (camera.fov * Math.PI) / 180;
      const fit = Math.max(placedSize.y, placedSize.x / camera.aspect) * 0.62;
      const distance = fit / Math.tan(fov / 2);
      camera.position.set(
        placedCenter.x + placedSize.x * 0.04,
        placedCenter.y + placedSize.y * 0.12,
        placedCenter.z + distance
      );
      controls.minDistance = distance * 0.7;
      controls.maxDistance = distance * 2.2;
      controls.update();

      lidGroup.rotation.x = LID_CLOSED;
      openedAt = performance.now();
    });

    const screenWorldPos = new THREE.Vector3();
    const screenWorldNormal = new THREE.Vector3();
    const camToScreen = new THREE.Vector3();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);

      if (lidGroup && openedAt) {
        const elapsed = (performance.now() - openedAt) / 1000;
        const progress = Math.min(1, elapsed / 2.5);
        const eased = 1 - Math.pow(1 - progress, 3);
        lidGroup.rotation.x = LID_CLOSED + (LID_OPEN - LID_CLOSED) * eased;

        if (elapsed > 1 && !isMobile) {
          macbook.rotation.y = Math.sin(elapsed * 0.25) * 0.35;
        }
      }

      controls.update();

      if (lidGroup) {
        screenObject.getWorldPosition(screenWorldPos);
        screenObject.getWorldDirection(screenWorldNormal);
        camToScreen.copy(camera.position).sub(screenWorldPos).normalize();
        screenDiv.style.visibility = screenWorldNormal.dot(camToScreen) > 0.05 ? 'visible' : 'hidden';
      }

      renderer.render(scene, camera);
      if (lidGroup) cssRenderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      const nextWidth = mount.clientWidth;
      const nextHeight = mount.clientHeight;
      camera.aspect = nextWidth / Math.max(nextHeight, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(nextWidth, nextHeight);
      cssRenderer.setSize(nextWidth, nextHeight);
    };
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      queueMicrotask(() => screenRoot.unmount());
      materials.forEach((material) => material.dispose());
      keysMap.dispose();
      grillMap.dispose();
      cameraMap.dispose();
      envMap.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode) mount.removeChild(renderer.domElement);
      if (cssRenderer.domElement.parentNode) mount.removeChild(cssRenderer.domElement);
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="w-full h-full pointer-events-none lg:pointer-events-auto"
      style={{ cursor: 'grab' }}
    />
  );
}
