import * as THREE from 'three';

// Ruído barato, reaproveitado pelos materiais e pelo céu
export const GLSL_RUIDO = /* glsl */ `
float acaso(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float ruido(vec3 x){
  vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(acaso(i),acaso(i+vec3(1,0,0)),f.x),mix(acaso(i+vec3(0,1,0)),acaso(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(acaso(i+vec3(0,0,1)),acaso(i+vec3(1,0,1)),f.x),mix(acaso(i+vec3(0,1,1)),acaso(i+vec3(1,1,1)),f.x),f.y),f.z);
}`;

// Metal pintado e gasto. As manchas são calculadas na placa de vídeo pela
// posição do ponto, sem precisar de nenhuma imagem.
export const pintura = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.12 });
pintura.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vPeca;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPeca = position;');
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', `#include <common>\nvarying vec3 vPeca;\n${GLSL_RUIDO}`)
    .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
      float mancha = ruido(vPeca*.45)*.6 + ruido(vPeca*vec3(2.6,.5,2.6))*.4;
      diffuseColor.rgb *= .8 + .36*mancha;`);
};

/** Texto pintado em uma placa transparente (nome do navio, número do guindaste). */
export function letreiro(texto, alturaM, cor = '#E4E8E2') {
  const c = document.createElement('canvas');
  const x = c.getContext('2d');
  const fonte = '800 150px "Big Shoulders Stencil", "Arial Narrow", sans-serif';
  x.font = fonte;
  c.width = Math.ceil(x.measureText(texto).width) + 20;
  c.height = 190; // sobra para acentos
  x.font = fonte;
  x.fillStyle = cor;
  x.textBaseline = 'middle';
  x.fillText(texto, 10, 108);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const geo = new THREE.PlaneGeometry((alturaM * c.width) / 150, (alturaM * c.height) / 150);
  const mat = new THREE.MeshStandardMaterial({
    map: t, transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false,
  });
  return new THREE.Mesh(geo, mat);
}
