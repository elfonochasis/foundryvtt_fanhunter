/** Creación de narizones (15-34): una sola ventana con los seis pasos y las cuentas siempre a la vista. */
import { ATRIBUTOS, HABILIDADES, ID, RUTA, habilidadesDe } from "./config.mjs";
import { revisarCreacion } from "./reglas.mjs";
import { avisar, confirmar, nota, tirarDados, unaVezCada } from "./tarjetas.mjs";
import { t as tr } from "./i18n.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;
const cargar = async p => (await game.packs.get(`${ID}.${p}`)?.getDocuments() ?? []).sort((a, b) => a.name.localeCompare(b.name, "es"));

export class Creacion extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    classes: [ID, "fh-hoja", "fh-creacion"], tag: "form", position: { width: 860, height: 820 }, window: { title: "fanhunter.UI.CreacionDeNarizones", icon: "fa-solid fa-user-plus", resizable: true },
    actions: unaVezCada({
      paso(_e, el) { const { que, clave, d } = el.dataset, o = que === "esp" ? this.e.especialidades[clave] : this.e[que], k = que === "esp" ? "dados" : clave, [min, max] = que === "atributos" ? [1, 5] : [0, 9]; o[k] = Math.max(min, Math.min(max, (o[k] ?? 0) + Number(d))); this.render(); },
      arquetipo(_e, el) { this.e.arquetipo = el.dataset.uuid; this.render(); },
      nuevaEsp(_e, el) { this.e.especialidades.push({ hab: el.dataset.hab, nombre: "", dados: 1 }); this.render(); },
      quitar(_e, el) { this.e[el.dataset.que].splice(Number(el.dataset.i), 1); this.render(); },
      terminar() { return this.#terminar(); }
    })
  };
  static PARTS = { hoja: { template: `${RUTA}/templates/creacion.hbs`, scrollable: [""] } };

  constructor(o) {
    super(o);
    this.actor = o.actor;
    this.e = { concepto: o.actor.system.concepto, detalle: "", atributos: Object.fromEntries(Object.keys(ATRIBUTOS).map(k => [k, 1])), habilidades: {}, especialidades: [], arquetipo: "", poderes: [], conas: [], taras: [] };
  }
  async #docs() { return this.docs ??= { arquetipos: await cargar("arquetipos"), poderes: await cargar("superpoderes"), conas: await cargar("conas"), taras: await cargar("taras") }; }
  #cuentas(d) {
    const a = d.arquetipos.find(x => x.uuid === this.e.arquetipo), regalo = a?.system.regalo ?? "", de = (l, x) => l.find(i => i.uuid === x.uuid);
    const poderes = this.e.poderes.map(p => ({ ...p, doc: de(d.poderes, p) })), conas = this.e.conas.map(c => ({ ...c, doc: de(d.conas, c) })), taras = this.e.taras.map(t => ({ ...t, doc: de(d.taras, t) }));
    const rp = d.poderes.find(p => p.system.clave === regalo), rc = d.conas.find(c => c.system.clave === regalo);
    const r = revisarCreacion({
      atributos: this.e.atributos, habilidades: this.e.habilidades, especialidades: this.e.especialidades, arquetipo: a?.system ?? null, poderes: poderes.map(p => ({ coste: p.doc.system.coste })),
      conas: conas.map(c => ({ clave: c.doc.system.clave })), taras: taras.map(t => ({ clave: t.doc.system.clave })), superatributos: conas.filter(c => c.doc.system.clave === "superatributo" && c.detalle).map(c => c.detalle)
    });
    return { a, r, poderes, conas, taras, rp, rc };
  }
  async _prepareContext() {
    const d = await this.#docs(), { a, r, poderes, conas, taras, rp, rc } = this.#cuentas(d);
    const fila = x => ({ uuid: x.uuid, nombre: x.name, coste: x.system.coste, html: x.system.descripcion });
    return {
      actor: this.actor, e: this.e, r, arquetipo: a, libre: r.total - r.gastados - r.deLibres, ATRIBUTOS,
      arquetipos: d.arquetipos.map(x => ({ uuid: x.uuid, nombre: x.name, img: game.packs.get(`${ID}.arquetipos`).index.get(x.id)?.img ?? x.img, sel: x === a, html: x.system.descripcion, regla: x.system.regla.nombre })),
      atributos: Object.entries(ATRIBUTOS).map(([k, n]) => ({
        k, n, v: this.e.atributos[k], total: r.atributos[k],
        habs: habilidadesDe(k).map(([h, x]) => ({
          h, ...x, obligatoria: a?.system.obligatorios.includes(h), innata: r.innatas[h] ?? 0, dados: this.e.habilidades[h] ?? 0, total: (this.e.habilidades[h] ?? 0) + (r.innatas[h] ?? 0),
          esps: this.e.especialidades.map((s, i) => ({ ...s, i })).filter(s => s.hab === h)
        }))
      })),
      poderes: poderes.map(p => ({ ...p, nombre: p.doc.name, coste: p.doc.system.coste, pide: p.doc.system.pide, html: p.doc.system.descripcion })), regaloPoder: rp?.name, regaloCona: rc?.name, regaloPide: (rp ?? rc)?.system.pide,
      conas: conas.map(c => ({ ...c, nombre: c.doc.name, pide: c.doc.system.pide, atributo: c.doc.system.clave === "superatributo", html: c.doc.system.descripcion })), taras: taras.map(t => ({ ...t, nombre: t.doc.name, pide: t.doc.system.pide, html: t.doc.system.descripcion })),
      menuPoderes: d.poderes.map(fila), menuConas: d.conas.map(fila), menuTaras: d.taras.map(fila), lista: r.faltas.length === 0, esDJ: game.user.isGM
    };
  }
  _onRender(c, o) {
    super._onRender(c, o);
    if (this.element.dataset.fh) return;
    this.element.dataset.fh = "1";
    this.element.addEventListener("submit", ev => ev.preventDefault());
    this.element.addEventListener("change", async ev => {
      const { campo, que, i, anade } = ev.target.dataset, v = ev.target.value;
      if (campo) this.e[campo] = v;
      else if (que) this.e[que][i][que === "especialidades" ? "nombre" : "detalle"] = v;
      else if (anade && v) {
        const d = await this.#docs(), doc = d[anade].find(x => x.uuid === v);
        if (!doc.system.multiple && this.e[anade].some(x => x.uuid === v)) return avisar(tr("fanhunter.UI.NameSoloSePuedeCogerUna", { name: doc.name })), this.render();
        this.e[anade].push({ uuid: v, detalle: "" });
      } else return;
      this.render();
    });
  }
  async #terminar() {
    const d = await this.#docs(), { a, r, poderes, conas, taras, rp, rc } = this.#cuentas(d);
    if (r.faltas.length && !(game.user.isGM && await confirmar(tr("fanhunter.UI.AunFaltanCosas"), tr("fanhunter.UI.PTerminarDeTodasFormas", { p: r.faltas.join(" ") })))) return avisar(r.faltas[0]);
    if (!a) return;
    const dado = (doc, detalle = "") => { const o = doc.toObject(); delete o._id; o.system.detalle = detalle; return o; };
    const conValor = p => { const o = dado(p.doc, p.detalle); o.system.dados = r.atributos[o.system.atributo]; return o; }; // El valor de salida es el del atributo (46).
    const items = [dado(a, this.e.detalle), ...poderes.map(conValor), ...(rp ? [conValor({ doc: rp, detalle: this.e.regalo ?? "" })] : []), ...(rc ? [dado(rc, this.e.regalo ?? "")] : []),
      ...conas.map(c => dado(c.doc, c.doc.system.clave === "superatributo" ? ATRIBUTOS[c.detalle] : c.detalle)), ...taras.map(t => dado(t.doc, t.detalle))];
    const viejos = this.actor.items.filter(i => ["arquetipo", "superpoder", "cona", "tara"].includes(i.type)).map(i => i.id);
    if (viejos.length) await this.actor.deleteEmbeddedDocuments("Item", viejos);
    const habilidades = Object.fromEntries(Object.keys(HABILIDADES).filter(k => !HABILIDADES[k].esp).map(k => [k, (this.e.habilidades[k] ?? 0) + (r.innatas[k] ?? 0)]));
    await this.actor.createEmbeddedDocuments("Item", items);
    await this.actor.update({ "system.concepto": this.e.concepto, "system.atributos": r.atributos, "system.habilidades": habilidades, "system.creado": true,
      "system.especialidades": this.e.especialidades.filter(x => x.dados > 0).map(x => ({ id: foundry.utils.randomID(), hab: x.hab, nombre: x.nombre.trim(), dados: x.dados, temporal: false })) });
    await this.actor.update({ "system.pupas.value": this.actor.system.pupas.max, "system.potra.value": this.actor.system.potra.max });
    await this.close();
    await pasta(this.actor);
    this.actor.sheet?.render({ force: true });
  }
}
/** Sexto paso: Carisma x1.000, o 10.000 fijos si lo permite el Animador (33). Pastoso lo multiplica por diez. */
export async function pasta(actor) {
  const por = actor.tiene("pastoso") ? 10 : 1;
  let n = 10000, rolls = "";
  if (!game.settings.get(ID, "pastaFija")) { const t = await tirarDados(actor.system.atributos.carisma); if (t.roll && game.dice3d) await game.dice3d.showForRoll(t.roll, game.user, true); n = t.total * 1000; rolls = tr("fanhunter.UI.ChequeoDeCarismaPTotal", { p: t.dados.join(" + "), total: t.total }); }
  await actor.update({ "system.panoja": n * por });
  return nota(tr("fanhunter.UI.YaEstaListo"), tr("fanhunter.UI.RollsNameEmpiezaConPorMegadicks", { rolls, name: actor.name, por: new Intl.NumberFormat("es", { useGrouping: "always" }).format(n * por), max: actor.system.pupas.max, parada: actor.system.parada, max2: actor.system.potra.max }), { actor });
}
export const crear = actor => new Creacion({ actor, id: `fanhunter-creacion-${actor.id}` }).render({ force: true });
