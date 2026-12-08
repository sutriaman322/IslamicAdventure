import * as THREE from 'three';
import './style.css';

// Islamic Adventure - Journey of Light
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 25, 65);

const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);

camera.position.set(9, 8, 12);
camera.lookAt(0, 1, 0);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'low-power'
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

document.querySelector('#app').appendChild(renderer.domElement);

// LIGHTING
scene.add(new THREE.HemisphereLight(0xffffff, 0x668855, 2));

const sunlight = new THREE.DirectionalLight(0xfff1cc, 2.5);
sunlight.position.set(8, 15, 8);
sunlight.castShadow = true;
scene.add(sunlight);

// GROUND
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(100, 100),
  new THREE.MeshStandardMaterial({ color: 0x79a85a })
);

ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// BUILDING MATERIALS
const wallMat = new THREE.MeshStandardMaterial({
  color: 0xf1dfb8
});

const goldMat = new THREE.MeshStandardMaterial({
  color: 0xd9a441
});

const domeMat = new THREE.MeshStandardMaterial({
  color: 0x278b78
});

const whiteMat = new THREE.MeshStandardMaterial({
  color: 0xfff5df
});

// MOSQUE BUILDING
const mosque = new THREE.Group();

const base = new THREE.Mesh(
  new THREE.BoxGeometry(5, 3, 4),
  wallMat
);
base.position.y = 1.5;
base.castShadow = true;
base.receiveShadow = true;
mosque.add(base);

// DOME
const dome = new THREE.Mesh(
  new THREE.SphereGeometry(1.35, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2),
  domeMat
);
dome.position.y = 3;
dome.castShadow = true;
mosque.add(dome);

// DOME TOP
const finial = new THREE.Mesh(
  new THREE.ConeGeometry(0.13, 0.65, 8),
  goldMat
);
finial.position.y = 4.45;
mosque.add(finial);

// MINARET
const tower = new THREE.Mesh(
  new THREE.CylinderGeometry(0.38, 0.48, 5, 10),
  whiteMat
);
tower.position.set(3.1, 2.5, -1.3);
tower.castShadow = true;
mosque.add(tower);

const towerRoof = new THREE.Mesh(
  new THREE.ConeGeometry(0.65, 1.2, 10),
  domeMat
);
towerRoof.position.set(3.1, 5.6, -1.3);
mosque.add(towerRoof);

// ARCHES / WINDOWS
for (let i = -1; i <= 1; i++) {
  const windowMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 1.25, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x277c88 })
  );

  windowMesh.position.set(i * 1.5, 1.6, 2.04);
  mosque.add(windowMesh);
}

scene.add(mosque);

// TREES
function createTree(x, z) {
  const tree = new THREE.Group();

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.25, 1.8, 7),
    new THREE.MeshStandardMaterial({ color: 0x80502e })
  );
  trunk.position.y = 0.9;
  tree.add(trunk);

  const leaves = new THREE.Mesh(
    new THREE.SphereGeometry(1.1, 7, 6),
    new THREE.MeshStandardMaterial({ color: 0x287c45 })
  );
  leaves.position.y = 2.1;
  tree.add(leaves);

  tree.position.set(x, 0, z);
  tree.traverse((obj) => {
    if (obj.isMesh) obj.castShadow = true;
  });

  scene.add(tree);
}

[
  [-7, -5], [-6, 4], [7, -5],
  [8, 4], [-10, 0], [10, 0]
].forEach(([x, z]) => createTree(x, z));

// CAMERA TOUCH / MOUSE ROTATION
let dragging = false;
let lastX = 0;
let lastY = 0;
let rotationY = 0;
let rotationX = 0.35;

renderer.domElement.addEventListener('pointerdown', (e) => {
  dragging = true;
  lastX = e.clientX;
  lastY = e.clientY;
});

window.addEventListener('pointerup', () => dragging = false);

window.addEventListener('pointermove', (e) => {
  if (!dragging) return;

  rotationY -= (e.clientX - lastX) * 0.005;
  rotationX += (e.clientY - lastY) * 0.003;

  rotationX = Math.max(-0.2, Math.min(1.1, rotationX));

  lastX = e.clientX;
  lastY = e.clientY;
});

function animate() {
  requestAnimationFrame(animate);

  const radius = 15;
  camera.position.x = Math.sin(rotationY) * radius;
  camera.position.z = Math.cos(rotationY) * radius;
  camera.position.y = 5 + rotationX * 8;
  camera.lookAt(0, 1, 0);

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
});

animate();
