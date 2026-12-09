// Uji paintSkinnedModel() dengan data verteks asli dari GLB.
// Dijalankan: node tools/check-paint.mjs
//
// Tujuannya membuktikan fungsi yang dipakai game benar-benar menempelkan
// warna ke verteks (bukan hanya "tidak error"), dan tiap pita warna
// benar-benar hadir di model ini.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { paintSkinnedModel } from '../src/character.js';

const GLB = new URL('../public/models/adventurer.glb', import.meta.url);
const data = readFileSync(GLB);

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

const painted = paintSkinnedModel(root);
const color = geometry.getAttribute('color');

const expected = [
  ['sepatu', 0x4a3220],
  ['gamis bawah', 0x276059],
  ['gamis', 0x2f6f6a],
  ['ikat pinggang', 0xd9a441],
  ['tunik', 0x3a8a82],
  ['kulit', 0xc68642],
  ['sorban', 0xf1dfb8]
];

const tolerance = 1e-4;
const counts = expected.map(() => 0);
let uncolored = 0;

for (let i = 0; i < color.count; i += 1) {
  const rgb = new THREE.Color(color.getX(i), color.getY(i), color.getZ(i));
  const hex = rgb.getHex();

  const hit = expected.findIndex(([, want]) => {
    const target = new THREE.Color(want);
    return (
      Math.abs(target.r - rgb.r) < tolerance
      && Math.abs(target.g - rgb.g) < tolerance
      && Math.abs(target.b - rgb.b) < tolerance
    );
  });

  if (hit === -1) {
    uncolored += 1;
  } else {
    counts[hit] += 1;
    void hex;
  }
}

let failed = false;

if (painted !== 1) {
  console.error(`GAGAL: ${painted} mesh dicat, seharusnya 1`);
  failed = true;
}

if (!mesh.material.vertexColors) {
  console.error('GAGAL: material tidak memakai vertexColors');
  failed = true;
}

if (color.count !== accessor.count) {
  console.error(`GAGAL: atribut warna ${color.count} verteks, posisi ${accessor.count}`);
  failed = true;
}

expected.forEach(([name, hex], i) => {
  const ok = counts[i] > 0;
  if (!ok) failed = true;
  console.log(
    `${ok ? 'ok  ' : 'GAGAL'} ${name.padEnd(14)} ${String(counts[i]).padStart(6)} verteks  #${hex.toString(16)}`
  );
});

if (uncolored > 0) {
  console.error(`GAGAL: ${uncolored} verteks tidak masuk pita warna mana pun`);
  failed = true;
}

const metalness = mesh.material.metalness;
console.log(`metalness ${metalness} (harus rendah, bukan 1)`);
if (metalness > 0.2) failed = true;

console.log(failed ? 'HASIL: GAGAL' : 'HASIL: LULUS');
process.exit(failed ? 1 : 0);
