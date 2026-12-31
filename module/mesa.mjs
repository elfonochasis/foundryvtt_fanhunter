/** La mesa: sesiones, aventuras, peequis, curas, peligros, tienda y el panel del Animador. */
import { ACCIDENTES, ATRIBUTOS, DIFICULTADES, HABILIDADES, ID, MUNICIONES, RUTA, TOXINAS } from "./config.mjs";
import { PEEQUIS, caida, cargaMaxima, mitad } from "./reglas.mjs";
import { njs, miNarizon } from "./documentos.mjs";
import { canguelo, chequeo, rutaEspecialidad } from "./chequeo.mjs";
import { danoSuelto } from "./ataque.mjs";
import { avisar, boton, confirmar, crearTarjeta, dialogo, esc, mostrarDados, nota, pedir, pintar, tirarDados, unaVezCada } from "./tarjetas.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;
const ajuste = k => game.settings.get(ID, k);
const campo = (rotulo, control) => `<label class="fh-campo"><span>${rotulo}</span>${control}</label>`;
const lista = (nombre, o, sel) => `<select name="${nombre}">${Object.entries(o).map(([k, t]) => `<option value="${esc(k)}"${k === String(sel) ? " selected" : ""}>${esc(t)}</option>`).join("")}</select>`;
const dificultades = sel => lista("dificultad", Object.fromEntries(Object.entries(DIFICULTADES).map(([n, t]) => [n, `${t} (${n})`])), sel);
const leer = (b, ...n) => Object.fromEntries(n.map(k => [k, b.form.elements[k]?.type === "checkbox" ? b.form.elements[k].checked : b.form.elements[k]?.value ?? ""]));
export const soloDJ = fn => async (...a) => { if (!game.user.isGM) return avisar("Eso lo hace el Animador."); return fn(...a); };
/** Tokens seleccionados o, si no hay, los narizones de la partida. */
const elegidos = () => { const t = (canvas?.tokens?.controlled ?? []).filter(t => t.actor); return t.length ? t : njs(); };
const actores = () => elegidos().map(t => t.actor ?? t).filter(a => a.esPersonaje);

/* ---------- Sesiones y aventuras ---------- */

async function reponer(a, periodo) {
  const casa = p => p && (p === periodo || (periodo === "aventura" && p === "sesion")), items = [];
  for (const i of a.items) {
    if (i.system.usado && casa(i.system.periodo)) items.push({ _id: i.id, "system.usado": false });
    if (i.system.regla?.usado && casa(i.system.regla.periodo)) items.push({ _id: i.id, "system.regla.usado": false });
  }
  if (items.length) await a.updateEmbeddedDocuments("Item", items);
}
/** Coña temporal de Batallitas y Culturilla de Enciclopedia viviente: duran una sesión. */
export const nuevaSesion = soloDJ(async () => {
  const cosas = [];
  for (const a of njs()) {
    await reponer(a, "sesion");
    const viejas = a.items.filter(i => i.system.temporal).map(i => i.id);
    if (viejas.length) await a.deleteEmbeddedDocuments("Item", viejas);
    const e = a.system.toObject().especialidades;
    if (e.some(x => x.temporal)) await a.update({ "system.especialidades": e.filter(x => !x.temporal) });
    if (a.arquetipo?.system.clave === "mercenario") cosas.push(`${a.name} puede elegir su Batallita desde la ficha.`);
  }
  await nota("Nueva sesión", "Se reponen las reglas especiales y coñas de una vez por sesión.", { lista: cosas });
});
export const finAventura = soloDJ(async () => {
  if (!await confirmar("Fin de la aventura", "Los narizones recuperan toda la potra y se repone todo lo que solo se puede usar una vez por aventura.")) return;
  for (const a of njs()) {
    await reponer(a, "aventura");
    const extra = ajuste("talentoPotra") ? mitad(a.system.especialidades.filter(e => e.hab === "talento").reduce((s, e) => s + e.dados, 0)) : 0;
    await a.update({ "system.potra.value": a.system.potra.max + extra });
  }
  await nota("Fin de la aventura", "Toda la potra gastada vuelve a su sitio.");
});
export const nuevoDia = soloDJ(async () => {
  for (const a of njs()) {
    await a.update({ "system.auxilios": false });
    const p = a.items.filter(i => i.type === "superpoder" && i.system.gastados).map(i => ({ _id: i.id, "system.gastados": 0 }));
    if (p.length) await a.updateEmbeddedDocuments("Item", p);
  }
  await nota("Nuevo día", "Se pueden volver a recibir primeros auxilios. Curación recupera sus dados si se ha descansado 6 horas.");
});
export const finEscena = soloDJ(async () => {
  for (const a of njs()) { const e = a.de("efecto").filter(i => i.system.escena).map(i => i.id); if (e.length) await a.deleteEmbeddedDocuments("Item", e); await a.poner("cables", false); }
  await nota("Fin de la escena", "Se acaban los efectos que duraban hasta el final de la escena.");
});

export const darPeequis = soloDJ(async () => {
  const l = njs();
  if (!l.length) return avisar("No hay ningún narizón en la partida.");
  const r = await dialogo("Repartir peequis", `<p>Entre 1 y 3 por sesión: 1 o 2 si hubo mucha acción, 2 o 3 si mandaron la deducción y el roleo.</p>${l.map(a => campo(esc(a.name), `<input type="number" name="${a.id}" value="2" min="0" max="20">`)).join("")}`,
    [boton("ok", "Repartir", "fa-gift", (_e, b) => l.map(a => [a, Math.max(0, Number(b.form.elements[a.id].value) || 0)]), { default: true })]);
  if (!r) return;
  for (const [a, n] of r) if (n) await a.update({ "system.peequis.value": a.system.peequis.value + n, "system.peequis.total": a.system.peequis.total + n });
  await nota("Peequis", "", { lista: r.filter(([, n]) => n).map(([a, n]) => `${a.name}: +${n}`) });
});
export const darPotra = soloDJ(async () => {
  const l = njs(), r = await dialogo("Devolver potra", `<p>Por roleo virguero, por una idea estrambótica o porque se acerca una escena peliaguda.</p>${l.map(a => campo(`${esc(a.name)} (${a.system.potra.value} de ${a.system.potra.max})`, `<input type="number" name="${a.id}" value="0" min="0" max="50">`)).join("")}`,
    [boton("ok", "Devolver", "fa-clover", (_e, b) => l.map(a => [a, Number(b.form.elements[a.id].value) || 0]), { default: true })]);
  if (!r) return;
  for (const [a, n] of r) if (n) await a.update({ "system.potra.value": Math.min(a.system.potra.max, a.system.potra.value + n) });
  const dado = r.filter(([, n]) => n);
  if (dado.length) await nota("Potra", "", { lista: dado.map(([a, n]) => `${a.name}: +${n}`) });
});

/* ---------- Peticiones de chequeo y peligros ---------- */

export const pedirChequeo = soloDJ(async () => {
  const grupos = Object.entries(ATRIBUTOS).map(([k, n]) => `<optgroup label="${n}"><option value="atributo:${k}">${n}</option>${Object.entries(HABILIDADES).filter(([, h]) => h.atributo === k && !h.esp).map(([h, x]) => `<option value="habilidad:${h}">${x.nombre}</option>`).join("")}</optgroup>`).join("");
  const r = await dialogo("Pedir un chequeo", `${campo("Qué se tira", `<select name="prueba"><option value="canguelo">Canguelo</option>${grupos}</select>`)}${campo("Dificultad", dificultades(10))}${campo("Motivo", '<input type="text" name="motivo" placeholder="Qué está pasando">')}`,
    [boton("ok", "Pedir a la mesa", "fa-bullhorn", (_e, b) => leer(b, "prueba", "dificultad", "motivo"), { default: true })]);
  if (!r) return;
  const [c, k] = r.prueba.split(":");
  return crearTarjeta("peticion", { ...r, dificultad: Number(r.dificultad), nivel: DIFICULTADES[r.dificultad], nombre: r.prueba === "canguelo" ? "Canguelo" : c === "atributo" ? ATRIBUTOS[k] : HABILIDADES[k].nombre }, { alias: "El Animador" });
});

export const peligro = soloDJ(async () => {
  const l = elegidos();
  if (!l.length) return avisar("Selecciona los tokens que sufren el peligro.");
  const r = await dialogo("Maneras de palmarla", `<p>Afecta a: ${l.map(t => esc(t.name)).join(", ")}.</p>
    ${campo("Qué pasa", lista("tipo", { caida: "Caída", accidente: "Atropello o accidente", fuego: "Fuego", ahogo: "Ahogarse", clima: "Frío o calor extremos", toxina: "Toxina", plastico: "Explosivo plástico", otro: "Otro daño" }))}
    <div data-t="caida">${campo("Metros", '<input type="number" name="metros" value="6" min="1">')}<label class="fh-check"><input type="checkbox" name="amortigua"><span>Algo amortigua el golpe: mitad de daño</span></label></div>
    <div data-t="accidente">${campo("Accidente", lista("accidente", Object.fromEntries(ACCIDENTES.map(([n, d], i) => [i, `${n}: ${d}`]))))}${campo("Daño que le pones", '<input type="text" name="dacc" placeholder="4d, o 80 para daño directo">')}</div>
    <div data-t="fuego">${campo("Intensidad", lista("fuego", { 5: "Antorcha: 5", 10: "La peluca en llamas: 10", 15: "Incendio: 15", 20: "Incendio descontrolado: 20" }))}<label class="fh-check"><input type="checkbox" name="arde"><span>Se le pega fuego</span></label></div>
    <div data-t="clima">${campo("Dificultad", lista("clima", { 15: "Chunga (15)", 20: "Chunguísima (20)", 30: "Absurda (30)" }))}<label class="fh-check"><input type="checkbox" name="malEquipado"><span>Mal pertrechado: −1d</span></label></div>
    <div data-t="toxina">${campo("Toxina", lista("toxina", Object.fromEntries(Object.entries(TOXINAS).map(([n, t]) => [n, `${n} (${t[0].toLowerCase()}, ${DIFICULTADES[t[2]].toLowerCase()})`]))))}</div>
    <div data-t="plastico">${campo("Kilos", '<input type="number" name="kilos" value="1" min="1">')}${campo("Ajuste", lista("ajuste", { 1: "Normal", 2: "Doble", 0.5: "Mitad" }))}</div>
    <div data-t="otro">${campo("Daño", '<input type="text" name="otro" value="2d" placeholder="2d, o 20 para daño directo">')}</div>`,
  [boton("ok", "¡Ay!", "fa-skull-crossbones", (_e, b) => leer(b, "tipo", "metros", "amortigua", "accidente", "dacc", "fuego", "arde", "clima", "malEquipado", "toxina", "kilos", "ajuste", "otro"), { default: true })],
  { icon: "fa-solid fa-skull-crossbones", render: (_e, d) => { const f = (d.element ?? d).querySelector("form"), ver = () => { for (const x of f.querySelectorAll("[data-t]")) x.hidden = x.dataset.t !== f.elements.tipo.value; }, acc = f.elements.accidente, pon = () => { f.elements.dacc.value = ACCIDENTES[acc.value][1].split("-")[0]; }; f.elements.tipo.addEventListener("change", ver); acc.addEventListener("change", pon); ver(); pon(); } });
  if (!r) return;
  const quien = actores(), directo = async (titulo, n, extra = {}) => danoSuelto(titulo, { total: n, objetivos: l, ...extra });
  const conDados = async (titulo, n) => { const t = await tirarDados(n, false); return danoSuelto(titulo, { ...t, objetivos: l }); };
  const suelto = (titulo, t) => (/d/i.test(t) ? conDados(titulo, parseInt(t) || 1) : directo(titulo, Math.max(0, parseInt(t) || 0)));
  switch (r.tipo) {
    case "caida": {
      const m = Math.max(1, Number(r.metros) || 1), c = caida(m);
      if (c.directo) return directo(`Caída de ${m} metros`, r.amortigua ? mitad(c.directo) : c.directo);
      for (const a of quien) await chequeo(a, "habilidad:cabriolas", { rapido: true, dificultad: 10, fija: true, motivo: `Caer bien desde ${m} metros`, despues: { tipo: "caida", dados: c.dados, mitad: r.amortigua } });
      return;
    }
    case "accidente": return suelto(ACCIDENTES[r.accidente][0], r.dacc);
    case "fuego": if (r.arde) for (const a of quien) await a.poner("enllamas"); return directo("Fuego", Number(r.fuego));
    case "ahogo": return conDados("Sin respirar", 2);
    case "clima": for (const a of quien) await chequeo(a, "atributo:musculos", { rapido: true, dificultad: Number(r.clima), fija: true, motivo: "Cuatro horas de frío o calor extremos", mods: r.malEquipado ? [{ id: "clima", nombre: "Mal pertrechado", dados: -1, fijo: true, marcado: true }] : [], despues: { tipo: "frio" } }); return;
    case "toxina": { const [, incubacion, dificultad, efecto, dano] = TOXINAS[r.toxina]; for (const a of quien) await chequeo(a, "atributo:musculos", { rapido: true, dificultad, fija: true, motivo: r.toxina, despues: { tipo: "toxina", incubacion, efecto, dano } }); return; }
    case "plastico": { const k = Math.max(1, Number(r.kilos) || 1), x = Number(r.ajuste); return directo(`${k} kg de explosivo plástico`, Math.floor(50 * k * x), { area: { tipo: "explosion", valor: 5 * k * x }, centro: l[0]?.center ? { x: l[0].center.x, y: l[0].center.y } : null }); }
    default: return suelto("Daño", r.otro);
  }
});
/** Cuántos asaltos aguanta sin respirar (103). */
export const aguante = a => Math.max(a.system.atributos.musculos, a.system.habilidades.atletismo) * 5;

/* ---------- Curarse y eso (106-107) ---------- */

export async function curarse(actor) {
  const s = actor.system, machacado = s.pupas.value <= 0, reg = actor.poder("regeneracion"), cur = actor.poder("curacion"), blanco = [...(game.user.targets ?? [])][0]?.actor;
  const otros = [actor, ...njs(), ...(blanco ? [blanco] : [])].filter((a, i, l) => l.indexOf(a) === i && a.esPersonaje), quienes = Object.fromEntries(otros.map(a => [a.uuid, a === actor ? `${a.name} (a sí mismo, −1d)` : a.name]));
  const r = await dialogo("Curarse y eso", `
    ${campo("Método", lista("metodo", { auxilios: "Primeros auxilios (Matasanos)", descanso: "Curación a largo plazo", ...(cur ? { curacion: `${cur.name}: quedan ${cur.valor - cur.system.gastados}d hoy` } : {}), ...(reg ? { regeneracion: "Regeneración" } : {}) }))}
    <div data-t="auxilios curacion">${campo("A quién", lista("uuid", quienes, blanco?.uuid ?? actor.uuid))}</div>
    <div data-t="descanso">${campo("Días", '<input type="number" name="dias" value="1" min="1" max="60">')}${campo("Cuidados", lista("cuidados", { reposo: "Reposo", medico: "Reposo con atención médica de nivel", vida: "Vida normal o ejercicio" }))}<p class="fh-pie">${machacado ? "Machacado: 1 pupa al día (2 con médicos, 0 sin reposo)." : "Herido: 2d al día (el doble con médicos, la mitad sin reposo)."}</p></div>
    <div data-t="curacion">${campo("Dados", `<input type="number" name="dados" value="1" min="1" max="${cur ? cur.valor - cur.system.gastados : 1}">`)}</div>
    <div data-t="regeneracion">${campo("Minutos", '<input type="number" name="minutos" value="60" min="10" step="10">')}</div>`,
  [boton("ok", "Curar", "fa-kit-medical", (_e, b) => leer(b, "metodo", "uuid", "dias", "cuidados", "dados", "minutos"), { default: true })],
  { icon: "fa-solid fa-kit-medical", render: (_e, d) => { const f = (d.element ?? d).querySelector("form"), ver = () => { for (const x of f.querySelectorAll("[data-t]")) x.hidden = !x.dataset.t.split(" ").includes(f.elements.metodo.value); }; f.elements.metodo.addEventListener("change", ver); ver(); } });
  if (!r) return;
  const o = otros.find(a => a.uuid === r.uuid) ?? actor, texto = n => `${n} ${n === 1 ? "pupa" : "pupas"}`;
  if (r.metodo === "auxilios") {
    if (o.system.auxilios) return avisar(`${o.name} ya ha recibido primeros auxilios hoy.`);
    if (o.system.pupas.max - o.system.pupas.value < 5) return avisar(`${o.name} tiene que haber perdido al menos 5 pupas.`);
    if (o.statuses.has("sangrando")) avisar("Si está desangrándose, los primeros auxilios durante un asalto entero solo detienen la hemorragia: quítale el estado.");
    return chequeo(actor, "habilidad:matasanos", { dificultad: o.system.pupas.value <= 0 ? 15 : 10, fija: true, motivo: `Primeros auxilios a ${o.name}`, mods: o === actor ? [{ id: "propio", nombre: "A sí mismo", dados: -1, fijo: false, marcado: true }] : [], despues: { tipo: "auxilios", objetivo: o.uuid } });
  }
  if (r.metodo === "curacion") {
    const n = Math.min(cur.valor - cur.system.gastados, Math.max(1, Number(r.dados) || 1));
    if (n <= 0) return avisar("Hoy ya has gastado todos tus dados de curación.");
    const t = await tirarDados(n, false);
    await mostrarDados(t.roll);
    await cur.update({ "system.gastados": cur.system.gastados + n });
    await pedir("curar", { uuid: o.uuid, cantidad: t.total });
    return nota(cur.name, `${actor.name} gasta ${n}d y cura ${texto(t.total)} a ${o.name}.`, { actor });
  }
  if (r.metodo === "regeneracion") { const n = await actor.curar(Math.floor((Number(r.minutos) || 0) / 10)); return nota(reg.name, `${actor.name} recupera ${texto(n)} en ${r.minutos} minutos.`, { actor }); }
  let total = 0;
  for (let i = 0; i < Math.min(60, Number(r.dias) || 1); i++) {
    if (actor.system.pupas.value >= actor.system.pupas.max) break;
    let n;
    if (actor.system.pupas.value <= 0) n = { reposo: 1, medico: 2, vida: 0 }[r.cuidados];
    else { const t = (await tirarDados(2, false)).total; n = r.cuidados === "medico" ? t * 2 : r.cuidados === "vida" ? mitad(t) : t; }
    total += await actor.curar(n);
  }
  return nota("Curación a largo plazo", `${actor.name} recupera ${texto(total)} en ${r.dias} ${Number(r.dias) === 1 ? "día" : "días"}.`, { actor });
}

/* ---------- Gastar peequis (112-113) ---------- */

export async function gastarPeequis(actor) {
  const s = actor.system, l = [];
  const pon = (grupo, texto, coste, ruta, valor, x = {}) => l.push({ grupo, texto, coste, ruta, valor, puede: s.peequis.value >= coste, ...x });
  pon("Potra", "Recuperar toda la potra gastada", PEEQUIS.potra, "system.potra.value", s.potra.max, { puede: s.peequis.value >= 5 && s.potra.value < s.potra.max });
  for (const [k, n] of Object.entries(ATRIBUTOS)) { const v = s.atributos[k] + 1; pon("Atributos", `${n} a ${v}d`, PEEQUIS.atributo(v), `system.atributos.${k}`, v, v > 5 ? { aviso: "Pasa de 5d: solo si lo permite el Animador" } : {}); }
  const hab = (nombre, dados, atributo, ruta) => { const v = dados + 1; pon("Habilidades", `${nombre} a ${v}d`, PEEQUIS.habilidad(v), ruta, v, v > s.atributos[atributo] ? { chequeo: atributo, aviso: `Pasa de tu ${ATRIBUTOS[atributo]}: chequeo Chungo o se pierden` } : {}); };
  for (const [k, h] of Object.entries(HABILIDADES)) if (!h.esp) hab(h.nombre, s.habilidades[k], h.atributo, `system.habilidades.${k}`);
  for (const e of s.especialidades) if (!e.temporal) hab(`${HABILIDADES[e.hab].nombre} (${e.nombre})`, e.dados, HABILIDADES[e.hab].atributo, `especialidad:${e.id}`);
  for (const p of actor.de("superpoder")) pon("Superpoderes", `${p.titulo} a ${p.system.dados + 1}d`, PEEQUIS.poder(p.system.coste), `poder:${p.id}`, p.system.dados + 1);
  const esp = Object.fromEntries(Object.entries(HABILIDADES).filter(([, h]) => h.esp).map(([k, h]) => [k, h.nombre]));
  const grupos = ["Potra", "Atributos", "Habilidades", "Superpoderes"].map(g => ({ nombre: g, filas: l.map((x, i) => ({ ...x, i })).filter(x => x.grupo === g) })).filter(g => g.filas.length);
  const r = await dialogo(`Gastar peequis: tienes ${s.peequis.value}`, await pintar("dialogo-peequis", { grupos, esp: Object.entries(esp).map(([k, n]) => ({ k, n })), nueva: s.peequis.value >= 10 }), [boton("ok", "Gastar", "fa-arrow-up", (_e, b) => leer(b, "que", "hab", "nombre"), { default: true })], { icon: "fa-solid fa-arrow-up", ancho: 520 });
  if (!r?.que) return;
  if (r.que === "nueva") {
    if (!r.nombre.trim()) return avisar("Ponle nombre a la especialidad.");
    await actor.update({ "system.peequis.value": s.peequis.value - 10, "system.especialidades": [...actor.system.toObject().especialidades, { id: foundry.utils.randomID(), hab: r.hab, nombre: r.nombre.trim(), dados: 1, temporal: false }] });
    return nota("Peequis", `${actor.name} aprende ${esp[r.hab]} (${r.nombre.trim()}) a 1d por 10 peequis.`, { actor });
  }
  const x = l[Number(r.que)];
  if (!x?.puede) return avisar(`Hacen falta ${x?.coste} peequis.`);
  if (x.chequeo) return chequeo(actor, `atributo:${x.chequeo}`, { rapido: true, dificultad: 15, fija: true, sinPotra: true, motivo: `Subir ${x.texto}`, despues: { tipo: "peequis", coste: x.coste, ruta: x.ruta, valor: x.valor, texto: x.texto } });
  const pago = { "system.peequis.value": s.peequis.value - x.coste };
  if (x.ruta.startsWith("poder:")) { await actor.items.get(x.ruta.slice(6)).update({ "system.dados": x.valor }); await actor.update(pago); }
  else await actor.update({ ...pago, ...rutaEspecialidad(actor, x.ruta, x.valor) });
  return nota("Peequis", `${actor.name}: ${x.texto} por ${x.coste} peequis.`, { actor });
}

/* ---------- Tienda (117-130) ---------- */

const megadicks = n => new Intl.NumberFormat("es", { useGrouping: "always" }).format(n);
export class Tienda extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "fanhunter-tienda", classes: [ID, "fh-hoja", "fh-tienda"], position: { width: 640, height: 720 }, window: { title: "Panoja y equipo", icon: "fa-solid fa-cart-shopping", resizable: true },
    actions: unaVezCada({ comprar: Tienda.#comprar, fortuna: Tienda.#fortuna, rareza: Tienda.#rareza, async ver(_e, el) { (await fromUuid(el.closest("[data-uuid]").dataset.uuid))?.sheet.render({ force: true }); } })
  };
  static PARTS = { hoja: { template: `${RUTA}/templates/tienda.hbs`, scrollable: [""] } };
  constructor(o) { super(o); this.actor = o.actor; }
  async _prepareContext() {
    const docs = await game.packs.get(`${ID}.equipo`)?.getDocuments() ?? [];
    const g = (nombre, f) => ({ nombre, items: docs.filter(f).sort((a, b) => a.name.localeCompare(b.name, "es")).map(i => ({ uuid: i.uuid, nombre: i.name, img: i.img, precio: i.system.precioTexto || (i.system.disponible === false ? "No disponible" : `${megadicks(i.system.precio)} MD`), dato: dato(i), municion: i.type === "municion" && !["lanzagranadas", "lanzallamas", "lanzacobetes"].includes(i.system.arma), pide: i.system.pide, puede: i.system.disponible !== false })) });
    return { actor: this.actor, panoja: megadicks(this.actor.system.panoja), pastoso: this.actor.items.find(i => i.system.clave === "pastoso"), esDJ: game.user.isGM, municiones: MUNICIONES, grupos: [
      g("Cuerpo a cuerpo", i => i.type === "arma" && i.system.clase === "cuerpo" && i.system.tipo !== "desarmado"), g("Armas de disparo", i => i.type === "arma" && i.system.clase === "disparo"), g("Munición", i => i.type === "municion"), g("Arrojadizas", i => i.type === "arma" && i.system.clase === "arrojadiza"),
      g("Armaduras", i => i.type === "armadura"), g("Vehículos", i => i.system.categoria === "vehiculo"), g("Equipo vario", i => i.type === "equipo" && i.system.categoria !== "vehiculo")] };
  }
  // Apuntada en el narizón, se repinta sola cuando cambian su panoja o sus cosas.
  async _onFirstRender(c, o) { await super._onFirstRender(c, o); this.actor.apps[this.id] = this; }
  _onClose(o) { super._onClose(o); delete this.actor.apps[this.id]; }
  _onRender() {
    const q = this.element.querySelector("[name=buscar]"), filtra = () => { const t = q.value.trim().toLowerCase(); for (const f of this.element.querySelectorAll("[data-uuid]")) f.hidden = !!t && !f.dataset.nombre.toLowerCase().includes(t); for (const g of this.element.querySelectorAll(".fh-grupo")) g.hidden = !g.querySelector("[data-uuid]:not([hidden])"); };
    q.value = this.busca ?? "";
    q.addEventListener("input", () => { this.busca = q.value; filtra(); });
    filtra();
  }
  async #articulo(el) {
    const f = el.closest("[data-uuid]"), doc = await fromUuid(f.dataset.uuid), o = doc.toObject(), tipo = f.querySelector("select")?.value ?? "normal";
    delete o._id;
    let precio = o.system.precio;
    if (tipo !== "normal") { precio *= tipo === "ambas" ? 5 : 2; o.system.tipo = tipo; o.name = `${o.name} (${MUNICIONES[tipo].toLowerCase()})`; }
    const pide = f.querySelector("[data-pide]")?.value.trim();
    if (pide) o.system.detalle = pide;
    return { o, precio, tipo };
  }
  static async #comprar(_e, el) {
    const { o, precio, tipo } = await this.#articulo(el), a = this.actor;
    if (a.system.panoja < precio) return avisar(`Te faltan ${megadicks(precio - a.system.panoja)} MD.`);
    const k = o.type === "municion" ? "unidades" : "cantidad", ya = a.items.find(i => i.name === o.name && i.type === o.type && (o.type === "municion" ? i.system.tipo === tipo : o.system.clase === "arrojadiza"));
    await a.update({ "system.panoja": a.system.panoja - precio });
    if (ya) await ya.update({ [`system.${k}`]: ya.system[k] + o.system[k] }); else await a.createEmbeddedDocuments("Item", [o]);
    ui.notifications.info(`${o.name}: comprado por ${megadicks(precio)} MD.`);
  }
  static async #fortuna(_e, el) {
    const { o } = await this.#articulo(el);
    if (this.actor.items.find(i => i.system.clave === "pastoso")?.system.usado) return avisar("El contable ya dijo que no en esta aventura.");
    return chequeo(this.actor, "atributo:carisma", { dificultad: 10, motivo: `Tirar de fortuna para comprar ${o.name}`, despues: { tipo: "pastoso", item: o } });
  }
  static async #rareza(_e, el) {
    const { o } = await this.#articulo(el), n = await dialogo(`¿Hay ${o.name}?`, `<p>Tira 1d para saber si se encuentra (118).</p>${campo("Rareza", lista("n", { 4: "Difícil: 4 o más", 5: "Muy difícil: 5 o más", 6: "Extremadamente difícil: 6" }))}`, [boton("ok", "Buscar", "fa-magnifying-glass", (_x, b) => Number(b.form.elements.n.value), { default: true })]);
    if (!n) return;
    const t = await tirarDados(1, false);
    return crearTarjeta("nota", { titulo: o.name, texto: t.total >= n ? "¡Lo tienen!" : "No lo tienen. El por qué y el hasta cuándo, a gusto del Animador.", detalle: `Sale un ${t.total} y hacía falta ${n} o más.` }, { alias: "Mercado", rolls: [t.roll] });
  }
}
export function dato(i) {
  const s = i.system;
  if (i.type === "arma") return `${danoTexto(s)} de daño${s.alcance.some(Boolean) ? `, ${alcanceTexto(s.alcance)} m` : ""}`;
  if (i.type === "armadura") return `Protección ${s.categoria}${s.proteccion}`;
  if (i.type === "municion") return `${s.paquete} disparos`;
  if (s.categoria === "vehiculo") return `${s.velocidad.kmh} km/h, ${s.velocidad.asalto} m por asalto`;
  return "";
}
export const danoTexto = s => (s.dano.musculos ? `Músculos${s.dano.dados ? ` ${s.dano.dados > 0 ? "+" : "−"}${Math.abs(s.dano.dados)}d` : ""}` : `${s.dano.dados}d`);
export const alcanceTexto = a => a.map(n => n || "–").join("/");

/* ---------- Panel del Animador ---------- */

export class Panel extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "fanhunter-panel", classes: [ID, "fh-hoja", "fh-panel"], position: { width: 600, height: 700 }, window: { title: "Panel del Animador", icon: "fa-solid fa-clapperboard", resizable: true },
    actions: unaVezCada({
      nuevaSesion, finAventura, nuevoDia, finEscena, darPeequis, darPotra, pedirChequeo, peligro,
      canguelo: async () => { for (const a of actores()) await canguelo(a, { rapido: true }); },
      ficha: (_e, el) => fromUuidSync(el.dataset.uuid)?.sheet.render({ force: true }),
      reglas: async () => (await fromUuid(game.packs.get(`${ID}.reglas`)?.index.contents[0]?.uuid ?? ""))?.sheet.render({ force: true }),
      tabla: async (_e, el) => { const p = game.packs.get(`${ID}.tablas`), t = await p?.getDocument(el.dataset.id); return t?.draw(); },
      arte: async () => (await import("./arte.mjs")).importarArte()
    })
  };
  static PARTS = { hoja: { template: `${RUTA}/templates/panel.hbs`, scrollable: [""] } };
  async _prepareContext() {
    const p = game.packs.get(`${ID}.tablas`), idx = p ? [...await p.getIndex()] : [];
    return { njs: njs().map(a => ({ uuid: a.uuid, nombre: a.name, img: a.img, s: a.system, arquetipo: a.arquetipo?.name ?? "", pct: porcentaje(a), aguante: aguante(a), carga: cargaMaxima(a.system.atributos.musculos, a.system.habilidades.atletismo), estados: [...a.statuses].map(e => CONFIG.statusEffects.find?.(x => x.id === e)?.name ?? CONFIG.statusEffects[e]?.name).filter(Boolean).join(", ") })), tablas: idx.map(t => ({ id: t._id, nombre: t.name })), arte: ajuste("arte") };
  }
}
export const porcentaje = a => { const { value, max } = a.system.pupas; return max > 0 ? Math.max(0, Math.min(100, Math.round(value / max * 100))) : 0; };
let panel = null;
export const abrirPanel = soloDJ(async () => (panel ??= new Panel()).render({ force: true }));
export const refrescarPanel = () => { if (panel?.rendered) panel.render(); };
export const abrirTienda = (actor = miNarizon()) => (actor ? new Tienda({ actor }).render({ force: true }) : avisar("Selecciona un narizón para ir de compras."));
