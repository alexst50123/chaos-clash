// patch_centro.mjs — troca as ruínas do centro por um "círculo de duelo com pilares" (public/arena.js)
// Uso (na raiz do projeto):  node patch_centro.mjs
import fs from 'fs';

const FICHEIRO = 'public/arena.js';
if (!fs.existsSync(FICHEIRO)) { console.log('Não encontrei ' + FICHEIRO + '. Corre este comando na raiz do projeto (chaos-clash).'); process.exit(1); }
let t = fs.readFileSync(FICHEIRO, 'utf8');
if (t.includes('// centro-duelo')) { console.log('Nada a fazer: o centro novo já está aplicado.'); process.exit(0); }

const INI = 'async function zonaRuinas(g) {';
const FIM = '\nasync function zonaPlataformas(g) {';
const i = t.indexOf(INI), f = t.indexOf(FIM);
if (t.split(INI).length !== 2 || t.split(FIM).length !== 2 || i < 0 || f < i) {
  console.log('Não consegui aplicar (não encontrei a função zonaRuinas como esperava). Não mudei nada. Envia-me o arena.js.');
  process.exit(1);
}

const NOVA = String.raw`async function zonaRuinas(g) { // centro-duelo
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
    P(o, ${'`${DUN}pillar.gltf`'}, Math.cos(a) * RAIO_ANEL, 0, Math.sin(a) * RAIO_ANEL, { sy: alturas[k] / 4, solid: 'cil', r: 0.75 });
  }

  // 4 pilares baixos dentro do círculo (abrigo e degrau para saltar)
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2;
    P(o, ${'`${DUN}pillar.gltf`'}, Math.cos(a) * 6.5, 0, Math.sin(a) * 6.5, { sy: 0.3, solid: 'cil', r: 0.75 });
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
  for (const [x, z] of [[-10, 17], [10, 17], [11, -16], [-11, -17]]) P(o, ${'`${DUN}trunk_large_A.gltf`'}, x, 0, z, { ry: Math.floor(r() * 4) * (Math.PI / 2), solid: 'box' });
  for (const [x, z, ry] of [[-18, -3, Math.PI / 2], [19, -14, 0], [-17, 15, 0], [17, 16, Math.PI / 2]]) P(o, ${'`${DUN}rubble_large.gltf`'}, x, 0, z, { ry, solid: 'box' });
  await Promise.all(o.jobs);
}
`;

fs.copyFileSync(FICHEIRO, FICHEIRO + '.bak-centro');
t = t.slice(0, i) + NOVA + t.slice(f);
fs.writeFileSync(FICHEIRO, t);
console.log('Feito! O centro agora é um círculo de duelo com pilares. Cópia de segurança: ' + FICHEIRO + '.bak-centro');
