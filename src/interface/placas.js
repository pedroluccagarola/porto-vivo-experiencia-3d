import { el } from './painel.js';
import { CANAIS } from '../dados/etapas.js';

// Peças que aparecem dentro do painel.

const caixinhas = (pares, classe = '') => {
  const caixa = el('div', `codigo ${classe}`);
  const valores = pares.map(([valor, rotulo]) => {
    const p = el('div'), b = el('b', '', valor);
    p.append(b, el('span', '', rotulo));
    caixa.append(p);
    return b;
  });
  return { caixa, valores };
};

/** Mostra o código do contêiner separado em partes, com o que cada uma quer dizer. */
export function placaCodigo(item) {
  const [dono, resto] = item.codigo.split(' ');
  const [serie, digito] = resto.split('-');
  const { caixa } = caixinhas([[dono, 'dono'], [serie, 'série'], [digito, 'dígito']]);
  const lugar = el('p', 'lugar', item.lugar);
  const tudo = el('div');
  tudo.append(caixa, lugar, el('p', 'dica', 'O último dígito é calculado a partir dos outros. Se alguém errar um número, a conta não fecha.'));
  tudo.atualizar = () => { if (lugar.textContent !== item.lugar) lugar.textContent = item.lugar; };
  return tudo;
}

/** Números ao vivo: pares de [rótulo, função que lê o valor]. */
export function placaNumeros(pares) {
  const { caixa, valores } = caixinhas(pares.map(([rotulo]) => ['…', rotulo]), 'numeros');
  caixa.atualizar = () => pares.forEach(([, ler], i) => { valores[i].textContent = ler(); });
  caixa.atualizar();
  return caixa;
}

/** Um documento de papel, ou uma tela simplificada do SAP. */
export function documento({ sap, nome, numero, campos, comparar }) {
  const d = el('section', sap ? 'papel sap' : 'papel');
  d.setAttribute('aria-label', sap ? `Tela do SAP, transação ${sap}: ${nome}` : `Documento: ${nome}`);
  const topo = el('div', 'papel-topo');
  topo.append(el('b', '', nome));
  if (sap) topo.append(el('span', 'transacao', `SAP ${sap}`));
  d.append(topo, el('p', 'papel-numero', numero));
  if (comparar) {
    const linha = el('div', 'comparar');
    for (const [rotulo, origem, valor] of comparar) {
      const c = el('div');
      c.append(el('span', '', rotulo), el('b', '', valor), el('span', 'origem', origem));
      linha.append(c);
    }
    d.append(linha);
  }
  const dl = el('dl', 'campos');
  for (const [termo, valor] of campos) {
    const l = el('div');
    l.append(el('dt', '', termo), el('dd', '', valor));
    dl.append(l);
  }
  d.append(dl);
  return d;
}

/** Os quatro canais da liberação, com o sorteado em destaque. */
export function canais(ativo) {
  const ul = el('ul', 'canais');
  for (const [id, nome, explica] of CANAIS) {
    const li = el('li', `canal-${id}${id === ativo ? ' ativo' : ''}`);
    li.append(el('b', '', nome), el('span', '', explica));
    if (id === ativo) li.append(el('em', '', 'esta carga'));
    ul.append(li);
  }
  return ul;
}
