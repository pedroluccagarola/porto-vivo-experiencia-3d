import * as THREE from 'three';
import './interface/estilo.css';
import './interface/guia.css';
import { HORARIOS, PORTEINER, PATIO, CAIS_Y, CAIXA } from './config.js';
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
import { Armazem } from './modelos/armazem.js';
import { Operacao, xBaiaNavio } from './operacao/operacao.js';
import { Chegada } from './operacao/chegada.js';
import { Jornada } from './operacao/jornada.js';
import { criarVistas } from './camera/vistas.js';
import { Diretor } from './camera/diretor.js';
import { Seletor } from './interface/seletor.js';
import { Painel } from './interface/painel.js';
import { placaCodigo, placaNumeros } from './interface/placas.js';
import { Guia, Faixa } from './interface/guia.js';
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
  const armazem = new Armazem(sorteio);
  const vida = criarVida({ gaivotas: !reduzir });
  const navio = criarNavio(sorteio);
  const porteineres = PORTEINER.baias.map((b, i) => new Porteiner(i + 1, xBaiaNavio(b)));
  const transteineres = [new Transteiner(1, -49), new Transteiner(2, 49)];
  const enfeites = PATIO.fundos.map((z, i) => new Transteiner(3 + i, i ? 21 : -63, z - PATIO.z0));
  cena.add(terminal.grupo, armazem.grupo, vida.grupo, navio.grupo, frota.malha, ...[...porteineres, ...transteineres, ...enfeites].map((m) => m.grupo));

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
  const jornada = new Jornada(operacao);
  const carreta = criarCaminhao('estrada');
  cena.add(...caminhoes.flat(), ...carreta);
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
  let vivo = null;    // parte do painel que se atualiza sozinha
  let marcado = null; // contêiner com as cantoneiras
  const moldura = criarMoldura();
  cena.add(moldura);

  const posicaoDe = (item) => (item.frota === navio.frota ? navio.grupo.localToWorld(V(item.x, item.y, item.z)) : V(item.x, item.y, item.z));
  const vistas = criarVistas({ navio, posicaoDe });

  const abrirEspaco = (aberto) => {
    const r = $('painel').getBoundingClientRect();
    if (!aberto) diretor.abrirEspaco(0, 0);
    else if (innerWidth > 760) diretor.abrirEspaco(r.width / 2, 0);
    else diretor.abrirEspaco(0, (innerHeight - r.top) / 2 - 20);
  };
  const marcarBotao = (tipo) => document.querySelectorAll('#doca button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.tipo === tipo));
  const painel = new Painel($('painel'), {
    aoAbrir() { document.body.classList.add('com-painel'); abrirEspaco(true); },
    aoFechar(calado) {
      document.body.classList.remove('com-painel');
      abrirEspaco(false);
      vivo = null;
      marcarBotao(null);
      if (!guia.ativo) marcado = null;
      else if (!calado) guia.painelFechado();
    },
  });
  const faixa = new Faixa();

  // --- Siga a carga --------------------------------------------------------
  const guia = new Guia({
    jornada, painel, faixa,
    aoOlhar(j) {
      marcado = j.item;
      const { etapa: porEtapa } = vistas;
      armazem.abrir = j.vista === 'interior' && ['caminhao', 'armazem', 'estoque', 'fatura'].includes(j.etapa);
      if (j.etapa === 'fim') { marcado = null; armazem.abrir = false; diretor.geral(); }
      else if (j.trajeto && j.vista === 'interior') diretor.voar(...porEtapa[j.rumo === 'armazem' ? 'interior' : 'estoque']());
      else if (j.trajeto && j.rumo === 'guindaste') diretor.voar(...vistas.conteiner(j.item));
      else if (j.trajeto) diretor.voar(...vistas.trajeto(j.item, j.rumo === 'armazem'));
      else if (j.etapa === 'guindaste') diretor.voar(...vistas.subindo(j.guindaste));
      else diretor.voar(...porEtapa[j.etapa](j.item));
    },
    pular: () => jornada.pular(operar),
    aoTerminar() { marcado = null; armazem.abrir = false; diretor.geral(); },
  });
  const seguirUmaCarga = () => {
    encerrarAbertura();
    pararDeSeguir();
    vivo = null;
    marcarBotao(null);
    diretor.voar(...vistas.navio());
    guia.escolher();
  };

  // --- Explorar ------------------------------------------------------------
  const pararDeSeguir = () => {
    faixa.esconder();
    if (diretor.seguir) diretor.soltar();
  };
  const subirCom = (g) => {
    painel.fechar();
    diretor.voar(...vistas.subindo(g));
    faixa.mostrar(`Com o portêiner ${g.numero}`, 'Sair', () => { pararDeSeguir(); diretor.geral(); });
  };
  // Um contêiner fácil de ver: na beirada do navio, do lado do canal
  const naBeirada = () => navio.frota.itens.filter((i) => i.x > -10).sort((a, b) => b.z - a.z || b.y - a.y)[0] ?? frota.itens[0];

  function escolher({ tipo, item, maquina }, mover = true) {
    if (guia.ativo && !guia.escolhendo) return; // durante a jornada, quem conduz é o guia
    if (guia.escolhendo) painel.fechar();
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
      painel.abrir(ficha, { antes: [vivo], acao: { texto: 'Seguir uma carga', fazer: seguirUmaCarga } });
      const vista = vistas.conteiner(item);
      if (clicado) { // se a pessoa clicou, a vista está livre: basta se aproximar na mesma direção
        const dir = camera.position.clone().sub(vista[1]);
        vista[0] = dir.setLength(Math.min(32, dir.length())).add(vista[1]);
      }
      if (mover) diretor.voar(...vista);
    } else if (tipo === 'guindaste') {
      maquina ??= porteineres[1];
      painel.abrir(ficha, { titulo: `${ficha.titulo} ${maquina.numero}`, acao: { texto: 'Subir com a carga', fazer: () => subirCom(maquina) } });
      if (mover) diretor.voar(...vistas.guindaste(maquina));
    } else {
      painel.abrir(ficha);
      if (mover && vistas[tipo]) diretor.voar(...vistas[tipo]());
    }
    marcarBotao(tipo);
  }

  // Quem pode ser clicado
  const marcar = (obj, tipo, maquina) => { Object.assign(obj.userData, { tipo, maquina }); return obj; };
  porteineres.forEach((g) => marcar(g.grupo, 'guindaste', g));
  [...transteineres, ...enfeites].forEach((g) => marcar(g.grupo, 'patio', g));
  caminhoes.flat().forEach((m) => marcar(m, 'caminhao'));
  marcar(navio.grupo, 'navio');
  marcar(armazem.grupo, 'armazem');
  marcar(carreta[0], 'carreta');
  marcar(carreta[1], 'carreta');
  new Seletor(camera, renderer.domElement, [
    navio.frota.malha, frota.malha, navio.grupo, armazem.grupo, ...porteineres.map((g) => g.grupo),
    ...transteineres.map((g) => g.grupo), ...enfeites.map((g) => g.grupo), ...caminhoes.flat(), ...carreta,
  ], (achado) => escolher(achado, !['caminhao', 'carreta'].includes(achado.tipo)));

  document.querySelectorAll('#doca button').forEach((b) => b.addEventListener('click', () => escolher({ tipo: b.dataset.tipo })));
  $('seguir').addEventListener('click', seguirUmaCarga);
  $('inicio').addEventListener('click', () => { if (guia.ativo) guia.sair(); pararDeSeguir(); painel.fechar(); diretor.geral(); });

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
    if (guia.escolhendo) painel.fechar();
    marcarBotao(null);
    if (!guia.ativo) marcado = null;
    vivo = placaNumeros([
      ['contêineres', () => String(frota.itens.length + navio.frota.itens.length)],
      ['desenhos por quadro', () => String(desenhos)],
      ['quadros por segundo', () => String(Math.min(240, Math.round(1000 / qualidade.ms)))],
    ]);
    const rotulo = () => `Qualidade da imagem: ${qualidade.rotulo}`;
    painel.abrir(BASTIDORES, { antes: [vivo], acao: { texto: rotulo(), fazer: (e) => { qualidade.alternar(); e.currentTarget.textContent = rotulo(); } } });
  });
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (painel.aberto) painel.fechar();
    else if (guia.ativo) guia.sair();
    else if (faixa.visivel) faixa.fazer();
  });

  // --- Abertura ------------------------------------------------------------
  function encerrarAbertura() {
    if (!document.body.classList.contains('abertura')) return;
    document.body.classList.remove('abertura');
    if (diretor.modo === 'abertura') diretor.soltar();
    if (!painel.aberto) diretor.abrirEspaco(0, 0);
  }
  $('pular').addEventListener('click', () => { encerrarAbertura(); chegada.concluir(); diretor.geral(); });

  $('comecar').addEventListener('click', () => { chegada.concluir(); seguirUmaCarga(); });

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
  /** Um passo das máquinas. */
  function operar(dt) {
    chegada.avancar(dt);
    operacao.avancar(dt);
    jornada.avancar(dt);
  }

  // Durante um trajeto da jornada, as máquinas aceleram: pouco enquanto a carga
  // anda, muito enquanto ela só espera. Água, nuvens e gaivotas não aceleram.
  let ritmo = 1;
  const antesDaCarga = V(0, 0, 0);
  function ajustarRitmo(dt) {
    let alvo = 1;
    if (guia.ativo && jornada.trajeto) {
      const agora = posicaoDe(jornada.item);
      const parada = agora.distanceTo(antesDaCarga) < 0.5 * dt * ritmo;
      antesDaCarga.copy(agora);
      alvo = jornada.vista === 'interior' ? 2.6 : parada ? 8 : 2.6;
    }
    ritmo += (alvo - ritmo) * Math.min(1, dt * (alvo < ritmo ? 8 : 2.5));
  }

  function simular(dt) {
    relogio += dt;
    uCeu.uTempo.value += dt * (reduzir ? 0.15 : 1);
    if (reduzir && guia.ativo && jornada.trajeto) jornada.pular(operar); // sem viagem de câmera
    ajustarRitmo(dt);
    const passos = Math.ceil(ritmo); // passos curtos, para nada pular uma parada
    for (let i = 0; i < passos; i++) operar((dt * ritmo) / passos);
    vida.avancar(reduzir ? 0 : relogio, camera.position);
    armazem.aplicar(jornada.recebimento, dt, reduzir);
    const posar = ([cavalo, prancha], pose) => {
      for (const [m, p] of [[cavalo, pose.cavalo], [prancha, pose.prancha]]) {
        m.position.set(p.x, CAIS_Y, p.z);
        m.rotation.y = p.giro;
      }
    };
    operacao.transito.frota.forEach((c, i) => posar(caminhoes[i], c.pose));
    posar(carreta, jornada.carreta.pose);
    agUniformes.uNavio.value.set(navio.grupo.position.x, navio.grupo.position.z, chegada.velocidade);
  }

  let quadro = 0;
  function desenhar() {
    moldura.visible = Boolean(marcado?.frota) && !armazem.abrir;
    if (moldura.visible) {
      moldura.position.copy(posicaoDe(marcado));
      moldura.position.y += CAIXA.a / 2;
      moldura.rotation.y = marcado.giro;
      // verde depois da liberação
      moldura.material.color.set(guia.ativo && jornada.liberada ? '#6BE08D' : '#FFD36B');
    }
    renderer.shadowMap.needsUpdate = qualidade.sombraNesteQuadro(quadro++);
    renderer.info.autoReset = false;
    renderer.info.reset();
    renderer.render(cena, camera);
    desenhos = renderer.info.render.calls;
    triangulos = renderer.info.render.triangles;
    if (quadro % 12 === 0) { vivo?.atualizar(); guia.atualizar(); }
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
    escolher, diretor, qualidade, operacao, jornada, guia, numeros: () => ({ desenhos, triangulos, ms: qualidade.ms, nivel: qualidade.nivel.nome }),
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
