# Porto Vivo

Maquete 3D interativa de um terminal de contêineres ao amanhecer, inspirada no Porto de Santos.
Empresas, navios, cargas e códigos são fictícios.

**Fase atual: 2 de 4.** Já dá para explorar o porto e usar o **Siga a carga**: escolher um contêiner e
acompanhá-lo do pedido de compra ao estoque, com os documentos e as telas do SAP (ME21N, MIGO, MIRO) de cada etapa.

## Rodar

```
npm install
npm run dev      # desenvolvimento
npm test         # testes da operação, sem abrir o navegador
npm run build    # gera dist/index.html, um arquivo só
```

`?qualidade=0` a `3` no endereço fixa o nível de imagem, para testar.

## Por onde começar a ler

| Pasta | O que tem |
|---|---|
| `src/config.js` | Medidas, cores e a luz do amanhecer |
| `src/operacao/` | As regras do porto, sem nada de desenho. Comece por `operacao.js` |
| `src/modelos/` | Navio, guindastes, caminhão e contêineres, montados por código |
| `src/mundo/` | Céu, serra, água, luz, terminal e gaivotas |
| `src/camera/` | Abertura, voos e acompanhamento da carga |
| `src/interface/` | Painel, toque/clique e estilo |
| `src/dados/` | Textos de logística (`etapas.js` tem o Siga a carga) e o cálculo do código ISO 6346 |
| `src/nucleo/` | Ferramentas: qualidade automática, materiais, montagem de peças |
| `src/main.js` | Liga todas as partes e roda cada quadro |

## Como o Siga a carga funciona

1. `src/operacao/jornada.js` conta a história em uma função só, `percurso()`: cada `yield*` é uma espera
   ("até o guindaste erguer a carga", "até a pessoa apertar o botão").
2. A jornada não desenha nada. Ela avisa quando a etapa muda, e `src/interface/guia.js` mostra o painel
   certo enquanto `src/camera/vistas.js` diz de onde olhar.
3. Os textos ficam em `src/dados/etapas.js`. Dá para corrigir uma informação sem mexer no 3D.
4. Durante os trajetos, as máquinas aceleram para ninguém ficar esperando. Os testes percorrem a jornada
   inteira sem abrir o navegador.

As fontes das informações de logística estão em [FONTES.md](FONTES.md).
