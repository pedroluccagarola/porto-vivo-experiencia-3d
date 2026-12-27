import * as THREE from 'three';
import { NAVIO, CORES } from '../config.js';
import { Montador } from '../nucleo/montador.js';
import { pintura, letreiro } from '../nucleo/materiais.js';
import { Frota, novoConteiner } from './conteiner.js';

const MEIO = NAVIO.comprimento / 2;
const BOCA = NAVIO.boca / 2;
const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Meia largura do casco em cada ponto. t vai de -1 (popa) a 1 (proa) e
// alt de 0 (linha d'água) a 1 (convés). Embaixo a proa é mais fina.
function meiaLargura(t, alt) {
  const inicio = 0.36 + 0.24 * alt;
  const proa = t > inicio ? 1 - ((t - inicio) / (1 - inicio)) ** (1.7 + 0.9 * alt) : 1;
  const popa = 1 - (0.42 - 0.3 * alt) * suave(-0.72, -1, t);
  return BOCA * Math.max(0, proa) * popa;
}
const alturaBorda = (t) => NAVIO.conves + 3.4 * suave(0.7, 0.95, t) + 0.9;

function criarCasco() {
  const FATIAS = 56;
  const pos = [], cor = [];
  const azul = new THREE.Color(CORES.casco), fundo = new THREE.Color(CORES.oxido), faixa = new THREE.Color(CORES.branco);
  const ponto = (t, nivel, lado) => {
    // níveis: 0 fundo, 1 fim da tinta vermelha, 2 faixa branca, 3 meio, 4 borda
    const y = [-2.5, 1.3, 1.65, 5.2, alturaBorda(t)][nivel];
    const alt = Math.min(1, Math.max(0, y / 10));
    return [t * (MEIO - 5 * (1 - alt) * suave(0.5, 1, t)), y, lado * meiaLargura(t, alt)];
  };
  const quad = (a, b, c, d, tinta) => {
    for (const p of [a, b, c, a, c, d]) { pos.push(...p); cor.push(tinta.r, tinta.g, tinta.b); }
  };
  const tintas = [fundo, faixa, azul, azul];
  for (const lado of [1, -1]) {
    for (let i = 0; i < FATIAS; i++) {
      const t0 = -1 + (2 * i) / FATIAS, t1 = -1 + (2 * (i + 1)) / FATIAS;
      for (let n = 0; n < 4; n++) {
        const [a, b, c, d] = [ponto(t0, n, lado), ponto(t1, n, lado), ponto(t1, n + 1, lado), ponto(t0, n + 1, lado)];
        if (lado > 0) quad(a, b, c, d, tintas[n]); else quad(d, c, b, a, tintas[n]);
      }
    }
  }
  for (let n = 0; n < 4; n++) { // popa reta
    quad(ponto(-1, n, -1), ponto(-1, n, 1), ponto(-1, n + 1, 1), ponto(-1, n + 1, -1), tintas[n]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3));
  g.computeVertexNormals();
  alisar(g, (x) => x > -MEIO + 0.1);
  return g;
}

// Média das normais nos pontos que se tocam: a curva da proa fica lisa.
// A popa fica de fora, porque ali a quina é de verdade.
function alisar(g, vale) {
  const p = g.attributes.position, n = g.attributes.normal, somas = new Map();
  const chave = (i) => `${p.getX(i).toFixed(2)},${p.getY(i).toFixed(2)},${p.getZ(i).toFixed(2)}`;
  for (const passo of ['somar', 'gravar']) for (let i = 0; i < p.count; i++) {
    if (!vale(p.getX(i))) continue;
    const k = chave(i), s = somas.get(k) ?? new THREE.Vector3();
    if (passo === 'somar') somas.set(k, s.add(V.fromBufferAttribute(n, i)));
    else { V.copy(s).normalize(); n.setXYZ(i, V.x, V.y, V.z); }
  }
}
const V = new THREE.Vector3();

function criarConves() {
  const forma = new THREE.Shape();
  const N = 40;
  for (let i = 0; i <= N; i++) { const t = -1 + (2 * i) / N; forma[i ? 'lineTo' : 'moveTo'](t * MEIO, meiaLargura(t, 1)); }
  for (let i = N; i >= 0; i--) { const t = -1 + (2 * i) / N; forma.lineTo(t * MEIO, -meiaLargura(t, 1)); }
  return new THREE.ShapeGeometry(forma).rotateX(-Math.PI / 2);
}

function criarEstrutura() {
  const m = new Montador();
  const b = CORES.branco, aco = '#6E7774', vidro = '#1B2A30', conves = '#6E3E32';
  m.forma(criarConves(), conves, 0, NAVIO.conves, 0);
  // convés elevado da proa
  m.caixa(15, 3, 13, 70, NAVIO.conves + 1.2, 0, conves);
  m.cilindro(1.1, 1.1, 5, 71, NAVIO.conves + 3.6, 0, aco, 10, true); // guincho da âncora
  m.viga([76, NAVIO.conves + 2, 0], [76, NAVIO.conves + 14, 0], 0.5, b);
  m.caixa(0.3, 0.3, 4, 76, NAVIO.conves + 11, 0, b);

  // tampas dos porões e pontes de amarração entre as baias
  for (let i = 0; i < NAVIO.baias; i++) {
    const x = NAVIO.primeiraBaia + i * NAVIO.passoBaia;
    m.caixa(12.6, NAVIO.base - NAVIO.conves, 26, x, (NAVIO.base + NAVIO.conves) / 2, 0, '#7B4A3C');
  }
  for (let i = 0; i <= NAVIO.baias; i++) {
    const x = NAVIO.primeiraBaia + (i - 0.5) * NAVIO.passoBaia;
    for (let k = -3; k <= 3; k++) m.viga([x, NAVIO.conves, k * 4.4], [x, NAVIO.conves + 7.2, k * 4.4], 0.35, aco);
    for (const h of [4, 7.2]) m.caixa(0.8, 0.25, 27, x, NAVIO.conves + h, 0, aco);
  }

  // casario: onde a tripulação mora e de onde o navio é comandado
  const cx = -62, y0 = NAVIO.conves;
  m.caixa(12, 20, 24, cx, y0 + 10, 0, b);
  for (let a = 0; a < 6; a++) {
    const y = y0 + 3 + a * 3;
    for (let k = 0; k < 9; k++) {
      m.caixa(0.15, 1, 1.1, cx + 6.02, y, -9.6 + k * 2.4, vidro);
      if (k < 5) for (const l of [1, -1]) m.caixa(1.1, 1, 0.15, cx - 4.4 + k * 2.2, y, 12.02 * l, vidro);
    }
    for (const l of [1, -1]) m.caixa(12.6, 0.18, 1.6, cx, y - 1.3, 12.7 * l, b);
  }
  m.caixa(10, 3.4, 29, cx + 0.5, y0 + 21.7, 0, b);               // ponte de comando
  m.caixa(10.3, 1.3, 27.6, cx + 0.5, y0 + 22.1, 0, vidro);
  m.caixa(11, 0.4, 30, cx + 0.5, y0 + 23.6, 0, b);
  m.viga([cx, y0 + 23.6, 0], [cx, y0 + 31, 0], 0.6, b);
  m.caixa(0.4, 0.4, 5, cx, y0 + 28, 0, b);
  m.caixa(0.5, 0.5, 3.4, cx + 0.8, y0 + 30, 0, CORES.escuro);
  for (const l of [1, -1]) {                                     // baleeiras
    m.caixa(6.5, 2, 2.2, cx - 1, y0 + 8, 14 * l, '#D0602B');
    m.caixa(4, 1, 1.8, cx - 1, y0 + 9.4, 14 * l, '#D0602B');
  }
  m.caixa(7, 17, 9, -76, y0 + 8.5, 0, b);                        // chaminé
  m.caixa(7.1, 4, 9.1, -76, y0 + 13, 0, CORES.amarelo);
  m.caixa(7.1, 2, 9.1, -76, y0 + 16.4, 0, CORES.casco);
  for (const z of [-2, 0, 2]) m.cilindro(0.5, 0.5, 2.4, -76, y0 + 18, z, CORES.escuro, 8);
  for (const l of [1, -1]) {
    m.corrimao([-86, y0 + 0.9, 11.4 * l], [-70, y0 + 0.9, 12.6 * l], b);
    m.corrimao([cx - 5, y0 + 23.8, 14.6 * l], [cx + 6, y0 + 23.8, 14.6 * l], b);
  }
  return m.pronto();
}

export function criarNavio(sorteio) {
  const grupo = new THREE.Group();
  const casco = new THREE.Mesh(criarCasco(), pintura);
  const estrutura = new THREE.Mesh(criarEstrutura(), pintura);
  casco.castShadow = estrutura.castShadow = casco.receiveShadow = estrutura.receiveShadow = true;
  grupo.add(casco, estrutura);

  if (typeof document !== 'undefined') {
    for (const l of [1, -1]) {
      const linha = letreiro('MARESIA', 5.6);
      linha.position.set(-8, 5.5, (BOCA + 0.06) * l);
      const nome = letreiro('AURORA', 2.1);
      nome.position.set(46, 7.7, (BOCA + 0.06) * l);
      if (l < 0) linha.rotation.y = nome.rotation.y = Math.PI;
      grupo.add(linha, nome);
    }
  }

  // Carga: cada baia tem uma altura média, para o perfil não ficar reto
  const frota = new Frota(NAVIO.baias * NAVIO.fileiras * 5);
  const pilhas = []; // pilhas[baia][fileira] = contêineres de baixo para cima
  for (let b = 0; b < NAVIO.baias; b++) {
    const media = [3, 4, 5, 4, 4, 5, 4, 3][b];
    pilhas.push([]);
    for (let f = 0; f < NAVIO.fileiras; f++) {
      const pilha = [];
      const altura = Math.max(2, media - (sorteio.num() < 0.28 ? 1 : 0));
      for (let c = 0; c < altura; c++) {
        const item = novoConteiner(sorteio);
        item.lugar = `No navio, baia ${b + 1}`;
        frota.por(item, NAVIO.primeiraBaia + b * NAVIO.passoBaia, NAVIO.base + c * 2.62, (f - (NAVIO.fileiras - 1) / 2) * NAVIO.passoFileira);
        pilha.push(item);
      }
      pilhas[b].push(pilha);
    }
  }
  grupo.add(frota.malha);
  return { grupo, frota, pilhas };
}
