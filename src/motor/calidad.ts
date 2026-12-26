/**
 * Calidad de imagen segun lo que el aparato demuestra, nunca segun su modelo: se mide cuanto tarda cada cuadro
 * y se baja un escalon mientras el movimiento no sea fluido. 0 es todo; 4, lo minimo que se mueve sin tirones.
 * 5 (QUIETO) es para el aparato que ni asi puede: los viajes son un corte, nada se mueve solo y la imagen quieta se pinta nitida.
 */
export const QUIETO = 5;
export const ESCALA_PX = [1, 0.8, 0.64, 0.5, 0.4, 0.4];
const ULTIMO = ESCALA_PX.length - 1, CLAVE = 'galaxia-calidad';

const pedida = () => { const q = new URLSearchParams(location.search).get('calidad'); return q === null ? null : Math.max(0, Math.min(ULTIMO, +q || 0)); };
const mediana = (v: number[]) => [...v].sort((a, b) => a - b)[v.length >> 1];

export class Calidad {
  private readonly fija = pedida();
  nivel = this.fija ?? this.leida();
  private pasos: number[] = [];
  private suma = 0;
  private hasta = 0; // antes de este momento no se juzga: se acaba de cambiar o se esta arrancando
  private bienDesde = 0;
  private malas = 0; // tandas seguidas muy lentas ya en el nivel 4
  private piso = 0; // no se vuelve a subir de aqui en un buen rato: ya se vio que no da
  private pisoHasta = 0;
  private antes: { nivel: number; ms: number } | null = null;
  private tope = 26; // ms por cuadro que ya no se sienten fluidos (unos 38 por segundo)

  /** Devuelve true si cambio el nivel. `ms`: lo que tardo este cuadro en llegar tras el anterior. */
  cuadro(ahora: number, ms: number): boolean {
    if (this.fija !== null || ms <= 0 || ms > 1500) return false;
    if (!this.hasta) this.hasta = ahora + 1200;
    if (ahora < this.hasta) return false;
    this.pasos.push(ms); this.suma += ms;
    if (this.pasos.length < 6 || (this.pasos.length < 30 && this.suma < 900)) return false;
    const m = mediana(this.pasos), parejo = this.pasos.filter((x) => Math.abs(x - 33.3) < 3).length > this.pasos.length * 0.85;
    this.pasos = []; this.suma = 0;
    // hay pantallas y ahorros de bateria que entregan 30 por segundo clavados: bajar la calidad ahi no gana nada
    if (parejo && this.antes && Math.abs(this.antes.ms - m) < 2) { this.tope = 37; const n = this.antes.nivel; this.antes = null; return this.poner(n, ahora); }
    this.malas = m > 45 && this.nivel === QUIETO - 1 ? this.malas + 1 : 0;
    if (this.nivel === QUIETO - 1 && this.malas < 2) { if (m > this.tope) { this.antes = null; return false; } }
    else if (m > this.tope && this.nivel < ULTIMO) {
      this.antes = { nivel: this.nivel, ms: m };
      this.piso = this.nivel + 1; this.pisoHasta = ahora + 60000;
      return this.poner(Math.min(this.nivel + (m > 60 ? 2 : 1), this.malas ? QUIETO : QUIETO - 1), ahora);
    }
    this.antes = null;
    if (m > 19 && this.tope < 30) { this.bienDesde = 0; return false; }
    this.bienDesde ||= ahora;
    if (this.nivel > (ahora < this.pisoHasta ? this.piso : 0) && ahora - this.bienDesde > 8000) return this.poner(this.nivel - 1, ahora);
    return false;
  }

  private poner(n: number, ahora: number) {
    n = Math.min(ULTIMO, n); this.hasta = ahora + 500; this.bienDesde = 0;
    if (n === this.nivel) return false;
    this.nivel = n;
    try { localStorage.setItem(CLAVE, String(n)); } catch { /* sin almacenamiento */ }
    return true;
  }
  private leida() { try { return Math.max(0, Math.min(QUIETO - 1, Number(localStorage.getItem(CLAVE)) || 0)); } catch { return 0; } }
}

/** El visitante pidio gastar pocos datos, o su red es tan lenta que da lo mismo. */
export function ahorrarDatos(): boolean {
  const c = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return !!c && (!!c.saveData || /2g/.test(c.effectiveType ?? ''));
}
