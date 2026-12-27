// Conteúdo do "Siga a carga": as cargas fictícias e o texto de cada etapa.
// Está separado do 3D e das regras para ser fácil de conferir e corrigir.
// De onde vem cada informação: veja FONTES.md.

export const CARGAS = [
  { produto: 'Malas de viagem', material: 'MALA-VIAGEM-M', quantidade: 480, preco: 21.5, fornecedor: 'Brisa Oriental Trading', pedido: '4500018273', bl: 'MRSA-0417' },
  { produto: 'Cadeiras de escritório', material: 'CADEIRA-ESC-02', quantidade: 240, preco: 38, fornecedor: 'Jardim Celeste Móveis', pedido: '4500018291', bl: 'MRSA-0422' },
  { produto: 'Caixas organizadoras', material: 'CAIXA-ORG-45L', quantidade: 960, preco: 6.25, fornecedor: 'Lagoa Alta Plásticos', pedido: '4500018305', bl: 'MRSA-0436' },
];
export const IMPORTADOR = 'Casa Catraia Ltda.';

const un = (n) => `${n.toLocaleString('pt-BR')} un.`;
const usd = (n) => `US$ ${n.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;

// Cada etapa:
//   curto   nome na linha do tempo      botao   o que a pessoa manda fazer
//   papeis  documentos desenhados no painel, montados com os dados da carga
export const ETAPAS = {
  pedido: {
    curto: 'Pedido', titulo: 'Pedido de compra', cor: '#22384F',
    texto: 'Antes do embarque, a área de compras registra no SAP o que quer, quanto e por qual preço. Tudo o que vem depois será comparado com este pedido.',
    papeis: (c) => [{
      sap: 'ME21N', nome: 'Pedido de compra', numero: c.pedido,
      campos: [['Fornecedor', c.fornecedor], ['Material', c.material], ['Quantidade', un(c.quantidade)], ['Preço', `${usd(c.preco)} por un.`], ['Total', usd(c.quantidade * c.preco)]],
    }],
    linhas: [
      ['Quem cuida', 'Compras, na empresa importadora.'],
      ['Pode dar errado', 'Uma quantidade digitada errada aqui reaparece na entrada e na fatura.'],
    ],
    botao: 'Ver a carga no navio',
  },
  navio: {
    curto: 'Navio', titulo: 'No navio', cor: '#22384F',
    texto: 'O exportador embarcou a carga, e o transportador emitiu o BL, o conhecimento de embarque. Ele prova o transporte e diz quem pode receber a mercadoria.',
    papeis: (c, item) => [{
      nome: 'Conhecimento de embarque (BL)', numero: c.bl,
      campos: [['Navio', 'Aurora'], ['Contêiner', item.codigo], ['Quem recebe', IMPORTADOR], ['Carga', c.produto]],
    }],
    linhas: [
      ['Quem cuida', 'O exportador no embarque e o armador na viagem.'],
      ['Outros documentos', 'Fatura comercial, packing list (a lista do que vai em cada volume) e CE Mercante, informado em regra até 48 horas antes da chegada.'],
      ['Pode dar errado', 'Informar fora do prazo pode gerar multa. Documentos que não batem entre si podem segurar a carga.'],
    ],
    botao: 'Descarregar',
  },
  guindaste: {
    curto: 'Descarga', titulo: 'Descarga', cor: '#A66F0E',
    texto: 'O portêiner ergueu o contêiner por cima do navio. Na descarga, a equipe confere o número, o lacre e o estado da caixa.',
    papeis: (c, item) => [{
      nome: 'Conferência da descarga', numero: item.codigo,
      campos: [['Número do contêiner', 'Confere'], ['Lacre', 'Inteiro'], ['Estado da caixa', 'Sem avaria aparente']],
    }],
    linhas: [
      ['Quem cuida', 'O operador portuário.'],
      ['Pode dar errado', 'Caixa amassada ou lacre rompido são anotados na hora. Sem registro, fica difícil provar onde aconteceu.'],
    ],
    botao: 'Levar ao pátio',
  },
  patio: {
    curto: 'Pátio', titulo: 'No pátio', cor: '#2F6B66',
    texto: 'O terminal guarda o contêiner e informa no sistema que ele chegou. É a presença de carga.',
    papeis: (c, item) => [{
      nome: 'Presença de carga', numero: item.codigo,
      campos: [['Local', item.lugar.replace('No pátio, ', '')], ['Situação', 'Armazenado']],
    }],
    linhas: [
      ['Quem cuida', 'O terminal, que é o depositário: responde pela guarda.'],
      ['Pode dar errado', 'Cada período parado custa armazenagem. Demorar para devolver o contêiner também gera cobrança.'],
    ],
    botao: 'Ver a liberação',
  },
  liberacao: {
    curto: 'Liberação', titulo: 'Liberação', cor: '#2E6B45',
    texto: 'O importador declara a carga na DUIMP, que pode ser registrada antes mesmo de o navio chegar. O sistema indica um canal de conferência. Esta carga caiu no verde.',
    canais: 'verde',
    papeis: () => [],
    linhas: [
      ['Quem cuida', 'O importador, em geral com um despachante, declara. A Receita Federal analisa e, conforme o produto, outros órgãos também. Vale o canal mais rigoroso.'],
      ['Documentos', 'DUIMP e, para alguns produtos, uma licença (LPCO).'],
      ['Pode dar errado', 'Documento que não bate com a carga leva a exigências e atraso.'],
    ],
    botao: 'Chamar a carreta',
  },
  caminhao: {
    curto: 'Retirada', titulo: 'Retirada', cor: '#2F6B66',
    texto: 'Com a carga liberada, uma carreta agendada busca o contêiner. Antes de entregar, o terminal confere se está tudo certo.',
    papeis: (c) => [{
      nome: 'Nota fiscal de entrada', numero: 'NF-e',
      campos: [['Emitida por', IMPORTADOR], ['Mercadoria', c.produto], ['Quantidade', un(c.quantidade)]],
    }],
    linhas: [
      ['Quem cuida', 'A transportadora leva. O terminal autoriza a saída.'],
      ['Outros documentos', 'Via original do BL, ICMS pago ou dispensado, AFRMM resolvido (a taxa sobre o frete marítimo) e o CT-e, do transporte rodoviário.'],
      ['Pode dar errado', 'Perder o horário agendado pode exigir novo agendamento e mais armazenagem.'],
    ],
    botao: 'Seguir para o armazém',
  },
  armazem: {
    curto: 'Armazém', titulo: 'Recebimento', cor: '#1F4A47',
    texto: 'A equipe abriu o contêiner e contou os paletes. Bateu com o pedido, então dá para registrar a entrada no SAP.',
    papeis: (c) => [{
      sap: 'MIGO', nome: 'Entrada de mercadoria', numero: 'Movimento 101',
      campos: [['Pedido', c.pedido], ['Pedido pede', un(c.quantidade)], ['Contado', un(c.quantidade)], ['Diferença', 'Nenhuma']],
    }],
    linhas: [
      ['Quem cuida', 'O recebimento, no armazém do importador.'],
      ['Pode dar errado', 'Se faltar mercadoria, registra-se só o que chegou. Se houver avaria, ela fica separada do estoque livre.'],
    ],
    botao: 'Registrar na MIGO',
  },
  estoque: {
    curto: 'Estoque', titulo: 'No estoque', cor: '#1F4A47',
    texto: 'Entrada registrada. O sistema soma a quantidade ao estoque enquanto a empilhadeira guarda os paletes.',
    papeis: (c) => [{
      sap: 'MMBE', nome: 'Visão do estoque', numero: c.material,
      campos: [['Estoque livre', `+ ${un(c.quantidade)}`], ['Origem', `Pedido ${c.pedido}`]],
    }],
    linhas: [
      ['Quem cuida', 'A equipe do armazém.'],
      ['Pode dar errado', 'Palete guardado no lugar errado existe no sistema, mas ninguém acha.'],
    ],
    botao: 'Conferir a fatura',
  },
  fatura: {
    curto: 'Fatura', titulo: 'Fatura', cor: '#22384F',
    texto: 'Contas a pagar lança a fatura do fornecedor. O SAP compara três informações: o que foi pedido, o que entrou e o que foi cobrado.',
    papeis: (c) => [{
      sap: 'MIRO', nome: 'Conferência da fatura', numero: c.fornecedor,
      comparar: [['Pedido', 'ME21N', un(c.quantidade)], ['Entrada', 'MIGO', un(c.quantidade)], ['Fatura', 'MIRO', un(c.quantidade)]],
      campos: [['Valor', usd(c.quantidade * c.preco)], ['Resultado', 'Os três batem. Pagamento liberado.']],
    }],
    linhas: [
      ['Quem cuida', 'Contas a pagar.'],
      ['Pode dar errado', 'Se um dos três não bate além da tolerância, a fatura fica bloqueada até alguém resolver.'],
    ],
    nota: 'Na importação, a ordem entre MIGO e MIRO e o lançamento de frete e impostos mudam de empresa para empresa.',
    botao: 'Concluir',
  },
};

export const CANAIS = [
  ['verde', 'Verde', 'liberação automática'],
  ['amarelo', 'Amarelo', 'confere os documentos'],
  ['vermelho', 'Vermelho', 'documentos e mercadoria'],
  ['cinza', 'Cinza', 'apura suspeita de fraude'],
];

export const ESCOLHA = {
  titulo: 'Escolha a carga', cor: '#A8452F',
  texto: `Três contêineres no navio são da ${IMPORTADOR} Escolha um e vá com ele até o estoque.`,
  linhas: [],
};

export const FIM = {
  titulo: 'Carga entregue', cor: '#2E6B45',
  texto: 'Você levou a carga do pedido ao estoque. Este foi o caminho dos documentos:',
  linhas: [
    ['Compra', 'Pedido no SAP (ME21N)'],
    ['Viagem', 'BL, fatura comercial, packing list e CE Mercante'],
    ['Porto', 'Conferência da descarga e presença de carga'],
    ['Liberação', 'DUIMP e canal de conferência'],
    ['Estrada', 'Nota fiscal de entrada e CT-e'],
    ['Armazém', 'Entrada no SAP (MIGO)'],
    ['Pagamento', 'Fatura no SAP (MIRO)'],
  ],
  nota: 'Simulação com empresas, cargas e números fictícios.',
};
