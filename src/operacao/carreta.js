import { PISTA, PORTARIA, ARMAZEM } from '../config.js';
import { PRANCHA_Y } from '../modelos/caminhao.js';
import { criarRota } from './rota.js';
import { MEIO_PRANCHA } from './pista.js';
import { calcularPose } from './transito.js';
import { mover, esperar } from './roteiro.js';

// CARRETA de estrada: busca o contêiner liberado e leva ao armazém.
// São duas rotas: a ida, de frente, e a manobra, de ré, até a doca.
const X0 = -130, Z_RUA = -10, X_FIM = 226;
const xDoca = ARMAZEM.doca(ARMAZEM.docaDaCarga);
const zFrente = ARMAZEM.z + ARMAZEM.fundo / 2;

const IDA = criarRota([[X0 - 20, PISTA.zExterna], [PORTARIA.x, PISTA.zExterna], [PORTARIA.x, Z_RUA], [X_FIM, Z_RUA]], 14);
const RE = criarRota([[xDoca, zFrente], [xDoca, Z_RUA], [X_FIM, Z_RUA]], 14);
const ESPERA = 20 + MEIO_PRANCHA;
const ENCOSTADA = 8 + MEIO_PRANCHA;
// na ida, a curva encurta o caminho até a portaria
const NA_PORTARIA = PORTARIA.x - (X0 - 20) + (PORTARIA.z - PISTA.zExterna) - (2 - Math.PI / 2) * 14;

export class Carreta {
  constructor() { this.voltarAoInicio(); }

  voltarAoInicio() {
    Object.assign(this, { rota: IDA, s: ESPERA, parada: false, carga: null });
    this.avancar();
  }

  *irBuscar(x) {
    this.parada = false;
    yield* mover(this, 's', x - (X0 - 20) + MEIO_PRANCHA, 13);
    this.parada = true;
  }

  *irAoArmazem() {
    this.parada = false;
    yield* mover(this, 's', NA_PORTARIA, 11);
    yield* esperar(1.6); // conferência na saída
    this.passouPortaria = true;
    yield* mover(this, 's', IDA.total, 11);
    yield* esperar(0.4);
    this.rota = RE;      // mesma posição, agora medida a partir da doca
    this.s = RE.total;
    yield* mover(this, 's', ENCOSTADA, 6);
    this.parada = true;
  }

  avancar() {
    this.pose = calcularPose(this.rota.ponto, this.s);
    const { x, z, giro } = this.pose.prancha;
    this.carga?.frota.mover(this.carga, x, PRANCHA_Y, z, giro);
  }
}
