// patch_index.mjs — prepara o index.html para a ILHA grande (terreno com relevo, rios, mar)
// Uso (no terminal do Codespaces, na pasta do projeto):   node patch_index.mjs public/index.html
// Faz uma cópia de segurança (index.html.bak) e é seguro correr duas vezes.
import fs from "fs";

const ficheiro = process.argv[2] || "public/index.html";
let t = fs.readFileSync(ficheiro, "utf8");
if (!fs.existsSync(ficheiro + ".bak")) fs.writeFileSync(ficheiro + ".bak", t);

const resultado = [];
const passo = (nome, fn) => {
  try {
    const r = fn();
    resultado.push([nome, r === "ja" ? "já estava feito" : r ? "feito" : "NÃO ENCONTRADO"]);
  } catch (e) {
    resultado.push([nome, "ERRO: " + e.message]);
  }
};

// 1) raio do mapa
passo("Raio do mapa = 285", () => {
  if (/const ARENA_RADIUS = 285;/.test(t)) return "ja";
  const n = t.replace(/const ARENA_RADIUS = \d+;/, "const ARENA_RADIUS = 285;");
  if (n === t) return false;
  t = n;
  return true;
});

// 2) carregar o mundo (substitui o bloco antigo entre "let arena = null;" e as luzes)
passo("Carregar o mundo (arena.js)", () => {
  if (t.includes("TERRENO = a.alturaTerreno")) return "ja";
  const ini = t.indexOf("let arena = null;");
  const fim = t.indexOf("// ---------- Luzes ----------");
  if (ini < 0 || fim < 0 || fim < ini) return false;
  const novo = `let arena = null;
    let TERRENO = () => 0;   // altura do chão (o arena.js preenche isto)
    const aviso = document.createElement("div");
    aviso.style.cssText = "position:fixed;bottom:50px;left:10px;z-index:99;background:#222;color:#fff;padding:6px 10px;border-radius:6px;font:14px sans-serif";
    aviso.textContent = "Mundo: a carregar...";
    document.body.appendChild(aviso);
    import("./arena.js")
      .then((m) => m.buildArena({ scene, renderer, camera, sun }))
      .then((a) => {
        arena = a;
        TERRENO = a.alturaTerreno;
        colisores.push(...a.colisores);
        ZONAS_AGUA.push(...a.zonasAgua);
        aviso.remove();
      })
      .catch((e) => {
        console.error("Arena falhou:", e);
        aviso.style.background = "#c00";
        aviso.textContent = "Arena falhou: " + (e && e.message ? e.message : e);
      });
    `;
  t = t.slice(0, ini) + novo + t.slice(fim);
  return true;
});

// 3) esconder o mapa antigo
passo("Esconder o mapa antigo", () => {
  if (t.includes("mapa antigo escondido")) return "ja";
  const marca = "criarMasmorra(-54, -52);";
  if (!t.includes(marca)) return false;
  t = t.replace(
    marca,
    marca +
      `

    // mapa antigo escondido (o mapa novo está em arena.js)
    for (const o of [...scene.children]) {
      if (!o.isLight && o !== sun.target) o.visible = false;
    }
    colisores.length = 0;
    ZONAS_AGUA.length = 0;`
  );
  return true;
});

// 4) o chão passa a ter a altura do terreno
passo("Altura do terreno no chão", () => {
  if (t.includes("let h = TERRENO(x, z);")) return "ja";
  const n = t.replace(/(function alturaSuporte\(x, z, y\) \{\s*)let h = 0;/, "$1let h = TERRENO(x, z);");
  if (n === t) return false;
  t = n;
  return true;
});

// 5) não entrar no mar nem subir penhascos
passo("Mar e penhascos", () => {
  if (t.includes("não entrar no mar nem subir penhascos")) return "ja";
  const marca = "player.position.z += velZ * dt;";
  if (!t.includes(marca)) return false;
  t = t.replace(
    marca,
    marca +
      `

        // terreno: não entrar no mar nem subir penhascos
        {
          const px = player.position.x - velX * dt, pz = player.position.z - velZ * dt;
          const nx = player.position.x, nz = player.position.z;
          const h0 = TERRENO(px, pz);
          const bloqueado = (x, z) => {
            const h1 = TERRENO(x, z);
            if (h1 < -1.2) return true;   // mar
            const d = Math.hypot(x - px, z - pz);
            return player.position.y - h0 < 0.6 && h1 - h0 > 1.2 * d + 0.03;   // penhasco
          };
          if (bloqueado(nx, nz)) {
            if (!bloqueado(nx, pz)) { player.position.z = pz; velZ = 0; }
            else if (!bloqueado(px, nz)) { player.position.x = px; velX = 0; }
            else { player.position.x = px; player.position.z = pz; velX = 0; velZ = 0; }
          }
        }`
  );
  return true;
});

// 6) água: andar mais devagar no rio, no lago e no pântano
passo("Água mais lenta", () => {
  if (t.includes("fatorAgua = 0.5;")) return "ja";
  const marca = "if (suporte < 0.15 && player.position.y < 0.3) {";
  if (!t.includes(marca)) return false;
  t = t.replace(
    marca,
    `if (TERRENO(player.position.x, player.position.z) < 0.25 && suporte <= TERRENO(player.position.x, player.position.z) + 0.05) {
          fatorAgua = 0.5;`
  );
  return true;
});

// 7) nomes das áreas no canto do ecrã (versão 2: zonas maiores e aldeia fora do rio)
passo("Nomes das áreas (Local:)", () => {
  if (t.includes("// áreas v2")) return "ja";
  const n = t.replace(
    /const AREAS = \[[\s\S]*?\];/,
    `const AREAS = [   // áreas v2
      { nome: "Ruínas",      x: 0,    z: 0,    r: 26 },
      { nome: "Plataformas", x: 58,   z: 0,    r: 20 },
      { nome: "Aldeia",      x: 0,    z: 152,  r: 46 },
      { nome: "Acampamento", x: -62,  z: -10,  r: 20 },
      { nome: "Castelo",     x: 0,    z: -185, r: 56 },
      { nome: "Masmorra",    x: -170, z: -70,  r: 36 },
      { nome: "Mina",        x: -110, z: -160, r: 28 },
      { nome: "Lago",        x: 150,  z: -115, r: 34 },
      { nome: "Pântano",     x: -140, z: 110,  r: 36 },
      { nome: "Montanha",    x: 130,  z: 120,  r: 46 },
    ];`
  );
  if (n === t) return false;
  t = n;
  if (!t.includes('TERRENO(px, pz) < 0.2 ? "Rio"')) {
    t = t.replace(
      'let nome = "Campo aberto";',
      'let nome = TERRENO(px, pz) < 0.2 ? "Rio" : (Math.hypot(px, pz) > 118 ? "Floresta" : "Prado central");'
    );
  }
  return true;
});

// 8) sol mais baixo (sombras mais compridas, ambiente mais sério)
passo("Sol mais baixo", () => {
  if (t.includes("new THREE.Vector3(34, 22, 12)")) return "ja";
  const n = t.replace(/const SOL_OFFSET = new THREE\.Vector3\([^)]*\);/, "const SOL_OFFSET = new THREE.Vector3(34, 22, 12);");
  if (n === t) return false;
  t = n;
  return true;
});

// 9) o ângulo do sol passa a vir do arena.js (cada estilo tem o seu)
passo("Sol definido pelo estilo", () => {
  if (t.includes("SOL_OFFSET.copy(a.solOffset)")) return "ja";
  const m = "TERRENO = a.alturaTerreno;";
  if (!t.includes(m)) return false;
  t = t.replace(m, m + "\n        if (a.solOffset) SOL_OFFSET.copy(a.solOffset);   // ângulo do sol do estilo escolhido");
  return true;
});

fs.writeFileSync(ficheiro, t);
console.log("\nResultado (" + ficheiro + "):");
for (const [n, r] of resultado) console.log((r === "NÃO ENCONTRADO" || r.startsWith("ERRO") ? "  ✗ " : "  ✓ ") + n + " — " + r);
console.log("\nCópia de segurança: " + ficheiro + ".bak");
if (resultado.some(([, r]) => r === "NÃO ENCONTRADO" || r.startsWith("ERRO"))) {
  console.log("Alguns passos falharam. Manda-me esta lista (ou o index.html) que eu ajudo.");
  process.exitCode = 1;
}
