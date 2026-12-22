/// <reference lib="webworker" />
// El primer contexto WebGL espera a que la tarjeta grafica despierte (100 ms o mas). Aqui esa espera no detiene la pagina.
try {
  const g = new OffscreenCanvas(1, 1).getContext('webgl2');
  g?.getParameter(g.VERSION);
  g?.getExtension('WEBGL_lose_context')?.loseContext();
} catch { /* sin lienzo en workers: la pagina crea el suyo sin ayuda */ }
postMessage(1);
