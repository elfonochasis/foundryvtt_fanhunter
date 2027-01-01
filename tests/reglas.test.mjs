import "./i18n-simulado.mjs";
// Las cuentas del manual, con sus propios ejemplos cuando los hay.
import assert from "node:assert/strict";
import { test } from "node:test";
import * as R from "../module/reglas.mjs";

test("críticos y pifias (80): 30 contra 15 es crítico; menos de la mitad, pifia", () => {
  assert.deepEqual(R.resultado(30, 15), { exito: true, critico: true, pifia: false });
  assert.deepEqual(R.resultado(29, 15), { exito: true, critico: false, pifia: false });
  assert.equal(R.resultado(8, 15).pifia, false); assert.equal(R.resultado(7, 15).pifia, true);
});
test("competición: el empate arriba no lo gana nadie y entre dos no hay crítico y pifia a la vez", () => {
  assert.deepEqual(R.clasificar([{ total: 9 }, { total: 9 }]).map(x => x.gana), [false, false]);
  const r = R.clasificar([{ total: 21 }, { total: 10 }]); assert.equal(r[0].critico, true); assert.equal(r[1].pifia, false);
});
test("alcances (88-89)", () => {
  assert.equal(R.alcance(20, [20, 40, 80]).dificultad, 10); assert.equal(R.alcance(21, [20, 40, 80]).dificultad, 15); assert.equal(R.alcance(80, [20, 40, 80]).dificultad, 20);
  assert.equal(R.alcance(30, [10, 20, 0]).banda, "imposible"); assert.deepEqual(R.alcanceLanzar(3, 2), [5, 10, 20]);
});
test("protección (101-102): entera si coincide, la mitad si no, mixta siempre", () => {
  const M = [{ valor: 8, categoria: "M" }], X = [{ valor: 10, categoria: "X" }];
  assert.equal(R.proteccion(M, { categoria: "moderna" }), 8); assert.equal(R.proteccion(M, { categoria: "arcaica" }), 4); assert.equal(R.proteccion(M, { categoria: "arcaica", desarmado: true }), 8);
  assert.equal(R.proteccion(X, { categoria: "arcaica" }), 10); assert.equal(R.proteccion(M, { categoria: "moderna", ignora: 6 }), 2); assert.equal(R.proteccion(M, { categoria: "otra", incendiaria: true }), 0);
});
test("pupas: muerto solo al pasar del total en negativo; −1d por cada 10", () => {
  assert.equal(R.estadoPupas(0, 30), "machacado"); assert.equal(R.estadoPupas(-30, 30), "machacado"); assert.equal(R.estadoPupas(-31, 30), "muerto");
  assert.equal(R.penaMachacado(-9), 0); assert.equal(R.penaMachacado(-25), 2);
  assert.equal(R.pupasMax(1, 0, 1), 5); assert.equal(R.pupasMax(3, 0, 1), 20); assert.equal(R.pupasMax(3, 1, 0), 50); assert.equal(R.pupasMax(3, 1, 1), 30);
});
test("canguelo (109), caídas (105) y peequis (112)", () => {
  assert.deepEqual([0, 5, 6, 11, 16].map(R.chaladura), ["", "acarajotado", "escagarrinado", "histerico", "catatonico"]);
  assert.deepEqual(R.caida(7), { dados: 3, directo: 0 }); assert.equal(R.caida(25).directo, 50); assert.equal(R.caida(51).directo, 200);
  assert.equal(R.PEEQUIS.habilidad(1), 10); assert.equal(R.PEEQUIS.habilidad(3), 15); assert.equal(R.PEEQUIS.atributo(4), 40);
});
test("desvíos y áreas", () => {
  const o = { x: 0, y: 0 }, b = { x: 100, y: 0 };
  assert.deepEqual(R.puntoDesviado(o, b, 6, 10), { x: 110, y: 0 }); assert.deepEqual(R.puntoDesviado(o, b, 1, 10), { x: 90, y: 0 }); assert.equal(R.puntoDesviado(o, b, 2, 10).y, 10);
  assert.ok(R.enExplosion({ x: 103, y: 4 }, b, 5)); assert.ok(R.enChorrazo({ x: 50, y: 1 }, o, b, 2)); assert.ok(!R.enChorrazo({ x: 50, y: 3 }, o, b, 2));
});
test("la creación del Dr. Locualo (16-35) cuadra", () => {
  const cerebrito = { obligatorios: ["culturilla", "idioma", "investigar", "manitas", "matasanos"], minimo: 10, total: 14, libresPoder: 4, maximo: 4, puntosPoder: 0 };
  const e = { arquetipo: cerebrito, atributos: { hostias: 2, tiros: 1, musculos: 1, reflejos: 2, neuronas: 4, percepcion: 3, agallas: 3, carisma: 4 }, superatributos: ["tiros"],
    habilidades: { investigar: 1, manitas: 3 }, especialidades: [{ hab: "culturilla", nombre: "Historia", dados: 4 }, { hab: "culturilla", nombre: "Viajes en el tiempo", dados: 2 }],
    poderes: [{ coste: 4 }, { coste: 8 }], conas: [{ clave: "superatributo" }, { clave: "superpoderes-adicionales" }, { clave: "superpoderes-adicionales" }], taras: [{ clave: "despistado" }, { clave: "vulnerabilidad" }] };
  const r = R.revisarCreacion(e);
  assert.deepEqual(r.faltas, []); assert.equal(r.innatas.lanzar, 1); assert.equal(r.innatas.comecocos, 2);
  assert.ok(R.revisarCreacion({ ...e, taras: [] }).faltas.some(f => /tara/.test(f)));
  assert.ok(R.revisarCreacion({ ...e, atributos: { ...e.atributos, carisma: 5 } }).faltas.length);
});
