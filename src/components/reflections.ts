import * as THREE from 'three';
import { SCREEN_PX_H, SCREEN_PX_W } from './MacScreen';

export type Torch = { x: number; y: number; opacity: number; updates: EventTarget };

export function createReflections() {
  // A low-resolution copy of the wallpaper models the satin finish of the deck.
  const source = document.createElement('canvas');
  source.width = 128;
  source.height = 80;
  const texture = new THREE.CanvasTexture(source);
  texture.colorSpace = THREE.SRGBColorSpace;
  const viewToScreen = new THREE.Matrix4();

  function paint(canvas: HTMLCanvasElement) {
    const ctx = source.getContext('2d')!;
    ctx.drawImage(canvas, 0, 0, source.width, source.height);
    texture.needsUpdate = true;
  }

  function apply(material: THREE.MeshStandardMaterial, strength: number) {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.viewToScreen = { value: viewToScreen };
      shader.uniforms.wallpaper = { value: texture };
      shader.uniforms.reflectionStrength = { value: strength };
      shader.fragmentShader = `
        uniform mat4 viewToScreen;
        uniform sampler2D wallpaper;
        uniform float reflectionStrength;
      ` + shader.fragmentShader.replace('#include <opaque_fragment>', `
        // Intersect the reflected view ray with the moving display in lid space.
        vec3 origin = (viewToScreen * vec4(-vViewPosition, 1.0)).xyz;
        vec3 ray = mat3(viewToScreen) * reflect(-normalize(vViewPosition), normal);
        if (ray.z < -0.001 && origin.z > 0.0) {
          vec2 hit = origin.xy - ray.xy * (origin.z / ray.z);
          vec2 uv = hit / vec2(${SCREEN_PX_W}.0, ${SCREEN_PX_H}.0) + 0.5;
          vec2 edge = smoothstep(vec2(0.0), vec2(0.15), min(uv, 1.0 - uv));
          vec3 reflected = textureLod(wallpaper, clamp(uv, 0.0, 1.0), 2.4).rgb;
          outgoingLight += reflected * edge.x * edge.y * reflectionStrength;
        }
        #include <opaque_fragment>
      `);
    };
  }

  return { paint, apply, viewToScreen, dispose: () => texture.dispose() };
}
