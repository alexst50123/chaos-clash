// patch_mixamo.mjs — acrescenta os personagens Mixamo (FBX) ao public/index.html
// Uso (na pasta do projeto):   node patch_mixamo.mjs
// Faz uma cópia de segurança (public/index.html.bak-mixamo). Só escreve se TODAS as alterações encaixarem.
import fs from 'fs';

const ficheiro = process.argv[2] || 'public/index.html';
let html = fs.readFileSync(ficheiro, 'utf8');
if (html.includes('PASTA_MIXAMO')) {
  console.log('Este ficheiro já tem os personagens Mixamo. Nada a fazer.');
  process.exit(0);
}

const alteracoes = [];
const troca = (nome, de, para) => alteracoes.push({ nome, de, para });

// 1. importar o FBXLoader
troca('import FBXLoader',
  String.raw`import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";`,
  String.raw`import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";
    import { FBXLoader } from "three/addons/loaders/FBXLoader.js";`);

// 2. acrescentar os 5 personagens Mixamo à lista (setas ← →)
troca('lista de personagens',
  String.raw`{ nome: "Ladino de capuz", ficheiro: "Rogue_Hooded.glb" },`,
  String.raw`{ nome: "Ladino de capuz", ficheiro: "Rogue_Hooded.glb" },
      { nome: "Cavaleiro Real (Mixamo)", fbx: "01_Hero_01_Royal_Knight_Mixamo_WithAnims.fbx" },
      { nome: "Mago de Batalha (Mixamo)", fbx: "03_Hero_03_Battlemage_Mixamo_WithAnims.fbx" },
      { nome: "Ferreiro (Mixamo)", fbx: "06_NPC_06_Village_Blacksmith_Mixamo_WithAnims.fbx" },
      { nome: "Esqueleto (Mixamo)", fbx: "11_Enemy_11_Skeleton_Warrior_Mixamo_WithAnims.fbx" },
      { nome: "Demónio (Mixamo)", fbx: "20_Enemy_20_Abyssal_Demon_Mixamo_WithAnims.fbx" },`);

// 3. constantes do Mixamo (antes da escala da espada)
troca('constantes Mixamo',
  String.raw`const ESPADA_ESCALA = 1.3;`,
  String.raw`// ---- Personagens Mixamo (FBX carregados no próprio jogo) ----
    const PASTA_MIXAMO = "models/mixamo/";
    const ALTURA_MIXAMO = 1.75;           // altura do boneco no jogo (mexe aqui se os achares grandes ou pequenos)
    const ALTURA_FBX = 300;               // altura nos ficheiros FBX (não mexer)
    const ESCALA_MIXAMO = ALTURA_MIXAMO / ALTURA_FBX;
    const VEL_CORRIDA_MIXAMO = 2.2;       // a corrida é o ciclo de andar acelerado (até haver uma animação de correr)
    const DURACAO_GOLPE = 0.62;           // duração do golpe feito por código (segundos)
    // Animações de combate descarregadas do Mixamo ("FBX Binary", "Without Skin"): põe os ficheiros em
    // public/models/mixamo/anims/ e escreve aqui os nomes. Nomes com "Slash", "Chop", "Stab", "Attack" ou "Slice" servem de ataque.
    const ANIMS_MIXAMO_EXTRA = [
      // "Slash_1.fbx", "Slash_2.fbx", "Stab_1.fbx",
    ];
    // Posturas da espada na mão (osso mixamorigRightHand); B muda de postura
    const POSTURAS_MIXAMO = [
      { nome: "Diagonal 35°", q: [-0.88, 0.4581, -0.0578, -0.1109] },
      { nome: "Diagonal 60°", q: [-0.9583, 0.2568, -0.0324, -0.1208] },
      { nome: "Vertical",     q: [-0.9921, 0, 0, -0.1251] },
      { nome: "Horizontal",   q: [-0.7016, 0.7016, -0.0884, -0.0884] },
    ];
    // Golpe feito por código enquanto não há animações de ataque: [tempo, braço, antebraço, pulso, torção, inclinação] em graus
    const GOLPE_KEYS = [
      [0.00, 0, 0, 0, 0, 0],
      [0.08, -70, -15, 40, 6, -3],
      [0.20, -150, -40, 85, 18, -8],
      [0.28, -120, -20, 95, 0, 0],
      [0.38, -72, 10, 115, -22, 12],
      [0.50, -35, 0, 40, -10, 6],
      [0.62, 0, 0, 0, 0, 0],
    ];
    const ESPADA_ESCALA = 1.3;`);

// 4. funções do Mixamo (antes do cache dos glTF)
troca('funções Mixamo',
  String.raw`const cacheGltf = {};`,
  String.raw`const fbxLoader = new FBXLoader();
    const texPaleta = new THREE.TextureLoader().load(PASTA_MIXAMO + "universal_palette.png");
    texPaleta.colorSpace = THREE.SRGBColorSpace;
    texPaleta.magFilter = THREE.NearestFilter;   // a paleta é uma grelha de cores: sem mistura entre quadrados
    texPaleta.minFilter = THREE.NearestFilter;
    texPaleta.generateMipmaps = false;
    const MAT_MIXAMO = new THREE.MeshStandardMaterial({ map: texPaleta, roughness: 0.85, metalness: 0 });

    // animações extra do Mixamo (só rotações, para servirem em qualquer boneco com este esqueleto)
    const clipsExtra = [];
    const animExtraPronta = Promise.all(ANIMS_MIXAMO_EXTRA.map((f) => new Promise((ok) => {
      fbxLoader.load(PASTA_MIXAMO + "anims/" + f, (o) => {
        const c = o.animations[0];
        if (c) {
          c.name = f.replace(/\.fbx$/i, "");
          c.tracks = c.tracks.filter((t) => !/\.(position|scale)$/.test(t.name));
          c.resetDuration();
          clipsExtra.push(c);
        }
        ok();
      }, undefined, (e) => { console.warn("Animação Mixamo não carregada:", f, e); ok(); });
    })));

    const cacheFbx = {};
    function obterFbx(i) {
      const f = PERSONAGENS[i].fbx;
      if (!cacheFbx[f]) {
        cacheFbx[f] = new Promise((ok, falha) =>
          fbxLoader.load(PASTA_MIXAMO + f, ok, undefined, (e) => falha(new Error(f + " -> " + (e && e.message ? e.message : e))))
        ).catch((e) => { delete cacheFbx[f]; throw e; });
      }
      return cacheFbx[f];
    }

    function acelerarClip(clip, fator, nome) {
      const c = clip.clone();
      c.name = nome;
      for (const t of c.tracks) for (let i = 0; i < t.times.length; i++) t.times[i] /= fator;
      c.resetDuration();
      return c;
    }

    // dá às animações do Mixamo os nomes que o resto do jogo usa (Idle_A, Walking_A, ...)
    function clipsMixamo(fbx) {
      const por = {};
      for (const c of fbx.animations) por[c.name.split("|").pop()] = c;
      const m = {};
      if (por.Mixamo_Idle_Breathing) m[ANIM_PARADO] = por.Mixamo_Idle_Breathing;
      if (por.Mixamo_Walk_Cycle) {
        m[ANIM_ANDAR] = por.Mixamo_Walk_Cycle;
        m[ANIM_CORRER] = acelerarClip(por.Mixamo_Walk_Cycle, VEL_CORRIDA_MIXAMO, "Run");
      }
      if (por.Mixamo_Combat_Ready) { m[ANIM_SALTO_INICIO] = por.Mixamo_Combat_Ready; m[ANIM_SALTO_AR] = por.Mixamo_Combat_Ready; }
      for (const c of clipsExtra) m[c.name] = c;
      return m;
    }

    function ossosMixamo(modelo) {
      const o = {};
      modelo.traverse((n) => { if (n.isBone && n.name.startsWith("mixamorig")) o[n.name.slice(9)] = n; });
      return o;
    }

    // roda um osso à volta de um eixo do boneco (X = lado, Y = cima), por cima da animação que está a tocar
    const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _qc = new THREE.Quaternion(), _qm = new THREE.Quaternion();
    const _EX = new THREE.Vector3(1, 0, 0), _EY = new THREE.Vector3(0, 1, 0), _ax = new THREE.Vector3();
    function girarMundo(osso, eixo, graus, ref) {
      if (!osso || !graus) return;
      osso.parent.getWorldQuaternion(_qa);
      ref.getWorldQuaternion(_qm);
      _ax.copy(eixo).applyQuaternion(_qm);
      _qb.setFromAxisAngle(_ax, THREE.MathUtils.degToRad(graus));
      _qc.copy(_qa).invert().multiply(_qb).multiply(_qa);
      osso.quaternion.premultiply(_qc);
    }
    function golpeKeys(t) {
      const K = GOLPE_KEYS;
      if (t >= K[K.length - 1][0]) return K[K.length - 1].slice(1);
      for (let i = 0; i < K.length - 1; i++) {
        const a = K[i], b = K[i + 1];
        if (t >= a[0] && t < b[0]) {
          let k = (t - a[0]) / (b[0] - a[0]);
          k = k * k * (3 - 2 * k);
          return a.slice(1).map((v, j) => v + (b[j + 1] - v) * k);
        }
      }
      return [0, 0, 0, 0, 0];
    }
    // o mixer só reescreve um osso quando o valor da animação muda; por isso guardamos a pose antes do golpe
    // e desfazemos no início do frame seguinte (senão a rotação do golpe ia-se acumulando)
    function desfazerGolpe(b) {
      if (!b.golpeGuardado) return;
      for (const [osso, q] of b.golpeGuardado) osso.quaternion.copy(q);
      b.golpeGuardado = null;
    }
    function golpeCodigo(b, t) {
      const o = b.ossos;
      if (!o || !o.RightArm) return;
      b.golpeGuardado = [o.Spine, o.RightArm, o.RightForeArm, o.RightHand].map((osso) => [osso, osso.quaternion.clone()]);
      const [arm, fore, wrist, twist, lean] = golpeKeys(t);
      girarMundo(o.Spine, _EY, twist, b.modelo);
      girarMundo(o.Spine, _EX, lean, b.modelo);
      girarMundo(o.RightArm, _EX, arm, b.modelo);
      girarMundo(o.RightForeArm, _EX, fore, b.modelo);
      girarMundo(o.RightHand, _EX, wrist, b.modelo);
    }

    const cacheGltf = {};`);

// 5. escolha do ataque: usa as animações do próprio boneco
troca('ataqueAtual',
  String.raw`const nomes = Object.keys(clips);`,
  String.raw`const nomes = Object.keys((boneco && boneco.clips) || clips);`);

// 6. postura da espada: lista ativa conforme o tipo de boneco
troca('postura inicial',
  String.raw`const espadaQuat = new THREE.Quaternion(...POSTURAS[3].q);`,
  String.raw`const espadaQuat = new THREE.Quaternion(...POSTURAS[3].q);
    let modoFbx = false;
    const posturasAtivas = () => (modoFbx ? POSTURAS_MIXAMO : POSTURAS);`);

troca('HUD da postura',
  String.raw`POSTURAS[posturaAtual].nome`,
  String.raw`posturasAtivas()[posturaAtual].nome`);

// 7. espada: escala e posição na mão do Mixamo
troca('escala da espada',
  String.raw`boneco.espada.scale.setScalar(ESPADA_ESCALA);`,
  String.raw`boneco.espada.scale.setScalar(boneco.fbx ? (ESPADA_ESCALA * ESCALA_MODELO) / (ESCALA_MIXAMO * 100) : ESPADA_ESCALA);
      if (boneco.fbx) boneco.espada.position.set(0, 0.09, -0.01);`);

// 8. montarJogador
troca('nome do ficheiro',
  String.raw`const ficheiro = PERSONAGENS[idx].ficheiro;`,
  String.raw`const ficheiro = PERSONAGENS[idx].ficheiro || PERSONAGENS[idx].fbx;
      const fbxMode = !!PERSONAGENS[idx].fbx;`);

troca('carregar o modelo',
  String.raw`const gltf = await obterGltf(idx);`,
  String.raw`if (fbxMode) await animExtraPronta;
        const gltf = fbxMode ? await obterFbx(idx) : await obterGltf(idx);`);

troca('clonar o modelo',
  String.raw`const modelo = SkeletonUtils.clone(gltf.scene);`,
  String.raw`const modelo = SkeletonUtils.clone(fbxMode ? gltf : gltf.scene);
        if (fbxMode) modelo.traverse((o) => { if (o.isMesh) o.material = MAT_MIXAMO; });`);

troca('escala do boneco',
  String.raw`grupo.scale.setScalar(ESCALA_MODELO);`,
  String.raw`grupo.scale.setScalar(fbxMode ? ESCALA_MIXAMO : ESCALA_MODELO);`);

troca('animações do boneco',
  String.raw`const accao = (nome) => (accoes[nome] ??= clips[nome] ? mixer.clipAction(clips[nome]) : null);`,
  String.raw`const clipsDoModelo = fbxMode ? clipsMixamo(gltf) : clips;
        const accao = (nome) => (accoes[nome] ??= clipsDoModelo[nome] ? mixer.clipAction(clipsDoModelo[nome]) : null);`);

troca('osso da mão',
  String.raw`modelo.traverse((o) => { if (o.name.replace(/\./g, "") === "handslotr") slot = o; });`,
  String.raw`const nomeSlot = fbxMode ? "mixamorigRightHand" : "handslotr";
        modelo.traverse((o) => { if (o.name.replace(/\./g, "") === nomeSlot) slot = o; });`);

troca('objeto do boneco',
  String.raw`const novo = { grupo, modelo, mixer, accao, slot, atual: null, espada: null, interior: null };`,
  String.raw`const novo = { grupo, modelo, mixer, accao, slot, atual: null, espada: null, interior: null, clips: clipsDoModelo, fbx: fbxMode, ossos: fbxMode ? ossosMixamo(modelo) : null, golpeCodigo: false };`);

troca('trocar de boneco',
  String.raw`boneco = novo;`,
  String.raw`boneco = novo;
        if (modoFbx !== fbxMode) { modoFbx = fbxMode; posturaAtual = fbxMode ? 0 : 3; espadaQuat.set(...posturasAtivas()[posturaAtual].q); }`);

// 9. tecla B
troca('tecla B (contagem)',
  String.raw`posturaAtual = (posturaAtual + 1) % POSTURAS.length;`,
  String.raw`posturaAtual = (posturaAtual + 1) % posturasAtivas().length;`);
troca('tecla B (postura)',
  String.raw`espadaQuat.set(...POSTURAS[posturaAtual].q);`,
  String.raw`espadaQuat.set(...posturasAtivas()[posturaAtual].q);`);

// 10. ataque
troca('clique de ataque',
  String.raw`tocar(ataque.nome, { loop: false, fade: 0.08, vel: ataque.vel });`,
  String.raw`if (boneco.fbx && !boneco.accao(ataque.nome)) boneco.golpeCodigo = true;   // sem animação de ataque: golpe feito por código
        else { boneco.golpeCodigo = false; tocar(ataque.nome, { loop: false, fade: 0.08, vel: ataque.vel }); }`);

troca('fim do golpe',
  String.raw`if (tAtaque > 2.5) atacando = false;`,
  String.raw`if (tAtaque > 2.5 || (boneco.golpeCodigo && tAtaque > DURACAO_GOLPE)) atacando = false;`);

troca('aplicar o golpe',
  String.raw`boneco.mixer.update(dt);`,
  String.raw`if (boneco.fbx) desfazerGolpe(boneco);
          boneco.mixer.update(dt);
          if (boneco.fbx && atacando && boneco.golpeCodigo) golpeCodigo(boneco, tAtaque);`);

// ---- aplicar tudo ou nada ----
let falhou = false;
for (const a of alteracoes) {
  const n = html.split(a.de).length - 1;
  if (n !== 1) { console.error(`✗ "${a.nome}": encontrei ${n} vezes (devia ser 1) -> ${a.de.slice(0, 70)}`); falhou = true; }
}
if (falhou) { console.error('\nNada foi alterado. Manda-me esta mensagem de erro.'); process.exit(1); }

fs.writeFileSync(ficheiro + '.bak-mixamo', html);
for (const a of alteracoes) html = html.replace(a.de, () => a.para);
fs.writeFileSync(ficheiro, html);
console.log(`✓ ${alteracoes.length} alterações aplicadas a ${ficheiro} (cópia de segurança: ${ficheiro}.bak-mixamo)`);
