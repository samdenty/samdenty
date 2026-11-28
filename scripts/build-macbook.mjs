// Builds the web-ready MacBook assets from the source model in public/macbook.
//
//   node scripts/build-macbook.mjs
//
// Reads   Highpoly.fbx, Lowpoly.fbx, kys_x16.jpg, gryl.png
// Writes  macbook.glb (meshopt-compressed), keys.jpg, grille.png
//
// The GLB is restructured for the site: metres, Y-up, origin under the centre of
// the base, and a `lid` node whose origin is the hinge axis with the lid baked
// closed, so `lid.rotation.x` from 0 to about -0.6π opens it.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import * as THREE from 'three';

const SRC_DIR = fileURLToPath(new URL('../public/macbook/', import.meta.url));
const OUT_DIR = SRC_DIR;
const KEYS_TEXTURE_MAX = 2048;
const GLTF_TRANSFORM = '@gltf-transform/cli@4.5.1';

// three's loaders and exporter expect a few browser globals.
globalThis.self = globalThis;
globalThis.document = {
  createElementNS: () => ({ addEventListener() {}, removeEventListener() {}, style: {} }),
};
globalThis.FileReader = class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((buffer) => {
      this.result = buffer;
      this.onloadend?.();
    });
  }
};

const { FBXLoader } = await import('three/examples/jsm/loaders/FBXLoader.js');
const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js');
const { mergeVertices } = await import('three/examples/jsm/utils/BufferGeometryUtils.js');

// Surface values from the Principled BSDF materials in Highpoly.usdc. The FBX
// only carries Phong approximations of these.
const MATERIALS = {
  bod: { color: [0.15, 0.15, 0.15], metalness: 1, roughness: 0.4 },
  chrome: { color: [0.1, 0.1, 0.1], metalness: 1, roughness: 0.1 },
  metal: { color: [0.5, 0.5, 0.5], metalness: 1, roughness: 0.5 },
  gold: { color: [0.8, 0.673, 0.164], metalness: 1, roughness: 0.1 },
  keys: { color: [1, 1, 1], metalness: 0, roughness: 0.3 },
  bezel: { color: [0, 0, 0], metalness: 0, roughness: 0 },
  glass: { color: [0, 0, 0], metalness: 0, roughness: 0, opacity: 0.2 },
  disp: { color: [0, 0, 0], metalness: 0, roughness: 0.5 },
  black: { color: [0, 0, 0], metalness: 0, roughness: 0.5 },
  'cam-mat': { color: [0, 0, 0], metalness: 0, roughness: 0.5 },
  cam: { color: [0.02, 0.04, 0.09], metalness: 0, roughness: 0 },
  light: { color: [0, 0, 0], metalness: 0, roughness: 0.5 },
  rubba: { color: [0, 0, 0], metalness: 0, roughness: 0.7 },
  mlack: { color: [0, 0, 0], metalness: 0, roughness: 1 },
  gryl: { color: [0, 0, 0], metalness: 0, roughness: 1 },
  backlight: { color: [0, 0, 0], metalness: 0, roughness: 1 },
};

// Only these materials are textured at runtime; every other mesh drops its UVs.
const TEXTURED = new Set(['keys', 'gryl']);

function loadFbx(name) {
  const file = fs.readFileSync(path.join(SRC_DIR, name));
  const data = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength);
  const warn = console.warn;
  console.warn = () => {};
  const root = new FBXLoader().parse(data, '');
  console.warn = warn;
  root.updateMatrixWorld(true);

  const parts = [];
  root.traverse((object) => {
    if (!object.isMesh) return;
    const geometry = object.geometry.clone().applyMatrix4(object.matrixWorld);
    for (const attribute of Object.keys(geometry.attributes)) {
      if (!['position', 'normal', 'uv'].includes(attribute)) geometry.deleteAttribute(attribute);
    }
    parts.push({
      group: /^(top|lid)_/.test(object.name) ? 'lid' : 'base',
      material: object.material.name,
      geometry,
    });
  });
  return parts;
}

function boundsOf(parts) {
  const box = new THREE.Box3();
  for (const part of parts) {
    part.geometry.computeBoundingBox();
    box.union(part.geometry.boundingBox);
  }
  return box;
}

const find = (parts, group, material) =>
  parts.find((part) => part.group === group && part.material === material);

// --- Minimal PNG support for cropping the 16-bit greyscale grille texture ---

function decodeGreyPng(file) {
  const png = fs.readFileSync(file);
  const width = png.readUInt32BE(16);
  const height = png.readUInt32BE(20);
  const bitDepth = png[24];
  const colorType = png[25];
  const interlace = png[28];
  if (colorType !== 0 || interlace !== 0 || (bitDepth !== 8 && bitDepth !== 16)) {
    throw new Error(`${path.basename(file)}: expected a non-interlaced 8 or 16-bit greyscale PNG`);
  }

  const idat = [];
  for (let offset = 8; offset < png.length; ) {
    const length = png.readUInt32BE(offset);
    if (png.toString('latin1', offset + 4, offset + 8) === 'IDAT') {
      idat.push(png.subarray(offset + 8, offset + 8 + length));
    }
    offset += length + 12;
  }

  const bpp = bitDepth / 8;
  const stride = width * bpp;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const pixels = new Uint8Array(width * height);
  let previous = new Uint8Array(stride);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const row = Uint8Array.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? row[i - bpp] : 0;
      const b = previous[i];
      const c = i >= bpp ? previous[i - bpp] : 0;
      let predicted = 0;
      if (filter === 1) predicted = a;
      else if (filter === 2) predicted = b;
      else if (filter === 3) predicted = (a + b) >> 1;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        predicted = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      row[i] = (row[i] + predicted) & 0xff;
    }
    // Samples are big-endian, so the first byte of each is the most significant.
    for (let x = 0; x < width; x++) pixels[y * width + x] = row[x * bpp];
    previous = row;
  }
  return { width, height, pixels };
}

function encodeGreyPng({ width, height, pixels }) {
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(zlib.crc32(body), body.length + 4);
    return out;
  };

  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8; // bit depth; colour type, compression, filter and interlace stay 0

  const raw = Buffer.alloc((width + 1) * height);
  for (let y = 0; y < height; y++) {
    raw.set(pixels.subarray(y * width, (y + 1) * width), y * (width + 1) + 1);
  }

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** Crops the grille texture to the region its UVs use and rescales the UVs to 0..1. */
function buildGrille(part) {
  const source = decodeGreyPng(path.join(SRC_DIR, 'gryl.png'));
  const uv = part.geometry.attributes.uv;

  let minU = Infinity;
  let maxU = -Infinity;
  let minV = Infinity;
  let maxV = -Infinity;
  for (let i = 0; i < uv.count; i++) {
    minU = Math.min(minU, uv.getX(i));
    maxU = Math.max(maxU, uv.getX(i));
    minV = Math.min(minV, uv.getY(i));
    maxV = Math.max(maxV, uv.getY(i));
  }

  const left = Math.floor(minU * source.width);
  const right = Math.ceil(maxU * source.width);
  const top = Math.floor((1 - maxV) * source.height);
  const bottom = Math.ceil((1 - minV) * source.height);
  const width = right - left;
  const height = bottom - top;

  const pixels = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    const start = (top + y) * source.width + left;
    pixels.set(source.pixels.subarray(start, start + width), y * width);
  }

  for (let i = 0; i < uv.count; i++) {
    uv.setXY(
      i,
      (uv.getX(i) * source.width - left) / width,
      1 - ((1 - uv.getY(i)) * source.height - top) / height,
    );
  }

  fs.writeFileSync(path.join(OUT_DIR, 'grille.png'), encodeGreyPng({ width, height, pixels }));
  return `${width}x${height}`;
}

function buildKeysTexture() {
  const source = path.join(SRC_DIR, 'kys_x16.jpg');
  const output = path.join(OUT_DIR, 'keys.jpg');
  try {
    // sips ships with macOS.
    execFileSync(
      'sips',
      ['-Z', String(KEYS_TEXTURE_MAX), '-s', 'format', 'jpeg', '-s', 'formatOptions', '85', source, '--out', output],
      { stdio: 'ignore' },
    );
    return `resized to ${KEYS_TEXTURE_MAX}px`;
  } catch {
    fs.copyFileSync(source, output);
    return 'copied at full size (sips unavailable)';
  }
}

// --- Assemble ---

const parts = loadFbx('Highpoly.fbx');

// The high-poly logo is a quad that relied on a texture atlas that isn't part of
// the download, so use the low-poly model's logo, which is real geometry.
const lowPolyLogo = find(loadFbx('Lowpoly.fbx'), 'lid', 'chrome');
find(parts, 'lid', 'chrome').geometry = lowPolyLogo.geometry;

const baseParts = parts.filter((part) => part.group === 'base');
const lidParts = parts.filter((part) => part.group === 'lid');

// The source lid stands upright at 90°. Find the hinge axis that lays its inner
// face flat on the deck with its top edge meeting the front edge of the base.
const baseShell = find(parts, 'base', 'bod').geometry;
const lidShell = find(parts, 'lid', 'bod').geometry;
const lidGasket = find(parts, 'lid', 'rubba').geometry;
for (const geometry of [baseShell, lidShell, lidGasket]) geometry.computeBoundingBox();

const deckY = baseShell.boundingBox.max.y;
const frontZ = baseShell.boundingBox.max.z;
const lidTopY = lidShell.boundingBox.max.y;
const lidFaceZ = lidGasket.boundingBox.max.z;
const closedGap = 0.0003;
const hingeZ = (deckY + closedGap + lidFaceZ + frontZ - lidTopY) / 2;
const hingeY = deckY + closedGap + lidFaceZ - hingeZ;

const baseBounds = boundsOf(baseParts);
const origin = new THREE.Vector3(
  (baseShell.boundingBox.min.x + baseShell.boundingBox.max.x) / 2,
  baseBounds.min.y,
  (baseShell.boundingBox.min.z + baseShell.boundingBox.max.z) / 2,
);

for (const part of baseParts) part.geometry.translate(-origin.x, -origin.y, -origin.z);
for (const part of lidParts) {
  part.geometry.translate(-origin.x, -hingeY, -hingeZ).rotateX(Math.PI / 2);
}

const grilleSize = buildGrille(find(parts, 'base', 'gryl'));
const keysResult = buildKeysTexture();

const materials = new Map();
function materialFor(name) {
  if (!materials.has(name)) {
    const spec = MATERIALS[name];
    if (!spec) throw new Error(`No material definition for "${name}"`);
    const material = new THREE.MeshStandardMaterial({
      name,
      metalness: spec.metalness,
      roughness: spec.roughness,
      opacity: spec.opacity ?? 1,
      transparent: spec.opacity !== undefined,
    });
    material.color.setRGB(...spec.color);
    materials.set(name, material);
  }
  return materials.get(name);
}

const scene = new THREE.Scene();
const macbook = new THREE.Group();
macbook.name = 'macbook';
scene.add(macbook);

const groups = { base: new THREE.Group(), lid: new THREE.Group() };
groups.base.name = 'base';
groups.lid.name = 'lid';
groups.lid.position.set(0, hingeY - origin.y, hingeZ - origin.z);
macbook.add(groups.base, groups.lid);

let triangles = 0;
let vertices = 0;
for (const part of parts) {
  if (!TEXTURED.has(part.material)) part.geometry.deleteAttribute('uv');
  const geometry = mergeVertices(part.geometry, 1e-6);
  const mesh = new THREE.Mesh(geometry, materialFor(part.material));
  mesh.name = `${part.group}_${part.material}`;
  groups[part.group].add(mesh);
  triangles += geometry.index.count / 3;
  vertices += geometry.attributes.position.count;
}

const glb = await new GLTFExporter().parseAsync(scene, { binary: true });
const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'macbook-')), 'macbook.glb');
fs.writeFileSync(tmp, Buffer.from(glb));

const output = path.join(OUT_DIR, 'macbook.glb');
execFileSync('npx', ['--yes', GLTF_TRANSFORM, 'meshopt', tmp, output, '--level', 'medium'], {
  stdio: ['ignore', 'ignore', 'inherit'],
});
fs.rmSync(path.dirname(tmp), { recursive: true });

const kb = (file) => `${(fs.statSync(path.join(OUT_DIR, file)).size / 1024).toFixed(0)} KB`;
console.log(`hinge       y=${(hingeY - origin.y).toFixed(4)} z=${(hingeZ - origin.z).toFixed(4)} (metres)`);
console.log(`macbook.glb ${kb('macbook.glb')}  ${parts.length} meshes, ${triangles} triangles, ${vertices} vertices`);
console.log(`keys.jpg    ${kb('keys.jpg')}  ${keysResult}`);
console.log(`grille.png  ${kb('grille.png')}  ${grilleSize}`);
