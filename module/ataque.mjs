/** Tortas: ataques, defensa y daño (88-94, 98-102, 132-133). */
import { ID, MATERIALES, MODS_COMBATE, icono } from "./config.mjs";
import { alcance, alcanceLanzar, enChorrazo, enExplosion, mitad, proteccion, puntoDesviado, resultado } from "./reglas.mjs";
import { fornido, lanzar, leerForm, modificadores, nombreEstado, perderConcentracion, preparar, sinHabilidad, chequeo, sumarDados } from "./chequeo.mjs";
import { BOTONES, PETICIONES, VISTAS, actorDe, avisar, boton, crearTarjeta, datosDe, dialogo, esMio, mostrarDados, nota, pedir, pintar, repintar, tirarDados } from "./tarjetas.mjs";
import { t as tr, registraDatos } from "./i18n.mjs";

const ajuste = k => game.settings.get(ID, k);
const PRUEBA = { cuerpo: "atributo:hostias", disparo: "atributo:tiros", arrojadiza: "habilidad:lanzar", artilleria: "habilidad:artilleria" };
const sinAcentos = t => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const metros = (a, b) => canvas.grid.measurePath([a, b]).distance;
const tokenDe = a => a.token?.object ?? a.getActiveTokens()[0] ?? null;

/** Datos del arma tal como quedan escritos en la tarjeta. */
export function perfil(item) {
  const s = item.system;
  return {
    id: item.id, nombre: item.name, img: item.img, clase: s.clase, categoria: s.categoria, tipo: s.tipo, desarmado: s.tipo === "desarmado", musculos: s.dano.musculos, dados: s.dano.dados,
    alcance: [...s.alcance], rafaga: s.rafaga, esp: { ...s.especiales }, cargador: { ...s.cargador }, cargada: s.cargada, improvisada: s.improvisada, cantidad: s.cantidad
  };
}
/** Superpoderes que atacan: Rayo, Toque y Telekinesis. */
export function perfilPoder(p) {
  const base = { id: "", poder: p.id, nombre: p.titulo, img: p.img, tipo: "", desarmado: false, musculos: false, rafaga: false, esp: {}, cargador: { value: 0, max: 0 }, cargada: "normal", alcance: [0, 0, 0], categoria: "otra" };
  const k = p.system.clave, x = p.system.mejoras.alcance ? 2 : 1;
  if (k === "rayo") return { ...base, clase: "disparo", dados: p.valor, alcance: [10 * x, 20 * x, 30 * x] };
  if (k === "toque") return { ...base, clase: "cuerpo", dados: p.valor * 2, toque: p.id };
  return { ...base, clase: "cuerpo", dados: p.valor, telekinesis: p.id, categoria: "arcaica" };
}
const DESARMADO = { id: "", nombre: "Desarmado", img: icono("desarmado"), clase: "cuerpo", categoria: "arcaica", tipo: "desarmado", desarmado: true, musculos: true, dados: -1, alcance: [0, 0, 0], rafaga: false, esp: {}, cargador: { value: 0, max: 0 }, cargada: "normal" };

/** Especialidad de Maestría o Precisión que casa con el arma, por las palabras de su tipo. */
export function extraDe(actor, arma) {
  const hab = arma.clase === "cuerpo" ? "maestria" : "precision", palabras = sinAcentos(`${arma.tipo} ${arma.nombre}`).split(/[^a-z]+/).filter(p => p.length > 3);
  return actor.system.especialidades.filter(e => e.hab === hab && e.dados > 0).map(e => {
    const t = sinAcentos(e.nombre);
    return { id: e.id, nombre: `${hab === "maestria" ? tr("fanhunter.UI.Maestria") : tr("fanhunter.UI.Precision")} (${e.nombre})`, dados: e.dados, casa: /todas|existentes/.test(t) || palabras.some(p => t.includes(p.replace(/e?s$/, ""))) };
  }).sort((a, b) => b.casa - a.casa || b.dados - a.dados);
}

/* ---------- Diálogo ---------- */

export async function atacar(actor, item, { rapido = false } = {}) {
  if (!actor?.isOwner) return avisar(tr("fanhunter.UI.EseNarizonNoEsTuyo"));
  const arma = !item ? DESARMADO : item.type === "superpoder" ? perfilPoder(item) : perfil(item), cuerpo = arma.clase === "cuerpo", yo = tokenDe(actor);
  if (item?.type === "superpoder" && !item.activo) await item.update({ "system.activo": true });
  if (actor.chaladura === "acarajotado" || actor.chaladura === "escagarrinado" || actor.chaladura === "catatonico") return avisar(tr("fanhunter.UI.NameEstaChaladuraNoPuedeHacer", { name: actor.name, chaladura: nombreEstado(actor.chaladura) }));
  if (actor.statuses.has("sacrificada") && game.combat?.combatant?.actor === actor) avisar(tr("fanhunter.UI.NameSacrificoSuAccionParaDefenderse", { name: actor.name }));

  const blancos = [...(game.user.targets ?? [])].filter(t => t.actor && t.actor !== actor).map(t => ({ token: t, uuid: t.document?.uuid ?? t.actor.uuid, actor: t.actor, distancia: yo && !cuerpo && canvas?.ready ? Math.round(metros(yo.center, t.center)) : null }));
  let bandas = arma.improvisada ? alcanceLanzar(actor.atributo("musculos"), actor.system.habilidades.lanzar) : arma.alcance;
  const punteria = actor.system.punteria, apuntaA = blancos.length ? punteria.blanco === blancos[0].uuid : true, apuntado = !cuerpo && apuntaA ? punteria.asaltos : 0;
  if (arma.esp.lejano && apuntado) bandas = bandas.map(x => x * 3);
  const medida = ajuste("distancias") && blancos[0]?.distancia !== null && blancos.length ? alcance(blancos[0].distancia, bandas) : { banda: "corto" };

  const r = sinHabilidad(actor, actor.reserva(PRUEBA[arma.clase])), tk = arma.telekinesis ? actor.items.get(arma.telekinesis) : null;
  if (tk && tk.valor > r.dados) Object.assign(r, { dados: tk.valor, nombre: tk.name });
  const mods = modificadores(actor, r, { uso: cuerpo ? "cuerpo" : "disparo" });
  const pon = (id, nombre, dados, x = {}) => mods.push({ id, nombre, dados, fijo: true, marcado: true, ...x });
  if (tk) for (const id of ["marciales", "furia", "concentrado"]) { const i = mods.findIndex(m => m.id === id && (m.dados > 0 || id === "concentrado")); if (i >= 0) mods.splice(i, 1); }
  if (arma.esp.trasto && !fornido(actor)) pon("trasto", tr("fanhunter.UI.NombreEsUnTrasto", { nombre: arma.nombre }), -1);
  if (actor.poderActivo("invisibilidad")) pon("invisible", tr("fanhunter.UI.EresInvisible"), 2, { fijo: false });
  const o = blancos[0]?.actor;
  if (o?.poderActivo?.("invisibilidad")) pon("noseve", `${o.name} es invisible`, -2, { fijo: false });
  const mov = o?.poderActivo?.("supermovimiento");
  if (mov && mitad(mov.valor)) pon("veloz", `${o.name} usa ${mov.titulo}`, -mitad(mov.valor));
  for (const [id, [nombre, dados, uso]] of Object.entries(MODS_COMBATE)) if (!uso || uso === (cuerpo ? "cuerpo" : "disparo")) mods.push({ id, nombre, dados, fijo: false, marcado: false, escena: true });

  const extras = arma.poder ? [] : extraDe(actor, arma), dosArmas = arma.esp.dosPorUna && actor.items.filter(i => i.type === "arma" && i.system.especiales.dosPorUna).length > 1;
  const municion = arma.cargador.max > 0;
  const modos = [
    ...(arma.esp.tormenta ? [{ id: "tormenta", nombre: tr("fanhunter.UI.TormentaDeBalas4Disparos1d") }] : [{ id: "uno", nombre: cuerpo ? tr("fanhunter.UI.UnGolpe") : tr("fanhunter.UI.UnDisparo") }]),
    ...(arma.rafaga && !arma.esp.tormenta ? [{ id: "rafaga", nombre: arma.esp.ratata ? tr("fanhunter.UI.Rafaga2Disparos1dAlSegundo") : tr("fanhunter.UI.Rafaga2Disparos1dAAmbos") }] : []),
    ...(dosArmas ? [{ id: "dos", nombre: tr("fanhunter.UI.DosPorUnaDisparasConAmbas") }] : []),
    ...(arma.esp.barrido ? [{ id: "barrido", nombre: tr("fanhunter.UI.BarridoUnAtaqueACadaBlanco") }] : []),
    ...(arma.esp.zurriagazo ? [{ id: "zurriagazo", nombre: tr("fanhunter.UI.ZurriagazoGasta2Y2dDe") }] : [])
  ];
  const el = { modo: modos[0].id, mods: mods.filter(m => m.marcado).map(m => m.id), extra: 0, auto: false, banda: medida.banda, parada: 8, precision: extras.find(e => e.casa)?.id ?? "", babia: false, combinada: false, punteria: apuntado };
  let e = el;
  if (rapido && medida.banda === "imposible") return avisar(tr("fanhunter.UI.NameEstaADistanciaMFuera", { name: blancos[0].actor.name, distancia: blancos[0].distancia, nombre: arma.nombre }));
  if (!rapido) {
    const content = await pintar("dialogo-ataque", {
      arma, cuerpo, r, mods: mods.filter(m => !m.escena), escena: mods.filter(m => m.escena), modos, extras, el, municion, blancos: blancos.map(b => ({ nombre: b.actor.name, img: b.token.document?.texture?.src ?? b.actor.img, parada: b.actor.system.parada ?? 0, distancia: b.distancia, vehiculo: !b.actor.esPersonaje })),
      bandas: ["corto", "largo", "extremo"].map((k, i) => ({ k, m: bandas[i], dif: [10, 15, 20][i], sel: medida.banda === k })).filter(b => b.m), imposible: medida.banda === "imposible", bocajarro: blancos[0]?.distancia !== null && blancos[0]?.distancia <= 2, asesino: actor.tiene("asesino-nato"), apuntado, nnj: !!actor.system.estatus
    });
    e = await dialogo(`${actor.name}: ${arma.nombre}`, content, [
      ...(cuerpo ? [] : [boton("apuntar", `Apuntar${apuntado ? ` (llevas ${apuntado})` : ""}`, "fa-crosshairs", () => "apuntar")]),
      boton("atacar", cuerpo ? tr("fanhunter.UI.Tortazo") : tr("fanhunter.UI.Fuego"), cuerpo ? "fa-hand-fist" : "fa-burst", (_e, b) => leerAtaque(b.form), { default: true })
    ], { icon: "fa-solid fa-burst", ancho: 540, render: (_e, d) => contar((d.element ?? d).querySelector("form"), mods, r.dados, arma, apuntado) });
    if (!e) return;
    if (e === "apuntar") {
      const n = await actor.apuntar(blancos[0]?.uuid ?? "nadie");
      return nota("Apuntando", tr("fanhunter.UI.NameApuntaPConNombreN", { name: actor.name, p: blancos[0] ? ` a ${blancos[0].actor.name}` : "", nombre: arma.nombre, n, n2: n }), { actor });
    }
  }
  return resolver(actor, arma, item, { ...e, punteria: apuntado }, { mods, base: r, blancos, bandas });
}
const leerAtaque = form => {
  const e = form.elements, v = n => e[n]?.value ?? "";
  return { ...leerForm(form), modo: v("modo"), banda: v("banda") || "corto", parada: Number(v("parada")) || 0, precision: v("precision"), babia: !!e.babia?.checked, combinada: !!e.combinada?.checked };
};
function contar(form, mods, base, arma, apuntado) {
  const ver = () => {
    const el = leerAtaque(form), n = disparos(arma, el)[0];
    let t = base + el.extra + n.pena + apuntado + mods.filter(m => el.mods.includes(m.id)).reduce((s, m) => s + m.dados, 0);
    if (arma.esp.imprecisa) t = Math.min(2, t);
    form.querySelector("[data-dados]").textContent = t > 0 ? `${t}d` : tr("fanhunter.UI.N0dFalloAutomatico");
  };
  form.addEventListener("change", ver);
  for (const b of form.querySelectorAll("[data-paso]")) b.addEventListener("click", () => { const i = form.elements.extra; i.value = Math.max(-9, Math.min(9, Number(i.value) + Number(b.dataset.paso))); ver(); });
  ver();
}

/** Ataques que salen de una acción y su penalizador (87, 91, 132, 133). */
export function disparos(arma, el, blancos = 1) {
  const c = el.combinada ? -1 : 0, n = (k, pena) => Array.from({ length: k }, () => ({ pena }));
  if (el.modo === "tormenta") return n(4, -1);
  if (el.modo === "rafaga") return arma.esp.ratata ? [{ pena: 0 }, { pena: -1 }] : n(2, -1);
  if (el.modo === "dos") return n(2, -1);
  if (el.modo === "barrido") return n(Math.max(1, blancos), -1 + c);
  return n(1, c);
}

async function resolver(actor, arma, item, e, { mods, base, blancos, bandas }) {
  const cuerpo = arma.clase === "cuerpo", salvas = disparos(arma, e, blancos.length);
  // Munición (118): sin balas no hay tiros.
  if (item?.type === "arma" && ajuste("contarMunicion")) {
    const gasto = salvas.length * (e.modo === "zurriagazo" ? 2 : 1) + (e.precision && arma.clase === "disparo" ? 1 : 0);
    if (arma.cargador.max) {
      const queda = item.system.cargador.value, minimo = gasto - (e.precision ? 1 : 0);
      if (e.modo === "dos") { // Un proyectil de cada arma.
        const otra = actor.items.find(i => i !== item && i.type === "arma" && i.system.especiales.dosPorUna && i.system.cargador.value > 0);
        if (!queda || !otra) return avisar(tr("fanhunter.UI.LasDosArmasNecesitanBalas"));
        await otra.update({ "system.cargador.value": otra.system.cargador.value - 1 });
        await item.update({ "system.cargador.value": queda - 1 });
      } else {
        if (queda < minimo) return avisar(tr("fanhunter.UI.NombrePRecargaDesdeLaFicha", { nombre: arma.nombre, p: queda ? `solo quedan ${queda} proyectiles` : tr("fanhunter.UI.CargadorVacio") }));
        if (queda < gasto) e.precision = "";
        await item.update({ "system.cargador.value": queda - Math.min(queda, gasto) });
      }
    } else if (arma.clase === "arrojadiza" && !arma.improvisada) {
      if (item.system.cantidad < salvas.length) return avisar(tr("fanhunter.UI.NoTeQuedanSuficientesNombre", { nombre: arma.nombre }));
      if (item.system.cantidad < gasto + (e.precision ? 1 : 0)) e.precision = "";
      await item.update({ "system.cantidad": item.system.cantidad - salvas.length - (e.precision ? 1 : 0) });
    } else if (arma.clase === "disparo") {
      const carcaj = actor.items.find(i => i.type === "municion" && arma.tipo.split(" ").includes(i.system.arma) && i.system.unidades > 0);
      if (!carcaj && actor.type === "narizon") return avisar(tr("fanhunter.UI.NoTeQuedanProyectiles"));
      if (carcaj) { arma.cargada = carcaj.system.tipo; await carcaj.update({ "system.unidades": Math.max(0, carcaj.system.unidades - gasto) }); }
    }
  }
  const puestos = mods.filter(m => e.mods.includes(m.id));
  if (e.extra) puestos.push({ nombre: e.extra > 0 ? tr("fanhunter.UI.Bonificacion") : tr("fanhunter.UI.Penalizacion"), dados: e.extra });
  const odio = puestos.filter(m => m.id?.startsWith("odio")).reduce((s, m) => Math.max(s, m.dados), 0);
  const dano = [];
  if (cuerpo && !arma.telekinesis && !arma.toque) {
    if (actor.tiene("artes-marciales")) dano.push([tr("fanhunter.UI.ArtesMarciales"), 1]);
    if (actor.statuses.has("berserker")) dano.push([tr("fanhunter.UI.FuriaBerserker"), 2]);
  }
  if (e.babia) dano.push([tr("fanhunter.UI.AsesinoNato"), 2]);
  if (odio) dano.push([tr("fanhunter.UI.OdioLoco"), odio]);
  if (e.modo === "zurriagazo") dano.push(["Zurriagazo", 2]);
  if (["kabum", "ambas"].includes(arma.cargada)) dano.push([tr("fanhunter.UI.MunicionKabum"), 1]);
  const lista = salvas.map((s, i) => ({ r: base, mods: [...puestos, ...(s.pena ? [{ nombre: salvas.length > 1 ? tr("fanhunter.UI.RafagaOBarrido") : tr("fanhunter.UI.AccionCombinada"), dados: s.pena }] : []), ...(i === 0 && e.punteria ? [{ nombre: tr("fanhunter.UI.HasApuntado"), dados: e.punteria }] : [])], blanco: e.modo === "barrido" ? blancos[i] : blancos[i % (blancos.length || 1)], apunta: i === 0 ? e.punteria : 0, titulo: salvas.length > 1 ? tr("fanhunter.UI.PDeLength", { p: i + 1, length: salvas.length }) : "" }));
  if (e.precision) {
    const x = actor.reserva(`especialidad:${e.precision}`);
    if (x) lista.push({ r: x, mods: puestos, blanco: blancos[0], apunta: 0, titulo: tr("fanhunter.UI.AtaqueExtra") }); // Aparte: ni ráfaga ni combinada (93).
  }
  if (cuerpo && actor.type !== "vehiculo") await actor.update({ "system.haAtacado": true });
  if (!cuerpo && actor.system.punteria.asaltos) await actor.apuntar(null);
  const salida = [];
  for (const a of lista) salida.push(await unAtaque(actor, arma, { ...a, el: e, dano: a.apunta ? [...dano, [tr("fanhunter.UI.HasApuntado"), a.apunta]] : dano, bandas }));
  return salida;
}

async function unAtaque(actor, arma, { r, mods, blanco, titulo, el, dano, bandas }) {
  const cuerpo = arma.clase === "cuerpo", desvio = { corto: 10, largo: 15, extremo: 20, bocajarro: 5, imposible: 30 };
  let banda = el.banda, dificultad = desvio[banda];
  if (!cuerpo && blanco && blanco.distancia !== null && ajuste("distancias") && !["bocajarro", "imposible"].includes(banda)) { const m = alcance(blanco.distancia, bandas); if (m.dificultad && m.banda !== banda && blanco.token !== [...(game.user.targets ?? [])][0]) { banda = m.banda; dificultad = m.dificultad; } }
  if (cuerpo) dificultad = blanco ? blanco.actor.system.parada ?? 0 : el.parada;
  let dados = Math.max(0, r.dados + mods.reduce((s, m) => s + m.dados, 0));
  if (arma.esp.imprecisa) dados = Math.min(2, dados);
  const t = await lanzar({ dados, auto: el.auto }), area = arma.esp.explosion ? { tipo: "explosion", valor: arma.esp.explosion } : arma.esp.chorrazo ? { tipo: "chorrazo", valor: arma.esp.chorrazo } : null;
  const yo = tokenDe(actor);
  return crearTarjeta("ataque", {
    uuid: actor.uuid, nombre: actor.name, img: actor.img, arma, titulo, prueba: r.nombre, suplente: r.suplente ?? "", reserva: dados, total: t.total, dados: t.dados, iniciales: t.dados.length, potra: 0, auto: !!el.auto, elite: actor.elite,
    dificultad, banda: cuerpo ? "" : banda, mods: mods.map(({ nombre, dados }) => ({ nombre, dados })), bono: dano, dano: null, area, desvio: null,
    origen: yo ? { x: yo.center.x, y: yo.center.y } : null, centro: blanco?.token?.center ? { x: blanco.token.center.x, y: blanco.token.center.y } : null, distancia: blanco?.distancia ?? null,
    objetivos: blanco ? [objetivo(blanco.uuid, blanco.actor, true)] : [], sinPotra: dados <= 0 || !!actor.concentrado && actor.concentrado.id !== arma.telekinesis
  }, { actor, rolls: t.roll ? [t.roll] : [] });
}
const objetivo = (uuid, actor, directo = false) => ({ uuid, nombre: actor.name, img: actor.img, directo, defensa: null, aplicado: null, cobertura: 0 });

/* ---------- Cuentas de la tarjeta ---------- */

const golpe = d => {
  if (d.peligro) return { exito: true, critico: false, pifia: false };
  const r = resultado(d.total, d.dificultad), con = ajuste("criticos");
  return { exito: r.exito && d.dados.length > 0, critico: con && d.elite && r.critico && d.dados.length > 0, pifia: con && r.pifia };
};
const autogol = d => d.arma?.esp.ojocuidao && !golpe(d).exito && d.iniciales > 0 && d.dados.slice(0, d.iniciales).every(n => n === 1);
/** Dados de daño, con el porqué de cada uno. */
function reservaDano(d) {
  const a = actorDe(d.uuid), arma = d.arma, l = [...d.bono];
  let base = arma.dados;
  if (arma.musculos) { const m = a.atributo("musculos"), f = arma.esp.finura ? Math.max(m, a.atributo("reflejos")) : m; base += f; }
  if (golpe(d).critico) l.push([tr("fanhunter.UI.Critico2"), 2]);
  const o = d.objetivos.length === 1 ? actorDe(d.objetivos[0].uuid) : null;
  if (arma.esp.revientatripas && o && !o.armadura && !d.objetivos[0].cobertura && !d.mods.some(m => m.nombre === MODS_COMBATE.cobertura[0])) l.push(["Revientatripas", 2]);
  return { dados: Math.max(0, base + l.reduce((s, x) => s + x[1], 0)), lista: l };
}
/** Lo que perdería cada blanco. */
export function neto(d, o) {
  if (!d.dano) return null;
  const a = actorDe(o.uuid);
  if (!a) return null;
  if (d.directo) return { quita: 0, n: d.dano.total };
  const arma = d.arma, inc = !!arma.esp.incendiaria, perfora = ["perforante", "ambas"].includes(arma.cargada) ? 6 : 0;
  const piezas = [...a.protecciones, ...(o.cobertura ? [{ valor: o.cobertura, categoria: "X" }] : [])];
  if (o.resiste) { const p = a.items.get(o.resiste); if (p) piezas.push({ valor: p.valor * 3, categoria: "X" }); }
  const quita = proteccion(piezas, { categoria: arma.categoria, desarmado: arma.desarmado, incendiaria: inc, ignora: perfora + (arma.esp.antiblindaje && o.directo ? 20 : 0) });
  return { quita, n: Math.max(0, d.dano.total - quita) };
}
const evitado = (d, o) => !!o.defensa && o.defensa.total >= d.total;

VISTAS.ataque = d => {
  const r = golpe(d), rd = d.dano || d.peligro ? null : reservaDano(d);
  return {
    ...d, ...r, autogol: autogol(d), cuerpo: d.arma?.clase === "cuerpo", reservaDano: rd?.dados, bonoDano: rd?.lista.map(([n, x]) => `${n} +${x}d`).join(", "), mods: d.mods.map(m => ({ ...m, signo: m.dados > 0 ? `+${m.dados}d` : `−${-m.dados}d` })),
    impacta: r.exito || !!d.desvio, grito: d.peligro ? "" : r.critico ? tr("fanhunter.UI.Critico") : r.pifia ? tr("fanhunter.UI.Pifia") : r.exito ? tr("fanhunter.UI.Impacto") : tr("fanhunter.UI.AlAire"), zona: d.area ? (d.area.tipo === "explosion" ? tr("fanhunter.UI.ExplosionDeValorM", { valor: d.area.valor }) : tr("fanhunter.UI.ChorrazoDeValorMDeAncho", { valor: d.area.valor })) : "",
    objetivos: d.objetivos.map((o, i) => ({ ...o, i, evitado: evitado(d, o), neto: neto(d, o), campo: !d.directo && actorDe(o.uuid)?.poderActivo?.("campo-de-fuerza")?.valor * 5 || 0, resistencias: actorDe(o.uuid)?.esPersonaje ? actorDe(o.uuid).de("superpoder").filter(p => p.system.clave === "resistencia").map(p => ({ id: p.id, nombre: p.titulo })) : [], absorbe: !!actorDe(o.uuid)?.poder?.("absorcion") })),
    materiales: MATERIALES
  };
};

/* ---------- Daño ---------- */

/** Aplica el daño a un blanco. Corre en el cliente del Animador y se calcula aquí, no con lo que diga quien lo pide. */
PETICIONES.dano = async ({ id, uuid }, usuario) => {
  const m = game.messages.get(id);
  if (m?.flags[ID]?.tipo !== "ataque") throw new Error(tr("fanhunter.UI.EsaTarjetaYaNoExiste"));
  if (usuario && !usuario.isGM && m.author !== usuario && !actorDe(m.flags[ID].datos.uuid)?.testUserPermission(usuario, "OWNER")) throw new Error(tr("fanhunter.UI.EseAtaqueNoEsTuyo"));
  const d = datosDe(m), o = d.objetivos.find(o => o.uuid === uuid), a = o && actorDe(uuid);
  if (!a || !d.dano || o.aplicado) throw new Error(tr("fanhunter.UI.EseDanoYaNoSePuede"));
  if (evitado(d, o)) throw new Error(tr("fanhunter.UI.NombreHaEvitadoElAtaque", { nombre: o.nombre }));
  const campo = !d.directo && a.poderActivo?.("campo-de-fuerza");
  let n = neto(d, o).n, extra = "";
  if (campo) {
    if (d.dano.total <= campo.valor * 5) { n = 0; extra = tr("fanhunter.UI.LoParaElCampoDeFuerza"); }
    else { extra = tr("fanhunter.UI.SuperaElCampoDeFuerzaA"); await chequeo(a, `poder:${campo.id}`, { rapido: true, dificultad: d.dano.total, fija: true, motivo: tr("fanhunter.UI.AguantarElCampoDeFuerza"), despues: { tipo: "campo", poder: campo.id, dano: n } }); n = 0; }
  }
  if (n) await a.herir(n, { motivo: "ataque" });
  if (!d.directo && d.arma.esp.incendiaria && a.esPersonaje && !campo) { await a.poner("enllamas"); extra = tr("fanhunter.UI.Arde"); }
  o.aplicado = { n, extra };
  await repintar(m, { objetivos: d.objetivos });
};

Hooks.on(`${ID}.herido`, async (actor, n) => { if (n >= 5 && actor.concentrado && actor.system.pupas.value > -actor.system.pupas.max) await perderConcentracion(actor); });

/** Tarjeta de daño sin ataque: caídas en grupo, explosivos, fuego… */
export async function danoSuelto(titulo, { total, dados = [], roll = null, objetivos, directo = true, area = null, centro = null }) {
  return crearTarjeta("ataque", { peligro: true, directo, uuid: "", nombre: titulo, img: icono("peligro"), arma: { nombre: titulo, esp: {}, categoria: "moderna", cargada: "normal" }, mods: [], bono: [], total: 0, dificultad: 0, dados: [], iniciales: 0, dano: { total, dados }, area, desvio: null, origen: null, centro, objetivos: objetivos.map(t => objetivo(t.document?.uuid ?? t.uuid, t.actor ?? t)) }, { alias: titulo, rolls: roll ? [roll] : [] });
}

/* ---------- Defensa ---------- */

async function defender(m, d, uuid, ev) {
  const a = actorDe(uuid), o = d.objetivos.find(o => o.uuid === uuid), en = game.combat?.started && game.combat.combatants.some(c => c.actor === a);
  if (a.chaladura === "acarajotado" || a.chaladura === "escagarrinado" || a.chaladura === "catatonico" || a.statuses.has("inconsciente")) return avisar(tr("fanhunter.UI.NameNoEstaParaDefenderse", { name: a.name }));
  const total = a.statuses.has("defensaTotal");
  if (en && !total && a.statuses.has("sacrificada")) return avisar(tr("fanhunter.UI.NameYaHaSacrificadoSuSiguiente", { name: a.name }));
  const prep = await preparar(a, "habilidad:defensa", { uso: "defensa", fija: true, dificultad: d.total, rapido: ev.shiftKey, titulo: tr("fanhunter.UI.NameSeDefiende", { name: a.name }), motivo: total ? tr("fanhunter.UI.CentradoEnDefenderse") : en ? tr("fanhunter.UI.SacrificaSuSiguienteAccion") : "" });
  if (!prep) return;
  const t = await lanzar(prep);
  await mostrarDados(t.roll);
  if (en && !total) await a.poner("sacrificada");
  await pedir("defensa", { id: m.id, uuid: o.uuid, defensa: { total: t.total, dados: t.dados, potra: 0 } });
}

Object.assign(BOTONES, {
  potraAtaque: {
    puede: d => !d.peligro && !d.dano && !d.sinPotra && !d.auto && !d.desvio && esMio(d.uuid) && (actorDe(d.uuid)?.potraDisponible ?? 0) > 0,
    async hacer(m, d) {
      if (!(await actorDe(d.uuid).gastarPotra())) return avisar(tr("fanhunter.UI.NoTeQuedaPotra"));
      const t = await tirarDados(1);
      await mostrarDados(t.roll);
      await sumarDados(m, t);
    }
  },
  defender: { puede: (d, _m, { uuid }) => { const o = d.objetivos.find(o => o.uuid === uuid); return !d.area && !d.peligro && golpe(d).exito && !!o && !o.defensa && !o.aplicado && !!actorDe(uuid)?.esPersonaje && esMio(uuid); }, hacer: (m, d, { uuid }, ev) => defender(m, d, uuid, ev) },
  potraDefensa: {
    puede: (d, _m, { uuid }) => { const o = d.objetivos.find(o => o.uuid === uuid); return !!o?.defensa && !evitado(d, o) && !o.aplicado && esMio(uuid) && (actorDe(uuid)?.potraPara() ?? 0) > 0; },
    async hacer(m, d, { uuid }) {
      const o = d.objetivos.find(o => o.uuid === uuid);
      if (!(await actorDe(uuid).gastarPotra())) return avisar(tr("fanhunter.UI.NoTeQuedaPotra"));
      const t = await tirarDados(1);
      await mostrarDados(t.roll);
      await pedir("defensa", { id: m.id, uuid, defensa: { total: o.defensa.total + t.total, dados: [...o.defensa.dados, ...t.dados], potra: o.defensa.potra + 1 } });
    }
  },
  tirarDano: {
    puede: (d, m) => m.isOwner && !d.dano && !d.peligro && (golpe(d).exito || !!d.desvio) && (d.area || !d.objetivos.length || d.objetivos.some(o => !evitado(d, o))),
    async hacer(m, d) {
      const r = reservaDano(d), t = await tirarDados(r.dados, d.elite); // Los mindundis no repiten los 6 (98).
      await mostrarDados(t.roll);
      await repintar(m, { dano: { total: t.total, dados: t.dados, reserva: r.dados }, bono: r.lista });
    }
  },
  aplicarDano: { puede: (d, m, { uuid }) => { const o = d.objetivos.find(o => o.uuid === uuid); return !!d.dano && !!o && !o.aplicado && !evitado(d, o) && (game.user.isGM || m.isOwner); }, hacer: (m, _d, { uuid }) => pedir("dano", { id: m.id, uuid }) },
  aplicarTodo: { puede: (d, m) => !!d.dano && d.objetivos.filter(o => !o.aplicado && !evitado(d, o)).length > 1 && (game.user.isGM || m.isOwner), async hacer(m, d) { for (const o of d.objetivos) if (!o.aplicado && !evitado(d, o)) await pedir("dano", { id: m.id, uuid: o.uuid }); } },
  /** Suma a la tarjeta los tokens que el usuario tenga marcados (o seleccionados, si es el Animador). */
  sumarBlancos: {
    puede: (d, m) => m.isOwner && (d.area || d.peligro || !d.objetivos.length),
    async hacer(m, d) {
      const t = [...(game.user.targets ?? []), ...(game.user.isGM ? canvas?.tokens?.controlled ?? [] : [])].filter(t => t.actor && !d.objetivos.some(o => o.uuid === t.document.uuid));
      if (!t.length) return avisar(tr("fanhunter.UI.MarcaAntesLosBlancosEnEl"));
      await repintar(m, { objetivos: [...d.objetivos, ...t.map(x => objetivo(x.document.uuid, x.actor))] });
    }
  },
  /** Busca quién está dentro del área de efecto (90). */
  zona: {
    puede: (d, m) => m.isOwner && !!d.area && !!d.centro && (d.peligro || golpe(d).exito || !!d.desvio),
    async hacer(m, d) {
      const px = canvas.grid.size / canvas.grid.distance, dentro = canvas.tokens.placeables.filter(t => t.actor && !t.document.hidden && (d.area.tipo === "explosion" ? enExplosion(t.center, d.centro, d.area.valor * px) : t.actor.uuid !== d.uuid && enChorrazo(t.center, d.origen ?? d.centro, d.centro, d.area.valor * px)));
      canvas.ping?.(d.centro);
      const ya = d.objetivos.filter(o => o.aplicado || dentro.some(t => t.document.uuid === o.uuid));
      await repintar(m, { objetivos: [...ya, ...dentro.filter(t => !ya.some(o => o.uuid === t.document.uuid)).map(t => objetivo(t.document.uuid, t.actor))] });
    }
  },
  desviar: {
    puede: (d, m) => m.isOwner && !d.peligro && !!d.area && !golpe(d).exito && !d.desvio && !d.dano,
    async hacer(m, d) {
      const roll = await new Roll("1d6").evaluate(), dist = await new Roll("2d6").evaluate();
      await mostrarDados(roll); await mostrarDados(dist);
      const px = canvas?.ready ? canvas.grid.size / canvas.grid.distance : 1, centro = d.origen && d.centro ? puntoDesviado(d.origen, d.centro, roll.total, dist.total * px) : null;
      if (centro) canvas.ping?.(centro);
      await repintar(m, { desvio: { dado: roll.total, metros: dist.total }, centro, objetivos: [] });
    }
  },
  /** Ojocuidao (133): fallo con todo unos. */
  autogol: { puede: (d, m) => m.isOwner && autogol(d) && !d.autogolHecho, async hacer(m, d) { const r = reservaDano(d), t = await tirarDados(r.dados, d.elite); await mostrarDados(t.roll); const a = actorDe(d.uuid); await repintar(m, { autogolHecho: true, dano: { total: t.total, dados: t.dados, reserva: r.dados }, bono: r.lista, objetivos: [objetivo(a.uuid, a, true)] }); } },
  toque: { puede: (d, m) => m.isOwner && !!d.arma?.toque && golpe(d).exito && !d.dano, hacer(_m, d) { return chequeo(actorDe(d.uuid), `poder:${d.arma.toque}`, { rapido: true, competir: true, contra: "atributo:musculos", motivo: tr("fanhunter.UI.NombreGanaLaCompeticionParaQue", { nombre: d.arma.nombre }) }); } },
  cobertura: { puede: d => game.user.isGM && !d.directo, async hacer(m, d, { uuid, valor }) { d.objetivos.find(o => o.uuid === uuid).cobertura = Number(valor); await repintar(m, { objetivos: d.objetivos }); } },
  resiste: { puede: (d, m, { uuid }) => (game.user.isGM || m.isOwner) && !d.directo && !d.objetivos.find(o => o.uuid === uuid)?.aplicado, async hacer(m, d, { uuid, valor }) { d.objetivos.find(o => o.uuid === uuid).resiste = valor; await repintar(m, { objetivos: d.objetivos }); } },
  absorber: { puede: (d, _m, { uuid }) => !!d.dano && !d.objetivos.find(o => o.uuid === uuid)?.aplicado && esMio(uuid), hacer: (m, d, { uuid }) => absorber(m, d, uuid) }
});

/** Absorción (47): competición contra la tirada de daño; si gana, sube un atributo 1d por cada 10 puntos. */
async function absorber(m, d, uuid) {
  const a = actorDe(uuid), p = a.poder("absorcion"), { ATRIBUTOS } = await import("./config.mjs");
  const k = await dialogo(p.titulo, `<p>${tr("fanhunter.UI.CompiteConValorDContraLos", { valor: p.valor, total: d.dano.total })}</p><label class="fh-campo"><span>${tr("fanhunter.UI.Atributo")}</span><select name="k">${Object.entries(ATRIBUTOS).map(([k, n]) => `<option value="${k}">${n}</option>`).join("")}</select></label>`, [boton("ok", "Absorber", "fa-shield", (_e, b) => b.form.elements.k.value, { default: true })]);
  if (!k) return;
  const t = await tirarDados(p.valor);
  await mostrarDados(t.roll);
  const gana = t.total > d.dano.total, sube = gana ? Math.min(Math.floor(d.dano.total / 10), Math.max(0, a.system.atributos[k] * 2 - a.atributo(k))) : 0;
  await nota(p.titulo, gana ? tr("fanhunter.UI.SacaTotalContraTotal2YLo", { total: t.total, total2: d.dano.total, p: sube ? tr("fanhunter.UI.SubeDAKHastaEl", { sube, k: ATRIBUTOS[k] }) : "" }) : tr("fanhunter.UI.SacaTotalContraTotal2SeLo", { total: t.total, total2: d.dano.total }), { actor: a });
  if (sube) await a.createEmbeddedDocuments("Item", [{ name: tr("fanhunter.UI.AbsorcionSubeDAK", { sube, k: ATRIBUTOS[k] }), type: "efecto", img: p.img, system: { ambito: `atributo:${k}`, dados: sube, duracion: tr("fanhunter.UI.HastaElFinalDeLaEscena"), escena: true } }]);
  if (gana) await pedir("absorbido", { id: m.id, uuid });
}
PETICIONES.absorbido = async ({ id, uuid }, usuario) => {
  const m = game.messages.get(id), d = datosDe(m), o = d.objetivos.find(o => o.uuid === uuid);
  if (!o || o.aplicado || (usuario && !usuario.isGM && !actorDe(uuid)?.testUserPermission(usuario, "OWNER"))) throw new Error(tr("fanhunter.UI.NoSePuedeAbsorber"));
  o.aplicado = { n: 0, extra: "Absorbido." };
  await repintar(m, { objetivos: d.objetivos });
};

/* ---------- Recarga ---------- */

/** Cambiar el cargador es una acción completa (118). */
export async function recargar(actor, item) {
  const s = item.system, tipos = s.tipo.split(" "), hay = actor.items.filter(i => i.type === "municion" && tipos.includes(i.system.arma) && i.system.unidades > 0);
  if (s.cargador.value >= s.cargador.max) return avisar(tr("fanhunter.UI.ElCargadorYaEstaLleno"));
  if (!hay.length) return avisar(tr("fanhunter.UI.NoLlevasMunicionParaNamePasate", { name: item.name }));
  let m = hay[0];
  if (hay.length > 1) {
    const id = await dialogo(tr("fanhunter.UI.ConQueRecargas"), `<label class="fh-campo"><span>${tr("fanhunter.UI.Municion")}</span><select name="m">${hay.map(i => `<option value="${i.id}">${foundry.utils.escapeHTML(i.name)} (${i.system.unidades})</option>`).join("")}</select></label>`, [boton("ok", "Recargar", "fa-rotate", (_e, b) => b.form.elements.m.value, { default: true })]);
    m = actor.items.get(id);
    if (!m) return;
  }
  const mismo = m.system.tipo === s.cargada, dentro = mismo ? s.cargador.value : 0, n = Math.min(s.cargador.max - dentro, m.system.unidades);
  const antes = mismo ? null : actor.items.find(i => i.type === "municion" && i.system.arma === m.system.arma && i.system.tipo === s.cargada);
  if (antes && s.cargador.value) await antes.update({ "system.unidades": antes.system.unidades + s.cargador.value }); // Lo que quedaba vuelve a la mochila.
  await item.update({ "system.cargador.value": dentro + n, "system.cargada": m.system.tipo });
  await m.update({ "system.unidades": m.system.unidades - n });
  return nota(tr("fanhunter.UI.Recargando"), tr("fanhunter.UI.NameRecargaName2NDeMax", { name: actor.name, name2: item.name, n: dentro + n, max: s.cargador.max }), { actor });
}

registraDatos({ DESARMADO });
