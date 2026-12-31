import { ATRIBUTOS, CHALADURAS, HABILIDADES, ID, icono } from "./config.mjs";
import { estadoPupas } from "./reglas.mjs";

const RETRATO = { narizon: "narizon", personajillo: "personajillo", vehiculo: "vehiculo" };
const DIBUJO = { arquetipo: "arquetipo", superpoder: "superpoder", cona: "cona", tara: "tara", arma: "arma-de-mano", armadura: "chaleco-antibalas", municion: "municion", equipo: "equipo", efecto: "efecto" };
const PUPAS = ["machacado", "inconsciente", "muerto", "coma"];

export class FHActor extends Actor {
  static getDefaultArtwork(d) { const src = icono(RETRATO[d?.type] ?? "personajillo"); return { img: src, texture: { src } }; }

  async _preCreate(datos, opciones, usuario) {
    if (await super._preCreate(datos, opciones, usuario) === false) return false;
    const nj = this.type === "narizon";
    this.updateSource({ prototypeToken: { actorLink: nj, disposition: nj ? 1 : this.system.bando === "hamijos" ? 1 : -1, bar1: { attribute: "pupas" }, bar2: { attribute: nj ? "potra" : null }, displayBars: 20, displayName: nj ? 30 : 20, ...(datos.prototypeToken ?? {}) } });
  }

  get esPersonaje() { return this.type !== "vehiculo"; }
  get elite() { return !!this.system.elite; }
  de(tipo) { return this.items.filter(i => i.type === tipo).sort((a, b) => a.sort - b.sort); }
  /** ¿Tiene esa coña o tara? */
  tiene(clave) { return this.items.some(i => ["cona", "tara"].includes(i.type) && i.system.clave === clave); }
  poder(clave) { return this.items.find(i => i.type === "superpoder" && i.system.clave === clave) ?? null; }
  poderActivo(clave) { const p = this.poder(clave); return p && p.activo ? p : null; }
  get arquetipo() { return this.items.find(i => i.type === "arquetipo") ?? null; }
  get armadura() { return this.items.find(i => i.type === "armadura" && i.system.puesta) ?? null; }
  get concentrado() { return this.items.find(i => i.type === "superpoder" && i.activacion === "concentrado" && i.system.activo) ?? null; }

  #efectos(ambito) { return this.items.filter(i => i.type === "efecto" && i.system.ambito === ambito).reduce((s, i) => s + i.system.dados, 0); }
  /** Atributo con drogas, bajonas y absorciones encima. */
  atributo(k) { return Math.max(0, this.system.atributos[k] + this.#efectos(`atributo:${k}`)); }

  /** Dados y nombre de una prueba: atributo:x, habilidad:x, especialidad:id o poder:id. */
  reserva(prueba) {
    const [clase, clave] = prueba.split(":"), s = this.system;
    if (clase === "atributo") return { prueba, clase, clave, nombre: ATRIBUTOS[clave], dados: this.atributo(clave), atributo: clave };
    if (clase === "habilidad") return { prueba, clase, clave, nombre: HABILIDADES[clave].nombre, dados: Math.max(0, s.habilidades[clave] + this.#efectos(prueba)), atributo: HABILIDADES[clave].atributo };
    if (clase === "especialidad") {
      const e = s.especialidades.find(e => e.id === clave);
      return e ? { prueba, clase: "habilidad", clave: e.hab, especialidad: e.id, nombre: `${HABILIDADES[e.hab].nombre} (${e.nombre})`, dados: Math.max(0, e.dados + this.#efectos(`habilidad:${e.hab}`)), atributo: HABILIDADES[e.hab].atributo } : null;
    }
    const p = this.items.get(clave);
    return p ? { prueba, clase: "poder", clave, nombre: p.titulo, dados: p.valor, atributo: p.system.atributo } : null;
  }

  /** Piezas que protegen: armadura puesta y superpoder de Armadura. */
  get protecciones() {
    if (!this.esPersonaje) return this.system.proteccion ? [{ valor: this.system.proteccion, categoria: "X" }] : [];
    const a = this.armadura, p = this.poder("armadura");
    return [...(a ? [{ valor: a.system.proteccion, categoria: a.system.categoria }] : []), ...(p ? [{ valor: p.valor * 4, categoria: "X" }] : [])];
  }

  /* ---------- Pupas ---------- */

  async herir(cantidad, { motivo = "" } = {}) {
    if (cantidad <= 0) return 0;
    await this.update({ "system.pupas.value": this.system.pupas.value - cantidad });
    await this.ajuste;
    if (this.esPersonaje && this.system.punteria.asaltos) await this.apuntar(null); // Sufrir daño desconcentra (90).
    if (this.esPersonaje) Hooks.callAll(`${ID}.herido`, this, cantidad, motivo);
    return cantidad;
  }
  async curar(cantidad) {
    const { value, max } = this.system.pupas, nuevo = Math.min(max, value + Math.max(0, cantidad));
    if (nuevo > value) await this.update({ "system.pupas.value": nuevo });
    return Math.max(0, nuevo - value);
  }

  /** Uno detrás de otro: ajustarEstado corre por su cuenta y dos a la vez borrarían el mismo efecto. */
  poner(estado, active = true) { return this.#cola = this.#cola.catch(() => {}).then(() => (this.statuses.has(estado) !== active ? this.toggleStatusEffect(estado, { active }) : null)); }
  #cola = Promise.resolve();

  /** El token sigue a las pupas: machacado, muerto (o en coma, si el modo es Chorra-pulp) y vuelta a la normalidad. */
  async ajustarEstado() {
    const { value, max } = this.system.pupas, e = max > 0 ? estadoPupas(value, max) : "sano", dolor = this.esPersonaje && this.tiene("no-hay-dolor");
    const pulp = this.type === "narizon" && game.settings.get(ID, "modoMuerte") === "chorra";
    const quiere = e === "muerto" ? (pulp ? "coma" : "muerto") : e === "machacado" && !dolor ? (this.statuses.has("inconsciente") ? "inconsciente" : "machacado") : "";
    for (const k of PUPAS) await this.poner(k, k === quiere);
    if (e !== "machacado" && this.statuses.has("sangrando")) await this.poner("sangrando", false);
  }
  _onUpdate(cambios, opciones, usuario) {
    super._onUpdate(cambios, opciones, usuario);
    const h = foundry.utils.getProperty(cambios, "system.pupas.value");
    if (h !== undefined && opciones.fhAntes !== undefined && opciones.fhAntes !== h) this.#flotar(h - opciones.fhAntes);
    if (game.userId === usuario && h !== undefined) this.ajuste = this.ajustarEstado();
  }
  async _preUpdate(cambios, opciones, usuario) {
    if (foundry.utils.hasProperty(cambios, "system.pupas.value")) opciones.fhAntes = this.system.pupas.value;
    return super._preUpdate(cambios, opciones, usuario);
  }
  #flotar(dif) {
    if (!canvas?.ready) return;
    for (const t of this.getActiveTokens()) canvas.interface?.createScrollingText(t.center, dif < 0 ? `${dif} pupas` : `+${dif} pupas`, { anchor: 1, direction: dif < 0 ? 2 : 1, fontSize: 30, fill: dif < 0 ? "#d8372b" : "#3aa7a4", stroke: 0x111111, strokeThickness: 5 });
  }

  /* ---------- Potra ---------- */

  /** Con qué se paga: primero la potra temporal de Tácticas. */
  get potraDisponible() { return this.system.potra.value + this.system.potra.temporal; }
  /** Con un superpoder Concentrado activo, la potra solo vale para sus tiradas (46). */
  potraPara(poder = "") { return this.concentrado && this.concentrado.id !== poder ? 0 : this.potraDisponible; }
  async gastarPotra(n = 1) {
    const { value, temporal } = this.system.potra;
    if (value + temporal < n) return false;
    const t = Math.min(temporal, n);
    await this.update({ "system.potra.temporal": temporal - t, "system.potra.value": value - (n - t) });
    return true;
  }

  async apuntar(blanco) {
    const n = blanco === null ? 0 : this.system.punteria.blanco === blanco ? Math.min(2, this.system.punteria.asaltos + 1) : 1;
    await this.update({ "system.punteria": { asaltos: n, blanco: blanco ?? "" } });
    await this.poner("apuntando", n > 0);
    return n;
  }

  get chaladura() { return CHALADURAS.find(c => this.statuses.has(c)) ?? ""; }
  getRollData() {
    const s = this.system;
    return this.esPersonaje ? { ...s.atributos, ...s.habilidades, pupas: s.pupas.value, potra: s.potra.value } : { pupas: s.pupas.value };
  }
}

export class FHItem extends Item {
  static getDefaultArtwork(d) { return { img: icono(DIBUJO[d?.type] ?? "equipo") }; }
  get titulo() { return this.system.detalle ? `${this.name} (${this.system.detalle})` : this.name; }
  /** Superpoderes: Potencia mejorada suma 1 (63); los innatos están siempre activos. */
  get valor() { return this.system.dados + (this.system.mejoras?.potencia ? 1 : 0); }
  get activacion() { return this.system.activacion === "concentrado" && this.system.mejoras.activacion ? "activado" : this.system.activacion; }
  get activo() { return this.activacion === "innato" || this.system.activo; }
}

/** Los narizones de la partida: los que lleva algún jugador o, si no hay, todos. */
export function njs() {
  const todos = game.actors.filter(a => a.type === "narizon"), con = todos.filter(a => a.hasPlayerOwner);
  return con.length ? con : todos;
}
export function miNarizon() {
  const t = canvas?.tokens?.controlled?.find(t => t.actor?.isOwner && t.actor.esPersonaje)?.actor;
  return t ?? (game.user.character?.esPersonaje ? game.user.character : null) ?? (game.user.isGM ? null : njs().find(a => a.isOwner)) ?? null;
}
