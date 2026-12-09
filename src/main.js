import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import './style.css';
import { createAdventurer, paintSkinnedModel } from './character.js';
import { buildQuestions } from './quiz.js';
import { createQuizPanel, SOURCE_LINE } from './quiz-panel.js';
import { createHistoryQuest } from './history-quiz.js';
import { HISTORY_LEVELS } from './history-quiz-data.js';
import { makeGroundTexture, makeDirtTexture } from './terrain-texture.js';

// Islamic Adventure - Journey of Light
// Resolved first: the renderer sizes itself from this element's box, so
// it must exist before the canvas is appended.
const appRoot = document.querySelector('#app');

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

// ADAPTIVE FIELD OF VIEW
// The vertical FOV is fixed by design, which means a portrait phone -
// aspect around 0.46 - would get a horizontal FOV of only ~29 degrees
// against ~91 on a widescreen desktop. The mosque and adventurer are
// then cropped horizontally. Widening the vertical FOV below aspect 1
// holds the horizontal framing steady; MAX_FOV keeps it short of the
// fisheye distortion that a full correction would need.
const BASE_FOV = 60;
const MAX_FOV = 80;

function computeFov(aspect) {
  if (!Number.isFinite(aspect) || aspect <= 0) return BASE_FOV;
  if (aspect >= 1) return BASE_FOV;

  const halfTan = Math.tan(THREE.MathUtils.degToRad(BASE_FOV) / 2);
  const fov = 2 * Math.atan(halfTan / aspect);

  return Math.min(MAX_FOV, THREE.MathUtils.radToDeg(fov));
}

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'low-power'
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

appRoot.appendChild(renderer.domElement);

/**
 * Match the canvas to the viewport and re-derive the projection.
 *
 * Sizes from the #app box rather than the window: the stylesheet gives
 * that element a 100dvh height, so it tracks the mobile browser chrome
 * far more predictably than window.innerHeight does. Both dimensions
 * are floored at 1px, because a zero-height canvas makes camera.aspect
 * NaN and blanks the scene for good.
 *
 * Called on resize, on orientation change (deferred a frame, since some
 * browsers report the outgoing size during the event), and on
 * visualViewport resize for the address bar collapsing.
 */
function resizeRendererToViewport() {
  const rect = appRoot.getBoundingClientRect();

  const width = Math.max(
    1,
    Math.round(rect.width) || window.innerWidth
  );

  const height = Math.max(
    1,
    Math.round(rect.height) || window.innerHeight
  );

  camera.aspect = width / height;
  camera.fov = computeFov(camera.aspect);
  camera.updateProjectionMatrix();

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.setSize(width, height);
}

resizeRendererToViewport();

// LIGHTING
scene.add(new THREE.HemisphereLight(0xffffff, 0x668855, 2));

const sunlight = new THREE.DirectionalLight(0xfff1cc, 2.5);
sunlight.position.set(8, 15, 8);
sunlight.castShadow = true;
scene.add(sunlight);

// GROUND
// Tanah memakai tekstur yang dibuat saat runtime (src/terrain-texture.js):
// bercak hijau, rumput menguning, dan butiran halus, bukan satu warna datar.
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(100, 100),
  new THREE.MeshStandardMaterial({ map: makeGroundTexture(18, 18), roughness: 1 })
);

ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// RUMPUT LIAR
// Rumput disebar berkelompok, bukan rapi seperti karpet: tiap rumpun berisi
// 3-6 helai dengan tinggi, kemiringan, dan warna berbeda. Jalan setapak dan
// halaman masjid dilewati supaya tanahnya tetap bersih.
{
  const blade = new THREE.ConeGeometry(0.045, 1, 3);
  blade.translate(0, 0.5, 0); // pangkal helai di y = 0

  const BLADES = 1900;
  const grass = new THREE.InstancedMesh(
    blade,
    new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, flatShading: true }),
    BLADES
  );

  const shades = [0x486f2f, 0x588a3a, 0x6fa347, 0x86a94f].map((hex) => new THREE.Color(hex));

  let seed = 20240607; // tetap sama tiap kali dimuat
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  const onPaving = (x, z) =>
    (Math.abs(x) < 2.1 && z > 2.2 && z < 14.2) ||
    (Math.abs(x) < 3.7 && Math.abs(z - 3.35) < 1.7);

  const dummy = new THREE.Object3D();
  let placed = 0;
  let tries = 0;

  while (placed < BLADES && tries < BLADES * 20) {
    tries += 1;

    const angle = rand() * Math.PI * 2;
    const radius = 3.2 + Math.sqrt(rand()) * 33;
    const cx = Math.cos(angle) * radius;
    const cz = Math.sin(angle) * radius;
    const clump = 3 + Math.floor(rand() * 4);

    for (let k = 0; k < clump && placed < BLADES; k += 1) {
      const x = cx + (rand() - 0.5) * 0.55;
      const z = cz + (rand() - 0.5) * 0.55;
      if (onPaving(x, z)) continue;

      dummy.position.set(x, 0, z);
      dummy.rotation.set((rand() - 0.5) * 0.3, rand() * Math.PI * 2, (rand() - 0.5) * 0.3);
      dummy.scale.set(0.6 + rand() * 0.8, 0.22 + rand() * 0.4, 0.6 + rand() * 0.8);
      dummy.updateMatrix();

      grass.setMatrixAt(placed, dummy.matrix);
      grass.setColorAt(placed, shades[Math.floor(rand() * shades.length)]);
      placed += 1;
    }
  }

  grass.count = placed;
  grass.instanceMatrix.needsUpdate = true;
  if (grass.instanceColor) grass.instanceColor.needsUpdate = true;
  grass.frustumCulled = false;
  scene.add(grass);

  console.log('Grass blades:', placed);
}


// VILLAGE PATH - jalan tanah di depan masjid
const villagePath = new THREE.Mesh(
  new THREE.PlaneGeometry(3.2, 12),
  new THREE.MeshStandardMaterial({
    map: makeDirtTexture(1, 4),
    roughness: 1,
    side: THREE.DoubleSide
  })
);
villagePath.rotation.x = -Math.PI / 2;
villagePath.position.set(0, 0.03, 8);
villagePath.receiveShadow = true;
scene.add(villagePath);

// MOSQUE COURTYARD - halaman batu di depan masjid
const courtyard = new THREE.Mesh(
  new THREE.PlaneGeometry(7, 3),
  new THREE.MeshStandardMaterial({
    map: makeDirtTexture(2, 1),
    color: 0xcfc7ae,
    roughness: 0.95
  })
);
courtyard.rotation.x = -Math.PI / 2;
courtyard.position.set(0, 0.04, 3.35);
courtyard.receiveShadow = true;
scene.add(courtyard);

// VISIBLE GRASS TUFTS - low-poly vegetation
{
  const positions = [
    [-4.5, 5], [-5.5, 7], [-4.5, 9],
    [-6.5, 11], [-4.5, 13], [-7.5, 15],
    [4.5, 5], [5.5, 7], [4.5, 9],
    [6.5, 11], [4.5, 13], [7.5, 15],
    [-8, 3], [-9, 7], [-8, 11], [-9, 15],
    [8, 3], [9, 7], [8, 11], [9, 15]
  ];

  const grass = new THREE.InstancedMesh(
    new THREE.ConeGeometry(0.11, 0.65, 4),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }),
    positions.length * 3
  );

  const dummy = new THREE.Object3D();
  let index = 0;

  for (const [x, z] of positions) {
    for (let j = 0; j < 3; j++) {
      const angle = j * Math.PI * 2 / 3;
      dummy.position.set(
        x + Math.cos(angle) * 0.12,
        0.325,
        z + Math.sin(angle) * 0.12
      );
      dummy.rotation.set(0, angle, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      grass.setMatrixAt(index, dummy.matrix);
      grass.setColorAt(
        index,
        new THREE.Color(j === 1 ? 0x287b32 : 0x49a83d)
      );
      index++;
    }
  }

  grass.instanceMatrix.needsUpdate = true;
  if (grass.instanceColor) grass.instanceColor.needsUpdate = true;
  grass.frustumCulled = false;
  grass.castShadow = false;
  scene.add(grass);
}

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

// ADVENTURER
const adventurer = createAdventurer({
  position: [0, 0, 5],
  rotationY: Math.PI
});

scene.add(adventurer.group);

// RIGGED GLB CHARACTER
let characterMixer = null;
let walkAction = null;

const characterLoader = new GLTFLoader();

characterLoader.load(
  `${import.meta.env.BASE_URL}models/adventurer.glb`,
  (gltf) => {
    const model = gltf.scene;

    // Normalize character height to approximately 1.65 units.
    model.updateMatrixWorld(true);
    let bounds = new THREE.Box3().setFromObject(model);
    const height = bounds.max.y - bounds.min.y;

    if (height > 0) {
      model.scale.setScalar(1.65 / height);
    }

    model.updateMatrixWorld(true);
    bounds = new THREE.Box3().setFromObject(model);

    // Center the model and place its feet on the ground.
    model.position.x -= (bounds.min.x + bounds.max.x) / 2;
    model.position.z -= (bounds.min.z + bounds.max.z) / 2;
    model.position.y -= bounds.min.y;

    model.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });

    // GLB ini tidak punya tekstur maupun warna dasar, jadi tubuhnya dicat
    // per-vertex (gamis, ikat pinggang, kulit, sorban) sebelum dipasang.
    const paintedMeshes = paintSkinnedModel(model);
    console.log('Character painted:', paintedMeshes, 'mesh');

    // Keep the existing player group for joystick and camera compatibility.
    for (const child of [...adventurer.group.children]) {
      adventurer.group.remove(child);
    }

    adventurer.group.add(model);

    characterMixer = new THREE.AnimationMixer(model);

    const walkClip = gltf.animations.find(
      (clip) => /walk/i.test(clip.name)
    ) || gltf.animations[0];

    if (walkClip) {
      walkAction = characterMixer.clipAction(walkClip);
      walkAction.play();
      walkAction.paused = true;
      console.log('Character animation:', walkClip.name);
    }

    console.log('Rigged adventurer loaded:', gltf.animations.map(a => a.name));
  },
  undefined,
  (error) => {
    console.error('GLB loading failed; using fallback character:', error);
  }
);

// COLLECTIBLE LANTERNS
const LANTERN_SPOTS = [
  [4.5, 5.5],
  [-5.5, 5.0],
  [7.5, -2.5],
  [-7.0, -3.5],
  [0.0, 8.5],
  [-3.5, -6.0]
];

const lanternGlowMat = new THREE.MeshStandardMaterial({
  color: 0xfff0c0,
  emissive: 0xffc766,
  emissiveIntensity: 2.4,
  roughness: 0.4,
  metalness: 0.0
});

const lanternFrameMat = new THREE.MeshStandardMaterial({
  color: 0xd9a441,
  roughness: 0.45,
  metalness: 0.35
});

const collectibles = [];

function createLantern(x, z) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.07, 0.9, 6),
    lanternFrameMat
  );
  post.position.y = 0.45;
  post.castShadow = true;
  group.add(post);

  const glow = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.42, 0.34),
    lanternGlowMat
  );
  glow.position.y = 1.15;
  group.add(glow);

  const cap = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.24, 4),
    lanternFrameMat
  );
  cap.position.y = 1.5;
  cap.rotation.y = Math.PI / 4;
  group.add(cap);

  const light = new THREE.PointLight(0xffc766, 2.4, 7, 2);
  light.position.y = 1.15;
  group.add(light);

  const halo = new THREE.Mesh(
    new THREE.CircleGeometry(0.9, 20),
    new THREE.MeshBasicMaterial({
      color: 0xffe6a3,
      transparent: true,
      opacity: 0.26,
      depthWrite: false
    })
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.02;
  group.add(halo);

  scene.add(group);

  collectibles.push({
    group,
    glow,
    cap,
    light,
    halo,
    x,
    z,
    collected: false,
    // Soal yang menempel pada lentera ini, diisi startRound().
    question: null,
    // false berarti soal baru saja ditutup tanpa jawaban; lentera tidak
    // memicu lagi sampai pemain menjauh.
    armed: true
  });
}

LANTERN_SPOTS.forEach(([x, z]) => createLantern(x, z));

// HUD (built in JS so index.html stays markup-only)
const hud = document.createElement('div');
hud.className = 'hud';

const hudLabel = document.createElement('span');
hudLabel.className = 'hud-label';
hudLabel.textContent = 'Lentera';

const hudCount = document.createElement('span');
hudCount.className = 'hud-count';
hudCount.textContent = `0 / ${collectibles.length}`;

hud.appendChild(hudLabel);
hud.appendChild(hudCount);
appRoot.appendChild(hud);

const hint = document.createElement('div');
hint.className = 'hud-hint';
appRoot.appendChild(hint);

const banner = document.createElement('div');
banner.className = 'hud-banner';
appRoot.appendChild(banner);

// RINGKASAN AKHIR
// Muncul setelah lentera terakhir dijawab: skor, atribusi sumber teks,
// dan tombol untuk mengulang perjalanan.
const summary = document.createElement('div');
summary.className = 'hud-summary';

const summaryScore = document.createElement('p');
summaryScore.className = 'hud-summary-score';

const summarySource = document.createElement('p');
summarySource.className = 'hud-summary-source';
summarySource.textContent = SOURCE_LINE;

const restartButton = document.createElement('button');
restartButton.type = 'button';
restartButton.className = 'hud-restart';
restartButton.textContent = 'Main lagi';
restartButton.addEventListener('click', resetJourney);

summary.appendChild(summaryScore);
summary.appendChild(summarySource);
summary.appendChild(restartButton);
appRoot.appendChild(summary);

// KUIS "TEBAK AYAT"
// Satu lentera membawa satu soal. Soal dibangun sekali per putaran dari
// src/quiz-data.js, yang dihasilkan tools/build-quiz-data.py dari
// dataset Tanzil (teks Uthmani 1.1) dan terjemahan Kemenag RI.
let questions = [];
let activeLantern = null;
let correctCount = 0;

const quiz = createQuizPanel({
  onAnswered(correct, index) {
    // Di kuis sejarah panel sudah menilai; mesin level hanya perlu tahu
    // pilihan mana yang ditekan.
    if (historyMode) {
      historyQuest.answer(index);
      return;
    }

    if (correct) correctCount += 1;

    // Lentera padam setelah dijawab, benar atau salah: satu lentera
    // satu percobaan, supaya skor di akhir punya arti.
    if (activeLantern) {
      markCollected(activeLantern);
      activeLantern = null;
    }
  },

  // Ringkasan ditampilkan setelah panel soal tertutup, bukan di tengah
  // layar jawaban.
  onNext() {
    if (historyMode) {
      stepHistory();
      return;
    }

    if (journeyComplete) showSummary();
  },

  // Ditutup tanpa menjawab: lentera tetap menyala dan bisa dicoba lagi,
  // tapi baru setelah pemain menjauh dulu.
  onDismiss() {
    if (historyMode) {
      // Kotak tetap terkunci sampai pemain menjauh, supaya panel tidak
      // langsung terbuka lagi selama ia berdiri di depannya.
      historyMode = false;
      if (activeChest) activeChest.armed = false;
      activeChest = null;
      return;
    }

    if (activeLantern) {
      activeLantern.armed = false;
      activeLantern = null;
    }
  }
});

appRoot.appendChild(quiz.element);

// KUIS "WAWASAN SEJARAH ISLAM" - tiga kotak ajaib, satu per tingkat.
// Kotak kedua dan ketiga tetap terkunci sampai tingkat sebelumnya lulus.
// Aturan dan soalnya ada di src/history-quiz.js dan
// src/history-quiz-data.js (keduanya tanpa DOM, diuji di Node).
const historyQuest = createHistoryQuest();
const historyChests = [];
// Urut sesuai jalan pemain: dekat titik mulai, lalu ke barat, lalu ke utara
// masjid. Kotak pertama sengaja paling dekat supaya tingkat mudah ditemukan
// lebih dulu, bukan kotak yang masih terkunci.
const CHEST_SPOTS = [[4.2, 5.2], [-5.0, -1.5], [3.0, -6.5]];

let activeChest = null;
let historyMode = false;

const chestWoodMat = new THREE.MeshStandardMaterial({
  color: 0x6b4a2a,
  roughness: 0.86,
  metalness: 0.04
});

const chestTrimMat = new THREE.MeshStandardMaterial({
  color: 0xc9a24c,
  roughness: 0.38,
  metalness: 0.6
});

function createChest(x, z, levelIndex) {
  const group = new THREE.Group();

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.7, 0.9), chestWoodMat);
  body.position.y = 0.35;
  body.castShadow = true;
  group.add(body);

  // Tutup kotak: setengah tabung, diputar supaya melengkung ke atas.
  const lid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, 1.3, 14, 1, false, 0, Math.PI),
    chestWoodMat
  );
  lid.rotation.z = Math.PI / 2;
  lid.position.y = 0.7;
  lid.castShadow = true;
  group.add(lid);

  const band = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.76, 0.94), chestTrimMat);
  band.position.y = 0.37;
  group.add(band);

  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 0.07), chestTrimMat);
  lock.position.set(0, 0.5, 0.47);
  group.add(lock);

  // Penanda di lantai: hanya menyala untuk kotak yang sedang terbuka.
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.78, 1.08, 28),
    new THREE.MeshBasicMaterial({
      color: 0xffd27a,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide
    })
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.02;
  group.add(halo);

  // Penanda di atas kotak: wajik kecil yang selalu terlihat dari jauh,
  // jadi pemain tahu ke mana harus pergi. Warnanya menunjukkan keadaan:
  // emas berdenyut = boleh dibuka, kelabu = masih terkunci.
  const marker = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.22),
    new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.95 })
  );
  marker.position.y = 1.65;
  group.add(marker);

  // Pilar cahaya: hanya kotak yang boleh dibuka sekarang yang punya pilar
  // ini, supaya dari jauh pun jelas kotak mana yang harus dituju. Tanpa ini
  // pemain bisa berdiri di depan kotak terkunci dan mengira semuanya macet.
  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.30, 0.45, 9, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffd27a,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  beacon.position.y = 4.6;
  beacon.visible = false;
  group.add(beacon);

  group.position.set(x, 0, z);
  scene.add(group);

  const chest = {
    group, halo, marker, beacon, body, lid, x, z, levelIndex, armed: true, cleared: false
  };
  historyChests.push(chest);
  return chest;
}

CHEST_SPOTS.forEach(([x, z], index) => createChest(x, z, index));

// Penghitung di HUD. Dipisah dari penghitung lentera karena ini progres
// tingkat, bukan jumlah soal.
const hudLevel = document.createElement('span');
hudLevel.className = 'hud-level';
hud.appendChild(hudLevel);

function updateLevelHud() {
  const passed = historyQuest.levelIndex();
  const total = historyQuest.levelCount;
  hudLevel.textContent = historyQuest.isFinished()
    ? `Sejarah lulus ${total} / ${total}`
    : `Sejarah tingkat ${passed + 1} / ${total}`;
}

// Pesan singkat di bawah layar. Tidak memakai banner ringkasan karena
// banner itu dipakai untuk akhir perjalanan lentera.
const toast = document.createElement('div');
toast.className = 'hud-toast';
toast.setAttribute('role', 'status');
appRoot.appendChild(toast);
let toastTimer = 0;

function showToast(text, ms = 4200) {
  toast.textContent = text;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), ms);
}

function chestUnlocked(chest) {
  return !chest.cleared && chest.levelIndex === historyQuest.levelIndex();
}

function openHistoryFor(chest) {
  activeChest = chest;
  historyMode = true;

  velocity.x = 0;
  velocity.z = 0;
  keys.clear();
  releaseJoystick();

  if (walkAction) {
    walkAction.paused = true;
    walkAction.time = 0;
  }

  quiz.open(historyQuest.current(), {
    index: historyQuest.levelIndex() + 1,
    total: historyQuest.levelCount
  });
}

// Dipanggil dari tombol "Lanjut" panel saat kuis sejarah aktif.
function stepHistory() {
  const step = historyQuest.advance();

  if (step.type === 'question') {
    quiz.open(historyQuest.current(), {
      index: historyQuest.levelIndex() + 1,
      total: historyQuest.levelCount
    });
    return;
  }

  if (step.type === 'level-passed') {
    if (activeChest) {
      activeChest.cleared = true;
      activeChest.armed = false;
    }
    activeChest = null;
    historyMode = false;
    quiz.close();
    updateLevelHud();
    showToast(`Lulus ${step.level}: ${step.correct} dari 5 benar. Tingkat berikutnya terbuka: ${step.next}.`);
    return;
  }

  if (step.type === 'level-failed') {
    // Tidak ditutup: pemain langsung dapat soal 1 lagi, tanpa harus
    // menjauh dari kotak dulu.
    showToast(`Belum lulus: minimal 4 dari 5 benar. ${step.level} diulang dari soal 1.`);
    quiz.open(historyQuest.current(), {
      index: historyQuest.levelIndex() + 1,
      total: historyQuest.levelCount
    });
    return;
  }

  // finished: seluruh tingkat sudah dilalui.
  if (activeChest) {
    activeChest.cleared = true;
    activeChest.armed = false;
  }
  activeChest = null;
  historyMode = false;
  quiz.close();
  updateLevelHud();
  showToast('Semua tingkat Wawasan Sejarah Islam selesai. Kotak terakhir sudah terbuka.');
}

function arahMataAngin(dx, dz) {
  // dz negatif = ke utara (menjauh dari kamera), dx positif = timur.
  const sudut = Math.atan2(dx, -dz) * (180 / Math.PI);
  const arah = ['utara', 'timur laut', 'timur', 'tenggara', 'selatan', 'barat daya', 'barat', 'barat laut'];
  return arah[Math.round(((sudut + 360) % 360) / 45) % 8];
}

function updateChests(elapsed) {
  // Jarak picu sengaja lebih longgar daripada lentera: kotak ini besar dan
  // pemain harus bisa membukanya walau berhenti sedikit di depannya.
  const reach = CHEST_RADIUS * CHEST_RADIUS;

  let activeTarget = null;
  let nearest = null;
  let nearestDistance = Infinity;

  for (const chest of historyChests) {
    const unlocked = chestUnlocked(chest);
    if (unlocked) activeTarget = chest;

    const dx = playerPosition.x - chest.x;
    const dz = playerPosition.z - chest.z;
    const distance = Math.hypot(dx, dz);

    // Halo di lantai hanya untuk kotak yang boleh dibuka sekarang.
    chest.halo.material.opacity = unlocked
      ? 0.16 + Math.sin(elapsed * 2.6 + chest.z) * 0.07
      : 0;
    chest.halo.rotation.z = elapsed * 0.25;

    // Wajik penanda: berdenyut dan berputar. Kelabu bila terkunci.
    const marker = chest.marker;
    marker.rotation.y = elapsed * 1.1;
    marker.position.y = 1.65 + Math.sin(elapsed * 2.2 + chest.z) * 0.08;
    marker.material.color.setHex(unlocked ? 0xffd27a : 0x8d8d8d);
    marker.material.opacity = unlocked ? 0.95 : 0.42;

    // Pilar cahaya hanya di kotak yang sedang menjadi tujuan.
    chest.beacon.visible = unlocked;
    if (unlocked) {
      chest.beacon.material.opacity = 0.12 + Math.sin(elapsed * 1.7) * 0.05;
      chest.beacon.rotation.y = elapsed * 0.4;
    }

    // Kotak yang sudah selesai tidak menawarkan apa-apa lagi.
    if (chest.cleared) continue;

    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearest = chest;
    }

    if (!unlocked || !chest.armed) continue;

    // Soal lentera dan soal sejarah tidak boleh terbuka bersamaan.
    if (distance < reach && !quiz.isOpen() && !historyMode) {
      openHistoryFor(chest);
      return;
    }
  }

  if (quiz.isOpen() || historyMode) {
    setChestHint('');
    return;
  }

  // Petunjuk di layar. Kasus yang paling membingungkan: pemain berdiri di
  // depan kotak yang masih terkunci dan mengira kuisnya rusak. Jadi arahkan
  // dia ke kotak yang benar, lengkap dengan jarak dan arah mata angin.
  const nearLocked = nearest && !nearest.cleared && !chestUnlocked(nearest)
    && nearestDistance < CHEST_HINT_RADIUS;

  if (nearLocked) {
    if (activeTarget) {
      const dx = activeTarget.x - playerPosition.x;
      const dz = activeTarget.z - playerPosition.z;
      const jarak = Math.round(Math.hypot(dx, dz));
      setChestHint(`Kotak ini masih terkunci. Ikuti pilar cahaya emas, ${jarak} m ke ${arahMataAngin(dx, dz)}.`);
    } else {
      setChestHint('Kotak ini masih terkunci.');
    }
    return;
  }

  if (activeTarget) {
    const dx = activeTarget.x - playerPosition.x;
    const dz = activeTarget.z - playerPosition.z;
    const jarak = Math.hypot(dx, dz);

    if (jarak < CHEST_HINT_RADIUS) {
      setChestHint('Kotak siap dibuka — dekatkan diri atau ketuk kotaknya.');
      return;
    }
  }

  setChestHint('');
}

// Jarak picu kotak: lebih longgar dari lentera (1,5) karena kotak lebih
// besar dan pemain sering berhenti sedikit di depannya.
const CHEST_RADIUS = 2.6;
const CHEST_HINT_RADIUS = 6.5;

// Petunjuk kecil di atas layar: menjelaskan kenapa kotak belum bereaksi.
const chestHint = document.createElement('div');
chestHint.className = 'hud-hint';
chestHint.setAttribute('role', 'status');
appRoot.appendChild(chestHint);

function setChestHint(text) {
  if (chestHint.textContent === text) return;
  chestHint.textContent = text;
  chestHint.classList.toggle('is-visible', Boolean(text));
}

// Ketuk/klik kotak untuk membukanya, tanpa harus menempel.
const tapRay = new THREE.Raycaster();
const tapPoint = new THREE.Vector2();
let tapStart = null;

renderer.domElement.addEventListener('pointerdown', (event) => {
  tapStart = { x: event.clientX, y: event.clientY, t: performance.now() };
});

renderer.domElement.addEventListener('pointerup', (event) => {
  if (!tapStart) return;

  const moved = Math.hypot(event.clientX - tapStart.x, event.clientY - tapStart.y);
  const held = performance.now() - tapStart.t;
  tapStart = null;

  // Geseran berarti pemain sedang memutar kamera, bukan mengetuk.
  if (moved > 10 || held > 600) return;
  if (quiz.isOpen() || historyMode) return;

  const rect = renderer.domElement.getBoundingClientRect();
  tapPoint.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  tapPoint.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

  tapRay.setFromCamera(tapPoint, camera);

  for (const chest of historyChests) {
    if (chest.cleared) continue;

    const hit = tapRay.intersectObjects([chest.body, chest.lid], false);
    if (hit.length === 0) continue;

    if (chestUnlocked(chest)) {
      openHistoryFor(chest);
    } else {
      const need = HISTORY_LEVELS[historyQuest.levelIndex()].name;
      showToast(`Kotak ini terkunci. Lulus ${need} dulu, ya.`);
    }
    return;
  }
});

updateLevelHud();

startRound();

// TOUCH DETECTION
const isTouchDevice =
  window.matchMedia('(pointer: coarse)').matches ||
  (navigator.maxTouchPoints ?? 0) > 0;

hint.textContent = isTouchDevice
  ? 'Geser kiri untuk jalan · dekat lentera untuk kuis'
  : 'WASD atau panah untuk jalan · dekat lentera untuk kuis';

// VIRTUAL JOYSTICK
// The active direction is stored as a unit-ish vector: x = strafe,
// z = forward (positive is away from the camera).
const joystickState = { x: 0, z: 0 };

// Both are fractions of the base radius, measured per gesture, so the
// stick keeps its proportions whatever the stylesheet sizes it to in
// portrait or landscape.
const JOYSTICK_DEAD_ZONE = 0.18;
const JOYSTICK_TRAVEL = 0.6;

let releaseJoystick = () => {};

if (isTouchDevice) {
  const joystickBase = document.createElement('div');
  joystickBase.className = 'joystick';
  joystickBase.setAttribute('aria-hidden', 'true');

  const joystickKnob = document.createElement('div');
  joystickKnob.className = 'joystick-knob';

  joystickBase.appendChild(joystickKnob);
  appRoot.appendChild(joystickBase);

  let joystickPointerId = null;

  const recentreKnob = () => {
    joystickKnob.style.transform = 'translate(-50%, -50%)';
  };

  const trackPointer = (event) => {
    const rect = joystickBase.getBoundingClientRect();
    const radius = rect.width / 2;
    const maxTravel = radius * JOYSTICK_TRAVEL;
    const centreX = rect.left + radius;
    const centreY = rect.top + radius;

    let dx = event.clientX - centreX;
    let dy = event.clientY - centreY;
    const distance = Math.hypot(dx, dy);

    if (distance > maxTravel) {
      dx = (dx / distance) * maxTravel;
      dy = (dy / distance) * maxTravel;
    }

    joystickKnob.style.transform =
      `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;

    // Screen up is forward, so the vertical axis is inverted.
    const strafe = maxTravel > 0 ? dx / maxTravel : 0;
    const forward = maxTravel > 0 ? -dy / maxTravel : 0;

    if (Math.hypot(strafe, forward) < JOYSTICK_DEAD_ZONE) {
      joystickState.x = 0;
      joystickState.z = 0;
      return;
    }

    joystickState.x = strafe;
    joystickState.z = forward;
  };

  joystickBase.addEventListener('pointerdown', (event) => {
    if (joystickPointerId !== null) return;

    joystickPointerId = event.pointerId;
    joystickBase.classList.add('is-active');

    // Keep the thumb's moves captured on the base so they never reach
    // the camera-drag listeners on the canvas or the window.
    if (joystickBase.setPointerCapture) {
      joystickBase.setPointerCapture(event.pointerId);
    }

    trackPointer(event);
    event.preventDefault();
  });

  joystickBase.addEventListener('pointermove', (event) => {
    if (event.pointerId !== joystickPointerId) return;

    trackPointer(event);
    event.preventDefault();
  });

  releaseJoystick = (event) => {
    if (event && event.pointerId !== undefined) {
      if (event.pointerId !== joystickPointerId) return;
    }

    joystickPointerId = null;
    joystickBase.classList.remove('is-active');
    joystickState.x = 0;
    joystickState.z = 0;
    recentreKnob();
  };

  joystickBase.addEventListener('pointerup', releaseJoystick);
  joystickBase.addEventListener('pointercancel', releaseJoystick);
  joystickBase.addEventListener('lostpointercapture', releaseJoystick);

  recentreKnob();
}

// TUNING
const CAMERA_RADIUS = 8;
const CAMERA_HEIGHT = 3.5;
const CAMERA_HEIGHT_RANGE = 4;
const CAMERA_LOOK_HEIGHT = 1.2;
const WALK_SPEED = 3.6;
const TURN_SPEED = 10;
const MAX_DISTANCE = 18;
const PLAYER_RADIUS = 0.4;
const PICKUP_RADIUS = 1.5;

// Smoothing rates, in "1 / seconds". Higher is snappier.
const ACCELERATION = 8;
const DECELERATION = 11;
const MIN_SPEED = 0.02;

// Third-person follow smoothing. The anchor trails the adventurer, so
// the camera eases in behind rather than being welded to the player.
const FOLLOW_RATE = 7;
const LOOK_RATE = 10;

// Damping for the orbit angles set by dragging. High enough that the
// view still feels attached to the pointer, low enough that the camera
// glides between pointer events instead of snapping to each one.
const ROTATION_RATE = 18;

// Occlusion handling. The camera is never allowed inside the mosque,
// and never sits so far back that the building hides the adventurer.
// Pull-in is instant (lagging would mean seeing through the wall for a
// frame or two); pull-out is eased so it does not pop.
const CAMERA_MIN_RADIUS = 1.5;
const CAMERA_OCCLUSION_MARGIN = 0.5;
const CAMERA_PULL_OUT_RATE = 3;

// CAMERA TOUCH / MOUSE ROTATION
let dragging = false;
let cameraPointerId = null;
let lastX = 0;
let lastY = 0;

// The pointer writes to these targets; the render loop eases the
// applied angles toward them, so the camera never jumps on an event.
let targetRotationY = 0.64;
let targetRotationX = 0.35;
let rotationY = targetRotationY;
let rotationX = targetRotationX;

/**
 * End the camera drag, if one is in progress.
 *
 * Called from several places (pointerup, pointercancel,
 * lostpointercapture, blur, visibilitychange) so it must be idempotent
 * and must tolerate being called with no event.
 */
function endCameraDrag(event) {
  if (
    event &&
    event.pointerId !== undefined &&
    cameraPointerId !== null &&
    event.pointerId !== cameraPointerId
  ) {
    return;
  }

  // Drop the capture we took on pointerdown. Without this the browser
  // keeps routing pointer events to the canvas and a later gesture can
  // be swallowed instead of reaching the camera.
  if (
    cameraPointerId !== null &&
    renderer.domElement.releasePointerCapture &&
    renderer.domElement.hasPointerCapture &&
    renderer.domElement.hasPointerCapture(cameraPointerId)
  ) {
    try {
      renderer.domElement.releasePointerCapture(cameraPointerId);
    } catch (error) {
      // Capture may already have been released by the browser.
    }
  }

  cameraPointerId = null;
  dragging = false;
}

renderer.domElement.addEventListener('pointerdown', (e) => {
  // A right or middle button drag pops the context menu, which then
  // eats the matching pointerup and leaves the camera latched. Pen and
  // touch report button 0, so they pass straight through.
  if (e.pointerType === 'mouse' && e.button !== 0) return;

  // Only one pointer drives the view. Pointer capture below guarantees
  // the matching release, so this latch can no longer get stuck and
  // lock the camera out.
  if (cameraPointerId !== null) return;

  cameraPointerId = e.pointerId;
  dragging = true;
  lastX = e.clientX;
  lastY = e.clientY;

  // Capture so pointerup / pointercancel always come back to us, even
  // if the finger or cursor leaves the canvas (or the window) first.
  if (renderer.domElement.setPointerCapture) {
    try {
      renderer.domElement.setPointerCapture(e.pointerId);
    } catch (error) {
      // Some browsers refuse capture for a pointer that is already gone.
      // The window-level listeners still cover that case.
    }
  }

  // Suppress text selection and compatibility mouse events on touch.
  e.preventDefault();
});

// Backstop: fires if capture is lost for any reason we did not cause.
renderer.domElement.addEventListener('lostpointercapture', endCameraDrag);

// Keep the context menu from stalling the view mid-drag.
renderer.domElement.addEventListener('contextmenu', (e) => {
  e.preventDefault();
});

window.addEventListener('pointerup', endCameraDrag);
window.addEventListener('pointercancel', endCameraDrag);

window.addEventListener('pointermove', (e) => {
  if (!dragging || e.pointerId !== cameraPointerId) return;

  // Belt and braces: a mouse release that happened while we were not
  // listening leaves every button up. Drop the drag rather than let the
  // stale latch freeze the view.
  if (e.pointerType === 'mouse' && e.buttons === 0) {
    endCameraDrag(e);
    return;
  }

  targetRotationY -= (e.clientX - lastX) * 0.005;
  targetRotationX += (e.clientY - lastY) * 0.003;

  // Clamp the target, not the smoothed value, so the easing can never
  // overshoot past the limits.
  targetRotationX = Math.max(-0.2, Math.min(1.1, targetRotationX));

  lastX = e.clientX;
  lastY = e.clientY;
});

// KEYBOARD
const MOVE_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD',
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'
]);

const keys = new Set();

window.addEventListener('keydown', (e) => {
  if (!MOVE_KEYS.has(e.code)) return;

  keys.add(e.code);
  e.preventDefault();
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
});

/**
 * Drop every held input. Anything that can take focus away mid-gesture
 * calls this, so no control stays latched while the player is away.
 */
function cancelActiveInput() {
  keys.clear();
  releaseJoystick();
  endCameraDrag();
}

window.addEventListener('blur', cancelActiveInput);
window.addEventListener('pagehide', cancelActiveInput);

// Mobile app switching frequently fires visibilitychange without a
// window blur, which would otherwise leave the drag latched.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) cancelActiveInput();
});

// WALKABLE AREA
const OBSTACLES = [
  // Mosque base: 5 x 4 box centred on the origin.
  { minX: -2.5, maxX: 2.5, minZ: -2.0, maxZ: 2.0 },
  // Minaret tower at (3.1, -1.3), radius ~0.48.
  { minX: 2.62, maxX: 3.58, minZ: -1.78, maxZ: -0.82 }
];

function isBlocked(x, z) {
  if (x * x + z * z > MAX_DISTANCE * MAX_DISTANCE) return true;

  for (const box of OBSTACLES) {
    if (
      x > box.minX - PLAYER_RADIUS &&
      x < box.maxX + PLAYER_RADIUS &&
      z > box.minZ - PLAYER_RADIUS &&
      z < box.maxZ + PLAYER_RADIUS
    ) {
      return true;
    }
  }

  return false;
}

// PLAYER STATE
const playerPosition = adventurer.group.position;
const forwardVec = new THREE.Vector3();

// Current world-space velocity, plus the velocity we are easing toward.
// Both use ground-plane components: x = world x, z = world z.
const velocity = { x: 0, z: 0 };
const desiredVelocity = { x: 0, z: 0 };

let facing = Math.PI;
let collectedCount = 0;
let journeyComplete = false;

// FOLLOW CAMERA STATE
// The anchor is the point the camera orbits. It trails the adventurer,
// which is what makes the follow feel smooth instead of rigid.
const cameraAnchor = new THREE.Vector3(
  playerPosition.x,
  0,
  playerPosition.z
);

const cameraLookTarget = new THREE.Vector3(
  playerPosition.x,
  CAMERA_LOOK_HEIGHT,
  playerPosition.z
);

// Visibility guard. Whenever the adventurer walks round the back of the
// mosque the building sits squarely between the camera and the figure,
// and the character vanishes. A raycast along the view line lets the
// camera slide in front of the geometry instead. The trees are left out
// on purpose: their canopies clip the view line for a moment, and
// yanking the camera in for them would be far more distracting.
const cameraRaycaster = new THREE.Raycaster();
const cameraOccluders = [mosque];

const cameraWantedPosition = new THREE.Vector3();
const cameraViewDir = new THREE.Vector3();

// Starts at Infinity so the first frame snaps straight to the correct
// distance rather than easing out from zero.
let cameraDistance = Infinity;

function shortestAngle(from, to) {
  let delta = (to - from) % (Math.PI * 2);

  if (delta > Math.PI) delta -= Math.PI * 2;
  if (delta < -Math.PI) delta += Math.PI * 2;

  return delta;
}

function updatePlayer(delta, elapsed) {
  let inputX = 0;
  let inputZ = 0;

  if (keys.has('KeyW') || keys.has('ArrowUp')) inputZ += 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) inputZ -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) inputX += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) inputX -= 1;

  // The joystick contributes the same axes, so keyboard and touch
  // compose. Its magnitude is <= 1, which lets pressure scale speed.
  inputX += joystickState.x;
  inputZ += joystickState.z;

  const inputMagnitude = Math.hypot(inputX, inputZ);

  // Work out the velocity we want to be travelling at this frame.
  desiredVelocity.x = 0;
  desiredVelocity.z = 0;

  if (inputMagnitude > 0.001) {
    // Move relative to where the camera is looking.
    camera.getWorldDirection(forwardVec);

    const flatLength = Math.hypot(forwardVec.x, forwardVec.z) || 1;
    const fwdX = forwardVec.x / flatLength;
    const fwdZ = forwardVec.z / flatLength;
    const rightX = -fwdZ;
    const rightZ = fwdX;

    let dx = fwdX * inputZ + rightX * inputX;
    let dz = fwdZ * inputZ + rightZ * inputX;
    const moveLength = Math.hypot(dx, dz);

    if (moveLength > 0) {
      dx /= moveLength;
      dz /= moveLength;

      // Full keyboard input clamps to 1, so top speed is unchanged.
      const speedScale = Math.min(inputMagnitude, 1);
      const targetSpeed = WALK_SPEED * speedScale;

      desiredVelocity.x = dx * targetSpeed;
      desiredVelocity.z = dz * targetSpeed;
    }
  }

  // Ease the real velocity toward the target. Braking (no input, or
  // input pushing against the current motion) uses the faster rate so
  // stopping and turning around feel responsive rather than floaty.
  const hasInput = desiredVelocity.x !== 0 || desiredVelocity.z !== 0;
  const opposing =
    velocity.x * desiredVelocity.x + velocity.z * desiredVelocity.z < 0;
  const rate = hasInput && !opposing ? ACCELERATION : DECELERATION;

  // Frame-rate independent smoothing: a fixed lerp factor would
  // accelerate twice as fast on a 120Hz display.
  const smoothing = 1 - Math.exp(-rate * delta);

  velocity.x += (desiredVelocity.x - velocity.x) * smoothing;
  velocity.z += (desiredVelocity.z - velocity.z) * smoothing;

  // Exponential decay is asymptotic, so snap the last sliver to zero.
  if (Math.hypot(velocity.x, velocity.z) < MIN_SPEED) {
    velocity.x = 0;
    velocity.z = 0;
  }

  // Resolve each axis separately so we slide along the mosque walls.
  // A blocked axis also kills that component of the velocity, so we
  // do not store up motion that would snap free a frame later.
  const stepX = velocity.x * delta;
  if (stepX !== 0) {
    const nextX = playerPosition.x + stepX;

    if (isBlocked(nextX, playerPosition.z)) {
      velocity.x = 0;
    } else {
      playerPosition.x = nextX;
    }
  }

  const stepZ = velocity.z * delta;
  if (stepZ !== 0) {
    const nextZ = playerPosition.z + stepZ;

    if (isBlocked(playerPosition.x, nextZ)) {
      velocity.z = 0;
    } else {
      playerPosition.z = nextZ;
    }
  }

  // Turn to face the direction of travel. Driving this from the
  // smoothed velocity means the pivot eases in and out with the walk.
  const speed = Math.hypot(velocity.x, velocity.z);

  if (speed > 0.2) {
    const targetFacing = Math.atan2(velocity.x / speed, velocity.z / speed);

    facing += shortestAngle(facing, targetFacing) * Math.min(1, TURN_SPEED * delta);
    adventurer.group.rotation.y = facing;
  }

  if (characterMixer) {
    if (walkAction) {
      if (speed > 0.2) {
        walkAction.paused = false;
      } else {
        walkAction.paused = true;
        walkAction.time = 0;
      }
    }
    characterMixer.update(delta);
  } else {
    adventurer.update(elapsed);
  }
}

function openQuizFor(lantern) {
  activeLantern = lantern;

  // Hentikan langkah dan lepaskan input yang sedang ditahan, supaya
  // pemain tidak terus berjalan di belakang panel soal.
  velocity.x = 0;
  velocity.z = 0;
  keys.clear();
  releaseJoystick();

  if (walkAction) {
    walkAction.paused = true;
    walkAction.time = 0;
  }

  quiz.open(lantern.question, {
    index: collectibles.indexOf(lantern) + 1,
    total: collectibles.length
  });
}

function markCollected(lantern) {
  if (lantern.collected) return;

  lantern.collected = true;
  scene.remove(lantern.group);

  collectedCount += 1;
  hudCount.textContent = `${collectedCount} / ${collectibles.length}`;

  if (collectedCount === collectibles.length) journeyComplete = true;
}

function showSummary() {
  const total = collectibles.length;

  banner.textContent = 'Perjalanan selesai';
  banner.classList.add('is-visible');

  summaryScore.textContent =
    `${correctCount} dari ${total} ayat dikenali dengan benar.`;
  summary.classList.add('is-visible');
}

// Geometri tiap lentera dibuat sendiri-sendiri, jadi aman dibuang.
// Materialnya dipakai bersama antar lentera, jadi sengaja tidak ikut.
function disposeLanternGroup(group) {
  group.traverse((object) => {
    if (object.isMesh) object.geometry.dispose();
  });
}

function startRound() {
  questions = buildQuestions(collectibles.length);

  collectibles.forEach((lantern, index) => {
    lantern.question = questions[index];
  });

  correctCount = 0;

  // Kuis sejarah dimulai ulang bersama lentera: pemain kembali ke tingkat
  // mudah, dan kotak kedua/ketiga terkunci lagi.
  historyQuest.reset();
  historyChests.forEach((chest) => {
    chest.cleared = false;
    chest.armed = true;
  });
  updateLevelHud();
}

function resetJourney() {
  for (const lantern of collectibles) {
    if (!lantern.collected) scene.remove(lantern.group);
    disposeLanternGroup(lantern.group);
  }

  collectibles.length = 0;
  LANTERN_SPOTS.forEach(([x, z]) => createLantern(x, z));

  collectedCount = 0;
  correctCount = 0;
  journeyComplete = false;
  activeLantern = null;
  hudCount.textContent = `0 / ${collectibles.length}`;

  banner.classList.remove('is-visible');
  summary.classList.remove('is-visible');

  cancelActiveInput();
  startRound();
}

function updateLanterns(elapsed) {
  for (const lantern of collectibles) {
    if (lantern.collected) continue;

    const bob = Math.sin(elapsed * 1.8 + lantern.x) * 0.06;

    lantern.glow.position.y = 1.15 + bob;
    lantern.cap.position.y = 1.5 + bob;
    lantern.light.position.y = 1.15 + bob;
    lantern.light.intensity = 2.4 + Math.sin(elapsed * 6.5 + lantern.z) * 0.45;
    lantern.halo.material.opacity = 0.22 + Math.sin(elapsed * 2.4 + lantern.z) * 0.06;

    const dx = playerPosition.x - lantern.x;
    const dz = playerPosition.z - lantern.z;
    const reach = PICKUP_RADIUS * PICKUP_RADIUS;
    const distance = dx * dx + dz * dz;

    // Soal yang baru ditutup tanpa jawaban tidak boleh langsung memicu
    // lagi selagi pemain masih berdiri di sebelah lentera.
    if (!lantern.armed) {
      if (distance > reach * 2.56) lantern.armed = true;
      continue;
    }

    if (distance < reach && !quiz.isOpen() && !journeyComplete) {
      openQuizFor(lantern);
    }
  }
}

function updateCamera(delta) {
  // Ease the applied orbit angles toward the pointer's target. Pointer
  // events arrive irregularly, so applying them raw makes the view
  // jump; interpolating per frame turns that into continuous motion.
  const rotationSmoothing = 1 - Math.exp(-ROTATION_RATE * delta);

  rotationY += (targetRotationY - rotationY) * rotationSmoothing;
  rotationX += (targetRotationX - rotationX) * rotationSmoothing;

  // Ease the orbit anchor toward the adventurer. Because only this
  // anchor is smoothed - and not the camera itself - drag-to-look
  // still responds immediately, while walking eases in behind.
  const followSmoothing = 1 - Math.exp(-FOLLOW_RATE * delta);

  cameraAnchor.x += (playerPosition.x - cameraAnchor.x) * followSmoothing;
  cameraAnchor.z += (playerPosition.z - cameraAnchor.z) * followSmoothing;

  // Ease the look point, so stopping or reversing does not jerk the
  // view. It doubles as the origin of the occlusion ray, which is
  // exactly the point we must keep in sight.
  const lookSmoothing = 1 - Math.exp(-LOOK_RATE * delta);

  cameraLookTarget.x +=
    (playerPosition.x - cameraLookTarget.x) * lookSmoothing;
  cameraLookTarget.z +=
    (playerPosition.z - cameraLookTarget.z) * lookSmoothing;
  cameraLookTarget.y +=
    (CAMERA_LOOK_HEIGHT - cameraLookTarget.y) * lookSmoothing;

  // Where the camera would sit with nothing in the way. Derived from
  // the smoothed pitch, so vertical motion is damped too.
  cameraWantedPosition.set(
    cameraAnchor.x + Math.sin(rotationY) * CAMERA_RADIUS,
    CAMERA_HEIGHT + rotationX * CAMERA_HEIGHT_RANGE,
    cameraAnchor.z + Math.cos(rotationY) * CAMERA_RADIUS
  );

  cameraViewDir.subVectors(cameraWantedPosition, cameraLookTarget);

  const wantedDistance = cameraViewDir.length();
  let allowedDistance = wantedDistance;

  if (wantedDistance > 0.0001) {
    cameraViewDir.divideScalar(wantedDistance);

    // Ask the only question that matters for visibility: is the mosque
    // between the adventurer and the camera?
    cameraRaycaster.set(cameraLookTarget, cameraViewDir);
    cameraRaycaster.far = wantedDistance;

    const hits = cameraRaycaster.intersectObjects(cameraOccluders, true);

    if (hits.length > 0) {
      allowedDistance = Math.max(
        CAMERA_MIN_RADIUS,
        hits[0].distance - CAMERA_OCCLUSION_MARGIN
      );
    }
  }

  if (allowedDistance < cameraDistance) {
    // Snap in front of the obstruction immediately. Easing this would
    // leave the camera inside the wall for a frame or two.
    cameraDistance = allowedDistance;
  } else {
    // Ease back out once the view is clear, so clearing a corner does
    // not pop the camera to full distance.
    const pullOutSmoothing = 1 - Math.exp(-CAMERA_PULL_OUT_RATE * delta);

    cameraDistance +=
      (allowedDistance - cameraDistance) * pullOutSmoothing;
  }

  // Travel along the view line, so the adventurer stays centred and
  // the framing simply tightens when something is in the way.
  camera.position.copy(cameraLookTarget);
  camera.position.addScaledVector(cameraViewDir, cameraDistance);

  camera.lookAt(cameraLookTarget);
}

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  // Layar tunggu hanya perlu sekali, setelah frame pertama benar-benar tampil.
  const boot = document.getElementById('boot');
  if (boot) boot.remove();

  const delta = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  // Selama panel soal terbuka, permainan berhenti: pemain tidak berjalan
  // dan langkahnya membeku, tetapi lentera tetap berkedip supaya layar
  // tidak terlihat mati.
  if (quiz.isOpen()) {
    velocity.x = 0;
    velocity.z = 0;

    if (walkAction) walkAction.paused = true;
    if (characterMixer) characterMixer.update(delta);
  } else {
    updatePlayer(delta, elapsed);
  }

  updateLanterns(elapsed);
  updateChests(elapsed);
  updateCamera(delta);

  renderer.render(scene, camera);
}

// VIEWPORT CHANGES
// resize covers desktop windows and most mobile rotations, but not all
// of them: orientationchange is handled separately because several
// browsers report the outgoing dimensions during the event, hence the
// deferred call. visualViewport catches the mobile address bar
// collapsing without a window-level resize.
window.addEventListener('resize', resizeRendererToViewport);

window.addEventListener('orientationchange', () => {
  requestAnimationFrame(resizeRendererToViewport);
});

if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', resizeRendererToViewport);
}

animate();
