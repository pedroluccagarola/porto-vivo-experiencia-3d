import * as THREE from 'three';
import './interface/estilo.css';
import { HORARIOS, NAVIO, PORTEINER, PATIO, CAIS_Y, ARMAZEM, CAIXA } from './config.js';
import { criarSorteio } from './nucleo/sorteio.js';
import { Qualidade } from './nucleo/qualidade.js';
import { criarCeu, criarUniformesCeu } from './mundo/ceu.js';
import { criarSerra } from './mundo/serra.js';
import { criarAgua } from './mundo/agua.js';
import { criarLuz } from './mundo/luz.js';
import { criarTerminal } from './mundo/terminal.js';
import { criarVida } from './mundo/vida.js';
import { Frota } from './modelos/conteiner.js';
import { criarNavio } from './modelos/navio.js';
import { Porteiner } from './modelos/porteiner.js';
import { Transteiner } from './modelos/transteiner.js';
import { criarCaminhao } from './modelos/caminhao.js';
import { Operacao, xBaiaNavio } from './operacao/operacao.js';
import { Chegada } from './operacao/chegada.js';
import { Diretor } from './camera/diretor.js';
import { Seletor } from './interface/seletor.js';
import { Painel, placaCodigo, placaNumeros } from './interface/painel.js';
import { FICHAS, BASTIDORES } from './dados/textos.js';

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function criarRenderer() {
  const r = new THREE.WebGLRenderer({ canvas: $('cena'), antialias: true, powerPreference: 'high-performance' });
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFShadowMap;
  r.shadowMap.autoUpdate = false; // o controle de qualidade decide quando refazer
  return r;
}

function iniciar() {
  const h = HORARIOS.amanhecer;
  const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = criarRenderer();
  renderer.toneMappingExposure = h.exposicao;

  // --- Mundo ---------------------------------------------------------------
  const cena = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 1.5, 5000);
  cena.fog = new THREE.FogExp2(h.nevoa, h.densidade);
  const uCeu = criarUniformesCeu(h);
  const ceu = criarCeu(uCeu);
  const agua = criarAgua(uCeu, h);
  const { grupo: luzes, sol } = criarLuz(h);
  cena.add(ceu, criarSerra(uCeu), agua, luzes);

  // o próprio céu vira a luz refletida nos metais
  const pmrem = new THREE.PMREMGenerator(renderer);
  const cenaCeu = new THREE.Scene();
  cenaCeu.add(criarCeu(uCeu));
  cena.environment = pmrem.fromScene(cenaCeu, 0.02, 1, 4000).texture;
  cena.environmentIntensity = 0.42;
  pmrem.dispose();

  const sorteio = criarSorteio(2041);
  const frota = new Frota(1500);
  const terminal = criarTerminal({ sorteio, frota, horario: h });
  const vida = criarVida({ gaivotas: !reduzir });
  const navio = criarNavio(sorteio);
  const porteineres = PORTEINER.baias.map((b, i) => new Porteiner(i + 1, xBaiaNavio(b)));
  const transteineres = [new Transteiner(1, -49), new Transteiner(2, 49)];
  const enfeites = PATIO.fundos.map((z, i) => new Transteiner(3 + i, i ? 21 : -63, z - PATIO.z0));
  cena.add(terminal.grupo, vida.grupo, navio.grupo, frota.malha, ...[...porteineres, ...transteineres, ...enfeites].map((m) => m.grupo));

  // --- Operação ------------------------------------------------------------
  const aviso = $('aviso');
  let ultimoAviso = 0, relogio = 0;
  const avisar = (texto, urgente) => {
    if (!urgente && relogio - ultimoAviso < 4) return; // tempo para ler
    ultimoAviso = relogio;
    aviso.textContent = texto;
  };
  const operacao = new Operacao({ navio, frota, porteineres, transteineres, sorteio, aoAvisar: avisar });
  const caminhoes = operacao.transito.frota.map(() => criarCaminhao());
  cena.add(...caminhoes.flat());
  const chegada = new Chegada(navio, vida.rebocador, () => {
    operacao.atracado = true;
    avisar('Navio atracado. As lanças dos portêineres descem.', true);
  });
  avisar('O navio Aurora entra no canal com um rebocador.', true);

  // --- Câmera e qualidade --------------------------------------------------
  const diretor = new Diretor(camera, renderer.domElement, reduzir);
  const parametros = new URLSearchParams(location.search); // ?qualidade=0 a 3, para testar
  const forcada = parametros.has('qualidade') ? Number(parametros.get('qualidade')) : undefined;
  const qualidade = new Qualidade(renderer, sol, agua, forcada);
  const redimensionar = () => {
    renderer.setSize(innerWidth, innerHeight, false);
    diretor.redimensionar(innerWidth, innerHeight);
    if (painel?.aberto) abrirEspaco(true);
  };

  // --- Interface -----------------------------------------------------------
  let vivo = null; // parte do painel que se atualiza sozinha
  const moldura = criarMoldura();
  cena.add(moldura);
  let marcado = null;

  const abrirEspaco = (aberto) => {
    const r = $('painel').getBoundingClientRect();
    if (!aberto) diretor.abrirEspaco(0, 0);
    else if (innerWidth > 760) diretor.abrirEspaco(r.width / 2, 0);
    else diretor.abrirEspaco(0, (innerHeight - r.top) / 2 - 20);
  };
  const painel = new Painel($('painel'), (aberto) => {
    document.body.classList.toggle('com-painel', aberto);
    abrirEspaco(aberto);
    if (!aberto) { vivo = null; marcado = null; marcarBotao(null); }
  });
  const marcarBotao = (tipo) => document.querySelectorAll('#doca button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.tipo === tipo));

  const pararDeSeguir = () => {
    $('seguindo').hidden = true;
    if (diretor.seguir) diretor.soltar();
  };
  const seguirCarga = (g) => {
    painel.fechar();
    // a câmera sobe e desce só um pouco: do alto, o porto se abre embaixo da carga
    const posicao = () => {
      const { x, y, z } = g.gancho;
      // em terra, desliza para o meio do guindaste e olha por entre as pernas
      const emTerra = THREE.MathUtils.smoothstep(-z, -14, 12);
      return { alvo: V(x, y - 1, z), base: V(x + 15 * emTerra, 27 + (y - 27) * 0.2 - 5 * emTerra, z - 7 * emTerra) };
    };
    const { alvo, base } = posicao();
    diretor.voar(base.add(V(-15, 9, 25)), alvo, posicao);
    $('seguindo-texto').textContent = `Com o portêiner ${g.numero}`;
    $('seguindo').hidden = false;
    $('parar-seguir').focus({ preventScroll: true });
  };

  // Um contêiner fácil de ver: na beirada do navio, do lado do canal
  const naBeirada = () => navio.frota.itens.filter((i) => i.x > -10).sort((a, b) => b.z - a.z || b.y - a.y)[0] ?? frota.itens[0];
  const posicaoDe = (item) => item.frota === navio.frota ? navio.grupo.localToWorld(V(item.x, item.y, item.z)) : V(item.x, item.y, item.z);

  // De onde olhar para cada objeto
  const VISTAS = {
    navio: () => { const x = navio.grupo.position.x, z = navio.grupo.position.z; return [V(x + 92, 34, z + 118), V(x + 4, 12, z)]; },
    guindaste: (g) => [V(g.x - (g.numero === 1 ? 8 : 46), 32, 94), V(g.x, 27, -4)],
    patio: () => [V(122, 38, -22), V(38, 4, -76)],
    armazem: () => [V(ARMAZEM.x - 44, 27, 34), V(ARMAZEM.x - 2, 9, ARMAZEM.z + 18)],
  };

  function escolher({ tipo, item, maquina }, mover = true) {
    pararDeSeguir();
    encerrarAbertura();
    marcado = null;
    vivo = null;
    const ficha = FICHAS[tipo];
    if (tipo === 'conteiner') {
      const clicado = Boolean(item);
      item ??= naBeirada();
      marcado = item;
      vivo = placaCodigo(item);
      painel.abrir(ficha, { extra: vivo });
      const alvo = posicaoDe(item).add(V(0, 1.3, 0));
      // se a pessoa clicou, a vista está livre: basta se aproximar na mesma direção
      const direcao = clicado ? camera.position.clone().sub(alvo).normalize() : V(0.42, 0.32, 0.85);
      const distancia = clicado ? Math.min(32, camera.position.distanceTo(alvo)) : 32;
      if (mover) diretor.voar(direcao.multiplyScalar(distancia).add(alvo), alvo, () => { const p = posicaoDe(item); return { alvo: p, base: p }; });
    } else {
      if (tipo === 'guindaste') maquina ??= porteineres[1];
      painel.abrir(ficha, {
        titulo: tipo === 'guindaste' ? `${ficha.titulo} ${maquina.numero}` : ficha.titulo,
        acao: tipo === 'guindaste' ? () => seguirCarga(maquina) : undefined,
      });
      if (mover && VISTAS[tipo]) diretor.voar(...VISTAS[tipo](maquina));
    }
    marcarBotao(tipo);
  }

  // Quem pode ser clicado
  const marcar = (obj, tipo, maquina) => { Object.assign(obj.userData, { tipo, maquina }); return obj; };
  porteineres.forEach((g) => marcar(g.grupo, 'guindaste', g));
  [...transteineres, ...enfeites].forEach((g) => marcar(g.grupo, 'patio', g));
  caminhoes.flat().forEach((m) => marcar(m, 'caminhao'));
  marcar(navio.grupo, 'navio');
  new Seletor(camera, renderer.domElement, [
    navio.frota.malha, frota.malha, navio.grupo, terminal.armazem, ...porteineres.map((g) => g.grupo),
    ...transteineres.map((g) => g.grupo), ...enfeites.map((g) => g.grupo), ...caminhoes.flat(),
  ], (achado) => escolher(achado, achado.tipo !== 'caminhao'));

  document.querySelectorAll('#doca button').forEach((b) => b.addEventListener('click', () => escolher({ tipo: b.dataset.tipo })));
  $('parar-seguir').addEventListener('click', () => { pararDeSeguir(); diretor.geral(); });
  $('inicio').addEventListener('click', () => { pararDeSeguir(); painel.fechar(); diretor.geral(); });

  let pausado = false;
  $('pausar').addEventListener('click', (e) => {
    pausado = !pausado;
    e.currentTarget.classList.toggle('ligado', pausado);
    e.currentTarget.setAttribute('aria-label', pausado ? 'Continuar o movimento' : 'Pausar o movimento');
    e.currentTarget.title = pausado ? 'Continuar' : 'Pausar';
  });
  let desenhos = 0, triangulos = 0;
  $('bastidores').addEventListener('click', () => {
    encerrarAbertura();
    marcarBotao(null);
    marcado = null;
    vivo = placaNumeros([
      ['contêineres', () => String(frota.itens.length + navio.frota.itens.length)],
      ['desenhos por quadro', () => String(desenhos)],
      ['quadros por segundo', () => String(Math.min(240, Math.round(1000 / qualidade.ms)))],
    ]);
    const rotulo = () => `Qualidade da imagem: ${qualidade.rotulo}`;
    painel.abrir(BASTIDORES, { extra: vivo, rotuloAcao: rotulo(), acao: (e) => { qualidade.alternar(); e.currentTarget.textContent = rotulo(); } });
  });
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!$('seguindo').hidden) $('parar-seguir').click(); else painel.fechar();
  });

  // --- Abertura ------------------------------------------------------------
  function encerrarAbertura() {
    if (!document.body.classList.contains('abertura')) return;
    document.body.classList.remove('abertura');
    if (diretor.modo === 'abertura') diretor.soltar();
    if (!painel.aberto) diretor.abrirEspaco(0, 0);
  }
  $('pular').addEventListener('click', () => { encerrarAbertura(); chegada.concluir(); diretor.geral(); });

  redimensionar();
  addEventListener('resize', redimensionar);
  document.body.classList.remove('carregando');
  if (reduzir) {
    document.body.classList.remove('abertura');
    chegada.concluir();
    diretor.geral();
  } else {
    diretor.abertura(encerrarAbertura);
    diretor.abrirEspaco(0, innerHeight * (innerWidth > 760 ? 0.12 : 0.16)); // sobe a cena para o título não cobrir o navio
  }

  // --- Um quadro -----------------------------------------------------------
  const agUniformes = agua.material.uniforms;
  function simular(dt) {
    relogio += dt;
    uCeu.uTempo.value += dt * (reduzir ? 0.15 : 1);
    chegada.avancar(dt);
    operacao.avancar(dt);
    vida.avancar(reduzir ? 0 : relogio, camera.position);
    operacao.transito.frota.forEach((c, i) => {
      const [cavalo, prancha] = caminhoes[i];
      for (const [m, pose] of [[cavalo, c.pose.cavalo], [prancha, c.pose.prancha]]) {
        m.position.set(pose.x, CAIS_Y, pose.z);
        m.rotation.y = pose.giro;
      }
    });
    agUniformes.uNavio.value.set(navio.grupo.position.x, navio.grupo.position.z, chegada.velocidade);
  }

  let quadro = 0;
  function desenhar() {
    moldura.visible = Boolean(marcado?.frota);
    if (moldura.visible) {
      moldura.position.copy(posicaoDe(marcado));
      moldura.position.y += CAIXA.a / 2;
      moldura.rotation.y = marcado.giro;
    }
    renderer.shadowMap.needsUpdate = qualidade.sombraNesteQuadro(quadro++);
    renderer.info.autoReset = false;
    renderer.info.reset();
    renderer.render(cena, camera);
    desenhos = renderer.info.render.calls;
    triangulos = renderer.info.render.triangles;
    if (vivo && quadro % 20 === 0) vivo.atualizar();
  }

  let antes = performance.now();
  renderer.setAnimationLoop((agora) => {
    const ms = agora - antes;
    antes = agora;
    // nunca negativo (o 1º quadro pode vir "do passado") nem longo demais (após um engasgo)
    const dt = Math.min(0.1, Math.max(0, ms / 1000));
    if (!pausado) simular(dt);
    diretor.avancar(dt);
    desenhar();
    qualidade.medir(ms);
  });

  // Atalho usado nos testes de tela: adianta o porto sem esperar
  window.porto = {
    adiantar(segundos) { for (let t = 0; t < segundos; t += 1 / 30) { simular(1 / 30); diretor.avancar(1 / 30); } desenhar(); },
    escolher, diretor, qualidade, operacao, numeros: () => ({ desenhos, triangulos, ms: qualidade.ms, nivel: qualidade.nivel.nome }),
    parar: () => renderer.setAnimationLoop(null),
  };
}

// Cantoneiras que marcam o contêiner escolhido
function criarMoldura() {
  const [x, y, z] = [CAIXA.c / 2 + 0.25, CAIXA.a / 2 + 0.2, CAIXA.l / 2 + 0.2];
  const g = new THREE.BoxGeometry(1, 1, 1);
  const pecas = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    pecas.push([1.9, 0.16, 0.16, sx * (x - 0.9), sy * y, sz * z], [0.16, 0.9, 0.16, sx * x, sy * (y - 0.4), sz * z], [0.16, 0.16, 0.8, sx * x, sy * y, sz * (z - 0.35)]);
  }
  const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: '#FFD36B', depthTest: false, transparent: true, toneMapped: false }), pecas.length);
  pecas.forEach(([a, b, c, px, py, pz], i) => m.setMatrixAt(i, new THREE.Matrix4().makeScale(a, b, c).setPosition(px, py, pz)));
  m.renderOrder = 20;
  m.frustumCulled = false;
  return m;
}

// As letras do navio e dos contêineres são pintadas com a fonte do projeto,
// então ela precisa carregar antes de a cena ser montada.
const fonte = document.fonts.load('800 100px "Big Shoulders Stencil"', 'AÇÃO').catch(() => {});
Promise.race([fonte, new Promise((r) => setTimeout(r, 2500))])
  .then(() => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30)))) // deixa a tela de abertura aparecer
  .then(iniciar)
  .catch((erro) => {
    console.error(erro);
    document.body.classList.add('falhou');
    $('estado').textContent = 'Este navegador não conseguiu abrir a cena 3D. Tente atualizar o Chrome ou ligar a aceleração de hardware.';
  });
