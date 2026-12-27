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
    this.reservados = new Set(); // cargas oferecidas à pessoa: ninguém mexe até ela escolher
    this.guiada = null; // carga do "Siga a carga" (veja jornada.js)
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
      yield* this.#andarNoCais(g, b);
      while (this.navio.pilhas[b].some((p) => p.length)) {
        const alvo = this.#proximoDaBaia(b);
        if (!alvo) { yield; continue; } // só restam cargas reservadas para escolha
        g.alvo = alvo.item;
        const guiada = this.guiada?.item === alvo.item ? this.guiada : null;
        const z = this.navio.grupo.position.z + alvo.item.z;
        const topo = alvo.item.y + CAIXA.a;
        yield* mover(g, 'trole', z, 11);
        if (guiada) yield* ate(() => guiada.soltar); // espera a pessoa mandar descarregar
        yield* mover(g, 'altura', topo, 9);
        yield* esperar(0.7); // travas giram nos quatro cantos
        alvo.pilha.pop();
        const { x } = this.navio.grupo.position;
        const item = this.navio.frota.tirar(alvo.item);
        g.carga = this.frota.por(item, x + item.x, item.y, z);
        item.lugar = `No portêiner ${g.numero}`;
        this.aoAvisar(`Portêiner ${g.numero} içou o contêiner ${item.codigo}`);
        yield* mover(g, 'altura', PORTEINER.alturaSegura, 6.5);
        if (guiada) {
          guiada.noAlto = true;
          yield* ate(() => guiada.pousar);
        }
        yield* mover(g, 'trole', PISTA.zCais, 9);
        // desce até perto e só pousa quando houver um caminhão parado embaixo
        yield* mover(g, 'altura', CAIS_Y + 13, 9);
        let caminhao;
        yield* ate(() => (caminhao = this.transito.frota.find((c) => c.destino === g && c.parado)));
        g.pousandoEm = caminhao;
        yield* mover(g, 'altura', PRANCHA_Y + CAIXA.a, 6);
        yield* esperar(0.6);
        g.pousandoEm = null;
        g.carga = null;
        caminhao.carga = item;
        this.descarregados += 1;
        yield* mover(g, 'altura', CAIS_Y + 9, 6);
        this.#mandarAoPatio(caminhao);
        yield* mover(g, 'altura', PORTEINER.alturaSegura, 10);
      }
    }
    // terminou: volta para perto do início e abre espaço para o vizinho
    yield* this.#andarNoCais(g, g.numero === 1 ? 0 : PORTEINER.baias[g.numero - 1]);
    g.baia = null;
  }

  // Dois guindastes dividem o mesmo trilho: um só anda quando o vizinho deu espaço
  *#andarNoCais(g, baia) {
    const x = xBaiaNavio(baia);
    g.indo = null;
    yield* ate(() => this.porteineres.every((o) => o === g || [o.x, o.indo ?? o.x].every((ox) => Math.abs(ox - x) >= PORTEINER.distancia)));
    g.indo = x;
    yield* mover(g, 'x', x, 2.5);
    g.baia = baia;
  }

  /** Uma carga por portêiner, sempre no topo da pilha, para a pessoa escolher. */
  candidatos() {
    return this.porteineres.flatMap((g) => {
      const tops = (this.navio.pilhas[g.baia] ?? []).map((p) => p.at(-1)).filter((i) => i && i !== g.alvo);
      tops.sort((a, b) => b.z - a.z);
      return tops.length ? [{ guindaste: g, item: tops[0] }] : [];
    });
  }

  // Sempre o mais alto da baia; no empate, o mais perto do canal.
  // A carga guiada passa na frente de todas.
  #proximoDaBaia(b) {
    let melhor = null;
    for (const pilha of this.navio.pilhas[b]) {
      const item = pilha.at(-1);
      if (item && item === this.guiada?.item) return { item, pilha };
      if (item && !this.reservados.has(item) && (!melhor || item.y > melhor.item.y + 0.1 || (item.y > melhor.item.y - 0.1 && item.z > melhor.item.z))) melhor = { item, pilha };
    }
    return melhor;
  }

  // --- Transtêiner: tira do caminhão e empilha no pátio ---------------------
  *#empilhar(t) {
    const ALTO = CAIS_Y + 16;
    for (;;) {
      yield* ate(() => t.fila.length > 0);
      const c = t.fila.shift();
      if (c.retirada) { yield* this.#entregar(t, c); continue; }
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
      if (item === this.guiada?.item) {
        yield* this.#sairDaFrente(t);
        Object.assign(this.guiada, { empilhada: true, baia, fileira });
      }
    }
  }

  // Afasta o pórtico para a carga guiada ficar à vista, sem sair da metade dele
  *#sairDaFrente(t) {
    const lado = Math.sign(t.x) || 1;
    yield* mover(t, 'x', t.x + (Math.abs(t.x) < 60 ? 30 : -30) * lado, 3.5);
  }

  /** Pede ao transtêiner que ponha a carga guiada na carreta de estrada. */
  pedirRetirada(carreta) {
    const { baia, fileira } = this.guiada;
    this.#transteinerDa(baia).fila.push({ retirada: true, baia, fileira, carreta });
    return xBaiaPatio(baia);
  }

  *#entregar(t, { baia, fileira, carreta }) {
    const ALTO = CAIS_Y + 16;
    const pilha = this.pilhas[baia][fileira];
    yield* juntos(mover(t, 'x', xBaiaPatio(baia), 3.5), mover(t, 'trole', zFileira(fileira), 6));
    yield* ate(() => carreta.parada);
    yield* mover(t, 'altura', CAIS_Y + pilha.length * CAIXA.a, 6);
    yield* esperar(0.6);
    const item = pilha.pop();
    this.reservas[baia][fileira] = 0;
    t.carga = item;
    yield* mover(t, 'altura', ALTO, 5);
    yield* mover(t, 'trole', PISTA.zExterna, 6);
    yield* mover(t, 'altura', PRANCHA_Y + CAIXA.a, 6);
    yield* esperar(0.5);
    t.carga = null;
    carreta.carga = item;
    item.lugar = 'Na carreta, saindo do terminal';
    yield* mover(t, 'altura', ALTO, 7);
    yield* this.#sairDaFrente(t);
    this.guiada.entregue = true;
  }

  #transteinerDa(baia) { return this.transteineres[baia < PATIO.baias / 2 ? 0 : 1]; }

  // --- Caminhões ------------------------------------------------------------
  #orientarCaminhoes() {
    this.#abrirCaminhoDaGuiada();
    for (const c of this.transito.frota) {
      if (c.s >= VOLTA) c.s -= VOLTA; // completou a volta
      if (this.porteineres.includes(c.destino)) {
        // o guindaste pode ter mudado de baia, ou terminado, depois da ordem
        if (c.destino.baia === null) this.#dispensar(c);
        else c.parada = paradaCais(c.destino.indo ?? c.destino.x);
      }
      if (!c.carga && !c.destino && c.s < 12) this.#mandarAoCais(c);
      // ao entrar na reta do pátio, avisa o transtêiner que vai atendê-lo
      if (c.destino?.transteiner && !c.avisou && c.s > paradaPatio(PISTA.x) - 30) {
        c.avisou = true;
        c.destino.transteiner.fila.push(c);
      }
    }
  }

  #dispensar(c) { c.destino = null; c.parada = null; }

  // A pista do cais é de mão única e sem ultrapassagem. Para a carga guiada não
  // ficar presa, os caminhões vazios à frente dela dão a volta, e um deles é
  // desviado para o guindaste que a segura.
  #abrirCaminhoDaGuiada() {
    const { guiada, transito: { frota }, porteineres } = this;
    if (!guiada) return;
    const naoCarrega = (c) => !c.carga && porteineres.includes(c.destino) && c.destino.pousandoEm !== c;
    const dela = frota.find((c) => c.carga === guiada.item);
    if (dela && dela.s < paradaCais(PISTA.x)) {
      frota.filter((c) => c.s > dela.s && c.s < paradaCais(PISTA.x) && naoCarrega(c)).forEach((c) => this.#dispensar(c));
    }
    const g = porteineres.find((p) => p.carga === guiada.item);
    if (g && !frota.some((c) => c.destino === g)) {
      const s = paradaCais(g.x);
      const perto = frota.filter((c) => c.s < s - 1 && naoCarrega(c)).sort((a, b) => b.s - a.s)[0];
      if (perto) perto.destino = g;
    }
    // quem está parado entre esse caminhão e o guindaste também sai da frente
    const vem = g && frota.find((c) => c.destino === g);
    if (vem) frota.filter((c) => c.s > vem.s && c.s <= paradaCais(g.x) + 1 && c !== vem && naoCarrega(c)).forEach((c) => this.#dispensar(c));
  }

  #mandarAoCais(c) {
    const espera = (g) => this.transito.frota.filter((k) => k.destino === g).length;
    // o guindaste com menos caminhões; no empate, o mais à frente, para não travar a pista
    const g = this.porteineres.filter((p) => p.baia !== null).reverse().sort((a, b) => espera(a) - espera(b))[0];
    if (!g) return; // navio vazio: segue rodando
    c.destino = g;
    c.parada = paradaCais(g.x);
  }

  #mandarAoPatio(c) {
    const vagas = [];
    this.pilhas.forEach((baia, b) => baia.forEach((pilha, f) => {
      if (pilha.length + this.reservas[b][f] < PATIO.camadas) vagas.push([b, f]);
    }));
    if (!vagas.length) { this.#liberarVaga(); return this.#mandarAoPatio(c); }
    let [baia, fileira] = this.sorteio.um(vagas);
    if (c.carga === this.guiada?.item) {
      // vaga na fileira da frente, fácil de ver, e reservada para nada ficar em cima
      const sozinhas = vagas.filter(([b, f]) => this.reservas[b][f] === 0);
      const nota = ([b, f]) => f * 10 + Math.abs(b - 9.5) + this.pilhas[b][f].length;
      [baia, fileira] = (sozinhas.length ? sozinhas : vagas).sort((p, q) => nota(p) - nota(q))[0];
      this.reservas[baia][fileira] = PATIO.camadas + 1;
    }
    this.reservas[baia][fileira] += 1;
    c.destino = { baia, fileira, transteiner: this.#transteinerDa(baia) };
    c.parada = paradaPatio(xBaiaPatio(baia));
    c.avisou = false;
    c.carga.lugar = 'No caminhão, a caminho do pátio';
  }

  // Pátio cheio: alguns contêineres já liberados saem de cena
  #liberarVaga() {
    for (const baia of this.pilhas) for (const pilha of baia) if (pilha.length > 2 && pilha.at(-1) !== this.guiada?.item) this.frota.tirar(pilha.pop());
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
