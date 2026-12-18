// patch_arvores.mjs — tira uma parte das árvores da floresta (public/arena.js)
// Uso (na raiz do projeto):  node patch_arvores.mjs
// Para tirar mais ou menos árvores, muda depois o número ARVORES_REMOVER no arena.js (0.4 = tira 40%).
import fs from 'fs';

const FICHEIRO = 'public/arena.js';
if (!fs.existsSync(FICHEIRO)) { console.log('Não encontrei ' + FICHEIRO + '. Corre este comando na raiz do projeto (chaos-clash).'); process.exit(1); }
let t = fs.readFileSync(FICHEIRO, 'utf8');
if (t.includes('// arvores-menos')) { console.log('Nada a fazer: o patch já está aplicado.'); process.exit(0); }

const A1 = "const QUAL = QUALS[QUALIDADE] || QUALS.media;\n";
const A2 =
"    const alt = pinho ? 11 + r() * 7 : S.altComum[0] + r() * (S.altComum[1] - S.altComum[0]);\n" +
"    out.arvores.push({ x, y: h - 0.15, z, alt, pinho, ry: r() * Math.PI * 2 });\n" +
"    out.cols.push({ tipo: 'cil', x, z, r: Math.max(0.4, 0.035 * alt), top: h + 60 });\n" +
"    n++;\n";

for (const [nome, a] of [['A1', A1], ['A2', A2]]) {
  const c = t.split(a).length - 1;
  if (c !== 1) { console.log('Não consegui aplicar (âncora ' + nome + ' encontrada ' + c + ' vezes). Não mudei nada. Envia-me o arena.js.'); process.exit(1); }
}

const N1 = A1 +
"\n// ---- ÁRVORES: fração da floresta que se tira (0 = nenhuma, 0.4 = 40%, 0.7 = 70%) ----\nconst ARVORES_REMOVER = 0.4; // arvores-menos\n";
const N2 =
"    const alt = pinho ? 11 + r() * 7 : S.altComum[0] + r() * (S.altComum[1] - S.altComum[0]);\n" +
"    const ry = r() * Math.PI * 2;\n" +
"    n++;\n" +
"    // tira uma parte das árvores (a escolha é fixa por posição, por isso é igual para todos os jogadores)\n" +
"    if (hash2(Math.floor(x * 7), Math.floor(z * 7)) < ARVORES_REMOVER) continue;\n" +
"    out.arvores.push({ x, y: h - 0.15, z, alt, pinho, ry });\n" +
"    out.cols.push({ tipo: 'cil', x, z, r: Math.max(0.4, 0.035 * alt), top: h + 60 });\n";

fs.copyFileSync(FICHEIRO, FICHEIRO + '.bak-arvores');
t = t.replace(A1, () => N1).replace(A2, () => N2);
fs.writeFileSync(FICHEIRO, t);
console.log('Feito! Tirei cerca de 40% das árvores. Cópia de segurança: ' + FICHEIRO + '.bak-arvores');
