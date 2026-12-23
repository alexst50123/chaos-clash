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
  adaga: [6, 0.4], rapieira: [8, 0.5], sangue: [8, 0.5], gladio: [9, 0.55], trovao: [9, 0.55],
  katana: [10, 0.65], sombra: [10, 0.65], sabre: [10, 0.65], veneno: [10, 0.65],
  cimitarra: [11, 0.7], espada: [13, 0.8], gelo: [13, 0.8], claymore: [18, 1.15], fogo: [18, 1.15],
};
for (const n of ["gelo", "fogo", "sombra", "veneno", "sangue", "trovao"]) ARMAS[n][0] = 11;

function enviar(dados, menos) {
  const texto = JSON.stringify(dados);
  wss.clients.forEach((c) => c !== menos && c.readyState === 1 && c.send(texto));
}

wss.on("connection", (ws) => {
  const id = proximoId++;
  ws.id = id; ws.vida = 100; ws.estado = null; ws.ultimo = 0;
  ws.bloqueia = false; ws.guarda = 0;
  ws.send(JSON.stringify({ t: "ola", id }));

  ws.on("message", (msg) => {
    let d;
    try { d = JSON.parse(msg.toString()); } catch { return; }
    if (!d) return;
    if (d.t === "e") { ws.estado = d; enviar({ ...d, id }, ws); }
    else if (d.t === "sai") { ws.estado = null; ws.vida = 100; enviar({ t: "sai", id }, ws); }
    else if (d.t === "golpe") golpe(ws, d.alvo);
    else if (d.t === "combo") ws.combo = d.n;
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
    else if (d.t === "bloq") { ws.bloqueia = !!d.on; enviar({ t: "bloq", id, on: ws.bloqueia }, ws); }
  });
  ws.on("close", () => enviar({ t: "sai", id }, ws));
  ws.on("error", () => {});
});

function golpe(quem, idAlvo) {
  const alvo = [...wss.clients].find((c) => c.id === idAlvo);
  const a = quem.estado, b = alvo && alvo.estado;
  if (!a || !b || alvo === quem || a.inv || b.inv) return;
  if (quem.bloqueia) return;
  if (Date.now() < (quem.stun || 0)) return;
  let [danoArma, espera] = ARMAS[a.s] || ARMAS.katana;
  if (quem.critico) { quem.critico = false; quem.ultimo = 0; danoArma *= 2; }
  if (Date.now() - quem.ultimo < espera * 1000 - 150) return;
  if (Math.hypot(a.x - b.x, a.z - b.z) > ALCANCE || Math.abs(a.y - b.y) > 2.5) return;
  quem.ultimo = Date.now();
  const agora = Date.now();
  const dx = a.x - b.x, dz = a.z - b.z;
  const deFrente = (-Math.sin(b.r) * dx - Math.cos(b.r) * dz) / (Math.hypot(dx, dz) || 1) > 0.2;

  // PARRY: quem atacou é que fica atordoado
    // PARRY (como no Deepwoken): pequeno desequilíbrio e dá para responder com parry
  if (agora < (alvo.parryAte || 0)) {
    alvo.parryAte = 0; alvo.tentou = 0; alvo.stun = 0; quem.combo = 0;
    quem.stun = agora + 350;
    quem.send(JSON.stringify({ t: "stun", ms: 350 }));
    alvo.send(JSON.stringify({ t: "stun", ms: 0 }));
    // quem levou parry gasta guard, quem deu parry recupera
    const atual = (c) => Math.max(0, c.guarda - Math.max(0, agora - (c.levou || 0) - 2000) * 0.025);
    quem.guarda = Math.min(95, atual(quem) + 20); quem.levou = agora;
    alvo.guarda = Math.max(0, atual(alvo) - 20); alvo.levou = agora;
    enviar({ t: "guarda", id: quem.id, g: Math.round(quem.guarda) });
    enviar({ t: "guarda", id: alvo.id, g: Math.round(alvo.guarda) });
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
      alvo.stun = agora + 2000; alvo.quebrado = agora + 2000; alvo.parryAte = 0;
      alvo.send(JSON.stringify({ t: "stun", ms: 2000 }));
      enviar({ t: "bloq", id: alvo.id, on: false });
      enviar({ t: "quebra", id: alvo.id });
    }
    enviar({ t: "guarda", id: alvo.id, g: Math.round(alvo.guarda) });
    return;
  }

  // golpe em cheio
  alvo.vida -= danoArma;
  const quinto = quem.combo === 5;
  const ms = quinto ? 1200 : Math.round(espera * 1000) + 100;
  alvo.stun = agora + ms;
  alvo.send(JSON.stringify({ t: "stun", ms }));
  if (quinto) {
    quem.combo = 0;
    const n = Math.hypot(dx, dz) || 1;
    alvo.send(JSON.stringify({ t: "voar", dx: -dx / n, dz: -dz / n }));
    enviar({ t: "voo", id: alvo.id });
  }
  if (alvo.vida <= 0) {
    alvo.vida = 100; alvo.guarda = 0;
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
  if (!a || !b || alvo === quem || b.inv || !tiro || tiro.n !== d.n || agora > tiro.ate) return;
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
  alvo.vida -= 14;
  alvo.stun = agora + 400;
  alvo.send(JSON.stringify({ t: "stun", ms: 400 }));
  if (alvo.vida <= 0) {
    alvo.vida = 100; alvo.guarda = 0; alvo.estado = null;
    enviar({ t: "morreu", id: alvo.id, por: quem.id, nomePor: a.nome, nome: b.nome });
  }
  enviar({ t: "vida", id: alvo.id, vida: alvo.vida });
}
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log("A correr na porta " + PORT));