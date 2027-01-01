// Imitación mínima de Foundry para ejecutar el sistema fuera del navegador. Solo lo que usa Fanhunter.
import fs from "node:fs";
import Handlebars from "handlebars";
import { compendios } from "../tools/compendios.mjs";
import { i18n, localize } from "./i18n-simulado.mjs";

const raiz = new URL("..", import.meta.url).pathname;
const get = (o, r) => r.split(".").reduce((a, k) => a?.[k], o);
const set = (o, r, v) => { const p = r.split("."), u = p.pop(); let a = o; for (const k of p) a = a[k] ??= {}; a[u] = v; };
const esObj = v => v && typeof v === "object" && !Array.isArray(v);
const mezclar = (a, b) => { for (const [k, v] of Object.entries(b)) { if (k.includes(".")) { const e = {}; set(e, k, v); mezclar(a, e); } else if (esObj(v) && esObj(a[k])) mezclar(a[k], v); else a[k] = v; } return a; };
const clon = v => v === undefined ? v : structuredClone(v);

class Campo { constructor(o = {}) { this.o = o; } inicial() { return clon(this.o.initial); } limpia(v) { return v === undefined ? this.inicial() : v; } }
class Numero extends Campo {
  limpia(v) {
    if ((v === null || (v === undefined && this.o.initial === null)) && this.o.nullable) return null;
    v ??= this.inicial();
    if (typeof v !== "number" || Number.isNaN(v)) throw new Error(`no es un número: ${v}`);
    if (v < (this.o.min ?? -Infinity) || (this.o.integer && !Number.isInteger(v)) || (this.o.choices && !this.o.choices.includes(v))) throw new Error(`valor no admitido: ${v}`);
    return v;
  }
}
class Texto extends Campo { limpia(v) { v ??= this.inicial(); if (typeof v !== "string") throw new Error(`no es texto: ${v}`); const c = typeof this.o.choices === "function" ? this.o.choices() : this.o.choices; if (c && !c.includes(v)) throw new Error(`opción no válida: ${v}`); return v; } }
class Si extends Campo { limpia(v) { v ??= this.inicial(); if (typeof v !== "boolean") throw new Error(`no es sí o no: ${v}`); return v; } }
class Esquema extends Campo { constructor(c) { super(); this.fields = c; } limpia(v = {}) { for (const k of Object.keys(v)) if (!(k in this.fields)) throw new Error(`campo desconocido: ${k}`); return Object.fromEntries(Object.entries(this.fields).map(([k, f]) => { try { return [k, f.limpia(v[k])]; } catch (e) { throw new Error(`${k}: ${e.message}`); } })); } }
class Lista extends Campo { constructor(c, o) { super(o); this.c = c; } limpia(v = this.inicial()) { if (!Array.isArray(v)) throw new Error("no es una lista"); return v.map(x => this.c.limpia(x)); } inicial() { return clon(this.o.initial ?? []); } }
class TypeDataModel { static get schema() { return new Esquema(this.defineSchema()); } toObject() { return clon(this.parent._source.system); } }
class Coleccion extends Map {
  filter(f) { return [...this.values()].filter(f); } find(f) { return this.filter(f)[0]; } map(f) { return [...this.values()].map(f); } some(f) { return this.filter(f).length > 0; }
  get contents() { return [...this.values()]; } [Symbol.iterator]() { return this.values(); }
}

let cuenta = 0;
const id = () => `id${String(++cuenta).padStart(14, "0")}`;
const registro = new Map();
class Documento {
  constructor(datos, padre = null) {
    this.id = datos._id ?? id(); this.parent = padre;
    this._source = clon(datos); this._source.flags ??= {}; this._source.system ??= {};
    this._source.img ??= this.constructor.getDefaultArtwork?.(datos).img;
    this.preparar(); registro.set(this.uuid, this);
  }
  get uuid() { return `${this.parent ? `${this.parent.uuid}.` : ""}${this.documentName}.${this.id}`; }
  get name() { return this._source.name; } get type() { return this._source.type; } get img() { return this._source.img; } get flags() { return this._source.flags; } get sort() { return this._source.sort ?? 0; }
  get isOwner() { return game.user.isGM || this.dueno === game.user || !!this.parent?.isOwner; }
  get hasPlayerOwner() { return !!this.dueno; }
  testUserPermission(u) { return u.isGM || this.dueno === u; }
  preparar() {
    if (this.documentName === "Actor") { this.items ??= new Coleccion(); this.statuses ??= new Set(); }
    const M = CONFIG[this.documentName]?.dataModels?.[this.type]; if (!M) return;
    this._source.system = M.schema.limpia(this._source.system);
    this.system = Object.assign(new M(), clon(this._source.system)); this.system.parent = this;
    this.system.prepareDerivedData?.();
  }
  updateSource(d) { mezclar(this._source, clon(d)); this.preparar(); }
  toObject() { return { ...clon(this._source), _id: this.id }; } getFlag(a, k) { return this.flags[a]?.[k]; } setFlag(a, k, v) { return this.update({ [`flags.${a}.${k}`]: v }); }
  async delete() { this.parent ? this.parent.items.delete(this.id) : game.actors.delete(this.id); this.parent?.preparar(); }
  async update(d, o = {}) {
    if (!this.isOwner) throw new Error(`${game.user.name} no puede modificar ${this.name}`);
    const c = mezclar({}, clon(d)); await this._preUpdate?.(c, o, game.userId); mezclar(this._source, clon(d)); this.preparar(); this.parent?.preparar(); await this._onUpdate?.(c, o, game.userId); return this;
  }
}
class Item extends Documento { get documentName() { return "Item"; } get actor() { return this.parent; } _onUpdate() {} }
class Actor extends Documento {
  constructor(d) { super({ ...d, items: undefined }); for (const i of d.items ?? []) this.#mete(i); this.preparar(); if (!d.pack) game.actors.set(this.id, this); }
  items = this.items; statuses = this.statuses;
  get token() { return null; } getActiveTokens() { return []; }
  get documentName() { return "Actor"; }
  #mete(i) { const x = new CONFIG.Item.documentClass(i, this); this.items.set(x.id, x); return x; }
  async createEmbeddedDocuments(_, l) { const r = l.map(i => this.#mete({ ...clon(i), _id: undefined })); this.preparar(); return r; }
  async updateEmbeddedDocuments(_, l) { for (const { _id, ...d } of l) await this.items.get(_id).update(d); }
  async deleteEmbeddedDocuments(_, l) { for (const i of l) if (!this.items.delete(i)) throw new Error("no existe"); this.preparar(); }
  async toggleStatusEffect(s, { active }) { active ? this.statuses.add(s) : this.statuses.delete(s); }
  _onUpdate() {} async _preUpdate() {} async _preCreate() {}
}
class Combat {}
class ChatMessage extends Documento {
  constructor(d) { super({ ...d, rolls: undefined }); this.author = game.user; this.rolls = d.rolls ?? []; }
  get documentName() { return "ChatMessage"; } get content() { return this._source.content; }
  get isOwner() { return game.user.isGM || this.author === game.user; }
  static get implementation() { return ChatMessage; }
  static getSpeaker({ actor } = {}) { return { alias: actor?.name }; }
  static async create(d) { JSON.stringify(d.flags); const m = new ChatMessage(d); game.messages.set(m.id, m); return m; }
}

const comoUsuario = async (u, f) => { const a = game.user; game.user = u; game.userId = u.id; try { return await f(); } finally { game.user = a; game.userId = a.id; } };
export const simulador = { dados: [], respuestas: [], avisos: [], pendiente: [] };
class Roll {
  constructor(f) { this.formula = f; const [, n, c, x] = f.match(/(\d+)d(\d+)(x6)?/); Object.assign(this, { n: +n, c: +c, x }); }
  async evaluate() {
    const v = [];
    for (let i = this.n; i > 0; i--) { const d = simulador.dados.shift() ?? 1 + Math.floor(Math.random() * this.c); v.push(d); if (this.x && d === 6) i++; }
    this.total = v.reduce((a, b) => a + b, 0); this.dice = [{ results: v.map(result => ({ result })) }];
    return this;
  }
}
export const director = { id: "gm", name: "Director", isGM: true, character: null, query: (_n, d) => { const quien = game.user; return comoUsuario(director, () => CONFIG.queries["fanhunter.pedir"](d, { user: quien })); } };
export const jugador = { id: "pj", name: "Marta", isGM: false, character: null };

class Hoja { constructor(d = {}) { this.document = d; this.isEditable = true; } async _prepareContext() { return {}; } _onRender() {} render() {} }
const ajustes = new Map(), ganchos = {};
const sincrono = u => registro.get(u) ?? null;
Object.assign(globalThis, {
  Item, Actor, ChatMessage, Roll, Combat, fromUuidSync: sincrono, HTMLElement: class {}, Handlebars: Handlebars.create(), Hooks: { on: (n, f) => { (ganchos[n] ??= []).push(f); }, callAll: (n, ...a) => { for (const f of ganchos[n] ?? []) simulador.pendiente.push(f(...a)); }, once: (n, f) => { if (n === "init") simulador.init = f; } }, canvas: { tokens: { controlled: [] } },
  ui: { notifications: { warn: t => simulador.avisos.push(t), info: t => simulador.avisos.push(t) } }, fromUuid: async u => registro.get(u) ?? null,
  CONFIG: { Actor: { dataModels: {} }, Item: { dataModels: {} }, sounds: {}, queries: {}, statusEffects: [], specialStatusEffects: {}, Combat: {} },
  game: {
    user: director, userId: "gm", actors: new Coleccion(), messages: new Coleccion(), packs: new Map(), i18n, users: { activeGM: director }, keybindings: { register() {} }, combat: null,
    settings: { get: (_a, k) => clon(ajustes.get(k)), set: async (_a, k, v) => { if (!game.user.isGM) throw new Error("solo el DJ escribe ajustes de mundo"); ajustes.set(k, clon(v)); }, register: (_a, k, o) => ajustes.set(k, o.default), registerMenu() {} }
  },
  foundry: {
    abstract: { TypeDataModel }, data: { fields: { NumberField: Numero, StringField: Texto, BooleanField: Si, HTMLField: Texto, SchemaField: Esquema, ArrayField: Lista } },
    utils: { getRoute: r => `/${r}`, fromUuidSync: sincrono, deepClone: v => v == null ? v : clon(v), getProperty: get, hasProperty: (o, r) => get(o, r) !== undefined, randomID: id, escapeHTML: s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])) },
    documents: {}, applications: {
      api: { DialogV2: { wait: async o => { simulador.ultimoDialogo = o; const r = simulador.respuestas.shift(); return typeof r === "function" ? r(o) : r; }, confirm: async () => true }, ApplicationV2: Hoja, HandlebarsApplicationMixin: B => B },
      sheets: { ActorSheetV2: Hoja, ItemSheetV2: Hoja }, ux: { TextEditor: { implementation: { enrichHTML: async v => v } } }, apps: { DocumentSheetConfig: { registerSheet() {} } }, instances: new Map(),
      handlebars: { loadTemplates: async () => {}, renderTemplate: async (r, d) => pintar(r.replace(/^systems\/fanhunter\//, ""), d) }
    }
  }
});
const H = globalThis.Handlebars, SS = H.SafeString;
H.registerHelper({ localize, eq: (a, b) => a === b, not: v => !v, and: (...a) => a.slice(0, -1).every(Boolean), or: (...a) => a.slice(0, -1).some(Boolean), lte: (a, b) => a <= b, gt: (a, b) => a > b, checked: v => (v ? "checked" : ""), disabled: v => (v ? "disabled" : ""), selectOptions: (o, { hash }) => new SS(Object.entries(o).map(([k, v]) => `<option value="${k}" ${k === hash.selected ? "selected" : ""}>${v}</option>`).join("")) });
for (const t of ["mods", "dados"]) H.registerPartial(`systems/fanhunter/templates/parte-${t}.hbs`, fs.readFileSync(`${raiz}templates/parte-${t}.hbs`, "utf8"));
const cache = new Map();
export function pintar(ruta, datos) {
  if (!cache.has(ruta)) cache.set(ruta, H.compile(fs.readFileSync(raiz + ruta, "utf8")));
  return cache.get(ruta)(datos, { allowProtoPropertiesByDefault: true, allowProtoMethodsByDefault: true });
}
const packs = compendios();
export const leerPack = p => packs[p].filter(d => !d._key.startsWith("!folders"));
export async function cargar() {
  await import("../fanhunter.mjs");
  await simulador.init();
  for (const p of ["arquetipos", "superpoderes", "conas", "taras", "equipo", "vehiculos", "personajillos", "tablas", "reglas"]) {
    const K = { vehiculos: "Actor", personajillos: "Actor", tablas: null, reglas: null }[p];
    const docs = leerPack(p).map(d => { if (K === null) return { ...d, id: d._id }; const x = K ? new CONFIG.Actor.documentClass({ ...clon(d), pack: p }) : new CONFIG.Item.documentClass(clon(d)); registro.set(`Compendium.fanhunter.${p}.${x.id}`, x); return x; });
    game.packs.set(`fanhunter.${p}`, { index: new Coleccion(docs.map(d => [d.id, d])), getDocuments: async () => docs, getIndex: async () => docs, getDocument: async i => docs.find(d => d.id === i) });
  }
  const mod = n => import(`../module/${n}.mjs`);
  return Object.assign({}, ...await Promise.all(["config", "reglas", "documentos", "tarjetas", "chequeo", "ataque", "combate", "mesa", "creacion", "hojas"].map(mod)));
}
export const como = comoUsuario;
export const esperar = async () => { while (simulador.pendiente.length) await simulador.pendiente.shift(); };

/** Pulsa un botón de una tarjeta con el usuario actual, por la misma función que prepara el chat. */
export async function pulsar(preparar, mensaje, fh, datos = {}) {
  if (!new RegExp(`data-fh="${fh}"`).test(mensaje.content)) throw new Error(`La tarjeta no tiene ${fh}`);
  let oyente, quitado = false;
  const b = { dataset: { fh, ...datos }, value: datos.valor ?? "", disabled: false, isConnected: true, matches: () => "valor" in datos, remove() { quitado = true; }, addEventListener: (_, f) => { oyente = f; } };
  preparar(mensaje, Object.assign(new HTMLElement(), { classList: { add() {} }, querySelectorAll: q => (q === "[data-fh]" ? [b] : []) }));
  if (quitado || !oyente) return false;
  await oyente({ preventDefault() {}, shiftKey: true });
  await esperar();
  return true;
}
