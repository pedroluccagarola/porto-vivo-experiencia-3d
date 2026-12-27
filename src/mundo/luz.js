import * as THREE from 'three';

export function criarLuz(h) {
  const grupo = new THREE.Group();
  grupo.add(new THREE.HemisphereLight(h.corCeu, h.corChao, h.forcaCeu));
  const sol = new THREE.DirectionalLight(h.corSol, h.forcaSol);
  const centro = new THREE.Vector3(48, 0, -44);
  sol.target.position.copy(centro);
  sol.position.set(...h.solLuz).normalize().multiplyScalar(420).add(centro);
  sol.castShadow = true;
  // A sombra cobre só o terminal; fora dele a névoa esconde a falta
  Object.assign(sol.shadow.camera, { left: -205, right: 205, top: 105, bottom: -100, near: 100, far: 760 });
  sol.shadow.normalBias = 0.35;
  sol.shadow.bias = -0.0004;
  grupo.add(sol, sol.target);
  return { grupo, sol };
}
