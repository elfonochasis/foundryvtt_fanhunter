/** Las cuentas del manual, sin Foundry: se prueban solas en tests/reglas.test.mjs. */
import { HABILIDADES, FISICOS } from "./config.mjs";
import { t as tr } from "./i18n.mjs";

export const mitad = n => Math.floor(n / 2); // La regla del redondeo (71): siempre hacia abajo.

/** Crítico: el doble o más de la dificultad. Pifia: no llegar ni a la mitad (80). */
export function resultado(total, dificultad) {
  const exito = total >= dificultad;
  return { exito, critico: exito && total >= dificultad * 2, pifia: !exito && total * 2 < dificultad };
}

/** Competición (73, 81): gana el total más alto; si empatan arriba no gana nadie. */
export function clasificar(participantes, dificultad = 0) {
  const t = participantes.map(p => p.total), max = Math.max(...t), min = Math.min(...t);
  const primeros = t.filter(x => x === max).length, ultimos = t.filter(x => x === min).length;
  const otros = i => t.filter((_, j) => j !== i);
  const r = t.map((x, i) => ({
    gana: t.length > 1 && x === max && primeros === 1 && x >= dificultad,
    critico: t.length > 1 && x === max && primeros === 1 && otros(i).every(y => x > y * 2),
    pifia: t.length > 1 && x === min && ultimos === 1 && otros(i).every(y => y >= x * 2)
  }));
  // Entre dos no se aplican a la vez el crítico de uno y la pifia del otro.
  if (t.length === 2 && r.some(x => x.critico)) for (const x of r) x.pifia = false;
  return r;
}

/** Banda de alcance (88): a cada una le toca su dificultad. */
export function alcance(distancia, bandas) {
  const [corto, largo, extremo] = bandas;
  if (corto && distancia <= corto) return { banda: "corto", dificultad: 10 };
  if (largo && distancia <= largo) return { banda: "largo", dificultad: 15 };
  if (extremo && distancia <= extremo) return { banda: "extremo", dificultad: 20 };
  return { banda: "imposible", dificultad: null };
}
/** Alcances para lanzar cualquier cosa (89). */
export const alcanceLanzar = (musculos, lanzar) => { const c = musculos + lanzar; return [c, c * 2, c * 4]; };

/**
 * Protección que queda contra un ataque (101, 125, 132, 133). `piezas`: [{valor, categoria: A|M|X}].
 * Primero se divide si la categoría no coincide y luego se restan los puntos que ignora el arma.
 */
export function proteccion(piezas, { categoria = "arcaica", desarmado = false, incendiaria = false, ignora = 0 } = {}) {
  const suma = piezas.reduce((s, p) => {
    if (p.categoria === "X" || desarmado) return s + p.valor;
    if (incendiaria) return s;
    const casa = (p.categoria === "A" && categoria === "arcaica") || (p.categoria === "M" && categoria === "moderna");
    return s + (casa ? p.valor : mitad(p.valor));
  }, 0);
  return Math.max(0, suma - ignora);
}

export const estadoPupas = (pupas, max) => (pupas < -max ? "muerto" : pupas <= 0 ? "machacado" : pupas < max ? "herido" : "sano");
/** Dados que resta estar en pupas negativas al chequeo de Músculos: 1 por cada 10 (99). */
export const penaMachacado = pupas => (pupas < 0 ? Math.floor(-pupas / 10) : 0);

/** Estado de chaladura según por cuánto se falla el chequeo de canguelo (109). */
export const chaladura = fallo => (fallo <= 0 ? "" : fallo <= 5 ? "acarajotado" : fallo <= 10 ? "escagarrinado" : fallo <= 15 ? "histerico" : "catatonico");

/** Caídas (105): dados de daño o daño directo según los metros. */
export function caida(metros) {
  if (metros < 1) return { dados: 0, directo: 0 };
  if (metros <= 20) return { dados: mitad(metros), directo: 0 };
  return { dados: 0, directo: metros <= 30 ? 50 : metros <= 50 ? 100 : 200 };
}

/** Gasto de peequis (112-113). */
export const PEEQUIS = {
  habilidad: nuevo => (nuevo <= 1 ? 10 : nuevo * 5), atributo: nuevo => nuevo * 10,
  poder: coste => coste * 10, poderNuevo: coste => coste * 20, potra: 5
};

/** Capacidad de carga en kilos (119). */
export const cargaMaxima = (musculos, atletismo) => (musculos + atletismo) * 10;

export const pupasMax = (musculos, duros = 0, debiluchos = 0) => {
  if (duros && debiluchos) return musculos * 10; // Se anulan (59, 67).
  if (!debiluchos) return musculos * 10 + duros * 20;
  let p = musculos * 10;
  for (let i = 0; i < debiluchos; i++) p = p > 10 ? p - 10 : Math.min(p, 5);
  return p;
};

/** Punto en metros donde cae un disparo desviado (91), visto desde el tirador. */
export function puntoDesviado(origen, blanco, dado, metros) {
  const dx = blanco.x - origen.x, dy = blanco.y - origen.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
  const [a, l] = dado === 1 ? [-Math.min(metros, d), 0] : dado <= 3 ? [0, metros] : dado <= 5 ? [0, -metros] : [metros, 0];
  return { x: blanco.x + ux * a - uy * l, y: blanco.y + uy * a + ux * l }; // El eje y baja: +90° es la derecha del tirador.
}
export const enExplosion = (p, centro, radio) => Math.hypot(p.x - centro.x, p.y - centro.y) <= radio;
export function enChorrazo(p, a, b, ancho) {
  const vx = b.x - a.x, vy = b.y - a.y, l2 = vx * vx + vy * vy || 1;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / l2));
  return Math.hypot(p.x - a.x - t * vx, p.y - a.y - t * vy) <= ancho / 2;
}

/* ---------- Creación de narizones (15-34) ---------- */

const dados = n => `${n} ${n === 1 ? "dado" : "dados"}`, puntos = n => `${n} ${n === 1 ? "punto" : "puntos"}`, quedan = n => tr("fanhunter.UI.TePN", { p: n === 1 ? tr("fanhunter.UI.Queda") : tr("fanhunter.UI.Quedan2"), n: dados(n) });

/**
 * Revisa una creación a medias y devuelve las cuentas y lo que falta.
 * e = { atributos, habilidades: {clave: dados}, especialidades: [{hab, nombre, dados}], arquetipo: {obligatorios, minimo, total, libresPoder, maximo, puntosPoder} | null,
 *       poderes: [{coste, regalo}], conas: [{clave, regalo}], taras: [{clave}], superatributos: [atributo] }
 */
export function revisarCreacion(e) {
  const faltas = [], a = e.arquetipo, veces = k => e.conas.filter(c => c.clave === k).length;
  const suma = Object.values(e.atributos).reduce((s, n) => s + n, 0);
  if (suma !== 20) faltas.push(suma < 20 ? tr("fanhunter.UI.SumaDeAtributos", { suma: quedan(20 - suma) }) : tr("fanhunter.UI.TeHasPasadoEnPDe", { p: dados(suma - 20) }));
  const atributos = { ...e.atributos };
  for (const k of e.superatributos) atributos[k]++;
  const superatributo = veces("superatributo");
  if (superatributo !== e.superatributos.length) faltas.push(tr("fanhunter.UI.EligeElAtributoDeCadaSuperatributo"));

  const innatas = Object.fromEntries(Object.entries(HABILIDADES).filter(([, h]) => h.in).map(([k, h]) => [k, mitad(atributos[h.atributo])]));
  const filas = [
    ...Object.entries(e.habilidades).filter(([k]) => HABILIDADES[k] && !HABILIDADES[k].esp).map(([k, n]) => ({ hab: k, nombre: HABILIDADES[k].nombre, dados: n, total: n + (innatas[k] ?? 0) })),
    ...e.especialidades.map(x => ({ hab: x.hab, nombre: `${HABILIDADES[x.hab].nombre} (${x.nombre || tr("fanhunter.UI.SinEspecificar")})`, dados: x.dados, total: x.dados }))
  ].filter(f => f.dados > 0);
  const gastados = filas.reduce((s, f) => s + f.dados, 0);
  const perro = veces("perro-viejo") * 3, maximo = a?.maximo ?? 4;
  // Lo que pasa del tope del arquetipo solo puede venir de Perro viejo, y nunca los 3 puntos en la misma (62).
  let exceso = 0;
  for (const f of filas) {
    const x = Math.max(0, f.total - maximo);
    exceso += x;
    if (x > veces("perro-viejo") * 2) faltas.push(tr("fanhunter.UI.NombreNoPuedePasarDeP", { nombre: f.nombre, p: maximo + veces("perro-viejo") * 2 }));
  }
  if (exceso > perro) faltas.push(tr("fanhunter.UI.NingunaHabilidadPuedePasarDeMaximo", { maximo }));
  if (e.especialidades.some(x => x.dados > 0 && !x.nombre.trim())) faltas.push(tr("fanhunter.UI.PonNombreALasEspecialidades"));

  const poder = e.poderes.filter(p => !p.regalo).reduce((s, p) => s + p.coste, 0);
  const bolsa = (a?.puntosPoder ?? 0) + veces("superpoderes-adicionales") * 4;
  const deLibres = Math.max(0, poder - bolsa);
  const total = (a?.total ?? 0) + perro, enObligatorias = filas.filter(f => a?.obligatorios.includes(f.hab)).reduce((s, f) => s + f.dados, 0);
  if (!a) faltas.push(tr("fanhunter.UI.EligeUnArquetipo"));
  else {
    if (deLibres > a.libresPoder) faltas.push(a.libresPoder ? tr("fanhunter.UI.SoloPuedesPasarLibrespoderDadosA", { libresPoder: a.libresPoder, libresPoder2: puntos(deLibres - a.libresPoder) }) : tr("fanhunter.UI.TePasasEnDelibresDeSuperpoderes", { deLibres: puntos(deLibres) }));
    if (a.puntosPoder && poder < a.puntosPoder) faltas.push(tr("fanhunter.UI.TienesQueGastarPuntospoderPuntosDe", { puntosPoder: a.puntosPoder, poder: a.puntosPoder - poder }));
    if (enObligatorias < a.minimo) faltas.push(tr("fanhunter.UI.AlMenosMinimoDadosVanA", { minimo: a.minimo, enObligatorias: a.minimo - enObligatorias }));
    const resto = total - gastados - deLibres;
    if (resto) faltas.push(resto > 0 ? tr("fanhunter.UI.RestoDeHabilidad", { resto: quedan(resto) }) : tr("fanhunter.UI.TeHasPasadoEnRestoDe", { resto: dados(-resto) }));
  }
  const conas = e.conas.filter(c => !c.regalo).length, taras = e.taras.length;
  if (conas > 3) faltas.push(tr("fanhunter.UI.ComoMuchoTresConas"));
  if (taras > 2) faltas.push(tr("fanhunter.UI.ComoMuchoDosTaras"));
  if (taras < conas - 1) faltas.push(tr("fanhunter.UI.CadaConaAPartirDeLa", { p: conas - 1 - taras > 1 ? "n" : "", taras: conas - 1 - taras }));
  if (veces("duro-de-pelar") && e.taras.some(t => t.clave === "debilucho")) faltas.push(tr("fanhunter.UI.DuroDePelarYDebiluchoSon"));
  return { faltas, suma, atributos, innatas, gastados, total, enObligatorias, deLibres, poder, bolsa, conas, taras };
}

/** Penalizador por llevar armadura sin ser ágil (102, 133): afecta a lo físico. */
export const estorbaArmadura = (engorro, reflejos, cabriolas) => Math.max(reflejos, cabriolas) < (engorro ? 4 : 3);
export const esFisica = (clase, clave) => FISICOS.includes(clase === "atributo" ? clave : clase === "habilidad" ? HABILIDADES[clave]?.atributo : "");
