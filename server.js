const express = require("express");
const http = require("http");
const { WebSocketServer } = require("ws");

const app = express();
app.use(express.static("public"));

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

wss.on("connection", (ws) => {
  ws.send("Ligado ao servidor do CHAOS CLASH!");
  ws.on("message", (msg) => {
    wss.clients.forEach((c) => c.readyState === 1 && c.send(msg.toString()));
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log("A correr na porta " + PORT));