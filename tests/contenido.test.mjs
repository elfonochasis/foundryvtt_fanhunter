// Los compendios cargan en los modelos de datos y cuadran con el manual.
import assert from "node:assert/strict";
import { test } from "node:test";
import { cargar, leerPack } from "./simulador.mjs";
const B = await cargar();

test("hay lo que dice el manual", () => {
  const n = p => leerPack(p).length;
  assert.deepEqual([n("arquetipos"), n("superpoderes"), n("conas"), n("taras"), n("vehiculos"), n("tablas")], [8, 24, 24, 12, 6, 3]);
  for (const k of Object.keys(B.ATRIBUTOS)) assert.equal(leerPack("superpoderes").filter(p => p.system.atributo === k).length, 3, k);
});
test("ids únicos y válidos", () => {
  for (const p of ["narizones", "personajillos", "vehiculos", "arquetipos", "superpoderes", "conas", "taras", "equipo", "tablas", "reglas"]) {
    const ids = leerPack(p).flatMap(d => [d._id, ...(d.items ?? []).map(i => i._id)]);
    assert.equal(new Set(ids).size, ids.length, p); assert.ok(ids.every(i => /^[A-Za-z0-9]{16}$/.test(i)), p);
  }
});
test("todos los actores entran en su modelo con las pupas y la potra del manual", () => {
  for (const d of [...leerPack("personajillos"), ...leerPack("narizones"), ...leerPack("vehiculos")]) {
    const a = new B.FHActor(structuredClone(d));
    assert.equal(a.system.pupas.value, a.system.pupas.max, a.name);
    if (a.type !== "vehiculo") { assert.equal(a.system.potra.value, a.system.potra.max, a.name); assert.equal(a.system.parada, a.system.atributos.reflejos * 4); }
    for (const i of a.items) assert.ok(i.system.clave || !["superpoder", "cona", "tara", "arquetipo"].includes(i.type), `${a.name}: ${i.name}`);
  }
});
test("Dr. Locualo: parada 8, 10 pupas y 10 de potra (35)", () => {
  const { system: s } = new B.FHActor(leerPack("narizones")[0]);
  assert.deepEqual([s.parada, s.pupas.max, s.potra.max], [8, 10, 10]);
});
test("cada arma de fuego del catálogo tiene su munición", () => {
  const l = leerPack("equipo"), m = l.filter(i => i.type === "municion").map(i => i.system.arma);
  for (const a of l.filter(i => i.type === "arma" && i.system.clase === "disparo")) assert.ok(a.system.tipo.split(" ").some(t => m.includes(t)), a.name);
});
