import { CAIS_Y, CAIXA, NAVIO, PATIO, PISTA, PORTEINER } from '../config.js';
import { Executor, mover, esperar, ate, juntos } from './roteiro.js';
import { Transito } from './transito.js';
import { VOLTA, paradaCais, paradaPatio, FIM_PATIO } from './pista.js';
import { PRANCHA_Y } from '../modelos/caminhao.js';
import { novoConteiner } from '../modelos/conteiner.js';

// ---------------------------------------------------------------------------
// OPERAÇÃO: o caminho do contêiner, navio -> caminhão -> pátio.
// Aqui não há desenho nem tela, só regras. Por isso dá para testar no Node.
// ---------------------------------------------------------------------------

export const xBaiaNavio = (b) => NAVIO.primeiraBaia + b * NAVIO.passoBaia;
const xBaiaPatio = (b) => PATIO.x0 + b * PATIO.passoX;
const zFileira = (f) => PATIO.z0 - f * PATIO.passoZ;

export class Operacao {
  constructor({ navio, frota, porteineres, transteineres, sorteio, quantosCaminhoes = 7, aoAvisar = () => {} }) {
    Object.assign(this, { navio, frota, porteineres, transteineres, sorteio, aoAvisar });
    this.atracado = false;
    this.descarregados = 0;
    this.transito = new Transito(quantosCaminhoes);
    this.pilhas = this.#encherPatio();
    this.reservas = this.pilhas.map((b) => b.map(() => 0));
    transteineres.forEach((t) => { t.fila = []; });

    // Dois caminhões já começam carregados, para o pátio trabalhar desde o início
    for (const c of this.transito.frota.filter((k) => k.s > paradaCais(PISTA.x) && k.s < FIM_PATIO - 120).slice(0, 2)) {
      c.carga = frota.por(novoConteiner(sorteio), 0, 0, 0);
      this.#mandarAoPatio(c);
    }
    this.executores = [
      ...porteineres.map((p, i) => new Executor(this.#descarregar(p, PORTEINER.grupos[i]))),
      ...transteineres.map((t) => new Executor(this.#empilhar(t))),
    ];
  }

  avancar(dt) {
    this.#orientarCaminhoes();
    this.transito.avancar(dt);
    for (const e of this.executores) e.avancar(dt);
    for (const g of this.porteineres) g.aplicar(dt);
    for (const g of this.transteineres) g.aplicar();
  }

  // --- Portêiner: tira do navio e põe no caminhão ---------------------------
  *#descarregar(g, baias) {
    yield* ate(() => this.atracado);
    yield* esperar((g.numero % 3) * 1.2);
    yield* mover(g, 'angulo', 0, 0.42);
    for (const b of baias) {
      yield* mover(g, 'x', xBaiaNavio(b), 2.5);
      for (let alvo; (alvo = this.#proximoDaBaia(b));) {
        const z = this.navio.grupo.position.z + alvo.item.z;
        const topo = alvo.item.y + CAIXA.a;
        yield* mover(g, 'trole', z, 11);
        yield* mover(g, 'altura', topo, 9);
        yield* esperar(0.7); // travas giram nos quatro cantos
        alvo.pilha.pop();
        const { x } = this.navio.grupo.position;
        const item = this.navio.frota.tirar(alvo.item);
        g.carga = this.frota.por(item, x + item.x, item.y, z);
        item.lugar = `No portêiner ${g.numero}`;
        this.aoAvisar(`Portêiner ${g.numero} içou o contêiner ${item.codigo}`);
        yield* mover(g, 'altura', PORTEINER.alturaSegura, 6.5);
        yield* mover(g, 'trole', PISTA.zCais, 9);
        // desce até perto e só pousa quando houver um caminhão parado embaixo
        yield* mover(g, 'altura', CAIS_Y + 13, 9);
        let caminhao;
        yield* ate(() => (caminhao = this.transito.frota.find((c) => c.destino === g && c.parado)));
        yield* mover(g, 'altura', PRANCHA_Y + CAIXA.a, 6);
        yield* esperar(0.6);
        g.carga = null;
        caminhao.carga = item;
        this.descarregados += 1;
        yield* mover(g, 'altura', CAIS_Y + 9, 6);
        this.#mandarAoPatio(caminhao);
        yield* mover(g, 'altura', PORTEINER.alturaSegura, 10);
      }
    }
  }

  // Sempre o mais alto da baia; no empate, o mais perto do canal
  #proximoDaBaia(b) {
    let melhor = null;
    for (const pilha of this.navio.pilhas[b]) {
      const item = pilha.at(-1);
      if (item && (!melhor || item.y > melhor.item.y + 0.1 || (item.y > melhor.item.y - 0.1 && item.z > melhor.item.z))) melhor = { item, pilha };
    }
    return melhor;
  }

  // --- Transtêiner: tira do caminhão e empilha no pátio ---------------------
  *#empilhar(t) {
    const ALTO = CAIS_Y + 16;
    for (;;) {
      yield* ate(() => t.fila.length > 0);
      const c = t.fila.shift();
      const { baia, fileira } = c.destino;
      yield* juntos(mover(t, 'x', xBaiaPatio(baia), 3.5), mover(t, 'trole', PISTA.zPatio, 6));
      yield* ate(() => c.parado);
      yield* mover(t, 'altura', PRANCHA_Y + CAIXA.a, 6);
      yield* esperar(0.6);
      const item = c.carga;
      c.carga = null;
      t.carga = item;
      item.lugar = `No transtêiner ${t.numero}`;
      yield* mover(t, 'altura', ALTO, 5);
      c.destino = null;
      c.parada = null;
      yield* mover(t, 'trole', zFileira(fileira), 6);
      const pilha = this.pilhas[baia][fileira];
      yield* mover(t, 'altura', CAIS_Y + (pilha.length + 1) * CAIXA.a, 6);
      yield* esperar(0.4);
      t.carga = null;
      pilha.push(item);
      this.reservas[baia][fileira] -= 1;
      item.lugar = `No pátio, baia ${baia + 1}, fileira ${fileira + 1}, altura ${pilha.length}`;
      this.aoAvisar(`${item.codigo} chegou ao pátio`);
      yield* mover(t, 'altura', ALTO, 7);
    }
  }

  // --- Caminhões ------------------------------------------------------------
  #orientarCaminhoes() {
    for (const c of this.transito.frota) {
      if (c.s >= VOLTA) c.s -= VOLTA; // completou a volta
      if (!c.carga && !c.destino && c.s < 12) this.#mandarAoCais(c);
      // ao entrar na reta do pátio, avisa o transtêiner que vai atendê-lo
      if (c.destino?.transteiner && !c.avisou && c.s > paradaPatio(PISTA.x) - 30) {
        c.avisou = true;
        c.destino.transteiner.fila.push(c);
      }
    }
  }

  #mandarAoCais(c) {
    const espera = (g) => this.transito.frota.filter((k) => k.destino === g).length;
    // o guindaste com menos caminhões; no empate, o mais à frente, para não travar a pista
    const g = [...this.porteineres].reverse().sort((a, b) => espera(a) - espera(b))[0];
    c.destino = g;
    c.parada = paradaCais(g.x);
  }

  #mandarAoPatio(c) {
    const vagas = [];
    this.pilhas.forEach((baia, b) => baia.forEach((pilha, f) => {
      if (pilha.length + this.reservas[b][f] < PATIO.camadas) vagas.push([b, f]);
    }));
    if (!vagas.length) { this.#liberarVaga(); return this.#mandarAoPatio(c); }
    const [baia, fileira] = this.sorteio.um(vagas);
    this.reservas[baia][fileira] += 1;
    const metade = PATIO.baias / 2;
    c.destino = { baia, fileira, transteiner: this.transteineres[baia < metade ? 0 : 1] };
    c.parada = paradaPatio(xBaiaPatio(baia));
    c.avisou = false;
    c.carga.lugar = 'No caminhão, a caminho do pátio';
  }

  // Pátio cheio: alguns contêineres já liberados saem de cena
  #liberarVaga() {
    for (const baia of this.pilhas) for (const pilha of baia) if (pilha.length > 2) this.frota.tirar(pilha.pop());
  }

  #encherPatio() {
    const s = this.sorteio;
    const por = (b, f, h, z) => {
      const item = novoConteiner(s);
      item.lugar = `No pátio, baia ${b + 1}, fileira ${f + 1}, altura ${h + 1}`;
      return this.frota.por(item, xBaiaPatio(b), CAIS_Y + h * CAIXA.a, z);
    };
    const pilhas = [];
    for (let b = 0; b < PATIO.baias; b++) {
      pilhas.push([]);
      const media = s.entre(0.8, 3);
      for (let f = 0; f < PATIO.fileiras; f++) {
        const h = Math.max(0, Math.min(3, Math.round(media + s.entre(-1, 0.8))));
        pilhas[b].push(Array.from({ length: h }, (_, k) => por(b, f, k, zFileira(f))));
      }
      for (const z0 of PATIO.fundos) { // blocos de trás, parados
        const m = s.entre(1.5, 4.6);
        for (let f = 0; f < PATIO.fileiras; f++) {
          const h = Math.max(1, Math.min(4, Math.round(m + s.entre(-1, 0.5))));
          for (let k = 0; k < h; k++) por(b, f, k, z0 - f * PATIO.passoZ);
        }
      }
    }
    return pilhas;
  }
}
