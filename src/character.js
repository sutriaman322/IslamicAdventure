import * as THREE from 'three';

// Shared materials — created once so multiple adventurers dedupe their state.
const COLORS = {
  robe: 0x2f6f6a,
  trim: 0xd9a441,
  wrap: 0xf1dfb8,
  skin: 0xc68642,
  leather: 0x8a6a45,
  boot: 0x6b4a2f,
  lanternGlass: 0xfff0c0,
  lanternGlow: 0xffc766
};

const materials = {
  robe: new THREE.MeshStandardMaterial({
    color: COLORS.robe,
    roughness: 0.9,
    metalness: 0.0
  }),
  trim: new THREE.MeshStandardMaterial({
    color: COLORS.trim,
    roughness: 0.45,
    metalness: 0.35
  }),
  wrap: new THREE.MeshStandardMaterial({
    color: COLORS.wrap,
    roughness: 0.95,
    metalness: 0.0
  }),
  skin: new THREE.MeshStandardMaterial({
    color: COLORS.skin,
    roughness: 1.0,
    metalness: 0.0
  }),
  leather: new THREE.MeshStandardMaterial({
    color: COLORS.leather,
    roughness: 0.85,
    metalness: 0.0
  }),
  boot: new THREE.MeshStandardMaterial({
    color: COLORS.boot,
    roughness: 1.0,
    metalness: 0.0
  }),
  lantern: new THREE.MeshStandardMaterial({
    color: COLORS.lanternGlass,
    emissive: COLORS.lanternGlow,
    emissiveIntensity: 2.2,
    roughness: 0.4,
    metalness: 0.0
  })
};

// Small helper: place a box mesh and register it as a shadow caster.
function addBox(parent, material, width, height, depth, x, y, z) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    material
  );

  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = false;

  parent.add(mesh);
  return mesh;
}

// WARNA UNTUK MODEL GLB
//
// Model di public/models/adventurer.glb hanya punya satu material polos
// tanpa tekstur (metallic 1, roughness 1, tanpa baseColorFactor), jadi ia
// tampil abu-abu metalik. Karena seluruh tubuh ada dalam satu mesh, warna
// tidak bisa diberikan per-objek; kita cat per-vertex memakai pita
// ketinggian tubuh (dari telapak kaki ke ubun-ubun).
//
// Angka "until" adalah posisi relatif 0..1 pada tinggi model, diukur dari
// bind pose GLB ini (tinggi 1,8 unit, tangan terentang ke |x| 0,66).
const PAINT_BANDS = [
  { until: 0.075, color: 0x4a3220, name: 'sepatu' },
  { until: 0.200, color: 0x276059, name: 'gamis bawah' },
  { until: 0.400, color: 0x2f6f6a, name: 'gamis' },
  { until: 0.470, color: 0xd9a441, name: 'ikat pinggang' },
  { until: 0.855, color: 0x3a8a82, name: 'tunik' },
  { until: 0.945, color: 0xc68642, name: 'kulit' },
  { until: 1.010, color: 0xf1dfb8, name: 'sorban' }
];

// Ujung tangan ada di luar lengan, jadi bisa dikenali dari jarak mendatar.
const HAND_COLOR = 0xc68642;
const HAND_MIN_X = 0.5;

// WAJAH
//
// Model ini tidak punya tekstur mata atau mulut, jadi wajahnya dibentuk
// dari vertex color: kening, dua mata, hidung, dan mulut. Sisi depan
// dipastikan dari ujung sepatu yang menjorok ke +z (z 0,26) dan tonjolan
// muka di z 0,21. Koordinatnya dalam satuan model asli (tinggi 1,8 unit,
// kepala y 1,539-1,8, lebar muka |x| <= 0,12).
const FACE_FRONT_MIN_Z = 0.1;
const FACE_MIN_T = 0.855; // awal pita kulit
const FACE_MAX_T = 0.93;  // awal pita sorban

const FACE_FEATURES = [
  { x: -0.042, y: 1.658, rx: 0.03, ry: 0.006, color: 0x3a2416 }, // kening kiri
  { x: 0.042, y: 1.658, rx: 0.03, ry: 0.006, color: 0x3a2416 },  // kening kanan
  { x: -0.042, y: 1.638, rx: 0.024, ry: 0.012, color: 0x241610 }, // mata kiri
  { x: 0.042, y: 1.638, rx: 0.024, ry: 0.012, color: 0x241610 },  // mata kanan
  { x: 0.0, y: 1.614, rx: 0.011, ry: 0.013, color: 0xa8692f },    // hidung
  { x: 0.0, y: 1.583, rx: 0.026, ry: 0.007, color: 0x7a3a2c }     // mulut
];

/**
 * Cat seluruh mesh di dalam `root` dengan warna tubuh.
 * Mengembalikan jumlah mesh yang berhasil dicat.
 */
export function paintSkinnedModel(root) {
  const palette = PAINT_BANDS.map((band) => ({
    until: band.until,
    rgb: new THREE.Color(band.color)
  }));
  const handRgb = new THREE.Color(HAND_COLOR);
  const faceFeatures = FACE_FEATURES.map((feature) => ({
    ...feature,
    rgb: new THREE.Color(feature.color)
  }));

  let painted = 0;

  root.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry) return;

    const geometry = obj.geometry;
    const position = geometry.attributes.position;
    if (!position) return;

    geometry.computeBoundingBox();
    const box = geometry.boundingBox;
    const span = box.max.y - box.min.y || 1;

    const colors = new Float32Array(position.count * 3);

    for (let i = 0; i < position.count; i += 1) {
      const t = (position.getY(i) - box.min.y) / span;

      // Pita terakhir dipakai bila t melewati batas atas (aman untuk
      // model yang tingginya sedikit berbeda dari perkiraan).
      let rgb = palette[palette.length - 1].rgb;
      for (let b = 0; b < palette.length; b += 1) {
        if (t < palette[b].until) {
          rgb = palette[b].rgb;
          break;
        }
      }

      if (Math.abs(position.getX(i)) > HAND_MIN_X) {
        rgb = handRgb;
      }

      // Wajah hanya di sisi depan kepala, supaya tidak ada mata di
      // belakang kepala yang ikut terlihat saat model berbalik.
      if (
        t > FACE_MIN_T
        && t < FACE_MAX_T
        && position.getZ(i) > FACE_FRONT_MIN_Z
      ) {
        const vx = position.getX(i);
        const vy = position.getY(i);

        for (const feature of faceFeatures) {
          const nx = (vx - feature.x) / feature.rx;
          const ny = (vy - feature.y) / feature.ry;

          if (nx * nx + ny * ny <= 1) {
            rgb = feature.rgb;
            break;
          }
        }
      }

      colors[i * 3] = rgb.r;
      colors[i * 3 + 1] = rgb.g;
      colors[i * 3 + 2] = rgb.b;
    }

    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    // Metalness 1 tanpa peta lingkungan membuat permukaan nyaris hitam,
    // jadi turunkan hampir nol agar warna aslinya terbaca.
    const paintedMaterial = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.85,
      metalness: 0.03
    });

    if (Array.isArray(obj.material)) {
      obj.material = obj.material.map(() => paintedMaterial.clone());
    } else {
      obj.material = paintedMaterial;
    }

    painted += 1;
  });

  return painted;
}

/**
 * Build a low-poly adventurer sized for the mosque scene.
 *
 * The figure is ~1.65 units tall and faces +z. Total mesh count is 14
 * plus one PointLight, so it adds negligible geometry cost.
 *
 * Returns { group, update }, where update(timeInSeconds) drives a
 * subtle idle bob and lantern flicker. Call it from your render loop.
 */
export function createAdventurer({
  position = [0, 0, 6],
  rotationY = Math.PI,
  scale = 1
} = {}) {
  const group = new THREE.Group();
  group.name = 'adventurer';
  group.position.set(position[0], position[1], position[2]);
  group.rotation.y = rotationY;
  group.scale.setScalar(scale);

  // Boots — span y 0 to 0.16
  addBox(group, materials.boot, 0.18, 0.16, 0.26, -0.11, 0.08, 0.02);
  addBox(group, materials.boot, 0.18, 0.16, 0.26, 0.11, 0.08, 0.02);

  // Legs — span y 0.16 to 0.71
  addBox(group, materials.robe, 0.16, 0.55, 0.18, -0.11, 0.435, 0);
  addBox(group, materials.robe, 0.16, 0.55, 0.18, 0.11, 0.435, 0);

  // Flared robe skirt — span y 0.24 to 0.86
  addBox(group, materials.robe, 0.58, 0.62, 0.40, 0, 0.55, 0);

  // Sash at the waist — span y 0.78 to 0.86
  addBox(group, materials.trim, 0.60, 0.08, 0.42, 0, 0.82, 0);

  // Tunic — span y 0.80 to 1.30
  addBox(group, materials.robe, 0.48, 0.50, 0.30, 0, 1.05, 0);

  // Arms — span y 0.77 to 1.27
  addBox(group, materials.robe, 0.14, 0.50, 0.16, -0.305, 1.02, 0);
  addBox(group, materials.robe, 0.14, 0.50, 0.16, 0.305, 1.02, 0);

  // Hands
  addBox(group, materials.skin, 0.12, 0.12, 0.13, -0.305, 0.71, 0);
  addBox(group, materials.skin, 0.12, 0.12, 0.13, 0.305, 0.71, 0);

  // Head — span y 1.30 to 1.58
  addBox(group, materials.skin, 0.24, 0.28, 0.24, 0, 1.44, 0);

  // Head wrap — span y 1.48 to 1.61
  addBox(group, materials.wrap, 0.28, 0.13, 0.28, 0, 1.545, 0);

  // Wrap tail down the back (-z is behind, since front is +z)
  addBox(group, materials.wrap, 0.10, 0.30, 0.06, 0, 1.32, -0.16);

  // Satchel on the left hip
  addBox(group, materials.leather, 0.16, 0.18, 0.10, 0.28, 0.75, 0.06);

  // Staff in the right hand
  const staff = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.03, 1.35, 6),
    materials.leather
  );
  staff.position.set(0.34, 0.66, 0);
  staff.castShadow = true;
  group.add(staff);

  // Lantern hangs from the left hand on a short pivot, so it can sway.
  const lanternPivot = new THREE.Group();
  lanternPivot.position.set(-0.34, 0.72, 0.06);
  group.add(lanternPivot);

  addBox(lanternPivot, materials.trim, 0.02, 0.10, 0.02, 0, -0.05, 0);
  addBox(lanternPivot, materials.lantern, 0.11, 0.13, 0.11, 0, -0.165, 0);
  addBox(lanternPivot, materials.trim, 0.13, 0.03, 0.13, 0, -0.245, 0);

  const lanternLight = new THREE.PointLight(COLORS.lanternGlow, 3.2, 4, 2);
  lanternLight.position.set(0, -0.165, 0);
  lanternLight.castShadow = false;
  lanternPivot.add(lanternLight);

  // The figure's feet sit exactly at group.position.y, so a y of 0 puts
  // the boots on the ground plane. Clamp the spawn height so a caller
  // passing a negative y cannot start the adventurer underground.
  const groundClearance = Math.max(0, position[1]);

  // Matches the old peak-to-trough travel of 0.03, but now applied
  // upwards only.
  const BOB_HEIGHT = 0.03;

  function update(timeSeconds) {
    // Unipolar bob: 0 at rest, 1 at the top of the breath. The old
    // sin() went negative and pushed the boots through the ground.
    const bob = (Math.sin(timeSeconds * 1.6) + 1) * 0.5;

    // Hard floor, so no future change to the bob maths can sink the
    // figure below the ground plane either.
    group.position.y = Math.max(0, groundClearance + bob * BOB_HEIGHT);

    lanternPivot.rotation.z = Math.sin(timeSeconds * 1.3) * 0.08;
    lanternLight.intensity = 3.2 + Math.sin(timeSeconds * 7.0) * 0.35;
  }

  return { group, update };
}
