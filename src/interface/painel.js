// PAINEL: a "plaqueta" que explica o objeto escolhido.
// Usa textContent em tudo, então nenhum texto vira código por engano.
const el = (tag, classe, texto) => {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texto !== undefined) e.textContent = texto;
  return e;
};

export class Painel {
  constructor(raiz, aoMudar) {
    this.raiz = raiz;
    this.aoMudar = aoMudar;
    this.corpo = raiz.querySelector('.corpo');
    this.titulo = raiz.querySelector('h2');
    raiz.querySelector('.fechar').addEventListener('click', () => this.fechar());
  }
  get aberto() { return !this.raiz.hidden; }

  /** extra: elemento opcional acima do texto; acao: função do botão da ficha. */
  abrir(ficha, { titulo = ficha.titulo, extra, acao, rotuloAcao = ficha.acao } = {}) {
    if (!this.aberto) this.origem = document.activeElement; // para devolver o foco ao fechar
    this.raiz.style.setProperty('--tinta', ficha.cor);
    this.titulo.textContent = titulo;
    const partes = [];
    if (extra) partes.push(extra);
    partes.push(el('p', 'resumo', ficha.texto));
    if (rotuloAcao && acao) {
      const b = el('button', 'acao', rotuloAcao);
      b.type = 'button';
      b.addEventListener('click', acao);
      partes.push(b);
    }
    const dl = el('dl');
    for (const [termo, valor] of ficha.linhas) {
      const d = el('div', termo === 'Pode dar errado' ? 'risco' : '');
      d.append(el('dt', '', termo), el('dd', '', valor));
      dl.append(d);
    }
    partes.push(dl);
    if (ficha.nota) partes.push(el('p', 'nota', ficha.nota));
    this.corpo.replaceChildren(...partes);
    this.corpo.scrollTop = 0;
    this.raiz.hidden = false;
    this.titulo.focus({ preventScroll: true });
    this.aoMudar(true);
  }

  fechar() {
    if (!this.aberto) return;
    this.raiz.hidden = true;
    this.aoMudar(false);
    if (this.origem?.isConnected) this.origem.focus({ preventScroll: true });
  }
}

/** Mostra o código do contêiner separado em partes, com o que cada uma quer dizer. */
export function placaCodigo(item) {
  const [dono, resto] = item.codigo.split(' ');
  const [serie, digito] = resto.split('-');
  const caixa = el('div', 'codigo');
  for (const [valor, rotulo] of [[dono, 'dono'], [serie, 'série'], [digito, 'dígito']]) {
    const p = el('div');
    p.append(el('b', '', valor), el('span', '', rotulo));
    caixa.append(p);
  }
  const lugar = el('p', 'lugar', item.lugar);
  const dica = el('p', 'dica', 'O último dígito é calculado a partir dos outros. Se alguém errar um número, a conta não fecha.');
  const tudo = el('div');
  tudo.append(caixa, lugar, dica);
  tudo.atualizar = () => { if (lugar.textContent !== item.lugar) lugar.textContent = item.lugar; };
  return tudo;
}

export function placaNumeros(pares) {
  const caixa = el('div', 'codigo numeros');
  const valores = pares.map(([rotulo]) => {
    const p = el('div'), b = el('b', '', '…');
    p.append(b, el('span', '', rotulo));
    caixa.append(p);
    return b;
  });
  caixa.atualizar = () => pares.forEach(([, ler], i) => { valores[i].textContent = ler(); });
  caixa.atualizar();
  return caixa;
}
