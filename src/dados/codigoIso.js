// Código de contêiner no padrão ISO 6346: 4 letras + 6 números + 1 dígito
// verificador. O dígito é calculado a partir dos outros dez caracteres;
// se alguém digitar um número errado, a conta não fecha.

// A=10, B=12, C=13... os múltiplos de 11 (11, 22, 33) são pulados pela norma.
const VALOR = {};
let v = 10;
for (const letra of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
  if (v % 11 === 0) v++;
  VALOR[letra] = v++;
}

export function digitoVerificador(dezCaracteres) {
  let soma = 0;
  [...dezCaracteres].forEach((c, i) => {
    soma += (VALOR[c] ?? Number(c)) * 2 ** i; // cada posição pesa o dobro da anterior
  });
  return (soma % 11) % 10;
}

/** Ex.: gerarCodigo('PVVU', 304211) -> "PVVU 304211-?" com o dígito certo. */
export function gerarCodigo(prefixo, numero) {
  const serie = String(numero).padStart(6, '0');
  return `${prefixo} ${serie}-${digitoVerificador(prefixo + serie)}`;
}
