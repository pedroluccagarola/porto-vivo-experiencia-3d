// Roteiros: cada máquina segue uma função que "pausa" a cada quadro (yield).
// Assim a lógica se lê de cima para baixo, como uma receita: vá até lá, desça,
// trave, suba. Quem chama entrega o tempo que passou (dt).

const suavizar = (t) => t * t * t * (t * (t * 6 - 15) + 10);

/** Leva obj[campo] até o alvo, acelerando e freando com suavidade. */
export function* mover(obj, campo, alvo, velocidade, minimo = 0.5) {
  const inicio = obj[campo];
  const distancia = alvo - inicio;
  if (Math.abs(distancia) < 0.01) return;
  const duracao = Math.max(minimo, (Math.abs(distancia) / velocidade) * 1.5);
  let t = 0;
  while (t < duracao) {
    t += yield;
    obj[campo] = inicio + distancia * suavizar(Math.min(1, t / duracao));
  }
}

export function* esperar(segundos) {
  let t = 0;
  while (t < segundos) t += yield;
}

export function* ate(condicao) {
  while (!condicao()) yield;
}

/** Roda vários roteiros ao mesmo tempo e termina quando todos terminarem. */
export function* juntos(...roteiros) {
  let vivos = roteiros.filter((r) => !r.next().done);
  while (vivos.length) {
    const dt = yield;
    vivos = vivos.filter((r) => !r.next(dt).done);
  }
}

export class Executor {
  constructor(roteiro) { this.roteiro = roteiro; this.fim = roteiro.next().done; }
  avancar(dt) { if (!this.fim) this.fim = this.roteiro.next(dt).done; }
}
