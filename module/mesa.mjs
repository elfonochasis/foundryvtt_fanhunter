/** La mesa: sesiones, aventuras, peequis, curas, peligros, tienda y el panel del Animador. */
import { ACCIDENTES, ATRIBUTOS, DIFICULTADES, HABILIDADES, ID, MUNICIONES, RUTA, TOXINAS } from "./config.mjs";
import { PEEQUIS, caida, cargaMaxima, mitad } from "./reglas.mjs";
import { njs, miNarizon } from "./documentos.mjs";
import { canguelo, chequeo, rutaEspecialidad } from "./chequeo.mjs";
import { danoSuelto } from "./ataque.mjs";
import { avisar, boton, confirmar, crearTarjeta, dialogo, esc, mostrarDados, nota, pedir, pintar, tirarDados, unaVezCada } from "./tarjetas.mjs";
import { t as tr } from "./i18n.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;
const ajuste = k => game.settings.get(ID, k);
const campo = (rotulo, control) => `<label class="fh-campo"><span>${rotulo}</span>${control}</label>`;
const lista = (nombre, o, sel) => `<select name="${nombre}">${Object.entries(o).map(([k, t]) => `<option value="${esc(k)}"${k === String(sel) ? " selected" : ""}>${esc(t)}</option>`).join("")}</select>`;
const dificultades = sel => lista("dificultad", Object.fromEntries(Object.entries(DIFICULTADES).map(([n, t]) => [n, `${t} (${n})`])), sel);
const leer = (b, ...n) => Object.fromEntries(n.map(k => [k, b.form.elements[k]?.type === "checkbox" ? b.form.elements[k].checked : b.form.elements[k]?.value ?? ""]));
export const soloDJ = fn => async (...a) => { if (!game.user.isGM) return avisar(tr("fanhunter.UI.EsoLoHaceElAnimador")); return fn(...a); };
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
    if (a.arquetipo?.system.clave === "mercenario") cosas.push(tr("fanhunter.UI.NamePuedeElegirSuBatallitaDesde", { name: a.name }));
  }
  await nota(tr("fanhunter.UI.NuevaSesion"), tr("fanhunter.UI.SeReponenLasReglasEspecialesY"), { lista: cosas });
});
export const finAventura = soloDJ(async () => {
  if (!await confirmar(tr("fanhunter.UI.FinDeLaAventura"), tr("fanhunter.UI.LosNarizonesRecuperanTodaLaPotra"))) return;
  for (const a of njs()) {
    await reponer(a, "aventura");
    const extra = ajuste("talentoPotra") ? mitad(a.system.especialidades.filter(e => e.hab === "talento").reduce((s, e) => s + e.dados, 0)) : 0;
    await a.update({ "system.potra.value": a.system.potra.max + extra });
  }
  await nota(tr("fanhunter.UI.FinDeLaAventura"), tr("fanhunter.UI.TodaLaPotraGastadaVuelveA"));
});
export const nuevoDia = soloDJ(async () => {
  for (const a of njs()) {
    await a.update({ "system.auxilios": false });
    const p = a.items.filter(i => i.type === "superpoder" && i.system.gastados).map(i => ({ _id: i.id, "system.gastados": 0 }));
    if (p.length) await a.updateEmbeddedDocuments("Item", p);
  }
  await nota(tr("fanhunter.UI.NuevoDia"), tr("fanhunter.UI.SePuedenVolverARecibirPrimeros"));
});
export const finEscena = soloDJ(async () => {
  for (const a of njs()) { const e = a.de("efecto").filter(i => i.system.escena).map(i => i.id); if (e.length) await a.deleteEmbeddedDocuments("Item", e); await a.poner("cables", false); }
  await nota(tr("fanhunter.UI.FinDeLaEscena"), tr("fanhunter.UI.SeAcabanLosEfectosQueDuraban"));
});

export const darPeequis = soloDJ(async () => {
  const l = njs();
  if (!l.length) return avisar(tr("fanhunter.UI.NoHayNingunNarizonEnLa"));
  const r = await dialogo(tr("fanhunter.UI.RepartirPeequis"), `<p>${tr("fanhunter.UI.Entre1Y3PorSesion")}</p>${l.map(a => campo(esc(a.name), `<input type="number" name="${a.id}" value="2" min="0" max="20">`)).join("")}`,
    [boton("ok", "Repartir", "fa-gift", (_e, b) => l.map(a => [a, Math.max(0, Number(b.form.elements[a.id].value) || 0)]), { default: true })]);
  if (!r) return;
  for (const [a, n] of r) if (n) await a.update({ "system.peequis.value": a.system.peequis.value + n, "system.peequis.total": a.system.peequis.total + n });
  await nota("Peequis", "", { lista: r.filter(([, n]) => n).map(([a, n]) => `${a.name}: +${n}`) });
});
export const darPotra = soloDJ(async () => {
  const l = njs(), r = await dialogo(tr("fanhunter.UI.DevolverPotra"), `<p>${tr("fanhunter.UI.PorRoleoVirgueroPorUnaIdea")}</p>${l.map(a => campo(tr("fanhunter.UI.NameValueDeMax", { name: esc(a.name), value: a.system.potra.value, max: a.system.potra.max }), `<input type="number" name="${a.id}" value="0" min="0" max="50">`)).join("")}`,
    [boton("ok", "Devolver", "fa-clover", (_e, b) => l.map(a => [a, Number(b.form.elements[a.id].value) || 0]), { default: true })]);
  if (!r) return;
  for (const [a, n] of r) if (n) await a.update({ "system.potra.value": Math.min(a.system.potra.max, a.system.potra.value + n) });
  const dado = r.filter(([, n]) => n);
  if (dado.length) await nota("Potra", "", { lista: dado.map(([a, n]) => `${a.name}: +${n}`) });
});

/* ---------- Peticiones de chequeo y peligros ---------- */

export const pedirChequeo = soloDJ(async () => {
  const grupos = Object.entries(ATRIBUTOS).map(([k, n]) => `<optgroup label="${n}"><option value="atributo:${k}">${n}</option>${Object.entries(HABILIDADES).filter(([, h]) => h.atributo === k && !h.esp).map(([h, x]) => `<option value="habilidad:${h}">${x.nombre}</option>`).join("")}</optgroup>`).join("");
  const r = await dialogo(tr("fanhunter.UI.PedirUnChequeo"), `${campo(tr("fanhunter.UI.QueSeTira"), `<select name="prueba"><option value="canguelo">${tr("fanhunter.UI.Canguelo")}</option>${grupos}</select>`)}${campo("Dificultad", dificultades(10))}${campo("Motivo", `<input type="text" name="motivo" placeholder="${tr("fanhunter.UI.QueEstaPasando")}">`)}`,
    [boton("ok", tr("fanhunter.UI.PedirALaMesa"), "fa-bullhorn", (_e, b) => leer(b, "prueba", "dificultad", "motivo"), { default: true })]);
  if (!r) return;
  const [c, k] = r.prueba.split(":");
  return crearTarjeta("peticion", { ...r, dificultad: Number(r.dificultad), nivel: DIFICULTADES[r.dificultad], nombre: r.prueba === "canguelo" ? tr("fanhunter.UI.Canguelo") : c === "atributo" ? ATRIBUTOS[k] : HABILIDADES[k].nombre }, { alias: tr("fanhunter.UI.ElAnimador") });
});

export const peligro = soloDJ(async () => {
  const l = elegidos();
  if (!l.length) return avisar(tr("fanhunter.UI.SeleccionaLosTokensQueSufrenEl"));
  const r = await dialogo(tr("fanhunter.UI.ManerasDePalmarla"), `<p>${tr("fanhunter.UI.AfectaAP", { p: l.map(t => esc(t.name)).join(", ") })}</p>
    ${campo(tr("fanhunter.UI.QuePasa"), lista("tipo", { caida: tr("fanhunter.UI.Caida2"), accidente: tr("fanhunter.UI.AtropelloOAccidente"), fuego: tr("fanhunter.UI.Fuego2"), ahogo: tr("fanhunter.UI.Ahogarse"), clima: tr("fanhunter.UI.FrioOCalorExtremos"), toxina: tr("fanhunter.UI.Toxina"), plastico: tr("fanhunter.UI.ExplosivoPlastico"), otro: tr("fanhunter.UI.OtroDano") }))}
    <div data-t="caida">${campo("Metros", '<input type="number" name="metros" value="6" min="1">')}<label class="fh-check"><input type="checkbox" name="amortigua"><span>${tr("fanhunter.UI.AlgoAmortiguaElGolpeMitadDe")}</span></label></div>
    <div data-t="accidente">${campo("Accidente", lista("accidente", Object.fromEntries(ACCIDENTES.map(([n, d], i) => [i, `${n}: ${d}`]))))}${campo(tr("fanhunter.UI.DanoQueLePones"), `<input type="text" name="dacc" placeholder="${tr("fanhunter.UI.N4dO80ParaDanoDirecto")}">`)}</div>
    <div data-t="fuego">${campo("Intensidad", lista("fuego", { 5: tr("fanhunter.UI.Antorcha5"), 10: tr("fanhunter.UI.LaPelucaEnLlamas10"), 15: tr("fanhunter.UI.Incendio15"), 20: tr("fanhunter.UI.IncendioDescontrolado20") }))}<label class="fh-check"><input type="checkbox" name="arde"><span>${tr("fanhunter.UI.SeLePegaFuego")}</span></label></div>
    <div data-t="clima">${campo("Dificultad", lista("clima", { 15: tr("fanhunter.UI.Chunga15"), 20: tr("fanhunter.UI.Chunguisima20"), 30: tr("fanhunter.UI.Absurda30") }))}<label class="fh-check"><input type="checkbox" name="malEquipado"><span>${tr("fanhunter.UI.MalPertrechado1d")}</span></label></div>
    <div data-t="toxina">${campo("Toxina", lista("toxina", Object.fromEntries(Object.entries(TOXINAS).map(([n, t]) => [n, `${n} (${t[0].toLowerCase()}, ${DIFICULTADES[t[2]].toLowerCase()})`]))))}</div>
    <div data-t="plastico">${campo("Kilos", '<input type="number" name="kilos" value="1" min="1">')}${campo("Ajuste", lista("ajuste", { 1: tr("fanhunter.UI.Normal"), 2: tr("fanhunter.UI.Doble"), 0.5: tr("fanhunter.UI.Mitad") }))}</div>
    <div data-t="otro">${campo(tr("fanhunter.UI.Dano"), `<input type="text" name="otro" value="2d" placeholder="${tr("fanhunter.UI.N2dO20ParaDanoDirecto")}">`)}</div>`,
  [boton("ok", tr("fanhunter.UI.Ay"), "fa-skull-crossbones", (_e, b) => leer(b, "tipo", "metros", "amortigua", "accidente", "dacc", "fuego", "arde", "clima", "malEquipado", "toxina", "kilos", "ajuste", "otro"), { default: true })],
  { icon: "fa-solid fa-skull-crossbones", render: (_e, d) => { const f = (d.element ?? d).querySelector("form"), ver = () => { for (const x of f.querySelectorAll("[data-t]")) x.hidden = x.dataset.t !== f.elements.tipo.value; }, acc = f.elements.accidente, pon = () => { f.elements.dacc.value = ACCIDENTES[acc.value][1].split("-")[0]; }; f.elements.tipo.addEventListener("change", ver); acc.addEventListener("change", pon); ver(); pon(); } });
  if (!r) return;
  const quien = actores(), directo = async (titulo, n, extra = {}) => danoSuelto(titulo, { total: n, objetivos: l, ...extra });
  const conDados = async (titulo, n) => { const t = await tirarDados(n, false); return danoSuelto(titulo, { ...t, objetivos: l }); };
  const suelto = (titulo, t) => (/d/i.test(t) ? conDados(titulo, parseInt(t) || 1) : directo(titulo, Math.max(0, parseInt(t) || 0)));
  switch (r.tipo) {
    case "caida": {
      const m = Math.max(1, Number(r.metros) || 1), c = caida(m);
      if (c.directo) return directo(tr("fanhunter.UI.CaidaDeMMetros", { m }), r.amortigua ? mitad(c.directo) : c.directo);
      for (const a of quien) await chequeo(a, "habilidad:cabriolas", { rapido: true, dificultad: 10, fija: true, motivo: tr("fanhunter.UI.CaerBienDesdeMMetros", { m }), despues: { tipo: "caida", dados: c.dados, mitad: r.amortigua } });
      return;
    }
    case "accidente": return suelto(ACCIDENTES[r.accidente][0], r.dacc);
    case "fuego": if (r.arde) for (const a of quien) await a.poner("enllamas"); return directo("Fuego", Number(r.fuego));
    case "ahogo": return conDados(tr("fanhunter.UI.SinRespirar"), 2);
    case "clima": for (const a of quien) await chequeo(a, "atributo:musculos", { rapido: true, dificultad: Number(r.clima), fija: true, motivo: tr("fanhunter.UI.CuatroHorasDeFrioOCalor"), mods: r.malEquipado ? [{ id: "clima", nombre: tr("fanhunter.UI.MalPertrechado"), dados: -1, fijo: true, marcado: true }] : [], despues: { tipo: "frio" } }); return;
    case "toxina": { const [, incubacion, dificultad, efecto, dano] = TOXINAS[r.toxina]; for (const a of quien) await chequeo(a, "atributo:musculos", { rapido: true, dificultad, fija: true, motivo: r.toxina, despues: { tipo: "toxina", incubacion, efecto, dano } }); return; }
    case "plastico": { const k = Math.max(1, Number(r.kilos) || 1), x = Number(r.ajuste); return directo(tr("fanhunter.UI.KKgDeExplosivoPlastico", { k }), Math.floor(50 * k * x), { area: { tipo: "explosion", valor: 5 * k * x }, centro: l[0]?.center ? { x: l[0].center.x, y: l[0].center.y } : null }); }
    default: return suelto(tr("fanhunter.UI.Dano"), r.otro);
  }
});
/** Cuántos asaltos aguanta sin respirar (103). */
export const aguante = a => Math.max(a.system.atributos.musculos, a.system.habilidades.atletismo) * 5;

/* ---------- Curarse y eso (106-107) ---------- */

export async function curarse(actor) {
  const s = actor.system, machacado = s.pupas.value <= 0, reg = actor.poder("regeneracion"), cur = actor.poder("curacion"), blanco = [...(game.user.targets ?? [])][0]?.actor;
  const otros = [actor, ...njs(), ...(blanco ? [blanco] : [])].filter((a, i, l) => l.indexOf(a) === i && a.esPersonaje), quienes = Object.fromEntries(otros.map(a => [a.uuid, a === actor ? tr("fanhunter.UI.NameASiMismo1d", { name: a.name }) : a.name]));
  const r = await dialogo(tr("fanhunter.UI.CurarseYEso"), `
    ${campo(tr("fanhunter.UI.Metodo"), lista("metodo", { auxilios: tr("fanhunter.UI.PrimerosAuxiliosMatasanos"), descanso: tr("fanhunter.UI.CuracionALargoPlazo"), ...(cur ? { curacion: `${cur.name}: quedan ${cur.valor - cur.system.gastados}d hoy` } : {}), ...(reg ? { regeneracion: tr("fanhunter.UI.Regeneracion") } : {}) }))}
    <div data-t="auxilios curacion">${campo(tr("fanhunter.UI.AQuien"), lista("uuid", quienes, blanco?.uuid ?? actor.uuid))}</div>
    <div data-t="descanso">${campo(tr("fanhunter.UI.Dias"), '<input type="number" name="dias" value="1" min="1" max="60">')}${campo("Cuidados", lista("cuidados", { reposo: tr("fanhunter.UI.Reposo"), medico: tr("fanhunter.UI.ReposoConAtencionMedicaDeNivel"), vida: tr("fanhunter.UI.VidaNormalOEjercicio") }))}<p class="fh-pie">${machacado ? tr("fanhunter.UI.Machacado1PupaAlDia2") : tr("fanhunter.UI.Herido2dAlDiaElDoble")}</p></div>
    <div data-t="curacion">${campo("Dados", `<input type="number" name="dados" value="1" min="1" max="${cur ? cur.valor - cur.system.gastados : 1}">`)}</div>
    <div data-t="regeneracion">${campo("Minutos", '<input type="number" name="minutos" value="60" min="10" step="10">')}</div>`,
  [boton("ok", "Curar", "fa-kit-medical", (_e, b) => leer(b, "metodo", "uuid", "dias", "cuidados", "dados", "minutos"), { default: true })],
  { icon: "fa-solid fa-kit-medical", render: (_e, d) => { const f = (d.element ?? d).querySelector("form"), ver = () => { for (const x of f.querySelectorAll("[data-t]")) x.hidden = !x.dataset.t.split(" ").includes(f.elements.metodo.value); }; f.elements.metodo.addEventListener("change", ver); ver(); } });
  if (!r) return;
  const o = otros.find(a => a.uuid === r.uuid) ?? actor, texto = n => `${n} ${n === 1 ? "pupa" : "pupas"}`;
  if (r.metodo === "auxilios") {
    if (o.system.auxilios) return avisar(`${o.name} ya ha recibido primeros auxilios hoy.`);
    if (o.system.pupas.max - o.system.pupas.value < 5) return avisar(tr("fanhunter.UI.NameTieneQueHaberPerdidoAl", { name: o.name }));
    if (o.statuses.has("sangrando")) avisar(tr("fanhunter.UI.SiEstaDesangrandoseLosPrimerosAuxilios"));
    return chequeo(actor, "habilidad:matasanos", { dificultad: o.system.pupas.value <= 0 ? 15 : 10, fija: true, motivo: tr("fanhunter.UI.PrimerosAuxiliosAName", { name: o.name }), mods: o === actor ? [{ id: "propio", nombre: tr("fanhunter.UI.ASiMismo"), dados: -1, fijo: false, marcado: true }] : [], despues: { tipo: "auxilios", objetivo: o.uuid } });
  }
  if (r.metodo === "curacion") {
    const n = Math.min(cur.valor - cur.system.gastados, Math.max(1, Number(r.dados) || 1));
    if (n <= 0) return avisar(tr("fanhunter.UI.HoyYaHasGastadoTodosTus"));
    const t = await tirarDados(n, false);
    await mostrarDados(t.roll);
    await cur.update({ "system.gastados": cur.system.gastados + n });
    await pedir("curar", { uuid: o.uuid, cantidad: t.total });
    return nota(cur.name, tr("fanhunter.UI.NameGastaNDYCura", { name: actor.name, n, total: texto(t.total), name2: o.name }), { actor });
  }
  if (r.metodo === "regeneracion") { const n = await actor.curar(Math.floor((Number(r.minutos) || 0) / 10)); return nota(reg.name, tr("fanhunter.UI.NameRecuperaNEnMinutosMinutos", { name: actor.name, n: texto(n), minutos: r.minutos }), { actor }); }
  let total = 0;
  for (let i = 0; i < Math.min(60, Number(r.dias) || 1); i++) {
    if (actor.system.pupas.value >= actor.system.pupas.max) break;
    let n;
    if (actor.system.pupas.value <= 0) n = { reposo: 1, medico: 2, vida: 0 }[r.cuidados];
    else { const t = (await tirarDados(2, false)).total; n = r.cuidados === "medico" ? t * 2 : r.cuidados === "vida" ? mitad(t) : t; }
    total += await actor.curar(n);
  }
  return nota(tr("fanhunter.UI.CuracionALargoPlazo"), tr("fanhunter.UI.NameRecuperaTotalEnDiasP", { name: actor.name, total: texto(total), dias: r.dias, p: Number(r.dias) === 1 ? tr("fanhunter.UI.Dia") : tr("fanhunter.UI.Dias2") }), { actor });
}

/* ---------- Gastar peequis (112-113) ---------- */

export async function gastarPeequis(actor) {
  const s = actor.system, l = [];
  const pon = (grupo, texto, coste, ruta, valor, x = {}) => l.push({ grupo, texto, coste, ruta, valor, puede: s.peequis.value >= coste, ...x });
  pon("Potra", tr("fanhunter.UI.RecuperarTodaLaPotraGastada"), PEEQUIS.potra, "system.potra.value", s.potra.max, { puede: s.peequis.value >= 5 && s.potra.value < s.potra.max });
  for (const [k, n] of Object.entries(ATRIBUTOS)) { const v = s.atributos[k] + 1; pon("Atributos", `${n} a ${v}d`, PEEQUIS.atributo(v), `system.atributos.${k}`, v, v > 5 ? { aviso: tr("fanhunter.UI.PasaDe5dSoloSiLo") } : {}); }
  const hab = (nombre, dados, atributo, ruta) => { const v = dados + 1; pon("Habilidades", `${nombre} a ${v}d`, PEEQUIS.habilidad(v), ruta, v, v > s.atributos[atributo] ? { chequeo: atributo, aviso: tr("fanhunter.UI.PasaDeTuAtributoChequeoChungo", { atributo: ATRIBUTOS[atributo] }) } : {}); };
  for (const [k, h] of Object.entries(HABILIDADES)) if (!h.esp) hab(h.nombre, s.habilidades[k], h.atributo, `system.habilidades.${k}`);
  for (const e of s.especialidades) if (!e.temporal) hab(`${HABILIDADES[e.hab].nombre} (${e.nombre})`, e.dados, HABILIDADES[e.hab].atributo, `especialidad:${e.id}`);
  for (const p of actor.de("superpoder")) pon("Superpoderes", `${p.titulo} a ${p.system.dados + 1}d`, PEEQUIS.poder(p.system.coste), `poder:${p.id}`, p.system.dados + 1);
  const esp = Object.fromEntries(Object.entries(HABILIDADES).filter(([, h]) => h.esp).map(([k, h]) => [k, h.nombre]));
  const grupos = [tr("fanhunter.UI.Potra"), tr("fanhunter.UI.Atributos"), tr("fanhunter.UI.Habilidades"), tr("fanhunter.UI.Superpoderes")].map(g => ({ nombre: g, filas: l.map((x, i) => ({ ...x, i })).filter(x => x.grupo === g) })).filter(g => g.filas.length);
  const r = await dialogo(tr("fanhunter.UI.GastarPeequisTienesValue", { value: s.peequis.value }), await pintar("dialogo-peequis", { grupos, esp: Object.entries(esp).map(([k, n]) => ({ k, n })), nueva: s.peequis.value >= 10 }), [boton("ok", "Gastar", "fa-arrow-up", (_e, b) => leer(b, "que", "hab", "nombre"), { default: true })], { icon: "fa-solid fa-arrow-up", ancho: 520 });
  if (!r?.que) return;
  if (r.que === "nueva") {
    if (!r.nombre.trim()) return avisar(tr("fanhunter.UI.PonleNombreALaEspecialidad"));
    await actor.update({ "system.peequis.value": s.peequis.value - 10, "system.especialidades": [...actor.system.toObject().especialidades, { id: foundry.utils.randomID(), hab: r.hab, nombre: r.nombre.trim(), dados: 1, temporal: false }] });
    return nota("Peequis", tr("fanhunter.UI.NameAprendeHabPA1d", { name: actor.name, hab: esp[r.hab], p: r.nombre.trim() }), { actor });
  }
  const x = l[Number(r.que)];
  if (!x?.puede) return avisar(tr("fanhunter.UI.HacenFaltaCostePeequis", { coste: x?.coste }));
  if (x.chequeo) return chequeo(actor, `atributo:${x.chequeo}`, { rapido: true, dificultad: 15, fija: true, sinPotra: true, motivo: tr("fanhunter.UI.SubirTexto", { texto: x.texto }), despues: { tipo: "peequis", coste: x.coste, ruta: x.ruta, valor: x.valor, texto: x.texto } });
  const pago = { "system.peequis.value": s.peequis.value - x.coste };
  if (x.ruta.startsWith("poder:")) { await actor.items.get(x.ruta.slice(6)).update({ "system.dados": x.valor }); await actor.update(pago); }
  else await actor.update({ ...pago, ...rutaEspecialidad(actor, x.ruta, x.valor) });
  return nota("Peequis", tr("fanhunter.UI.NameTextoPorCostePeequis", { name: actor.name, texto: x.texto, coste: x.coste }), { actor });
}

/* ---------- Tienda (117-130) ---------- */

const megadicks = n => new Intl.NumberFormat("es", { useGrouping: "always" }).format(n);
export class Tienda extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "fanhunter-tienda", classes: [ID, "fh-hoja", "fh-tienda"], position: { width: 640, height: 720 }, window: { title: "fanhunter.UI.PanojaYEquipo", icon: "fa-solid fa-cart-shopping", resizable: true },
    actions: unaVezCada({ comprar: Tienda.#comprar, fortuna: Tienda.#fortuna, rareza: Tienda.#rareza, async ver(_e, el) { (await fromUuid(el.closest("[data-uuid]").dataset.uuid))?.sheet.render({ force: true }); } })
  };
  static PARTS = { hoja: { template: `${RUTA}/templates/tienda.hbs`, scrollable: [""] } };
  constructor(o) { super(o); this.actor = o.actor; }
  async _prepareContext() {
    const docs = await game.packs.get(`${ID}.equipo`)?.getDocuments() ?? [];
    const g = (nombre, f) => ({ nombre, items: docs.filter(f).sort((a, b) => a.name.localeCompare(b.name, "es")).map(i => ({ uuid: i.uuid, nombre: i.name, img: i.img, precio: i.system.precioTexto || (i.system.disponible === false ? tr("fanhunter.UI.NoDisponible") : `${megadicks(i.system.precio)} MD`), dato: dato(i), municion: i.type === "municion" && !["lanzagranadas", "lanzallamas", "lanzacobetes"].includes(i.system.arma), pide: i.system.pide, puede: i.system.disponible !== false })) });
    return { actor: this.actor, panoja: megadicks(this.actor.system.panoja), pastoso: this.actor.items.find(i => i.system.clave === "pastoso"), esDJ: game.user.isGM, municiones: MUNICIONES, grupos: [
      g(tr("fanhunter.UI.CuerpoACuerpo"), i => i.type === "arma" && i.system.clase === "cuerpo" && i.system.tipo !== "desarmado"), g(tr("fanhunter.UI.ArmasDeDisparo"), i => i.type === "arma" && i.system.clase === "disparo"), g(tr("fanhunter.UI.Municion"), i => i.type === "municion"), g("Arrojadizas", i => i.type === "arma" && i.system.clase === "arrojadiza"),
      g("Armaduras", i => i.type === "armadura"), g(tr("fanhunter.UI.Vehiculos"), i => i.system.categoria === "vehiculo"), g(tr("fanhunter.UI.EquipoVario"), i => i.type === "equipo" && i.system.categoria !== "vehiculo")] };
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
    if (a.system.panoja < precio) return avisar(tr("fanhunter.UI.TeFaltanPanojaMd", { panoja: megadicks(precio - a.system.panoja) }));
    const k = o.type === "municion" ? "unidades" : "cantidad", ya = a.items.find(i => i.name === o.name && i.type === o.type && (o.type === "municion" ? i.system.tipo === tipo : o.system.clase === "arrojadiza"));
    await a.update({ "system.panoja": a.system.panoja - precio });
    if (ya) await ya.update({ [`system.${k}`]: ya.system[k] + o.system[k] }); else await a.createEmbeddedDocuments("Item", [o]);
    ui.notifications.info(tr("fanhunter.UI.NameCompradoPorPrecioMd", { name: o.name, precio: megadicks(precio) }));
  }
  static async #fortuna(_e, el) {
    const { o } = await this.#articulo(el);
    if (this.actor.items.find(i => i.system.clave === "pastoso")?.system.usado) return avisar(tr("fanhunter.UI.ElContableYaDijoQueNo"));
    return chequeo(this.actor, "atributo:carisma", { dificultad: 10, motivo: tr("fanhunter.UI.TirarDeFortunaParaComprarName", { name: o.name }), despues: { tipo: "pastoso", item: o } });
  }
  static async #rareza(_e, el) {
    const { o } = await this.#articulo(el), n = await dialogo(tr("fanhunter.UI.HayName", { name: o.name }), `<p>${tr("fanhunter.UI.Tira1dParaSaberSiSe")}</p>${campo("Rareza", lista("n", { 4: tr("fanhunter.UI.Dificil4OMas"), 5: tr("fanhunter.UI.MuyDificil5OMas"), 6: tr("fanhunter.UI.ExtremadamenteDificil6") }))}`, [boton("ok", "Buscar", "fa-magnifying-glass", (_x, b) => Number(b.form.elements.n.value), { default: true })]);
    if (!n) return;
    const t = await tirarDados(1, false);
    return crearTarjeta("nota", { titulo: o.name, texto: t.total >= n ? tr("fanhunter.UI.LoTienen") : tr("fanhunter.UI.NoLoTienenElPorQue"), detalle: tr("fanhunter.UI.SaleUnTotalYHaciaFalta", { total: t.total, n }) }, { alias: tr("fanhunter.UI.Mercado"), rolls: [t.roll] });
  }
}
export function dato(i) {
  const s = i.system;
  if (i.type === "arma") return tr("fanhunter.UI.SDeDanoP", { s: danoTexto(s), p: s.alcance.some(Boolean) ? `, ${alcanceTexto(s.alcance)} m` : "" });
  if (i.type === "armadura") return tr("fanhunter.UI.ProteccionCategoriaProteccion", { categoria: s.categoria, proteccion: s.proteccion });
  if (i.type === "municion") return `${s.paquete} disparos`;
  if (s.categoria === "vehiculo") return tr("fanhunter.UI.KmhKmHAsaltoMPor", { kmh: s.velocidad.kmh, asalto: s.velocidad.asalto });
  return "";
}
export const danoTexto = s => (s.dano.musculos ? tr("fanhunter.UI.MusculosP", { p: s.dano.dados ? ` ${s.dano.dados > 0 ? "+" : "−"}${Math.abs(s.dano.dados)}d` : "" }) : `${s.dano.dados}d`);
export const alcanceTexto = a => a.map(n => n || "–").join("/");

/* ---------- Panel del Animador ---------- */

export class Panel extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "fanhunter-panel", classes: [ID, "fh-hoja", "fh-panel"], position: { width: 600, height: 700 }, window: { title: "fanhunter.UI.PanelDelAnimador", icon: "fa-solid fa-clapperboard", resizable: true },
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
export const abrirTienda = (actor = miNarizon()) => (actor ? new Tienda({ actor }).render({ force: true }) : avisar(tr("fanhunter.UI.SeleccionaUnNarizonParaIrDe")));
