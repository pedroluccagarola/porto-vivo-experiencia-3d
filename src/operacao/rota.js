// ROTA: linha com cantos arredondados, medida em metros a partir do início.
// Guarda pontos a cada meio metro; ponto(s) interpola entre os vizinhos.
export function criarRota(vertices, raio) {
  const pontos = [];
  const reta = (a, b) => {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.round(d * 2));
    for (let i = 0; i < n; i++) pontos.push([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
  };
  const na = (a, b, d) => { // ponto a d metros de a, na direção de b
    const c = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [a[0] + ((b[0] - a[0]) * d) / c, a[1] + ((b[1] - a[1]) * d) / c];
  };
  let atual = vertices[0];
  for (let i = 1; i < vertices.length - 1; i++) { // cantos sempre de 90 graus
    const v = vertices[i], entra = na(v, vertices[i - 1], raio), sai = na(v, vertices[i + 1], raio);
    const centro = [entra[0] + sai[0] - v[0], entra[1] + sai[1] - v[1]];
    reta(atual, entra);
    const n = Math.round(raio * Math.PI);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * (Math.PI / 2), c = Math.cos(a), s = Math.sin(a);
      pontos.push([0, 1].map((j) => centro[j] + (entra[j] - centro[j]) * c + (sai[j] - centro[j]) * s));
    }
    atual = sai;
  }
  reta(atual, vertices.at(-1));
  pontos.push(vertices.at(-1));

  const dist = [0];
  for (let i = 1; i < pontos.length; i++) dist.push(dist[i - 1] + Math.hypot(pontos[i][0] - pontos[i - 1][0], pontos[i][1] - pontos[i - 1][1]));
  const total = dist.at(-1);
  return {
    total,
    ponto(s) {
      let lo = 0, hi = dist.length - 1; // busca binária pelo trecho
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (dist[m] <= s) lo = m; else hi = m; }
      const t = (s - dist[lo]) / (dist[hi] - dist[lo]); // fora da rota, segue reto
      return { x: pontos[lo][0] + (pontos[hi][0] - pontos[lo][0]) * t, z: pontos[lo][1] + (pontos[hi][1] - pontos[lo][1]) * t };
    },
  };
}
