// Mil visitantes que solo tocan «Llévame con alguien nuevo» hasta conocerlos a todos, y mil que siguen lo que se sugiere al terminar un poema.
// Uso: node herramientas/descubrir.mjs [visitantes]
import { readFileSync } from 'node:fs';
import { alLlegar, siguiente, alTerminar, MOTIVOS } from '../src/app/conocer.ts';

const g = JSON.parse(readFileSync(new URL('../public/datos/galaxia.json', import.meta.url), 'utf8')), A = g.autores, P = g.poemas, N = Number(process.argv[2] ?? 1000);
const azarCon = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647), pct = (x) => (x * 100).toFixed(1) + ' %';
const REG = { af: 'África', oc: 'Oceanía', as: 'Asia', am: 'América', eu: 'Europa' };
let repetidos = 0, mismaLengua = 0, mismaRegion = 0, pasos = 0, incompletos = 0;
const diez = {}, poco = { diez: 0, todos: 0 }, primeros = new Map(), enDiez = new Map();
const suma = (m, k) => m.set(k, (m.get(k) ?? 0) + 1);
for (let v = 0; v < N; v++) {
  const azar = azarCon(1000 + v * 7919), vistos = [];
  let previo = null;
  for (let k = 0; k < A.length; k++) {
    const a = siguiente(A, vistos, previo, azar);
    if (vistos.includes(a.id)) repetidos++;
    if (previo) { pasos++; mismaLengua += +(a.idioma === previo.idioma); mismaRegion += +(a.g === previo.g); }
    if (k === 0) suma(primeros, a.id);
    if (k < 10) { diez[a.g] = (diez[a.g] ?? 0) + 1; poco.diez += a.p ?? 0; suma(enDiez, a.id); }
    vistos.push(a.id); previo = a;
  }
  if (new Set(vistos).size !== A.length) incompletos++;
}
console.log(`${N} visitantes, ${A.length} autores cada uno, solo con «Llévame con alguien nuevo»`);
console.log(`repetidos antes de agotar: ${repetidos}; visitantes que no conocieron a todos: ${incompletos}`);
console.log(`dos seguidos de la misma lengua: ${mismaLengua} de ${pasos} (${pct(mismaLengua / pasos)}); de la misma región: ${mismaRegion} (${pct(mismaRegion / pasos)})`);
console.log('región de los diez primeros:', Object.entries(REG).map(([r, n]) => `${n} ${pct((diez[r] ?? 0) / N / 10)} (en el catálogo ${pct(A.filter((a) => a.g === r).length / A.length)})`).join(', '));
console.log(`poco conocidos entre los diez primeros: ${pct(poco.diez / N / 10)} (en el catálogo ${pct(A.filter((a) => a.p).length / A.length)})`);
const top = (m, d) => [...m].sort((x, y) => y[1] - x[1]).slice(0, 3).map(([id, n]) => `${A.find((a) => a.id === id).nombre} ${pct(n / d)}`).join(', ');
console.log(`autores distintos que alguien conoció primero: ${primeros.size}; los más frecuentes: ${top(primeros, N)}`);
console.log(`autores distintos entre los diez primeros: ${enDiez.size}; los más frecuentes: ${top(enDiez, N)}`);

// junto a quien se abre la galaxia en la primera visita
const llega = new Map(), deRegion = {};
for (let v = 0; v < N; v++) { const a = alLlegar(A, [], azarCon(77 + v * 65537)); suma(llega, a.id); deRegion[a.g] = (deRegion[a.g] ?? 0) + 1; }
console.log(`al llegar: ${llega.size} autores distintos, todos poco conocidos; ${Object.entries(REG).map(([r, n]) => `${n} ${pct((deRegion[r] ?? 0) / N)}`).join(', ')}`);

// al terminar un poema, diez veces seguidas
let con = 0, total = 0, repite = 0, iguales = 0; const ejemplos = [];
for (let v = 0; v < N; v++) {
  const azar = azarCon(5000 + v * 104729);
  let p = P[Math.floor(azar() * P.length)], a = A.find((x) => x.id === p.a); const vistos = [a.id];
  for (let k = 0; k < 10; k++) {
    const s = alTerminar(p, A, P, vistos, a, azar);
    total++; con += +(s.motivo !== null); repite += +vistos.includes(s.autor.id); iguales += +(s.autor.idioma === a.idioma || s.autor.g === a.g);
    if (v < 4 && s.motivo !== null && ejemplos.length < 4) ejemplos.push(`  «${p.t}» (${a.nombre}) -> ${s.autor.nombre}, «${s.poema.t}»: ${MOTIVOS[s.motivo][0]}`);
    p = s.poema; a = s.autor; vistos.push(a.id);
  }
}
console.log(`al terminar un poema (${total} veces): con razón ${pct(con / total)}, al azar ${pct(1 - con / total)}; repetidos ${repite}; misma lengua o región ${iguales}`);
console.log(ejemplos.join('\n'));
process.exit(repetidos || incompletos || repite ? 1 : 0);
