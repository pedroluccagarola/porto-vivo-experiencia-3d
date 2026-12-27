import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// O build gera um único index.html, com código, estilo e fontes dentro.
// Assim o projeto abre em qualquer hospedagem estática, sem configuração.
export default defineConfig({ base: './', plugins: [viteSingleFile()] });
