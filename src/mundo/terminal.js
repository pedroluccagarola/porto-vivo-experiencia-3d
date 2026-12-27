import * as THREE from 'three';
import { CAIS_Y, PATIO, PISTA, PORTEINER, PORTARIA, ARMAZEM as A, CORES } from '../config.js';
import { Montador } from '../nucleo/montador.js';
import { pintura, GLSL_RUIDO } from '../nucleo/materiais.js';
import { pecasCaminhao, PRANCHA_Y } from '../modelos/caminhao.js';
import { novoConteiner } from '../modelos/conteiner.js';

const AREA = { x0: -160, x1: 160, z0: -150, z1: 0 };

// Piso do terminal, pintado por código: placas, trilhos, faixas e manchas de pneu
function pintarPiso(sorteio) {
  const E = 6.4;
  const c = document.createElement('canvas');
  c.width = (AREA.x1 - AREA.x0) * E;
  c.height = (AREA.z1 - AREA.z0) * E;
  const x = c.getContext('2d');
  const X = (v) => (v - AREA.x0) * E, Z = (v) => (v - AREA.z0) * E;
  const ret = (x0, z0, x1, z1, cor) => { x.fillStyle = cor; x.fillRect(X(x0), Z(z0), (x1 - x0) * E, (z1 - z0) * E); };

  x.fillStyle = '#6F726B'; x.fillRect(0, 0, c.width, c.height);
  ret(AREA.x0, -34, AREA.x1, 0, '#8C8D83');
  for (let i = 0; i < 520; i++) { // placas de concreto com tons diferentes
    const px = Math.floor(sorteio.entre(-20, 20)) * 8, pz = -Math.ceil(sorteio.entre(0, 18)) * 8;
    ret(px, pz, px + 8, pz + 8, `rgba(${sorteio.num() < 0.5 ? '30,34,32' : '205,205,190'},${sorteio.entre(0.02, 0.09)})`);
  }
  x.fillStyle = 'rgba(40,44,42,.35)';
  for (let v = AREA.x0; v < AREA.x1; v += 8) x.fillRect(X(v), 0, 1, c.height);
  for (let v = AREA.z0; v < AREA.z1; v += 8) x.fillRect(0, Z(v), c.width, 1);

  // pista dos caminhões: asfalto, marcas de pneu e bordas pintadas
  const curva = (larg, cor, traco = []) => {
    x.strokeStyle = cor; x.lineWidth = larg * E; x.setLineDash(traco.map((t) => t * E));
    x.beginPath();
    x.roundRect(X(-PISTA.x - PISTA.raio), Z(PISTA.zPatio), (PISTA.x + PISTA.raio) * 2 * E, (PISTA.zCais - PISTA.zPatio) * E, PISTA.raio * E);
    x.stroke(); x.setLineDash([]);
  };
  curva(5.4, '#D6D3C2'); curva(5, '#4F5450');
  curva(2.6, 'rgba(24,28,27,.35)'); curva(1.2, '#4F5450');
  for (const z of [-34, -48]) ret(-90, z - 0.12, 90, z + 0.12, '#C9C6B4');
  for (let v = -84; v < 90; v += 9) ret(v, -41.1, v + 4, -40.9, '#C9C6B4');
  ret(-92, -48, 92, -34, 'rgba(50,55,52,.5)');

  // rua da carreta de estrada: por fora do circuito, até a portaria
  for (const [x0, z0, x1, z1] of [[-160, -59.4, 130.6, -55.6], [125.4, -59.4, 130.6, -7.4], [125.4, -12.6, 160, -7.4]]) ret(x0, z0, x1, z1, '#585D58');
  for (let v = -52; v < -12; v += 5) ret(127.9, v, 128.1, v + 2.4, '#D6D3C2');

  for (const z of [PORTEINER.zMar, PORTEINER.zTerra]) { // trilhos
    ret(AREA.x0, z - 0.7, AREA.x1, z + 0.7, '#6B6C64'); ret(AREA.x0, z - 0.12, AREA.x1, z + 0.12, '#2B2F2E');
  }
  ret(AREA.x0, -1.5, AREA.x1, -0.9, CORES.amarelo);
  for (let v = AREA.x0; v < AREA.x1; v += 4) ret(v, -1.5, v + 2, -0.9, '#3A3D39');

  // vagas do pátio, com sombra de contato para "assentar" as pilhas
  for (const z0 of [PATIO.z0, ...PATIO.fundos]) for (let b = 0; b < PATIO.baias; b++) {
    const px = PATIO.x0 + b * PATIO.passoX;
    const zf = z0 - (PATIO.fileiras - 1) * PATIO.passoZ - 1.5;
    x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 9;
    ret(px - 6.2, zf, px + 6.2, z0 + 1.5, '#474C48');
    x.shadowBlur = 0;
    x.strokeStyle = '#B9B7A5'; x.lineWidth = 1.4;
    for (let f = 0; f < PATIO.fileiras; f++) x.strokeRect(X(px - 6.3), Z(z0 - f * PATIO.passoZ - 1.3), 12.6 * E, 2.6 * E);
  }
  for (let i = 0; i < 130; i++) { // óleo e água parada
    const r = sorteio.entre(4, 22);
    x.fillStyle = `rgba(25,30,30,${sorteio.entre(0.05, 0.16)})`;
    x.beginPath(); x.ellipse(sorteio.num() * c.width, Z(sorteio.entre(-50, -2)), r * 1.8, r * 0.6, 0, 0, 7); x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 12;
  return t;
}

function criarCais() {
  const m = new Montador();
  m.caixa(1500, 6, 1, 0, 0, -0.5, '#6F716A');                   // parede do cais
  m.caixa(1500, 0.5, 0.7, 0, CAIS_Y + 0.1, -0.35, '#A09F93');   // meio-fio
  for (let x = -150; x <= 150; x += 12) {
    m.caixa(1.6, 3.4, 0.9, x, 1.2, 0.45, '#1C2020');            // defensas de borracha
    m.caixa(1.9, 0.3, 1, x, 2.9, 0.45, '#777A74');
    m.cilindro(0.42, 0.34, 0.9, x + 6, CAIS_Y + 0.6, -0.55, CORES.amarelo, 8); // cabeços
    m.cilindro(0.6, 0.6, 0.18, x + 6, CAIS_Y + 1.05, -0.55, CORES.amarelo, 8);
  }
  return m.pronto();
}

// Silhuetas ao longe: silos, tanques e a cidade com seus prédios inclinados
function criarEntorno(sorteio) {
  const m = new Montador();
  const y = CAIS_Y;
  for (let i = 0; i < 10; i++) {
    const x = -190 - (i % 5) * 17, z = -55 - Math.floor(i / 5) * 18;
    m.cilindro(7.4, 7.4, 30, x, y + 15, z, '#A9AFA6', 20);
    m.cilindro(1, 7.6, 4, x, y + 32, z, '#8F978F', 20);
  }
  m.caixa(96, 3, 4, -224, y + 38, -64, '#7E8882');
  for (const x of [-180, -224, -268]) m.viga([x, y, -64], [x, y + 37, -64], 1.6, '#7E8882');
  m.caixa(9, 48, 9, -174, y + 24, -64, '#98A09A');
  m.viga([-174, y + 44, -60], [-210, y + 18, -6], 2.6, '#7E8882');
  for (let i = 0; i < 6; i++) m.cilindro(15, 15, 15, -330 - (i % 3) * 38, y + 7.5, -60 - Math.floor(i / 3) * 42, '#B4B9B0', 28);
  return m.pronto();
}

// A cidade: prédios com andares e janelas pintados no shader. Alguns são
// levemente inclinados, homenagem aos prédios da orla de Santos.
function criarCidade(sorteio) {
  const m = new Montador();
  for (let i = 0; i < 260; i++) {
    const h = sorteio.entre(9, 34) * (sorteio.num() < 0.2 ? 1.7 : 1);
    const inclina = sorteio.num() < 0.09 ? sorteio.entre(0.02, 0.04) : 0;
    m.caixa(sorteio.entre(11, 24), h, sorteio.entre(11, 20), sorteio.entre(-900, 900), CAIS_Y + h / 2, sorteio.entre(-760, -400),
      sorteio.um(['#A79C88', '#B8AA94', '#8E8F86', '#A98F7C', '#92877A']), 0, inclina);
  }
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ; varying vec3 vN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=position; vN=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ; varying vec3 vN;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float lado = abs(vN.x) > .5 ? vQ.z : vQ.x;
        float janela = smoothstep(.35,.45,fract(vQ.y/3.2)) * smoothstep(.3,.4,fract(lado/3.4));
        diffuseColor.rgb *= 1. - .5*janela*step(abs(vN.y),.5);`);
  };
  return new THREE.Mesh(m.pronto(), mat);
}

function criarMata(sorteio) {
  const TOTAL = 1500, OUTRA = 700;
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const mata = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), TOTAL);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), cor = new THREE.Color();
  for (let i = 0; i < TOTAL; i++) {
    const outraMargem = i < OUTRA;
    const x = sorteio.entre(-800, 800);
    const z = outraMargem ? sorteio.entre(432, 560) : sorteio.entre(-390, -162);
    const r = sorteio.entre(3, 7.5);
    m.compose(new THREE.Vector3(x, outraMargem ? 2.5 : CAIS_Y + 1, z), q, new THREE.Vector3(r * 1.3, r * sorteio.entre(0.6, 1), r));
    mata.setMatrixAt(i, m);
    mata.setColorAt(i, cor.set(sorteio.um(['#33523C', '#3F6043', '#2C4A3C', '#56693F'])));
  }
  return mata;
}

function criarDetalhes(sorteio) {
  const m = new Montador();
  const pontosDeLuz = [];
  const y = CAIS_Y;
  for (const z of [-44.5, -82, -107, -134]) for (const x of [-101, -33, 35, 104]) { // torres de luz
    if (z === -44.5 && Math.abs(x) > 90) continue;
    m.cilindro(0.22, 0.5, 30, x, y + 15, z, '#8B9591', 8);
    m.cilindro(1.7, 1.7, 0.4, x, y + 30, z, '#6A7471', 10);
    pontosDeLuz.push(x, y + 29.6, z);
  }
  // prédio da administração
  m.caixa(26, 9, 14, 146, y + 4.5, -118, '#C5CBC4');
  for (const h of [3, 6.4]) m.caixa(26.2, 1.4, 14.2, 146, y + h, -118, '#2B444B');
  m.caixa(27, 0.6, 15, 146, y + 9.2, -118, CORES.canal);
  // portaria de saída: cobertura, guarita e a cancela já aberta
  const { x: gx, z: gz } = PORTARIA;
  m.caixa(15, 0.8, 8, gx + 2, y + 6.4, gz, CORES.amarelo);
  m.caixa(15.2, 0.3, 8.2, gx + 2, y + 6.95, gz, CORES.canal);
  for (const px of [-4.6, 8.6]) for (const pz of [-3, 3]) m.caixa(0.5, 6, 0.5, gx + px, y + 3, gz + pz, CORES.aco);
  m.caixa(2.4, 2.8, 3.4, gx + 5, y + 1.4, gz, CORES.branco);
  m.caixa(2.5, 1.1, 2.8, gx + 5, y + 1.9, gz, '#20343A');
  m.caixa(0.5, 1.1, 0.5, gx + 3.3, y + 0.55, gz + 3, CORES.oxido);
  m.viga([gx + 3.3, y + 1, gz + 3], [gx + 2.6, y + 5.6, gz + 3], 0.16, CORES.branco);

  // pessoas, para dar escala: colete laranja e capacete claro
  for (const [px, pz] of [[-58, -2.6], [-56.8, -2.3], [-9, -2.4], [27, -2.6], [28.4, -2.8], [72, -2.4], [-70, -36], [-68.6, -36.5], [36, -36.4], [84, -36], [133.6, -29.6], [160, -30], [161.5, -29.4], [174, -40]]) {
    const g = sorteio.entre(0, 3);
    m.caixa(0.45, 0.85, 0.35, px, y + 0.43, pz, '#2A3440', g);
    m.caixa(0.6, 0.7, 0.4, px, y + 1.2, pz, '#E0672A', g);
    m.caixa(0.34, 0.34, 0.34, px, y + 1.72, pz, '#E9E6D4', g);
  }
  return { geo: m.pronto(), pontosDeLuz };
}

export function criarTerminal({ sorteio, frota, horario }) {
  const grupo = new THREE.Group();
  const solido = (geo) => {
    const m = new THREE.Mesh(geo, pintura);
    m.castShadow = m.receiveShadow = true;
    grupo.add(m);
    return m;
  };

  const piso = new THREE.Mesh(
    new THREE.PlaneGeometry(AREA.x1 - AREA.x0, AREA.z1 - AREA.z0).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: pintarPiso(sorteio), roughness: 0.88 }),
  );
  piso.position.set((AREA.x0 + AREA.x1) / 2, CAIS_Y + 0.02, (AREA.z0 + AREA.z1) / 2);

  // Terreno em volta, com manchas de mato e chão batido feitas no shader
  const matTerra = new THREE.MeshStandardMaterial({ color: '#80827A', roughness: 1 });
  matTerra.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vM;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vM;\n${GLSL_RUIDO}`)
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        float n = ruido(vec3(vM.xz*.03, 1.))*.65 + ruido(vec3(vM.xz*.17, 4.))*.35;
        float mato = smoothstep(.46,.6,n) * smoothstep(-150.,-185.,vM.z);
        diffuseColor.rgb = mix(diffuseColor.rgb*(.78+.4*n), vec3(.085,.14,.075), mato);`);
  };
  const terra = new THREE.Mesh(new THREE.PlaneGeometry(2600, 1100).rotateX(-Math.PI / 2), matTerra);
  terra.position.set(0, CAIS_Y - 0.03, -550);
  const margem = new THREE.Mesh(new THREE.PlaneGeometry(2600, 500).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#3F5744', roughness: 1 }));
  margem.position.set(0, 0.8, 680);
  piso.receiveShadow = terra.receiveShadow = true;
  grupo.add(piso, terra, margem, criarMata(sorteio), criarCidade(sorteio));

  solido(criarCais());
  const entorno = solido(criarEntorno(sorteio));
  entorno.castShadow = false;
  const { geo, pontosDeLuz } = criarDetalhes(sorteio);
  solido(geo);

  // Carretas encostadas nas docas, de ré
  const { cavalo, prancha } = pecasCaminhao('estrada');
  for (const doca of [1, 5, 6]) {
    const x = A.doca(doca), z = A.z + A.fundo / 2 + 8;
    for (const [g, dz] of [[cavalo, 7.9], [prancha, 0]]) {
      const m = solido(g);
      m.position.set(x, CAIS_Y, z + dz);
      m.rotation.y = -Math.PI / 2;
    }
    const item = novoConteiner(sorteio);
    item.lugar = 'Na doca do armazém';
    frota.por(item, x, PRANCHA_Y, z, -Math.PI / 2);
  }

  // Lâmpadas ainda acesas no fim da madrugada
  const luzes = new THREE.Points(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pontosDeLuz, 3)),
    new THREE.PointsMaterial({ map: brilho(), color: CORES.sodio, size: 9, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: horario.luzes ?? 0.75 }),
  );
  grupo.add(luzes);
  return { grupo };
}

function brilho() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, '#fff'); g.addColorStop(0.16, 'rgba(255,255,255,.7)'); g.addColorStop(0.4, 'rgba(255,255,255,.14)'); g.addColorStop(1, 'transparent');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
