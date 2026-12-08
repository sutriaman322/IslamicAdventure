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

  const baseY = group.position.y;

  function update(timeSeconds) {
    group.position.y = baseY + Math.sin(timeSeconds * 1.6) * 0.015;
    lanternPivot.rotation.z = Math.sin(timeSeconds * 1.3) * 0.08;
    lanternLight.intensity = 3.2 + Math.sin(timeSeconds * 7.0) * 0.35;
  }

  return { group, update };
}
