import { Executor, ate } from './roteiro.js';
import { Carreta } from './carreta.js';
import { Recebimento, PALETES } from './recebimento.js';

// ---------------------------------------------------------------------------
// JORNADA: o "Siga a carga". Uma só função, percurso(), conta a história toda.
// Em cada etapa ela para e espera a pessoa; entre elas, as máquinas trabalham.
// Como a operação, não desenha nada: só avisa quando algo muda.
// ---------------------------------------------------------------------------

export const ORDEM = ['pedido', 'navio', 'guindaste', 'patio', 'liberacao', 'caminhao', 'armazem', 'estoque', 'fatura'];

export class Jornada {
  constructor(operacao, aoMudar = () => {}) {
    this.operacao = operacao;
    this.aoMudar = aoMudar;
    this.carreta = new Carreta();
    this.recebimento = new Recebimento();
    this.item = null;       // contêiner acompanhado
    this.etapa = null;      // etapa atual, uma das de ORDEM
    this.esperando = false; // true quando depende da pessoa
    this.trajeto = '';      // o que está acontecendo entre duas etapas
    this.sozinha = false;   // a pessoa saiu: termina por conta própria
    this.executor = null;
    this.fundo = null;      // trabalho que segue atrás da história
  }

  get andando() { return Boolean(this.executor && !this.executor.fim); }

  /** Cargas disponíveis agora. Ficam reservadas até a pessoa escolher ou desistir. */
  oferecer() {
    this.#encerrarAnterior();
    const cargas = this.operacao.candidatos();
    this.operacao.reservados = new Set(cargas.map((c) => c.item));
    return cargas;
  }
  desistir() { this.operacao.reservados.clear(); }

  iniciar({ item, guindaste }) {
    this.desistir();
    this.item = item;
    this.guindaste = guindaste;
    this.sozinha = false;
    this.liberada = false;
    this.operacao.guiada = { item };
    this.executor = new Executor(this.#percurso());
  }

  continuar() { if (this.esperando) this.esperando = false; }

  /** A pessoa saiu no meio. O porto termina o serviço para não ficar travado. */
  sair() { this.sozinha = true; this.esperando = false; }

  *#percurso() {
    const { operacao: op, carreta, recebimento } = this;
    const guiada = op.guiada;

    yield* this.#parar('pedido');
    yield* this.#parar('navio');

    this.#mover('O portêiner busca a carga no navio', 'guindaste');
    guiada.soltar = true;
    yield* ate(() => guiada.noAlto);
    yield* this.#parar('guindaste');

    this.#mover('A caminho do pátio', 'patio');
    guiada.pousar = true;
    yield* ate(() => guiada.empilhada);
    yield* this.#parar('patio');
    yield* this.#parar('liberacao');
    this.liberada = true;

    this.#mover('A carreta vem buscar o contêiner', 'caminhao');
    yield* carreta.irBuscar(op.pedirRetirada(carreta));
    yield* ate(() => guiada.entregue);
    yield* this.#parar('caminhao');

    this.#mover('Saindo do terminal para o armazém', 'armazem');
    yield* carreta.irAoArmazem();
    this.item.lugar = 'Na doca do armazém';
    this.#mover('Descarregando e contando os paletes', 'armazem', 'interior');
    yield* recebimento.descarregar();
    yield* this.#parar('armazem');

    this.#mover('Guardando nas prateleiras', 'estoque', 'interior');
    this.fundo = new Executor(recebimento.guardar()); // continua enquanto a pessoa lê
    yield* ate(() => recebimento.guardados >= 2);
    yield* this.#parar('estoque');
    yield* this.#parar('fatura');
    op.guiada = null;
    this.etapa = 'fim';
    this.#avisar();
  }

  *#parar(etapa) {
    this.etapa = etapa;
    this.trajeto = '';
    this.esperando = !this.sozinha;
    this.#avisar();
    yield* ate(() => !this.esperando);
  }

  // "rumo" é a próxima etapa; "vista" diz à câmera para onde olhar
  #mover(texto, rumo, vista = rumo) {
    this.trajeto = texto;
    this.rumo = rumo;
    this.vista = vista;
    this.#avisar();
  }

  #avisar() { if (!this.sozinha) this.aoMudar(this); }

  /** Conta ao vivo, mostrada durante o trabalho no armazém. */
  get contagem() {
    if (!this.trajeto || this.vista !== 'interior') return '';
    const n = this.rumo === 'armazem' ? this.recebimento.conferidos : this.recebimento.guardados;
    return `${n} de ${PALETES}`;
  }

  // Só se aplica se a jornada passada ainda estiver terminando sozinha
  #encerrarAnterior() {
    if (this.andando) {
      this.sair();
      for (let t = 0; this.andando && t < 900; t += 1 / 20) { this.operacao.avancar(1 / 20); this.avancar(1 / 20); }
    }
    if (this.carreta.carga) this.operacao.frota.tirar(this.carreta.carga);
    this.carreta.voltarAoInicio();
    this.fundo = null;
    this.recebimento.limpar();
  }

  avancar(dt) {
    this.executor?.avancar(dt);
    this.fundo?.avancar(dt);
    this.recebimento.avancar();
    this.carreta.avancar();
  }

  /** Adianta o porto até a próxima parada. Devolve quantos segundos passaram. */
  pular(avancarTudo) {
    let t = 0;
    while (this.andando && !this.esperando && t < 900) { avancarTudo(1 / 20); t += 1 / 20; }
    return t;
  }
}
