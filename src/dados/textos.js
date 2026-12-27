// Todo o conteúdo de logística fica aqui, separado do 3D.
// Para corrigir uma informação, não é preciso mexer na cena.
export const FICHAS = {
  navio: {
    titulo: 'Navio', cor: '#22384F',
    texto: 'Traz os contêineres de outro país. Cada um tem lugar marcado a bordo, para o navio ficar equilibrado e a descarga andar rápido.',
    linhas: [
      ['Quem cuida', 'O armador, empresa que opera o navio.'],
      ['Documentos', 'Conhecimento de embarque (BL) e CE Mercante, o registro da carga no sistema brasileiro.'],
      ['Pode dar errado', 'Fila para atracar e mau tempo atrasam a carga inteira.'],
    ],
  },
  guindaste: {
    titulo: 'Portêiner', cor: '#A66F0E',
    texto: 'É o guindaste do cais. Trava o contêiner pelos quatro cantos, tira do navio e pousa no caminhão. O operador vai na cabine que corre lá no alto.',
    linhas: [
      ['Quem cuida', 'O operador portuário.'],
      ['Documento', 'Conferência da descarga: número do contêiner, lacre e estado da caixa.'],
      ['Pode dar errado', 'Vento forte para o trabalho. Uma batida vira registro de avaria.'],
    ],
  },
  conteiner: {
    titulo: 'Contêiner', cor: '#A8452F',
    texto: 'Uma caixa de aço em tamanho padrão. A mesma caixa cabe no navio, no caminhão e no trem, sem ninguém tocar na mercadoria.',
    linhas: [
      ['Quem cuida', 'Muda no caminho: armador, terminal, transportadora e importador.'],
      ['Documento', 'O número e o lacre precisam bater com os do BL.'],
      ['Pode dar errado', 'Lacre rompido ou caixa amassada pedem vistoria antes de seguir.'],
    ],
  },
  patio: {
    titulo: 'Pátio', cor: '#2F6B66',
    texto: 'Aqui o contêiner espera a liberação. O pórtico sobre pneus, chamado transtêiner, empilha e separa as caixas.',
    linhas: [
      ['Quem cuida', 'O terminal, que responde pela guarda da carga.'],
      ['Documentos', 'Presença de carga, feita pelo terminal, e DUIMP, a declaração do importador.'],
      ['Pode dar errado', 'No canal vermelho, a Receita confere documentos e mercadoria. Cada dia parado custa armazenagem.'],
    ],
  },
  caminhao: {
    titulo: 'Caminhão do terminal', cor: '#5D6A66',
    texto: 'Só roda dentro do terminal. Leva o contêiner do cais ao pátio e volta vazio para buscar o próximo.',
    linhas: [
      ['Quem cuida', 'O terminal.'],
      ['Pode dar errado', 'Se faltar caminhão, o portêiner fica parado com a carga no ar. Dá para ver isso na cena.'],
    ],
  },
  carreta: {
    titulo: 'Carreta', cor: '#2F6B66',
    texto: 'É o caminhão de estrada. Tem hora marcada para entrar, buscar o contêiner liberado e levar ao armazém.',
    linhas: [
      ['Quem cuida', 'A transportadora contratada pelo importador.'],
      ['Documentos', 'Nota fiscal de entrada e CT-e, o conhecimento do transporte rodoviário.'],
      ['Pode dar errado', 'Perder o horário pode exigir novo agendamento.'],
    ],
  },
  armazem: {
    titulo: 'Armazém', cor: '#1F4A47',
    texto: 'O contêiner é aberto, a mercadoria é conferida e só então vira estoque.',
    linhas: [
      ['Quem cuida', 'A equipe de recebimento do importador.'],
      ['Documentos', 'Nota fiscal de entrada e registro no SAP pela transação MIGO.'],
      ['Pode dar errado', 'Chegar menos do que foi pedido ou com avaria. Isso pode travar o pagamento da fatura.'],
    ],
    nota: 'Na vida real, o armazém do importador costuma ficar fora do porto. Aqui está perto para caber na cena.',
  },
};

export const BASTIDORES = {
  titulo: 'Como foi feito', cor: '#1F4A47',
  texto: 'Tudo o que você vê é desenhado por código em Three.js: nenhum modelo pronto, nenhuma foto.',
  linhas: [
    ['Contêineres', 'Cada grupo é desenhado de uma vez só, com instancing.'],
    ['Água', 'Reflexo real da cena, ondulado por um shader. Em aparelhos simples, reflete só o céu.'],
    ['Operação', 'Guindastes e caminhões seguem regras e esperam uns pelos outros. Não é um vídeo em repetição.'],
    ['Fontes', 'Regras de importação conferidas em dezembro de 2026 em páginas da Receita Federal. As telas do SAP são versões simplificadas.'],
    ['Qualidade', 'No modo automático, mede a fluidez e ajusta a imagem ao aparelho. O botão acima troca o modo.'],
  ],
  nota: 'Simulação inspirada no Porto de Santos. Empresas, navios, cargas e códigos são fictícios.',
};
