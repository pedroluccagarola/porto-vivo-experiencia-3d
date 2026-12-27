// PAINEL: a "plaqueta" que explica o objeto ou a etapa.
// Usa textContent em tudo, então nenhum texto vira código por engano.
export const el = (tag, classe, texto) => {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texto !== undefined) e.textContent = texto;
  return e;
};
export const botao = (classe, texto, fazer) => {
  const b = el('button', classe, texto);
  b.type = 'button';
  b.addEventListener('click', fazer);
  return b;
};

export class Painel {
  constructor(raiz, { aoAbrir, aoFechar }) {
    Object.assign(this, { raiz, aoAbrir, aoFechar });
    this.corpo = raiz.querySelector('.corpo');
    this.rodape = raiz.querySelector('.rodape');
    this.titulo = raiz.querySelector('h2');
    // sombra no pé do texto enquanto houver mais para ler
    this.corpo.addEventListener('scroll', () => this.#avisarMais(), { passive: true });
    addEventListener('resize', () => this.#avisarMais());
    raiz.querySelector('.fechar').addEventListener('click', () => this.fechar());
  }
  get aberto() { return !this.raiz.hidden; }

  /**
   * antes, depois: elementos em volta do texto.
   * acao: botão no meio da ficha. rodape: botão principal, sempre visível.
   */
  abrir(ficha, { titulo = ficha.titulo, antes = [], depois = [], acao, rodape } = {}) {
    if (!this.aberto) this.origem = document.activeElement; // para devolver o foco ao fechar
    this.raiz.style.setProperty('--tinta', ficha.cor);
    this.titulo.textContent = titulo;
    const partes = [...antes, el('p', 'resumo', ficha.texto), ...depois];
    if (acao) partes.push(botao('acao', acao.texto, acao.fazer));
    if (ficha.linhas.length) {
      const dl = el('dl', 'ficha');
      for (const [termo, valor] of ficha.linhas) {
        const d = el('div', termo === 'Pode dar errado' ? 'risco' : '');
        d.append(el('dt', '', termo), el('dd', '', valor));
        dl.append(d);
      }
      partes.push(dl);
    }
    if (ficha.nota) partes.push(el('p', 'nota', ficha.nota));
    this.corpo.replaceChildren(...partes);
    this.corpo.scrollTop = 0;
    this.rodape.replaceChildren(...(rodape ? [botao('acao', rodape.texto, rodape.fazer)] : []));
    this.raiz.hidden = false;
    this.#avisarMais();
    this.titulo.focus({ preventScroll: true });
    this.aoAbrir();
  }

  #avisarMais() {
    const { scrollHeight: h, clientHeight: c, scrollTop: t } = this.corpo;
    this.raiz.classList.toggle('tem-mais', h - c - t > 12);
  }

  /** calado: fecha sem avisar, quando quem fecha já sabe o que fazer depois. */
  fechar(calado = false) {
    if (!this.aberto) return;
    this.raiz.hidden = true;
    if (this.origem?.isConnected && this.origem.offsetParent) this.origem.focus({ preventScroll: true });
    this.aoFechar(calado === true);
  }
}
