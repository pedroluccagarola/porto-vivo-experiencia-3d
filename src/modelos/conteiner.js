import * as THREE from 'three';
import { CAIXA, TINTAS } from '../config.js';
import { gerarCodigo } from '../dados/codigoIso.js';

// ---------------------------------------------------------------------------
// FROTA: centenas de contêineres com UM pedido de desenho (instancing).
// A placa de vídeo recebe uma caixa só e uma lista com posição, cor e letreiro
// de cada cópia. Sem isso, mil contêineres seriam mil pedidos por quadro.
// ---------------------------------------------------------------------------

const LADO = 218;               // altura, em pixels, de cada lateral na textura
const TAM = 1024;
const LINHAS = ['', 'MARÉ ALTA', 'MARESIA', 'VENTO LESTE']; // empresas fictícias

// A textura não guarda cores, guarda "instruções", uma em cada canal:
// vermelho = claro/escuro do metal, verde = letras, azul = ferrugem.
// O shader mistura isso com a cor de cada contêiner.
function desenharTextura() {
  const c = document.createElement('canvas');
  c.width = c.height = TAM;
  const x = c.getContext('2d');
  x.fillStyle = 'rgb(190,0,0)';
  x.fillRect(0, 0, TAM, TAM);

  const ondas = (px, py, w, h, passo) => {
    for (let i = 0; i < w; i += passo) {
      const g = x.createLinearGradient(px + i, 0, px + i + passo, 0);
      g.addColorStop(0, 'rgb(120,0,0)');
      g.addColorStop(0.25, 'rgb(205,0,0)');
      g.addColorStop(0.6, 'rgb(228,0,0)');
      g.addColorStop(0.85, 'rgb(150,0,0)');
      g.addColorStop(1, 'rgb(120,0,0)');
      x.fillStyle = g;
      x.fillRect(px + i, py, passo, h);
    }
  };
  const moldura = (px, py, w, h, e) => {
    x.strokeStyle = 'rgb(165,0,0)';
    x.lineWidth = e;
    x.strokeRect(px + e / 2, py + e / 2, w - e, h - e);
  };
  const somar = (cor, fn) => { // soma em um canal sem apagar os outros
    x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = cor; fn(); x.restore();
  };

  LINHAS.forEach((nome, i) => {
    const y = i * LADO;
    ondas(0, y, TAM, LADO, 25.6);
    moldura(0, y, TAM, LADO, 12);
    if (nome) somar('rgb(0,235,0)', () => {
      x.font = '800 118px "Big Shoulders Stencil", "Arial Narrow", sans-serif';
      x.textBaseline = 'middle';
      x.fillText(nome, i === 2 ? 560 : 70, y + LADO / 2 + 6, 540);
    });
    somar('rgb(0,190,0)', () => { x.font = '700 26px sans-serif'; x.textAlign = 'right'; x.fillText('PVVU', TAM - 34, y + 46); });
    somar('rgb(0,0,150)', () => { // escorridos de ferrugem
      for (let k = 0; k < 16; k++) {
        const px = (k * 197 + i * 61) % TAM;
        x.fillRect(px, y + LADO - 12 - ((k * 37) % 46), 5 + (k % 4) * 4, 12 + ((k * 37) % 46));
      }
    });
  });

  // Teto e portas ficam na faixa de baixo
  const y = LADO * 4;
  ondas(0, y, 640, 152, 16);
  moldura(0, y, 640, 152, 6);
  x.fillStyle = 'rgb(205,0,0)';
  x.fillRect(656, y, 152, 152);
  moldura(656, y, 152, 152, 10);
  x.fillStyle = 'rgb(105,0,0)';
  x.fillRect(730, y, 4, 152);
  x.fillStyle = 'rgb(245,0,0)';
  for (const px of [682, 710, 750, 778]) x.fillRect(px, y + 8, 5, 136); // travas da porta
  ondas(824, y, 152, 152, 19);
  moldura(824, y, 152, 152, 10);
  return c;
}

function criarGeometria() {
  const g = new THREE.BoxGeometry(CAIXA.c, CAIXA.a, CAIXA.l);
  g.translate(0, CAIXA.a / 2, 0); // a origem fica no fundo da caixa, bom para empilhar
  const uv = g.attributes.uv;
  const topo = 1 - (LADO * 4) / TAM, f = 0.003; // folga para uma região não vazar na outra
  const regiao = {
    porta: [656 / TAM, 0, 808 / TAM, topo - f],
    fundo: [824 / TAM, 0, 976 / TAM, topo - f],
    teto: [0, 0, 640 / TAM, topo - f],
    lado: [0, topo + f, 1, topo + LADO / TAM - f],
  };
  // ordem das faces no BoxGeometry: +x, -x, +y, -y, +z, -z
  ['porta', 'fundo', 'teto', 'teto', 'lado', 'lado'].forEach((nome, face) => {
    const [u0, v0, u1, v1] = regiao[nome];
    for (let i = face * 4; i < face * 4 + 4; i++) {
      uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
    }
  });
  return g;
}

let material;
export function materialConteiner() {
  if (material) return material;
  material = new THREE.MeshStandardMaterial({ roughness: 0.68, metalness: 0.15 });
  if (typeof document === 'undefined') return material; // nos testes não há tela
  const mapa = new THREE.CanvasTexture(desenharTextura());
  mapa.anisotropy = 8;
  material.map = mapa;
  material.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float letreiro;')
      .replace('#include <uv_vertex>', `#include <uv_vertex>
        if (uv.y > ${(1 - (LADO * 4) / TAM).toFixed(4)}) vMapUv.y += letreiro * ${(LADO / TAM).toFixed(5)};`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <map_fragment>', '')
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        vec4 t = texture2D(map, vMapUv);
        diffuseColor.rgb *= .32 + .85 * t.r;
        vec3 letra = dot(vColor.rgb, vec3(.33)) > .38 ? vec3(.03,.09,.09) : vec3(.78,.8,.76); // contraste em caixas claras
        diffuseColor.rgb = mix(diffuseColor.rgb, letra * (.35 + .75*t.r), t.g * .92);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.2,.075,.035), t.b * .7);`);
  };
  return material;
}

let numero = 0;
export function novoConteiner(sorteio) {
  numero += 1;
  return {
    codigo: gerarCodigo('PVVU', 304000 + numero * 37),
    cor: new THREE.Color(sorteio.um(TINTAS)).multiplyScalar(sorteio.entre(0.86, 1.1)),
    letreiro: sorteio.um([0, 0, 1, 2, 3]),
    lugar: '',
    frota: null, indice: -1,
    x: 0, y: 0, z: 0, giro: 0,
  };
}

const M = new THREE.Matrix4();

export class Frota {
  constructor(capacidade) {
    this.itens = [];
    this.malha = new THREE.InstancedMesh(criarGeometria(), materialConteiner(), capacidade);
    this.malha.count = 0;
    this.malha.castShadow = this.malha.receiveShadow = true;
    this.malha.frustumCulled = false; // as cópias se mexem, então o limite calculado ficaria velho
    this.malha.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(capacidade * 3), 3);
    this.letreiros = new THREE.InstancedBufferAttribute(new Float32Array(capacidade), 1);
    this.malha.geometry.setAttribute('letreiro', this.letreiros);
    this.malha.userData.frota = this;
  }

  por(item, x, y, z, giro = 0) {
    if (this.itens.length >= this.malha.instanceMatrix.count) throw new Error('Frota cheia');
    item.frota = this;
    item.indice = this.itens.push(item) - 1;
    this.malha.count = this.itens.length;
    this.#pintar(item);
    this.mover(item, x, y, z, giro);
    return item;
  }

  mover(item, x, y, z, giro = 0) {
    item.x = x; item.y = y; item.z = z; item.giro = giro;
    M.makeRotationY(giro).setPosition(x, y, z);
    this.malha.setMatrixAt(item.indice, M);
    this.malha.instanceMatrix.needsUpdate = true;
  }

  // Para não deixar buraco na lista, o último ocupa a vaga de quem saiu.
  tirar(item) {
    const ultimo = this.itens.pop();
    if (ultimo !== item) {
      this.itens[item.indice] = ultimo;
      ultimo.indice = item.indice;
      this.#pintar(ultimo);
      this.mover(ultimo, ultimo.x, ultimo.y, ultimo.z, ultimo.giro);
    }
    this.malha.count = this.itens.length;
    item.frota = null;
    item.indice = -1;
    return item;
  }

  #pintar(item) {
    this.malha.setColorAt(item.indice, item.cor);
    this.malha.instanceColor.needsUpdate = true;
    this.letreiros.setX(item.indice, item.letreiro);
    this.letreiros.needsUpdate = true;
  }
}
