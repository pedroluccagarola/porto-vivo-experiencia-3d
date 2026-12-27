import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// DIRETOR: decide onde a câmera está. Quatro situações:
//   abertura  -> segue um caminho pronto
//   voo       -> vai suavemente até um objeto
//   seguindo  -> anda junto com algo que se move, e a pessoa ainda pode girar
//   livre     -> só os controles da pessoa
const V = (...a) => new THREE.Vector3(...a);
const suave = (t) => t * t * t * (t * (t * 6 - 15) + 10);

const ABERTURA = {
  duracao: 21,
  pos: new THREE.CatmullRomCurve3([V(-70, 128, 372), V(-46, 66, 292), V(4, 15, 214), V(66, 17, 172), V(112, 40, 158), V(124, 50, 160)]),
  alvo: new THREE.CatmullRomCurve3([V(-60, 70, -200), V(-70, 34, -60), V(-66, 16, 20), V(-20, 17, 10), V(10, 16, -8), V(14, 13, -14)]),
};
const GERAL = { pos: V(124, 50, 160), alvo: V(14, 13, -14) };
const LIMITES = new THREE.Box3(V(-150, 2, -130), V(235, 42, 60));

export class Diretor {
  constructor(camera, tela, reduzir) {
    Object.assign(this, { camera, tela, reduzir });
    this.controles = new OrbitControls(camera, tela);
    Object.assign(this.controles, {
      enableDamping: true, dampingFactor: 0.07, minDistance: 16, maxDistance: 330,
      minPolarAngle: 0.25, maxPolarAngle: 1.52, rotateSpeed: 0.55, zoomSpeed: 0.8, panSpeed: 0.7, screenSpacePanning: false,
    });
    this.controles.listenToKeyEvents?.(tela); // setas movem a vista quando a cena está em foco
    this.modo = 'livre';
    this.t = 0;
    this.desvio = { x: 0, y: 0, alvoX: 0, alvoY: 0 };
    tela.addEventListener('pointerdown', () => { if (this.modo === 'abertura' || this.modo === 'voo') this.soltar(); });
    tela.addEventListener('wheel', () => { if (this.modo === 'abertura' || this.modo === 'voo') this.soltar(); }, { passive: true });
  }

  redimensionar(l, a) {
    this.l = l; this.a = a;
    const aspecto = l / a;
    this.camera.aspect = aspecto;
    // Em pé, o celular precisa de lente mais aberta para caber a cena
    this.camera.fov = aspecto >= 1.2 ? 36 : Math.min(58, (2 * Math.atan(Math.tan(0.36) / aspecto) * 180) / Math.PI);
    this.folga = aspecto < 1 ? 1.12 : 1;
    this.#aplicarDesvio();
  }

  /** Empurra a imagem para o lado, para o painel não cobrir o objeto. */
  abrirEspaco(x, y) { this.desvio.alvoX = x; this.desvio.alvoY = y; }
  #aplicarDesvio() {
    const { x, y } = this.desvio;
    if (Math.abs(x) + Math.abs(y) > 0.5) this.camera.setViewOffset(this.l, this.a, x, y, this.l, this.a);
    else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
  }

  abertura(aoTerminar) {
    this.modo = 'abertura'; this.t = 0; this.aoTerminar = aoTerminar;
    this.#noCaminho(0);
  }
  #noCaminho(k) {
    ABERTURA.pos.getPoint(k, this.camera.position);
    ABERTURA.alvo.getPoint(k, this.controles.target);
  }

  soltar() {
    const fim = this.modo === 'abertura' ? this.aoTerminar : null;
    this.modo = 'livre';
    this.seguir = null;
    fim?.();
  }

  geral() { this.voar(GERAL.pos, GERAL.alvo); }

  /**
   * Vai até um ponto. "seguir" devolve onde o objeto está agora: { alvo, base }.
   * O olhar acompanha "alvo" e a câmera acompanha "base". Separar os dois evita
   * que a câmera mergulhe atrás da carga e atravesse o navio.
   */
  voar(pos, alvo, seguir = null) {
    const destino = alvo.clone().add(pos.clone().sub(alvo).multiplyScalar(this.folga));
    this.aoTerminar = null;
    this.seguir = seguir;
    this.ultimo = seguir?.() ?? null;
    if (this.reduzir) { // sem viagem: a imagem corta direto
      this.camera.position.copy(destino); this.controles.target.copy(alvo);
      this.modo = seguir ? 'seguindo' : 'livre';
      return;
    }
    this.voo = { p0: this.camera.position.clone(), a0: this.controles.target.clone(), p1: destino, a1: alvo.clone(), t: 0 };
    this.voo.duracao = Math.min(2.6, 1.1 + this.voo.p0.distanceTo(destino) / 160);
    this.modo = 'voo';
  }

  avancar(dt) {
    const c = this.camera.position, a = this.controles.target;
    let passo = null;
    if (this.seguir) {
      const agora = this.seguir();
      passo = { alvo: agora.alvo.clone().sub(this.ultimo.alvo), base: agora.base.clone().sub(this.ultimo.base) };
      this.ultimo = agora;
    }
    if (this.modo === 'abertura') {
      this.t += dt;
      const k = Math.min(1, this.t / ABERTURA.duracao);
      this.#noCaminho(Math.min(1, k * k * (3 - 2 * k) * 0.55 + k * 0.45));
      if (k >= 1) this.soltar();
    } else if (this.modo === 'voo') {
      const v = this.voo;
      if (passo) { v.p1.add(passo.base); v.a1.add(passo.alvo); }
      v.t += dt;
      const k = suave(Math.min(1, v.t / v.duracao));
      c.lerpVectors(v.p0, v.p1, k);
      a.lerpVectors(v.a0, v.a1, k);
      if (v.t >= v.duracao) this.modo = this.seguir ? 'seguindo' : 'livre';
    } else {
      if (this.modo === 'seguindo') { c.add(passo.base); a.add(passo.alvo); }
      const antes = a.clone();
      LIMITES.clampPoint(a, a);
      c.add(a.clone().sub(antes)); // a vista não foge do porto
    }
    if (this.modo !== 'abertura') this.controles.update();
    else this.camera.lookAt(a);
    c.y = Math.max(c.y, 4.5);

    const d = this.desvio;
    if (Math.abs(d.alvoX - d.x) + Math.abs(d.alvoY - d.y) > 0.4) {
      const k = this.reduzir ? 1 : 1 - Math.exp(-dt * 5);
      d.x += (d.alvoX - d.x) * k; d.y += (d.alvoY - d.y) * k;
      this.#aplicarDesvio();
    }
  }
}
