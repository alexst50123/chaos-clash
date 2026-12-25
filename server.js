const express = require("express");
const http = require("http");
const { WebSocketServer } = require("ws");

const app = express();
app.use(express.static("public"));

const server = http.createServer(app);
const wss = new WebSocketServer({ server, maxPayload: 1024 });
let proximoId = 1;

const ALCANCE = 4;
const JANELA_PARRY = 300;   // ms em que o parry apanha o golpe
const RECARGA_PARRY = 1200;  // ms entre tentativas de parry
// arma: [dano, segundos entre golpes]
const ARMAS = {
  adaga: [6, 0.4], manoplas: [5, 0.35], rapieira: [8, 0.5], sangue: [8, 0.5], gladio: [9, 0.55], trovao: [9, 0.55],
  katana: [10, 0.65], sombra: [10, 0.65], sabre: [10, 0.65], veneno: [10, 0.65],
  cimitarra: [11, 0.7], espada: [13, 0.8], gelo: [13, 0.8], claymore: [14, 1.15], fogo: [18, 1.15],
};
for (const n of ["gelo", "fogo", "sombra", "veneno", "sangue", "trovao"]) ARMAS[n][0] = 11;

function enviar(dados, menos) {
  const texto = JSON.stringify(dados);
  wss.clients.forEach((c) => c !== menos && c.readyState === 1 && c.send(texto));
}

wss.on("connection", (ws) => {
  const id = proximoId++;
  ws.id = id; ws.vida = 150; ws.estado = null; ws.ultimo = 0;
  ws.bloqueia = false; ws.guarda = 0;
  ws.send(JSON.stringify({ t: "ola", id }));

  ws.on("message", (msg) => {
    let d;
    try { d = JSON.parse(msg.toString()); } catch { return; }
    if (!d) return;
    if (d.t === "e") { ws.estado = d; enviar({ ...d, id }, ws); }
    else if (d.t === "sai") { ws.estado = null; ws.vida = 150; enviar({ t: "sai", id }, ws); }
    else if (d.t === "golpe") golpe(ws, d.alvo);
    else if (d.t === "combo") ws.combo = d.n;
    else if (d.t === "hab") { if (ws.estado && Number.isFinite(d.r)) ws.estado.r = d.r; habilidade(ws, d.i); }
    else if (d.t === "poder") poder(ws, d);
    else if (d.t === "acerto") acerto(ws, d);
    else if (d.t === "aviso") enviar({ t: "aviso", id }, ws);
    else if (d.t === "critico") { if (Date.now() - (ws.ultimoCrit || 0) > 7500) { ws.ultimoCrit = Date.now(); ws.critico = true; } }
    else if (d.t === "parry") {
      const agora = Date.now();
      if (agora < (ws.quebrado || 0) || agora - (ws.tentou || 0) < RECARGA_PARRY) return;
      ws.tentou = agora;
      ws.parryAte = agora + JANELA_PARRY;
    }
    else if (d.t === "evasive") evasive(ws);
    else if (d.t === "bloq") { ws.bloqueia = !!d.on; enviar({ t: "bloq", id, on: ws.bloqueia }, ws); }
  });
  ws.on("close", () => enviar({ t: "sai", id }, ws));
  ws.on("error", () => {});
});

function evasive(ws) {
  const agora = Date.now();
  if (agora >= (ws.stun || 0) || agora < (ws.quebrado || 0) || agora - (ws.usouEvasive || 0) < 20000) return;
  ws.usouEvasive = agora; ws.stun = 0; ws.escapou = agora + 800;
  ws.send(JSON.stringify({ t: "stun", ms: 0 }));
  enviar({ t: "evasive", id: ws.id });
}
function golpe(quem, idAlvo) {
  const alvo = [...wss.clients].find((c) => c.id === idAlvo);
  const a = quem.estado, b = alvo && alvo.estado;
  if (!a || !b || alvo === quem || a.inv || b.inv) return;
  if (quem.bloqueia || Date.now() < (alvo.escapou || 0)) return;
  if (Date.now() < (quem.stun || 0)) return;
  let [danoArma, espera] = ARMAS[a.s] || ARMAS.katana;
  if (quem.critico) { quem.critico = false; quem.ultimo = 0; danoArma = Math.round(danoArma * 1.5); }
  if (Date.now() < (quem.furia || 0)) danoArma = Math.round(danoArma * 1.25);
  if (Date.now() - quem.ultimo < espera * 1000 - 150) return;
  if (Math.hypot(a.x - b.x, a.z - b.z) > ALCANCE || Math.abs(a.y - b.y) > 2.5) return;
  quem.ultimo = Date.now();
  const agora = Date.now();
  const dx = a.x - b.x, dz = a.z - b.z;
  const deFrente = (-Math.sin(b.r) * dx - Math.cos(b.r) * dz) / (Math.hypot(dx, dz) || 1) > 0.2;

  // PARRY: quem atacou é que fica atordoado
    // PARRY (como no Deepwoken): pequeno desequilíbrio e dá para responder com parry
    if (agora < (alvo.parryAte || 0)) {
    alvo.parryAte = 0; alvo.tentou = 0;
    enviar({ t: "parry", id: alvo.id });
    return;
  }
  // BLOQUEIO: enche a guarda, não tira vida
  if (alvo.bloqueia && deFrente) {
    const parado = agora - (alvo.levou || 0);
    alvo.guarda = Math.max(0, alvo.guarda - Math.max(0, parado - 2000) * 0.025) + danoArma * 2.5;
    alvo.levou = agora;
    if (alvo.guarda >= 100) {
      alvo.guarda = 0; alvo.bloqueia = false;
      alvo.stun = agora + 1200; alvo.quebrado = agora + 1200; alvo.parryAte = 0;
      alvo.send(JSON.stringify({ t: "stun", ms: 1200 }));
      enviar({ t: "bloq", id: alvo.id, on: false });
      enviar({ t: "quebra", id: alvo.id });
    }
    enviar({ t: "guarda", id: alvo.id, g: Math.round(alvo.guarda) });
    return;
  }

  // golpe em cheio
  alvo.vida -= Date.now() < (alvo.muralha || 0) ? Math.round(danoArma / 2) : danoArma;
  const quinto = quem.combo === 5;
    const ms = quinto ? 700 : Math.min(500, Math.round(espera * 600) + 50);
  alvo.stun = agora + ms;
  alvo.send(JSON.stringify({ t: "stun", ms }));
  if (quinto) {
    quem.combo = 0;
    const n = Math.hypot(dx, dz) || 1;
    alvo.send(JSON.stringify({ t: "voar", dx: -dx / n, dz: -dz / n }));
    enviar({ t: "voo", id: alvo.id });
  }
  if (alvo.vida <= 0) {
    alvo.vida = 150; alvo.guarda = 0;
    alvo.estado = null;
    enviar({ t: "morreu", id: alvo.id, por: quem.id, nomePor: a.nome, nome: b.nome });
  }
  enviar({ t: "vida", id: alvo.id, vida: alvo.vida });
}
// PODERES: n -> espera em ms (Mago: 1 fogo, 2 gelo)
const ESPERAS = { 1: 8000, 2: 12000 };

function poder(quem, d) {
  const a = quem.estado, agora = Date.now();
  if (!a || a.inv || a.p !== 1 || !ESPERAS[d.n] || quem.bloqueia || agora < (quem.stun || 0)) return;
  quem.usos = quem.usos || {};
  if (agora - (quem.usos[d.n] || 0) < ESPERAS[d.n] - 300) return;
  quem.usos[d.n] = agora;
  quem.tiro = { n: d.n, ate: agora + 3000 };
  enviar({ t: "projetil", n: d.n, x: a.x, y: a.y, z: a.z, r: a.r }, quem);
}

function acerto(quem, d) {
  const alvo = [...wss.clients].find((c) => c.id === d.alvo);
  const a = quem.estado, b = alvo && alvo.estado, tiro = quem.tiro, agora = Date.now();
  if (!a || !b || alvo === quem || b.inv || agora < (alvo.escapou || 0) || !tiro || tiro.n !== d.n || agora > tiro.ate) return;
  quem.tiro = null;
  if (agora < (alvo.parryAte || 0)) {
    alvo.parryAte = 0; alvo.tentou = 0;
    return enviar({ t: "parry", id: alvo.id });
  }
  if (alvo.bloqueia) {
    alvo.guarda = Math.min(95, alvo.guarda + 30); alvo.levou = agora;
    return enviar({ t: "guarda", id: alvo.id, g: Math.round(alvo.guarda) });
  }
  if (d.n === 2) return enviar({ t: "lento", id: alvo.id, ms: 3000 });
  alvo.vida -= Date.now() < (alvo.muralha || 0) ? 7 : 14;
  alvo.stun = agora + 400;
  alvo.send(JSON.stringify({ t: "stun", ms: 400 }));
  if (alvo.vida <= 0) {
    alvo.vida = 150; alvo.guarda = 0; alvo.estado = null;
    enviar({ t: "morreu", id: alvo.id, por: quem.id, nomePor: a.nome, nome: b.nome });
  }
  enviar({ t: "vida", id: alvo.id, vida: alvo.vida });
}
// HABILIDADES: cd = espera (s), alc = alcance, ang = quão de frente (-1 = à volta), d = dano
const HAB = {
  // tiro = segundos que o projétil demora; larg = meia largura; raio = círculo; centro = distância do centro à frente
  0: [{ cd: 10, alc: 14, tiro: 0.4, larg: 1.6, d: 8, puxa: 1 }, { cd: 9, alc: 6, tiro: 0.7, larg: 3, d: 8, empurra: 1 }, { cd: 14, alc: 6, raio: 6, d: 6, stun: 700 }],
  2: [{ cd: 7, alc: 20, tiro: 0.55, larg: 1.3, d: 10 }, { cd: 12, alc: 11, maos: 1, preso: 2000 }, { cd: 20, cura: 30 }],
  3: [{ cd: 10, alc: 8, segue: 0.45, raio: 2.2, d: 12, empurra: 1 }, { cd: 16, muralha: 3000 }, { cd: 12, alc: 6, centro: 2.8, raio: 3.2, d: 8, guarda: 60 }],
  4: [{ cd: 8, alc: 16, tiro: 0.55, larg: 1.5, d: 12 }, { cd: 14, alc: 6, raio: 6.3, stun: 600, atraso: 250 }, { cd: 20, furia: 4000 }],
  5: [{ cd: 9, alc: 4, centro: 1.8, raio: 2.3, d: 12, rouba: 12, atraso: 50 }, { cd: 12, alc: 14, ang: 0.7, costas: 1 }, { cd: 15, alc: 7, raio: 7, d: 15, empurra: 1 }],
  6: [{ cd: 7, alc: 22, tiro: 0.4, larg: 1.2, d: 8 }, { cd: 11, alc: 16, tiro: 0.4, larg: 1.2, d: 4 }, { cd: 15, alc: 12, centro: 9, raio: 3.5, d: 10, atraso: 600 }],
  7: [{ cd: 9, alc: 12, centro: 8, raio: 2.2, d: 9, atraso: 400 }, { cd: 18, totem: 5 }, { cd: 15, alc: 6, raio: 6, d: 5, stun: 600, atraso: 250 }],
  8: [{ cd: 9, alc: 4, centro: 1.8, raio: 2.2, d: 7, empurra: 1, atraso: 150 }, { cd: 12, alc: 8, raio: 3, d: 8, atraso: 650 }, { cd: 20, medita: 3 }],
  9: [{ cd: 10, alc: 12, nuvem: 3 }, { cd: 11, alc: 4, centro: 2.5, raio: 2.5, d: 7, rouba: 7, atraso: 150 }, { cd: 18, alc: 14, tiro: 0.6, larg: 1.5, praga: 6000 }],
};
const manda = (c, dados) => c.readyState === 1 && c.send(JSON.stringify(dados));

function curar(ws, n) {
  if (Date.now() < (ws.praga || 0)) return;   // com a praga não se cura
  ws.vida = Math.min(150, ws.vida + n);
  enviar({ t: "vida", id: ws.id, vida: ws.vida });
}

function habilidade(quem, i) {
  const a = quem.estado, h = a && HAB[a.p] && HAB[a.p][i], agora = Date.now();
  if (!h || a.inv || quem.bloqueia || agora < (quem.stun || 0)) return;
  quem.hab = quem.hab || {};
  if (agora - (quem.hab[a.p + "-" + i] || 0) < h.cd * 1000 - 300) return;
  quem.hab[a.p + "-" + i] = agora;
  enviar({ t: "hab", id: quem.id, p: a.p, i, x: a.x, y: a.y, z: a.z, r: a.r });
  if (h.cura) curar(quem, h.cura);
  if (h.furia) quem.furia = agora + h.furia;
  if (h.muralha) quem.muralha = agora + h.muralha;   // metade do dano
    if (h.totem) {   // choque a cada segundo, no sítio onde o totem ficou
    let vezes = 0;
    const choque = { centro: 0.01, raio: 5, d: 2, stun: 1, guarda: 5 };
    const relogio = setInterval(() => {
      atingir(quem, choque, a, 0, new Set());
      if (++vezes >= h.totem) clearInterval(relogio);
    }, 1000);
    return;
  }
    if (h.medita) {   // cura 8 por segundo; pára se levares um golpe ou se andares
    let vezes = 0, vida = quem.vida;
    const relogio = setInterval(() => {
      const e = quem.estado;
      if (!e || e.p !== 8 || quem.vida < vida || Date.now() < (quem.stun || 0) || Math.hypot(e.x - a.x, e.z - a.z) > 1) return clearInterval(relogio);
      curar(quem, 8); vida = quem.vida;
      if (++vezes >= h.medita) clearInterval(relogio);
    }, 1000);
    return;
  }
    if (h.nuvem) {   // nuvem de veneno: 3 de dano por segundo a quem lá estiver
    const gota = { centro: 7, raio: 3, d: 3, stun: 1, guarda: 8 };
    for (let n = 0; n < h.nuvem; n++) setTimeout(() => atingir(quem, gota, a, 0, new Set()), 500 + n * 1000);
    return;
  }
  if (!h.alc) return;
  const duracao = h.tiro || h.segue;
  if (!duracao) return setTimeout(() => atingir(quem, h, a), h.atraso || 350);
  // projéteis e investida: verifica a cada 50 ms enquanto andam
  const feitos = new Set();
  const relogio = setInterval(() => {
    const t = (Date.now() - agora) / 1000;
    atingir(quem, h, a, Math.min(t, duracao), feitos);
    if (t >= duracao) clearInterval(relogio);
  }, 50);
}

function acerta(h, inicio, a, b, t) {
  const o = h.segue || (h.raio && !h.centro) ? a : inicio;   // de onde conta
  if (Math.abs(b.y - o.y) > 3) return false;
  const fx = -Math.sin(inicio.r), fz = -Math.cos(inicio.r);
  const x = b.x - o.x, z = b.z - o.z;
  const frente = x * fx + z * fz, lado = Math.abs(x * fz - z * fx), dist = Math.hypot(x, z);
  if (h.tiro) return frente > -0.5 && frente <= h.alc * (t / h.tiro) + 1 && lado <= h.larg;
  if (h.maos) return frente >= 0 && frente <= h.alc && lado <= 1.5 + frente * 0.25;
  if (h.centro) return Math.hypot(frente - h.centro, lado) <= h.raio;
  if (h.raio) return dist <= h.raio;
  return dist <= h.alc && frente / (dist || 1) >= h.ang;
}

function atingir(quem, h, inicio, t, feitos) {
  const a = quem.estado, agora = Date.now();
  if (!a || (!feitos && agora < (quem.stun || 0))) return;
  for (const alvo of wss.clients) {
    const b = alvo.estado;
    if (alvo === quem || !b || b.inv || agora < (alvo.escapou || 0) || (feitos && feitos.has(alvo))) continue;
    if (!acerta(h, inicio, a, b, t)) continue;
    if (feitos) feitos.add(alvo);
    const dx = b.x - a.x, dz = b.z - a.z, n = Math.hypot(dx, dz) || 1;
    if (h.costas) {   // aparecer nas costas
      manda(quem, { t: "tp", x: b.x + Math.sin(b.r) * 1.8, y: b.y, z: b.z + Math.cos(b.r) * 1.8, r: b.r });
      break;
    }
    if (agora < (alvo.parryAte || 0)) { alvo.parryAte = 0; alvo.tentou = 0; enviar({ t: "parry", id: alvo.id }); continue; }
    if (alvo.bloqueia) {
      alvo.guarda += h.guarda || 25; alvo.levou = agora;
      if (alvo.guarda >= 100) {
        alvo.guarda = 0; alvo.bloqueia = false; alvo.stun = alvo.quebrado = agora + 1200;
        manda(alvo, { t: "stun", ms: 1200 });
        enviar({ t: "bloq", id: alvo.id, on: false });
        enviar({ t: "quebra", id: alvo.id });
      }
      enviar({ t: "guarda", id: alvo.id, g: Math.round(alvo.guarda) });
      continue;
    }
    if (h.preso) { manda(alvo, { t: "preso", ms: h.preso }); continue; }
    const ms = h.stun || 300;
    alvo.stun = agora + ms;
    manda(alvo, { t: "stun", ms });
    if (h.lento) enviar({ t: "lento", id: alvo.id, ms: h.lento });
    if (h.puxa) { const f = -Math.min(1, Math.max(0, n - 2) / 8); manda(alvo, { t: "voar", dx: (dx / n) * f, dz: (dz / n) * f }); }
    if (h.empurra) { manda(alvo, { t: "voar", dx: (dx / n) * 0.8, dz: (dz / n) * 0.8 }); enviar({ t: "voo", id: alvo.id }); }
    if (h.rouba) curar(quem, h.rouba);
    if (h.praga) alvo.praga = agora + h.praga;
    if (!h.d) continue;
    alvo.vida -= Date.now() < (alvo.muralha || 0) ? Math.round(h.d / 2) : h.d;
    if (alvo.vida <= 0) {
      alvo.vida = 150; alvo.guarda = 0; alvo.estado = null;
      enviar({ t: "morreu", id: alvo.id, por: quem.id, nomePor: a.nome, nome: b.nome });
    }
    enviar({ t: "vida", id: alvo.id, vida: alvo.vida });
  }
}
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log("A correr na porta " + PORT));