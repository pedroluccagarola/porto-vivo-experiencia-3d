import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Monta um modelo a partir de peças simples e junta tudo em UMA geometria.
// Um guindaste tem mais de cem peças; juntas, a placa de vídeo recebe um só
// pedido de desenho. A cor vai em cada vértice, então um material serve a todos.
const Y = new THREE.Vector3(0, 1, 0);

export class Montador {
  pecas = [];

  #guardar(geo, cor, matriz) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.deleteAttribute('uv');
    g.applyMatrix4(matriz);
    const c = new THREE.Color(cor);
    const n = g.attributes.position.count;
    const cores = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(cores, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(cores, 3));
    this.pecas.push(g);
    return this;
  }

  /** Caixa: tamanho (x, y, z) e centro (x, y, z). */
  caixa(sx, sy, sz, x, y, z, cor, giroY = 0, giroZ = 0) {
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, giroY, giroZ)),
      new THREE.Vector3(1, 1, 1),
    );
    return this.#guardar(new THREE.BoxGeometry(sx, sy, sz), cor, m);
  }

  /** Viga reta de um ponto a outro. */
  viga(a, b, espessura, cor, largura = espessura) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const dir = vb.clone().sub(va);
    const m = new THREE.Matrix4().compose(
      va.add(vb).multiplyScalar(0.5),
      new THREE.Quaternion().setFromUnitVectors(Y, dir.clone().normalize()),
      new THREE.Vector3(1, 1, 1),
    );
    return this.#guardar(new THREE.BoxGeometry(largura, dir.length(), espessura), cor, m);
  }

  cilindro(raioTopo, raioBase, altura, x, y, z, cor, lados = 12, deitado = false) {
    const m = new THREE.Matrix4();
    if (deitado) m.makeRotationX(Math.PI / 2);
    m.setPosition(x, y, z);
    return this.#guardar(new THREE.CylinderGeometry(raioTopo, raioBase, altura, lados), cor, m);
  }

  /** Guarda-corpo ao longo de x ou z: dois tubos e os montantes. */
  corrimao(a, b, cor, altura = 1.1) {
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 3));
    for (const h of [altura, altura / 2]) this.viga([a[0], a[1] + h, a[2]], [b[0], b[1] + h, b[2]], 0.09, cor);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const p = [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t);
      this.viga(p, [p[0], p[1] + altura, p[2]], 0.09, cor);
    }
    return this;
  }

  /** Aceita qualquer geometria do three. */
  forma(geo, cor, x = 0, y = 0, z = 0, giroY = 0) {
    return this.#guardar(geo, cor, new THREE.Matrix4().makeRotationY(giroY).setPosition(x, y, z));
  }

  pronto() {
    const g = mergeGeometries(this.pecas);
    this.pecas.forEach((p) => p.dispose());
    this.pecas = [];
    g.computeBoundingSphere();
    return g;
  }
}
