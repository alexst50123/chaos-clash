// patch_limpeza.mjs — (1) deixa só os personagens "Roblox" em public/index.html
//                     (2) tira as pedras castanhas (escombros do centro + rochas soltas) em public/arena.js
// Uso (na raiz do projeto):  node patch_limpeza.mjs
import fs from 'fs';

let feito = 0, erro = false;

// ---------- 1) PERSONAGENS ----------
const HTML = 'public/index.html';
if (!fs.existsSync(HTML)) { console.log('Não encontrei ' + HTML + '. Corre na raiz do projeto.'); process.exit(1); }
{
  let t = fs.readFileSync(HTML, 'utf8');
  const ini = t.indexOf('const PERSONAGENS = [');
  if (ini < 0) { console.log('Personagens: não encontrei a lista PERSONAGENS. Não mudei nada.'); erro = true; }
  else {
    const fim = t.indexOf('\n    ];', ini);
    const bloco = t.slice(ini, fim);
    const linhas = bloco.split('\n');
    const fica = linhas.filter((l) => !/^\s*\{\s*nome:/.test(l) || /roblox:/.test(l));
    const nRoblox = fica.filter((l) => /roblox:/.test(l)).length;
    if (nRoblox === 0) { console.log('Personagens: não encontrei nenhum personagem Roblox. Não mudei nada.'); erro = true; }
    else if (fica.length === linhas.length) console.log('Personagens: já só há personagens Roblox. Nada a fazer.');
    else {
      fs.copyFileSync(HTML, HTML + '.bak-limpeza');
      t = t.slice(0, ini) + fica.join('\n') + t.slice(fim);
      fs.writeFileSync(HTML, t);
      console.log('Personagens: tirei ' + (linhas.length - fica.length) + ' personagens. Ficam ' + nRoblox + ' (todos Roblox).');
      feito++;
    }
  }
}

// ---------- 2) PEDRAS CASTANHAS ----------
const ARENA = 'public/arena.js';
if (!fs.existsSync(ARENA)) { console.log('Não encontrei ' + ARENA + '.'); process.exit(1); }
{
  let t = fs.readFileSync(ARENA, 'utf8');
  let mudou = false;

  // 2a) escombros castanhos do centro
  const linhaEsc = t.split('\n').filter((l) => l.includes('rubble_large.gltf') && l.includes('[-18, -3,') && l.includes('[19, -14,'));
  if (linhaEsc.length === 1) {
    t = t.replace(linhaEsc[0] + '\n', '');
    mudou = true;
    console.log('Pedras: tirei os escombros do centro.');
  } else if (linhaEsc.length === 0) console.log('Pedras: os escombros do centro já não existem.');
  else { console.log('Pedras: encontrei os escombros ' + linhaEsc.length + ' vezes (esperava 1). Não mexi neles.'); erro = true; }

  // 2b) rochas soltas pelo mapa
  if (t.includes('// rochas-menos')) console.log('Pedras: as rochas soltas já estavam tratadas.');
  else {
    const Q = "const QUAL = QUALS[QUALIDADE] || QUALS.media;\n";
    const R = "    rocha(x, z, h, 2 + r() * 4);\n";
    if (t.split(Q).length !== 2 || t.split(R).length !== 2) { console.log('Pedras: não encontrei as âncoras das rochas soltas. Não mexi nelas.'); erro = true; }
    else {
      t = t.replace(Q, () => Q + "\n// ---- ROCHAS SOLTAS pelo mapa: quantas ficam (0 = nenhuma; o máximo era 380) ----\nconst ROCHAS_SOLTAS = 0; // rochas-menos\n");
      t = t.replace(R, () => "    const w = 2 + r() * 4;\n    if (n < ROCHAS_SOLTAS) rocha(x, z, h, w); else r();\n");
      mudou = true;
      console.log('Pedras: tirei as rochas soltas do mapa (as do penhasco e da costa ficam).');
    }
  }
  if (mudou) { fs.copyFileSync(ARENA, ARENA + '.bak-limpeza'); fs.writeFileSync(ARENA, t); feito++; }
}

console.log(erro ? '\nAlgo não encaixou: vê as mensagens acima.' : (feito ? '\nFeito!' : '\nNada a fazer.'));
