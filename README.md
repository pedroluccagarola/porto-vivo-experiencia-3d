# Porto Vivo

Maquete 3D interativa de um terminal de contêineres ao amanhecer, inspirada no Porto de Santos.
Empresas, navios, cargas e códigos são fictícios.

**Fase atual: 1 de 4** (cais, água, luz, navio chegando e descarga).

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
| `src/dados/` | Textos de logística e o cálculo do código ISO 6346 |
| `src/nucleo/` | Ferramentas: qualidade automática, materiais, montagem de peças |
| `src/main.js` | Liga todas as partes e roda cada quadro |
