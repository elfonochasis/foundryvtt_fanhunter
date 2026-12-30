/** Convierte contenido/ en documentos de Foundry. Lo usan el compilador, las pruebas y las capturas. */
import fs from "node:fs";
import { createHash } from "node:crypto";
import { ACCIDENTES, DIFICULTADES, ESPECIALES, HABILIDADES, ATRIBUTOS, MATERIALES, MODS_COMBATE, TOXINAS } from "../module/config.mjs";
import { ARQUETIPOS, CONAS, SUPERPODERES, TARAS } from "../contenido/rasgos.mjs";
import { ARMADURAS, ARMAS, EQUIPO, MUNICION } from "../contenido/equipo.mjs";
import { LOCUALO, PERSONAJILLOS } from "../contenido/personajillos.mjs";
import { TABLAS } from "../contenido/tablas.mjs";
import { slug } from "./slug.mjs";

const VERSION = "13.351", iconos = new Set(fs.readdirSync(new URL("../assets/iconos", import.meta.url)).map(f => f.replace(".svg", "")));
const id = s => createHash("sha256").update(s).digest("base64").replace(/[^A-Za-z0-9]/g, "").slice(0, 16);
const img = (...n) => `systems/fanhunter/assets/iconos/${n.map(slug).find(x => iconos.has(x)) ?? "equipo"}.svg`;
const doc = (col, d, clave) => { const _id = id(`${col}:${clave}`); return { _id, _key: `!${col}!${_id}`, flags: {}, ownership: { default: 0 }, _stats: { coreVersion: VERSION, systemId: "fanhunter" }, ...d }; };
const p = t => `<p>${t}</p>`;

const objetos = (l, porDefecto) => l.map((o, i) => doc("items", { effects: [], folder: null, sort: (i + 1) * 100, img: img(o.name, o.type === "arma" && o.name === "Desarmado" ? "desarmado" : o.name, porDefecto), ...o }, `${o.type}:${o.name}`));
const todo = [...ARQUETIPOS, ...SUPERPODERES, ...CONAS, ...TARAS, ...ARMAS, ...ARMADURAS, ...MUNICION, ...EQUIPO];
const buscar = (tipo, nombre) => { const o = todo.find(o => o.type === tipo && o.name.toLowerCase() === nombre.toLowerCase()); if (!o) throw new Error(`No existe ${tipo}: ${nombre}`); return structuredClone(o); };

/** «Nombre (detalle) 3; Otro» → [{ nombre, detalle, valor }] */
export const trocear = t => (t ?? "").split(/;(?![^(]*\))/).map(x => x.trim()).filter(Boolean).map(x => { const [, nombre, detalle = "", valor] = x.match(/^([^(]+?)(?:\s*\((.*)\))?(?:\s+(\d+))?$/); return { nombre, detalle, valor: valor === undefined ? null : Number(valor) }; });
const HAB = Object.fromEntries(Object.entries(HABILIDADES).map(([k, h]) => [h.nombre, k]));

function actor(x, type, folder) {
  const clave = `${type}:${x.name}`, atributos = Object.fromEntries(Object.keys(ATRIBUTOS).map((k, i) => [k, x.atributos[i]])), habilidades = {}, especialidades = [], items = [];
  for (const { nombre, detalle, valor } of trocear(x.habilidades)) {
    const k = HAB[nombre];
    if (!k || valor === null) throw new Error(`${x.name}: habilidad ${nombre}`);
    if (HABILIDADES[k].esp) especialidades.push({ id: id(`${clave}:${k}:${detalle}`), hab: k, nombre: detalle, dados: valor, temporal: false }); else habilidades[k] = valor;
  }
  const pon = (o, extra = {}) => { Object.assign(o.system, extra); items.push(o); };
  if (x.arquetipo) pon(buscar("arquetipo", x.arquetipo), { detalle: x.detalle ?? "" });
  for (const t of trocear(x.poderes)) { const o = buscar("superpoder", t.nombre); pon(o, { detalle: t.detalle, dados: t.valor ?? atributos[o.system.atributo] }); }
  for (const t of trocear(x.conas)) pon(buscar("cona", t.nombre), { detalle: t.detalle });
  for (const t of trocear(x.taras)) pon(buscar("tara", t.nombre), { detalle: t.detalle });
  for (const n of x.armas ?? []) pon(buscar("arma", n), { equipada: n === x.armas[0] });
  if (x.armadura) pon(buscar("armadura", x.armadura), { puesta: true });
  for (const [n, unidades] of Object.entries(x.municion ?? {})) pon(buscar("municion", n), { unidades });
  if (x.natural) { const o = buscar("arma", "Arma de mano"); o.name = x.natural; pon(o, { tipo: "natural", precio: 0, disponible: false, pag: 102, descripcion: p("Arma natural: cuenta como arcaica y nunca como ir desarmado. El manual no le da dados de daño propios, así que usa Músculos sin más.") }); }
  if (x.biblia) { const o = buscar("arma", "Arma improvisada"); o.name = "Biblia de combate"; pon(o, { precioTexto: "", disponible: false, pag: x.pag, descripcion: p("Firmada por Jet Li. Contra casi todos es un arma improvisada normal. Contra memomios y no muertos hace 5d de daño divino, a golpes o arrojada: súbele los dados en esta ficha cuando toque.") }); }
  const s = { atributos, habilidades, especialidades, notas: p(x.notas), panoja: x.panoja ?? 0 };
  if (type === "personajillo") Object.assign(s, { estatus: x.estatus, bando: x.bando, cloaquero: !!x.cloaquero, pag: x.pag, detalle: x.arquetipo ? "" : x.detalle ?? "" }); else s.creado = true;
  // Los narizones calculan sus pupas y su potra; los del manual llevan las impresas.
  const max = x.pupas ?? atributos.musculos * 10, potra = x.potra ?? atributos.percepcion + atributos.agallas + atributos.carisma;
  s.pupas = { value: max, base: x.pupas ?? null }; s.potra = { value: potra, base: x.potra ?? null, temporal: 0 };
  const a = doc("actors", { name: x.name, type, img: img(x.name, x.arte ?? x.name, type), system: s, effects: [], folder }, clave);
  a.prototypeToken = { name: x.name, actorLink: type === "narizon", disposition: x.bando === "enemijos" || x.bando === "aventurillas" ? -1 : 1, bar1: { attribute: "pupas" }, bar2: { attribute: type === "narizon" ? "potra" : null }, displayBars: 20, displayName: 20, texture: { src: a.img } };
  a.items = items.map((o, i) => { const _id = id(`${clave}:${i}:${o.name}`); return { _id, _key: `!actors.items!${a._id}.${_id}`, effects: [], flags: {}, sort: i * 100, img: img(o.name, { superpoder: "superpoder", cona: "cona", tara: "tara" }[o.type] ?? o.type), ...o }; });
  return a;
}
const carpetas = (l, tipo) => l.map(([name, color, padre], i) => doc("folders", { name, type: tipo, color, sorting: "m", sort: (i + 1) * 1000, folder: padre ? id(`folders:${padre}`) : null, description: "" }, name));

const vehiculo = o => doc("actors", {
  name: o.name, type: "vehiculo", img: img(o.name), effects: [], items: [], folder: null, prototypeToken: { name: o.name, actorLink: false, disposition: 0, bar1: { attribute: "pupas" }, displayBars: 20, displayName: 20, texture: { src: img(o.name) } },
  // Solo el coche estándar tiene protección y pupas en el manual (103).
  system: { descripcion: o.system.descripcion + (o.name === "Cochazo" ? "" : p("El manual no le da protección ni pupas: calcúlalas a ojo según el material (pág. 103).")), precio: o.system.precio, velocidad: o.system.velocidad, conductor: "", ...(o.name === "Cochazo" ? { proteccion: 25, pupas: { value: 50, max: 50 } } : { proteccion: 0, pupas: { value: 0, max: 0 } }) }
}, `vehiculo:${o.name}`);

const tabla = t => {
  const d = doc("tables", { name: t.name, img: img("tabla"), description: p(`${t.descripcion} Manual, pág. ${t.pag}.`), formula: t.formula, replacement: true, displayRoll: true, folder: null, sort: 0 }, t.name);
  d.results = t.filas.map((f, i) => { const _id = id(`${t.name}:${i}`); return { _id, _key: `!tables.results!${d._id}.${_id}`, type: "text", name: "", description: f.texto, img: img("tabla"), weight: f.rango[1] - f.rango[0] + 1, range: f.rango, drawn: false, flags: {} }; });
  return d;
};

/* ---------- Pantalla del Animador ---------- */

const T = (cabeza, filas) => `<table><thead><tr>${cabeza.map(c => `<th>${c}</th>`).join("")}</tr></thead><tbody>${filas.map(f => `<tr>${f.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
const L = l => `<ul>${l.map(x => `<li>${x}</li>`).join("")}</ul>`, H = (t, pag) => `<h3>${t} <small>(pág. ${pag})</small></h3>`, d = n => (n > 0 ? `+${n}d` : `−${-n}d`);
const PANTALLA = [
  ["Chequeos", H("Dificultades", "74") + T(["Dificultad", "Número"], [...Object.entries(DIFICULTADES).map(([n, t]) => [t, n]), ["Lo siguiente", "Más de 30"]])
    + H("Lo básico", "71-81") + L(["Tira tantos dados como tengas en el atributo o la habilidad, súmalos y llega a la dificultad.", "Cada 6 se repite y se suma.", "Al dividir se redondea siempre hacia abajo.", "Crítico: el doble o más de la dificultad. Pifia: menos de la mitad. Los mindundis no sacan críticos.", "Competición: gana el total más alto; si hay empate arriba, no gana nadie.", "Trabajar en peña: quien ayuda aporta la mitad de sus dados."])
    + H("Potra", "76-77") + L(["1 punto añade 1d a una tirada propia ya hecha, tantas veces como te quede potra.", "Vuelve entera al acabar la aventura, o por 5 peequis."])
    + H("Habilidades", "37-43") + T(["Atributo", "Habilidades"], Object.entries(ATRIBUTOS).map(([k, n]) => [n, Object.values(HABILIDADES).filter(h => h.atributo === k).map(h => `${h.nombre} (${h.pag})`).join(", ")]))],
  ["Tortas", H("El asalto", "83-85") + L(["Se actúa de más a menos Reflejos. En los empates, antes los narizones.", "Una acción, un movimiento y las acciones gratuitas que admita el Animador.", "Emboscador: actúa con Reflejos 10d el primer asalto. Emboscado: chequeo Chungo de Alerta para poder actuar."])
    + H("Impactar", "86-94") + T(["Ataque", "Se tira", "Dificultad"], [["Cuerpo a cuerpo", "Hostias", "Parada: Reflejos × 4"], ["Disparo a bocajarro", "Tiros", "5"], ["Disparo a alcance corto, largo o extremo", "Tiros", "10, 15 o 20"], ["Arrojar algo", "Lanzar", "Según el alcance"], ["Arma pesada de verdad", "Artillería", "Según el alcance"]])
    + L(["Defensa: gastas tu siguiente acción y tienes que igualar o superar el total del ataque.", "Centrarse en defenderse: gastas la acción y te defiendes de todo hasta tu próximo turno.", "Apuntar: +1d para impactar y al daño por asalto, hasta dos.", "Maestría y Precisión: un ataque extra con esa arma por asalto."])
    + H("Suman y restan", "91") + T(["Situación", "Dados"], Object.values(MODS_COMBATE).map(([n, x]) => [n, d(x)]))
    + H("Protección", "101-102") + L(["La armadura arcaica (A) protege entera contra armas arcaicas, la moderna (M) contra las de fuego y la mixta (X) contra todo. Si no coincide, la mitad.", "Contra alguien desarmado protegen siempre enteras."]) + T(["Protección", "Cobertura"], Object.entries(MATERIALES).map(([n, t]) => [`${n}X`, t]))],
  ["Pupas y curas", H("Estados", "98-100") + L(["Pupas: Músculos × 10.", "Machacado con 0 o menos: chequeo Normal de Músculos cada asalto para no caer inconsciente, con −1d por cada 10 pupas en negativo.", "Muerto al pasar del total de pupas en negativo."])
    + H("Curarse", "106-107") + T(["Método", "Herido", "Machacado"], [["Primeros auxilios, una vez al día", "Matasanos Normal: 2d", "Matasanos Chungo: 2d, la mitad"], ["Un día de reposo", "2d", "1"], ["Un día con médicos", "2d × 2", "2"], ["Un día sin reposo", "2d, la mitad", "0"]])
    + H("Canguelo", "108-109") + p("Chequeo de Agallas. Si falla:") + T(["Falla por", "Queda"], [["1 a 5", "Acarajotado: pierde la siguiente acción y no puede defenderse"], ["6 a 10", "Escagarrinado: 1d asaltos sin hacer nada"], ["11 a 15", "Histérico: huye como sea"], ["Más de 15", "Catatónico 1d días, y al volver gana una tara"]])],
  ["Maneras de palmarla", H("Accidentes", "103") + T(["Qué", "Daño"], ACCIDENTES) + H("Caídas", "105") + L(["Hasta 20 metros: 1d por cada 2 metros. Cabriolas Normal quita 1d, y Chunga, 2d.", "Hasta 30 metros, 50 de daño directo. Hasta 50, 100. Desde ahí, 200.", "Si algo amortigua el golpe, la mitad."])
    + H("Fuego, asfixia y clima", "103-105") + L(["En llamas: 5 de daño directo por asalto. Se apaga con Cabriolas Chunga.", "Sin respirar se aguantan 5 asaltos por punto de Músculos o Atletismo. Después, 2d de daño por asalto.", "Frío o calor extremos: chequeo de Músculos cada cuatro horas o 2d de daño."])
    + H("Toxinas", "106") + T(["Toxina", "Transmisión", "Incubación", "Potencia", "Efecto", "Daño directo"], Object.entries(TOXINAS).map(([n, t]) => [n, ...t.map((x, i) => (i === 2 ? DIFICULTADES[x] : x || "–"))]))],
  ["Peequis y equipo", H("En qué se gastan", "112-113") + T(["Mejora", "Peequis"], [["Habilidad a 1d", "10"], ["Habilidad a más de 1d", "5 × el valor nuevo"], ["Atributo", "10 × el valor nuevo"], ["Superpoder, 1d más", "10 × su coste"], ["Superpoder nuevo", "20 × su coste, si traga el Animador"], ["Recuperar toda la potra", "5"]])
    + L(["Se reparten de 1 a 3 por sesión.", "Subir una habilidad por encima de su atributo pide un chequeo Chungo de ese atributo; si falla, los peequis se pierden."])
    + H("Munición especial", "125") + L(["Kabum: +1d de daño, al doble de precio.", "Perforante: ignora 6 puntos de protección, al doble de precio.", "Perforante-kabum: ambas cosas, a cinco veces el precio."])
    + H("Carga", "119") + p("Hasta (Músculos + Atletismo) × 10 kilos. Cargado, −1d. Doblao, −2d.")
    + H("Reglas especiales", "132-133") + T(["Regla", "Qué hace"], Object.values(ESPECIALES).map(e => [e.valor ? `${e.nombre} X` : e.nombre, e.ayuda]))]
];
const pantalla = () => {
  const j = doc("journal", { name: "Pantalla del Animador", folder: null, sort: 0, ownership: { default: 2 } }, "pantalla");
  j.pages = PANTALLA.map(([name, content], i) => { const _id = id(`pantalla:${name}`); return { _id, _key: `!journal.pages!${j._id}.${_id}`, name, type: "text", title: { show: true, level: 1 }, text: { format: 1, content }, sort: (i + 1) * 1000, ownership: { default: -1 }, flags: {}, system: {}, src: null }; });
  return j;
};

export function compendios() {
  const F = [["Hamijos", "#35a9ae"], ["Enemijos", "#c02318"], ["Fanhunters", "#c02318", "Enemijos"], ["Macutes", "#c02318", "Enemijos"], ["Mutazoides", "#c02318", "Enemijos"], ["Aventurillas", "#eda81e"]];
  const E = [["Armas", "#c02318"], ["Armaduras", "#6d8099"], ["Munición", "#eda81e"], ["Equipo", "#569638"], ["Vehículos", "#35a9ae"]];
  const en = (l, f) => l.map(o => ({ ...o, folder: id(`folders:${f}`) }));
  return {
    narizones: [actor(LOCUALO, "narizon", null)],
    personajillos: [...carpetas(F, "Actor"), ...PERSONAJILLOS.map(x => actor(x, "personajillo", id(`folders:${x.carpeta ?? { hamijos: "Hamijos", enemijos: "Enemijos", aventurillas: "Aventurillas" }[x.bando]}`)))],
    vehiculos: EQUIPO.filter(o => o.system.categoria === "vehiculo").map(vehiculo),
    arquetipos: objetos(ARQUETIPOS, "arquetipo"), superpoderes: objetos(SUPERPODERES, "superpoder"), conas: objetos(CONAS, "cona"), taras: objetos(TARAS, "tara"),
    equipo: [...carpetas(E, "Item"), ...en(objetos(ARMAS, "arma-de-mano"), "Armas"), ...en(objetos(ARMADURAS, "chaleco-antibalas"), "Armaduras"), ...en(objetos(MUNICION, "municion"), "Munición"), ...en(objetos(EQUIPO.filter(o => o.system.categoria !== "vehiculo"), "equipo"), "Equipo"), ...en(objetos(EQUIPO.filter(o => o.system.categoria === "vehiculo"), "vehiculo"), "Vehículos")],
    tablas: TABLAS.map(tabla), reglas: [pantalla()]
  };
}
