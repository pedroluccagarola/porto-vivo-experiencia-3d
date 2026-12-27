import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { GLSL_CEU } from './ceu.js';

// ÁGUA: o Reflector desenha a cena espelhada numa textura; o shader ondula essa
// imagem. Em aparelhos simples o espelho é desligado e a água reflete só o céu.

// Relevo das ondas: soma de ondas que se repetem sem emenda, guardada em textura.
function texturaOndas() {
  const N = 256, d = new Uint8Array(N * N * 4), T = Math.PI * 2;
  const ondas = [];
  let s = 11;
  const num = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 34; i++) {
    const f = 2 + Math.floor(num() * 15), a = num() * T;
    ondas.push([Math.round(Math.cos(a) * f), Math.round(Math.sin(a) * f), num() * T, 1 / (1 + f * 0.6)]);
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let dx = 0, dy = 0;
    for (const [kx, ky, fase, amp] of ondas) {
      const c = Math.cos((T * (kx * x + ky * y)) / N + fase) * amp;
      dx += c * kx; dy += c * ky;
    }
    const i = (y * N + x) * 4;
    d[i] = 128 + Math.max(-127, Math.min(127, dx * 11));
    d[i + 1] = 128 + Math.max(-127, Math.min(127, dy * 11));
    d[i + 2] = 255; d[i + 3] = 255;
  }
  const t = new THREE.DataTexture(d, N, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

export function criarAgua(uniformesCeu, horario) {
  const shader = {
    name: 'Agua',
    uniforms: {
      color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null },
      uOndas: { value: null }, uFundo: { value: new THREE.Color(horario.agua) },
      uNevoa: { value: new THREE.Color(horario.nevoa) }, uDensidade: { value: horario.densidade },
      uSolLuz: { value: new THREE.Vector3(...horario.solCeu).normalize() },
      uEspelho: { value: 1 }, uNavio: { value: new THREE.Vector3() }, // x, z, velocidade
      ...uniformesCeu,
    },
    vertexShader: /* glsl */ `uniform mat4 textureMatrix; varying vec4 vEsp; varying vec3 vP;
      void main(){ vEsp = textureMatrix*vec4(position,1.); vP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse, uOndas; uniform vec3 uFundo, uNevoa, uNavio, uSolLuz, color;
      uniform float uTempo, uEspelho, uDensidade; varying vec4 vEsp; varying vec3 vP; ${GLSL_CEU}
      vec2 onda(vec2 p){ return texture2D(uOndas, p).xy * 2. - 1.; }
      void main(){
        vec3 olho = cameraPosition - vP; float dist = length(olho); olho /= dist;
        vec2 p = vP.xz;
        vec2 o = onda(p*.0061 + uTempo*vec2(.006,.003))*.9
               + onda(p.yx*.019 - uTempo*vec2(.011,.008))*.7
               + onda(p*.067 + uTempo*vec2(-.02,.024))*.32;
        vec2 fina = o + onda(p*.13 - uTempo*vec2(.03,.02))*.6;

        // rastro de espuma atrás do navio
        vec2 r = p - uNavio.xy; float atras = -(r.x + 80.);
        float larg = 13. + max(atras,0.)*.13;
        float rastro = smoothstep(larg, larg*.35, abs(r.y)) * smoothstep(-6.,10.,atras) * exp(-max(atras,0.)/120.);
        float bordo = smoothstep(5.,0.,abs(abs(r.y)-14.8)) * smoothstep(92.,60.,abs(r.x));
        float espuma = (rastro + bordo*.5) * uNavio.z;
        float textura = .5 + .5*onda(p*.045 + uTempo*.01).x;
        espuma = clamp(espuma * smoothstep(.25,.75,textura + espuma*.35), 0., 1.);
        espuma = max(espuma, smoothstep(1.4,.1,vP.z)*step(0.,vP.z)*.4*textura); // beira do cais

        float calma = 1. / (1. + dist*.0045);
        vec3 n = normalize(vec3(o.x*.13*calma, 1., o.y*.13*calma));
        vec3 rd = reflect(-olho, n); rd.y = abs(rd.y);
        vec3 ceu = corDoCeu(normalize(rd));
        vec4 e = vEsp; e.xy += n.xz * vec2(.55, 1.3) * e.w * .42;
        // três leituras espalhadas na vertical amaciam o serrilhado do espelho
        vec2 uvE = e.xy / e.w; float borra = .0035 + .006*calma;
        vec3 esp = texture2D(tDiffuse, uvE).rgb*.4 + texture2D(tDiffuse, uvE + vec2(.001,borra)).rgb*.3 + texture2D(tDiffuse, uvE - vec2(.001,borra)).rgb*.3;
        vec3 reflexo = mix(ceu, esp, uEspelho*.92);

        float fresnel = .05 + .95*pow(1.-max(dot(olho,n),0.), 4.);
        vec3 fundo = uFundo * (.75 + .35*textura);
        vec3 c = mix(fundo, reflexo, clamp(fresnel + .1, 0., .92));
        // brilho do sol quebrado nas ondas
        vec3 m = normalize(vec3(fina.x*.3, 1., fina.y*.3));
        float g = pow(max(dot(reflect(-olho,m), uSolLuz),0.), 260.);
        c += uBrilho * g * 1.9 * calma;
        c = mix(c, vec3(.8,.86,.83), espuma*.75);
        float nev = 1. - exp(-pow(dist*uDensidade, 2.));
        c = mix(c, corDoCeu(vec3(-olho.x, 0., -olho.z)), nev);
        gl_FragColor = vec4(c + color*0., 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  };
  const agua = new Reflector(new THREE.PlaneGeometry(6000, 6000), { shader, textureWidth: 1024, textureHeight: 1024, multisample: 0, clipBias: 0.001 });
  agua.rotation.x = -Math.PI / 2;
  const u = agua.material.uniforms;
  u.uOndas.value = texturaOndas();
  for (const k of Object.keys(uniformesCeu)) u[k] = uniformesCeu[k]; // o Reflector copia; aqui voltam a ser compartilhados

  const espelhar = agua.onBeforeRender;
  agua.onBeforeRender = (...a) => { if (u.uEspelho.value > 0) espelhar.apply(agua, a); };
  agua.userData.ajustar = (tamanho) => {
    u.uEspelho.value = tamanho ? 1 : 0;
    if (tamanho) agua.getRenderTarget().setSize(tamanho, tamanho);
  };
  return agua;
}
