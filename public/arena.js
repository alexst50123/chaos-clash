// arena.js — Arena "Ruínas ao ar livre com floresta" para o CHAOS CLASH
// Usa os modelos KayKit (Dungeon, Forest Nature, Medieval Hexagon) que estão em /public/models
//
// USO:
//   import { buildArena } from './arena.js';
//   const arena = await buildArena({ scene, renderer, camera });
import { buildArena } from './arena.js';

const arena = await buildArena({ scene, renderer, camera });

// no loop de animação:
arena.update(delta);
// O mapa é igual para todos os jogadores (usa números aleatórios com semente fixa).

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// ===================== CONFIGURAÇÃO =====================
const BASE = '/models'; // se os teus personagens usam outro caminho, muda aqui
const DUNGEON = `${BASE}/dungeon/`;
const FOREST = `${BASE}/forest/`;
const HEX_NATURE = `${BASE}/hexagon/decoration/nature/`;

const TILES = 5; // 5x5 lajes grandes (4 unidades cada) = arena de 20x20
const TILE = 4;
const HALF = (TILES * TILE) / 2; // 10
const WALL_D = HALF + 0.5; // distância das ruínas ao centro
const SEED = 1337; // muda este número para outro mapa

const WALLS = true; // paredes partidas à volta da arena (põe false se tapam a câmara)
const INNER_PILLARS = false; // 4 pilares dentro da arena (só se o jogo tiver colisões)

// ===================== UTILITÁRIOS =====================
function rng(seed) {
  // mulberry32: números "aleatórios" sempre iguais para a mesma semente
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const loader = new GLTFLoader();
const cache = new Map();

function load(url) {
  if (!cache.has(url)) {
    cache.set(
      url,
      loader
        .loadAsync(url)
        .then((g) => g.scene)
        .catch((err) => {
          console.warn('[arena] Falhou a carregar:', url, err);
          return new THREE.Group();
        })
    );
  }
  return cache.get(url);
}

const sizeCache = new Map();
function measure(url) {
  if (!sizeCache.has(url)) {
    sizeCache.set(
      url,
      load(url).then((o) => new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()))
    );
  }
  return sizeCache.get(url);
}

function prep(obj, { cast = true, receive = true } = {}) {
  obj.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = cast;
      c.receiveShadow = receive;
    }
  });
  return obj;
}

async function place(url, x, y, z, ry = 0, s = 1, opts) {
  const src = await load(url);
  const o = src.clone(true);
  o.position.set(x, y, z);
  o.rotation.y = ry;
  o.scale.setScalar(s);
  return prep(o, opts);
}

// Muitas cópias do mesmo modelo com um único desenho (muito mais leve)
async function scatter(url, items, { cast = true } = {}) {
  const src = await load(url);
  src.updateMatrixWorld(true);
  const meshes = [];
  src.traverse((c) => {
    if (c.isMesh) meshes.push(c);
  });
  const group = new THREE.Group();
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const sc = new THREE.Vector3();
  for (const mesh of meshes) {
    const im = new THREE.InstancedMesh(mesh.geometry, mesh.material, items.length);
    items.forEach((it, i) => {
      q.setFromEuler(e.set(0, it.ry || 0, 0));
      p.set(it.x, it.y || 0, it.z);
      sc.setScalar(it.s || 1);
      m4.compose(p, q, sc).multiply(mesh.matrixWorld);
      im.setMatrixAt(i, m4);
    });
    im.castShadow = cast;
    im.receiveShadow = true;
    im.frustumCulled = false;
    group.add(im);
  }
  return group;
}

// ===================== CÉU, CHÃO E LUZ =====================
function skyTexture() {
  const c = document.createElement('canvas');
  c.width = 2;
  c.height = 256;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#4a9be0');
  g.addColorStop(0.55, '#9fd0f0');
  g.addColorStop(1, '#e6f3fa');
  x.fillStyle = g;
  x.fillRect(0, 0, 2, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeGround() {
  const r = rng(SEED + 5);
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#86b44a';
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    const g = Math.floor(r() * 40);
    x.fillStyle = `rgba(${90 + g},${150 + g},${50 + Math.floor(g / 2)},0.35)`;
    x.beginPath();
    x.arc(r() * 256, r() * 256, 2 + r() * 7, 0, Math.PI * 2);
    x.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(60, 60);
  const mesh = new THREE.Mesh(
    new THREE.CircleGeometry(220, 48),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 1 })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = -0.06;
  mesh.receiveShadow = true;
  return mesh;
}

function setupLights(scene) {
  scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x7a9a4a, 1.1));
  const sun = new THREE.DirectionalLight(0xfff1d0, 2.6);
  sun.position.set(-30, 45, 22);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const c = sun.shadow.camera;
  c.left = -24;
  c.right = 24;
  c.top = 24;
  c.bottom = -24;
  c.near = 1;
  c.far = 140;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  scene.add(sun);
}

// ===================== CHÃO DA ARENA =====================
async function buildFloor() {
  const r = rng(SEED + 1);
  const g = new THREE.Group();
  const jobs = [];
  const smalls = [
    'floor_tile_small',
    'floor_tile_small',
    'floor_tile_small_broken_A',
    'floor_tile_small_broken_B',
    'floor_tile_small_weeds_A',
    'floor_tile_small_weeds_B',
    'floor_dirt_small_C',
    'floor_dirt_small_D',
  ];
  const mid = (TILES - 1) / 2;
  for (let i = 0; i < TILES; i++) {
    for (let j = 0; j < TILES; j++) {
      const cx = (i - mid) * TILE;
      const cz = (j - mid) * TILE;
      const isCenter = i === mid && j === mid;
      if (isCenter || r() < 0.55) {
        jobs.push(place(`${DUNGEON}floor_tile_large.gltf`, cx, 0, cz, 0, 1, { cast: false }));
      } else {
        // laje grande substituída por 4 pequenas, algumas partidas ou com ervas
        for (const dx of [-1, 1]) {
          for (const dz of [-1, 1]) {
            const n = smalls[Math.floor(r() * smalls.length)];
            const ry = Math.floor(r() * 4) * (Math.PI / 2);
            jobs.push(place(`${DUNGEON}${n}.gltf`, cx + dx, 0, cz + dz, ry, 1, { cast: false }));
          }
        }
      }
    }
  }
  (await Promise.all(jobs)).forEach((o) => g.add(o));
  return g;
}

// ===================== RUÍNAS (paredes, pilares, tochas) =====================
async function buildRuins() {
  const r = rng(SEED + 2);
  const g = new THREE.Group();
  const jobs = [];
  const colliders = [];

  if (WALLS) {
    const slots = ['wall_broken', 'wall_broken', 'wall_broken', 'wall', 'wall_arched', 'wall_pillar', null, null, null];
    const sides = [
      { axis: 'z', sign: -1, ry: 0 },
      { axis: 'z', sign: 1, ry: Math.PI },
      { axis: 'x', sign: 1, ry: -Math.PI / 2 },
      { axis: 'x', sign: -1, ry: Math.PI / 2 },
    ];
    for (const s of sides) {
      for (let k = 0; k < TILES; k++) {
        const name = slots[Math.floor(r() * slots.length)];
        if (!name) continue; // buraco na muralha
        const t = (k - (TILES - 1) / 2) * TILE;
        const x = s.axis === 'z' ? t : s.sign * WALL_D;
        const z = s.axis === 'z' ? s.sign * WALL_D : t;
        jobs.push(place(`${DUNGEON}${name}.gltf`, x, 0, z, s.ry));
      }
    }
  }

  // pilares nos cantos, com tocha e luz
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const px = sx * WALL_D;
      const pz = sz * WALL_D;
      jobs.push(place(`${DUNGEON}pillar.gltf`, px, 0, pz));
      colliders.push({ x: px, z: pz, r: 0.9 });
      jobs.push(place(`${DUNGEON}torch_mounted.gltf`, px - sx * 0.75, 2.6, pz, (-sx * Math.PI) / 2));
      const light = new THREE.PointLight(0xff9a3c, 30, 16, 2);
      light.position.set(px - sx * 1.3, 3.2, pz);
      g.add(light);
    }
  }

  if (INNER_PILLARS) {
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        jobs.push(place(`${DUNGEON}pillar.gltf`, sx * 6.5, 0, sz * 6.5));
        colliders.push({ x: sx * 6.5, z: sz * 6.5, r: 0.9 });
      }
    }
  }

  // montes de escombros fora da arena
  for (const [x, z] of [
    [-17, -15],
    [18, -13],
    [-14, 18],
    [16, 17],
  ]) {
    jobs.push(place(`${DUNGEON}rubble_large.gltf`, x, 0, z, r() * Math.PI * 2));
  }

  (await Promise.all(jobs)).forEach((o) => g.add(o));
  return { group: g, colliders };
}

// ===================== FLORESTA (árvores, rochas, arbustos, erva) =====================
const TREES = [
  'Tree_1_A', 'Tree_1_B', 'Tree_1_C',
  'Tree_2_A', 'Tree_2_B', 'Tree_2_C', 'Tree_2_D', 'Tree_2_E',
  'Tree_3_A', 'Tree_3_B', 'Tree_3_C',
  'Tree_4_A', 'Tree_4_B', 'Tree_4_C',
];
const BARE = ['Tree_Bare_1_A', 'Tree_Bare_1_B', 'Tree_Bare_2_A', 'Tree_Bare_2_B'];
const ROCKS = ['Rock_1_A', 'Rock_1_D', 'Rock_1_G', 'Rock_2_B', 'Rock_2_E', 'Rock_3_B', 'Rock_3_H', 'Rock_3_L'];
const BUSHES = ['Bush_1_A', 'Bush_2_A', 'Bush_2_D', 'Bush_3_A', 'Bush_4_B', 'Bush_4_E'];
const GRASS = ['Grass_1_A', 'Grass_1_C', 'Grass_2_A', 'Grass_2_C'];
const forestUrl = (n) => `${FOREST}${n}_Color1.gltf`;

async function buildForest() {
  const r = rng(SEED + 3);
  const all = [...TREES, ...BARE, ...ROCKS, ...BUSHES, ...GRASS];
  const S = {};
  await Promise.all(
    all.map(async (n) => {
      S[n] = await measure(forestUrl(n));
    })
  );

  const plan = {};
  const add = (n, x, z, s) => {
    (plan[n] ||= []).push({ x, z, s, ry: r() * Math.PI * 2 });
  };
  const pick = (a) => a[Math.floor(r() * a.length)];
  const ring = (min, max) => {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(min * min + r() * (max * max - min * min));
    return [Math.cos(a) * d, Math.sin(a) * d];
  };
  // escala para atingir uma altura / largura alvo (em unidades do jogo)
  const byH = (n, lo, hi) => (lo + r() * (hi - lo)) / (S[n].y || 1);
  const byW = (n, lo, hi) => (lo + r() * (hi - lo)) / (Math.max(S[n].x, S[n].z) || 1);

  for (let i = 0; i < 150; i++) {
    const n = r() < 0.12 ? pick(BARE) : pick(TREES);
    const [x, z] = ring(17, 60);
    add(n, x, z, byH(n, 8, 13));
  }
  for (let i = 0; i < 45; i++) {
    const n = pick(ROCKS);
    const [x, z] = ring(13, 55);
    add(n, x, z, byW(n, 1.8, 4.5));
  }
  for (let i = 0; i < 90; i++) {
    const n = pick(BUSHES);
    const [x, z] = ring(12.5, 45);
    add(n, x, z, byW(n, 1.4, 2.6));
  }
  for (let i = 0; i < 320; i++) {
    const n = pick(GRASS);
    const [x, z] = ring(11.6, 38);
    add(n, x, z, byH(n, 1.0, 1.7));
  }

  const g = new THREE.Group();
  const groups = await Promise.all(Object.entries(plan).map(([n, items]) => scatter(forestUrl(n), items)));
  groups.forEach((x) => g.add(x));
  return g;
}

// ===================== HORIZONTE (montanhas, colinas, nuvens) =====================
async function buildBackdrop() {
  const r = rng(SEED + 4);
  const hex = (n) => `${HEX_NATURE}${n}.gltf`;
  const MOUNT = ['mountain_A_grass_trees', 'mountain_B_grass_trees', 'mountain_C_grass_trees'];
  const HILLS = ['hills_A_trees', 'hills_B_trees', 'hills_C_trees'];
  const CLOUDS = ['cloud_big', 'cloud_small'];

  const sz = {};
  await Promise.all(
    [...MOUNT, ...HILLS, ...CLOUDS].map(async (n) => {
      sz[n] = await measure(hex(n));
    })
  );
  const put = (n, width, x, y, z, ry, opts) =>
    place(hex(n), x, y, z, ry, width / (Math.max(sz[n].x, sz[n].z) || 1), opts);
  const far = { cast: false, receive: true };
  const pick = (a) => a[Math.floor(r() * a.length)];

  const jobs = [];
  const clouds = [];

  const NM = 16;
  for (let i = 0; i < NM; i++) {
    const a = (i / NM) * Math.PI * 2 + (r() - 0.5) * 0.2;
    const d = 135 + r() * 15;
    jobs.push(put(pick(MOUNT), 42 + r() * 14, Math.cos(a) * d, -1, Math.sin(a) * d, r() * Math.PI * 2, far));
  }
  const NH = 18;
  for (let i = 0; i < NH; i++) {
    const a = (i / NH) * Math.PI * 2 + (r() - 0.5) * 0.25;
    const d = 88 + r() * 12;
    jobs.push(put(pick(HILLS), 26 + r() * 12, Math.cos(a) * d, -0.5, Math.sin(a) * d, r() * Math.PI * 2, far));
  }
  for (let i = 0; i < 9; i++) {
    const a = r() * Math.PI * 2;
    const d = 40 + r() * 170;
    jobs.push(
      put(pick(CLOUDS), 20 + r() * 16, Math.cos(a) * d, 75 + r() * 35, Math.sin(a) * d, 0, { cast: false, receive: false }).then(
        (o) => {
          clouds.push(o);
          return o;
        }
      )
    );
  }

  const g = new THREE.Group();
  (await Promise.all(jobs)).forEach((o) => g.add(o));

  return {
    group: g,
    update(dt) {
      for (const c of clouds) {
        c.position.x += dt * 1.2;
        if (c.position.x > 230) c.position.x = -230;
      }
    },
  };
}

// ===================== FUNÇÃO PRINCIPAL =====================
export async function buildArena({ scene, renderer, camera }) {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  if (camera && camera.far < 600) {
    camera.far = 600; // para ver as montanhas ao longe
    camera.updateProjectionMatrix();
  }

  scene.background = skyTexture();
  scene.fog = new THREE.Fog(0xcfe6f3, 50, 260);
  setupLights(scene);
  scene.add(makeGround());

  const [floor, ruins, forest, backdrop] = await Promise.all([
    buildFloor(),
    buildRuins(),
    buildForest(),
    buildBackdrop(),
  ]);

  const root = new THREE.Group();
  root.name = 'arena';
  root.add(floor, ruins.group, forest, backdrop.group);
  scene.add(root);

  return {
    root,
    half: HALF, // a arena vai de -half a +half em x e z
    colliders: ruins.colliders, // círculos {x, z, r} dos pilares, se quiseres colisões
    update(dt) {
      backdrop.update(dt);
    },
  };
}
