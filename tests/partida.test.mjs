// Una partida contra las reglas del manual, con un Animador y un jugador.
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { cargar, como, director, esperar, jugador, leerPack, pulsar, simulador as sim } from "./simulador.mjs";

const B = await cargar(), eq = n => structuredClone(leerPack("equipo").find(o => o.name === n)), rasgo = (p, n) => structuredClone(leerPack(p).find(o => o.name === n));
const ultimo = () => game.messages.contents.at(-1), datos = (m = ultimo()) => m.flags.fanhunter.datos, tarjeta = t => game.messages.contents.findLast(m => m.flags.fanhunter.tipo === t);
const marcar = (...l) => { game.user.targets = l.map(a => ({ actor: a, name: a.name, document: { uuid: a.uuid, texture: {} }, center: { x: 0, y: 0 } })); };
const P = (fh, d, m = ultimo()) => pulsar(B.prepararMensaje, m, fh, d);
let pj, malo;
const armar = async (...n) => (await pj.createEmbeddedDocuments("Item", n.map(eq)));
beforeEach(async () => {
  game.actors.clear(); game.messages.clear(); game.user.targets = []; sim.dados.length = sim.respuestas.length = sim.avisos.length = sim.pendiente.length = 0;
  pj = new B.FHActor({ name: "Pepa", type: "narizon", system: { creado: true, atributos: { hostias: 3, tiros: 3, musculos: 3, reflejos: 3, neuronas: 2, percepcion: 2, agallas: 2, carisma: 2 }, habilidades: { defensa: 2, manitas: 2, matasanos: 2, sigilo: 1 }, pupas: { value: 30 }, potra: { value: 6 } } });
  pj.dueno = jugador;
  malo = new B.FHActor({ name: "Malo", type: "personajillo", system: { atributos: { hostias: 3, tiros: 2, musculos: 3, reflejos: 2, neuronas: 1, percepcion: 1, agallas: 2, carisma: 1 }, habilidades: { defensa: 2 }, pupas: { value: 30, base: 30 } } });
});

test("los seises se repiten y la potra suma 1d hasta llegar", async () => {
  sim.dados.push(6, 3, 2); await B.chequeo(pj, "habilidad:manitas", { rapido: true, dificultad: 15 });
  assert.equal(datos().total, 11);
  sim.dados.push(4); await como(jugador, () => P("potra"));
  assert.equal(datos().total, 15); assert.equal(pj.system.potra.value, 5); assert.match(ultimo().content, /¡Conseguido!/);
});
test("sin la habilidad: sensata es atributo −2d y joperra falla sola", async () => {
  sim.dados.push(5); await B.chequeo(pj, "habilidad:cabriolas", { rapido: true, dificultad: 5 }); assert.equal(datos().dados.length, 1);
  await game.settings.set("fanhunter", "sinHabilidad", "joperra");
  await B.chequeo(pj, "habilidad:cabriolas", { rapido: true, dificultad: 5 }); assert.equal(datos().total, 0); assert.match(ultimo().content, /fallo automático/);
  await game.settings.set("fanhunter", "sinHabilidad", "sensata");
});
test("tortazo con arma larga: impacta contra la parada, Defensa gasta la acción y el daño suma Músculos", async () => {
  const [arma] = await armar("Arma larga");
  sim.dados.push(4, 4, 4); await como(jugador, () => { marcar(malo); return B.atacar(pj, arma, { rapido: true }); });
  const m = ultimo(); assert.equal(datos(m).dificultad, 8); assert.match(m.content, /¡Impacto!/);
  game.combat = { started: true, id: "c", round: 1, combatants: [{ actor: malo }] };
  sim.dados.push(3, 3); await P("defender", { uuid: malo.uuid }, m);
  assert.equal(datos(m).objetivos[0].defensa.total, 6); assert.ok(malo.statuses.has("sacrificada"));
  sim.dados.push(2, 2, 2, 2); await como(jugador, () => P("tirarDano", {}, m)); assert.equal(datos(m).dano.reserva, 4);
  await como(jugador, () => P("aplicarDano", { uuid: malo.uuid }, m)); assert.equal(malo.system.pupas.value, 22);
  assert.equal(await P("aplicarDano", { uuid: malo.uuid }, m).catch(() => false), false); // Ni dos veces ni a quien ya lo encajó.
  game.combat = null;
});
test("una Defensa que iguala el ataque lo evita y ya no hay daño que tirar", async () => {
  marcar(malo); sim.dados.push(4, 4, 1); await B.atacar(pj, null, { rapido: true }); const m = ultimo();
  sim.dados.push(5, 4); await P("defender", { uuid: malo.uuid }, m); assert.equal(await P("tirarDano", {}, m), false);
});
test("ráfaga: dos disparos a −1d, dos balas; sin balas no se dispara y se recarga", async () => {
  const [arma, chaleco] = await armar("Subfusil", "Chaleco antibalas"); await malo.createEmbeddedDocuments("Item", [{ ...eq("Chaleco antibalas"), system: { ...eq("Chaleco antibalas").system, puesta: true } }]);
  await arma.update({ "system.cargador.value": 2 }); marcar(malo);
  sim.respuestas.push({ modo: "rafaga", mods: [], ayudan: [], extra: 0, banda: "corto", parada: 0, precision: "", babia: false, combinada: false }); sim.dados.push(5, 5, 1, 2);
  await B.atacar(pj, arma);
  const [a, b] = game.messages.contents.slice(-2); assert.equal(datos(a).dados.length, 2); assert.match(a.content, /¡Impacto!/); assert.match(b.content, /¡Pifia!/); assert.equal(arma.system.cargador.value, 0);
  sim.dados.push(5, 5, 5); await P("tirarDano", {}, a); await P("aplicarDano", { uuid: malo.uuid }, a); assert.equal(malo.system.pupas.value, 23); // 15 − 8 de blindaje moderno.
  await B.atacar(pj, arma, { rapido: true }); assert.match(sim.avisos.at(-1), /cargador vacío/);
  await B.recargar(pj, arma); assert.match(sim.avisos.at(-1), /munición/);
  const [balas] = await armar("Balas de subfusil"); await B.recargar(pj, arma); assert.equal(arma.system.cargador.value, 30); assert.equal(balas.system.unidades, 0); assert.ok(chaleco);
});
test("machacado, inconsciente y muerto siguen a las pupas; Chorra-pulp deja en coma", async () => {
  await pj.herir(30); assert.ok(pj.statuses.has("machacado"));
  sim.dados.push(1, 1, 1); await B.empezarTurno(pj, null, null); await P("despues", {}, tarjeta("chequeo")); assert.ok(pj.statuses.has("inconsciente"));
  await pj.herir(31); assert.ok(pj.statuses.has("muerto"));
  await pj.update({ "system.pupas.value": 30 }); await pj.ajuste; assert.equal(pj.statuses.size, 0);
  await game.settings.set("fanhunter", "modoMuerte", "chorra"); await pj.herir(61); assert.ok(pj.statuses.has("coma")); await game.settings.set("fanhunter", "modoMuerte", "epico");
});
test("canguelo: el estado depende de por cuánto se falla y Nervios de acero lo evita", async () => {
  sim.dados.push(2, 2); await B.canguelo(pj, { rapido: true, dificultad: 15 }); await P("despues"); assert.ok(pj.statuses.has("histerico"));
  await pj.createEmbeddedDocuments("Item", [rasgo("conas", "Nervios de acero")]); await B.canguelo(pj, { rapido: true }); assert.match(ultimo().content, /ni se inmuta/);
});
test("primeros auxilios: 2d, la mitad a un machacado y una vez al día", async () => {
  await malo.herir(20); sim.respuestas.push({ metodo: "auxilios", uuid: malo.uuid }); marcar(malo);
  sim.respuestas.push({ mods: [], ayudan: [], extra: 0, dificultad: 10, motivo: "" }); sim.dados.push(5, 5, 4, 3); await B.curarse(pj);
  assert.equal(malo.system.pupas.value, 17); assert.equal(malo.system.auxilios, true);
  sim.respuestas.push({ metodo: "auxilios", uuid: malo.uuid }); await B.curarse(pj); assert.match(sim.avisos.at(-1), /ya ha recibido/);
});
test("potra temporal de Tácticas: 1 por narizón y asalto, y se gasta primero", async () => {
  await pj.update({ "system.habilidades.tacticas": 2 }); game.user.character = pj;
  await B.crearTarjeta("tacticas", { uuid: pj.uuid, nombre: pj.name, puntos: 2, dados: [] }, { actor: pj }); await P("cogerPotra"); assert.equal(pj.system.potra.temporal, 1);
  await pj.gastarPotra(); assert.equal(pj.system.potra.temporal, 0); assert.equal(pj.system.potra.value, 6); game.user.character = null;
});
test("explosivos: daño directo sin blindaje, y el lanzallamas prende", async () => {
  await B.danoSuelto("Bum", { total: 50, objetivos: [malo] }); await P("aplicarDano", { uuid: malo.uuid }); assert.equal(malo.system.pupas.value, -20);
  await malo.update({ "system.pupas.value": 30 }); const [arma] = await armar("Lanzallamas"); marcar(malo);
  sim.dados.push(5, 5); await B.atacar(pj, arma, { rapido: true }); const m = ultimo(); assert.equal(await P("defender", { uuid: malo.uuid }, m), false); // Las áreas no admiten Defensa.
  sim.dados.push(1, 1, 1, 1, 1); await P("tirarDano", {}, m); await P("aplicarDano", { uuid: malo.uuid }, m); assert.ok(malo.statuses.has("enllamas"));
  await B.empezarTurno(malo, null, null); assert.equal(malo.system.pupas.value, 20);
});
test("superpoderes: uno Concentrado a la vez y un golpe de 5 obliga a mantenerlo", async () => {
  const [t, i] = await pj.createEmbeddedDocuments("Item", [rasgo("superpoderes", "Telepatía"), rasgo("superpoderes", "Ilusión")]);
  await B.activarPoder(pj, t); await B.activarPoder(pj, i); assert.equal(t.system.activo, false); assert.equal(pj.concentrado, i);
  await i.update({ "system.dados": 1 }); sim.dados.push(2); await pj.herir(5); await esperar(); await P("despues"); assert.equal(i.system.activo, false);
});
test("peequis: subir una habilidad cuesta 5 × el valor nuevo y por encima del atributo se tira", async () => {
  await pj.update({ "system.peequis.value": 40 });
  sim.respuestas.push({ que: "nueva", hab: "culturilla", nombre: "Mortadelo" }); await B.gastarPeequis(pj); assert.equal(pj.system.especialidades[0].nombre, "Mortadelo"); assert.equal(pj.system.peequis.value, 30);
  await B.DESPUES.peequis.hacer({ despues: { coste: 15, ruta: "system.habilidades.matasanos", valor: 3, texto: "Matasanos a 3d" } }, { exito: false }, pj); assert.equal(pj.system.peequis.value, 15); assert.equal(pj.system.habilidades.matasanos, 2);
});
test("sesiones: lo gastado vuelve cuando toca", async () => {
  const [c, a] = await pj.createEmbeddedDocuments("Item", [rasgo("conas", "Enciclopedia viviente"), rasgo("conas", "Amigotes")]);
  sim.respuestas.push("Astrofísica"); await B.usarRasgo(pj, c); assert.equal(pj.system.especialidades[0].dados, 5); await a.update({ "system.usado": true });
  await B.nuevaSesion(); assert.equal(c.system.usado, false); assert.equal(a.system.usado, true); assert.equal(pj.system.especialidades.length, 0);
  await pj.update({ "system.potra.value": 0 }); await B.finAventura(); assert.equal(a.system.usado, false); assert.equal(pj.system.potra.value, 6);
});
test("competición: se opone otro y gana el más alto", async () => {
  sim.dados.push(5); await B.chequeo(pj, "habilidad:sigilo", { rapido: true, competir: true }); const m = ultimo(); assert.equal(datos(m).contra, "habilidad:alerta");
  const p = { uuid: malo.uuid, nombre: "Malo", img: "", prueba: "Alerta 1d", total: 7, dados: [6, 1], potra: 0 };
  assert.equal(await como(jugador, () => B.participar(m, p)), false); // No es suyo.
  assert.equal(await B.participar(m, p), true); assert.match(m.content, /gana[\s\S]*Malo/);
});
test("un jugador no puede pedir lo que no le toca", async () => {
  assert.equal((await B.atender({ accion: "constructor" })).ok, false);
  marcar(malo); sim.dados.push(4, 4, 4); await B.atacar(malo, null, { rapido: true }); const m = ultimo(); await B.repintar(m, { dano: { total: 9, dados: [9] }, objetivos: [{ uuid: pj.uuid, nombre: "Pepa", img: "", directo: true, defensa: null, aplicado: null, cobertura: 0 }] });
  assert.equal(await como(jugador, () => B.pedir("dano", { id: m.id, uuid: pj.uuid })), false); assert.equal(pj.system.pupas.value, 30);
});
test("crear a Dr. Locualo con la ventana de creación da la ficha del manual", async () => {
  const de = (p, n) => game.packs.get(`fanhunter.${p}`).index.contents.find(d => d.name === n).uuid, a = new B.FHActor({ name: "Dr. Locualo", type: "narizon" }), c = new B.Creacion({ actor: a }); c.close = async () => {};
  Object.assign(c.e, { arquetipo: de("arquetipos", "Cerebrito"), detalle: "científico", atributos: { hostias: 2, tiros: 1, musculos: 1, reflejos: 2, neuronas: 4, percepcion: 3, agallas: 3, carisma: 4 }, habilidades: { investigar: 1, manitas: 3 }, especialidades: [{ hab: "culturilla", nombre: "Historia", dados: 4 }, { hab: "culturilla", nombre: "Viajes en el tiempo", dados: 2 }],
    poderes: [{ uuid: de("superpoderes", "Regeneración"), detalle: "" }, { uuid: de("superpoderes", "Telepatía"), detalle: "" }], conas: [{ uuid: de("conas", "Superatributo"), detalle: "tiros" }, ...Array(2).fill({ uuid: de("conas", "Superpoderes adicionales"), detalle: "" })], taras: [{ uuid: de("taras", "Despistado"), detalle: "" }, { uuid: de("taras", "Vulnerabilidad"), detalle: "fármacos terrícolas" }] });
  sim.dados.push(3, 2, 4, 1); await B.Creacion.DEFAULT_OPTIONS.actions.terminar.call(c);
  const s = a.system, l = new B.FHActor(leerPack("narizones")[0]).system;
  assert.deepEqual(s.atributos, l.atributos); assert.deepEqual(s.habilidades, l.habilidades); assert.equal(s.potra.value, 10); assert.equal(s.panoja, 10000); assert.equal(a.poder("telepatia").system.dados, 4); assert.equal(a.poder("regeneracion").system.dados, 1);
});
test("dos clics seguidos en Comprar o en ¡Listo! hacen la acción una sola vez, y lo arrojadizo se apila", async () => {
  await pj.update({ "system.panoja": 5000 }); const t = new B.Tienda({ actor: pj }), { comprar } = B.Tienda.DEFAULT_OPTIONS.actions, uuid = game.packs.get("fanhunter.equipo").index.contents.find(d => d.name === "Shuriken").uuid;
  const el = { dataset: {}, closest: () => ({ dataset: { uuid }, querySelector: () => null }) };
  await Promise.all([comprar.call(t, {}, el), comprar.call(t, {}, el)]); const [s] = pj.de("arma"), n = s.system.cantidad;
  assert.equal(pj.de("arma").length, 1); assert.equal(pj.system.panoja, 5000 - s.system.precio);
  await comprar.call(t, {}, el); assert.equal(pj.de("arma").length, 1); assert.equal(s.system.cantidad, n * 2);
});
test("al deshacer la emboscada, el turno sigue la nueva lista y no se salta a nadie", async () => {
  const c = (id, actor, flags = {}) => ({ id, name: actor.name, actor, getFlag: (_a, k) => flags[k] }), ninja = c("n", malo, { emboscador: true }), pepa = c("p", pj);
  const l = [ninja, pepa]; l.get = id => l.find(x => x.id === id); let opciones;
  const combate = { id: "c", round: 2, combatants: l, combatant: ninja, updateEmbeddedDocuments: async (_t, _d, o) => { opciones = o; combate.combatant = pepa; } };
  await malo.poner("enllamas");
  await B.alCambiarTurno(combate, { round: 1, combatantId: "p" }, { round: 2, turn: 0, combatantId: "n" });
  assert.equal(opciones.combatTurn, 0); assert.equal(malo.system.pupas.value, 30); // Su turno no ha empezado: no arde todavía.
});
test("un muerto no sigue ardiendo", async () => { await malo.poner("enllamas"); await malo.poner("muerto"); await B.empezarTurno(malo, null, null); assert.equal(malo.system.pupas.value, 30); });
test("concentrado: −1d y sin potra en lo demás, pero no en su propio superpoder", async () => {
  const [tk] = await pj.createEmbeddedDocuments("Item", [rasgo("superpoderes", "Telekinesis")]); await tk.update({ "system.dados": 4, "system.activo": true });
  marcar(malo); sim.dados.push(5, 5, 5, 5); await B.atacar(pj, tk, { rapido: true }); assert.equal(datos().reserva, 4); assert.equal(datos().sinPotra, false);
  sim.dados.push(5, 5); await B.atacar(pj, null, { rapido: true }); assert.equal(datos().reserva, 2); assert.equal(datos().sinPotra, true); assert.equal(pj.potraPara(), 0); assert.ok(pj.potraPara(tk.id) > 0);
});
