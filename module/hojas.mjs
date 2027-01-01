import { ACTIVACIONES, ATRIBUTOS, CATEGORIAS_ARMA, CATEGORIAS_ARMADURA, CLASES_ARMA, EQUIPO, ESPECIALES, HABILIDADES, ID, MEJORAS, MUNICIONES, PERIODOS, RUTA, habilidadesDe, icono } from "./config.mjs";
import { cargaMaxima } from "./reglas.mjs";
import { atacar, recargar } from "./ataque.mjs";
import { canguelo, chequeo } from "./chequeo.mjs";
import { enfurecer } from "./combate.mjs";
import { crear } from "./creacion.mjs";
import { aguante, abrirTienda, alcanceTexto, curarse, danoTexto, gastarPeequis, porcentaje } from "./mesa.mjs";
import { avisar, boton, confirmar, dialogo, esc, nota, tirarDados, unaVezCada } from "./tarjetas.mjs";
import { t as tr, registraDatos } from "./i18n.mjs";

import { delFormulario, enFila } from "./guardado.mjs";
const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ActorSheetV2, ItemSheetV2 } = foundry.applications.sheets;
const enriquecer = (t, doc) => foundry.applications.ux.TextEditor.implementation.enrichHTML(t ?? "", { relativeTo: doc, secrets: doc.isOwner });
const miles = n => new Intl.NumberFormat("es", { useGrouping: "always" }).format(n);

/** Lo común: modo de edición, objetos incrustados y campos de listas. */
const Comun = Base => class extends HandlebarsApplicationMixin(Base) {
  /** Lo que el esquema rechazaría se ajusta o se queda como estaba: un solo valor malo no puede dejar la hoja sin guardar. */
  _processFormData(ev, form, fd) { return delFormulario(this, super._processFormData(ev, form, fd)); }
  static DEFAULT_OPTIONS = {
    classes: [ID, "fh-hoja"], window: { resizable: true }, form: { submitOnChange: true, closeOnSubmit: false },
    actions: unaVezCada({
      editar() { this.editando = !this.editando; this.render(); },
      abrirItem(_e, el) { itemDe(this, el)?.sheet.render({ force: true }); },
      async borrarItem(_e, el) { const i = itemDe(this, el); if (i && await confirmar(tr("fanhunter.UI.BorrarName", { name: i.name }), tr("fanhunter.UI.NoSePuedeDeshacer"))) await i.delete(); },
      irA(_e, el) { this.element.querySelector(`[data-seccion="${el.dataset.a}"]`)?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); }
    })
  };
  editando = false;
  async _prepareContext(o) {
    const c = await super._prepareContext(o), d = this.document;
    return Object.assign(c, { doc: d, source: d._source, system: d.system, editable: this.isEditable, editando: this.editando && this.isEditable, esDJ: game.user.isGM });
  }
};
const itemDe = (h, el) => h.document.items.get(el.closest("[data-item-id]")?.dataset.itemId);

/* ---------- Narizones y personajillos ---------- */

const TIPOS_NUEVOS = { arma: "Arma nueva", superpoder: "Superpoder nuevo", cona: "Coña nueva", tara: "Tara nueva", equipo: "Cachivache", armadura: "Armadura nueva", municion: "Munición nueva", efecto: "Efecto" };
class HojaPersonaje extends Comun(ActorSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: ["fh-personaje"], position: { width: 860, height: 900 },
    actions: unaVezCada({
      tirar(ev, el) { return chequeo(this.document, el.dataset.prueba, { rapido: ev.shiftKey }); },
      atacar(ev, el) { return atacar(this.document, itemDe(this, el), { rapido: ev.shiftKey }); },
      desarmado(ev) { return atacar(this.document, null, { rapido: ev.shiftKey }); },
      recargar(_e, el) { return recargar(this.document, itemDe(this, el)); },
      equipar(_e, el) { const i = itemDe(this, el); i.update({ "system.equipada": !i.system.equipada }); },
      async vestir(_e, el) { const i = itemDe(this, el), pone = !i.system.puesta; await this.document.updateEmbeddedDocuments("Item", this.document.de("armadura").map(a => ({ _id: a.id, "system.puesta": pone && a.id === i.id }))); },
      poder(ev, el) { return usarPoder(this.document, itemDe(this, el), ev); },
      async activar(_e, el) { return activarPoder(this.document, itemDe(this, el)); },
      rasgo(ev, el) { return usarRasgo(this.document, itemDe(this, el), ev); },
      regla() { return usarRegla(this.document); },
      potra(_e, el) { const s = this.document.system.potra, n = Number(el.dataset.n); this.document.update({ "system.potra.value": s.value === n ? n - 1 : n }); },
      canguelo(ev) { return canguelo(this.document, { rapido: ev.shiftKey }); },
      curarse() { return curarse(this.document); }, peequis() { return gastarPeequis(this.document); }, tienda() { abrirTienda(this.document); }, crear() { crear(this.document); }, furia() { return enfurecer(this.document); },
      async defensaTotal() { const a = this.document, si = !a.statuses.has("defensaTotal"); await a.poner("defensaTotal", si); if (si) await nota(tr("fanhunter.UI.SeCentraEnDefenderse"), tr("fanhunter.UI.NamePodraUsarDefensaContraTodos", { name: a.name }), { actor: a }); },
      tacticas(ev) { return chequeo(this.document, "habilidad:tacticas", { rapido: ev.shiftKey, dificultad: 10, fija: true, motivo: tr("fanhunter.UI.DarOrdenesAGritos"), despues: { tipo: "tacticas" } }); },
      apagarse(ev) { return chequeo(this.document, "habilidad:cabriolas", { rapido: ev.shiftKey, dificultad: 15, fija: true, motivo: tr("fanhunter.UI.Apagarse"), despues: { tipo: "apagarse" } }); },
      calmarse() { this.document.poner("cables", false); },
      marcha(ev) { return chequeo(this.document, "habilidad:atletismo", { rapido: ev.shiftKey, dificultad: 15, fija: true, motivo: tr("fanhunter.UI.ForzarLaMarchaConAbsurdaEl"), despues: { tipo: "marcha" } }); },
      nuevoItem(_e, el) { const t = el.dataset.tipo; return this.document.createEmbeddedDocuments("Item", [{ name: TIPOS_NUEVOS[t], type: t }], { renderSheet: true }); },
      nuevaEsp(_e, el) { const hab = el.dataset.hab; return enFila(this.document, () => this.document.update({ "system.especialidades": [...this.document.system.toObject().especialidades, { id: foundry.utils.randomID(), hab, nombre: "", dados: 1 }] })); },
      quitarEsp(_e, el) { const id = el.dataset.id; return enFila(this.document, () => this.document.update({ "system.especialidades": this.document.system.toObject().especialidades.filter(e => e.id !== id) })); },
      cantidad(_e, el) { const i = itemDe(this, el), k = i.type === "municion" ? "unidades" : "cantidad"; i.update({ [`system.${k}`]: Math.max(0, i.system[k] + Number(el.dataset.d)) }); },
      usarEquipo(_e, el) { return usarEquipo(this.document, itemDe(this, el)); },
      cloaquero() { return cloaquero(this.document); },
      retrato() { new foundry.applications.apps.ImagePopout({ src: this.document.img, window: { title: this.document.name } }).render({ force: true }); }
    })
  };
  static PARTS = { hoja: { template: `${RUTA}/templates/personaje.hbs`, scrollable: [""] } };

  async _prepareContext(o) {
    const c = await super._prepareContext(o), a = this.document, s = a.system, nj = a.type === "narizon";
    const uso = i => ({ id: i.id, i, titulo: i.titulo, s: i.system, texto: i.system.descripcion, gastable: !!i.system.periodo, periodo: PERIODOS[i.system.periodo] });
    const armadura = a.armadura, arq = a.arquetipo;
    return Object.assign(c, {
      actor: a, nj, arte: game.settings.get(ID, "arte"), arq, regla: arq ? { ...arq.system.regla, html: arq.system.regla.texto, periodoTexto: PERIODOS[arq.system.regla.periodo] } : null,
      pct: porcentaje(a), negativas: s.pupas.value < 0 ? Math.min(100, Math.round(-s.pupas.value / Math.max(1, s.pupas.max) * 100)) : 0, estado: estadoDe(a), estatus: { mindundi: tr("fanhunter.UI.Mindundi"), elite: tr("fanhunter.UI.Elite") },
      treboles: Array.from({ length: Math.min(30, Math.max(s.potra.max, s.potra.value)) }, (_, i) => ({ n: i + 1, lleno: i < s.potra.value })),
      atributos: Object.entries(ATRIBUTOS).map(([k, n]) => ({
        k, n, v: a.atributo(k), base: s.atributos[k], cambia: a.atributo(k) !== s.atributos[k],
        habs: habilidadesDe(k).filter(([, h]) => !h.esp).map(([h, x]) => ({ h, nombre: x.nombre, v: s.habilidades[h], ayuda: tr("fanhunter.UI.AyudaPagPag", { ayuda: x.ayuda, pag: x.pag }) })),
        familias: habilidadesDe(k).filter(([, h]) => h.esp).map(([h, x]) => ({ h, nombre: x.nombre, corto: x.corto, ayuda: tr("fanhunter.UI.AyudaPagPag", { ayuda: x.ayuda, pag: x.pag }), esps: s.especialidades.map((e, i) => ({ ...e, i })).filter(e => e.hab === h) }))
      })),
      armas: a.de("arma").map(i => ({ id: i.id, i, s: i.system, dano: danoTexto(i.system), alcance: i.system.clase === "cuerpo" ? "" : i.system.improvisada ? alcanceTexto([1, 2, 4].map(n => n * (a.atributo("musculos") + s.habilidades.lanzar))) : alcanceTexto(i.system.alcance), especiales: especialesDe(i.system), cargador: i.system.cargador.max > 0, vacio: i.system.cargador.max > 0 && !i.system.cargador.value, tirable: i.system.clase === "arrojadiza" && !i.system.improvisada, municion: i.system.cargada !== "normal" ? MUNICIONES[i.system.cargada] : "", clase: CLASES_ARMA[i.system.clase] })),
      poderes: a.de("superpoder").map(p => ({ ...uso(p), valor: p.valor, activo: p.activo, tipo: ACTIVACIONES[p.activacion], innato: p.activacion === "innato", mejoras: Object.entries(MEJORAS).filter(([k]) => p.system.mejoras[k]).map(([, n]) => n).join(", "), atributo: ATRIBUTOS[p.system.atributo], usable: !!p.system.uso, dados: p.system.clave === "curacion" ? tr("fanhunter.UI.GastadosDeValorDHoy", { gastados: p.valor - p.system.gastados, valor: p.valor }) : "" })),
      conas: a.de("cona").map(uso), taras: a.de("tara").map(uso), efectos: a.de("efecto").map(uso),
      armaduras: a.de("armadura").map(i => ({ id: i.id, i, s: i.system, tipo: CATEGORIAS_ARMADURA[i.system.categoria] })), municiones: a.de("municion"), equipo: a.de("equipo").map(i => ({ id: i.id, i, s: i.system, usable: ["droga", "plastico"].includes(i.system.clave), titulo: i.titulo })),
      proteccion: a.protecciones.map(p => `${p.categoria}${p.valor}`).join(" + "), panoja: miles(s.panoja), carga: { "": tr("fanhunter.UI.Ligero"), cargado: tr("fanhunter.UI.Cargado1d"), doblao: tr("fanhunter.UI.Doblao2d") }, cargaMax: cargaMaxima(s.atributos.musculos, s.habilidades.atletismo), aguante: aguante(a),
      puedeFuria: a.tiene("furia-berserker"), berserker: a.statuses.has("berserker"), enllamas: a.statuses.has("enllamas"), cables: a.statuses.has("cables"), defensaTotal: a.statuses.has("defensaTotal"), hayTacticas: s.habilidades.tacticas > 0,
      vacio: nj && !s.creado, html: { notas: await enriquecer(s.notas, a), apuntes: await enriquecer(s.apuntes, a) }, desarmado: icono("desarmado"), cloaquero: s.cloaquero && this.isEditable
    });
  }
  _onRender(c, o) {
    super._onRender(c, o);
    if (!this.element.dataset.fh) {
      this.element.dataset.fh = "1";
      this.element.addEventListener("change", ev => {
        const { esp, k, pupas, item, campo } = ev.target.dataset, v = ev.target.value;
        if (esp) { ev.stopPropagation(); enFila(this.document, () => this.document.update({ "system.especialidades": this.document.system.toObject().especialidades.map(e => (e.id === esp ? { ...e, [k]: k === "dados" ? Math.max(0, Number(v) || 0) : v } : e)) })); }
        else if (pupas !== undefined) { ev.stopPropagation(); const n = /^[+-]/.test(v.trim()) ? this.document.system.pupas.value + Number(v) : Number(v); if (Number.isFinite(n)) this.document.update({ "system.pupas.value": Math.min(this.document.system.pupas.max, Math.trunc(n)) }); }
        else if (item) { ev.stopPropagation(); this.document.items.get(item)?.update({ [campo]: Number(v) || 0 }); }
      }, true);
    }
    // La barra pasa de donde estaba a donde está, para que se vea el golpe.
    const barra = this.element.querySelector(".fh-vida i");
    if (barra && this.antes !== undefined && this.antes !== c.pct) { barra.style.width = `${this.antes}%`; void barra.offsetWidth; barra.style.width = `${c.pct}%`; }
    this.antes = c.pct;
  }
  /** Arrastrar habilidades y atributos a la barra de macros. */
  _onDragStart(ev) {
    const p = ev.currentTarget.dataset?.prueba;
    if (!p) return super._onDragStart(ev);
    const r = this.document.reserva(p);
    ev.dataTransfer.setData("text/plain", JSON.stringify({ type: "FanhunterPrueba", uuid: this.document.uuid, prueba: p, nombre: r?.nombre ?? "" }));
  }
  async _onDropItem(ev, item) {
    if (!this.isEditable) return;
    if (item.parent !== this.document) {
      if (item.type === "arquetipo" && this.document.arquetipo) await this.document.arquetipo.delete();
      if (["cona", "tara", "superpoder"].includes(item.type) && !item.system.multiple && this.document.items.some(i => i.type === item.type && i.system.clave === item.system.clave)) return avisar(tr("fanhunter.UI.NameSoloSePuedeCogerUna", { name: item.name }));
      if (item.type === "superpoder") { // Entra con el valor de su atributo (46).
        const o = item.toObject();
        o.system.dados = this.document.system.atributos[o.system.atributo];
        return this.document.createEmbeddedDocuments("Item", [o]);
      }
    }
    return super._onDropItem(ev, item);
  }
}
export class HojaNarizon extends HojaPersonaje { static DEFAULT_OPTIONS = { classes: ["fh-narizon"], window: { icon: "fa-solid fa-user-secret" } }; }
export class HojaPersonajillo extends HojaPersonaje { static DEFAULT_OPTIONS = { classes: ["fh-personajillo"], position: { width: 780, height: 820 }, window: { icon: "fa-solid fa-users" } }; }

const estadoDe = a => ["muerto", "coma", "inconsciente", "machacado"].map(e => (a.statuses.has(e) ? { muerto: tr("fanhunter.UI.Muerto"), coma: tr("fanhunter.UI.EnComa"), inconsciente: tr("fanhunter.UI.Inconsciente"), machacado: tr("fanhunter.UI.Machacado") }[e] : "")).find(Boolean) ?? (a.system.pupas.value <= 0 ? tr("fanhunter.UI.EnLasUltimas") : a.system.pupas.value < a.system.pupas.max ? "Herido" : "Entero");
export const especialesDe = s => Object.entries(ESPECIALES).filter(([k]) => s.especiales[k]).map(([k, e]) => ({ nombre: e.valor ? `${e.nombre} ${s.especiales[k]}` : e.nombre, ayuda: e.ayuda }));

/* ---------- Usar cosas ---------- */

export async function activarPoder(actor, p) {
  if (p.activacion === "innato") return avisar(tr("fanhunter.UI.NameEsInnatoEstaSiempreActivo", { name: p.name }));
  const pone = !p.system.activo;
  if (pone && p.activacion === "concentrado" && actor.concentrado && actor.concentrado !== p) { await actor.concentrado.update({ "system.activo": false }); avisar(tr("fanhunter.UI.SoloPuedesMantenerUnSuperpoderConcentrad")); }
  await p.update({ "system.activo": pone });
  return nota(p.titulo, pone ? `${actor.name} lo activa.${p.activacion === "concentrado" ? tr("fanhunter.UI.MientrasSeConcentre1dATodo") : ""}` : `${actor.name} lo desactiva.`, { actor });
}
export async function usarPoder(actor, p, ev = {}) {
  const s = p.system;
  if (s.clave === "curacion") return curarse(actor);
  if (s.uso === "ataque") return atacar(actor, p, { rapido: ev.shiftKey });
  if (s.clave === "telekinesis" && await dialogo(p.titulo, `<p>${tr("fanhunter.UI.QueHacesConLaTelekinesis")}</p>`, [boton("mover", tr("fanhunter.UI.MoverAlgoOAAlguien"), "fa-hand-sparkles", () => "mover"), boton("golpear", tr("fanhunter.UI.GolpearConEllo"), "fa-hand-fist", () => "golpear")]) === "golpear") return atacar(actor, p, { rapido: ev.shiftKey });
  if (!p.activo && p.activacion !== "innato") await activarPoder(actor, p);
  return chequeo(actor, `poder:${p.id}`, { rapido: ev.shiftKey, dificultad: s.dificultad, competir: s.uso === "competicion", contra: s.contra || undefined, motivo: p.titulo });
}
export async function usarRasgo(actor, i, ev = {}) {
  const s = i.system;
  if (s.periodo && s.usado) return avisar(tr("fanhunter.UI.NameYaLaHasUsadoP", { name: i.name, p: PERIODOS[s.periodo].toLowerCase() }));
  if (s.clave === "furia-berserker") return enfurecer(actor);
  if (s.clave === "pastoso") return abrirTienda(actor);
  if (s.clave === "enciclopedia-viviente") {
    const n = await dialogo(i.name, `<label class="fh-campo"><span>${tr("fanhunter.UI.DeQueSabesDeRepente")}</span><input type="text" name="n" autofocus></label>`, [boton("ok", tr("fanhunter.UI.SaberloTodo"), "fa-book", (_e, b) => b.form.elements.n.value.trim(), { default: true })]);
    if (!n) return;
    await actor.update({ "system.especialidades": [...actor.system.toObject().especialidades, { id: foundry.utils.randomID(), hab: "culturilla", nombre: n, dados: 5, temporal: true }] });
    await i.update({ "system.usado": true });
    return nota(i.name, tr("fanhunter.UI.NameTieneCulturillaNA5d", { name: actor.name, n }), { actor });
  }
  if (s.periodo) await i.update({ "system.usado": true });
  if (s.chequeo === "canguelo") return canguelo(actor, { rapido: ev.shiftKey, dificultad: s.dificultad, fobia: true, motivo: i.titulo });
  if (s.chequeo) return chequeo(actor, s.chequeo, { rapido: ev.shiftKey, dificultad: s.dificultad, motivo: i.titulo, ...({ "cruce-de-cables": { despues: { tipo: "cables" } }, fanpiro: { despues: { tipo: "fanpiro" } } }[s.clave] ?? {}) });
  return nota(i.titulo, "", { actor, html: s.descripcion });
}
export async function usarRegla(actor) {
  const a = actor.arquetipo, r = a?.system.regla;
  if (!r) return;
  if (a.system.clave === "mercenario") return batallitas(actor);
  if (r.periodo && r.usado) return avisar(tr("fanhunter.UI.NombreYaLaHasUsadoP", { nombre: r.nombre, p: PERIODOS[r.periodo].toLowerCase() }));
  if (a.system.clave === "megafan") return avisar(tr("fanhunter.UI.FanboyismoSeMarcaEnElDialogo"));
  if (r.periodo) {
    if (!await confirmar(r.nombre, tr("fanhunter.UI.PeriodoLaUsasAhora", { periodo: PERIODOS[r.periodo] }))) return;
    await a.update({ "system.regla.usado": true });
  }
  await nota(r.nombre, "", { actor, html: r.texto, minutos: r.minutos || 0 });
  if (a.system.chequeo) return chequeo(actor, `atributo:${a.system.chequeo}`, { dificultad: 15, motivo: r.nombre });
}
async function batallitas(actor) {
  const p = await game.packs.get(`${ID}.conas`)?.getDocuments() ?? [], l = p.filter(c => ["armas-improvisadas", "asesino-nato", "nervios-de-acero", "no-hay-dolor"].includes(c.system.clave) && !actor.items.some(i => i.type === "cona" && !i.system.temporal && i.system.clave === c.system.clave));
  const k = await dialogo("Batallitas", `<p>${tr("fanhunter.UI.AlEmpezarLaSesionEligeQue")}</p>${l.map((c, i) => `<label class="fh-check"><input type="radio" name="c" value="${c.id}" ${i ? "" : "checked"}><span><b>${esc(c.name)}</b>${c.system.descripcion}</span></label>`).join("")}`, [boton("ok", "Elegir", "fa-medal", (_e, b) => b.form.elements.c.value, { default: true })]);
  const c = l.find(x => x.id === k);
  if (!c) return;
  const viejas = actor.de("cona").filter(i => i.system.temporal).map(i => i.id), o = c.toObject();
  delete o._id;
  o.system.temporal = true; o.system.detalle = "Batallitas";
  if (viejas.length) await actor.deleteEmbeddedDocuments("Item", viejas);
  await actor.createEmbeddedDocuments("Item", [o]);
  return nota("Batallitas", tr("fanhunter.UI.NameTieneName2DuranteEstaSesion", { name: actor.name, name2: c.name }), { actor });
}
async function usarEquipo(actor, i) {
  if (i.system.clave === "plastico") return chequeo(actor, "habilidad:explosivos", { dificultad: 10, motivo: tr("fanhunter.UI.ColocarName", { name: i.name }) });
  const ya = actor.de("efecto").find(e => e.name.startsWith("Drogas de combate"));
  if (ya) { // Se le pasa: a ver si hay bajona.
    const ambito = ya.system.ambito;
    await ya.delete();
    return chequeo(actor, "atributo:agallas", { rapido: true, dificultad: 10, fija: true, motivo: tr("fanhunter.UI.SePasaElEfectoDeLas"), despues: { tipo: "bajona", ambito } });
  }
  const k = await dialogo(i.name, `<label class="fh-campo"><span>${tr("fanhunter.UI.AtributoQueSube1dDurante8")}</span><select name="k">${Object.entries(ATRIBUTOS).map(([k, n]) => `<option value="${k}"${n === i.system.detalle ? " selected" : ""}>${n}</option>`).join("")}</select></label>`, [boton("ok", tr("fanhunter.UI.Metersela"), "fa-syringe", (_e, b) => b.form.elements.k.value, { default: true })]);
  if (!k) return;
  await actor.createEmbeddedDocuments("Item", [{ name: tr("fanhunter.UI.DrogasDeCombateK", { k: ATRIBUTOS[k] }), type: "efecto", img: i.img, system: { ambito: `atributo:${k}`, dados: 1, duracion: "8 horas" } }]);
  if (i.system.cantidad > 1) await i.update({ "system.cantidad": i.system.cantidad - 1 }); else await i.delete();
  return nota(i.name, tr("fanhunter.UI.N1dAKDurante8Horas", { k: ATRIBUTOS[k] }), { actor });
}
/** Superpoder al azar de los mutazoides (208). */
async function cloaquero(actor) {
  const claves = ["armadura", "autonomia", "multiformidad", "regeneracion", "toque", "trepar-muros"], pack = await game.packs.get(`${ID}.superpoderes`)?.getDocuments() ?? [], detalles = { autonomia: tr("fanhunter.UI.RespirarBajoElAgua"), toque: "venenoso" };
  const viejos = actor.de("superpoder").map(i => i.id), salen = [];
  for (let i = 0; i < (actor.elite ? 2 : 1); i++) salen.push(claves[(await tirarDados(1, false)).total - 1]);
  const doble = salen.length === 2 && salen[0] === salen[1], items = [...new Set(salen)].map(k => { const o = pack.find(p => p.system.clave === k).toObject(); delete o._id; o.system.dados = actor.system.atributos[o.system.atributo] + (doble ? 2 : 0); o.system.detalle = detalles[k] ?? ""; return o; });
  if (viejos.length) await actor.deleteEmbeddedDocuments("Item", viejos);
  await actor.createEmbeddedDocuments("Item", items);
  return ui.notifications.info(tr("fanhunter.UI.SuperpoderCloaqueroPP2", { p: items.map(i => i.name).join(" y "), p2: doble ? tr("fanhunter.UI.Con2d") : "" }));
}

/* ---------- Vehículos ---------- */

export class HojaVehiculo extends Comun(ActorSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: ["fh-vehiculo"], position: { width: 600, height: 640 }, window: { icon: "fa-solid fa-car-side" },
    actions: unaVezCada({
      async conducir(ev) { const a = await fromUuid(this.document.system.conductor); const e = a && vehiculosDe(a)[0]; if (!a) return avisar(tr("fanhunter.UI.SueltaAquiAlNarizonQueConduce")); return chequeo(a, e ? `especialidad:${e.id}` : "atributo:reflejos", { rapido: ev.shiftKey, motivo: tr("fanhunter.UI.ConducirName", { name: this.document.name }) }); },
      async marcha(ev) { const a = await fromUuid(this.document.system.conductor); const e = a && vehiculosDe(a)[0]; if (!a) return avisar(tr("fanhunter.UI.SueltaAquiAlNarizonQueConduce")); return chequeo(a, e ? `especialidad:${e.id}` : "atributo:reflejos", { rapido: ev.shiftKey, dificultad: 15, fija: true, motivo: tr("fanhunter.UI.ForzarLaMarchaConName", { name: this.document.name }), despues: { tipo: "marcha" } }); },
      bajar() { this.document.update({ "system.conductor": "" }); }
    })
  };
  static PARTS = { hoja: { template: `${RUTA}/templates/vehiculo.hbs`, scrollable: [""] } };
  async _prepareContext(o) {
    const c = await super._prepareContext(o), s = this.document.system, k = s.conductor ? await fromUuid(s.conductor).catch(() => null) : null;
    return Object.assign(c, { pct: porcentaje(this.document), saco: s.velocidad.asalto * 3, conductor: k, html: { descripcion: await enriquecer(s.descripcion, this.document) } });
  }
  async _onDropActor(_e, actor) { if (this.isEditable && actor.esPersonaje) return this.document.update({ "system.conductor": actor.uuid }); }
}
const vehiculosDe = a => a.system.especialidades.filter(e => e.hab === "vehiculos").sort((x, y) => y.dados - x.dados);

/* ---------- Objetos ---------- */

const NOMBRES = { arquetipo: "Arquetipo", superpoder: "Superpoder", cona: "Coña", tara: "Tara", arma: "Arma", armadura: "Armadura", municion: "Munición", equipo: "Equipo", efecto: "Efecto" };
export class HojaObjeto extends Comun(ItemSheetV2) {
  static DEFAULT_OPTIONS = { classes: ["fh-objeto"], position: { width: 560, height: 640 }, window: { icon: "fa-solid fa-tag" } };
  static PARTS = { hoja: { template: `${RUTA}/templates/objeto.hbs`, scrollable: [""] } };
  async _prepareContext(o) {
    const c = await super._prepareContext(o), i = this.document, s = i.system, t = i.type;
    return Object.assign(c, {
      item: i, tipo: NOMBRES[t], es: { [t]: true }, rasgo: t === "cona" || t === "tara", html: await enriquecer(s.descripcion, i), regla: t === "arquetipo" ? await enriquecer(s.regla.texto, i) : "",
      ATRIBUTOS, ACTIVACIONES, PERIODOS, CLASES_ARMA, CATEGORIAS_ARMA, CATEGORIAS_ARMADURA, MUNICIONES, EQUIPO, valor: i.valor,
      especiales: t === "arma" ? Object.entries(ESPECIALES).map(([k, e]) => ({ k, ...e, v: s.especiales[k] })) : [], mejoras: t === "superpoder" ? Object.entries(MEJORAS).map(([k, n]) => ({ k, n, v: s.mejoras[k] })) : [],
      obligatorias: t === "arquetipo" ? s.obligatorios.map(k => HABILIDADES[k]?.nombre).join(", ") : "", ambitos: { todo: "Todo", ...Object.fromEntries(Object.entries(ATRIBUTOS).map(([k, n]) => [`atributo:${k}`, n])), ...Object.fromEntries(Object.entries(HABILIDADES).map(([k, h]) => [`habilidad:${k}`, h.nombre])) }
    });
  }
}

registraDatos({ TIPOS_NUEVOS, NOMBRES });
