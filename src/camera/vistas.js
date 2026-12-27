import * as THREE from 'three';
import { ARMAZEM } from '../config.js';

// VISTAS: de onde olhar para cada coisa. Cada função devolve
// [posição da câmera, alvo, seguir]. "seguir" é opcional e serve para o que se move.
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const { smoothstep } = THREE.MathUtils;

export function criarVistas({ navio, posicaoDe }) {
  // vista que anda junto com o contêiner, sempre do mesmo lado
  const perto = (item, dx, dy, dz) => {
    const alvo = posicaoDe(item).add(V(0, 1.3, 0));
    return [alvo.clone().add(V(dx, dy, dz)), alvo, () => { const p = posicaoDe(item); return { alvo: p, base: p }; }];
  };

  return {
    navio() {
      const { x, z } = navio.grupo.position;
      return [V(x + 92, 34, z + 118), V(x + 4, 12, z)];
    },
    guindaste: (g) => [V(g.x - (g.numero === 1 ? 8 : 46), 32, 94), V(g.x, 27, -4)],
    patio: () => [V(122, 38, -22), V(38, 4, -76)],
    armazem: () => [V(ARMAZEM.x - 44, 27, 34), V(ARMAZEM.x - 2, 9, ARMAZEM.z + 18)],

    conteiner: (item) => perto(item, 13.4, 10.2, 27.2),

    /** Junto do guindaste: a câmera sobe e desce só um pouco e o porto se abre embaixo. */
    subindo(g) {
      const seguir = () => {
        const { x, y, z } = g.gancho;
        // em terra, desliza para o meio do guindaste e olha por entre as pernas
        const emTerra = smoothstep(-z, -14, 12);
        return { alvo: V(x, y - 1, z), base: V(x + 15 * emTerra, 27 + (y - 27) * 0.2 - 5 * emTerra, z - 7 * emTerra) };
      };
      const { alvo, base } = seguir();
      return [base.add(V(-15, 9, 25)), alvo, seguir];
    },

    /**
     * Viagem do contêiner. No ar, a câmera olha de cima. No cais, vai à frente do
     * caminhão, por dentro das pernas dos guindastes. No pátio e na rua, ao lado.
     */
    trajeto(item, naRua = false) {
      const noAr = V(10, 0, 22), noCais = V(25, 7, 6), noPatio = V(17, 9, 14), rua = V(17, 8, 20);
      const desvio = V(0, 0, 0);
      const seguir = () => {
        const p = posicaoDe(item);
        noAr.y = 27 - p.y * 0.7;
        const emTerra = smoothstep(-p.z, -2, 15);
        desvio.copy(noAr).lerp(noCais, emTerra).lerp(noPatio, smoothstep(-p.z, 22, 48));
        if (naRua) desvio.copy(rua);
        return { alvo: p, base: p.clone().add(desvio) };
      };
      const { alvo, base } = seguir();
      return [base.clone(), alvo.clone(), seguir];
    },

    // Etapas do "Siga a carga"
    etapa: {
      pedido: (item) => perto(item, 13.4, 10.2, 27.2),
      navio: (item) => perto(item, 40, 24, 74),
      patio: (item) => perto(item, 10, 9, 21),
      liberacao: (item) => perto(item, -9, 7, 18),
      caminhao: (item) => perto(item, 19, 15, 7),
      interior: () => [V(199, 60, -20), V(189, 4, -59)],
      armazem: () => [V(203, 42, -31), V(192, 4, -57)],
      estoque: () => [V(193, 27, -42), V(184, 7, -69)],
      fatura: () => [V(172, 30, -40), V(186, 5, -66)],
    },
  };
}
