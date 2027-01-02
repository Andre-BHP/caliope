// Turnos: lo que cae o vuela arranca al deslizar y termina con su propio reloj, asi nada queda colgado a medio aire.
// Cada pieza cae en uno de 48 grupos; uH guarda, por grupo, los segundos desde que entro y desde que se fue (-1: todavia fuera de la pantalla).
const N = 48; export const TURNO = `uniform vec2 uH[${N}]; vec2 turno(float r, float d){ vec2 h = uH[int(clamp(r, 0., .999) * ${N}.)]; return vec2(h.x < 0. ? -1. : h.x - d, h.y < 0. ? -1. : max(0., h.y - d)); }`;
export function turnos(entra = 1.4, seva = 1.6, cupo = 3) {
  const h = new Float32Array(N * 2).fill(-1); let ult = -9;
  return { h, vivo: false, fijo() { for (let j = 0; j < N; j++) { h[j * 2] = 99; h[j * 2 + 1] = -1; } this.vivo = false; return h; },
    avanza(F, sale, T) { const dt = T - ult; ult = T; if (dt > 1.2 || dt < 0) h.fill(-1); const d = Math.max(0, Math.min(0.05, dt)); let libres = cupo; this.vivo = false;
      for (let j = 0; j < N; j++) { const u = (j + 0.5) / N, quiere = F > 0.1 + u * 0.35 && sale < 0.03 + u * 0.6; let e = h[j * 2], s = h[j * 2 + 1];
        if (s >= 0) { s += d; if (s >= seva) e = s = -1; else this.vivo = true; } else if (e >= 0) { e += d; if (e < entra) this.vivo = true; else if (!quiere && libres-- > 0) { s = 0; this.vivo = true; } } else if (quiere && libres-- > 0) { e = 0; this.vivo = true; }
        h[j * 2] = e; h[j * 2 + 1] = s; } return h; } };
}
