const express = require("express");
const http = require("http");
const { WebSocketServer } = require("ws");

const app = express();
app.use(express.static("public"));

const server = http.createServer(app);
const wss = new WebSocketServer({ server, maxPayload: 1024 });
let proximoId = 1;

const DANO = 20, ALCANCE = 4, ESPERA = 450;

function enviar(dados, menos) {
  const texto = JSON.stringify(dados);
  wss.clients.forEach((c) => c !== menos && c.readyState === 1 && c.send(texto));
}

wss.on("connection", (ws) => {
  const id = proximoId++;
  ws.id = id; ws.vida = 100; ws.estado = null; ws.ultimo = 0;
  ws.send(JSON.stringify({ t: "ola", id }));

  ws.on("message", (msg) => {
    let d;
    try { d = JSON.parse(msg.toString()); } catch { return; }
    if (!d) return;
    if (d.t === "e") { ws.estado = d; enviar({ ...d, id }, ws); }
    else if (d.t === "sai") { ws.estado = null; ws.vida = 100; enviar({ t: "sai", id }, ws); }
    else if (d.t === "golpe") golpe(ws, d.alvo);
  });
  ws.on("close", () => enviar({ t: "sai", id }, ws));
  ws.on("error", () => {});
});

function golpe(quem, idAlvo) {
  const alvo = [...wss.clients].find((c) => c.id === idAlvo);
  const a = quem.estado, b = alvo && alvo.estado;
  if (!a || !b || alvo === quem || a.inv || b.inv) return;
  if (Date.now() - quem.ultimo < ESPERA) return;
  if (Math.hypot(a.x - b.x, a.z - b.z) > ALCANCE || Math.abs(a.y - b.y) > 2.5) return;
  quem.ultimo = Date.now();
  alvo.vida -= DANO;
  if (alvo.vida <= 0) {
    alvo.vida = 100;
    alvo.estado = null;
    enviar({ t: "morreu", id: alvo.id, por: quem.id, nomePor: a.nome, nome: b.nome });
  }
  enviar({ t: "vida", id: alvo.id, vida: alvo.vida });
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log("A correr na porta " + PORT));