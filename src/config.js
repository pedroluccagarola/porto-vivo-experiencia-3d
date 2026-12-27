// Medidas e cores do porto inteiro, em um só lugar.
// 1 unidade = 1 metro.
//
//   Mapa visto de cima:       z negativo  -> terra (pátio, armazém, serra)
//                             z = 0       -> beira do cais
//                             z positivo  -> água (canal)
//                             x           -> ao longo do cais

export const CAIS_Y = 3; // altura do piso do cais acima da água

// Contêiner de 40 pés, o mais comum na importação
export const CAIXA = { c: 12.2, a: 2.6, l: 2.44 };

export const NAVIO = {
  comprimento: 176,
  boca: 28,
  conves: 9,        // altura do convés acima da água
  base: 10.6,       // onde a primeira camada de contêineres se apoia
  zAtracado: 16,
  baias: 8, fileiras: 11, primeiraBaia: -44, passoBaia: 13.4, passoFileira: 2.5,
};

export const PORTEINER = {
  baias: [1, 4, 7],                          // baia do navio onde cada um começa
  grupos: [[1, 0, 2], [4, 3, 5], [7, 6]],    // baias que cada um descarrega, em ordem
  distancia: 22,                             // folga mínima entre dois guindastes
  zMar: -4, zTerra: -30,                     // trilhos
  vigaY: 34,                                 // altura da viga acima do cais
  alturaSegura: 28.6,                        // topo do contêiner ao cruzar o navio
};

// Circuito dos caminhões: um retângulo de cantos redondos
// A carreta de estrada usa outra faixa (zExterna), por fora do circuito.
export const PISTA = { x: 98, raio: 14, zCais: -17, zPatio: -53, zExterna: -57 };

export const PATIO = {
  baias: 14, fileiras: 6, camadas: 4,
  x0: -91, passoX: 14, z0: -61.6, passoZ: 2.7,
  fundos: [-88, -113],       // início dos blocos de trás, só cenário
};

export const ARMAZEM = {
  x: 192, z: -66, largura: 78, fundo: 44, altura: 13,
  piso: 4.3,                 // altura do piso interno, na altura da carroceria
  doca: (i) => 159.5 + i * 9.3,
  docaDaCarga: 3,            // onde encosta a carga acompanhada
};

// Portaria de saída, por onde a carreta deixa o terminal
export const PORTARIA = { x: 128, z: -33 };

export const CORES = {
  canal: '#1F4A47',
  nevoa: '#B9C7C4',
  amarelo: '#E3A72F',
  oxido: '#A8452F',
  casco: '#22384F',
  sodio: '#FFB45E',
  branco: '#DDE2DD',
  concreto: '#8E938C',
  aco: '#59625F',
  escuro: '#232B2B',
};

// Tintas de contêiner já queimadas de sol e maresia
export const TINTAS = ['#A8452F', '#2A5673', '#2F6B66', '#C9912E', '#BFC7C3', '#7E3A2C', '#C0643A', '#22384F'];

// Cada horário é um conjunto de cores. A fase 3 só precisa acrescentar outros.
export const HORARIOS = {
  amanhecer: {
    zenite: '#3F6F80', meio: '#8FB2B5', horizonte: '#D9CDB4', brilho: '#FFB066',
    // o sol nasce atrás da serra, à esquerda; a luz vem um pouco mais de frente
    // do que o sol real, para o lado do navio que a gente vê não ficar escuro
    solCeu: [-0.8, 0.1, -0.6], solLuz: [-0.8, 0.36, 0.42],
    corSol: '#FFB777', forcaSol: 5.2,
    corCeu: '#A9C6D2', corChao: '#5E594E', forcaCeu: 0.95,
    nevoa: '#C9C3B0', densidade: 0.00125,
    agua: '#123B3B', exposicao: 0.98,
  },
};
