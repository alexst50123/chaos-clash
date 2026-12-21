const express = require("express");
const http = require("http");
const { WebSocketServer } = require("ws");

const app = express();
app.use(express.static("public"));

const server = http.createServer(app);
const wss = new WebSocketServer({ server, maxPayload: 1024 });
let proximoId = 1;

function paraOsOutros(quem, dados) {
  const texto = JSON.stringify(dados);
  wss.clients.forEach((c) => c !== quem && c.readyState === 1 && c.send(texto));
}

wss.on("connection", (ws) => {
  const id = proximoId++;
  ws.on("message", (msg) => {
    let d;
    try { d = JSON.parse(msg.toString()); } catch { return; }
    if (d && (d.t === "e" || d.t === "sai")) paraOsOutros(ws, { ...d, id });
  });
  ws.on("close", () => paraOsOutros(ws, { t: "sai", id }));
  ws.on("error", () => {});
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log("A correr na porta " + PORT));