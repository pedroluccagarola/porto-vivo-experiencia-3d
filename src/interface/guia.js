import { el, botao } from './painel.js';
import { documento, canais } from './placas.js';
import { ETAPAS, CARGAS, ESCOLHA, FIM } from '../dados/etapas.js';
import { ORDEM } from '../operacao/jornada.js';

// GUIA: a parte visível do "Siga a carga". Ouve a jornada e mostra a escolha,
// o painel de cada etapa, a linha do tempo e o aviso durante os trajetos.
const $ = (id) => document.getElementById(id);

export class Guia {
  /** aoOlhar(jornada) move a câmera; pular() adianta o porto; aoTerminar() volta à vista livre. */
  constructor({ jornada, painel, faixa, aoOlhar, pular, aoTerminar }) {
    Object.assign(this, { jornada, painel, faixa, aoOlhar, pular, aoTerminar });
    this.ativo = false;
    jornada.aoMudar = () => this.#mudou();
    $('sair-guia').addEventListener('click', () => this.sair());
    this.passos = ORDEM.map((id) => {
      const li = el('li'), b = botao('', '', () => this.#rever(id));
      b.append(el('i'), el('span', '', ETAPAS[id].curto));
      b.setAttribute('aria-label', `Etapa ${ORDEM.indexOf(id) + 1}: ${ETAPAS[id].curto}`);
      li.append(b);
      $('passos').append(li);
      return b;
    });
  }

  escolher() {
    this.ativo = true;
    this.escolhendo = true;
    const cargas = this.jornada.oferecer();
    const lista = el('div', 'opcoes');
    for (const c of cargas) {
      const carga = this.#novaCarga(c.guindaste.numero - 1);
      const b = botao('opcao', '', () => this.#comecar(c, carga));
      const cor = el('i');
      cor.style.background = `#${c.item.cor.getHexString()}`;
      const textos = el('span');
      textos.append(el('b', '', carga.produto), el('small', '', `${carga.quantidade.toLocaleString('pt-BR')} unidades. Contêiner ${c.item.codigo}`));
      b.append(cor, textos);
      lista.append(b);
    }
    const vazio = el('p', 'nota', 'O navio já foi todo descarregado. Recarregue a página para receber outro.');
    this.painel.abrir(ESCOLHA, { depois: [cargas.length ? lista : vazio] });
  }

  // Na segunda volta o produto se repete, mas o pedido e o BL são outros
  #novaCarga(i) {
    const c = CARGAS[i], n = this.voltas ?? 0;
    return { ...c, pedido: String(Number(c.pedido) + n * 37), bl: `MRSA-${String(Number(c.bl.slice(5)) + n * 23).padStart(4, '0')}` };
  }

  #comecar(escolha, carga) {
    this.voltas = (this.voltas ?? 0) + 1;
    this.escolhendo = false;
    this.carga = carga;
    this.papeis = {};
    document.body.classList.add('guiando');
    $('trilha').hidden = false;
    this.jornada.iniciar(escolha);
  }

  #mudou() {
    const j = this.jornada;
    this.#pintarTrilha();
    this.aoOlhar(j);
    if (j.etapa === 'fim') this.#final();
    else if (j.esperando) this.#mostrar(j.etapa, { texto: ETAPAS[j.etapa].botao, fazer: () => j.continuar() });
    else this.#emTrajeto();
  }

  #mostrar(id, rodape) {
    const e = ETAPAS[id];
    // guarda o documento como era na hora, para reler depois sem mudar
    this.papeis[id] ??= e.papeis(this.carga, this.jornada.item);
    this.faixa.esconder();
    this.painel.abrir(e, { depois: [...(e.canais ? [canais(e.canais)] : []), ...this.papeis[id].map(documento)], rodape });
  }

  #rever(id) {
    if (id === this.jornada.etapa && this.jornada.esperando) this.#mudou();
    else this.#mostrar(id, { texto: 'Voltar para agora', fazer: () => this.#mudou() });
  }

  #emTrajeto() {
    this.painel.fechar(true);
    this.faixa.mostrar(this.#textoTrajeto(), 'Pular', this.pular);
  }
  #textoTrajeto() {
    const { trajeto, contagem } = this.jornada;
    return contagem ? `${trajeto}: ${contagem}` : trajeto;
  }

  /** Chamado a cada poucos quadros, para a contagem de paletes andar. */
  atualizar() { if (this.ativo && this.jornada.trajeto && !this.painel.aberto) this.faixa.texto(this.#textoTrajeto()); }

  /** A pessoa fechou o painel para ver melhor a cena. */
  painelFechado() {
    if (this.escolhendo) {
      this.escolhendo = this.ativo = false;
      this.jornada.desistir();
    } else if (this.jornada.etapa === 'fim') this.sair();
    else if (this.jornada.trajeto) this.#emTrajeto();
    else this.faixa.mostrar(ETAPAS[this.jornada.etapa].titulo, 'Ver explicação', () => this.#mudou());
  }

  #final() {
    this.painel.abrir(FIM, { rodape: { texto: 'Seguir outra carga', fazer: () => { this.#limpar(); this.escolher(); } } });
  }

  #pintarTrilha() {
    const j = this.jornada;
    const i = j.etapa === 'fim' ? ORDEM.length : ORDEM.indexOf(j.trajeto ? j.rumo : j.etapa);
    this.passos.forEach((b, k) => {
      b.className = k < i ? 'feito' : k === i ? 'atual' : '';
      b.disabled = k > i || (k === i && Boolean(j.trajeto));
      if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    $('etapa-nome').textContent = j.etapa === 'fim' ? 'Percurso completo' : `Etapa ${i + 1} de ${ORDEM.length}: ${ETAPAS[ORDEM[i]].curto}`;
  }

  #limpar() {
    this.ativo = false;
    document.body.classList.remove('guiando');
    $('trilha').hidden = true;
    this.faixa.esconder();
    this.painel.fechar(true);
  }

  sair() {
    if (this.jornada.andando) this.jornada.sair();
    this.#limpar();
    this.aoTerminar();
  }
}

/** Faixa no alto: um texto curto e um botão. */
export class Faixa {
  constructor() { $('faixa-botao').addEventListener('click', () => this.fazer?.()); }
  get visivel() { return !$('faixa').hidden; }
  mostrar(texto, rotulo, fazer) {
    this.fazer = fazer;
    this.texto(texto);
    $('faixa-botao').textContent = rotulo;
    $('faixa').hidden = false;
  }
  texto(t) { if ($('faixa-texto').textContent !== t) $('faixa-texto').textContent = t; }
  esconder() { $('faixa').hidden = true; this.fazer = null; }
}
