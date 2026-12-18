// patch_baus_espada.mjs
//  1) tira todos os baús do mapa (public/arena.js)
//  2) arruma a espada na mão dos bonecos (postura mais baixa e natural, lâmina ~35° para cima) (public/index.html)
//  3) tira o "(Roblox)" do nome dos personagens (public/index.html)
// Uso (na raiz do projeto):  node patch_baus_espada.mjs
import fs from 'fs';

let feito = 0, erro = false;
const ler = (f) => { if (!fs.existsSync(f)) { console.log('Não encontrei ' + f + '. Corre este comando na raiz do projeto.'); process.exit(1); } return fs.readFileSync(f, 'utf8'); };
const conta = (t, a) => t.split(a).length - 1;

// ---------- 1) BAÚS (arena.js) ----------
{
  const F = 'public/arena.js';
  let t = ler(F);
  if (t.includes('// baus-menos')) console.log('Baús: já estavam tratados.');
  else {
    const ANC = "const P = (o, url, x, y, z, op) => o.jobs.push(put(o.g, url, o.cx + x, o.Y + y, o.cz + z, op));\n";
    const USO = "P(o, `${DUN}trunk_large_A.gltf`";
    const n = conta(t, USO);
    if (conta(t, ANC) !== 1 || n < 1) { console.log('Baús: não encontrei o sítio certo (âncora ' + conta(t, ANC) + ', baús ' + n + '). Não mudei nada.'); erro = true; }
    else {
      t = t.replace(ANC, () => ANC + "// ---- BAÚS: true = aparecem baús no mapa, false = nenhum ----\nconst BAUS = false; // baus-menos\nconst Pbau = (o, url, x, y, z, op) => { if (BAUS) P(o, url, x, y, z, op); };\n");
      t = t.split(USO).join("Pbau(o, `${DUN}trunk_large_A.gltf`");
      fs.copyFileSync(F, F + '.bak-baus'); fs.writeFileSync(F, t);
      console.log('Baús: tirei ' + n + ' grupos de baús do mapa.'); feito++;
    }
  }
}

// ---------- 2) ESPADA e 3) NOMES (index.html) ----------
{
  const F = 'public/index.html';
  let t = ler(F);
  let mudou = false;

  if (t.includes('// espada-v2')) console.log('Espada: já estava arrumada.');
  else {
    const A = "const ROBLOX_STANCE = [-0.45, -0.15, -1.25, 0, 0, 0, 0, 0.05, 0.1]; // postura com a espada";
    const B = "let pulso = 0, cinY = torcao";
    const C = "let oD = -0.45 - (v > 0.3 ? 0.25 * A * f : 0), oDz = -0.15, cD = -1.25 + (v > 0.3 ? 0.12 * f : 0);";
    if ([A, B, C].some((x) => conta(t, x) !== 1)) { console.log('Espada: não encontrei a postura como esperava. Não mudei nada. (Se já mexeste nela à mão, diz-me.)'); erro = true; }
    else {
      t = t.replace(A, () => "const ROBLOX_STANCE = [-0.3, -0.05, -0.9, -0.2, 0, 0, 0, 0.05, 0.1]; // postura com a espada // espada-v2")
           .replace(B, () => "let pulso = -0.2, cinY = torcao")
           .replace(C, () => "let oD = -0.3 - (v > 0.3 ? 0.25 * A * f : 0), oDz = -0.05, cD = -0.9 + (v > 0.3 ? 0.12 * f : 0);");
      mudou = true; console.log('Espada: braço mais baixo e lâmina a ~35° para cima.');
    }
  }

  const antes = t;
  t = t.replace(/(nome: "[^"]*?) \(Roblox\)(", roblox:)/g, '$1$2');
  if (t !== antes) { mudou = true; console.log('Nomes: tirei o "(Roblox)".'); }
  else console.log('Nomes: já não tinham "(Roblox)".');

  if (mudou) { fs.copyFileSync(F, F + '.bak-espada'); fs.writeFileSync(F, t); feito++; }
}

console.log(erro ? '\nAlgo não encaixou: vê as mensagens acima.' : (feito ? '\nFeito!' : '\nNada a fazer.'));
