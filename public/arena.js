// arena.js — MUNDO do CHAOS CLASH (peças KayKit: Dungeon, Forest Nature, Medieval Hexagon)
//
// Zonas (mesmas posições do mapa antigo, para o "Local:" continuar a funcionar):
//   Ruínas (centro) · Plataformas (este) · Floresta (oeste) · Aldeia (sul) · Castelo (norte)
//   Lago (nordeste) · Montanha (sudeste) · Pântano (extremo oeste) · Masmorra (noroeste)
//
// O index.html chama:  buildArena({ scene, renderer, camera, sun })
// e recebe:  { colisores, zonasAgua }
//
// As colisões são calculadas a partir do tamanho real de cada peça (caixa invisível à volta).

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// ===================== CONFIGURAÇÃO =====================
const BASE = '/models'; // se os teus personagens usam outro caminho, muda aqui
const DUN = `${BASE}/dungeon/`;
const FOR = `${BASE}/forest/`;
const HEXN = `${BASE}/hexagon/decoration/nature/`;
const HEXB = `${BASE}/hexagon/buildings/blue/`; // casas, torres, castelo (copia esta pasta do pacote Hexagon)

const SEED = 2024; // muda para gerar outra floresta / outro labirinto
const RAIO = 100; // raio do mapa (igual ao ARENA_RADIUS do index.html)

// Se as portas das casas ficarem viradas para fora, põe Math.PI (ou 0 se estiverem certas)
const FRENTE_HEX = 0;

// ===================== DADOS PARTILHADOS =====================
const colisores = []; // { tipo:"caixa", x0,x1,z0,z1, top }  ou  { tipo:"cil", x,z,r, top }
const zonasAgua = []; // { x, z, r, f }  (f = fator de velocidade)

// ===================== UTILITÁRIOS =====================
function rng(seed) {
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

const boundsCache = new Map();
function bounds(url) {
  if (!boundsCache.has(url)) {
    boundsCache.set(
      url,
      load(url).then((o) => {
        o.updateMatrixWorld(true);
        return new THREE.Box3().setFromObject(o);
      })
    );
  }
  return boundsCache.get(url);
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

// caixa do objeto no mundo (depois de escala + rotação em Y + posição)
function caixaMundo(b, x, y, z, ry, sx, sy, sz) {
  const c = Math.cos(ry);
  const s = Math.sin(ry);
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const px of [b.min.x * sx, b.max.x * sx]) {
    for (const pz of [b.min.z * sz, b.max.z * sz]) {
      const rx = px * c + pz * s;
      const rz = -px * s + pz * c;
      x0 = Math.min(x0, rx);
      x1 = Math.max(x1, rx);
      z0 = Math.min(z0, rz);
      z1 = Math.max(z1, rz);
    }
  }
  return { x0: x + x0, x1: x + x1, z0: z + z0, z1: z + z1, top: y + b.max.y * sy };
}

// põe UMA peça no mundo; solid: 'box' | 'cil' | null  (regista colisão automática)
async function put(parent, url, x, y, z, o = {}) {
  const { ry = 0, s = 1, sx = s, sy = s, sz = s, solid = null, r = null, cast = true, receive = true } = o;
  const [src, b] = await Promise.all([load(url), bounds(url)]);
  const obj = src.clone(true);
  obj.position.set(x, y, z);
  obj.rotation.y = ry;
  obj.scale.set(sx, sy, sz);
  prep(obj, { cast, receive });
  parent.add(obj);
  if (solid && !b.isEmpty()) {
    const w = caixaMundo(b, x, y, z, ry, sx, sy, sz);
    if (solid === 'box') {
      colisores.push({ tipo: 'caixa', x0: w.x0, x1: w.x1, z0: w.z0, z1: w.z1, top: w.top });
    } else {
      const rr = r ?? (Math.min(w.x1 - w.x0, w.z1 - w.z0) / 2) * 0.9;
      colisores.push({ tipo: 'cil', x: (w.x0 + w.x1) / 2, z: (w.z0 + w.z1) / 2, r: rr, top: w.top });
    }
  }
  return obj;
}

// muitas cópias do mesmo modelo com um único desenho (leve)
async function scatter(url, items, { cast = true, receive = true } = {}) {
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
    im.receiveShadow = receive;
    im.frustumCulled = false;
    group.add(im);
  }
  return group;
}

const safe = (nome, fn) =>
  fn().catch((e) => {
    console.warn(`[arena] zona "${nome}" falhou:`, e);
  });

// ===================== MATERIAIS SIMPLES (só para pintar o chão) =====================
const mat = (cor, extra = {}) => new THREE.MeshStandardMaterial({ color: cor, roughness: 1, ...extra });
const MAT = {
  caminho: mat(0xc9a66b),
  areia: mat(0xe6d6a3),
  lama: mat(0x5b6a3c),
  poca: mat(0x2f5f5a, { transparent: true, opacity: 0.85, roughness: 0.3 }),
  agua: mat(0x3a8fd0, { transparent: true, opacity: 0.8, roughness: 0.2 }),
  verde: mat(0x7cc24f, { flatShading: true }),
  cinza: mat(0x8d9096, { flatShading: true }),
  neve: mat(0xf2f4f7, { flatShading: true }),
  mastro: mat(0x6b4a2b),
  bandeira: mat(0xc0281e),
};

function disco(g, x, z, r, y, h, material, seg = 40) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), material);
  m.position.set(x, y, z);
  m.receiveShadow = true;
  g.add(m);
  return m;
}

function trilha(g, x1, z1, x2, z2, w) {
  const len = Math.hypot(x2 - x1, z2 - z1);
  const m = new THREE.Mesh(new THREE.BoxGeometry(len, 0.06, w), MAT.caminho);
  m.position.set((x1 + x2) / 2, 0.03, (z1 + z2) / 2);
  m.rotation.y = Math.atan2(-(z2 - z1), x2 - x1);
  m.receiveShadow = true;
  g.add(m);
}

// ===================== CAMINHOS E ZONAS =====================
const CAMINHOS = [
  [0, 11, 0, 59, 3], // ruínas -> aldeia
  [0, -11, 0, -55, 3], // ruínas -> castelo
  [11, 0, 21, 0, 3], // ruínas -> plataformas
  [-11, 0, -52, 0, 3], // ruínas -> floresta -> pântano
  [11, 62, 36, 50, 3], // aldeia -> montanha
  [26, -60, 44, -50, 3], // castelo -> lago
  [-12, -12, -52, -38, 3], // ruínas -> masmorra
];

// zonas onde não nascem árvores nem rochas soltas
const EXCLUSOES = [
  (x, z) => Math.hypot(x, z) < 19, // ruínas
  (x, z) => Math.hypot(x - 29, z) < 16, // plataformas
  (x, z) => Math.hypot(x, z - 68) < 24, // aldeia
  (x, z) => Math.abs(x) < 28 && Math.abs(z + 72) < 23, // castelo
  (x, z) => Math.hypot(x - 58, z + 48) < 20, // lago
  (x, z) => Math.hypot(x - 52, z - 46) < 26, // montanha
  (x, z) => Math.hypot(x + 72, z - 8) < 23, // pântano
  (x, z) => Math.abs(x + 54) < 17 && Math.abs(z + 52) < 17, // masmorra
];

function distSeg(px, pz, x1, z1, x2, z2) {
  const dx = x2 - x1, dz = z2 - z1;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(px - (x1 + t * dx), pz - (z1 + t * dz));
}

function livre(x, z, m = 0) {
  if (EXCLUSOES.some((f) => f(x, z))) return false;
  for (const c of CAMINHOS) if (distSeg(x, z, c[0], c[1], c[2], c[3]) < c[4] / 2 + 2 + m) return false;
  return true;
}

// ===================== CÉU, CHÃO, LUZ =====================
function texturaCeu() {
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

function criarChao() {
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
  tex.repeat.set(80, 80);
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(260, 64),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 1 })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = -0.06;
  m.receiveShadow = true;
  return m;
}

function ajustarLuzes(scene, sun) {
  scene.traverse((o) => {
    if (o.isHemisphereLight) {
      o.color.set(0xcfe8ff);
      o.groundColor.set(0x7a9a4a);
      o.intensity = 1.1;
    } else if (o.isDirectionalLight && o !== sun) {
      o.intensity = 0.25;
    }
  });
  if (sun) {
    sun.color.set(0xfff1d0);
    sun.intensity = 2.4;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.04;
  }
}

// ===================== PEÇAS BASE =====================
const BLOCO = `${DUN}floor_foundation_allsides.gltf`; // bloco de pedra 2,2 x 2,2 x 2

// bloco de pedra com tamanho à medida (plataformas, altar, degraus)
function bloco(g, jobs, x, z, w, d, h) {
  jobs.push(put(g, BLOCO, x, 0, z, { sx: w / 2.2, sz: d / 2.2, sy: h / 2 }));
  colisores.push({ tipo: 'caixa', x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, top: h });
}

// fila de paredes entre dois pontos (só linhas retas na horizontal ou na vertical)
function muralha(g, jobs, r, x1, z1, x2, z2, { h = 4, esp = 1, pecas = ['wall'] } = {}) {
  const len = Math.hypot(x2 - x1, z2 - z1);
  const n = Math.max(1, Math.round(len / 4));
  const seg = len / n;
  const dx = (x2 - x1) / len, dz = (z2 - z1) / len;
  const ry = Math.atan2(-dz, dx);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) * seg;
    const nome = pecas[Math.floor(r() * pecas.length)];
    jobs.push(
      put(g, `${DUN}${nome}.gltf`, x1 + dx * t, 0, z1 + dz * t, {
        ry,
        sx: seg / 4,
        sy: h / 4,
        sz: esp,
        solid: 'box',
      })
    );
  }
}

// candeeiro: poste fino + tocha acesa
function candeeiro(g, jobs, x, z) {
  jobs.push(put(g, `${DUN}pillar.gltf`, x, 0, z, { sx: 0.28, sz: 0.28, sy: 0.85, solid: 'cil', r: 0.3 }));
  jobs.push(put(g, `${DUN}torch_lit.gltf`, x, 3.8, z, { s: 1.8, cast: false }));
}

// lajes do chão (instanciadas); cada célula é uma laje grande ou 4 pequenas
const PEQUENAS = [
  'floor_tile_small',
  'floor_tile_small',
  'floor_tile_small_broken_A',
  'floor_tile_small_broken_B',
  'floor_tile_small_weeds_A',
  'floor_tile_small_weeds_B',
  'floor_dirt_small_C',
  'floor_dirt_small_D',
];
async function pisos(g, cells, r, pequenas = 0.35) {
  const por = {};
  const add = (n, x, z, ry) => {
    (por[n] ||= []).push({ x, z, ry, s: 1 });
  };
  for (const c of cells) {
    if (!c.grande && r() < pequenas) {
      for (const dx of [-1, 1]) {
        for (const dz of [-1, 1]) {
          add(PEQUENAS[Math.floor(r() * PEQUENAS.length)], c.x + dx, c.z + dz, Math.floor(r() * 4) * (Math.PI / 2));
        }
      }
    } else {
      add('floor_tile_large', c.x, c.z, 0);
    }
  }
  const gs = await Promise.all(
    Object.entries(por).map(([n, it]) => scatter(`${DUN}${n}.gltf`, it, { cast: false }))
  );
  gs.forEach((x) => g.add(x));
}

// ===================== RUÍNAS (centro) =====================
async function zonaRuinas(g) {
  const r = rng(SEED + 1);
  const jobs = [];

  const cells = [];
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) cells.push({ x: i * 4, z: j * 4, grande: i === 0 && j === 0 });
  jobs.push(pisos(g, cells, r, 0.5));

  // altar elevado e escadas (a sul)
  bloco(g, jobs, 0, 0, 8, 8, 1.6);
  bloco(g, jobs, 0, 4.6, 4, 1.2, 1.2);
  bloco(g, jobs, 0, 5.8, 4, 1.2, 0.8);
  bloco(g, jobs, 0, 7.0, 4, 1.2, 0.4);

  // 4 pilares em cima do altar
  for (const sx of [-3.2, 3.2]) {
    for (const sz of [-3.2, 3.2]) {
      jobs.push(put(g, `${DUN}pillar.gltf`, sx, 1.6, sz, { solid: 'cil', r: 0.75 }));
    }
  }

  // anel de 8 pilares (alguns partidos: dá para saltar para cima)
  const alturas = [4, 1.6, 4, 2.2, 4, 1.2, 4, 2.0];
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
    jobs.push(
      put(g, `${DUN}pillar.gltf`, Math.cos(a) * 9.5, 0, Math.sin(a) * 9.5, {
        sy: alturas[k] / 4,
        solid: 'cil',
        r: 0.75,
      })
    );
  }

  // muros caídos
  const p = ['wall', 'wall_cracked'];
  muralha(g, jobs, r, -14, -11.5, -14, -4.5, { h: 2.8, pecas: p });
  muralha(g, jobs, r, 14, -11.5, 14, -4.5, { h: 2.2, pecas: p });
  muralha(g, jobs, r, -12, -15, -4, -15, { h: 2.6, pecas: p });
  muralha(g, jobs, r, 5, -15, 11, -15, { h: 1.8, pecas: p });
  muralha(g, jobs, r, -14, 6, -14, 10, { h: 1.4, pecas: p });
  muralha(g, jobs, r, 14, 6, 14, 10, { h: 3.0, pecas: p });

  // arcas
  for (const [x, z] of [[-5, 11], [5, 12], [6, -10], [-6, -11]]) {
    jobs.push(put(g, `${DUN}trunk_large_A.gltf`, x, 0, z, { ry: Math.floor(r() * 4) * (Math.PI / 2), solid: 'box' }));
  }

  // montes de escombros fora da arena
  for (const [x, z, ry] of [[-18, -3, Math.PI / 2], [19, -14, 0], [-17, 15, 0], [17, 16, Math.PI / 2]]) {
    jobs.push(put(g, `${DUN}rubble_large.gltf`, x, 0, z, { ry, solid: 'box' }));
  }

  await Promise.all(jobs);
}

// ===================== PLATAFORMAS (este) =====================
async function zonaPlataformas(g) {
  const r = rng(SEED + 2);
  const jobs = [];
  bloco(g, jobs, 22, 8, 6, 6, 1.0);
  bloco(g, jobs, 28, 8, 5, 5, 2.0);
  bloco(g, jobs, 34, 8, 5, 5, 3.2);
  bloco(g, jobs, 26, -8, 8, 4, 1.4);
  bloco(g, jobs, 35, -8, 4, 4, 2.6);
  muralha(g, jobs, r, 21, -4, 21, 2, { h: 2.4, pecas: ['wall'] });

  for (const [x, z] of [[30, 0], [24, 1], [32, 2]]) {
    jobs.push(put(g, `${DUN}trunk_large_A.gltf`, x, 0, z, { ry: Math.floor(r() * 4) * (Math.PI / 2), solid: 'box' }));
  }
  // tochas no topo
  for (const [x, y, z] of [[34, 3.2, 6], [34, 3.2, 10], [35, 2.6, -6], [35, 2.6, -10]]) {
    jobs.push(put(g, `${DUN}torch_lit.gltf`, x, y + 0.4, z, { s: 1.6, cast: false }));
  }
  await Promise.all(jobs);
}

// ===================== ALDEIA (sul) =====================
async function zonaAldeia(g) {
  const cx = 0, cz = 68;
  const r = rng(SEED + 3);
  const jobs = [];

  const cells = [];
  for (let ix = -8; ix <= 8; ix += 4) {
    for (let iz = -8; iz <= 8; iz += 4) if (Math.hypot(ix, iz) <= 9) cells.push({ x: cx + ix, z: cz + iz });
  }
  jobs.push(pisos(g, cells, r, 0.25));

  // poço
  jobs.push(put(g, `${HEXB}building_well_blue.gltf`, cx, 0, cz, { s: 3.6, solid: 'cil', r: 1.3 }));

  // casas viradas para a praça (rodadas de 90 em 90 graus)
  const casa = (ox, oz, nome, esc) => {
    const x = cx + ox, z = cz + oz;
    const ang = Math.round(Math.atan2(cx - x, cz - z) / (Math.PI / 2)) * (Math.PI / 2) + FRENTE_HEX;
    jobs.push(put(g, `${HEXB}${nome}.gltf`, x, 0, z, { ry: ang, s: esc, solid: 'box' }));
  };
  casa(-13, -6, 'building_home_A_blue', 5);
  casa(13, -6, 'building_home_B_blue', 4.5);
  casa(-15, 7, 'building_tavern_blue', 4.2);
  casa(15, 7, 'building_market_blue', 4.2);
  casa(-6, 14, 'building_blacksmith_blue', 4.5);
  casa(6, 14, 'building_home_A_blue', 5);
  casa(-13, -17, 'building_church_blue', 4.6);
  casa(14, -17, 'building_windmill_blue', 4);

  // barris e mesas de mercado
  for (const [x, z] of [[-5, 4], [5, 4]]) {
    jobs.push(put(g, `${DUN}table_long.gltf`, cx + x, 0, cz + z, { ry: Math.PI / 2, s: 1.1, solid: 'box' }));
  }
  for (const [x, z] of [[-3, -5], [4, -6], [-8, 3]]) {
    jobs.push(put(g, `${DUN}keg.gltf`, cx + x, 0, cz + z, { s: 0.7, solid: 'cil', r: 0.6 }));
  }

  for (const sx of [-7, 7]) for (const sz of [-7, 7]) candeeiro(g, jobs, cx + sx, cz + sz);
  await Promise.all(jobs);
}

// ===================== CASTELO (norte) =====================
async function zonaCastelo(g) {
  const cx = 0, cz = -72;
  const r = rng(SEED + 4);
  const jobs = [];
  const pw = ['wall', 'wall', 'wall_cracked', 'wall_window_closed'];
  const op = { h: 6, esp: 1.5, pecas: pw };

  const cells = [];
  for (let ix = -20; ix <= 20; ix += 4) for (let iz = -16; iz <= 16; iz += 4) cells.push({ x: cx + ix, z: cz + iz, grande: true });
  jobs.push(pisos(g, cells, r, 0));

  // muralhas (o portão fica a sul, entre as duas torres)
  muralha(g, jobs, r, cx - 22.5, cz - 17.5, cx + 22.5, cz - 17.5, op);
  muralha(g, jobs, r, cx - 22.5, cz + 17.5, cx - 7.5, cz + 17.5, op);
  muralha(g, jobs, r, cx + 7.5, cz + 17.5, cx + 22.5, cz + 17.5, op);
  muralha(g, jobs, r, cx - 22.5, cz - 17.5, cx - 22.5, cz + 17.5, op);
  muralha(g, jobs, r, cx + 22.5, cz - 17.5, cx + 22.5, cz + 17.5, op);

  // torres dos cantos e do portão
  for (const sx of [-22.5, 22.5]) {
    for (const sz of [-17.5, 17.5]) {
      jobs.push(put(g, `${HEXB}building_tower_A_blue.gltf`, cx + sx, 0, cz + sz, { s: 6, ry: FRENTE_HEX, solid: 'cil', r: 3 }));
    }
  }
  for (const sx of [-5.2, 5.2]) {
    jobs.push(put(g, `${HEXB}building_tower_B_blue.gltf`, cx + sx, 0, cz + 17.5, { s: 4.5, ry: FRENTE_HEX, solid: 'box' }));
  }

  // torre de menagem, quartel e campo de tiro dentro do pátio
  jobs.push(put(g, `${HEXB}building_castle_blue.gltf`, cx, 0, cz - 7.5, { s: 4.5, ry: FRENTE_HEX, solid: 'box' }));
  jobs.push(put(g, `${HEXB}building_barracks_blue.gltf`, cx - 14, 0, cz + 5, { s: 4.5, ry: FRENTE_HEX, solid: 'box' }));
  jobs.push(put(g, `${HEXB}building_archeryrange_blue.gltf`, cx + 14, 0, cz + 5, { s: 4.5, ry: FRENTE_HEX, solid: 'box' }));
  for (const sx of [-12, 12]) {
    jobs.push(put(g, `${HEXB}building_tower_catapult_blue.gltf`, cx + sx, 0, cz - 13, { s: 4, ry: FRENTE_HEX, solid: 'box' }));
  }

  // arcas no pátio e candeeiros fora do portão
  for (const [x, z] of [[-10, 9], [10, 11], [11, -4], [-9, -2]]) {
    jobs.push(put(g, `${DUN}trunk_large_A.gltf`, cx + x, 0, cz + z, { ry: Math.floor(r() * 4) * (Math.PI / 2), solid: 'box' }));
  }
  candeeiro(g, jobs, cx - 3, cz + 22);
  candeeiro(g, jobs, cx + 3, cz + 22);
  await Promise.all(jobs);
}

// ===================== MASMORRA (noroeste) — labirinto =====================
async function zonaMasmorra(g) {
  const cx = -54, cz = -52;
  const cols = 6, rows = 6, cel = 4;
  const r = rng(SEED + 6);
  const jobs = [];

  // gera o labirinto (percorre as células e vai abrindo passagens)
  const meio = Math.floor(cols / 2);
  const vis = Array.from({ length: rows }, () => Array(cols).fill(false));
  const hor = Array.from({ length: rows + 1 }, () => Array(cols).fill(true));
  const ver = Array.from({ length: rows }, () => Array(cols + 1).fill(true));
  const pilha = [[rows - 1, meio]];
  vis[rows - 1][meio] = true;
  while (pilha.length) {
    const [rr, cc] = pilha[pilha.length - 1];
    const viz = [];
    if (rr > 0 && !vis[rr - 1][cc]) viz.push([rr - 1, cc, 'n']);
    if (rr < rows - 1 && !vis[rr + 1][cc]) viz.push([rr + 1, cc, 's']);
    if (cc > 0 && !vis[rr][cc - 1]) viz.push([rr, cc - 1, 'o']);
    if (cc < cols - 1 && !vis[rr][cc + 1]) viz.push([rr, cc + 1, 'e']);
    if (!viz.length) {
      pilha.pop();
      continue;
    }
    const [nr, nc, d] = viz[Math.floor(r() * viz.length)];
    if (d === 'n') hor[rr][cc] = false;
    if (d === 's') hor[rr + 1][cc] = false;
    if (d === 'o') ver[rr][cc] = false;
    if (d === 'e') ver[rr][cc + 1] = false;
    vis[nr][nc] = true;
    pilha.push([nr, nc]);
  }
  hor[rows][meio] = false; // entrada a sul
  for (let k = 0; k < 6; k++) hor[1 + Math.floor(r() * (rows - 1))][Math.floor(r() * cols)] = false; // atalhos

  const x0 = cx - (cols * cel) / 2;
  const z0 = cz - (rows * cel) / 2;

  const cells = [];
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) cells.push({ x: x0 + (j + 0.5) * cel, z: z0 + (i + 0.5) * cel, grande: true });
  jobs.push(pisos(g, cells, r, 0));

  const pw = ['wall', 'wall', 'wall', 'wall_cracked', 'wall_window_closed'];
  const parede = (x, z, ry) => {
    const nome = pw[Math.floor(r() * pw.length)];
    jobs.push(put(g, `${DUN}${nome}.gltf`, x, 0, z, { ry, solid: 'box' }));
  };
  for (let i = 0; i <= rows; i++) for (let j = 0; j < cols; j++) if (hor[i][j]) parede(x0 + (j + 0.5) * cel, z0 + i * cel, 0);
  for (let i = 0; i < rows; i++) for (let j = 0; j <= cols; j++) if (ver[i][j]) parede(x0 + j * cel, z0 + (i + 0.5) * cel, Math.PI / 2);

  // pilares nos cruzamentos, para não ficarem buracos nos cantos
  for (let i = 0; i <= rows; i++) {
    for (let j = 0; j <= cols; j++) {
      const toca =
        (j > 0 && hor[i][j - 1]) || (j < cols && hor[i][j]) || (i > 0 && ver[i - 1][j]) || (i < rows && ver[i][j]);
      if (toca) jobs.push(put(g, `${DUN}pillar.gltf`, x0 + j * cel, 0, z0 + i * cel, { sx: 0.65, sz: 0.65 }));
    }
  }

  // arca e chave no canto mais afastado da entrada
  jobs.push(put(g, `${DUN}trunk_large_A.gltf`, x0 + cel / 2, 0, z0 + cel / 2, { solid: 'box' }));
  jobs.push(put(g, `${DUN}key.gltf`, x0 + cel / 2, 1.25, z0 + cel / 2, { s: 1.5, cast: false }));
  // tochas à entrada
  jobs.push(put(g, `${DUN}torch_lit.gltf`, x0 + (meio - 0.5) * cel + 0.3, 0.4, z0 + rows * cel + 1.2, { s: 1.6, cast: false }));
  jobs.push(put(g, `${DUN}torch_lit.gltf`, x0 + (meio + 1.5) * cel - 0.3, 0.4, z0 + rows * cel + 1.2, { s: 1.6, cast: false }));
  await Promise.all(jobs);
}

// ===================== LAGO (nordeste) =====================
async function zonaLago(g) {
  const cx = 58, cz = -48, R = 15;
  const jobs = [];
  disco(g, cx, cz, R + 2, 0.02, 0.04, MAT.areia, 48);
  disco(g, cx, cz, R, 0.04, 0.08, MAT.agua, 48);
  zonasAgua.push({ x: cx, z: cz, r: R, f: 0.45 });

  // ilha
  disco(g, cx, cz, 4, 0.15, 0.3, MAT.areia, 24);
  colisores.push({ tipo: 'cil', x: cx, z: cz, r: 4, top: 0.3 });

  // ponte de madeira da margem oeste até à ilha
  for (const px of [44, 48, 52]) {
    jobs.push(put(g, `${DUN}floor_wood_large.gltf`, px, 0.2, cz, { sz: 0.6, cast: false }));
    colisores.push({ tipo: 'caixa', x0: px - 2, x1: px + 2, z0: cz - 1.2, z1: cz + 1.2, top: 0.3 });
  }
  // cais a sul
  jobs.push(put(g, `${DUN}floor_wood_large.gltf`, cx, 0.2, cz + R - 2, { sx: 0.6, cast: false }));
  colisores.push({ tipo: 'caixa', x0: cx - 1.2, x1: cx + 1.2, z0: cz + R - 4, z1: cz + R, top: 0.3 });
  await Promise.all(jobs);
}

// ===================== PÂNTANO (extremo oeste) =====================
async function zonaPantano(g) {
  const cx = -72, cz = 8, R = 20;
  const r = rng(SEED + 7);
  const jobs = [];
  disco(g, cx, cz, R, 0.03, 0.06, MAT.lama, 40);

  // poças (andar nelas é mais lento)
  for (let k = 0; k < 12; k++) {
    const a = r() * Math.PI * 2;
    const rad = r() * (R - 4);
    const px = cx + Math.cos(a) * rad, pz = cz + Math.sin(a) * rad;
    if (Math.abs(pz - cz) < 3.2) continue;
    const pr = 1.5 + r() * 1.7;
    disco(g, px, pz, pr, 0.05, 0.04, MAT.poca, 20);
    zonasAgua.push({ x: px, z: pz, r: pr, f: 0.65 });
  }

  // passadiço de madeira de lado a lado
  for (let px = cx - 18; px <= cx + 18; px += 4) {
    jobs.push(put(g, `${DUN}floor_wood_large.gltf`, px, 0.12, cz, { sz: 0.5, cast: false }));
    colisores.push({ tipo: 'caixa', x0: px - 2, x1: px + 2, z0: cz - 1, z1: cz + 1, top: 0.2 });
  }
  await Promise.all(jobs);
}

// ===================== MONTANHA (sudeste) — degraus que se sobem a andar =====================
function zonaMontanha(g) {
  const cx = 52, cz = 46;
  const N = 18, Rm = 18, H = 0.45;
  for (let i = 0; i < N; i++) {
    const h = H * (i + 1);
    const rr = Rm - i * 0.9;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, H, 28), i < 6 ? MAT.verde : i < 13 ? MAT.cinza : MAT.neve);
    m.position.set(cx, h - H / 2, cz);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
    colisores.push({ tipo: 'cil', x: cx, z: cz, r: rr, top: h });
  }
  const topo = H * N;
  const mastro = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3, 8), MAT.mastro);
  mastro.position.set(cx, topo + 1.5, cz);
  mastro.castShadow = true;
  g.add(mastro);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.6, 0.04), MAT.bandeira);
  flag.position.set(cx + 0.55, topo + 2.5, cz);
  flag.castShadow = true;
  g.add(flag);
}

// ===================== FLORESTA, ROCHAS, ERVA (instanciado) =====================
const ARVORES = [
  'Tree_1_A', 'Tree_1_B', 'Tree_1_C',
  'Tree_2_A', 'Tree_2_B', 'Tree_2_C', 'Tree_2_D', 'Tree_2_E',
  'Tree_3_A', 'Tree_3_B', 'Tree_3_C',
  'Tree_4_A', 'Tree_4_B', 'Tree_4_C',
];
const MORTAS = ['Tree_Bare_1_A', 'Tree_Bare_1_B', 'Tree_Bare_2_A', 'Tree_Bare_2_B'];
const ROCHAS = ['Rock_1_A', 'Rock_1_D', 'Rock_1_G', 'Rock_2_B', 'Rock_2_E', 'Rock_3_B', 'Rock_3_H', 'Rock_3_L'];
const ARBUSTOS = ['Bush_1_A', 'Bush_2_A', 'Bush_2_D', 'Bush_3_A', 'Bush_4_B', 'Bush_4_E'];
const ERVA = ['Grass_1_A', 'Grass_1_C', 'Grass_2_A', 'Grass_2_C'];
const urlF = (n) => `${FOR}${n}_Color1.gltf`;

async function floresta(g) {
  const r = rng(SEED + 8);
  const nomes = [...ARVORES, ...MORTAS, ...ROCHAS, ...ARBUSTOS, ...ERVA];
  const B = {};
  await Promise.all(
    nomes.map(async (n) => {
      B[n] = await bounds(urlF(n));
    })
  );
  const tam = (n) => B[n].getSize(new THREE.Vector3());

  const plano = {};
  const add = (n, x, z, s, col) => {
    (plano[n] ||= []).push({ x, z, s, ry: r() * Math.PI * 2 });
    if (col) colisores.push({ tipo: 'cil', x, z, r: col.r, top: col.top });
  };
  const pick = (a) => a[Math.floor(r() * a.length)];
  const nodisco = (cx, cz, rMin, rMax) => () => {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(rMin * rMin + r() * (rMax * rMax - rMin * rMin));
    return [cx + Math.cos(a) * d, cz + Math.sin(a) * d];
  };
  const arvore = (n, x, z, hmin, hmax) => {
    const h = hmin + r() * (hmax - hmin);
    add(n, x, z, h / (tam(n).y || 1), { r: Math.max(0.35, 0.045 * h), top: 50 });
  };
  const rocha = (n, x, z, wmin, wmax) => {
    const w = wmin + r() * (wmax - wmin);
    const t = tam(n);
    const s = w / (Math.max(t.x, t.z) || 1);
    add(n, x, z, s, { r: w * 0.4, top: B[n].max.y * s });
  };
  const semear = (n, tent, amostra, fazer, margem = 0) => {
    let c = 0;
    for (let t = 0; t < tent && c < n; t++) {
      const [x, z] = amostra();
      if (!livre(x, z, margem)) continue;
      fazer(x, z);
      c++;
    }
  };

  // floresta densa a oeste
  semear(150, 1500, nodisco(-34, 0, 4, 32), (x, z) => arvore(r() < 0.1 ? pick(MORTAS) : pick(ARVORES), x, z, 8, 13), 1);
  // árvores soltas pelo resto do mapa
  semear(70, 1200, nodisco(0, 0, 20, 92), (x, z) => arvore(pick(ARVORES), x, z, 6, 11), 1);
  // anel de árvores no limite do mapa
  semear(260, 1800, nodisco(0, 0, 91, 101), (x, z) => arvore(pick(ARVORES), x, z, 9, 14));
  // mais árvores para lá do limite (só decoração, sem colisão)
  for (let i = 0; i < 140; i++) {
    const a = r() * Math.PI * 2;
    const d = 102 + r() * 14;
    const n = pick(ARVORES);
    const h = 10 + r() * 5;
    (plano[n] ||= []).push({ x: Math.cos(a) * d, z: Math.sin(a) * d, s: h / (tam(n).y || 1), ry: r() * Math.PI * 2 });
  }
  // rochas
  semear(70, 1200, nodisco(0, 0, 18, 92), (x, z) => rocha(pick(ROCHAS), x, z, 1.8, 4.5), 1);
  // arbustos e erva
  semear(160, 1500, nodisco(0, 0, 14, 95), (x, z) => {
    const n = pick(ARBUSTOS);
    const w = 1.4 + r() * 1.2;
    add(n, x, z, w / (Math.max(tam(n).x, tam(n).z) || 1));
  });
  semear(900, 5000, nodisco(0, 0, 12, 97), (x, z) => {
    const n = pick(ERVA);
    add(n, x, z, (1 + r() * 0.7) / (tam(n).y || 1));
  });

  // árvores mortas no pântano (a zona está excluída das outras, por isso não usa "livre")
  const pantano = nodisco(-72, 8, 2, 18);
  for (let t = 0, c = 0; t < 400 && c < 14; t++) {
    const [x, z] = pantano();
    if (Math.abs(z - 8) < 3) continue; // deixa o passadiço livre
    arvore(pick(MORTAS), x, z, 5, 8);
    c++;
  }
  // rochas à volta da base da montanha
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + r() * 0.4;
    const d = 21.5 + r() * 2;
    rocha(pick(ROCHAS), 52 + Math.cos(a) * d, 46 + Math.sin(a) * d, 2, 4);
  }
  // árvore na ilha do lago
  arvore(pick(ARVORES), 59, -47.5, 6, 8);

  const gs = await Promise.all(Object.entries(plano).map(([n, it]) => scatter(urlF(n), it)));
  gs.forEach((x) => g.add(x));
}

// ===================== HORIZONTE: colinas, montanhas, nuvens, plantas de água =====================
async function horizonte(g, nuvens) {
  const r = rng(SEED + 9);
  const hex = (n) => `${HEXN}${n}.gltf`;
  const MONT = ['mountain_A_grass_trees', 'mountain_B_grass_trees', 'mountain_C_grass_trees'];
  const COL = ['hills_A_trees', 'hills_B_trees', 'hills_C_trees'];
  const NUV = ['cloud_big', 'cloud_small'];
  const AG = ['waterlily_A', 'waterlily_B', 'waterplant_A', 'waterplant_B', 'waterplant_C'];

  const B = {};
  await Promise.all([...MONT, ...COL, ...NUV, ...AG].map(async (n) => (B[n] = await bounds(hex(n)))));
  const larg = (n) => {
    const t = B[n].getSize(new THREE.Vector3());
    return Math.max(t.x, t.z) || 1;
  };
  const pick = (a) => a[Math.floor(r() * a.length)];
  const longe = { cast: false, receive: true };
  const jobs = [];

  const NM = 22;
  for (let i = 0; i < NM; i++) {
    const a = (i / NM) * Math.PI * 2 + (r() - 0.5) * 0.15;
    const d = 175 + r() * 25;
    const n = pick(MONT);
    jobs.push(put(g, hex(n), Math.cos(a) * d, -1, Math.sin(a) * d, { ry: r() * Math.PI * 2, s: (70 + r() * 25) / larg(n), ...longe }));
  }
  const NH = 26;
  for (let i = 0; i < NH; i++) {
    const a = (i / NH) * Math.PI * 2 + (r() - 0.5) * 0.2;
    const d = 125 + r() * 20;
    const n = pick(COL);
    jobs.push(put(g, hex(n), Math.cos(a) * d, -0.5, Math.sin(a) * d, { ry: r() * Math.PI * 2, s: (35 + r() * 15) / larg(n), ...longe }));
  }
  for (let i = 0; i < 10; i++) {
    const a = r() * Math.PI * 2;
    const d = 40 + r() * 190;
    const n = pick(NUV);
    jobs.push(
      put(g, hex(n), Math.cos(a) * d, 80 + r() * 40, Math.sin(a) * d, { s: (22 + r() * 18) / larg(n), cast: false, receive: false }).then(
        (o) => {
          nuvens.push(o);
          return o;
        }
      )
    );
  }

  // nenúfares no lago e plantas junto às poças do pântano
  const agua = { cast: false, receive: true };
  for (let i = 0; i < 14; i++) {
    const a = r() * Math.PI * 2;
    const d = 4 + r() * 10;
    const x = 58 + Math.cos(a) * d, z = -48 + Math.sin(a) * d;
    if (z > -49.4 && z < -46.6 && x < 58) continue; // não tapar a ponte
    const n = pick(AG.slice(0, 2));
    jobs.push(put(g, hex(n), x, 0.09, z, { ry: r() * 6.28, s: (1.2 + r()) / larg(n), ...agua }));
  }
  for (const q of zonasAgua.filter((w) => w.x < -60)) {
    const n = pick(AG.slice(2));
    jobs.push(put(g, hex(n), q.x + q.r * 0.6, 0.05, q.z, { ry: r() * 6.28, s: 2.4 / larg(n), ...agua }));
  }
  await Promise.all(jobs);
}

// ===================== FUNÇÃO PRINCIPAL =====================
export async function buildArena({ scene, renderer, camera, sun }) {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  if (camera && camera.far < 600) {
    camera.far = 600;
    camera.updateProjectionMatrix();
  }

  scene.background = texturaCeu();
  scene.fog = new THREE.Fog(0xcfe6f3, 90, 340);
  ajustarLuzes(scene, sun);

  const raiz = new THREE.Group();
  raiz.name = 'mundo';
  scene.add(raiz);
  raiz.add(criarChao());

  // caminhos de terra
  for (const c of CAMINHOS) trilha(raiz, c[0], c[1], c[2], c[3], c[4]);

  const nuvens = [];
  zonaMontanha(raiz);

  await Promise.all([
    safe('Ruínas', () => zonaRuinas(raiz)),
    safe('Plataformas', () => zonaPlataformas(raiz)),
    safe('Aldeia', () => zonaAldeia(raiz)),
    safe('Castelo', () => zonaCastelo(raiz)),
    safe('Masmorra', () => zonaMasmorra(raiz)),
    safe('Lago', () => zonaLago(raiz)),
    safe('Pântano', () => zonaPantano(raiz)),
    safe('Floresta', () => floresta(raiz)),
  ]);
  // o horizonte precisa de saber onde ficam as poças do pântano
  await safe('Horizonte', () => horizonte(raiz, nuvens));

  // as nuvens andam devagar
  let ult = performance.now();
  const anim = (t) => {
    requestAnimationFrame(anim);
    const dt = Math.min((t - ult) / 1000, 0.1);
    ult = t;
    for (const c of nuvens) {
      c.position.x += dt * 1.2;
      if (c.position.x > 240) c.position.x = -240;
    }
  };
  requestAnimationFrame(anim);

  return { raiz, colisores, zonasAgua, raio: RAIO };
}