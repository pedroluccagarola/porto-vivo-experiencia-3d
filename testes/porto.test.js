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
import { ETAPAS, CARGAS } from '../src/dados/etapas.js';
import { PALETES } from '../src/operacao/recebimento.js';
import { Jornada, ORDEM } from '../src/operacao/jornada.js';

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

test('o navio inteiro é descarregado: nada some, nada trava, nada bate', () => {
  const { op, navio, frota } = montar();
  op.atracado = true;
  const total = navio.frota.itens.length;
  const dt = 1 / 20;
  let ultimo = 0, contagem = 0;
  for (let i = 0; i < 4 * 3600 * 20 && navio.frota.itens.length; i++) {
    op.avancar(dt);
    if (op.descarregados > contagem) { contagem = op.descarregados; ultimo = i * dt; }
    assert.ok(i * dt - ultimo < 240, `parou em ${i * dt}s com ${contagem} de ${total}`);
    if (i % 20 === 0) {
      const cs = op.transito.frota;
      cs.forEach((c, k) => {
        const d = (((cs[(k + cs.length - 1) % cs.length].s - c.s) % VOLTA) + VOLTA) % VOLTA;
        assert.ok(d > 20, `caminhões a ${d.toFixed(1)} m`);
      });
      const [a, b, c] = op.porteineres.map((g) => g.x);
      assert.ok(b - a > 21.9 && c - b > 21.9, `guindastes perto demais: ${a} ${b} ${c}`);
    }
  }
  assert.equal(navio.frota.itens.length, 0);
  assert.equal(new Set(frota.itens.map((i) => i.codigo)).size, frota.itens.length, 'códigos repetidos');
  frota.itens.forEach((it, i) => assert.equal(it.indice, i));
});

const avancar = (op, j, dt = 1 / 20) => { op.avancar(dt); j.avancar(dt); };

for (const qual of [0, 1, 2]) {
  test(`siga a carga: percurso completo com a carga ${qual + 1}`, () => {
    const { op, frota } = montar();
    op.atracado = true;
    const j = new Jornada(op);
    for (let i = 0; i < 20 * 47; i++) avancar(op, j); // o porto já estava trabalhando
    j.iniciar(j.oferecer()[qual]);
    const { item } = j, vistas = [], tempos = [];
    let antes = null;
    while (j.andando) {
      assert.ok(j.esperando, `travou depois de ${vistas.at(-1)}`);
      vistas.push(j.etapa);
      for (let i = 0; i < 20 * 8; i++) avancar(op, j); // a pessoa lê por 8 segundos
      j.continuar();
      antes = null;
      tempos.push(Math.round(j.pular((dt) => {
        avancar(op, j, dt);
        if (item.frota === frota) { // a carga nunca dá saltos
          if (antes) assert.ok(Math.hypot(item.x - antes.x, item.y - antes.y, item.z - antes.z) < 1.8, `salto em ${j.trajeto}`);
          antes = { x: item.x, y: item.y, z: item.z };
        }
      })));
    }
    assert.deepEqual(vistas, ORDEM);
    for (let i = 0; i < 20 * 90; i++) avancar(op, j);
    assert.equal(j.recebimento.guardados, PALETES);
    console.log(`   segundos entre etapas: ${tempos.join(', ')}`);
  });
}

test('siga a carga: sair no meio e começar outra não trava o porto', () => {
  const { op, frota } = montar();
  op.atracado = true;
  const j = new Jornada(op);
  for (let etapas = 0; etapas < ORDEM.length; etapas++) {
    const cargas = j.oferecer();
    for (let i = 0; i < 20 * 60; i++) avancar(op, j); // pessoa indecisa por um minuto
    j.iniciar(cargas[etapas % cargas.length]);
    for (let k = 0; k < etapas; k++) { j.continuar(); j.pular((dt) => avancar(op, j, dt)); }
    assert.equal(j.etapa, ORDEM[etapas]);
    j.sair();
    for (let i = 0; i < 20 * 5; i++) avancar(op, j);
  }
  const antes = op.descarregados;
  for (let i = 0; i < 20 * 400; i++) avancar(op, j);
  assert.ok(op.descarregados > antes + 5, 'o porto parou');
  assert.ok(!j.andando);
  frota.itens.forEach((it, i) => assert.equal(it.indice, i));
});

test('cada etapa diz o que acontece, quem cuida, o documento e o risco', () => {
  const item = { codigo: 'PVVU 000000-0', lugar: 'No pátio, baia 1' };
  assert.deepEqual(Object.keys(ETAPAS), ORDEM);
  for (const [id, e] of Object.entries(ETAPAS)) {
    const termos = e.linhas.map(([t]) => t);
    assert.ok(e.texto && e.botao && e.curto, id);
    assert.ok(termos.includes('Quem cuida') && termos.includes('Pode dar errado'), id);
    for (const c of CARGAS) assert.ok(e.papeis(c, item).length || termos.includes('Documentos'), id);
  }
  const sap = ORDEM.flatMap((id) => ETAPAS[id].papeis(CARGAS[0], item).map((p) => p.sap).filter(Boolean));
  assert.deepEqual(sap, ['ME21N', 'MIGO', 'MMBE', 'MIRO']);
});
