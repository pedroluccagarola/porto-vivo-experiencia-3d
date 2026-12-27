import test from 'node:test';
import assert from 'node:assert/strict';
import { digitoVerificador, gerarCodigo } from '../src/dados/codigoIso.js';
import { criarSorteio } from '../src/nucleo/sorteio.js';
import { Frota } from '../src/modelos/conteiner.js';
import { criarNavio } from '../src/modelos/navio.js';
import { Porteiner } from '../src/modelos/porteiner.js';
import { Transteiner } from '../src/modelos/transteiner.js';
import { Operacao, xBaiaNavio } from '../src/operacao/operacao.js';
import { ponto, VOLTA } from '../src/operacao/pista.js';
import { NAVIO, PORTEINER } from '../src/config.js';

test('dígito verificador segue o exemplo da ISO 6346', () => {
  assert.equal(digitoVerificador('CSQU305438'), 3);
  assert.match(gerarCodigo('PVVU', 42), /^PVVU 000042-\d$/);
});

test('a pista é contínua, sem saltos nas curvas', () => {
  for (let s = 0; s < VOLTA; s += 0.5) {
    const a = ponto(s), b = ponto(s + 0.5);
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 0.51, `salto em s=${s}`);
  }
});

function montar() {
  const sorteio = criarSorteio(7);
  const navio = criarNavio(sorteio);
  navio.grupo.position.z = NAVIO.zAtracado;
  const frota = new Frota(1600);
  const porteineres = PORTEINER.baias.map((b, i) => new Porteiner(i + 1, xBaiaNavio(b)));
  const transteineres = [new Transteiner(1, -49), new Transteiner(2, 49)];
  return { op: new Operacao({ navio, frota, porteineres, transteineres, sorteio }), navio, frota };
}

test('40 minutos de porto: nada some, nada trava, nenhum caminhão bate', () => {
  const { op, navio, frota } = montar();
  op.atracado = true;
  const total = navio.frota.itens.length + frota.itens.length;
  const dt = 1 / 30;
  let ultimo = 0, contagem = 0;
  for (let i = 0; i < 40 * 60 * 30; i++) {
    op.avancar(dt);
    if (op.descarregados > contagem) { contagem = op.descarregados; ultimo = i * dt; }
    if (navio.frota.itens.length) assert.ok(i * dt - ultimo < 180, `parou em ${i * dt}s com ${contagem}`);
    if (i % 30 === 0) {
      const cs = op.transito.frota;
      cs.forEach((c, k) => {
        const frente = cs[(k + cs.length - 1) % cs.length];
        const d = (((frente.s - c.s) % VOLTA) + VOLTA) % VOLTA;
        assert.ok(d > 20, `caminhões a ${d.toFixed(1)} m`);
      });
    }
  }
  console.log(`   ${contagem} contêineres descarregados em 40 min`);
  assert.ok(contagem > 60);
  const agora = navio.frota.itens.length + frota.itens.length;
  assert.ok(agora <= total && agora > total - 200);
  assert.equal(new Set(frota.itens.map((i) => i.codigo)).size, frota.itens.length, 'códigos repetidos');
  frota.itens.forEach((it, i) => assert.equal(it.indice, i));
});
