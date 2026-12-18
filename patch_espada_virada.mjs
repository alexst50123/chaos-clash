// patch_espada_virada.mjs — vira a espada dos bonecos Roblox 180° (gume para a frente, curva da katana certa)
// e põe a lâmina a apontar para a frente e para cima (public/index.html)
// Uso (na raiz do projeto):  node patch_espada_virada.mjs
import fs from 'fs';

const F = 'public/index.html';
if (!fs.existsSync(F)) { console.log('Não encontrei ' + F + '. Corre este comando na raiz do projeto.'); process.exit(1); }
let t = fs.readFileSync(F, 'utf8');
const ANG_GRAUS = 50; // 0 = lâmina segue o antebraço (para baixo); 10 = quase horizontal; 50 = para a frente e para cima
if (t.includes('// espada-v3')) {
  const re = /const ANG = [0-9.]+ \* Math\.PI \/ 180; \/\/ espada-v3/;
  if (!re.test(t)) { console.log('Não encontrei o ângulo da espada. Não mudei nada.'); process.exit(1); }
  if (t.includes('const ANG = ' + ANG_GRAUS + ' *')) { console.log('Nada a fazer: a espada já está assim.'); process.exit(0); }
  fs.copyFileSync(F, F + '.bak-espada3');
  fs.writeFileSync(F, t.replace(re, () => 'const ANG = ' + ANG_GRAUS + ' * Math.PI / 180; // espada-v3'));
  console.log('Feito! Mudei só a altura da lâmina para ' + ANG_GRAUS + '° (mais para cima).'); process.exit(0);
}

const falhas = [];
const subst = (nome, re, novo) => { const m = t.match(re); if (!m) { falhas.push(nome); return; } t = t.replace(re, () => novo); };

// 1) orientação da espada na mão: virada 180° e ângulo ANG (0 = segue o antebraço; mais = mais para cima)
subst('orientação da espada',
  /const Y = new THREE\.Vector3\(0, -0\.7071, 0\.7071\), Z = new THREE\.Vector3\(1, 0, 0\);/,
  "const ANG = " + ANG_GRAUS + " * Math.PI / 180; // espada-v3  (0 = lâmina segue o antebraço; mais graus = lâmina mais para cima)\n      const Y = new THREE.Vector3(0, -Math.cos(ANG), Math.sin(ANG)), Z = new THREE.Vector3(-1, 0, 0);");
// 2) postura do braço (parado e início/fim dos golpes)
subst('postura (golpes)', /const ROBLOX_STANCE = \[[^\]]*\];/, "const ROBLOX_STANCE = [-0.3, -0.05, -0.9, 0, 0, 0, 0, 0.05, 0.1];");
subst('postura (pulso)', /let pulso = -?[0-9.]+, cinY = torcao/, "let pulso = 0, cinY = torcao");
subst('postura (braço parado)',
  /let oD = -[0-9.]+ - \(v > 0\.3 \? 0\.25 \* A \* f : 0\), oDz = -[0-9.]+, cD = -[0-9.]+ \+ \(v > 0\.3 \? 0\.12 \* f : 0\);/,
  "let oD = -0.3 - (v > 0.3 ? 0.25 * A * f : 0), oDz = -0.05, cD = -0.9 + (v > 0.3 ? 0.12 * f : 0);");

if (falhas.length) { console.log('Não consegui aplicar (não encontrei: ' + falhas.join(', ') + '). Não mudei nada. Envia-me o index.html.'); process.exit(1); }
fs.copyFileSync(F, F + '.bak-espada3');
fs.writeFileSync(F, t);
console.log('Feito! Espada virada 180° e lâmina para a frente. Cópia de segurança: ' + F + '.bak-espada3');
