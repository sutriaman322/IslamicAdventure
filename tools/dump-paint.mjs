// Tulis hasil paintSkinnedModel() ke berkas biner untuk diperiksa di luar.
// Dipakai oleh tools/preview-wajah.py:
//   node tools/dump-paint.mjs /path/keluaran.bin
//
// Format: Float32 berurutan x, y, z, r, g, b untuk setiap verteks.
// Warna dalam ruang linier (seperti yang dipakai three.js), jadi
// penampilnya harus mengonversi ke sRGB sebelum ditampilkan.
import { readFileSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { paintSkinnedModel } from '../src/character.js';

const out = process.argv[2];
if (!out) {
  console.error('pakai: node tools/dump-paint.mjs <berkas.bin>');
  process.exit(1);
}

const data = readFileSync(new URL('../public/models/adventurer.glb', import.meta.url));
const jsonLength = data.readUInt32LE(12);
const json = JSON.parse(data.subarray(20, 20 + jsonLength).toString('utf8'));
const binStart = 20 + jsonLength + 8;

const prim = json.meshes[0].primitives[0];
const accessor = json.accessors[prim.attributes.POSITION];
const view = json.bufferViews[accessor.bufferView];
const offset = binStart + (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0);

const positions = new Float32Array(accessor.count * 3);
for (let i = 0; i < accessor.count; i += 1) {
  positions[i * 3] = data.readFloatLE(offset + i * 12);
  positions[i * 3 + 1] = data.readFloatLE(offset + i * 12 + 4);
  positions[i * 3 + 2] = data.readFloatLE(offset + i * 12 + 8);
}

const geometry = new THREE.BufferGeometry();
geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial());
const root = new THREE.Group();
root.add(mesh);

paintSkinnedModel(root);

const color = geometry.getAttribute('color');
const buffer = new Float32Array(accessor.count * 6);

for (let i = 0; i < accessor.count; i += 1) {
  buffer[i * 6] = positions[i * 3];
  buffer[i * 6 + 1] = positions[i * 3 + 1];
  buffer[i * 6 + 2] = positions[i * 3 + 2];
  buffer[i * 6 + 3] = color.getX(i);
  buffer[i * 6 + 4] = color.getY(i);
  buffer[i * 6 + 5] = color.getZ(i);
}

writeFileSync(out, Buffer.from(buffer.buffer));
console.log(`tulis ${accessor.count} verteks ke ${out}`);
