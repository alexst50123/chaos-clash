// patch_roblox4.mjs — bonecos estilo Roblox (R15) detalhados, feitos por código, no public/index.html
// Bonecos: marinheiro, mago, esqueleto, cavaleiro, viking e demónio, com roupa pintada (texturas) e formas arredondadas.
// Uso (na pasta do projeto):   node patch_roblox2.mjs
// Serve para: (a) quem ainda não aplicou nenhum patch Roblox; (b) quem já aplicou o patch_roblox, 2 ou 3 (atualiza os bonecos).
// Faz uma cópia de segurança (public/index.html.bak-roblox4). Só escreve se TODAS as alterações encaixarem.
import fs from 'fs';

const ficheiro = process.argv[2] || 'public/index.html';
let html = fs.readFileSync(ficheiro, 'utf8');
if (html.includes('// roblox-v4')) {
  console.log('Este ficheiro já tem os bonecos Roblox mais recentes. Nada a fazer.');
  process.exit(0);
}

const MARCA = '// ===================== PERSONAGENS ESTILO ROBLOX (R15, feitos por código) =====================';
const MODULO = String.raw`// ===================== PERSONAGENS ESTILO ROBLOX (R15, feitos por código) =====================
    // roblox-v4
    const ROBLOX_ALTURA = 1.75;                       // altura no jogo (unidades); o boneco tem 5.2 "studs"
    const ROBLOX_ESCALA = ROBLOX_ALTURA / 5.2;
    const ROBLOX_STANCE = [-0.45, -0.15, -1.25, 0, 0, 0, 0, 0.05, 0.1]; // postura com a espada
    // ataque: [tempo, ombroD.x, ombroD.z, cotoveloD.x, pulsoD.x, cintura.y, cintura.x, corpo.y, ombroE.x, ombroE.z]
    const ROBLOX_ATAQUES = {
      chop: { dur: 0.9, keys: [
        [0, ...ROBLOX_STANCE],
        [0.22, -2.9, -0.2, -0.9, -0.2, -0.15, -0.12, 0, -2.2, 0.2],
        [0.40, -1.3, -0.1, -0.1, 0.9, 0.1, 0.35, 0, -0.5, 0.1],
        [0.58, -1.0, -0.1, -0.3, 0.6, 0.05, 0.2, 0, 0, 0.1],
        [0.9, ...ROBLOX_STANCE]] },
      diag: { dur: 1.0, keys: [
        [0, ...ROBLOX_STANCE],
        [0.25, -2.5, -0.9, -0.8, -0.3, -0.6, -0.1, 0, -0.4, 0.5],
        [0.45, -1.2, 0.5, -0.2, 0.7, 0.8, 0.3, 0, 0.3, 0.3],
        [0.65, -0.9, 0.3, -0.5, 0.4, 0.4, 0.15, 0, 0.1, 0.1],
        [1.0, ...ROBLOX_STANCE]] },
      horiz: { dur: 1.0, keys: [
        [0, ...ROBLOX_STANCE],
        [0.25, -1.5, -1.3, -0.3, 0, -0.9, 0, 0, -0.3, 0.4],
        [0.45, -1.5, 0.4, -0.2, 0, 0.9, 0.05, 0, 0.2, 0.5],
        [0.65, -1.2, 0.3, -0.5, 0, 0.5, 0, 0, 0.1, 0.2],
        [1.0, ...ROBLOX_STANCE]] },
      stab: { dur: 0.9, keys: [
        [0, ...ROBLOX_STANCE],
        [0.2, 0.2, -0.1, -1.7, 0.4, -0.5, -0.1, 0, -0.6, 0.3],
        [0.38, -1.5, -0.05, -0.1, 0.9, 0.5, 0.3, 0, 0.3, 0.3],
        [0.55, -1.4, -0.05, -0.2, 0.8, 0.4, 0.25, 0, 0.1, 0.1],
        [0.9, ...ROBLOX_STANCE]] },
      chop2: { dur: 1.1, keys: [
        [0, ...ROBLOX_STANCE],
        [0.3, -3.0, -0.1, -0.6, -0.3, -0.25, -0.2, 0, -2.6, -0.45],
        [0.5, -1.2, 0, -0.1, 0.9, 0.2, 0.55, 0, -1.2, -0.4],
        [0.7, -1.0, 0, -0.3, 0.6, 0.1, 0.3, 0, -0.9, -0.3],
        [1.1, ...ROBLOX_STANCE]] },
      spin: { dur: 1.0, keys: [
        [0, ...ROBLOX_STANCE],
        [0.12, -1.0, -1.3, -0.3, 0.2, -0.3, 0, 0, 0, 1.2],
        [0.6, -1.5, -1.4, -0.2, 0.4, 0, 0.1, -6.283, 0, 1.4],
        [0.8, -1.0, -1.0, -0.6, 0.2, 0, 0, -6.283, 0, 0.6],
        [1.0, ...ROBLOX_STANCE.slice(0, 6), -6.283, 0.05, 0.1]] },
    };
    function tipoAtaqueRB(nome) {
      if (/2H.*Spin|Spin/i.test(nome)) return "spin";
      if (/2H/i.test(nome)) return "chop2";
      if (/Stab/i.test(nome)) return "stab";
      if (/Horiz/i.test(nome)) return "horiz";
      if (/Chop/i.test(nome)) return "chop";
      return "diag";
    }

    // base da espada na mão: a lâmina aponta para cima e para a frente quando o antebraço está para a frente
    const ROBLOX_BASE_ESPADA = (() => {
      const Y = new THREE.Vector3(0, -0.7071, 0.7071), Z = new THREE.Vector3(1, 0, 0);
      const X = new THREE.Vector3().crossVectors(Y, Z).normalize();
      return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
    })();

    // ---------- biblioteca de pintura (texturas desenhadas em canvas, 1 stud = 128 pixels) ----------
    const RB_PX = 128;
    const rbCss = (c, a = 1) => "rgba(" + ((c >> 16) & 255) + "," + ((c >> 8) & 255) + "," + (c & 255) + "," + a + ")";
    const rbMisturar = (c, t, alvo) => {
      const f = (v) => Math.max(0, Math.min(255, Math.round(v + (alvo - v) * t)));
      return (f((c >> 16) & 255) << 16) | (f((c >> 8) & 255) << 8) | f(c & 255);
    };
    const rbMais = (c, t) => rbMisturar(c, t, 255), rbMenos = (c, t) => rbMisturar(c, t, 0);
    function rbRng(sem) {
      let a = sem >>> 0;
      return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    }
    const _rbTex = {};
    function rbTex(chave, w, h, fn) {
      if (_rbTex[chave] !== undefined) return _rbTex[chave];
      let t = null;
      try {
        const c = document.createElement("canvas");
        c.width = Math.max(8, Math.round(w * RB_PX)); c.height = Math.max(8, Math.round(h * RB_PX));
        const g = c.getContext("2d");
        g.scale(RB_PX, RB_PX);
        fn(g, w, h);
        t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      } catch (e) { console.warn("textura Roblox falhou:", chave, e); t = null; }
      return (_rbTex[chave] = t);
    }
    function rbRuido(g, w, h, a, sem) {
      const r = rbRng(sem * 7919 + 13), n = Math.round(w * h * 1100);
      for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255," + a + ")" : "rgba(0,0,0," + a + ")"; g.fillRect(r() * w, r() * h, 0.011, 0.011); }
    }
    function rbBase(g, w, h, cor, o = {}) {
      g.fillStyle = rbCss(cor); g.fillRect(0, 0, w, h);
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, "rgba(255,255,255," + (o.luz ?? 0.12) + ")");
      gr.addColorStop(0.5, "rgba(255,255,255,0)");
      gr.addColorStop(1, "rgba(0,0,0," + (o.sombra ?? 0.26) + ")");
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      const b = o.borda ?? 0.22, e = Math.min(0.16, w * 0.16, h * 0.4);
      const borda = (x0, y0, x1, y1, rx, ry, rw, rh) => {
        const q = g.createLinearGradient(x0, y0, x1, y1);
        q.addColorStop(0, "rgba(0,0,0," + b + ")"); q.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = q; g.fillRect(rx, ry, rw, rh);
      };
      borda(0, 0, e, 0, 0, 0, e, h); borda(w, 0, w - e, 0, w - e, 0, e, h);
      borda(0, h, 0, h - e, 0, h - e, w, e); borda(0, 0, 0, e * 0.6, 0, 0, w, e * 0.6);
      rbRuido(g, w, h, o.ruido ?? 0.045, o.sem ?? 1);
    }
    function rbPregas(g, w, h, n, sem, a) {
      const r = rbRng(sem * 31 + 5);
      g.lineCap = "round";
      for (let i = 0; i < n; i++) {
        const x = r() * w, y = r() * h * 0.8, l = 0.25 + r() * 0.45, dx = (r() - 0.5) * 0.35;
        g.strokeStyle = "rgba(0,0,0," + a + ")"; g.lineWidth = 0.035 + r() * 0.03;
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + dx, y + l / 2, x + dx * 0.4, y + l); g.stroke();
        g.strokeStyle = "rgba(255,255,255," + a * 0.8 + ")"; g.lineWidth = 0.02;
        g.beginPath(); g.moveTo(x + 0.04, y); g.quadraticCurveTo(x + dx + 0.04, y + l / 2, x + dx * 0.4 + 0.04, y + l); g.stroke();
      }
    }
    function rbTecido(g, w, h, cor, o = {}) {
      rbBase(g, w, h, cor, o);
      g.lineWidth = 0.008;
      g.strokeStyle = "rgba(0,0,0,0.035)";
      for (let y = 0; y < h; y += 0.028) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      g.strokeStyle = "rgba(255,255,255,0.03)";
      for (let x = 0; x < w; x += 0.028) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
      if (o.pregas !== 0) rbPregas(g, w, h, o.pregas ?? Math.round(w * h * 2.5), o.sem ?? 1, 0.09);
    }
    function rbCouro(g, w, h, cor, o = {}) {
      rbBase(g, w, h, cor, { ruido: 0.09, ...o });
      const r = rbRng(77);
      g.fillStyle = "rgba(0,0,0,0.1)";
      for (let i = 0; i < w * h * 40; i++) { g.beginPath(); g.arc(r() * w, r() * h, 0.012 + r() * 0.01, 0, 7); g.fill(); }
    }
    function rbCostura(g, x0, y0, x1, y1, cor, a = 0.85) {
      g.save(); g.setLineDash([0.045, 0.035]); g.strokeStyle = rbCss(cor, a); g.lineWidth = 0.014;
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.restore();
    }
    function rbMetal(g, w, h, cor, o = {}) {
      rbBase(g, w, h, cor, { luz: 0.22, sombra: 0.34, borda: 0.3, ruido: 0.03 });
      const r = rbRng(7);
      g.lineWidth = 0.006;
      for (let i = 0; i < w * h * 90; i++) {
        const y = r() * h, x = r() * w, l = 0.15 + r() * 0.4;
        g.strokeStyle = r() < 0.5 ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.07)";
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y); g.stroke();
      }
      const gd = g.createLinearGradient(0, 0, w, h);
      gd.addColorStop(0, "rgba(255,255,255,0.30)"); gd.addColorStop(0.35, "rgba(255,255,255,0)"); gd.addColorStop(1, "rgba(0,0,0,0.22)");
      g.fillStyle = gd; g.fillRect(0, 0, w, h);
      if (o.rebites !== false) for (const [x, y] of [[0.13, 0.13], [w - 0.13, 0.13], [0.13, h - 0.13], [w - 0.13, h - 0.13]]) {
        g.fillStyle = rbCss(rbMenos(cor, 0.4)); g.beginPath(); g.arc(x, y, 0.045, 0, 7); g.fill();
        g.fillStyle = "rgba(255,255,255,0.5)"; g.beginPath(); g.arc(x - 0.012, y - 0.012, 0.018, 0, 7); g.fill();
      }
      if (o.arranhoes !== false) { g.strokeStyle = "rgba(0,0,0,0.18)"; g.lineWidth = 0.01; for (let i = 0; i < 6; i++) { const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 0.2 + r() * 0.2, y + (r() - 0.5) * 0.2); g.stroke(); } }
    }
    function rbPele(g, w, h, cor, o = {}) {
      rbBase(g, w, h, cor, { luz: 0.16, sombra: 0.2, borda: 0.14, ruido: 0.022, ...o });
    }
    function rbOsso(g, w, h, cor, o = {}) {
      rbBase(g, w, h, cor, { luz: 0.18, sombra: 0.3, borda: 0.28, ruido: 0.05 });
      const r = rbRng(21);
      for (let i = 0; i < w * h * 9; i++) { g.fillStyle = "rgba(90,70,30,0.07)"; g.beginPath(); g.ellipse(r() * w, r() * h, 0.05 + r() * 0.1, 0.03 + r() * 0.06, r() * 3, 0, 7); g.fill(); }
      g.strokeStyle = "rgba(40,30,10,0.55)"; g.lineWidth = 0.012; g.lineCap = "round";
      for (let i = 0; i < Math.max(1, Math.round(w * h * 2)); i++) {
        let x = r() * w, y = r() * h * 0.6; g.beginPath(); g.moveTo(x, y);
        for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 0.12; y += 0.06 + r() * 0.08; g.lineTo(x, y); }
        g.stroke();
      }
    }
    function rbPelo(g, w, h, cor) {
      rbBase(g, w, h, cor, { luz: 0.1, sombra: 0.3, borda: 0.2, ruido: 0.06 });
      const r = rbRng(5);
      g.lineCap = "round";
      for (let i = 0; i < w * h * 140; i++) {
        const x = r() * w, y = r() * h, l = 0.08 + r() * 0.18;
        g.strokeStyle = r() < 0.5 ? rbCss(rbMais(cor, 0.25), 0.5) : rbCss(rbMenos(cor, 0.3), 0.5); g.lineWidth = 0.012 + r() * 0.01;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 0.04, y + l); g.stroke();
      }
    }
    function rbCabelo(g, w, h, cor) {
      rbBase(g, w, h, cor, { luz: 0.12, sombra: 0.28, borda: 0.12, ruido: 0.04 });
      const r = rbRng(9);
      g.lineCap = "round";
      for (let i = 0; i < w * h * 110; i++) {
        const x = r() * w, y = r() * h, l = 0.15 + r() * 0.3;
        g.strokeStyle = r() < 0.45 ? rbCss(rbMais(cor, 0.35), 0.45) : rbCss(rbMenos(cor, 0.35), 0.45); g.lineWidth = 0.015 + r() * 0.012;
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r() - 0.5) * 0.08, y + l / 2, x + (r() - 0.5) * 0.05, y + l); g.stroke();
      }
      const gl = g.createLinearGradient(0, 0, 0, h); gl.addColorStop(0, "rgba(255,255,255,0.2)"); gl.addColorStop(0.3, "rgba(255,255,255,0)");
      g.fillStyle = gl; g.fillRect(0, 0, w, h);
    }

    // ---------- a roupa de cada boneco, pintada (cada função desenha uma face; 1 unidade = 1 stud) ----------
    const RB_ROUPA = {};
    const rbEsp = (g, fn) => { g.save(); fn(); g.restore(); };   // atalho: desenha e repõe o estado
    RB_ROUPA.marinheiro = {
      torsoF(g, w, h, c) {
        rbTecido(g, w, h, c.camisa, { sem: 11 });
        for (const s of [0, 1]) rbEsp(g, () => {
          if (s) { g.translate(w, 0); g.scale(-1, 1); }
          g.fillStyle = rbCss(c.gola); g.beginPath(); g.moveTo(0.1, 0); g.lineTo(0.62, 0); g.lineTo(1.0, 0.72); g.lineTo(1.0, 1.1); g.closePath(); g.fill();
          g.strokeStyle = "rgba(0,0,0,0.25)"; g.lineWidth = 0.03; g.beginPath(); g.moveTo(0.62, 0); g.lineTo(1.0, 0.72); g.stroke();
          g.strokeStyle = "#f4f4f4"; g.lineWidth = 0.04;
          g.beginPath(); g.moveTo(0.2, 0.0); g.lineTo(0.94, 1.02); g.stroke();
          g.beginPath(); g.moveTo(0.33, 0.0); g.lineTo(0.97, 0.88); g.stroke();
        });
        g.fillStyle = rbCss(rbMenos(c.lenco, 0.15)); g.beginPath(); g.moveTo(0.72, 0.12); g.lineTo(1.28, 0.12); g.lineTo(1.0, 1.0); g.closePath(); g.fill();
        g.fillStyle = "rgba(255,255,255,0.12)"; g.beginPath(); g.moveTo(0.78, 0.14); g.lineTo(0.98, 0.14); g.lineTo(0.96, 0.7); g.closePath(); g.fill();
        if (c.distintivo) { g.fillStyle = rbCss(c.distintivo); g.beginPath(); g.arc(1.52, 0.85, 0.1, 0, 7); g.fill(); g.fillStyle = "rgba(255,255,255,0.6)"; g.beginPath(); g.arc(1.49, 0.82, 0.035, 0, 7); g.fill(); }
        g.strokeStyle = "rgba(0,0,0,0.18)"; g.lineWidth = 0.02; g.beginPath(); g.moveTo(0, h - 0.06); g.lineTo(w, h - 0.06); g.stroke();
      },
      torsoB(g, w, h, c) {
        rbTecido(g, w, h, c.camisa, { sem: 12 });
        g.fillStyle = rbCss(c.gola); g.beginPath(); g.moveTo(0.08, 0); g.lineTo(w - 0.08, 0); g.lineTo(w - 0.08, 0.72); g.quadraticCurveTo(w - 0.3, 1.0, w - 0.55, 1.0); g.lineTo(0.55, 1.0); g.quadraticCurveTo(0.3, 1.0, 0.08, 0.72); g.closePath(); g.fill();
        g.strokeStyle = "#f4f4f4"; g.lineWidth = 0.04;
        g.beginPath(); g.moveTo(0.2, 0.0); g.lineTo(0.2, 0.7); g.quadraticCurveTo(0.35, 0.88, 0.6, 0.88); g.lineTo(w - 0.6, 0.88); g.quadraticCurveTo(w - 0.35, 0.88, w - 0.2, 0.7); g.lineTo(w - 0.2, 0); g.stroke();
        g.beginPath(); g.moveTo(0.32, 0.0); g.lineTo(0.32, 0.66); g.quadraticCurveTo(0.42, 0.76, 0.62, 0.76); g.lineTo(w - 0.62, 0.76); g.quadraticCurveTo(w - 0.42, 0.76, w - 0.32, 0.66); g.lineTo(w - 0.32, 0); g.stroke();
        g.fillStyle = "rgba(0,0,0,0.15)"; g.fillRect(0.1, 0.94, w - 0.2, 0.06);
      },
      manga(g, w, h, c) {
        rbTecido(g, w, h, c.camisa, { sem: 13 });
        for (let i = 0; i < 3; i++) { g.fillStyle = rbCss(c.listras); g.fillRect(0, 0.46 + i * 0.12, w, 0.06); }
        g.fillStyle = rbCss(c.punho || 0xdfe6f5); g.fillRect(0, h - 0.1, w, 0.1);
        g.fillStyle = "rgba(0,0,0,0.2)"; g.fillRect(0, h - 0.12, w, 0.025);
      },
      coxa(g, w, h, c) {
        rbTecido(g, w, h, c.calcas, { sem: 14 });
        g.strokeStyle = "rgba(0,0,0,0.3)"; g.lineWidth = 0.025; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
        g.strokeStyle = "rgba(255,255,255,0.12)"; g.lineWidth = 0.02; g.beginPath(); g.moveTo(w / 2 + 0.03, 0); g.lineTo(w / 2 + 0.03, h); g.stroke();
        rbCostura(g, 0.12, 0, 0.12, h, rbMais(c.calcas, 0.4), 0.5);
      },
      canela(g, w, h, c) {
        rbTecido(g, w, h, c.calcas, { sem: 15 });
        g.strokeStyle = "rgba(0,0,0,0.3)"; g.lineWidth = 0.025; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h - 0.26); g.stroke();
        const y0 = h - 0.26;
        g.fillStyle = rbCss(c.bainha); g.fillRect(0, y0, w, 0.26);
        const gr = g.createLinearGradient(0, y0, 0, h); gr.addColorStop(0, "rgba(0,0,0,0.3)"); gr.addColorStop(0.25, "rgba(255,255,255,0.1)"); gr.addColorStop(1, "rgba(0,0,0,0.25)"); g.fillStyle = gr; g.fillRect(0, y0, w, 0.26);
        rbRuido(g, w, 0.26, 0.05, 3);
        rbCostura(g, 0, y0 + 0.05, w, y0 + 0.05, rbMenos(c.bainha, 0.4));
      },
      pe(g, w, h, c) {
        rbCouro(g, w, h, c.sapatos, { luz: 0.2 });
        g.fillStyle = rbCss(c.sola); g.fillRect(0, h - 0.07, w, 0.07);
        g.strokeStyle = "rgba(255,255,255,0.25)"; g.lineWidth = 0.02; g.beginPath(); g.moveTo(0.08, 0.06); g.lineTo(w - 0.08, 0.06); g.stroke();
      },
      peTopo(g, w, h, c) {
        rbCouro(g, w, h, c.sapatos, { luz: 0.2 });
        g.strokeStyle = "rgba(255,255,255,0.7)"; g.lineWidth = 0.025;
        for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(0.3, 0.22 + i * 0.1); g.lineTo(w - 0.3, 0.3 + i * 0.1); g.stroke(); g.beginPath(); g.moveTo(w - 0.3, 0.22 + i * 0.1); g.lineTo(0.3, 0.3 + i * 0.1); g.stroke(); }
      },
    };

    RB_ROUPA.mago = {
      torsoF(g, w, h, c) {
        rbTecido(g, w, h, c.camisa, { sem: 21 });
        const ouro = rbCss(c.gola);
        g.fillStyle = ouro; g.fillRect(0, 0, w, 0.26);
        g.fillStyle = "rgba(0,0,0,0.2)"; g.fillRect(0, 0.26, w, 0.03);
        g.strokeStyle = rbCss(rbMenos(c.gola, 0.5)); g.lineWidth = 0.03;
        for (let x = 0.12; x < w; x += 0.2) { g.beginPath(); g.moveTo(x, 0.06); g.lineTo(x + 0.06, 0.2); g.moveTo(x + 0.1, 0.06); g.lineTo(x + 0.04, 0.2); g.stroke(); }
        g.fillStyle = ouro; g.fillRect(w / 2 - 0.04, 0.26, 0.08, h - 0.26);
        for (let i = 0; i < 5; i++) { g.fillStyle = rbCss(rbMais(c.gola, 0.3)); g.beginPath(); g.arc(w / 2, 0.5 + i * 0.22, 0.05, 0, 7); g.fill(); }
        g.strokeStyle = rbCss(c.gola, 0.8); g.lineWidth = 0.04; g.beginPath(); g.moveTo(0, h - 0.05); g.lineTo(w, h - 0.05); g.stroke();
        for (const s of [-1, 1]) { g.strokeStyle = rbCss(c.gola, 0.6); g.lineWidth = 0.025; g.beginPath(); g.moveTo(w / 2 + s * 0.5, 0.3); g.quadraticCurveTo(w / 2 + s * 0.7, 0.9, w / 2 + s * 0.5, h); g.stroke(); }
      },
      torsoB(g, w, h, c) {
        rbTecido(g, w, h, c.camisa, { sem: 22 });
        g.fillStyle = rbCss(c.gola); g.fillRect(0, 0, w, 0.22);
        g.strokeStyle = rbCss(c.gola); g.lineWidth = 0.04; g.beginPath(); g.arc(w / 2, 0.85, 0.5, 0, 7); g.stroke();
        g.lineWidth = 0.03; g.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 4 * Math.PI / 5; const x = w / 2 + Math.cos(a) * 0.42, y = 0.85 + Math.sin(a) * 0.42; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.closePath(); g.stroke();
      },
      manga(g, w, h, c) {
        rbTecido(g, w, h, c.camisa, { sem: 23 });
        g.strokeStyle = rbCss(c.gola, 0.7); g.lineWidth = 0.03;
        for (const x of [0.25, 0.75]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
      },
      antebraco(g, w, h, c) {
        rbTecido(g, w, h, c.camisa, { sem: 24 });
        g.fillStyle = rbCss(c.gola); g.fillRect(0, h - 0.22, w, 0.22);
        g.strokeStyle = rbCss(rbMenos(c.gola, 0.5)); g.lineWidth = 0.02; for (let x = 0.08; x < w; x += 0.16) { g.beginPath(); g.moveTo(x, h - 0.2); g.lineTo(x + 0.05, h - 0.04); g.stroke(); }
      },
      coxa(g, w, h, c) {
        rbTecido(g, w, h, c.calcas, { sem: 25, pregas: 0 });
        g.strokeStyle = "rgba(0,0,0,0.22)"; g.lineWidth = 0.03;
        for (let x = 0.15; x < w; x += 0.2) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (x - w / 2) * 0.1, h); g.stroke(); }
      },
      canela(g, w, h, c) {
        rbTecido(g, w, h, c.calcas, { sem: 26, pregas: 0 });
        g.strokeStyle = "rgba(0,0,0,0.22)"; g.lineWidth = 0.03;
        for (let x = 0.15; x < w; x += 0.2) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (x - w / 2) * 0.1, h); g.stroke(); }
        g.fillStyle = rbCss(c.bainha); g.fillRect(0, h - 0.2, w, 0.2);
        g.strokeStyle = rbCss(rbMenos(c.bainha, 0.5)); g.lineWidth = 0.02; for (let x = 0.08; x < w; x += 0.16) { g.beginPath(); g.moveTo(x, h - 0.18); g.lineTo(x + 0.06, h - 0.03); g.stroke(); }
      },
      pe(g, w, h, c) { rbCouro(g, w, h, c.sapatos); g.fillStyle = rbCss(c.sola); g.fillRect(0, h - 0.06, w, 0.06); g.fillRect(0, 0, w, 0.04); },
    };

    RB_ROUPA.esqueleto = {
      torsoF(g, w, h, c) {
        rbBase(g, w, h, c.escuro, { luz: 0.05, sombra: 0.4, borda: 0.3 });
        const osso = c.osso;
        const arco = (y, larg, esp) => {
          for (const s of [-1, 1]) {
            g.lineCap = "round";
            g.strokeStyle = "rgba(0,0,0,0.55)"; g.lineWidth = esp + 0.05; g.beginPath(); g.moveTo(w / 2 + s * 0.1, y + 0.04); g.quadraticCurveTo(w / 2 + s * larg * 0.55, y - 0.06, w / 2 + s * larg, y + 0.26); g.stroke();
            g.strokeStyle = rbCss(osso); g.lineWidth = esp; g.beginPath(); g.moveTo(w / 2 + s * 0.1, y); g.quadraticCurveTo(w / 2 + s * larg * 0.55, y - 0.1, w / 2 + s * larg, y + 0.22); g.stroke();
            g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = esp * 0.28; g.beginPath(); g.moveTo(w / 2 + s * 0.1, y - 0.03); g.quadraticCurveTo(w / 2 + s * larg * 0.55, y - 0.13, w / 2 + s * larg, y + 0.18); g.stroke();
          }
        };
        for (let i = 0; i < 5; i++) arco(0.4 + i * 0.22, 0.88 - i * 0.04, 0.12);
        g.fillStyle = rbCss(osso); g.beginPath(); g.roundRect ? g.roundRect(w / 2 - 0.09, 0.22, 0.18, 1.0, 0.08) : g.rect(w / 2 - 0.09, 0.22, 0.18, 1.0); g.fill();
        g.strokeStyle = rbCss(osso); g.lineWidth = 0.13; g.lineCap = "round"; g.beginPath(); g.moveTo(0.1, 0.18); g.quadraticCurveTo(w / 2, 0.02, w - 0.1, 0.18); g.stroke();
        g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = 0.03; g.beginPath(); g.moveTo(0.1, 0.14); g.quadraticCurveTo(w / 2, -0.02, w - 0.1, 0.14); g.stroke();
      },
      torsoB(g, w, h, c) {
        rbBase(g, w, h, c.escuro, { luz: 0.05, sombra: 0.4, borda: 0.3 });
        g.lineCap = "round";
        for (let i = 0; i < 9; i++) { g.fillStyle = rbCss(c.osso); g.fillRect(w / 2 - 0.12, 0.1 + i * 0.16, 0.24, 0.12); g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(w / 2 - 0.12, 0.2 + i * 0.16, 0.24, 0.03); }
        for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { g.strokeStyle = rbCss(c.osso); g.lineWidth = 0.1; g.beginPath(); g.moveTo(w / 2 + s * 0.14, 0.5 + i * 0.2); g.quadraticCurveTo(w / 2 + s * 0.6, 0.4 + i * 0.2, w / 2 + s * 0.85, 0.65 + i * 0.2); g.stroke(); }
        for (const s of [-1, 1]) { g.fillStyle = rbCss(rbMenos(c.osso, 0.1)); g.beginPath(); g.moveTo(w / 2 + s * 0.3, 0.2); g.lineTo(w / 2 + s * 0.85, 0.3); g.lineTo(w / 2 + s * 0.6, 0.8); g.closePath(); g.fill(); }
      },
      torsoS(g, w, h, c) {
        rbBase(g, w, h, c.escuro, { luz: 0.05, sombra: 0.4, borda: 0.3 });
        for (let i = 0; i < 5; i++) { g.fillStyle = rbCss(c.osso); g.fillRect(0.15, 0.4 + i * 0.22, w - 0.3, 0.1); }
      },
      baixoF(g, w, h, c) {
        rbOsso(g, w, h, c.osso);
        g.fillStyle = "rgba(0,0,0,0.6)"; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(w / 2 + s * 0.4, h * 0.55, 0.16, 0.12, 0, 0, 7); g.fill(); }
      },
      osso(g, w, h, c) { rbOsso(g, w, h, c.osso); },
      ossoNo(g, w, h, c) { rbBase(g, w, h, c.escuro, { luz: 0.05, sombra: 0.35, borda: 0.3 }); },
    };

    RB_ROUPA.cavaleiro = {
      torsoF(g, w, h, c) {
        rbMetal(g, w, h, c.camisa, { rebites: false });
        g.strokeStyle = "rgba(0,0,0,0.35)"; g.lineWidth = 0.03; g.beginPath(); g.moveTo(0, 0.3); g.quadraticCurveTo(w / 2, 0.42, w, 0.3); g.stroke();
        const t = c.armadura.tabardo;
        g.fillStyle = rbCss(t); g.fillRect(0.5, 0.3, w - 1.0, h - 0.3);
        const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "rgba(255,255,255,0.12)"); gr.addColorStop(1, "rgba(0,0,0,0.3)"); g.fillStyle = gr; g.fillRect(0.5, 0.3, w - 1.0, h - 0.3);
        g.strokeStyle = rbCss(c.armadura.emblema); g.lineWidth = 0.04; g.strokeRect(0.58, 0.36, w - 1.16, h - 0.42);
        g.fillStyle = rbCss(c.armadura.emblema); g.fillRect(w / 2 - 0.07, 0.5, 0.14, 0.95); g.fillRect(w / 2 - 0.3, 0.72, 0.6, 0.13);
        g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(w / 2 - 0.07, 0.5, 0.04, 0.95); g.fillRect(w / 2 - 0.3, 0.72, 0.6, 0.035);
        rbRuido(g, w, h, 0.04, 2);
        for (const x of [0.2, w - 0.2]) for (const y of [0.55, 1.05, 1.45]) { g.fillStyle = rbCss(rbMenos(c.camisa, 0.4)); g.beginPath(); g.arc(x, y, 0.045, 0, 7); g.fill(); g.fillStyle = "rgba(255,255,255,0.5)"; g.beginPath(); g.arc(x - 0.012, y - 0.012, 0.018, 0, 7); g.fill(); }
      },
      torsoB(g, w, h, c) {
        rbMetal(g, w, h, c.camisa, { rebites: false });
        g.strokeStyle = "rgba(0,0,0,0.4)"; g.lineWidth = 0.04; g.beginPath(); g.moveTo(w / 2, 0.1); g.lineTo(w / 2, h); g.stroke();
        const t = c.armadura.tabardo; g.fillStyle = rbCss(t); g.fillRect(0.5, 0.4, w - 1.0, h - 0.4);
        rbRuido(g, w, h, 0.04, 3);
      },
      torsoS(g, w, h, c) { rbMetal(g, w, h, c.camisa); g.strokeStyle = "rgba(0,0,0,0.3)"; g.lineWidth = 0.03; for (let y = 0.4; y < h; y += 0.4) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } },
      manga(g, w, h, c) {   // cota de malha
        rbBase(g, w, h, rbMenos(c.camisa, 0.35), { luz: 0.1, sombra: 0.35, borda: 0.25 });
        g.strokeStyle = "rgba(220,228,240,0.28)"; g.lineWidth = 0.014;
        for (let y = 0.04; y < h; y += 0.07) for (let x = (Math.round(y / 0.07) % 2) * 0.035; x < w; x += 0.07) { g.beginPath(); g.arc(x, y, 0.03, 0, 7); g.stroke(); }
      },
      antebraco(g, w, h, c) {
        rbMetal(g, w, h, c.camisa); g.fillStyle = rbCss(c.punho || 0x7e8aa0); g.fillRect(0, 0, w, 0.14); g.fillRect(0, h - 0.12, w, 0.12);
      },
      coxa(g, w, h, c) { rbTecido(g, w, h, c.calcas, { sem: 33 }); rbCostura(g, 0.2, 0, 0.2, h, 0x8a96aa, 0.5); },
      canela(g, w, h, c) { rbMetal(g, w, h, c.greaves || c.camisa); g.strokeStyle = "rgba(0,0,0,0.3)"; g.lineWidth = 0.03; g.beginPath(); g.moveTo(w / 2, 0.1); g.lineTo(w / 2, h - 0.1); g.stroke(); },
      pe(g, w, h, c) { rbMetal(g, w, h, rbMenos(c.camisa, 0.4), { rebites: false }); },
    };

    RB_ROUPA.viking = {
      torsoF(g, w, h, c) {
        rbCouro(g, w, h, c.camisa, { luz: 0.16 });
        g.strokeStyle = "rgba(0,0,0,0.4)"; g.lineWidth = 0.03; g.beginPath(); g.moveTo(w / 2, 0.15); g.lineTo(w / 2, h); g.stroke();
        rbCostura(g, w / 2 - 0.1, 0.15, w / 2 - 0.1, h, 0xd9c9a0, 0.7); rbCostura(g, w / 2 + 0.1, 0.15, w / 2 + 0.1, h, 0xd9c9a0, 0.7);
        g.fillStyle = "rgba(0,0,0,0.45)"; g.beginPath(); g.moveTo(w / 2 - 0.34, 0); g.lineTo(w / 2 + 0.34, 0); g.lineTo(w / 2, 0.62); g.closePath(); g.fill();
        g.strokeStyle = "#e0d2ac"; g.lineWidth = 0.03; g.lineCap = "round";
        for (let i = 0; i < 4; i++) { const y = 0.1 + i * 0.13, ww = 0.3 - i * 0.06; g.beginPath(); g.moveTo(w / 2 - ww, y); g.lineTo(w / 2 + ww, y + 0.1); g.moveTo(w / 2 + ww, y); g.lineTo(w / 2 - ww, y + 0.1); g.stroke(); }
        for (const x of [0.28, w - 0.28]) rbCostura(g, x, 0.1, x, h, 0xd9c9a0, 0.5);
      },
      torsoB(g, w, h, c) { rbCouro(g, w, h, c.camisa, { luz: 0.14 }); g.strokeStyle = "rgba(0,0,0,0.35)"; g.lineWidth = 0.03; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke(); },
      torsoS(g, w, h, c) { rbCouro(g, w, h, c.camisa); rbCostura(g, 0.5, 0, 0.5, h, 0xd9c9a0, 0.5); },
      manga(g, w, h, c) { rbCouro(g, w, h, c.camisa); g.fillStyle = rbCss(c.punho); g.fillRect(0, h - 0.18, w, 0.18); rbCostura(g, 0, h - 0.2, w, h - 0.2, 0xd9c9a0, 0.7); },
      coxa(g, w, h, c) { rbTecido(g, w, h, c.calcas, { sem: 41 }); g.strokeStyle = "rgba(0,0,0,0.16)"; g.lineWidth = 0.02; for (let x = 0; x < w; x += 0.1) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 0.3, h); g.stroke(); } },
      canela(g, w, h, c) {
        rbTecido(g, w, h, c.calcas, { sem: 42 });
        for (let i = 0; i < 6; i++) { g.fillStyle = rbCss(0x6b4a2b); g.beginPath(); g.moveTo(0, 0.05 + i * 0.12); g.lineTo(w, 0.14 + i * 0.12); g.lineTo(w, 0.19 + i * 0.12); g.lineTo(0, 0.1 + i * 0.12); g.closePath(); g.fill(); }
        rbRuido(g, w, h, 0.05, 5);
      },
      pe(g, w, h, c) { rbPelo(g, w, h, c.sapatos); },
      antebraco(g, w, h, c) {
        rbPele(g, w, h, c.pele);
        g.fillStyle = rbCss(0x3a2a1c); g.fillRect(0, 0.26, w, h - 0.26); rbRuido(g, w, h, 0.05, 4);
        for (const x of [0.2, 0.5, 0.8]) { g.fillStyle = "#c9a84a"; g.beginPath(); g.arc(x, 0.48, 0.04, 0, 7); g.fill(); }
        rbCostura(g, 0, 0.3, w, 0.3, 0xd9c9a0, 0.6);
      },
    };

    RB_ROUPA.demonio = {
      torsoF(g, w, h, c) {
        rbPele(g, w, h, c.pele, { sombra: 0.3 });
        g.strokeStyle = "rgba(60,0,0,0.5)"; g.lineWidth = 0.04; g.lineCap = "round";
        for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2 + s * 0.04, 0.35); g.quadraticCurveTo(w / 2 + s * 0.5, 0.72, w / 2 + s * 0.88, 0.38); g.stroke(); g.fillStyle = "rgba(255,120,120,0.12)"; g.beginPath(); g.ellipse(w / 2 + s * 0.46, 0.5, 0.36, 0.2, 0, 0, 7); g.fill(); }
        g.strokeStyle = "rgba(60,0,0,0.55)"; g.lineWidth = 0.03;
        g.beginPath(); g.moveTo(w / 2, 0.45); g.lineTo(w / 2, h - 0.05); g.stroke();
        for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(w / 2 - 0.5, 0.95 + i * 0.2); g.lineTo(w / 2 + 0.5, 0.95 + i * 0.2); g.stroke(); }
        for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { g.fillStyle = "rgba(255,150,150,0.10)"; g.beginPath(); g.ellipse(w / 2 + s * 0.25, 1.05 + i * 0.2 - 0.0, 0.2, 0.07, 0, 0, 7); g.fill(); }
        g.strokeStyle = "rgba(255,210,58,0.85)"; g.lineWidth = 0.025;
        for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2 + s * 0.75, 0.2); g.quadraticCurveTo(w / 2 + s * 0.9, 0.55, w / 2 + s * 0.72, 0.9); g.stroke(); g.beginPath(); g.arc(w / 2 + s * 0.8, 0.28, 0.07, 0, 7); g.stroke(); }
      },
      torsoB(g, w, h, c) {
        rbPele(g, w, h, c.pele, { sombra: 0.3 });
        g.strokeStyle = "rgba(60,0,0,0.5)"; g.lineWidth = 0.04; g.lineCap = "round";
        g.beginPath(); g.moveTo(w / 2, 0.1); g.lineTo(w / 2, h - 0.05); g.stroke();
        for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2 + s * 0.12, 0.25); g.quadraticCurveTo(w / 2 + s * 0.8, 0.45, w / 2 + s * 0.5, 1.0); g.stroke(); g.fillStyle = "rgba(255,150,150,0.1)"; g.beginPath(); g.ellipse(w / 2 + s * 0.5, 0.7, 0.3, 0.38, 0, 0, 7); g.fill(); }
      },
      manga(g, w, h, c) {
        rbPele(g, w, h, c.pele, { sombra: 0.28 });
        g.fillStyle = "rgba(255,150,150,0.12)"; g.beginPath(); g.ellipse(w / 2, 0.45, 0.32, 0.3, 0, 0, 7); g.fill();
        g.strokeStyle = "rgba(60,0,0,0.45)"; g.lineWidth = 0.03; g.beginPath(); g.moveTo(0.2, 0.15); g.quadraticCurveTo(0.5, 0.6, 0.2, 0.95); g.stroke();
      },
      antebraco(g, w, h, c) {
        rbPele(g, w, h, c.pele, { sombra: 0.28 });
        g.strokeStyle = "rgba(255,210,58,0.85)"; g.lineWidth = 0.025; g.beginPath(); g.moveTo(0.2, 0.1); g.lineTo(0.5, 0.3); g.lineTo(0.3, 0.5); g.lineTo(0.7, 0.62); g.stroke();
      },
      coxa(g, w, h, c) { rbTecido(g, w, h, c.calcas, { sem: 51, pregas: 3 }); },
      canela(g, w, h, c) {
        rbTecido(g, w, h, c.calcas, { sem: 52, pregas: 3 });
        g.fillStyle = rbCss(c.bainha); g.fillRect(0, h - 0.2, w, 0.2);
        g.fillStyle = rbCss(rbMenos(c.calcas, 0.4)); for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(0.1 + i * 0.22, h - 0.2); g.lineTo(0.21 + i * 0.22, h - 0.36); g.lineTo(0.32 + i * 0.22, h - 0.2); g.closePath(); g.fill(); }
        g.fillStyle = rbCss(c.bainha); for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(0.14 + i * 0.22, h - 0.2); g.lineTo(0.21 + i * 0.22, h - 0.3); g.lineTo(0.28 + i * 0.22, h - 0.2); g.closePath(); g.fill(); }
      },
      pe(g, w, h, c) { rbCouro(g, w, h, c.sapatos); g.fillStyle = rbCss(c.sola); g.fillRect(0, h - 0.07, w, 0.07); },
    };

    // ---------- rosto, emblemas e tatuagem ----------
    function rostoRB(estilo, cicatriz) {
      try {
        const c = document.createElement("canvas");
        c.width = c.height = 256;
        const g = c.getContext("2d");
        g.scale(2, 2);
        g.lineCap = "round";
        g.fillStyle = "rgba(255,110,110,0.20)";
        for (const x of [26, 102]) { g.beginPath(); g.ellipse(x, 84, 12, 7, 0, 0, 7); g.fill(); }
        g.fillStyle = "#14141a"; g.strokeStyle = "#14141a";
        const olho = (x, ang) => {
          g.save(); g.translate(x, 58); g.rotate(ang);
          g.beginPath(); g.ellipse(0, 0, 8.5, 13, 0, 0, 7); g.fill();
          g.fillStyle = "#fff"; g.beginPath(); g.arc(3, -5, 3.4, 0, 7); g.fill(); g.beginPath(); g.arc(-3, 5, 1.6, 0, 7); g.fill();
          g.restore(); g.fillStyle = "#14141a";
        };
        g.lineWidth = 5;
        if (estilo === "feroz") {
          olho(42, 0.2); olho(86, -0.2);
          g.beginPath(); g.moveTo(26, 36); g.lineTo(56, 47); g.stroke();
          g.beginPath(); g.moveTo(102, 36); g.lineTo(72, 47); g.stroke();
          g.beginPath(); g.moveTo(48, 90); g.quadraticCurveTo(64, 80, 80, 90); g.stroke();
        } else if (estilo === "serio") {
          olho(42, 0); olho(86, 0);
          g.beginPath(); g.moveTo(28, 40); g.lineTo(56, 40); g.stroke();
          g.beginPath(); g.moveTo(72, 40); g.lineTo(100, 40); g.stroke();
          g.beginPath(); g.moveTo(52, 88); g.lineTo(76, 88); g.stroke();
        } else {
          olho(42, 0); olho(86, 0);
          g.beginPath(); g.moveTo(30, 40); g.quadraticCurveTo(42, 34, 54, 40); g.stroke();
          g.beginPath(); g.moveTo(74, 40); g.quadraticCurveTo(86, 34, 98, 40); g.stroke();
          g.beginPath(); g.arc(64, 74, 22, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
        }
        if (cicatriz) { g.strokeStyle = "#b33"; g.lineWidth = 4; g.beginPath(); g.moveTo(96, 62); g.lineTo(108, 96); g.stroke(); g.strokeStyle = "rgba(255,200,200,0.6)"; g.lineWidth = 1.5; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(93 + i * 4, 72 + i * 8); g.lineTo(104 + i * 4, 70 + i * 8); g.stroke(); } }
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        return new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
      } catch (e) { return null; }
    }
    function emblemaRB(texto, fundo, cor) {
      try {
        const c = document.createElement("canvas");
        c.width = 256; c.height = 112;
        const g = c.getContext("2d");
        g.fillStyle = fundo; g.fillRect(0, 0, 256, 112);
        g.fillStyle = cor; g.textAlign = "center"; g.font = "bold 46px sans-serif";
        g.fillText(texto, 128, 98);
        g.strokeStyle = cor; g.lineWidth = 7; g.beginPath(); g.arc(128, 34, 13, 0, 7); g.stroke();
        g.beginPath(); g.moveTo(128, 47); g.lineTo(128, 74); g.moveTo(108, 60); g.lineTo(148, 60); g.stroke();
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        return new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.42), new THREE.MeshBasicMaterial({ map: t }));
      } catch (e) { return null; }
    }
    function tatuagemRB(cor) {
      try {
        const c = document.createElement("canvas");
        c.width = 128; c.height = 96;
        const g = c.getContext("2d");
        g.strokeStyle = cor; g.lineWidth = 7; g.lineCap = "round";
        g.beginPath(); g.arc(40, 48, 26, 0.3, 5.6); g.stroke();
        g.beginPath(); g.arc(40, 48, 11, 0, 7); g.stroke();
        g.beginPath(); g.moveTo(66, 30); g.quadraticCurveTo(100, 10, 118, 40); g.quadraticCurveTo(100, 60, 80, 80); g.stroke();
        g.beginPath(); g.moveTo(64, 62); g.lineTo(96, 84); g.stroke();
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        return new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.68), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.9 }));
      } catch (e) { return null; }
    }

    // ---------- os bonecos (cada um é uma "receita"; podes mudar cores e peças à vontade) ----------
    const ROBLOX_PRESETS = {
      marinheiro: {
        roupa: "marinheiro",
        pele: 0xf0d2bf, camisa: 0xf6f6f6, mangas: "curtas", punho: 0xdfe6f5, listras: 0x1d4fa8,
        gola: 0x1d4fa8, lenco: 0x1d4fa8, distintivo: 0xe8c14a, tatuagem: "#2a2f55",
        calcas: 0x1c2f8a, bainha: 0x86a3e8, sapatos: 0x6a4630, sola: 0xdccdb0,
        cinto: 0x3a2a1c, rosto: "normal",
        cabelo: { tipo: "espetado", cor: 0xc9a2f2 },
        chapeu: { tipo: "marinha", texto: "MARINE" },
      },
      mago: {
        roupa: "mago",
        pele: 0xf5d3b3, camisa: 0x5b3a9a, mangas: "longas", punho: 0xe8c14a, punhoLargo: true,
        gola: 0xe8c14a, calcas: 0x4b2e83, largas: true, bainha: 0xe8c14a, sapatos: 0x2a1f4a, sola: 0xe8c14a,
        faixa: { cor: 0xe8c14a, larga: false }, rosto: "normal", barba: 0xe6e8ee, pingente: 0x59c8ff,
        mantoCurto: 0x3b2470, bolsas: 0x6b4a2b,
        cabelo: { tipo: "longo", cor: 0xe6e8ee },
        chapeu: { tipo: "bruxo", cor: 0x4b2e83 },
      },
      esqueleto: {
        roupa: "esqueleto", esqueleto: true,
        pele: 0xe7e2d1, osso: 0xe7e2d1, escuro: 0x1d1d26, camisa: 0x1d1d26, calcas: 0xe7e2d1,
        trapos: 0x5a1f1f, brilho: 0x6fe6ff, rosto: "nenhum", capa: 0x3a1a1a,
        ombreira: { lado: "E", cor: 0x7a7f88 },
        cabelo: null, chapeu: { tipo: "elmo", cor: 0x7a7f88, enferrujado: true },
      },
      cavaleiro: {
        roupa: "cavaleiro",
        pele: 0xf0cfb4, camisa: 0xaab6c8, mangas: "longas", mangaCor: 0x8c97a8, punho: 0x7e8aa0,
        calcas: 0x2a2f3a, greaves: 0xaab6c8, sapatos: 0x3a3f4c, sola: 0x20232b, luvas: 0xaab6c8,
        armadura: { tabardo: 0x1f3f8a, emblema: 0xe8c14a }, ombreiras: 0xc3cddd,
        cinto: 0x3a2a1c, capa: 0x8a1c1c, rosto: "serio",
        cabelo: null, chapeu: { tipo: "elmo", cor: 0xc3cddd, pluma: 0xc0281e, viseira: true },
      },
      viking: {
        roupa: "viking",
        pele: 0xe3b48f, camisa: 0x6b4a2b, mangas: "curtas", punho: 0x3a2a1c,
        peludo: 0xe9dfc9, calcas: 0x5a5a4a, sapatos: 0xcfc5ae, sola: 0x3a2a1c, botasPeludas: true,
        cinto: 0x2a1f16, bandoleira: 0x2a1f16, rosto: "feroz", cicatriz: true,
        barbaViking: 0xd9a441, tranças: true, bandagens: true,
        cabelo: { tipo: "longo", cor: 0xd9a441 },
        chapeu: { tipo: "viking", cor: 0x8d939c },
      },
      demonio: {
        roupa: "demonio",
        pele: 0xb83232, camisa: 0xb83232, mangas: "nenhuma", calcas: 0x2b1b3a, largas: true, bainha: 0xe8c14a,
        sapatos: 0x1a1220, sola: 0xe8c14a, cinto: 0xe8c14a, rosto: "nenhum", olhosBrilho: 0xffd23a, presas: true,
        abdomen: true, arneses: 0x1a1220, bracadeiras: 0xe8c14a, espinhos: 0x1a1220, chifres: { cor: 0x2b1b2b, ponta: 0xe8c14a },
        cauda: 0xb83232, faixa: { cor: 0x6a1d1d, larga: false },
        cabelo: { tipo: "juba", cor: 0xf2f2f2 }, chapeu: null,
      },
    };
    for (const k of Object.keys(ROBLOX_PRESETS)) ROBLOX_PRESETS[k].id = k;

    function construirRoblox(cfg) {
      const id = cfg.id || "x";
      const R = RB_ROUPA[cfg.roupa] || {};
      const mat = (cor, extra) => new THREE.MeshStandardMaterial({ color: cor, roughness: 0.6, metalness: 0, ...extra });
      const M = (tex, cor, extra) => (tex ? mat(0xffffff, { map: tex, ...extra }) : mat(cor, extra));
      const P = (nome, w, h, def) => { const fn = R[nome] || def; return rbTex(id + "|" + nome + "|" + w + "x" + h, w, h, (g, ww, hh) => fn(g, ww, hh, cfg)); };
      const PAINT = { tec: rbTecido, cou: rbCouro, met: rbMetal, osso: rbOsso, pelo: rbPelo, cab: rbCabelo };
      const mt = (tipo, cor, extra) => {
        if (tipo === "liso") return mat(cor, extra);
        const tex = rbTex(id + "|" + tipo + "|" + cor.toString(16), 1, 1, (g, w, h) => PAINT[tipo](g, w, h, cor));
        return M(tex, cor, extra);
      };
      const caixa = (w, h, d, cor, x = 0, y = 0, z = 0, r = 0.1, extra, seg = 2) => {
        const rr = Math.max(0.004, Math.min(r, w / 2 - 0.004, h / 2 - 0.004, d / 2 - 0.004));
        const { tipo: tp, ...resto } = extra || {};
        const mm = typeof cor === "number" ? mt(tp || "tec", cor, resto) : cor;
        const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, seg, rr), mm);
        m.position.set(x, y, z);
        m.castShadow = true;
        return m;
      };
      const metal = (w, h, d, cor, x, y, z, r) => caixa(w, h, d, cor, x, y, z, r, { tipo: "met", roughness: 0.42 });
      const luz = (w, h, d, cor, x, y, z, r) => caixa(w, h, d, cor, x, y, z, r, { tipo: "liso", emissive: cor, emissiveIntensity: 1.6, roughness: 0.4 });
      const faces = (F, B, L, Rr, T, D) => [L, Rr, T, D, F, B];   // L = lado +X (esquerda do boneco), R = lado -X
      const cone = (pai, cor, raio, alt, x, y, z, dx, dy, dz, lados = 8, curva = 0) => {
        const geo = new THREE.ConeGeometry(raio, alt, lados, 5);
        if (curva) { const pos = geo.attributes.position; for (let i = 0; i < pos.count; i++) { const t = (pos.getY(i) + alt / 2) / alt; pos.setX(i, pos.getX(i) + curva * t * t * alt); } geo.computeVertexNormals(); }
        const m = new THREE.Mesh(geo, typeof cor === "number" ? mat(cor) : cor);
        const dir = new THREE.Vector3(dx, dy, dz).normalize();
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        m.position.set(x, y, z).addScaledVector(dir, alt / 2 - 0.04);
        m.castShadow = true; pai.add(m); return m;
      };
      const piv = (pai, x, y, z) => { const p = new THREE.Group(); p.position.set(x, y, z); pai.add(p); return p; };
      const defCam = (g, w, h, c) => rbTecido(g, w, h, c.camisa);
      const defPele = (g, w, h, c) => rbPele(g, w, h, c.pele);
      const defCalca = (g, w, h, c) => rbTecido(g, w, h, c.calcas);
      const defSap = (g, w, h, c) => rbCouro(g, w, h, c.sapatos || 0x3a2a1c);
      const pele = cfg.pele, camisa = cfg.camisa, calcas = cfg.calcas;
      const mangaCor = cfg.mangaCor || camisa;
      const lar = cfg.largas ? 1.16 : 1.0;
      const esq = !!cfg.esqueleto;
      const raiz = new THREE.Group();
      const corpo = piv(raiz, 0, 2.0, 0);
      const cintura = piv(corpo, 0, 0.4, 0);
      const pescoco = piv(cintura, 0, 1.6, 0);
      const corCam = esq ? cfg.escuro : camisa;

      // ---------- tronco ----------
      const tw = esq ? 1.7 : 2, td = esq ? 0.8 : 1;
      const tF = M(P("torsoF", tw, 1.6, cfg.abdomen ? R.torsoF : defCam), corCam), tB = M(P("torsoB", tw, 1.6, cfg.abdomen ? R.torsoB : defCam), corCam);
      const tS = M(P("torsoS", td, 1.6, defCam), corCam), tT = M(P("torsoT", tw, td, defCam), corCam);
      cintura.add(caixa(tw, 1.6, td, faces(tF, tB, tS, tS, tT, tT), 0, 0.8, 0, 0.22, undefined, 3));
      const bw = esq ? 1.4 : 2, bd = esq ? 0.8 : 1;
      const bF = M(P("baixoF", bw, 0.4, defCam), corCam), bS = M(P("baixoS", bd, 0.4, defCam), corCam);
      corpo.add(caixa(bw, 0.4, bd, faces(bF, bF, bS, bS, bF, bF), 0, 0.2, 0, 0.1, undefined, 3));

      // cabeça arredondada com pele pintada
      const perfil = [[0, -0.6], [0.5, -0.6], [0.6, -0.52], [0.62, -0.4], [0.62, 0.42], [0.58, 0.53], [0.46, 0.6], [0.2, 0.62], [0, 0.62]].map(([x, y]) => new THREE.Vector2(x, y));
      const texCab = P("cabeca", 1, 1, esq ? (g, w, h, c) => rbOsso(g, w, h, c.osso) : defPele);
      const cabeca = new THREE.Mesh(new THREE.LatheGeometry(perfil, 32), M(texCab, pele));
      cabeca.position.y = 0.6; cabeca.castShadow = true; pescoco.add(cabeca);
      if (cfg.rosto !== "nenhum") {
        const rosto = rostoRB(cfg.rosto, cfg.cicatriz);
        if (rosto) { rosto.position.set(0, 0.0, 0.628); rosto.scale.set(1.12, 1.12, 1); cabeca.add(rosto); }
      }
      const acc = (obj) => { cabeca.add(obj); return obj; };
      const topo = 0.6;

      // caveira e olhos do demónio: peças que brilham mesmo sem textura
      if (esq) {
        for (const s of [-1, 1]) {
          acc(caixa(0.3, 0.34, 0.08, 0x08080c, s * 0.23, 0.08, 0.6, 0.06, { tipo: "liso" }));
          acc(luz(0.11, 0.11, 0.05, cfg.brilho, s * 0.23, 0.07, 0.65, 0.03));
        }
        acc(caixa(0.14, 0.2, 0.07, 0x08080c, 0, -0.14, 0.62, 0.03, { tipo: "liso" }));
        acc(caixa(0.9, 0.28, 0.08, 0x14141a, 0, -0.38, 0.6, 0.04, { tipo: "liso" }));
        for (let i = -3; i <= 3; i++) acc(caixa(0.1, 0.22, 0.06, 0xf4f0e2, i * 0.125, -0.38, 0.65, 0.025, { tipo: "liso" }));
        acc(caixa(0.05, 0.42, 0.06, 0x3a362c, 0.28, 0.28, 0.62, 0.02, { tipo: "liso" }));
      }
      if (cfg.olhosBrilho) {
        for (const s of [-1, 1]) {
          const o = luz(0.3, 0.14, 0.06, cfg.olhosBrilho, s * 0.22, 0.1, 0.63, 0.04); o.rotation.z = s * 0.25; acc(o);
          acc(caixa(0.36, 0.08, 0.07, 0x2a0d0d, s * 0.22, 0.28, 0.62, 0.03, { tipo: "liso" })).rotation.z = s * 0.4;
        }
        acc(caixa(0.5, 0.06, 0.06, 0x2a0d0d, 0, -0.24, 0.63, 0.02, { tipo: "liso" }));
        if (cfg.presas) for (const s of [-1, 1]) cone(cabeca, 0xf4f0e2, 0.06, 0.2, s * 0.17, -0.2, 0.66, 0, -1, 0.1, 5);
      }

      // ---------- roupa do tronco (em peças soltas, por cima do que está pintado) ----------
      if (cfg.lenco) {
        cintura.add(caixa(0.3, 0.3, 0.14, cfg.lenco, 0, 1.0, 0.56, 0.07));
        for (const s of [-1, 1]) { const t = caixa(0.22, 0.55, 0.06, cfg.lenco, s * 0.16, 0.7, 0.55, 0.03); t.rotation.z = s * 0.25; cintura.add(t); }
      }
      if (cfg.gola) for (const s of [-1, 1]) cintura.add(caixa(0.55, 0.14, 1.04, cfg.gola, s * 0.78, 1.55, 0, 0.05));
      if (cfg.mantoCurto) {
        cintura.add(caixa(2.4, 0.7, 1.3, cfg.mantoCurto, 0, 1.35, -0.05, 0.16));
        cintura.add(caixa(2.46, 0.22, 1.36, 0xf2f0ea, 0, 1.0, -0.05, 0.12, { tipo: "pelo" }));
      }
      if (cfg.pingente) { cintura.add(caixa(0.05, 0.4, 0.04, 0xe8c14a, 0, 1.2, 0.54, 0.01, { tipo: "met" })); cintura.add(luz(0.22, 0.28, 0.1, cfg.pingente, 0, 0.92, 0.56, 0.05)); }
      if (cfg.armadura) {
        cintura.add(metal(1.4, 0.26, 1.18, cfg.ombreiras || cfg.camisa, 0, 1.52, 0, 0.1));
        cintura.add(caixa(1.05, 1.5, 0.1, cfg.armadura.tabardo, 0, 0.75, -0.6, 0.05));
      }
      if (cfg.peludo) {
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          const b = caixa(0.55, 0.38, 0.5, cfg.peludo, Math.cos(a) * 0.85, 1.55 + (i % 2) * 0.05, Math.sin(a) * 0.5, 0.16, { tipo: "pelo" });
          b.rotation.y = -a; cintura.add(b);
        }
      }
      if (cfg.arneses) {
        const t1 = caixa(0.2, 2.0, 0.08, cfg.arneses, 0.2, 0.78, 0.52, 0.03, { tipo: "cou" }); t1.rotation.z = 0.6; cintura.add(t1);
        const t2 = caixa(0.2, 2.0, 0.08, cfg.arneses, -0.2, 0.78, 0.52, 0.03, { tipo: "cou" }); t2.rotation.z = -0.6; cintura.add(t2);
        cintura.add(luz(0.3, 0.3, 0.07, 0xe8c14a, 0, 0.8, 0.57, 0.05));
      }
      if (cfg.cinto) {
        corpo.add(caixa(bw + 0.06, 0.16, bd + 0.06, cfg.cinto, 0, 0.42, 0, 0.05, { tipo: "cou" }));
        corpo.add(caixa(0.34, 0.24, 0.08, 0xe8c14a, 0, 0.42, bd / 2 + 0.05, 0.03, { tipo: "met" }));
      }
      if (cfg.faixa) {
        const h = cfg.faixa.larga ? 0.5 : 0.22;
        corpo.add(caixa(2.1, h, 1.1, cfg.faixa.cor, 0, 0.3 + h / 2 - 0.1, 0, 0.08));
        const no = caixa(0.3, 0.3, 0.14, cfg.faixa.cor, 0.7, 0.3, 0.58, 0.05); no.rotation.z = 0.3; corpo.add(no);
        for (const s of [0, 1]) { const t = caixa(0.2, 0.7, 0.07, cfg.faixa.cor, 0.7 + s * 0.14, -0.1, 0.58, 0.03); t.rotation.z = 0.15 - s * 0.3; corpo.add(t); }
      }
      if (cfg.bolsas) { corpo.add(caixa(0.4, 0.4, 0.3, cfg.bolsas, -0.95, 0.05, 0.4, 0.08, { tipo: "cou" })); corpo.add(caixa(0.34, 0.34, 0.26, cfg.bolsas, 0.95, 0.05, 0.4, 0.08, { tipo: "cou" })); }
      if (cfg.bandoleira) {
        const t = caixa(0.2, 2.1, 0.08, cfg.bandoleira, 0, 0.78, 0.53, 0.03, { tipo: "cou" }); t.rotation.z = 0.62; cintura.add(t);
        const t2 = caixa(0.2, 2.1, 0.08, cfg.bandoleira, 0, 0.78, -0.53, 0.03, { tipo: "cou" }); t2.rotation.z = 0.62; cintura.add(t2);
      }
      if (cfg.capa) {
        const capa = piv(cintura, 0, 1.5, -0.62);
        capa.add(caixa(1.9, 2.9, 0.1, cfg.capa, 0, -1.45, 0, esq ? 0.02 : 0.05));
        if (esq) { capa.add(caixa(0.5, 0.7, 0.1, 0x08080c, -0.6, -2.9, 0, 0.02, { tipo: "liso" })); capa.add(caixa(0.4, 0.5, 0.1, 0x08080c, 0.55, -2.8, 0, 0.02, { tipo: "liso" })); }
        capa.add(caixa(2.2, 0.3, 0.3, cfg.capa, 0, 0, 0.1, 0.1));
        raiz.userData.capa = capa;
      }
      if (cfg.cauda) {
        const cauda = piv(corpo, 0, 0.1, -0.55);
        let pai = cauda;
        for (let i = 0; i < 5; i++) {
          const seg = piv(pai, 0, 0, -0.55 * (i ? 1 : 0.3)); seg.rotation.x = 0.07;
          seg.add(caixa(0.3 - i * 0.04, 0.3 - i * 0.04, 0.62, cfg.cauda, 0, 0, -0.3, 0.1, { tipo: "liso" }));
          pai = seg;
        }
        cone(pai, 0x1a1220, 0.2, 0.6, 0, 0, -0.62, 0, 0, -1, 4);
        raiz.userData.cauda = cauda;
      }

      // ---------- cabelo, barba, chapéus ----------
      const H = cfg.cabelo;
      const hm = (cor) => mt("cab", cor);
      const domo = (mm, raio, sx, sy, sz, x, y, z) => { const m = new THREE.Mesh(new THREE.SphereGeometry(raio, 24, 14), mm); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.castShadow = true; return acc(m); };
      if (H) {
        const c = H.cor, mm = hm(c);
        if (H.tipo === "curto" || H.tipo === "longo" || H.tipo === "franja") {
          domo(mm, 0.72, 1, 0.66, 1, 0, topo - 0.16, -0.02);
          acc(caixa(1.3, 0.95, 0.32, mm, 0, topo - 0.4, -0.5, 0.14));
          if (H.tipo === "longo") { acc(caixa(1.3, 1.9, 0.3, mm, 0, topo - 0.95, -0.58, 0.12)); for (const s of [-1, 1]) acc(caixa(0.24, 1.5, 0.5, mm, s * 0.7, topo - 0.8, -0.2, 0.1)); }
          for (const s of [-1, 1]) acc(caixa(0.22, 0.45, 0.9, mm, s * 0.62, topo - 0.22, 0.05, 0.1));
        }
        if (H.tipo === "espetado") {
          domo(mm, 0.7, 1, 0.6, 1, 0, topo - 0.16, -0.02);
          acc(caixa(1.3, 0.8, 0.3, mm, 0, topo - 0.35, -0.5, 0.12));
          const n = 9, yb = topo - 0.12;
          const comBone = cfg.chapeu && cfg.chapeu.tipo === "marinha";
          for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; if (comBone && Math.sin(a) > 0.25) continue; cone(cabeca, mm, 0.25, 0.9 + (i % 3) * 0.12, Math.cos(a) * 0.5, yb, Math.sin(a) * 0.5, Math.cos(a) * 0.9, 0.8, Math.sin(a) * 0.9, 9, 0.18); }
          for (let i = 0; i < 4; i++) cone(cabeca, mm, 0.23, 0.85 + (i % 2) * 0.18, (i - 1.5) * 0.28, topo + 0.12, comBone ? -0.2 : (i % 2 ? -0.15 : 0.12), (i - 1.5) * 0.25, 1, (i % 2 ? -0.2 : 0.15), 9, 0.15);
          cone(cabeca, mm, 0.25, 0.95, 0, topo - 0.3, -0.62, 0, 0.3, -1, 9, 0.15);
          cone(cabeca, mm, 0.23, 0.85, -0.45, topo - 0.5, -0.55, -0.7, 0.2, -0.8, 9, 0.15);
          cone(cabeca, mm, 0.23, 0.85, 0.45, topo - 0.5, -0.55, 0.7, 0.2, -0.8, 9, 0.15);
        }
        if (H.tipo === "juba") {
          domo(mm, 0.7, 1, 0.55, 1, 0, topo - 0.12, -0.02);
          for (let i = 0; i < 11; i++) { const a = (i / 10) * Math.PI - Math.PI / 2; cone(cabeca, mm, 0.21, 1.3 + (i % 3) * 0.25, Math.sin(a) * 0.5, topo - 0.1, -0.1 - Math.cos(a) * 0.2, Math.sin(a) * 0.6, 0.55, -1, 9, 0.2); }
          for (let i = 0; i < 5; i++) cone(cabeca, mm, 0.21, 0.9, (i - 2) * 0.25, topo + 0.12, 0.05, (i - 2) * 0.2, 1, -0.1, 9, 0.15);
        }
      }
      if (cfg.barba) {
        const bm = mt("pelo", cfg.barba);
        acc(caixa(1.2, 0.55, 0.3, bm, 0, -0.38, 0.55, 0.14)); acc(caixa(0.9, 0.7, 0.28, bm, 0, -0.85, 0.5, 0.14));
        acc(caixa(0.5, 0.7, 0.24, bm, 0, -1.35, 0.46, 0.12)); acc(caixa(0.9, 0.12, 0.22, bm, 0, -0.12, 0.62, 0.05));
      }
      if (cfg.barbaViking) {
        const bm = mt("pelo", cfg.barbaViking);
        acc(caixa(1.3, 0.7, 0.4, bm, 0, -0.35, 0.5, 0.16)); acc(caixa(1.0, 0.5, 0.3, bm, 0, -0.85, 0.5, 0.14));
        if (cfg.tranças) for (const s of [-1, 1]) {
          for (let i = 0; i < 3; i++) acc(caixa(0.2, 0.34, 0.2, bm, s * 0.32, -1.1 - i * 0.28, 0.5, 0.08));
          acc(caixa(0.26, 0.12, 0.26, 0x2a1f16, s * 0.32, -1.98, 0.5, 0.05, { tipo: "cou" }));
        }
        acc(caixa(0.9, 0.14, 0.25, bm, 0, -0.1, 0.62, 0.05));
      }
      const CH = cfg.chapeu;
      if (CH && CH.tipo === "marinha") {
        acc(caixa(1.4, 0.56, 1.4, 0xf6f6f6, 0, topo + 0.2, 0, 0.2, undefined, 3));
        acc(caixa(1.46, 0.2, 1.46, 0x14265a, 0, topo - 0.02, 0, 0.07));
        const aba = caixa(1.2, 0.08, 0.6, 0x14265a, 0, topo - 0.02, 0.86, 0.04, { tipo: "cou" }); aba.rotation.x = 0.12; acc(aba);
        const em = emblemaRB(CH.texto || "MARINE", "#f6f6f6", "#14265a");
        if (em) { em.position.set(0, topo + 0.25, 0.711); acc(em); } else acc(caixa(0.7, 0.28, 0.04, 0x9db4e8, 0, topo + 0.25, 0.71, 0.02));
      }
      if (CH && CH.tipo === "bruxo") {
        const cor = CH.cor || 0x4b2e83, tm = mt("tec", cor);
        const a = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.08, 32), tm); a.position.y = topo + 0.14; a.castShadow = true; acc(a);
        const bg = new THREE.ConeGeometry(0.72, 1.7, 24, 6); { const pos = bg.attributes.position; for (let i = 0; i < pos.count; i++) { const t = (pos.getY(i) + 0.85) / 1.7; pos.setX(i, pos.getX(i) + 0.35 * t * t); } bg.computeVertexNormals(); }
        const b = new THREE.Mesh(bg, tm); b.position.y = topo + 1.0; b.castShadow = true; acc(b);
        const f = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.82, 0.18, 24), mt("met", 0xe8c14a)); f.position.y = topo + 0.28; acc(f);
        acc(caixa(0.22, 0.22, 0.08, 0xe8c14a, 0, topo + 0.28, 0.8, 0.04, { tipo: "met" }));
        acc(luz(0.34, 0.1, 0.06, 0xe8c14a, 0, topo + 0.75, 0.52, 0.03)); acc(luz(0.1, 0.34, 0.06, 0xe8c14a, 0, topo + 0.75, 0.52, 0.03));
      }
      if (CH && CH.tipo === "elmo") {
        const cor = CH.cor || 0x9aa4b4;
        if (CH.viseira) {
          acc(metal(1.46, 1.34, 1.46, cor, 0, 0.0, 0, 0.24));
          acc(caixa(1.02, 0.14, 0.06, 0x0a0a0e, 0, 0.1, 0.72, 0.03, { tipo: "liso" }));
          for (let i = 0; i < 4; i++) acc(caixa(0.06, 0.34, 0.06, 0x0a0a0e, -0.3 + i * 0.2, -0.3, 0.72, 0.02, { tipo: "liso" }));
          acc(metal(0.14, 0.14, 1.5, cor, 0, topo + 0.12, 0, 0.05));
          if (CH.pluma) { acc(caixa(0.2, 0.55, 1.3, CH.pluma, 0, topo + 0.45, -0.05, 0.09)); acc(caixa(0.2, 0.4, 0.5, CH.pluma, 0, topo + 0.3, -0.75, 0.09)); }
        } else {
          acc(caixa(1.42, 0.62, 1.42, cor, 0, topo - 0.05, 0, 0.22, { tipo: "met", roughness: 0.85 }));
          acc(caixa(0.16, 0.6, 0.12, cor, 0, topo - 0.32, 0.7, 0.04, { tipo: "met", roughness: 0.85 }));
          acc(caixa(0.12, 0.22, 0.12, 0x3a1c10, -0.45, topo - 0.1, 0.72, 0.03, { tipo: "liso" }));
          acc(caixa(0.16, 0.5, 0.06, 0x2a1810, 0.35, topo - 0.15, 0.72, 0.02, { tipo: "liso" }));
        }
      }
      if (CH && CH.tipo === "viking") {
        const cor = CH.cor || 0x8d939c;
        acc(metal(1.44, 0.7, 1.44, cor, 0, topo - 0.02, 0, 0.22));
        acc(caixa(1.48, 0.14, 1.48, 0x3a2a1c, 0, topo - 0.32, 0, 0.06, { tipo: "cou" }));
        acc(metal(0.14, 0.62, 0.1, cor, 0, topo - 0.5, 0.74, 0.04));
        for (const s of [-1, 1]) {
          cone(cabeca, 0xe9dfc9, 0.2, 0.75, s * 0.7, topo - 0.12, 0, s * 1, 0.25, 0, 10, 0.1);
          cone(cabeca, 0xe9dfc9, 0.15, 0.8, s * 1.38, topo - 0.02, 0, s * 0.35, 1, 0, 10, -s * 0.2);
        }
      }
      if (cfg.chifres) {
        for (const s of [-1, 1]) {
          cone(cabeca, cfg.chifres.cor, 0.26, 0.95, s * 0.38, topo - 0.05, 0.1, s * 0.7, 1, 0.1, 10, -s * 0.15);
          cone(cabeca, cfg.chifres.cor, 0.19, 0.9, s * 0.78, topo + 0.72, 0.12, s * 0.25, 1, 0.9, 10, 0.1);
          cone(cabeca, cfg.chifres.ponta, 0.12, 0.5, s * 0.9, topo + 1.3, 0.55, s * 0.1, 0.5, 1, 8);
        }
      }
      if (cfg.brincos) for (let i = 0; i < cfg.brincos; i++) acc(caixa(0.07, 0.2, 0.07, 0xe8c14a, -0.63, -0.02 - i * 0.2, 0.05, 0.03, { tipo: "met" }));

      // ---------- braços (o direito, no lado -X, segura a espada) ----------
      const braco = (lado) => {
        const x = lado === "D" ? -1.5 : 1.5;
        const ombro = piv(cintura, x, 1.4, 0);
        const longa = cfg.mangas === "longas", nua = cfg.mangas === "nenhuma";
        if (esq) {
          ombro.add(caixa(0.62, 0.55, 0.62, M(P("ossoNo", 0.62, 0.55, (g, w, h, c) => rbBase(g, w, h, c.escuro)), cfg.escuro), -0.0, -0.02, 0, 0.14, undefined, 3));
          const mo = M(P("osso", 0.46, 0.95, (g, w, h, c) => rbOsso(g, w, h, c.osso)), cfg.osso);
          ombro.add(caixa(0.46, 0.95, 0.46, mo, 0, -0.52, 0, 0.12, undefined, 3));
        } else {
          const mm = M(P("manga", 1, 1.0, nua ? defPele : (g, w, h, c) => rbTecido(g, w, h, mangaCor)), nua ? pele : mangaCor);
          const mTop = mat(nua ? pele : mangaCor);
          ombro.add(caixa(1, 1.0, 1, faces(mm, mm, mm, mm, mTop, mTop), 0, -0.5, 0, 0.18, undefined, 3));
        }
        if (cfg.ombreiras) { ombro.add(metal(1.28, 0.5, 1.28, cfg.ombreiras, 0, 0.0, 0, 0.2)); ombro.add(metal(1.18, 0.18, 1.18, cfg.ombreiras, 0, -0.32, 0, 0.09)); }
        if (cfg.ombreira && cfg.ombreira.lado === lado) { ombro.add(caixa(1.25, 0.5, 1.25, cfg.ombreira.cor, 0, 0.02, 0, 0.16, { tipo: "met", roughness: 0.85 })); ombro.add(caixa(0.1, 0.5, 0.1, 0x3a1c10, 0.3, 0.02, 0.64, 0.02, { tipo: "liso" })); }
        if (cfg.espinhos) for (let i = 0; i < 3; i++) cone(ombro, mat(cfg.espinhos), 0.17, 0.6, (lado === "D" ? -1 : 1) * (0.18 + i * 0.12), 0.22, (i - 1) * 0.3, (lado === "D" ? -1 : 1) * 0.5, 1, (i - 1) * 0.4, 8, 0.1);
        const coto = piv(ombro, 0, -1.0, 0);
        if (esq) {
          coto.add(caixa(0.58, 0.28, 0.58, M(P("ossoNo", 0.62, 0.55, (g, w, h, c) => rbBase(g, w, h, c.escuro)), cfg.escuro), 0, -0.02, 0, 0.12));
          coto.add(caixa(0.42, 0.62, 0.42, M(P("osso", 0.46, 0.95, (g, w, h, c) => rbOsso(g, w, h, c.osso)), cfg.osso), 0, -0.38, 0, 0.1, undefined, 3));
        } else {
          const af = M(P("antebraco", 1, 0.7, longa ? (g, w, h, c) => rbTecido(g, w, h, mangaCor) : defPele), longa ? mangaCor : pele);
          const aTop = mat(longa ? mangaCor : pele);
          coto.add(caixa(1, 0.7, 1, faces(af, af, af, af, aTop, aTop), 0, -0.35, 0, 0.16, undefined, 3));
        }
        if (cfg.punho && longa) coto.add(caixa(cfg.punhoLargo ? 1.24 : 1.06, cfg.punhoLargo ? 0.3 : 0.12, cfg.punhoLargo ? 1.24 : 1.06, cfg.punho, 0, -0.6, 0, 0.06));
        if (cfg.bandagens) for (let i = 0; i < 4; i++) coto.add(caixa(1.07, 0.1, 1.07, 0x3a2a1c, 0, -0.1 - i * 0.16, 0, 0.04, { tipo: "cou" }));
        if (cfg.bracadeiras) coto.add(luz(1.1, 0.22, 1.1, cfg.bracadeiras, 0, -0.5, 0, 0.06));
        if (cfg.tatuagem && lado === "D") {
          const tat = tatuagemRB(cfg.tatuagem);
          if (tat) { tat.position.set(-0.506, -0.35, 0); tat.rotation.y = -Math.PI / 2; coto.add(tat); }
        }
        const pulso = piv(coto, 0, -0.7, 0);
        if (esq) {
          pulso.add(caixa(0.58, 0.28, 0.5, M(P("osso", 0.46, 0.95, (g, w, h, c) => rbOsso(g, w, h, c.osso)), cfg.osso), 0, -0.14, 0, 0.1));
          for (let i = -1; i <= 1; i++) pulso.add(caixa(0.12, 0.22, 0.12, cfg.osso, i * 0.17, -0.34, 0.1, 0.05, { tipo: "osso" }));
        } else {
          const luva = cfg.luvas;
          pulso.add(caixa(1, 0.3, 1, luva ? mt("met", luva) : M(P("mao", 1, 0.3, defPele), pele), 0, -0.15, 0, 0.14, undefined, 3));
        }
        const slot = piv(pulso, 0, -0.15, 0);
        return { ombro, coto, pulso, slot };
      };
      const bD = braco("D"), bE = braco("E");

      // ---------- pernas ----------
      const perna = (x) => {
        const anca = piv(corpo, x, 0, 0);
        const joelho = piv(anca, 0, -0.9, 0);
        const tornozelo = piv(joelho, 0, -0.8, 0);
        if (esq) {
          const mo = M(P("osso", 0.46, 0.95, (g, w, h, c) => rbOsso(g, w, h, c.osso)), cfg.osso);
          anca.add(caixa(0.5, 0.88, 0.5, mo, 0, -0.45, 0, 0.12, undefined, 3));
          joelho.add(caixa(0.66, 0.3, 0.66, M(P("ossoNo", 0.62, 0.55, (g, w, h, c) => rbBase(g, w, h, c.escuro)), cfg.escuro), 0, 0.0, 0, 0.12));
          joelho.add(caixa(0.44, 0.74, 0.44, mo, 0, -0.42, 0, 0.12, undefined, 3));
          tornozelo.add(caixa(0.6, 0.22, 1.0, mo, 0, -0.11, 0.18, 0.09));
          for (let i = -1; i <= 1; i++) tornozelo.add(caixa(0.14, 0.14, 0.3, cfg.osso, i * 0.17, -0.1, 0.7, 0.05, { tipo: "osso" }));
        } else {
          const cx = M(P("coxa", lar, 0.9, defCalca), calcas), cxT = mat(calcas);
          anca.add(caixa(lar, 0.9, lar, faces(cx, cx, cx, cx, cxT, cxT), 0, -0.45, 0, 0.16, undefined, 3));
          const cn = M(P("canela", lar, 0.8, cfg.calcasCurtas ? defPele : defCalca), cfg.calcasCurtas ? pele : calcas), cnT = mat(cfg.calcasCurtas ? pele : calcas);
          joelho.add(caixa(lar, 0.8, lar, faces(cn, cn, cn, cn, cnT, cnT), 0, -0.4, 0, 0.16, undefined, 3));
          if (cfg.calcasCurtas) joelho.add(caixa(lar + 0.06, 0.12, lar + 0.06, cfg.bainha || calcas, 0, -0.03, 0, 0.05));
          if (cfg.greaves) joelho.add(metal(1.1, 0.34, 1.16, cfg.greaves, 0, 0.0, 0.03, 0.12));
          if (cfg.botasPeludas) {
            joelho.add(caixa(1.2, 0.4, 1.2, 0xe9dfc9, 0, -0.5, 0, 0.18, { tipo: "pelo" }));
            tornozelo.add(caixa(1.14, 0.3, 1.3, M(P("pe", 1, 0.3, (g, w, h, c) => rbPelo(g, w, h, c.sapatos)), cfg.sapatos), 0, -0.12, 0.05, 0.14));
          } else {
            const pF = M(P("pe", 1, 0.24, defSap), cfg.sapatos), pL = M(P("peLado", 1.14, 0.24, R.pe || defSap), cfg.sapatos), pT = M(P("peTopo", 1, 1.14, R.peTopo || defSap), cfg.sapatos), pB = mat(cfg.sola || 0x222222);
            tornozelo.add(caixa(1.0, 0.24, 1.14, faces(pF, pF, pL, pL, pT, pB), 0, -0.12, 0.06, 0.12, undefined, 3));
            if (cfg.sola) tornozelo.add(caixa(1.04, 0.1, 1.18, cfg.sola, 0, -0.25, 0.06, 0.04));
          }
        }
        return { anca, joelho, tornozelo };
      };
      const pE = perna(0.5), pD = perna(-0.5);

      if (cfg.bainhas) for (let i = 0; i < cfg.bainhas; i++) {
        const b = new THREE.Group(); b.position.set(1.02 + i * 0.02, 0.15, 0.45 - i * 0.2); b.rotation.set(1.15, 0, 0.05 * i);
        b.add(caixa(0.12, 2.4, 0.14, 0x1a1a20, 0, -1.0, 0, 0.04, { tipo: "cou" }));
        b.add(caixa(0.16, 0.5, 0.18, 0xe8c14a, 0, 0.45, 0, 0.05, { tipo: "met" }));
        corpo.add(b);
      }

      const rb = {
        raiz, slot: bD.slot,
        j: { corpo, cintura, pescoco, cabeca, ombroD: bD.ombro, cotoD: bD.coto, pulsoD: bD.pulso, ombroE: bE.ombro, cotoE: bE.coto,
             ancaE: pE.anca, joelhoE: pE.joelho, ancaD: pD.anca, joelhoD: pD.joelho, capa: raiz.userData.capa || null, cauda: raiz.userData.cauda || null },
        estado: "Idle_A", t: 0, fase: 0, tAtq: 0, vAtq: 1, acaoAtual: null, fim: false, acoes: {},
      };
      rb.slot.scale.setScalar(ESCALA_MODELO / ROBLOX_ESCALA);
      rb.acao = (nome) => (rb.acoes[nome] ??= {
        nome, timeScale: 1, loop: true, clampWhenFinished: false,
        reset() { return this; },
        setLoop(l) { this.loop = l === THREE.LoopRepeat; return this; },
        fadeIn() { return this; }, fadeOut() { return this; },
        play() { rb.estado = nome; rb.tAtq = 0; rb.vAtq = this.timeScale || 1; rb.acaoAtual = this; rb.fim = false; return this; },
      });
      return rb;
    }

    function interpolarAtaqueRB(keys, t) {
      if (t >= keys[keys.length - 1][0]) return keys[keys.length - 1].slice(1);
      for (let i = 0; i < keys.length - 1; i++) {
        const a = keys[i], b = keys[i + 1];
        if (t >= a[0] && t < b[0]) {
          let k = (t - a[0]) / (b[0] - a[0]);
          k = k * k * (3 - 2 * k);
          return a.slice(1).map((v, n) => v + (b[n + 1] - v) * k);
        }
      }
      return keys[0].slice(1);
    }

    function animarRoblox(rb, dt, ouvintes) {
      const J = rb.j;
      rb.t += dt;
      const v = Math.hypot(velX, velZ), k = Math.min(1, v / 9);
      const est = rb.estado;
      const noAr = est === ANIM_SALTO_INICIO || est === ANIM_SALTO_AR;
      const loco = noAr || est === ANIM_PARADO || est === ANIM_ANDAR || est === ANIM_CORRER;
      if (v > 0.3) rb.fase += dt * (4 + v * 1.4); else rb.fase += dt * 0.0;
      const ph = rb.fase, f = Math.sin(ph);
      const A = 0.25 + 0.75 * k;

      // pernas e corpo
      let anE = 0, anD = 0, joE = 0, joD = 0, bob = 0, incl = 0, torcao = 0;
      if (noAr) { anE = -0.5; anD = 0.25; joE = 0.8; joD = 0.6; incl = 0.05; }
      else if (v > 0.3) {
        anE = -A * f; anD = A * f;
        joE = 1.1 * k * Math.max(0, Math.cos(ph)); joD = 1.1 * k * Math.max(0, -Math.cos(ph));
        bob = 0.07 * k * Math.abs(Math.sin(ph)); incl = 0.14 * k; torcao = 0.18 * k * f;
      } else bob = Math.sin(rb.t * 2.2) * 0.03;
      J.ancaE.rotation.x = anE; J.ancaD.rotation.x = anD; J.joelhoE.rotation.x = joE; J.joelhoD.rotation.x = joD;
      J.corpo.position.y = 2.0 + bob; J.corpo.rotation.x = incl; J.corpo.rotation.y = 0;

      // braços (postura com a espada) + balanço de corrida
      let P = ROBLOX_STANCE.slice();
      let pulso = 0, cinY = torcao, cinX = 0, corpoY = 0, oE = 0.05 + (v > 0.3 ? A * f : Math.sin(rb.t * 2.2) * 0.03), oEz = 0.1, cE = -0.25 - 0.5 * k;
      let oD = -0.45 - (v > 0.3 ? 0.25 * A * f : 0), oDz = -0.15, cD = -1.25 + (v > 0.3 ? 0.12 * f : 0);
      if (noAr) { oE = -2.4; oEz = 0.3; oD = -0.8; cD = -1.0; }
      if (!loco) {
        const tipo = tipoAtaqueRB(est), def = ROBLOX_ATAQUES[tipo];
        rb.tAtq += dt * rb.vAtq * 0.9;
        const p = interpolarAtaqueRB(def.keys, Math.min(rb.tAtq, def.dur));
        [oD, oDz, cD, pulso, cinY, cinX, corpoY, oE, oEz] = [p[0], p[1], p[2], p[3], p[4] + torcao, p[5], p[6], p[7], p[8]];
        cE = -0.4;
        if (rb.tAtq >= def.dur && !rb.fim) {
          rb.fim = true;
          for (const fn of ouvintes) fn({ type: "finished", action: rb.acaoAtual });
        }
      }
      J.ombroD.rotation.set(oD, 0, oDz); J.cotoD.rotation.set(cD, 0, 0); J.pulsoD.rotation.set(pulso, 0, 0);
      J.ombroE.rotation.set(oE, 0, oEz); J.cotoE.rotation.set(cE, 0, 0);
      J.cintura.rotation.set(cinX, cinY, 0);
      if (J.capa) J.capa.rotation.x = 0.08 + 0.55 * k + Math.sin(rb.t * 7) * 0.05 * k;
      if (J.cauda) { J.cauda.rotation.x = 0.15 + 0.3 * k; J.cauda.rotation.y = Math.sin(rb.t * 3 + rb.fase * 0.3) * (0.15 + 0.2 * k); }
      J.corpo.rotation.y = corpoY;
    }

    function mixerRoblox(rb) {
      const ouvintes = [];
      return {
        addEventListener(tipo, fn) { if (tipo === "finished") ouvintes.push(fn); },
        stopAllAction() {},
        update(dt) { animarRoblox(rb, dt, ouvintes); },
      };
    }
`;
const COLA = String.raw`
    const Q_REF_INV_RB = new THREE.Quaternion(...POSTURAS[3].q).invert();

    // monta um boneco Roblox no lugar do personagem atual (equivalente ao montarJogador, sem ficheiros)
    async function montarRoblox(idx, meu) {
      try {
        const cfg = ROBLOX_PRESETS[PERSONAGENS[idx].roblox] || PERSONAGENS[idx].roblox;
        mensagem = "A montar " + PERSONAGENS[idx].nome + "...";
        atualizarEstado();
        const rb = construirRoblox(cfg);
        const grupo = new THREE.Group();
        grupo.rotation.y = MODELO_ROT;
        grupo.scale.setScalar(ROBLOX_ESCALA);
        grupo.add(rb.raiz);
        if (meu !== pedido) return;   // entretanto escolheste outro
        const mixer = mixerRoblox(rb);
        const novo = { grupo, modelo: rb.raiz, mixer, accao: (nome) => rb.acao(nome), slot: rb.slot, atual: null, espada: null, interior: null, baseQuat: ROBLOX_BASE_ESPADA, rb };
        mixer.addEventListener("finished", (e) => { if (e.action === novo.atual) atacando = false; });
        if (boneco) {
          boneco.mixer.stopAllAction();
          player.remove(boneco.grupo);
        }
        player.add(grupo);
        boneco = novo;
        personagemMostrado = idx;
        atacando = false;
        mensagem = "";
        posturaAtual = 3;
        espadaQuat.set(...POSTURAS[3].q);
        if (typeof modoFbx !== "undefined") modoFbx = false;
        montarEspada();
      } catch (erro) {
        console.error("Erro a montar o boneco Roblox:", erro);
        if (meu !== pedido) return;
        PERSONAGENS[idx].falhou = true;
        mensagem = "Falhou: " + PERSONAGENS[idx].nome + " (ver consola, F12)";
        if (personagemMostrado >= 0) personagemAtual = personagemMostrado;
        else if (PERSONAGENS.some((p) => !p.falhou)) mudarPersonagem(1);
        atualizarEstado();
      }
    }

    `;

const IMPORT_DE = String.raw`import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";`;
const IMPORT_PARA = IMPORT_DE + '\n    import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";';
const ANCORA_LISTA = String.raw`{ nome: "Ladino de capuz", ficheiro: "Rogue_Hooded.glb" },`;
const LISTA_NOVA = ANCORA_LISTA + String.raw`
      { nome: "Marinheiro (Roblox)", roblox: "marinheiro" },
      { nome: "Mago (Roblox)", roblox: "mago" },
      { nome: "Esqueleto (Roblox)", roblox: "esqueleto" },
      { nome: "Cavaleiro (Roblox)", roblox: "cavaleiro" },
      { nome: "Viking (Roblox)", roblox: "viking" },
      { nome: "Demónio (Roblox)", roblox: "demonio" },`;

const unico = (nome, de) => {
  const n = html.split(de).length - 1;
  if (n !== 1) { console.error(`✗ "${nome}": encontrei ${n} vezes (devia ser 1) -> ${de.slice(0, 70)}`); return false; }
  return true;
};

const atualizar = html.includes('construirRoblox');   // já tem o patch anterior: só troca os bonecos
let ok = unico('import do SkeletonUtils', IMPORT_DE) && unico('lista de personagens', ANCORA_LISTA);
if (atualizar) {
  const ini = html.indexOf(MARCA), fim = html.indexOf('\n    const Q_REF_INV_RB');
  if (ini < 0 || fim < 0 || fim < ini) { console.error('✗ não encontrei o bloco Roblox antigo'); ok = false; }
  const velha = String.raw`const cfg = PERSONAGENS[idx].roblox;`;
  if (html.includes(velha)) ok = unico('leitura da receita', velha) && ok;
  else ok = unico('leitura da receita', String.raw`const cfg = ROBLOX_PRESETS[PERSONAGENS[idx].roblox] || PERSONAGENS[idx].roblox;`) && ok;
} else {
  ok = unico('cache dos glTF', String.raw`const cacheGltf = {};`) &&
       unico('montarJogador', String.raw`const ficheiro = PERSONAGENS[idx].ficheiro`) &&
       unico('orientação da espada', String.raw`boneco.espada.quaternion.copy(espadaQuat);`) && ok;
}
if (!ok) { console.error('\nNada foi alterado. Manda-me esta mensagem de erro.'); process.exit(1); }

fs.writeFileSync(ficheiro + '.bak-roblox4', html);
if (atualizar) {
  const ini = html.indexOf(MARCA), fim = html.indexOf('\n    const Q_REF_INV_RB');
  html = html.slice(0, ini) + MODULO + html.slice(fim);
  html = html.replace(String.raw`const cfg = PERSONAGENS[idx].roblox;`, () => String.raw`const cfg = ROBLOX_PRESETS[PERSONAGENS[idx].roblox] || PERSONAGENS[idx].roblox;`);   // (só muda se vier do patch antigo)
  html = html.replace(/^[ \t]*\{ nome: "[^"]*\(Roblox\)", roblox: .*\},[ \t]*\r?\n/gm, '');   // bonecos antigos
} else {
  html = html.replace(String.raw`const cacheGltf = {};`, () => MODULO + COLA + String.raw`const cacheGltf = {};`);
  html = html.replace(String.raw`const ficheiro = PERSONAGENS[idx].ficheiro`, () => String.raw`if (PERSONAGENS[idx].roblox) return montarRoblox(idx, meu);
      const ficheiro = PERSONAGENS[idx].ficheiro`);
  html = html.replace(String.raw`boneco.espada.quaternion.copy(espadaQuat);`, () => String.raw`boneco.espada.quaternion.copy(espadaQuat);
      if (boneco.baseQuat) boneco.espada.quaternion.multiply(Q_REF_INV_RB).multiply(boneco.baseQuat);`);
}
if (!html.includes('import { RoundedBoxGeometry')) html = html.replace(IMPORT_DE, () => IMPORT_PARA);
html = html.replace(ANCORA_LISTA, () => LISTA_NOVA);
fs.writeFileSync(ficheiro, html);
console.log(`✓ bonecos Roblox ${atualizar ? 'atualizados' : 'instalados'} em ${ficheiro} (cópia de segurança: ${ficheiro}.bak-roblox4)`);
