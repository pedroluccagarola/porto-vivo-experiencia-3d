// Sorteio com semente: o porto sai "aleatório", mas igual em toda visita.
// Isso deixa a composição sob controle e facilita repetir um erro para corrigir.
export function criarSorteio(semente) {
  let a = semente >>> 0;
  const num = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    num,
    entre: (min, max) => min + num() * (max - min),
    inteiro: (min, max) => Math.floor(min + num() * (max - min + 1)),
    um: (lista) => lista[Math.floor(num() * lista.length)],
  };
}
