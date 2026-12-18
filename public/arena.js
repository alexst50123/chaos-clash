// arena.js — ILHA do CHAOS CLASH (raio 300): terreno com relevo, rios, estradas e zonas espalhadas
// Peças KayKit: Dungeon, Forest Nature e Medieval Hexagon.
//
// O index.html chama:  buildArena({ scene, renderer, camera, sun })
// e recebe:  { colisores, zonasAgua, alturaTerreno }
//   - alturaTerreno(x, z) diz a altura do chão (para andar nas colinas e nas margens do rio)
//   - as colisões dos objetos são calculadas a partir do tamanho real de cada peça
//
// Zonas: Ruínas (centro) · Plataformas · Aldeia · Acampamento · Castelo · Masmorra · Mina
//        Lago · Pântano · Montanha   (Porto e Cemitério ficam reservados para depois)

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// ===================== CONFIGURAÇÃO =====================
const BASE = '/models'; // se os teus personagens usam outro caminho, muda aqui
const DUN = `${BASE}/dungeon/`;
const FOR = `${BASE}/forest/`;
const TOWN = `${BASE}/town/`; // Stylized Medieval Town convertido (pasta town do zip)
const ROCKS_URL = `${BASE}/rocks/scene.gltf`; // pacote de rochas estilizadas (scene.gltf + scene.bin + textures/)
const NATU = `${BASE}/nature/`; // pacote Quaternius (pinheiros, rochas, erva): copia a pasta glTF do MegaKit para aqui
const HEXN = `${BASE}/hexagon/decoration/nature/`;
const HEXP = `${BASE}/hexagon/decoration/props/`; // tendas, alvos, barris... (copia esta pasta)
const HEXED = `${BASE}/hexagon/buildings/`; // blue (já tens) + red, green, yellow (copia estas pastas)
const VEGU = `${BASE}/veg/`; // árvores extra (SG Environment + Nature Pack Free) convertidas

const FRENTE_HEX = 0; // se as portas das casas ficarem viradas para fora, põe Math.PI
const RAIO_JOGO = 285; // limite onde o jogador pode andar (o index.html usa o mesmo valor)
const DIST_VISTA = 290; // a que distância da câmara se desenham árvores, rochas e erva
const CHUNK = 80; // tamanho dos blocos de vegetação (para só desenhar o que está perto)

// ===================== ESTILO VISUAL E QUALIDADE =====================
// ESTILO: 'anime' (céu azul, verdes vivos), 'floresta' (neblina fria), 'serio' ou 'cartoon'
const ESTILO = 'floresta';
// QUALIDADE: 'alta', 'media' ou 'baixa'. Se o jogo ficar pesado, põe 'baixa'.
const QUALIDADE = 'media';
const PRESETS = {
  cartoon: {
    sat: { forest: 1, hex: 1, dun: 1, nat: 1, roc: 1, town: 1 }, bri: { forest: 1, hex: 1, dun: 1, nat: 1, roc: 1, town: 1 }, // cor das peças (1 = original)
    relva1: 0x7cc24f, relva2: 0x5fae45, areia: 0xe6d6a3, fundo: 0x86a79a, rocha: 0x85878a, rochaClara: 0xa7a9ad, neve: 0xf2f4f7, lama: 0x5b6a3c,
    ceu: ['#4a9be0', '#9fd0f0', '#e6f3fa'], fog: 0xcfe6f3, fogPerto: 80, fogLonge: 330,
    hemi: [0xcfe8ff, 0x7a9a4a, 1.1], sol: [0xfff1d0, 2.4], agua: 0x3a9fd8, aguaOp: 0.78, caminho: 0xc9a66b, exposicao: 1.0,
    det: { forest: 0, hex: 0, dun: 0, nat: 0, roc: 0, town: 0, caminho: 0, terreno: 0 }, // 0 = liso, como antes
    tom: {}, ceuAnime: false, nuvens: true, solOffset: [20, 30, 10], pinhoLimiar: [0.62, 0.4], altComum: [8, 13], arbustos: 650, flores: 260,
  },
  serio: {
    sat: { forest: 0.6, hex: 0.7, dun: 0.8, nat: 0.8, roc: 0.8, town: 0.85 }, bri: { forest: 0.86, hex: 0.9, dun: 0.92, nat: 0.9, roc: 0.9, town: 0.92 },
    relva1: 0x6b8a47, relva2: 0x536f3b, areia: 0xc9bb92, fundo: 0x6f8a82, rocha: 0x6c6e72, rochaClara: 0x8b8d92, neve: 0xdfe3e8, lama: 0x4c5636,
    ceu: ['#587b9c', '#a3b6c4', '#d6dde1'], fog: 0xbfc9cf, fogPerto: 60, fogLonge: 300,
    hemi: [0xb8c8d8, 0x5f6f48, 0.9], sol: [0xffdcb0, 2.3], agua: 0x2f6d84, aguaOp: 0.82, caminho: 0x9c8460, exposicao: 0.95,
    det: { forest: 1.8, hex: 1.3, dun: 1.2, nat: 0.6, roc: 0.8, town: 0.5, caminho: 1.8, terreno: 0.55 },
    tom: {}, ceuAnime: false, nuvens: true, solOffset: [34, 22, 12], pinhoLimiar: [0.62, 0.4], altComum: [8, 13], arbustos: 650, flores: 260,
  },
  floresta: {
    sat: { forest: 0.8, hex: 0.8, dun: 0.85, nat: 0.95, roc: 0.9, town: 0.9 }, bri: { forest: 0.9, hex: 0.92, dun: 0.94, nat: 0.95, roc: 0.95, town: 0.95 },
    relva1: 0x4f9a32, relva2: 0x3d8528, areia: 0xb9ad8a, fundo: 0x5f7d78, rocha: 0x77797d, rochaClara: 0x9a9ca0, neve: 0xdde2e6, lama: 0x45502f,
    ceu: ['#6d8697', '#a3b3bc', '#c7d0d5'], fog: 0xa4b8bc, fogPerto: 30, fogLonge: 230,
    hemi: [0xa9c0cc, 0x4a6038, 0.95], sol: [0xfff0d6, 2.1], agua: 0x2d6b80, aguaOp: 0.82, caminho: 0x8f7a58, exposicao: 0.95,
    // força do detalhe de textura: manchas e grão nas peças e no chão (0 = liso)
    det: { forest: 1.2, hex: 1.0, dun: 1.0, nat: 0.5, roc: 0.6, town: 0.4, caminho: 1.6, terreno: 0.55 },
    tom: {}, ceuAnime: false, nuvens: true, solOffset: [34, 22, 12], pinhoLimiar: [0.4, 0.22], altComum: [8, 13], arbustos: 650, flores: 260,
  },
  // 'anime': céu azul com nuvens, verdes vivos, árvores de copa redonda, flores amarelas, caminhos laranja (como a tua última referência)
  anime: {
    sat: { forest: 1.05, hex: 1.0, dun: 1.0, nat: 1.12, roc: 1.0, town: 1.05 }, bri: { forest: 1.05, hex: 1.02, dun: 1.0, nat: 1.06, roc: 1.04, town: 1.0 },
    relva1: 0x86cf45, relva2: 0x5fb23a, areia: 0xe9d9a6, fundo: 0x79b3b8, rocha: 0x8f8a82, rochaClara: 0xb3ada3, neve: 0xf4f6f8, lama: 0x5b6f37,
    ceu: ['#2f86e0', '#6fbdf2', '#cfeaff'], fog: 0xcfe8fb, fogPerto: 120, fogLonge: 480,
    hemi: [0xdcefff, 0x8bbd50, 1.2], sol: [0xfff2d2, 2.7], agua: 0x38b6d6, aguaOp: 0.72, caminho: 0xc57d3c, exposicao: 1.05,
    det: { forest: 0.6, hex: 0.6, dun: 0.6, nat: 0.25, roc: 0.4, town: 0.2, caminho: 1.2, terreno: 0.45 },
    tom: { roc: [1.1, 0.98, 0.86] }, // rochas num tom mais quente
    ceuAnime: true, nuvens: false, solOffset: [26, 34, 14],
    pinhoLimiar: [0.8, 0.72], // quanto maior, menos pinheiros e mais árvores de folha larga
    altComum: [9, 15], arbustos: 1100, flores: 700,
  },
};
const S = PRESETS[ESTILO] || PRESETS.anime;

// o que muda com a qualidade: nº de árvores, distâncias de desenho (em unidades) e quantidade de erva à volta da câmara
const QUALS = {
  // grama.vista = até onde a erva é densa; grama.vistaRala = até onde existe erva (mais espaçada); dens = tufos por unidade quadrada
  alta: { arvores: 3000, near: 110, det: 140, grama: { vista: 55, vistaRala: 120, dens: 0.75 } },
  media: { arvores: 2600, near: 75, det: 100, grama: { vista: 40, vistaRala: 95, dens: 0.55 } },
  baixa: { arvores: 1800, near: 45, det: 70, grama: { vista: 26, vistaRala: 65, dens: 0.35 } },
};
const QUAL = QUALS[QUALIDADE] || QUALS.media;

// ---- ROCHAS SOLTAS pelo mapa: quantas ficam (0 = nenhuma; o máximo era 380) ----
const ROCHAS_SOLTAS = 0; // rochas-menos

// ---- ÁRVORES: fração da floresta que se tira (0 = nenhuma, 0.4 = 40%, 0.7 = 70%) ----
const ARVORES_REMOVER = 0.4; // arvores-menos

// ===================== DADOS PARTILHADOS =====================
const colisores = []; // { tipo:"caixa", x0,x1,z0,z1, top }  ou  { tipo:"cil", x,z,r, top }  (top = altura absoluta)
const zonasAgua = []; // a água agora vem do próprio terreno; fica vazio

// <TERRENO>
// ===================== TERRENO (matemática pura: serve para desenhar e para andar) =====================
const SEED = 2024;
const sm = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t;
const angDif = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

function hash2(ix, iz) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263) ^ Math.imul(SEED, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}
function vnoise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz), b = hash2(ix + 1, iz), c = hash2(ix, iz + 1), d = hash2(ix + 1, iz + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, z) {
  return vnoise(x * 0.012, z * 0.012) * 0.55 + vnoise(x * 0.031 + 7.1, z * 0.031 + 3.3) * 0.3 + vnoise(x * 0.075 + 1.7, z * 0.075 + 9.2) * 0.15;
}
function distSeg(px, pz, x1, z1, x2, z2) {
  const dx = x2 - x1, dz = z2 - z1;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(px - (x1 + t * dx), pz - (z1 + t * dz));
}

const NIVEL_MAR = 0; // a água fica a esta altura; o que está abaixo é rio, lago ou mar
const Rrio = (th) => 95 + 7 * Math.sin(3 * th + 1) + 4 * Math.sin(5 * th + 2); // rio que dá a volta ao prado central

const LAGO = { x: 150, z: -115, r: 24 };
const PANTANO = { x: -140, z: 110, r: 34 };
const MONTANHA = { x: 130, z: 120, s: 34, A: 24 };

// zonas planas (r = zona plana, mix = transição); h calcula-se abaixo
const ZONAS = {
  ruinas: { nome: 'Ruínas', x: 0, z: 0, r: 24, mix: 16 },
  plataformas: { nome: 'Plataformas', x: 58, z: 0, r: 20, mix: 12 },
  aldeia: { nome: 'Aldeia', x: 0, z: 152, r: 36, mix: 16 },
  acampamento: { nome: 'Acampamento', x: -62, z: -10, r: 18, mix: 12 },
  castelo: { nome: 'Castelo', x: 0, z: -185, r: 44, mix: 18 },
  masmorra: { nome: 'Masmorra', x: -170, z: -70, r: 32, mix: 14 },
  mina: { nome: 'Mina', x: -110, z: -160, r: 26, mix: 14 },
};
const ZKEYS = Object.keys(ZONAS);

function pontoRio(th, r) {
  return [Math.cos(th) * r, Math.sin(th) * r];
}
const TH_LAGO = Math.atan2(LAGO.z, LAGO.x);
const CANAIS = [
  { a: pontoRio(TH_LAGO, Rrio(TH_LAGO)), b: [LAGO.x, LAGO.z], w0: 2.5, w1: 8 }, // rio -> lago
  { a: [LAGO.x, LAGO.z], b: pontoRio(TH_LAGO, 300), w0: 3, w1: 9 }, // lago -> mar
];

// terreno natural (colinas, planalto, montanha, pântano), sem rios nem zonas planas
function terrenoNatural(x, z) {
  const r = Math.hypot(x, z), th = Math.atan2(z, x);
  const dRing = Math.abs(r - Rrio(th));
  const bay = Math.exp(-Math.pow(angDif(th, Math.PI / 2) / 0.3, 2)); // baía a sul (porto)
  const amp = 1.2 + 9 * sm(110, 230, r);
  let h = 1.3 + (fbm(x, z) - 0.5) * 2 * amp * sm(6, 26, dRing);
  h = Math.max(h, 0.9);
  h += 8 * sm(222, 234, r) * (1 - 0.9 * bay); // planalto exterior (penhasco)
  const dm = Math.hypot(x - MONTANHA.x, z - MONTANHA.z);
  h += MONTANHA.A * Math.exp(-(dm * dm) / (2 * MONTANHA.s * MONTANHA.s));
  const dp = Math.hypot(x - PANTANO.x, z - PANTANO.z);
  const w = 1 - sm(PANTANO.r * 0.6, PANTANO.r, dp);
  if (w > 0) h = mix(h, 0.3 + (vnoise(x * 0.2 + 3, z * 0.2 + 5) - 0.55) * 1.6, w);
  return h;
}
for (const k of ZKEYS) ZONAS[k].h = terrenoNatural(ZONAS[k].x, ZONAS[k].z);

function alturaTerreno(x, z) {
  let h = terrenoNatural(x, z);
  for (const k of ZKEYS) {
    const q = ZONAS[k];
    const w = 1 - sm(q.r, q.r + q.mix, Math.hypot(x - q.x, z - q.z));
    if (w > 0) h += (q.h - h) * w;
  }
  const r = Math.hypot(x, z), th = Math.atan2(z, x);
  // rio em anel
  let carve = 1 - sm(3.5, 11, Math.abs(r - Rrio(th)));
  // canais
  for (const c of CANAIS) carve = Math.max(carve, 1 - sm(c.w0, c.w1, distSeg(x, z, c.a[0], c.a[1], c.b[0], c.b[1])));
  if (carve > 0) h = mix(h, -0.9, carve);
  // lago com ilha
  const dl = Math.hypot(x - LAGO.x, z - LAGO.z);
  const cl = 1 - sm(LAGO.r * 0.6, LAGO.r * 1.2, dl);
  if (cl > 0) h = mix(h, -1.1, cl);
  if (dl < 7) h = mix(h, 0.8, 1 - sm(3, 7, dl));
  // costa
  const bay = Math.exp(-Math.pow(angDif(th, Math.PI / 2) / 0.3, 2));
  const coast = sm(268 - 14 * bay, 268 - 14 * bay + 14 + 46 * bay, r);
  return mix(h, -9, coast);
}
// </TERRENO>
// <PLANO>
// ===================== ESTRADAS, ZONAS LIVRES E VEGETAÇÃO (cálculo puro) =====================
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// pontos por onde passa cada estrada (curvas suaves). Os troços retos junto ao rio alinham com as pontes.
const CAMINHOS = [
  { w: 3.4, pts: [[0, 14], [0, 60], [0, 78], [0, 102], [0, 126], [0, 139]] }, // praça central -> aldeia (norte da praça)
  { w: 3.4, pts: [[0, -14], [0, -60], [0, -85], [0, -115], [3, -135], [0, -158]] }, // -> castelo (portão a sul)
  { w: 3.4, pts: [[0, 165], [0, 200], [-3, 230], [0, 250]] }, // aldeia -> porto (sul)
  { w: 3.4, pts: [[14, 0], [45, 0], [58, 0], [90, 0], [120, 0], [132, -35], [140, -80], [134, -99]] }, // -> plataformas -> lago
  { w: 3.4, pts: [[-14, 0], [-48, -6], [-72, 0], [-100, 0], [-135, -25], [-160, -40], [-168, -44]] }, // -> acampamento -> masmorra
  { w: 3.4, pts: [[10, 10], [50, 60], [90, 90], [118, 108], [130, 118]] }, // -> montanha
  { w: 3.4, pts: [[-10, 10], [-50, 60], [-95, 85], [-118, 102]] }, // -> pântano
  { w: 3.4, pts: [[-10, -10], [-50, -60], [-88, -100], [-106, -140]] }, // -> mina
];

function catmull(pts, passo = 2) {
  const out = [];
  const n = pts.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(i - 1, 0)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(i + 2, n - 1)];
    const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const passos = Math.max(1, Math.ceil(len / passo));
    for (let s = 0; s < passos; s++) {
      const t = s / passos, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(pts[n - 1].slice());
  return out;
}
const ESTRADAS = CAMINHOS.map((c) => ({ w: c.w, amostras: catmull(c.pts) }));
const AMOSTRAS = ESTRADAS.flatMap((e) => e.amostras);

function pertoDeEstrada(x, z, lim) {
  const l2 = lim * lim;
  for (let i = 0; i < AMOSTRAS.length; i++) {
    const dx = AMOSTRAS[i][0] - x, dz = AMOSTRAS[i][1] - z;
    if (dx * dx + dz * dz < l2) return true;
  }
  return false;
}

// sítio onde se pode pôr vegetação solta (fora das zonas, estradas, lago, pântano e pico)
function livre(x, z, m = 0) {
  for (const k of ZKEYS) {
    const q = ZONAS[k];
    if (Math.hypot(x - q.x, z - q.z) < q.r + q.mix * 0.4 + m) return false;
  }
  if (Math.hypot(x - LAGO.x, z - LAGO.z) < LAGO.r + 6 + m) return false;
  if (Math.hypot(x - PANTANO.x, z - PANTANO.z) < PANTANO.r * 0.95) return false;
  if (Math.hypot(x - MONTANHA.x, z - MONTANHA.z) < 12) return false;
  return !pertoDeEstrada(x, z, 3.2 + m);
}

function densidade(x, z) {
  const r = Math.hypot(x, z);
  if (r > 268) return 0;
  if (r < 82) return 0.1; // prado central: árvores soltas
  if (r < 118) return 0.35; // margens do rio
  return 0.35 + 0.65 * Math.min(1, Math.max(0, (fbm(x * 1.3 + 50, z * 1.3 - 20) - 0.35) * 3)); // floresta com clareiras
}

// máscara das estradas (1 unidade por célula): serve para não pôr erva em cima do caminho
const MASC_N = 700, MASC_H = 350;
const MASCARA_ESTRADA = new Uint8Array(MASC_N * MASC_N);
for (const e of ESTRADAS) {
  const rad = e.w / 2 + 0.9;
  for (const [x, z] of e.amostras) {
    for (let ix = Math.floor(x - rad); ix <= Math.ceil(x + rad); ix++) {
      for (let iz = Math.floor(z - rad); iz <= Math.ceil(z + rad); iz++) {
        const i = ix + MASC_H, j = iz + MASC_H;
        if (i >= 0 && j >= 0 && i < MASC_N && j < MASC_N && Math.hypot(ix + 0.5 - x, iz + 0.5 - z) <= rad) MASCARA_ESTRADA[j * MASC_N + i] = 1;
      }
    }
  }
}
function naEstrada(x, z) {
  const i = Math.floor(x + MASC_H), j = Math.floor(z + MASC_H);
  return i >= 0 && j >= 0 && i < MASC_N && j < MASC_N && MASCARA_ESTRADA[j * MASC_N + i] === 1;
}
// dentro das zonas pavimentadas / construídas não nasce erva
function emZona(x, z) {
  for (const k of ZKEYS) {
    const q = ZONAS[k];
    if (Math.hypot(x - q.x, z - q.z) < q.r * 0.72) return true;
  }
  return false;
}

// onde nasce cada coisa (só posições e tamanhos: a escolha dos modelos é feita depois)
function gerarPlano() {
  const r = rng(SEED + 8);
  const out = { arvores: [], mortas: [], rochas: [], arbustos: [], fetos: [], flores: [], cogumelos: [], cols: [] };
  const emDisco = (rMax) => {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * rMax;
    return [Math.cos(a) * d, Math.sin(a) * d];
  };
  const rocha = (x, z, h, w) => {
    out.rochas.push({ x, y: h - 0.35, z, w, ry: r() * Math.PI * 2 });
    out.cols.push({ tipo: 'cil', x, z, r: w * 0.4, top: h + w * 0.55 });
  };

  // árvores: pinheiros na floresta de fora, árvores comuns junto ao rio e no prado
  for (let t = 0, n = 0; t < 60000 && n < QUAL.arvores; t++) {
    const [x, z] = emDisco(266);
    if (r() > densidade(x, z)) continue;
    const h = alturaTerreno(x, z);
    if (h < 0.6 || !livre(x, z, 1)) continue;
    const pn = fbm(x * 1.7 + 9, z * 1.7 - 4);
    const pinho = Math.hypot(x, z) < 82 ? pn > S.pinhoLimiar[0] : pn > S.pinhoLimiar[1];
    const alt = pinho ? 11 + r() * 7 : S.altComum[0] + r() * (S.altComum[1] - S.altComum[0]);
    const ry = r() * Math.PI * 2;
    n++;
    // tira uma parte das árvores (a escolha é fixa por posição, por isso é igual para todos os jogadores)
    if (hash2(Math.floor(x * 7), Math.floor(z * 7)) < ARVORES_REMOVER) continue;
    out.arvores.push({ x, y: h - 0.15, z, alt, pinho, ry });
    out.cols.push({ tipo: 'cil', x, z, r: Math.max(0.4, 0.035 * alt), top: h + 60 });
  }
  // árvore na ilha do lago
  {
    const x = LAGO.x + 1, z = LAGO.z + 0.5, h = alturaTerreno(x, z), alt = 7;
    out.arvores.push({ x, y: h - 0.15, z, alt, pinho: false, ry: 1 });
    out.cols.push({ tipo: 'cil', x, z, r: 0.4, top: h + 60 });
  }
  // rochas soltas
  for (let t = 0, n = 0; t < 9000 && n < 380; t++) {
    const [x, z] = emDisco(262);
    const h = alturaTerreno(x, z);
    if (h < -0.2 || !livre(x, z, 0.5)) continue;
    const w = 2 + r() * 4;
    if (n < ROCHAS_SOLTAS) rocha(x, z, h, w); else r();
    n++;
  }
  // rochas grandes ao longo do penhasco interior e da costa (dão o aspeto de parede de pedra)
  for (let t = 0, n = 0; t < 9000 && n < 150; t++) {
    const a = r() * Math.PI * 2, d = 224 + r() * 12;
    const x = Math.cos(a) * d, z = Math.sin(a) * d, h = alturaTerreno(x, z);
    if (h < 1 || !livre(x, z, 0)) continue;
    rocha(x, z, h, 5 + r() * 5);
    n++;
  }
  for (let t = 0, n = 0; t < 9000 && n < 110; t++) {
    const a = r() * Math.PI * 2, d = 262 + r() * 14;
    const x = Math.cos(a) * d, z = Math.sin(a) * d, h = alturaTerreno(x, z);
    if (h < 1.5) continue;
    rocha(x, z, h, 6 + r() * 6);
    n++;
  }
  // rochas na montanha
  for (let t = 0, n = 0; t < 2000 && n < 45; t++) {
    const a = r() * Math.PI * 2, d = 10 + r() * 32;
    const x = MONTANHA.x + Math.cos(a) * d, z = MONTANHA.z + Math.sin(a) * d;
    if (pertoDeEstrada(x, z, 3)) continue;
    rocha(x, z, alturaTerreno(x, z), 3 + r() * 4);
    n++;
  }
  // árvores mortas no pântano
  for (let t = 0, n = 0; t < 3000 && n < 30; t++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * PANTANO.r * 0.95;
    const x = PANTANO.x + Math.cos(a) * d, z = PANTANO.z + Math.sin(a) * d;
    const h = alturaTerreno(x, z);
    if (h < -0.3 || pertoDeEstrada(x, z, 3)) continue;
    const alt = 6 + r() * 5;
    out.mortas.push({ x, y: h - 0.2, z, alt, ry: r() * Math.PI * 2 });
    out.cols.push({ tipo: 'cil', x, z, r: Math.max(0.4, 0.04 * alt), top: h + 60 });
    n++;
  }
  // arbustos, fetos, flores e cogumelos (só se desenham perto da câmara)
  const solo = (lim, min) => {
    for (let t = 0; t < 20; t++) {
      const [x, z] = emDisco(lim);
      const h = alturaTerreno(x, z);
      if (h >= min && livre(x, z, 0.3)) return [x, z, h];
    }
    return null;
  };
  for (let n = 0; n < S.arbustos; n++) {
    const p = solo(258, 0.6);
    if (p) out.arbustos.push({ x: p[0], y: p[2] - 0.05, z: p[1], w: 1.6 + r() * 1.2, ry: r() * 6.283 });
  }
  for (let n = 0; n < 520; n++) {
    const p = solo(250, 0.7);
    if (p) out.fetos.push({ x: p[0], y: p[2] - 0.05, z: p[1], w: 2.2 + r() * 2, ry: r() * 6.283 });
  }
  for (let n = 0; n < S.flores; n++) {
    const p = solo(140, 0.7);
    if (p) out.flores.push({ x: p[0], y: p[2] - 0.02, z: p[1], h: 0.8 + r() * 0.7, ry: r() * 6.283 });
  }
  for (let n = 0; n < 140; n++) {
    const p = solo(250, 0.7);
    if (p) out.cogumelos.push({ x: p[0], y: p[2] - 0.02, z: p[1], w: 0.5 + r() * 0.5, ry: r() * 6.283 });
  }
  return out;
}
// </PLANO>

// ===================== CARREGAR E COLOCAR PEÇAS =====================
const loader = new GLTFLoader();
const cache = new Map();

// Cor e detalhe das peças: baixa a saturação/brilho (ESTILO) e junta manchas e grão em 3D, para não ficar liso
function injetar(m, { sat = 1, bri = 1, amp = 0, esc = [0.7, 2.6, 8], tom = [1, 1, 1] }) {
  if (!m || (sat === 1 && bri === 1 && amp === 0 && tom[0] === 1 && tom[1] === 1 && tom[2] === 1)) return;
  m.userData = m.userData || {};
  if (m.userData.injetado) return;
  m.userData.injetado = true;
  const f = (v) => Number(v).toFixed(3);
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec4 wpD = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          wpD = instanceMatrix * wpD;
        #endif
        vWP = (modelMatrix * wpD).xyz;`
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vWP;
        float h31(vec3 p3) { p3 = fract(p3 * 0.1031); p3 += dot(p3, p3.zyx + 31.32); return fract((p3.x + p3.y) * p3.z); }
        float vn3(vec3 x) {
          vec3 i = floor(x), f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z);
        }`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        {
          float gr = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
          diffuseColor.rgb = mix(vec3(gr), diffuseColor.rgb, ${f(sat)}) * ${f(bri)} * vec3(${f(tom[0])}, ${f(tom[1])}, ${f(tom[2])});
          float nz = vn3(vWP * ${f(esc[0])}) * 0.5 + vn3(vWP * ${f(esc[1])}) * 0.3 + vn3(vWP * ${f(esc[2])}) * 0.2;
          diffuseColor.rgb *= clamp(1.0 + ${f(amp)} * (nz - 0.5), 0.45, 1.6);
        }`
      );
  };
  m.customProgramCacheKey = () => `inj-${f(sat)}-${f(bri)}-${f(amp)}-${esc.join('_')}-${tom.join('_')}`;
  m.needsUpdate = true;
}

const ESCALAS = { forest: [0.6, 2.3, 7], hex: [0.8, 3, 9], dun: [0.9, 3.5, 11], nat: [0.5, 2, 6], roc: [0.5, 2, 6], town: [0.6, 2.4, 7], caminho: [1.5, 5, 14] };
function gradear(url, obj) {
  const grupo = url.startsWith(NATU) || url.startsWith(VEGU) ? 'nat' : url.startsWith(TOWN) ? 'town' : url.startsWith(`${BASE}/rocks/`) ? 'roc' : url.includes('/hexagon/') ? 'hex' : url.includes('/forest/') ? 'forest' : 'dun';
  obj.traverse((c) => {
    if (!c.isMesh) return;
    const mats = Array.isArray(c.material) ? c.material : [c.material];
    for (const m of mats) injetar(m, { sat: S.sat[grupo], bri: S.bri[grupo], amp: S.det[grupo], esc: ESCALAS[grupo], tom: (S.tom && S.tom[grupo]) || [1, 1, 1] });
  });
}

function load(url) {
  if (!cache.has(url)) {
    cache.set(
      url,
      loader
        .loadAsync(url)
        .then((g) => {
          gradear(url, g.scene);
          return g.scene;
        })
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
function caixaMundo(b, x, y, z, ry, sx, sy, sz) {
  const c = Math.cos(ry), s = Math.sin(ry);
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const px of [b.min.x * sx, b.max.x * sx]) {
    for (const pz of [b.min.z * sz, b.max.z * sz]) {
      const rx = px * c + pz * s, rz = -px * s + pz * c;
      x0 = Math.min(x0, rx); x1 = Math.max(x1, rx);
      z0 = Math.min(z0, rz); z1 = Math.max(z1, rz);
    }
  }
  return { x0: x + x0, x1: x + x1, z0: z + z0, z1: z + z1, top: y + b.max.y * sy };
}

// põe UMA peça. solid: 'box' | 'cil' | null (colisão automática). w / h = tamanho alvo (escala automática)
async function put(parent, url, x, y, z, o = {}) {
  const [src, b] = await Promise.all([load(url), bounds(url)]);
  let s = o.s ?? 1;
  if ((o.w || o.h) && !b.isEmpty()) {
    const t = b.getSize(new THREE.Vector3());
    s = o.w ? o.w / (Math.max(t.x, t.z) || 1) : o.h / (t.y || 1);
  }
  const sx = o.sx ?? s, sy = o.sy ?? s, sz = o.sz ?? s, ry = o.ry ?? 0;
  const obj = src.clone(true);
  obj.position.set(x, y, z);
  obj.rotation.y = ry;
  obj.scale.set(sx, sy, sz);
  prep(obj, { cast: o.cast ?? true, receive: o.receive ?? true });
  parent.add(obj);
  if (o.solid && !b.isEmpty()) {
    const w = caixaMundo(b, x, y, z, ry, sx, sy, sz);
    if (o.solid === 'box') {
      colisores.push({ tipo: 'caixa', x0: w.x0, x1: w.x1, z0: w.z0, z1: w.z1, top: w.top });
    } else {
      colisores.push({
        tipo: 'cil',
        x: (w.x0 + w.x1) / 2,
        z: (w.z0 + w.z1) / 2,
        r: o.r ?? (Math.min(w.x1 - w.x0, w.z1 - w.z0) / 2) * 0.9,
        top: w.top,
      });
    }
  }
  return obj;
}

// muitas cópias do mesmo modelo, num só desenho (para pisos)
async function scatter(url, items, { cast = false, receive = true } = {}) {
  const src = await load(url);
  src.updateMatrixWorld(true);
  const meshes = [];
  src.traverse((c) => c.isMesh && meshes.push(c));
  const group = new THREE.Group();
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const p = new THREE.Vector3(), sc = new THREE.Vector3();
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

// vegetação em blocos (chunks): só se desenha o que está perto da câmara.
// tipo: 'all' (sempre, até DIST_VISTA), 'near' (modelos detalhados, só perto), 'far' (versão leve, só longe), 'det' (pequenos detalhes)
const chunksLod = { all: [], near: [], far: [], det: [], gd: [], gr: [] };
async function scatterChunks(raiz, planoPorUrl, tipo) {
  const chunks = new Map();
  await Promise.all(
    Object.entries(planoPorUrl).map(async ([url, items]) => {
      const src = await load(url);
      src.updateMatrixWorld(true);
      const meshes = [];
      src.traverse((c) => c.isMesh && meshes.push(c));
      if (!meshes.length) return;
      const porChunk = new Map();
      for (const it of items) {
        const k = Math.floor(it.x / CHUNK) + ',' + Math.floor(it.z / CHUNK);
        if (!porChunk.has(k)) porChunk.set(k, []);
        porChunk.get(k).push(it);
      }
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      const p = new THREE.Vector3(), sc = new THREE.Vector3();
      for (const [k, its] of porChunk) {
        let grp = chunks.get(k);
        if (!grp) {
          grp = new THREE.Group();
          const [a, b] = k.split(',').map(Number);
          grp.userData.cx = (a + 0.5) * CHUNK;
          grp.userData.cz = (b + 0.5) * CHUNK;
          chunks.set(k, grp);
        }
        for (const mesh of meshes) {
          const im = new THREE.InstancedMesh(mesh.geometry, mesh.material, its.length);
          its.forEach((it, i) => {
            q.setFromEuler(e.set(0, it.ry, 0));
            p.set(it.x, it.y, it.z);
            sc.setScalar(it.s);
            m4.compose(p, q, sc).multiply(mesh.matrixWorld);
            im.setMatrixAt(i, m4);
          });
          im.castShadow = tipo !== 'det';
          im.receiveShadow = true;
          if (im.computeBoundingSphere) im.computeBoundingSphere();
          grp.add(im);
        }
      }
    })
  );
  for (const grp of chunks.values()) {
    raiz.add(grp);
    chunksLod[tipo].push(grp);
  }
}

const safe = (nome, fn) => fn().catch((e) => console.warn(`[arena] "${nome}" falhou:`, e));

// ===================== TERRENO, ÁGUA, CÉU, LUZ =====================
const COR = {
  relva1: new THREE.Color(S.relva1),
  relva2: new THREE.Color(S.relva2),
  areia: new THREE.Color(S.areia),
  fundo: new THREE.Color(S.fundo),
  rocha: new THREE.Color(S.rocha),
  rochaClara: new THREE.Color(S.rochaClara),
  neve: new THREE.Color(S.neve),
  lama: new THREE.Color(S.lama),
};

// ---------- texturas de detalhe do chão (desenhadas por código; podem ser trocadas por fotos depois) ----------
function ruidoPeriodico(r, periodo) {
  const tab = new Float32Array(periodo * periodo).map(() => r());
  return (u, v) => {
    const x = u * periodo, y = v * periodo;
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const i0 = ix % periodo, i1 = (ix + 1) % periodo, j0 = iy % periodo, j1 = (iy + 1) % periodo;
    const a = tab[j0 * periodo + i0], b = tab[j0 * periodo + i1], c = tab[j1 * periodo + i0], d = tab[j1 * periodo + i1];
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
}
function gerarTexturas() {
  const r = rng(SEED + 11), N = 512;
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const fazer = (pix, desenhar) => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = N;
    const cx = cv.getContext('2d');
    const img = cx.createImageData(N, N);
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const v = Math.round(clamp(pix(x / N, y / N)) * 255), k = (y * N + x) * 4;
        img.data[k] = img.data[k + 1] = img.data[k + 2] = v;
        img.data[k + 3] = 255;
      }
    }
    cx.putImageData(img, 0, 0);
    if (desenhar) desenhar(cx);
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    return t;
  };
  const n1 = ruidoPeriodico(r, 8), n2 = ruidoPeriodico(r, 24), n3 = ruidoPeriodico(r, 64), n4 = ruidoPeriodico(r, 160), n5 = ruidoPeriodico(r, 6);
  const fbm3 = (u, v) => n1(u, v) * 0.45 + n2(u, v) * 0.35 + n3(u, v) * 0.2;
  const grama = fazer(
    (u, v) => 0.5 + (fbm3(u, v) - 0.5) * 0.9,
    (cx) => {
      for (let i = 0; i < 5200; i++) {
        const x = r() * N, y = r() * N, ang = -Math.PI / 2 + (r() - 0.5) * 1.1, len = 5 + r() * 10;
        const g = Math.floor(60 + r() * 150);
        cx.strokeStyle = `rgba(${g},${g},${g},0.5)`;
        cx.lineWidth = 1 + r();
        for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) {
          cx.beginPath();
          cx.moveTo(x + dx, y + dy);
          cx.lineTo(x + dx + Math.cos(ang) * len, y + dy + Math.sin(ang) * len);
          cx.stroke();
        }
      }
    }
  );
  // rocha em blocos: cada célula é um bloco de pedra com tom próprio, separados por fendas
  const NC = 9;
  const pts = Array.from({ length: NC * NC }, () => [r(), r(), r()]);
  const worley = (u, v) => {
    const x = u * NC, y = v * NC, ix = Math.floor(x), iy = Math.floor(y);
    let f1 = 9, f2 = 9, id = 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const cx = ix + dx, cy = iy + dy, p = pts[((cy + NC) % NC) * NC + ((cx + NC) % NC)];
        const d = Math.hypot(cx + p[0] - x, cy + p[1] - y);
        if (d < f1) { f2 = f1; f1 = d; id = p[2]; } else if (d < f2) f2 = d;
      }
    }
    return [f1, f2, id];
  };
  const rocha = fazer((u, v) => {
    const [f1, f2, id] = worley(u, v);
    const aresta = f2 - f1;
    const rachas = aresta < 0.12 ? 0.5 * (1 - aresta / 0.12) : 0;
    return 0.52 + (id - 0.5) * 0.3 + (fbm3(u, v) - 0.5) * 0.35 + (n4(u, v) - 0.5) * 0.18 - rachas;
  });
  const areia = fazer((u, v) => 0.5 + (n3(u, v) - 0.5) * 0.5 + (n4(u, v) - 0.5) * 0.3 + 0.1 * Math.sin(v * Math.PI * 2 * 24 + n2(u, v) * 7));
  const lama = fazer((u, v) => 0.5 + (n2(u, v) - 0.5) * 1.1 + (n4(u, v) - 0.5) * 0.5);
  return { grama, rocha, areia, lama };
}

function materialTerreno() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  if (!S.det.terreno) return m;
  const T = gerarTexturas();
  const forca = Number(S.det.terreno).toFixed(3);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.tG = { value: T.grama };
    sh.uniforms.tR = { value: T.rocha };
    sh.uniforms.tA = { value: T.areia };
    sh.uniforms.tL = { value: T.lama };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 pesos;\nvarying vec4 vPesos;\nvarying vec3 vPos;\nvarying vec3 vNrm;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPesos = pesos;\nvPos = position;\nvNrm = normal;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D tG;\nuniform sampler2D tR;\nuniform sampler2D tA;\nuniform sampler2D tL;\nvarying vec4 vPesos;\nvarying vec3 vPos;\nvarying vec3 vNrm;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        {
          vec2 xz = vPos.xz;
          vec3 dG = texture2D(tG, xz * 0.35).rgb * texture2D(tG, xz * 0.037 + vec2(0.31, 0.17)).rgb * 4.0;
          vec3 bn = pow(abs(normalize(vNrm)), vec3(4.0));
          bn /= (bn.x + bn.y + bn.z + 0.0001);
          vec3 rx = texture2D(tR, vPos.zy * 0.2).rgb;
          vec3 ry = texture2D(tR, vPos.xz * 0.2).rgb;
          vec3 rz = texture2D(tR, vPos.xy * 0.2).rgb;
          vec3 dR = (rx * bn.x + ry * bn.y + rz * bn.z) * texture2D(tR, xz * 0.028 + vec2(0.11, 0.53)).rgb * 4.0;
          vec3 dA = texture2D(tA, xz * 0.5).rgb * texture2D(tA, xz * 0.05 + vec2(0.7, 0.2)).rgb * 4.0;
          vec3 dL = texture2D(tL, xz * 0.3).rgb * texture2D(tL, xz * 0.04 + vec2(0.4, 0.8)).rgb * 4.0;
          vec3 det = vPesos.x * dG + vPesos.y * dR + vPesos.z * dA + vPesos.w * dL;
          diffuseColor.rgb *= clamp(mix(vec3(1.0), det, ${forca}), 0.3, 1.8);
        }`
      );
  };
  m.customProgramCacheKey = () => 'terreno-detalhe-' + forca;
  return m;
}

let TERR = null;
function pesoGrama(x, z) {
  if (!TERR) return 0;
  const fx = (x + TERR.half) / TERR.passo, fz = (z + TERR.half) / TERR.passo;
  const ix = Math.floor(fx), iz = Math.floor(fz);
  if (ix < 0 || iz < 0 || ix >= TERR.N || iz >= TERR.N) return 0;
  const tx = fx - ix, tz = fz - iz, W = TERR.W, p = TERR.pes;
  const a = p[(iz * W + ix) * 4], b = p[(iz * W + ix + 1) * 4], c = p[((iz + 1) * W + ix) * 4], d = p[((iz + 1) * W + ix + 1) * 4];
  return a * (1 - tx) * (1 - tz) + b * tx * (1 - tz) + c * (1 - tx) * tz + d * tx * tz;
}

function criarTerreno() {
  const TAM = 700, N = 300;
  const half = TAM / 2, passo = TAM / N, W = N + 1;
  const pos = new Float32Array(W * W * 3), cor = new Float32Array(W * W * 3), pes = new Float32Array(W * W * 4), H = new Float32Array(W * W);
  for (let iz = 0; iz < W; iz++) {
    for (let ix = 0; ix < W; ix++) {
      const i = iz * W + ix, x = -half + ix * passo, z = -half + iz * passo;
      H[i] = alturaTerreno(x, z);
      pos[i * 3] = x; pos[i * 3 + 1] = H[i]; pos[i * 3 + 2] = z;
    }
  }
  const c = new THREE.Color();
  for (let iz = 0; iz < W; iz++) {
    for (let ix = 0; ix < W; ix++) {
      const i = iz * W + ix, x = pos[i * 3], z = pos[i * 3 + 2], h = H[i];
      const hx0 = H[iz * W + Math.max(ix - 1, 0)], hx1 = H[iz * W + Math.min(ix + 1, N)];
      const hz0 = H[Math.max(iz - 1, 0) * W + ix], hz1 = H[Math.min(iz + 1, N) * W + ix];
      const decl = Math.hypot(hx1 - hx0, hz1 - hz0) / (2 * passo);
      c.copy(COR.relva1).lerp(COR.relva2, vnoise(x * 0.05, z * 0.05));
      const lama = Math.hypot(x - PANTANO.x, z - PANTANO.z) < PANTANO.r && h < 1.3 ? 0.85 * (1 - sm(0.6, 1.3, h)) + 0.15 : 0;
      if (lama) c.lerp(COR.lama, lama);
      const areia = 1 - sm(0.15, 0.75, h);
      c.lerp(COR.areia, areia); // areia junto à água
      c.lerp(COR.fundo, sm(-0.1, -0.9, h)); // fundo do rio e do mar
      const rocha = Math.max(sm(0.55, 1.0, decl), sm(12, 18, h) * 0.8);
      c.lerp(COR.rocha, sm(0.55, 1.0, decl)); // penhascos
      c.lerp(COR.rochaClara, sm(12, 18, h) * 0.8);
      c.lerp(COR.neve, sm(21, 24, h));
      cor[i * 3] = c.r; cor[i * 3 + 1] = c.g; cor[i * 3 + 2] = c.b;
      // pesos de cada textura de detalhe: relva, rocha, areia, lama
      let wR = rocha, wA = (1 - wR) * areia, wL = (1 - wR) * (1 - areia) * lama;
      let wG = Math.max(0, 1 - wR - wA - wL);
      const soma = wG + wR + wA + wL || 1;
      pes[i * 4] = wG / soma; pes[i * 4 + 1] = wR / soma; pes[i * 4 + 2] = wA / soma; pes[i * 4 + 3] = wL / soma;
    }
  }
  const idx = new Uint32Array(N * N * 6);
  let k = 0;
  for (let iz = 0; iz < N; iz++) {
    for (let ix = 0; ix < N; ix++) {
      const a = iz * W + ix, b = a + 1, cc = a + W, d = cc + 1;
      idx[k++] = a; idx[k++] = cc; idx[k++] = b;
      idx[k++] = b; idx[k++] = cc; idx[k++] = d;
    }
  }
  TERR = { pes, N, W, half, passo };
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(cor, 3));
  geo.setAttribute('pesos', new THREE.BufferAttribute(pes, 4));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, materialTerreno());
  m.receiveShadow = true;
  m.castShadow = false;
  m.frustumCulled = false;
  return m;
}

function criarAgua() {
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(1500, 64),
    new THREE.MeshStandardMaterial({ color: S.agua, transparent: true, opacity: S.aguaOp, roughness: 0.25, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = NIVEL_MAR;
  m.renderOrder = 1;
  m.receiveShadow = true;
  return m;
}

function texturaCeu() {
  const c = document.createElement('canvas');
  c.width = 2; c.height = 256;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, S.ceu[0]);
  g.addColorStop(0.55, S.ceu[1]);
  g.addColorStop(1, S.ceu[2]);
  x.fillStyle = g;
  x.fillRect(0, 0, 2, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// céu com nuvens pintadas, numa cúpula que acompanha a câmara
function criarCeuAnime() {
  const W = 2048, H = 1024;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const x = cv.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, S.ceu[0]);
  g.addColorStop(0.3, S.ceu[0]);
  g.addColorStop(0.46, S.ceu[1]);
  g.addColorStop(0.5, S.ceu[2]);
  g.addColorStop(1, S.ceu[2]);
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
  const r = rng(SEED + 31);
  const bola = (px, py, rad, alfa, cor) => {
    for (const dx of [-W, 0, W]) {
      const gr = x.createRadialGradient(px + dx, py, 0, px + dx, py, rad);
      gr.addColorStop(0, `rgba(${cor},${alfa})`);
      gr.addColorStop(0.6, `rgba(${cor},${alfa * 0.55})`);
      gr.addColorStop(1, `rgba(${cor},0)`);
      x.fillStyle = gr;
      x.beginPath();
      x.arc(px + dx, py, rad, 0, Math.PI * 2);
      x.fill();
    }
  };
  for (let i = 0; i < 46; i++) {
    const cx = r() * W, cy = H * (0.2 + r() * 0.26), larg = 160 + r() * 360;
    const n = 7 + Math.floor(r() * 8);
    for (let k = 0; k < n; k++) bola(cx + (r() - 0.5) * larg, cy + (r() - 0.35) * larg * 0.16, 36 + r() * 70, 0.5, '168,196,228'); // sombra azulada em baixo
    for (let k = 0; k < n; k++) bola(cx + (r() - 0.5) * larg, cy + (r() - 0.6) * larg * 0.16, 34 + r() * 66, 0.85, '255,255,255'); // topo branco
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(700, 40, 20),
    new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false })
  );
  m.frustumCulled = false;
  m.renderOrder = -1;
  return m;
}

function ajustarLuzes(scene, sun) {
  scene.traverse((o) => {
    if (o.isHemisphereLight) {
      o.color.set(S.hemi[0]); o.groundColor.set(S.hemi[1]); o.intensity = S.hemi[2];
    } else if (o.isDirectionalLight && o !== sun) {
      o.intensity = 0.25;
    }
  });
  if (sun) {
    sun.color.set(S.sol[0]);
    sun.intensity = S.sol[1];
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.06;
  }
}

// ===================== ESTRADAS E PONTES =====================
const MAT_CAMINHO = new THREE.MeshStandardMaterial({ color: S.caminho, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
injetar(MAT_CAMINHO, { amp: S.det.caminho, esc: ESCALAS.caminho });
function fita(g, amostras, w) {
  const n = amostras.length;
  const pos = new Float32Array(n * 2 * 3), idx = [];
  for (let i = 0; i < n; i++) {
    const a = amostras[Math.max(i - 1, 0)], b = amostras[Math.min(i + 1, n - 1)];
    let tx = b[0] - a[0], tz = b[1] - a[1];
    const l = Math.hypot(tx, tz) || 1;
    tx /= l; tz /= l;
    const nx = -tz, nz = tx, [x, z] = amostras[i];
    for (const lado of [-1, 1]) {
      const px = x + nx * (w / 2) * lado, pz = z + nz * (w / 2) * lado;
      const j = (i * 2 + (lado < 0 ? 0 : 1)) * 3;
      pos[j] = px; pos[j + 1] = alturaTerreno(px, pz) + 0.12; pos[j + 2] = pz;
    }
    if (i < n - 1) {
      const a0 = i * 2, a1 = a0 + 1, b0 = a0 + 2, b1 = a0 + 3;
      idx.push(a0, b0, a1, a1, b0, b1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, MAT_CAMINHO);
  m.receiveShadow = true;
  m.frustumCulled = false;
  g.add(m);
}

// 4 pontes de madeira onde as estradas principais cruzam o rio (N, S, E, W)
async function pontes(g) {
  const jobs = [];
  for (const th of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const R = Rrio(th), ux = Math.cos(th), uz = Math.sin(th);
    const y = (alturaTerreno(ux * (R - 12), uz * (R - 12)) + alturaTerreno(ux * (R + 12), uz * (R + 12))) / 2;
    const horiz = Math.abs(ux) > 0.5; // este/oeste: a ponte anda ao longo de x
    for (const d of [-8, -4, 0, 4, 8]) {
      const px = ux * (R + d) * (horiz ? 1 : 0), pz = uz * (R + d) * (horiz ? 0 : 1);
      jobs.push(put(g, `${DUN}floor_wood_large.gltf`, px, y, pz, horiz ? { sz: 0.9, cast: false } : { sx: 0.9, cast: false }));
    }
    const c0 = R - 10, c1 = R + 10;
    if (horiz) {
      const a = ux * c0, b = ux * c1;
      colisores.push({ tipo: 'caixa', x0: Math.min(a, b), x1: Math.max(a, b), z0: -1.8, z1: 1.8, top: y + 0.06 });
    } else {
      const a = uz * c0, b = uz * c1;
      colisores.push({ tipo: 'caixa', x0: -1.8, x1: 1.8, z0: Math.min(a, b), z1: Math.max(a, b), top: y + 0.06 });
    }
  }
  await Promise.all(jobs);
}

// ===================== AJUDAS PARA CONSTRUIR ZONAS (coordenadas locais ao centro da zona) =====================
const BLOCO = `${DUN}floor_foundation_allsides.gltf`; // bloco de pedra 2,2 x 2,2 x 2
const zonaO = (g, k) => ({ g, cx: ZONAS[k].x, cz: ZONAS[k].z, Y: ZONAS[k].h, jobs: [] });
const P = (o, url, x, y, z, op) => o.jobs.push(put(o.g, url, o.cx + x, o.Y + y, o.cz + z, op));
// ---- BAÚS: true = aparecem baús no mapa, false = nenhum ----
const BAUS = false; // baus-menos
const Pbau = (o, url, x, y, z, op) => { if (BAUS) P(o, url, x, y, z, op); };

function blocoZ(o, x, z, w, d, h) {
  P(o, BLOCO, x, 0, z, { sx: w / 2.2, sz: d / 2.2, sy: h / 2 });
  colisores.push({ tipo: 'caixa', x0: o.cx + x - w / 2, x1: o.cx + x + w / 2, z0: o.cz + z - d / 2, z1: o.cz + z + d / 2, top: o.Y + h });
}

// fila de paredes entre dois pontos (só na horizontal ou na vertical); esc = tamanho das peças (1 = normal)
function muralhaZ(o, r, x1, z1, x2, z2, { h = 4, esp = 1, esc = 1, pecas = ['wall'] } = {}) {
  const len = Math.hypot(x2 - x1, z2 - z1);
  const n = Math.max(1, Math.round(len / (4 * esc)));
  const seg = len / n, dx = (x2 - x1) / len, dz = (z2 - z1) / len, ry = Math.atan2(-dz, dx);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) * seg;
    const nome = pecas[Math.floor(r() * pecas.length)];
    P(o, `${DUN}${nome}.gltf`, x1 + dx * t, 0, z1 + dz * t, { ry, sx: seg / 4, sy: h / 4, sz: esp, solid: 'box' });
  }
}

function candeeiroZ(o, x, z) {
  P(o, `${DUN}pillar.gltf`, x, 0, z, { sx: 0.32, sz: 0.32, sy: 1.1, solid: 'cil', r: 0.35 });
  P(o, `${DUN}torch_lit.gltf`, x, 4.8, z, { s: 2.2, cast: false });
}

// casas e torres do Hexagon na cor pedida; se essa pasta não existir, usa a azul
function edif(o, nome, cor, x, z, op = {}) {
  o.jobs.push(
    (async () => {
      let url = `${HEXED}${cor}/building_${nome}_${cor}.gltf`;
      if ((await bounds(url)).isEmpty()) url = `${HEXED}blue/building_${nome}_blue.gltf`;
      return put(o.g, url, o.cx + x, o.Y, o.cz + z, { solid: 'box', ...op });
    })()
  );
}
const prop = (o, nome, x, z, op = {}) => P(o, `${HEXP}${nome}.gltf`, x, 0, z, { solid: 'box', ...op });

const PEQUENAS = ['floor_tile_small', 'floor_tile_small', 'floor_tile_small_broken_A', 'floor_tile_small_broken_B', 'floor_tile_small_weeds_A', 'floor_tile_small_weeds_B', 'floor_dirt_small_C', 'floor_dirt_small_D'];
async function pisosZ(o, cells, r, pequenas = 0.35) {
  const por = {};
  const add = (n, x, z, ry) => (por[n] ||= []).push({ x: o.cx + x, y: o.Y, z: o.cz + z, ry, s: 1 });
  for (const c of cells) {
    if (!c.grande && r() < pequenas) {
      for (const dx of [-1, 1]) for (const dz of [-1, 1]) add(PEQUENAS[Math.floor(r() * PEQUENAS.length)], c.x + dx, c.z + dz, Math.floor(r() * 4) * (Math.PI / 2));
    } else add('floor_tile_large', c.x, c.z, 0);
  }
  const gs = await Promise.all(Object.entries(por).map(([n, it]) => scatter(`${DUN}${n}.gltf`, it)));
  gs.forEach((x) => o.g.add(x));
}

// ===================== ZONAS =====================
async function zonaRuinas(g) { // centro-duelo
  const o = zonaO(g, 'ruinas'), r = rng(SEED + 1);

  // chão redondo de pedra (células de 4x4; só as que ficam dentro do círculo)
  const cells = [];
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
    if (Math.hypot(i * 4, j * 4) <= 12.1) cells.push({ x: i * 4, z: j * 4, grande: i === 0 && j === 0 });
  }
  o.jobs.push(pisosZ(o, cells, r, 0.55));

  // anel de 12 pilares (altos e partidos, alternados); as 4 saídas ficam livres para os caminhos
  const RAIO_ANEL = 13;
  const alturas = [4, 2.2, 4, 1.4, 4, 2.6, 4, 1.2, 4, 2.0, 4, 1.6];
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2 + Math.PI / 12;
    P(o, `${DUN}pillar.gltf`, Math.cos(a) * RAIO_ANEL, 0, Math.sin(a) * RAIO_ANEL, { sy: alturas[k] / 4, solid: 'cil', r: 0.75 });
  }

  // 4 pilares baixos dentro do círculo (abrigo e degrau para saltar)
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2;
    P(o, `${DUN}pillar.gltf`, Math.cos(a) * 6.5, 0, Math.sin(a) * 6.5, { sy: 0.3, solid: 'cil', r: 0.75 });
  }

  // 4 tochas a iluminar o círculo
  for (const [x, z] of [[6, 6], [-6, 6], [6, -6], [-6, -6]]) candeeiroZ(o, x, z);

  // muros caídos à volta, fora do anel
  const p = ['wall', 'wall_cracked'];
  muralhaZ(o, r, -19, -12, -19, -5, { h: 2.8, pecas: p });
  muralhaZ(o, r, 19, -12, 19, -5, { h: 2.2, pecas: p });
  muralhaZ(o, r, -12, -19, -5, -19, { h: 2.6, pecas: p });
  muralhaZ(o, r, 5, -19, 12, -19, { h: 1.8, pecas: p });
  muralhaZ(o, r, -19, 6, -19, 11, { h: 1.4, pecas: p });
  muralhaZ(o, r, 19, 6, 19, 11, { h: 3.0, pecas: p });
  for (const [x, z] of [[-10, 17], [10, 17], [11, -16], [-11, -17]]) Pbau(o, `${DUN}trunk_large_A.gltf`, x, 0, z, { ry: Math.floor(r() * 4) * (Math.PI / 2), solid: 'box' });
  await Promise.all(o.jobs);
}

async function zonaPlataformas(g) {
  const o = zonaO(g, 'plataformas'), r = rng(SEED + 2);
  return; // plataformas tiradas
  blocoZ(o, -7, 8, 6, 6, 1.0);
  blocoZ(o, -1, 8, 5, 5, 2.0);
  blocoZ(o, 5, 8, 5, 5, 3.2);
  blocoZ(o, -3, -8, 8, 4, 1.4);
  blocoZ(o, 6, -8, 4, 4, 2.6);
  muralhaZ(o, r, -8, -11, -8, -5, { h: 2.4 });
  for (const [x, z] of [[1, 3.5], [-5, -4], [3, -3.8]]) Pbau(o, `${DUN}trunk_large_A.gltf`, x, 0, z, { ry: Math.floor(r() * 4) * (Math.PI / 2), solid: 'box' });
  for (const [x, y, z] of [[5, 3.2, 6], [5, 3.2, 10], [6, 2.6, -6], [6, 2.6, -10]]) P(o, `${DUN}torch_lit.gltf`, x, y + 0.4, z, { s: 1.6, cast: false });
  await Promise.all(o.jobs);
}

async function zonaAldeiaHex(g) {
  const o = zonaO(g, 'aldeia'), r = rng(SEED + 3);
  const cells = [];
  for (let ix = -12; ix <= 12; ix += 4) for (let iz = -12; iz <= 12; iz += 4) if (Math.hypot(ix, iz) <= 13) cells.push({ x: ix, z: iz });
  o.jobs.push(pisosZ(o, cells, r, 0.25));
  edif(o, 'well', 'blue', 0, 0, { w: 4.5, solid: 'cil', r: 2 });
  // casas grandes (largura em unidades do jogo), viradas para a praça
  const casa = (ox, oz, nome, cor, w) => {
    const ang = Math.round(Math.atan2(-ox, -oz) / (Math.PI / 2)) * (Math.PI / 2) + FRENTE_HEX;
    edif(o, nome, cor, ox, oz, { ry: ang, w });
  };
  casa(-26, -10, 'home_A', 'red', 9);
  casa(26, -10, 'home_B', 'green', 9);
  casa(-28, 12, 'tavern', 'yellow', 11);
  casa(28, 12, 'market', 'blue', 13);
  casa(-12, 26, 'blacksmith', 'red', 9);
  casa(12, 26, 'home_A', 'yellow', 9);
  casa(-24, -30, 'church', 'blue', 11);
  casa(26, -30, 'windmill', 'green', 9);
  for (const [x, z] of [[-7, 6], [7, 6]]) P(o, `${DUN}table_long.gltf`, x, 0, z, { ry: Math.PI / 2, s: 1.5, solid: 'box' });
  for (const [x, z] of [[-4, -8], [6, -9], [-11, 4], [11, 4]]) P(o, `${DUN}keg.gltf`, x, 0, z, { s: 0.9, solid: 'cil', r: 0.8 });
  for (const sx of [-11, 11]) for (const sz of [-11, 11]) candeeiroZ(o, sx, sz);
  await Promise.all(o.jobs);
}

async function zonaCasteloHex(g) {
  const o = zonaO(g, 'castelo'), r = rng(SEED + 4);
  const op = { h: 8, esp: 2, esc: 2, pecas: ['wall', 'wall', 'wall_cracked', 'wall_window_closed'] };
  const cells = [];
  for (let ix = -28; ix <= 28; ix += 4) for (let iz = -20; iz <= 20; iz += 4) cells.push({ x: ix, z: iz, grande: true });
  o.jobs.push(pisosZ(o, cells, r, 0));
  muralhaZ(o, r, -32, -24, 32, -24, op);
  muralhaZ(o, r, -32, 24, -6, 24, op); // o portão (12 de largura) fica a sul, entre as duas torres
  muralhaZ(o, r, 6, 24, 32, 24, op);
  muralhaZ(o, r, -32, -24, -32, 24, op);
  muralhaZ(o, r, 32, -24, 32, 24, op);
  for (const sx of [-32, 32]) for (const sz of [-24, 24]) edif(o, 'tower_A', 'blue', sx, sz, { w: 9, ry: FRENTE_HEX, solid: 'cil', r: 4.2 });
  for (const sx of [-9.5, 9.5]) edif(o, 'tower_B', 'blue', sx, 24, { w: 7, ry: FRENTE_HEX });
  edif(o, 'castle', 'blue', 0, -11, { w: 17, ry: FRENTE_HEX });
  edif(o, 'barracks', 'red', -21, 4, { w: 13, ry: FRENTE_HEX });
  edif(o, 'archeryrange', 'green', 21, 4, { w: 13, ry: FRENTE_HEX });
  for (const sx of [-19, 19]) edif(o, 'tower_catapult', 'blue', sx, -19, { w: 9, ry: FRENTE_HEX });
  for (const [x, z] of [[-12, 12], [12, 14], [14, -4], [-14, -2]]) Pbau(o, `${DUN}trunk_large_A.gltf`, x, 0, z, { ry: Math.floor(r() * 4) * (Math.PI / 2), s: 1.4, solid: 'box' });
  candeeiroZ(o, -5, 30);
  candeeiroZ(o, 5, 30);
  await Promise.all(o.jobs);
}

async function zonaMasmorra(g) {
  const o = zonaO(g, 'masmorra'), r = rng(SEED + 6);
  const cols = 10, rows = 10, cel = 4;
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
    if (!viz.length) { pilha.pop(); continue; }
    const [nr, nc, d] = viz[Math.floor(r() * viz.length)];
    if (d === 'n') hor[rr][cc] = false;
    if (d === 's') hor[rr + 1][cc] = false;
    if (d === 'o') ver[rr][cc] = false;
    if (d === 'e') ver[rr][cc + 1] = false;
    vis[nr][nc] = true;
    pilha.push([nr, nc]);
  }
  hor[rows][meio] = false; // entrada a sul
  for (let k = 0; k < 14; k++) hor[1 + Math.floor(r() * (rows - 1))][Math.floor(r() * cols)] = false; // atalhos
  const x0 = -(cols * cel) / 2, z0 = -(rows * cel) / 2;
  const cells = [];
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) cells.push({ x: x0 + (j + 0.5) * cel, z: z0 + (i + 0.5) * cel, grande: true });
  o.jobs.push(pisosZ(o, cells, r, 0));
  const pw = ['wall', 'wall', 'wall', 'wall_cracked', 'wall_window_closed'];
  const parede = (x, z, ry) => P(o, `${DUN}${pw[Math.floor(r() * pw.length)]}.gltf`, x, 0, z, { ry, solid: 'box' });
  for (let i = 0; i <= rows; i++) for (let j = 0; j < cols; j++) if (hor[i][j]) parede(x0 + (j + 0.5) * cel, z0 + i * cel, 0);
  for (let i = 0; i < rows; i++) for (let j = 0; j <= cols; j++) if (ver[i][j]) parede(x0 + j * cel, z0 + (i + 0.5) * cel, Math.PI / 2);
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) {
    const toca = (j > 0 && hor[i][j - 1]) || (j < cols && hor[i][j]) || (i > 0 && ver[i - 1][j]) || (i < rows && ver[i][j]);
    if (toca) P(o, `${DUN}pillar.gltf`, x0 + j * cel, 0, z0 + i * cel, { sx: 0.65, sz: 0.65 });
  }
  Pbau(o, `${DUN}trunk_large_A.gltf`, x0 + cel / 2, 0, z0 + cel / 2, { solid: 'box' });
  P(o, `${DUN}key.gltf`, x0 + cel / 2, 1.25, z0 + cel / 2, { s: 1.5, cast: false });
  P(o, `${DUN}torch_lit.gltf`, x0 + (meio - 0.5) * cel + 0.3, 0.4, z0 + rows * cel + 1.2, { s: 1.6, cast: false });
  P(o, `${DUN}torch_lit.gltf`, x0 + (meio + 1.5) * cel - 0.3, 0.4, z0 + rows * cel + 1.2, { s: 1.6, cast: false });
  await Promise.all(o.jobs);
}

async function zonaAcampamentoHex(g) {
  const o = zonaO(g, 'acampamento');
  for (const [x, z, ry] of [[-11, -8, 0.3], [-3, -11, 0.1], [5, -11, -0.1], [12, -8, -0.3]]) prop(o, 'tent', x, z, { ry, h: 4.6 });
  for (const z of [-7, 0, 7]) prop(o, 'target', 13, z, { ry: -Math.PI / 2, h: 3.2, solid: 'cil' });
  for (const z of [3, 8]) prop(o, 'weaponrack', -10, z, { h: 2.8 });
  prop(o, 'barrel', -5, 7, { h: 1.6, solid: 'cil' });
  prop(o, 'crate_A_big', -2.5, 8.5, { h: 1.8 });
  prop(o, 'crate_B_small', -4, 10, { h: 1.2 });
  prop(o, 'wheelbarrow', 2.5, 7.5, { h: 1.7 });
  prop(o, 'sack', 4.5, 8.5, { h: 1.2, solid: 'cil' });
  prop(o, 'flag_blue', -14, 0, { h: 6.5, solid: 'cil' });
  prop(o, 'flag_red', 15, -13, { h: 6.5, solid: 'cil' });
  P(o, `${DUN}torch_lit.gltf`, 0, 0, 0, { s: 3, cast: false });
  for (const [x, z] of [[-3, 0], [3, 0], [0, 3], [0, -3]]) P(o, `${DUN}stool.gltf`, x, 0, z, { s: 1.4, solid: 'cil', r: 0.65 });
  await Promise.all(o.jobs);
}

// ===================== ZONAS COM O STYLIZED MEDIEVAL TOWN (modelos em /models/town) =====================
const T = (n) => `${TOWN}${n}.gltf`;
const tp = (o, nome, x, z, op = {}) => P(o, T(nome), x, 0, z, { solid: 'box', ...op });
// vira a peça para o centro da zona (de 90 em 90 graus); a frente destes modelos é +Z
const casaT = (o, nome, x, z, op = {}) => {
  const ang = Math.round(Math.atan2(-x, -z) / (Math.PI / 2)) * (Math.PI / 2);
  P(o, T(nome), x, 0, z, { ry: ang, solid: 'box', ...op });
};
const ladoT = (o, nome, x, z, ang, op = {}) => P(o, T(nome), x, 0, z, { ry: ang, solid: 'box', ...op });

async function pisoCalcada(o, cells, r) {
  const itens = cells.map((c) => ({ x: o.cx + c.x, y: o.Y - 0.12, z: o.cz + c.z, ry: Math.floor(r() * 4) * (Math.PI / 2), s: 1 }));
  o.g.add(await scatter(T('Road_Tile'), itens, { cast: false }));
  // base de pedra escura por baixo, para a relva não aparecer entre as pedras
  const geo = new THREE.PlaneGeometry(4.2, 4.2);
  geo.rotateX(-Math.PI / 2);
  const base = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: 0x6e717a }), itens.length);
  const m = new THREE.Matrix4();
  itens.forEach((it, i) => base.setMatrixAt(i, m.makeTranslation(it.x, o.Y + 0.03, it.z)));
  base.receiveShadow = true;
  o.g.add(base);
}

async function zonaAldeiaT(g) {
  const o = zonaO(g, 'aldeia'), r = rng(SEED + 3);
  const cells = [];
  for (let ix = -12; ix <= 12; ix += 4) for (let iz = -12; iz <= 12; iz += 4) if (Math.hypot(ix, iz) <= 14) cells.push({ x: ix, z: iz });
  o.jobs.push(pisoCalcada(o, cells, r));
  tp(o, 'Fountain', 0, 0, { solid: 'cil', r: 3 });
  // as estradas entram pela praça a norte e a sul (x = 0): os edifícios ficam dos lados
  casaT(o, 'Town_Hall', -14, -31);
  casaT(o, 'Chapel', 14, -33);
  casaT(o, 'Tavern', -31, -5);
  casaT(o, 'Blacksmith', 31, -8);
  casaT(o, 'House_Cottage', -30, 13);
  casaT(o, 'House_Long', 32, 11);
  casaT(o, 'House_Tall', -15, 29);
  casaT(o, 'House_Town', 15, 29);
  casaT(o, 'House_Small', -28, 29);
  casaT(o, 'Stable', 29, 28);
  casaT(o, 'Windmill', 34, -30);
  casaT(o, 'Barn', -38, 26);
  casaT(o, 'Tower_Watch', 41, 12);
  casaT(o, 'Tower_Wizard', -37, -34);
  // mercado à volta da fonte
  casaT(o, 'Market_Stall', -10, -10);
  casaT(o, 'Market_Stall_Blue', 10, -10);
  casaT(o, 'Market_Tent', -11, 10);
  casaT(o, 'Market_Table', 10, 10);
  casaT(o, 'Market_Table', 6, -4);
  casaT(o, 'Notice_Board', -6, -13);
  tp(o, 'Flower_Bed', -8, 0, { solid: 'cil', r: 1.4 });
  tp(o, 'Flower_Bed', 8, 0, { solid: 'cil', r: 1.4 });
  casaT(o, 'Bench', -6, 6);
  casaT(o, 'Bench', 6, -7);
  tp(o, 'Barrel_Stack', -14, -8);
  tp(o, 'Crate_Stack', -15, -5.5);
  tp(o, 'Sacks_Pile', 13, -11);
  tp(o, 'Haystack', -33, 38);
  tp(o, 'Cart', 36, -20);
  tp(o, 'Wagon_Covered', -22, 36, { ry: 0.3 });
  tp(o, 'Wheelbarrow', 24, -22, { ry: 0.5 });
  tp(o, 'Campfire', -23, 20, { solid: 'cil', r: 1.4 });
  tp(o, 'Training_Dummy', 24, -17, { solid: 'cil', r: 0.9 });
  tp(o, 'Training_Dummy', 27, -19, { solid: 'cil', r: 0.9 });
  for (const [x, z] of [[14.5, 0], [-14.5, 0], [4, 14.5], [-4, 14.5], [4, -14.5], [-4, -14.5]]) tp(o, 'Lamp_Post', x, z, { solid: 'cil', r: 0.4 });
  // árvores à volta da aldeia (menos nas estradas)
  for (let a = 0; a < 18; a++) {
    const ang = (a / 18) * Math.PI * 2 + r() * 0.2, d = 45 + r() * 5;
    if (Math.abs(Math.cos(ang)) < 0.22) continue; // deixa as estradas livres
    tp(o, r() < 0.5 ? 'Tree_Round' : 'Tree_Pine', Math.cos(ang) * d, Math.sin(ang) * d, { solid: 'cil', r: 0.6, ry: r() * 6.28 });
  }
  await Promise.all(o.jobs);
}

async function zonaCasteloT(g) {
  const o = zonaO(g, 'castelo'), r = rng(SEED + 4);
  const cells = [];
  for (let ix = -28; ix <= 28; ix += 4) for (let iz = -20; iz <= 20; iz += 4) cells.push({ x: ix, z: iz });
  o.jobs.push(pisoCalcada(o, cells, r));
  // muralhas de peças com 6 de comprimento (esticadas para encaixar)
  const muro = (x1, z1, x2, z2) => {
    const len = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.round(len / 6)), seg = len / n;
    const dx = (x2 - x1) / len, dz = (z2 - z1) / len, ry = Math.atan2(-dz, dx);
    for (let i = 0; i < n; i++) P(o, T('Wall_Straight'), x1 + dx * (i + 0.5) * seg, 0, z1 + dz * (i + 0.5) * seg, { ry, sx: seg / 6, solid: 'box' });
  };
  muro(-26.6, -22, 26.6, -22); // norte
  muro(-26.6, 22, -4.15, 22); // sul, esquerda do portão
  muro(4.15, 22, 26.6, 22); // sul, direita
  muro(-30, -18.6, -30, 18.6); // oeste
  muro(30, -18.6, 30, 18.6); // este
  for (const sx of [-30, 30]) for (const sz of [-22, 22]) tp(o, 'Wall_Tower', sx, sz, { solid: 'cil', r: 3.5 });
  // portão: só as torres são sólidas, a passagem fica livre
  P(o, T('Gate_Town'), 0, 0, 22, {});
  for (const lado of [-1, 1]) {
    const x0 = o.cx + (lado < 0 ? -4.15 : 1.75), x1 = o.cx + (lado < 0 ? -1.75 : 4.15);
    colisores.push({ tipo: 'caixa', x0, x1, z0: o.cz + 20.1, z1: o.cz + 23.9, top: o.Y + 11.5 });
  }
  casaT(o, 'Castle', 0, -10); // torre de menagem
  casaT(o, 'Stable', -22, -8);
  casaT(o, 'Stable', 22, -8);
  for (const [x, z] of [[-20, 6], [-16, 9], [16, 9], [20, 6]]) tp(o, 'Training_Dummy', x, z, { solid: 'cil', r: 0.9 });
  tp(o, 'Haystack', -26, 14);
  tp(o, 'Barrel_Stack', 25, 14);
  tp(o, 'Crate_Stack', 26.5, 16.5);
  tp(o, 'Cart', -24, -16, { ry: 0.4 });
  tp(o, 'Wagon_Covered', 24, -17, { ry: -0.3 });
  tp(o, 'Well', 12, 8, { solid: 'cil', r: 1.8 });
  for (const [x, z] of [[-4, 4], [4, 4], [-4, 14], [4, 14]]) tp(o, 'Lamp_Post', x, z, { solid: 'cil', r: 0.4 });
  for (const sx of [-5, 5]) tp(o, 'Lamp_Post', sx, 28, { solid: 'cil', r: 0.4 });
  await Promise.all(o.jobs);
}

async function zonaAcampamentoT(g) {
  const o = zonaO(g, 'acampamento');
  for (const [x, z] of [[-11, -9], [-1, -12], [9, -10]]) casaT(o, 'Market_Tent', x, z);
  tp(o, 'Campfire', 0, 0, { solid: 'cil', r: 1.4 });
  for (const [x, z, ry] of [[-4, 0, Math.PI / 2], [4, 0, -Math.PI / 2], [0, 4, Math.PI], [0, -4, 0]]) tp(o, 'Bench', x, z, { ry });
  for (const z of [-6, 0, 6]) tp(o, 'Training_Dummy', 13, z, { ry: -Math.PI / 2, solid: 'cil', r: 0.9 });
  tp(o, 'Barrel_Stack', -10, 7);
  tp(o, 'Crate_Stack', -8, 9);
  tp(o, 'Sacks_Pile', -12, 4);
  tp(o, 'Cart', 5, 9, { ry: 0.4 });
  tp(o, 'Wagon_Covered', -15, -2, { ry: Math.PI / 2 });
  tp(o, 'Haystack', 11, 10);
  await Promise.all(o.jobs);
}

async function zonaMina(g) {
  const o = zonaO(g, 'mina');
  edif(o, 'mine', 'blue', 0, -8, { w: 14 });
  edif(o, 'lumbermill', 'green', -17, 5, { w: 13 });
  prop(o, 'resource_stone', 8, 3, { h: 2.2 });
  prop(o, 'resource_stone', 11.5, -1, { h: 2.2 });
  prop(o, 'resource_lumber', -11, 12, { h: 2.2 });
  prop(o, 'resource_lumber', -7, 13, { h: 2.2 });
  prop(o, 'wheelbarrow', 5, 6, { h: 1.7 });
  prop(o, 'pallet', 12, 8, { h: 0.7 });
  prop(o, 'crate_A_big', 8, 9, { h: 1.8 });
  prop(o, 'barrel', 3, 11, { h: 1.6, solid: 'cil' });
  prop(o, 'ladder', -5, -3, { h: 4 });
  for (const [x, z, ry] of [[16, -8, 0], [-20, -10, Math.PI / 2]]) P(o, `${DUN}rubble_large.gltf`, x, 0, z, { ry, s: 1.3, solid: 'box' });
  await Promise.all(o.jobs);
}

// lago: cais de madeira e nenúfares (a água e a ilha vêm do terreno)
async function zonaLago(g) {
  const jobs = [];
  let costa = 34;
  for (let d = 34; d > 4; d -= 1) { if (alturaTerreno(LAGO.x - d, LAGO.z) < 0.25) { costa = d; break; } }
  for (let d = costa + 3; d > costa - 9; d -= 4) {
    const x = LAGO.x - d;
    jobs.push(put(g, `${DUN}floor_wood_large.gltf`, x, 0.32, LAGO.z, { sz: 0.6, cast: false }));
    colisores.push({ tipo: 'caixa', x0: x - 2, x1: x + 2, z0: LAGO.z - 1.2, z1: LAGO.z + 1.2, top: 0.37 });
  }
  const r = rng(SEED + 10);
  for (let t = 0, n = 0; t < 400 && n < 18; t++) {
    const a = r() * Math.PI * 2, d = 6 + r() * 15;
    const x = LAGO.x + Math.cos(a) * d, z = LAGO.z + Math.sin(a) * d;
    if (alturaTerreno(x, z) > -0.5 || (Math.abs(z - LAGO.z) < 2.6 && x < LAGO.x)) continue;
    jobs.push(put(g, `${HEXN}waterlily_${r() < 0.5 ? 'A' : 'B'}.gltf`, x, NIVEL_MAR + 0.04, z, { ry: r() * 6.28, w: 1.2 + r(), cast: false }));
    n++;
  }
  await Promise.all(jobs);
}

async function zonaPantano(g) {
  const jobs = [], r = rng(SEED + 7);
  for (let t = 0, n = 0; t < 600 && n < 30; t++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * PANTANO.r;
    const x = PANTANO.x + Math.cos(a) * d, z = PANTANO.z + Math.sin(a) * d;
    const h = alturaTerreno(x, z);
    if (h < -0.5 || h > 0.2 || pertoDeEstrada(x, z, 3)) continue;
    jobs.push(put(g, `${HEXN}waterplant_${'ABC'[Math.floor(r() * 3)]}.gltf`, x, Math.max(h, NIVEL_MAR) + 0.04, z, { ry: r() * 6.28, w: 2 + r() * 1.5, cast: false }));
    n++;
  }
  await Promise.all(jobs);
}

// montanha: bandeira no pico (o relevo vem do terreno)
async function zonaMontanha(g) {
  const x = MONTANHA.x, z = MONTANHA.z, y = alturaTerreno(x, z);
  const mastro = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 6, 8), new THREE.MeshStandardMaterial({ color: 0x6b4a2b, roughness: 1 }));
  mastro.position.set(x, y + 3, z);
  mastro.castShadow = true;
  g.add(mastro);
  const bandeira = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.3, 0.06), new THREE.MeshStandardMaterial({ color: 0xc0281e, roughness: 1 }));
  bandeira.position.set(x + 1.2, y + 5.2, z);
  bandeira.castShadow = true;
  g.add(bandeira);
  await Promise.all([
    put(g, `${DUN}torch_lit.gltf`, x - 2.5, y, z + 1.5, { s: 2.2, cast: false }),
    put(g, `${DUN}torch_lit.gltf`, x + 2.5, y, z - 1.5, { s: 2.2, cast: false }),
  ]);
}

// ===================== VEGETAÇÃO (pacote Quaternius em /models/nature + KayKit como reserva) =====================
const NAT_ARV = { pinho: ['Pine_5', 'Pine_2', 'Pine_4', 'Pine_1', 'Pine_3'], comum: ['CommonTree_5', 'CommonTree_3', 'CommonTree_4', 'CommonTree_2', 'CommonTree_1'] };
const NAT_MORTAS = ['DeadTree_2', 'DeadTree_3', 'DeadTree_4'];
const NAT_ROCHAS = ['Rock_Medium_1', 'Rock_Medium_2', 'Rock_Medium_3'];
const NAT_ARBUSTOS = ['Bush_Common', 'Bush_Common_Flowers'];
const NAT_FETOS = ['Fern_1'];
const NAT_FLORES = ['Flower_3_Group', 'Flower_4_Group'];
const NAT_COGU = ['Mushroom_Common'];
const KK_ARV = { pinho: ['Tree_3_A', 'Tree_3_C', 'Tree_4_A', 'Tree_4_C'], comum: ['Tree_1_A', 'Tree_1_C', 'Tree_2_A', 'Tree_2_C'] };
const KK_MORTAS = ['Tree_Bare_1_A', 'Tree_Bare_1_B', 'Tree_Bare_2_A', 'Tree_Bare_2_B'];
const KK_ROCHAS = ['Rock_1_A', 'Rock_1_G', 'Rock_2_B', 'Rock_2_E', 'Rock_3_B', 'Rock_3_H', 'Rock_3_L'];
const KK_ARBUSTOS = ['Bush_1_A', 'Bush_2_A', 'Bush_3_A', 'Bush_4_B', 'Bush_4_E'];
const natUrl = (n) => `${NATU}${n}.gltf`;
const VEG_COMUM = ['OakTree2_High', 'Tree1_High', 'Tree2_High', 'Tree4_High'];
const VEG_PINHO = ['Tree_Pine_B'];
const vegUrl = (n) => `${VEGU}${n}.gltf`;
const kkUrl = (n) => `${FOR}${n}_Color1.gltf`;

// pacote de rochas estilizadas: vem numa só cena com várias rochas; separo cada uma como modelo independente
async function registarPedras() {
  const cena = await load(ROCKS_URL);
  cena.updateMatrixWorld(true);
  const meshes = [];
  cena.traverse((c) => c.isMesh && meshes.push(c));
  const lista = [];
  meshes.forEach((m, i) => {
    const g = new THREE.Group();
    const c = m.clone();
    m.matrixWorld.decompose(c.position, c.quaternion, c.scale);
    g.add(c);
    g.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(g);
    if (box.isEmpty()) return;
    const ctr = box.getCenter(new THREE.Vector3());
    c.position.x -= ctr.x; // fica centrada e com a base no chão
    c.position.z -= ctr.z;
    c.position.y -= box.min.y;
    g.updateMatrixWorld(true);
    const key = `${ROCKS_URL}#${i}`;
    cache.set(key, Promise.resolve(g));
    boundsCache.delete(key);
    const idx = m.geometry && m.geometry.index;
    lista.push({ key, tris: idx ? idx.count / 3 : 300 });
  });
  return lista;
}

async function vegetacao(g) {
  const natOk = !(await bounds(natUrl('Pine_1'))).isEmpty();
  if (!natOk) console.warn('[arena] Não encontrei a pasta models/nature (pacote Quaternius): uso só as peças KayKit.');
    const vegOk = !(await bounds(vegUrl('Tree1_High'))).isEmpty();
  const pedras = await registarPedras(); // vazio se a pasta models/rocks não existir
  const pedrasTodas = pedras.map((p) => p.key);
  const pedrasGrandes = pedras.filter((p) => p.tris >= 200).map((p) => p.key);
  if (!pedras.length) console.warn('[arena] Não encontrei models/rocks/scene.gltf: uso as rochas do outro pacote.');
  const plano = gerarPlano();
  colisores.push(...plano.cols);
  const r = rng(SEED + 12);
  const pick = (a) => a[Math.floor(r() * a.length)];

  const urls = [
        ...(vegOk ? [...VEG_COMUM, ...VEG_PINHO].map(vegUrl) : []),
    ...[...NAT_ARV.pinho, ...NAT_ARV.comum, ...NAT_MORTAS, ...NAT_ROCHAS, ...NAT_ARBUSTOS, ...NAT_FETOS, ...NAT_FLORES, ...NAT_COGU].map(natUrl),
    ...[...KK_ARV.pinho, ...KK_ARV.comum, ...KK_MORTAS, ...KK_ROCHAS, ...KK_ARBUSTOS].map(kkUrl),
    ...pedrasTodas,
  ];
  const B = {};
  await Promise.all(urls.map(async (u) => (B[u] = await bounds(u))));
  const alt = (u) => B[u].max.y || 1;
  const larg = (u) => {
    const t = B[u].getSize(new THREE.Vector3());
    return Math.max(t.x, t.z) || 1;
  };
  const perto = {}, longe = {}, tudo = {}, det = {};
  const add = (obj, u, it, s, y = it.y) => {
    (obj[u] ||= []).push({ x: it.x, y, z: it.z, s, ry: it.ry });
  };

    for (const a of plano.arvores) {
    const nn = natUrl(pick(a.pinho ? NAT_ARV.pinho : NAT_ARV.comum));
    const kk = kkUrl(pick(a.pinho ? KK_ARV.pinho : KK_ARV.comum));
    if (vegOk && r() < 0.4) { // 40% das árvores usam as variantes novas
      const vv = vegUrl(pick(a.pinho ? VEG_PINHO : VEG_COMUM));
      add(tudo, vv, a, a.alt / alt(vv));
    } else if (natOk) add(tudo, nn, a, a.alt / alt(nn));
    else add(tudo, kk, a, a.alt / alt(kk));
  }
  for (const a of plano.mortas) {
    const u = natOk ? natUrl(pick(NAT_MORTAS)) : kkUrl(pick(KK_MORTAS));
    add(tudo, u, a, a.alt / alt(u));
  }
  for (const a of plano.rochas) {
    if (pedras.length) {
      const lista = a.w >= 5 && pedrasGrandes.length ? pedrasGrandes : pedrasTodas;
      const u = pick(lista);
      add(tudo, u, a, Math.min(a.w / larg(u), (1.5 * a.w) / alt(u)));
    } else {
      const u = natOk ? natUrl(pick(NAT_ROCHAS)) : kkUrl(pick(KK_ROCHAS));
      add(tudo, u, a, a.w / larg(u));
    }
  }
  for (const a of plano.arbustos) {
    const u = natOk ? natUrl(pick(NAT_ARBUSTOS)) : kkUrl(pick(KK_ARBUSTOS));
    add(natOk ? det : tudo, u, a, a.w / larg(u));
  }
  if (natOk) {
    for (const a of plano.fetos) { const u = natUrl(pick(NAT_FETOS)); add(det, u, a, a.w / larg(u)); }
    for (const a of plano.flores) { const u = natUrl(pick(NAT_FLORES)); add(det, u, a, a.h / alt(u)); }
    for (const a of plano.cogumelos) { const u = natUrl(pick(NAT_COGU)); add(det, u, a, a.w / larg(u)); }
  }
  await Promise.all([scatterChunks(g, perto, 'near'), scatterChunks(g, longe, 'far'), scatterChunks(g, tudo, 'all'), scatterChunks(g, det, 'det')]);
  return natOk;
}

// ---------- erva fixa por todo o terreno ----------
// Dois níveis: erva densa perto da câmara e erva mais espaçada (tufos maiores) mais longe. Não aparece nem desaparece com o movimento
// a não ser por distância, e já não encolhe nem cresce.
const GR_UNI = { uT: { value: 0 } };
function ventoRelva(m) {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh) => {
    if (prev) prev(sh);
    sh.uniforms.uT = GR_UNI.uT;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uT;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        {
          vec3 org = vec3(0.0);
          #ifdef USE_INSTANCING
            org = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          #else
            org = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          #endif
          transformed.x += sin(uT * 1.7 + org.x * 0.45 + org.z * 0.37) * 0.07 * transformed.y;
        }`
      );
  };
  const chave = m.customProgramCacheKey ? m.customProgramCacheKey() : '';
  m.customProgramCacheKey = () => chave + '-vento';
  m.needsUpdate = true;
}

const CG = 32; // tamanho dos blocos de erva
// flor simples: dois quadrados em cruz, achatados
const GEO_FLOR = new THREE.CircleGeometry(0.13, 7);
const MAT_FLOR = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, side: THREE.DoubleSide });
async function relvaFixa(raiz) {
  const natOk = !(await bounds(natUrl('Grass_Common_Short'))).isEmpty();
  const tipos = natOk
    ? [
        { url: natUrl('Grass_Common_Tall'), peso: 1, h: [0.28, 0.5] },
      ]
    : [
        { url: kkUrl('Grass_1_A'), peso: 0.68, h: [0.7, 1.1] },
        { url: kkUrl('Grass_2_A'), peso: 0.2, h: [0.7, 1.1] },
        { url: kkUrl('Grass_1_C'), peso: 0.12, h: [0.7, 1.1] },
      ];
  for (const t of tipos) {
    const src = await load(t.url);
    src.updateMatrixWorld(true);
    t.meshes = [];
    src.traverse((c) => c.isMesh && t.meshes.push(c));
    t.alt = (await bounds(t.url)).max.y || 1;
          const verde = new THREE.Color(S.relva2);
    for (const mesh of t.meshes) for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      ventoRelva(m);
      if (m.color) m.color.copy(verde).multiplyScalar(0.9); // tom do chão, um pouco mais escuro
      if (m.emissive) { m.emissive.copy(verde).multiplyScalar(0.55); m.emissiveIntensity = 1; } // aclara a base escura
    }
    }
  const Gq = QUAL.grama;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3();
  const montar = (itens, t) => {
    const g2 = new THREE.Group();
    for (const mesh of t.meshes) {
      const im = new THREE.InstancedMesh(mesh.geometry, mesh.material, itens.length);
      itens.forEach((it, n) => {
        q.setFromEuler(e.set(0, it.ry, 0));
        p.set(it.x, it.y, it.z);
        sc.setScalar(it.s);
        m4.compose(p, q, sc).multiply(mesh.matrixWorld);
        im.setMatrixAt(n, m4);
      });
      im.castShadow = false;
      im.receiveShadow = true;
      if (im.computeBoundingSphere) im.computeBoundingSphere();
      g2.add(im);
    }
    return g2;
  };
  const N = Math.ceil(300 / CG);
  for (let i = -N; i < N; i++) {
    for (let j = -N; j < N; j++) {
      const cx = (i + 0.5) * CG, cz = (j + 0.5) * CG;
      if (Math.hypot(cx, cz) > 285 + CG) continue;
      const denso = new THREE.Group(), ralo = new THREE.Group();
      denso.userData.cx = ralo.userData.cx = cx;
      denso.userData.cz = ralo.userData.cz = cz;
      let temDenso = false, temRalo = false;
      tipos.forEach((t, k) => {
        if (!t.meshes.length) return;
        const rr = rng(((i * 73856093) ^ (j * 19349663) ^ (k * 83492791) ^ SEED) >>> 0);
                const tentativas = Math.ceil((Gq.dens * 1.8 * CG * CG * t.peso) / 0.45);
        const itens = [];
        for (let a = 0; a < tentativas; a++) {
          const x = i * CG + rr() * CG, z = j * CG + rr() * CG, ry = rr() * 6.283, hh = t.h[0] + rr() * (t.h[1] - t.h[0]), pr = rr();
          const h = alturaTerreno(x, z);
          if (h < 0.55 || naEstrada(x, z) || emZona(x, z)) continue;
          // prados abertos (dentro do rio) ficam cheios; na floresta há clareiras com erva e zonas sem
          const r0 = Math.hypot(x, z);
          const prado = r0 < 112 ? 1 : 0.15 + 0.85 * sm(0.46, 0.58, fbm(x * 1.4 + 21, z * 1.4 - 8));
          if (pr > pesoGrama(x, z) * prado) continue;
          itens.push({ x, y: h - 0.03, z, s: hh / t.alt, ry });
        }
        if (!itens.length) return;
        denso.add(montar(itens, t));
        temDenso = true;
        // a versão "rala" aproveita 1 em cada 4 tufos, mais pequenos mas maiores
        const rala = itens.filter((_, n) => n % 4 === 0).map((it) => ({ ...it, s: it.s * 1.6 }));
        if (rala.length) {
          ralo.add(montar(rala, t));
          temRalo = true;
        }
      });
      // flores amarelas e laranja por cima da erva, em manchas
      {
        const rf = rng(((i * 92837111) ^ (j * 689287499) ^ SEED) >>> 0);
        const fl = [];
        for (let a = 0; a < 0.28 * CG * CG; a++) {
          const x = i * CG + rf() * CG, z = j * CG + rf() * CG, c0 = rf(), alt = rf(), ry = rf() * 6.283, tilt = (rf() - 0.5) * 0.9, esc = 0.8 + rf() * 0.7;
          const h = alturaTerreno(x, z);
          if (h < 0.6 || naEstrada(x, z) || emZona(x, z) || pesoGrama(x, z) < 0.6) continue;
          if (rf() > sm(0.52, 0.68, fbm(x * 2.2 + 5, z * 2.2 + 11))) continue;
          fl.push({ x, y: h + 0.3 + alt * 0.5, z, c0, ry, tilt, esc });
        }
        if (fl.length) {
          const im = new THREE.InstancedMesh(GEO_FLOR, MAT_FLOR, fl.length);
          const cor = new THREE.Color();
          fl.forEach((f, n) => {
            q.setFromEuler(e.set(f.tilt, f.ry, f.tilt * 0.6));
            p.set(f.x, f.y, f.z);
            sc.setScalar(f.esc);
            m4.compose(p, q, sc);
            im.setMatrixAt(n, m4);
            cor.setHex(f.c0 < 0.6 ? 0xffc21f : f.c0 < 0.88 ? 0xff8f1f : 0xfff1cf);
            im.setColorAt(n, cor);
          });
          im.castShadow = false;
          im.receiveShadow = false;
          denso.add(im);
          temDenso = true;
        }
      }
      if (temDenso) { raiz.add(denso); chunksLod.gd.push(denso); }
      if (temRalo) { raiz.add(ralo); chunksLod.gr.push(ralo); }
    }
  }
  return { natOk };
}

const nuvens = [];
async function nuvensCeu(g) {
  const r = rng(SEED + 9), jobs = [];
  for (let i = 0; i < 14; i++) {
    const a = r() * Math.PI * 2, d = 30 + r() * 380;
    jobs.push(
      put(g, `${HEXN}${r() < 0.5 ? 'cloud_big' : 'cloud_small'}.gltf`, Math.cos(a) * d, 85 + r() * 45, Math.sin(a) * d, { w: 24 + r() * 20, cast: false, receive: false }).then((o) => {
        nuvens.push(o);
        return o;
      })
    );
  }
  await Promise.all(jobs);
}

// ===================== FUNÇÃO PRINCIPAL =====================
export async function buildArena({ scene, renderer, camera, sun }) {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = S.exposicao;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  if (camera && camera.far < 800) {
    camera.far = 800;
    camera.updateProjectionMatrix();
  }
  let domeCeu = null;
  if (S.ceuAnime) {
    domeCeu = criarCeuAnime();
    scene.add(domeCeu);
    scene.background = new THREE.Color(S.fog);
  } else scene.background = texturaCeu();
  scene.fog = new THREE.Fog(S.fog, S.fogPerto, S.fogLonge);
  ajustarLuzes(scene, sun);

  const raiz = new THREE.Group();
  raiz.name = 'ilha';
  scene.add(raiz);
  raiz.add(criarTerreno());
  raiz.add(criarAgua());
  for (const e of ESTRADAS) fita(raiz, e.amostras, e.w);

  const townOk = !(await bounds(T('Castle'))).isEmpty();
  if (!townOk) console.warn('[arena] Não encontrei models/town (Stylized Medieval Town): uso as peças do Hexagon.');
  await Promise.all([
    safe('Pontes', () => pontes(raiz)),
    safe('Ruínas', () => zonaRuinas(raiz)),
    safe('Plataformas', () => zonaPlataformas(raiz)),
    safe('Aldeia', () => (townOk ? zonaAldeiaT(raiz) : zonaAldeiaHex(raiz))),
    safe('Castelo', () => (townOk ? zonaCasteloT(raiz) : zonaCasteloHex(raiz))),
    safe('Masmorra', () => zonaMasmorra(raiz)),
    safe('Acampamento', () => (townOk ? zonaAcampamentoT(raiz) : zonaAcampamentoHex(raiz))),
    safe('Mina', () => zonaMina(raiz)),
    safe('Lago', () => zonaLago(raiz)),
    safe('Pântano', () => zonaPantano(raiz)),
    safe('Montanha', () => zonaMontanha(raiz)),
    safe('Vegetação', () => vegetacao(raiz)),
    safe('Relva', () => relvaFixa(raiz)),
    safe('Nuvens', async () => { if (S.nuvens) await nuvensCeu(raiz); }),
  ]);

  // a cada imagem: nuvens a andar e só se desenha a vegetação que está perto
  let ult = performance.now();
  const anim = (t) => {
    requestAnimationFrame(anim);
    const dt = Math.min((t - ult) / 1000, 0.1);
    ult = t;
    for (const c of nuvens) {
      c.position.x += dt * 1.2;
      if (c.position.x > 420) c.position.x = -420;
    }
    const cx = camera.position.x, cz = camera.position.z, folga = CHUNK * 0.7;
    const dist = (grp) => Math.hypot(grp.userData.cx - cx, grp.userData.cz - cz);
    for (const grp of chunksLod.all) grp.visible = dist(grp) < DIST_VISTA + folga;
    for (const grp of chunksLod.near) grp.visible = dist(grp) < QUAL.near + folga;
    for (const grp of chunksLod.far) {
      const d = dist(grp);
      grp.visible = d >= QUAL.near + folga && d < DIST_VISTA + folga;
    }
    for (const grp of chunksLod.det) grp.visible = dist(grp) < QUAL.det + folga;
    const G = QUAL.grama, meia = CG * 0.75;
    for (const grp of chunksLod.gd) grp.visible = dist(grp) < G.vista + meia;
    for (const grp of chunksLod.gr) {
      const d = dist(grp);
      grp.visible = d >= G.vista + meia && d < G.vistaRala + meia;
    }
    GR_UNI.uT.value += dt;
    if (domeCeu) domeCeu.position.copy(camera.position);
  };
  requestAnimationFrame(anim);

  return { raiz, colisores, zonasAgua, alturaTerreno, zonas: ZONAS, raio: RAIO_JOGO, solOffset: new THREE.Vector3(S.solOffset[0], S.solOffset[1], S.solOffset[2]) };
}
