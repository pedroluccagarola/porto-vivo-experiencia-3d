import * as THREE from 'three';

// SELETOR: descobre o que está debaixo do dedo ou do mouse.
const raio = new THREE.Raycaster();
const p = new THREE.Vector2();

export class Seletor {
  constructor(camera, tela, alvos, aoEscolher) {
    Object.assign(this, { camera, tela, alvos });
    let inicio = null;
    tela.addEventListener('pointerdown', (e) => { inicio = e.isPrimary ? { x: e.clientX, y: e.clientY, t: e.timeStamp } : null; });
    tela.addEventListener('pointerup', (e) => {
      // arrastar gira a câmera; só um toque curto e parado conta como clique
      if (!inicio || Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y) > 8 || e.timeStamp - inicio.t > 600) return;
      const achado = this.procurar(e.clientX, e.clientY, e.pointerType === 'mouse' ? 5 : 16);
      if (achado) aoEscolher(achado);
    });
    let ultima = 0;
    tela.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || e.buttons || e.timeStamp - ultima < 120) return;
      ultima = e.timeStamp;
      tela.style.cursor = this.procurar(e.clientX, e.clientY, 0) ? 'pointer' : 'grab';
    });
  }

  // As vigas são finas: se o ponto exato não acertar nada, tenta em volta
  procurar(cx, cy, folga) {
    const volta = folga ? [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] : [[0, 0]];
    for (const [dx, dy] of volta) {
      const r = this.#lancar(cx + dx * folga, cy + dy * folga);
      if (r) return r;
    }
    return null;
  }

  #lancar(cx, cy) {
    const r = this.tela.getBoundingClientRect();
    p.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    raio.setFromCamera(p, this.camera);
    for (const a of this.alvos) if (a.isInstancedMesh) a.boundingSphere = null; // as cópias se moveram
    const [acerto] = raio.intersectObjects(this.alvos, true);
    if (!acerto) return null;
    const { frota } = acerto.object.userData;
    if (frota) return { tipo: 'conteiner', item: frota.itens[acerto.instanceId] };
    let o = acerto.object;
    while (o && !o.userData.tipo) o = o.parent;
    return o ? { tipo: o.userData.tipo, maquina: o.userData.maquina } : null;
  }
}
