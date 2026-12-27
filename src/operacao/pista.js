import { PISTA as P } from '../config.js';

// O circuito dos caminhões é medido por uma distância "s", em metros desde o
// início da reta do cais. ponto(s) devolve onde isso fica no mapa.
const RETA = P.x * 2;
const ARCO = (Math.PI / 2) * P.raio;
const LADO = Math.abs(P.zPatio - P.zCais) - 2 * P.raio;
const X = P.x, R = P.raio;
const zA = P.zCais - R, zB = P.zPatio + R;
const Q = Math.PI / 2;

const TRECHOS = [
  { c: RETA, reta: [-X, P.zCais], giro: 0 },
  { c: ARCO, centro: [X, zA], giro: 0 },
  { c: LADO, reta: [X + R, zA], giro: Q },
  { c: ARCO, centro: [X, zB], giro: Q },
  { c: RETA, reta: [X, P.zPatio], giro: 2 * Q },
  { c: ARCO, centro: [-X, zB], giro: 2 * Q },
  { c: LADO, reta: [-X - R, zB], giro: 3 * Q },
  { c: ARCO, centro: [-X, zA], giro: 3 * Q },
];

export const VOLTA = TRECHOS.reduce((soma, t) => soma + t.c, 0);
const INICIO_PATIO = RETA + 2 * ARCO + LADO;
export const FIM_PATIO = INICIO_PATIO + RETA;

export function ponto(s) {
  s = ((s % VOLTA) + VOLTA) % VOLTA;
  for (const t of TRECHOS) {
    if (s <= t.c) {
      if (t.reta) return { x: t.reta[0] + Math.cos(t.giro) * s, z: t.reta[1] - Math.sin(t.giro) * s };
      const a = t.giro + s / R;
      return { x: t.centro[0] + R * Math.sin(a), z: t.centro[1] + R * Math.cos(a) };
    }
    s -= t.c;
  }
  return { x: -X, z: P.zCais };
}

const MEIO_PRANCHA = 9.2; // da frente do caminhão ao centro do contêiner
export const paradaCais = (x) => x + X + MEIO_PRANCHA;
export const paradaPatio = (x) => INICIO_PATIO + X - x + MEIO_PRANCHA;
export { MEIO_PRANCHA };
