// Cada plantilla se pinta con datos reales y su HTML está bien enganchado.
import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { cargar, leerPack, pintar, simulador as sim } from "./simulador.mjs";
const B = await cargar(), dom = h => new JSDOM(`<form>${h}</form>`).window.document;
const existe = (o, r) => r.split(".").reduce((a, k) => (a === undefined || a === null ? undefined : a[k]), o) !== undefined;
const ficha = async (C, d, t, op = {}) => { const h = Object.assign(new C(d), op); return dom(pintar(`templates/${t}.hbs`, await h._prepareContext({}))); };
function revisar(doc, d, quien) {
  for (const e of doc.querySelectorAll("[name]")) if (e.name !== "name" && !e.getAttribute("name").match(/^name$/)) assert.ok(existe({ system: d._source.system }, e.getAttribute("name")), `${quien}: ${e.getAttribute("name")} no está en el modelo`);
  for (const b of doc.querySelectorAll("button")) { assert.equal(b.getAttribute("type"), "button", `${quien}: botón sin type`); assert.ok(b.textContent.trim() || b.getAttribute("aria-label"), `${quien}: botón sin nombre (${b.outerHTML.slice(0, 90)})`); }
  assert.ok(!/undefined|\[object|NaN|null/.test(doc.body.textContent), `${quien}: ${doc.body.textContent.match(/.{20}(undefined|\[object|NaN|null).{20}/s)?.[0]}`);
}
test("fichas de todos los personajes, jugando y editando", async () => {
  for (const d of [...leerPack("narizones"), ...leerPack("personajillos")]) for (const editando of [false, true]) {
    const a = new B.FHActor(structuredClone(d)), doc = await ficha(a.type === "narizon" ? B.HojaNarizon : B.HojaPersonajillo, a, "personaje", { editando });
    revisar(doc, a, a.name); assert.equal(doc.querySelector(".fh-nombre").value, a.name);
    for (const i of a.items) assert.ok(doc.querySelector(`[data-item-id="${i.id}"]`) || i.type === "arquetipo", `${a.name}: falta ${i.name}`);
  }
});
test("ficha recién creada ofrece la creación guiada", async () => { const doc = await ficha(B.HojaNarizon, new B.FHActor({ name: "X", type: "narizon" }), "personaje"); assert.ok(doc.querySelector("[data-action=crear]")); });
test("objetos y vehículos", async () => {
  for (const p of ["arquetipos", "superpoderes", "conas", "taras", "equipo"]) for (const d of leerPack(p)) { const i = new B.FHItem(structuredClone(d)); revisar(await ficha(B.HojaObjeto, i, "objeto"), i, i.name); }
  revisar(await ficha(B.HojaObjeto, new B.FHItem({ name: "E", type: "efecto" }), "objeto"), new B.FHItem({ name: "E", type: "efecto" }), "efecto");
  for (const d of leerPack("vehiculos")) { const a = new B.FHActor(structuredClone(d)); revisar(await ficha(B.HojaVehiculo, a, "vehiculo"), a, a.name); }
});
test("tienda, panel y creación", async () => {
  const a = new B.FHActor({ name: "Pepa", type: "narizon" });
  const t = dom(pintar("templates/tienda.hbs", await new B.Tienda({ actor: a })._prepareContext())); assert.equal(t.querySelectorAll("[data-action=comprar]").length, 22 + 12 + 5 + 12);
  assert.ok(dom(pintar("templates/panel.hbs", await new B.Panel()._prepareContext())).querySelectorAll("[data-action=tabla]").length === 3);
  const c = dom(pintar("templates/creacion.hbs", await new B.Creacion({ actor: a })._prepareContext())); assert.equal(c.querySelectorAll("[data-action=arquetipo]").length, 8); assert.equal(c.querySelectorAll("[data-que=atributos][data-action=paso]").length, 16);
});
test("los diálogos llevan los campos que se leen", async () => {
  const a = new B.FHActor(structuredClone(leerPack("personajillos").find(p => p.name === "Ridli Scott"))); await a.createEmbeddedDocuments("Item", [structuredClone(leerPack("equipo").find(o => o.name === "Pistolón"))]);
  await B.chequeo(a, "habilidad:tacticas"); let f = dom(sim.ultimoDialogo.content).querySelector("form"); for (const n of ["dificultad", "otra", "extra", "motivo", "auto", "oculto"]) assert.ok(f.elements[n], n); assert.ok(f.querySelector("[data-dados]"));
  await B.atacar(a, a.items.find(i => i.name === "Pistolón")); f = dom(sim.ultimoDialogo.content).querySelector("form"); for (const n of ["banda", "modo", "precision", "combinada", "extra"]) assert.ok(f.elements[n], n);
  assert.ok(f.elements.precision.value, "La Precisión que casa con el arma viene elegida");
  await B.gastarPeequis(new B.FHActor(structuredClone(leerPack("narizones")[0]))); assert.ok(dom(sim.ultimoDialogo.content).querySelector("form").elements.que);
});
test("al crear, el Animador puede terminar aunque falten cosas", async () => {
  const c = new B.Creacion({ actor: new B.FHActor({ name: "X", type: "narizon" }) });
  assert.equal(dom(pintar("templates/creacion.hbs", await c._prepareContext())).querySelector("[data-action=terminar]").disabled, false);
});
