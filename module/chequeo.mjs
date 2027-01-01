/** Chequeos, competiciones y lo que pasa después de cada uno. */
import { DIFICULTADES, ESTADOS, HABILIDADES, ID, icono, nombreDificultad } from "./config.mjs";
import { chaladura, clasificar, esFisica, estorbaArmadura, mitad, resultado } from "./reglas.mjs";
import { njs } from "./documentos.mjs";
import { BOTONES, PETICIONES, VISTAS, actorDe, avisar, boton, crearTarjeta, datosDe, dialogo, esMio, mostrarDados, nota, participar, pedir, pintar, repintar, tirarDados } from "./tarjetas.mjs";
import { t as tr } from "./i18n.mjs";

const ajuste = k => game.settings.get(ID, k);
const signo = n => (n > 0 ? `+${n}d` : `${n}d`.replace("-", "−"));

/* ---------- Modificadores ---------- */

/**
 * Todo lo que suma o resta dados a una prueba. `fijo`: no se puede quitar. `marcado`: viene puesto.
 * uso: "cuerpo", "disparo", "defensa" o vacío.
 */
export function modificadores(actor, r, { uso = "", tipo = "" } = {}) {
  const l = [], s = actor.system, pon = (id, nombre, dados, x = {}) => l.push({ id, nombre, dados, fijo: true, marcado: true, ...x });
  const armadura = actor.armadura;
  if (armadura && esFisica(r.clase, r.clave) && estorbaArmadura(armadura.system.engorro, actor.atributo("reflejos"), s.habilidades.cabriolas)) pon("armadura", tr("fanhunter.UI.TeEstorbaName", { name: armadura.name }), -1);
  if (s.carga === "cargado") pon("carga", tr("fanhunter.UI.VasCargado"), -1);
  if (s.carga === "doblao") pon("carga", tr("fanhunter.UI.VasDoblao"), -2);
  const c = actor.concentrado;
  if (c && !(r.clase === "poder" && r.clave === c.id)) pon("concentrado", tr("fanhunter.UI.ConcentradoEnName", { name: c.name }), -1);
  if (ajuste("heridasTochas") && s.pupas.value * 2 < s.pupas.max && !actor.tiene("no-hay-dolor")) pon("tochas", tr("fanhunter.UI.HeridasTochas"), -1);
  if (s.fanpirismo) pon("fanpirismo", "Fanpirismo", -s.fanpirismo);
  if (actor.statuses.has("cables")) pon("cables", tr("fanhunter.UI.HasPerdidoLosPapeles"), -1);
  const furia = actor.statuses.has("berserker");
  if (furia) pon("furia", tr("fanhunter.UI.FuriaBerserker"), uso === "cuerpo" ? 2 : -1);
  if (actor.tiene("artes-marciales") && (uso === "cuerpo" || uso === "defensa")) pon("marciales", tr("fanhunter.UI.ArtesMarciales"), 1);
  if (uso === "defensa" && actor.items.some(i => i.type === "arma" && i.system.equipada && i.system.especiales.trasto) && !fornido(actor)) pon("trasto", tr("fanhunter.UI.LlevasUnTrasto"), -1);
  for (const e of actor.de("efecto")) if (e.system.ambito === "todo") pon(`efecto-${e.id}`, e.name, e.system.dados);
  // Lo que depende de la escena: lo marca el jugador.
  const quiza = (id, nombre, dados, x) => pon(id, nombre, dados, { fijo: false, marcado: false, ...x });
  for (const t of actor.de("tara")) {
    if (t.system.clave === "atrofia") quiza(`tara-${t.id}`, t.titulo, -2);
    if (t.system.clave === "estigma" && r.clase !== "poder") quiza(`tara-${t.id}`, t.titulo, -1);
    if (t.system.clave === "despistado") quiza(`tara-${t.id}`, tr("fanhunter.UI.NameEstasEnOtraCosa", { name: t.name }), -1);
  }
  for (const o of actor.de("cona")) if (o.system.clave === "odio-loco" && (uso === "cuerpo" || uso === "disparo")) { quiza(`odio-${o.id}`, `${o.titulo}`, 1); quiza(`odio2-${o.id}`, tr("fanhunter.UI.TituloUnSoloIndividuo", { titulo: o.titulo }), 2); }
  if (!uso) for (const k of actor.de("equipo")) {
    if (k.system.categoria === "kit") quiza("kit", k.titulo, 1, { unico: "kit" });
    if (k.system.clave === "camaleonico" && r.clave === "sigilo") quiza("camaleonico", k.name, 2);
  }
  const res = actor.de("superpoder").filter(p => p.system.clave === "resistencia");
  if (!uso) for (const p of res) if (p.id !== r.clave) quiza(`res-${p.id}`, tr("fanhunter.UI.TituloResistesUnEfecto", { titulo: p.titulo }), p.valor);
  const a = actor.arquetipo;
  if (a?.system.clave === "megafan" && r.clase === "habilidad" && !a.system.regla.usado) quiza("fanboyismo", `Fanboyismo${a.system.detalle ? ` (${a.system.detalle})` : ""}`, actor.atributo("agallas"), { pista: tr("fanhunter.UI.UnaVezPorSesion") });
  if (tipo === "canguelo") return l.filter(m => m.id !== "kit");
  return l;
}
export const fornido = a => a.atributo("musculos") >= 4 || a.system.habilidades.atletismo >= 4;

/** Sin la habilidad, cada Animador tiene su solución (79). */
export function sinHabilidad(actor, r) {
  if (r.dados > 0 || r.clase !== "habilidad") return r;
  const modo = ajuste("sinHabilidad"), at = actor.atributo(r.atributo);
  if (modo === "joperra") return r;
  const pena = modo === "sensata" ? 2 : 0;
  return { ...r, dados: Math.max(0, at - pena), suplente: tr("fanhunter.UI.NombreSinTenerlaAtributoP", { nombre: r.nombre, p: pena ? " −2d" : "" }) };
}

/* ---------- Abrir y tirar ---------- */

const todas = actor => {
  const l = Object.keys(HABILIDADES).filter(k => !HABILIDADES[k].esp && actor.system.habilidades[k] > 0).map(k => actor.reserva(`habilidad:${k}`));
  return [...l, ...actor.system.especialidades.filter(e => e.dados > 0).map(e => actor.reserva(`especialidad:${e.id}`))];
};

/**
 * Diálogo de chequeo. op: { dificultad, motivo, rapido, uso, tipo, mods: [extra], despues, competir, fija }
 * Devuelve lo elegido sin tirar: { r, dados, mods, dificultad, motivo, auto, competir, whisper }.
 */
export async function preparar(actor, prueba, op = {}) {
  let r = actor.reserva(prueba);
  if (!r) return avisar(tr("fanhunter.UI.EsaHabilidadYaNoEstaEn"));
  const sin = r.dados <= 0 && r.clase === "habilidad";
  const mods = [...modificadores(actor, r, op), ...(op.mods ?? [])];
  let el = { mods: mods.filter(m => m.marcado).map(m => m.id), extra: 0, dificultad: op.dificultad ?? ajuste("ultimaDificultad"), motivo: op.motivo ?? "", auto: false, ayudan: [], similar: "", competir: !!op.competir, oculto: false };
  const parecidas = sin && ajuste("sinHabilidad") === "sensata" ? todas(actor) : [];
  if (!op.rapido) {
    const ayudantes = op.uso ? [] : [...new Set([...njs(), ...(game.user.isGM ? canvas?.tokens?.controlled ?? [] : []).map(t => t.actor)])].filter(a => a && a !== actor && a.esPersonaje)
      .map(a => ({ id: a.uuid, nombre: a.name, dados: mitad(equivalente(a, r)) })).filter(a => a.dados > 0);
    const base = sinHabilidad(actor, r);
    const content = await pintar("dialogo-chequeo", {
      r: base, original: r, sin, parecidas, modo: ajuste("sinHabilidad"), mods, ayudantes, op, dificultades: Object.entries(DIFICULTADES).map(([n, t]) => ({ n: +n, t, sel: +n === el.dificultad })), otra: !(el.dificultad in DIFICULTADES), el,
      contra: HABILIDADES[r.clave]?.contra ? HABILIDADES[HABILIDADES[r.clave].contra].nombre : "", nnj: !!actor.system.estatus, ayuda: HABILIDADES[r.clave]?.ayuda ?? "", esDJ: game.user.isGM
    });
    el = await dialogo(op.titulo ?? r.nombre, content, [
      ...(op.despues || op.uso || op.fija ? [] : [boton("competir", "Competir", "fa-people-arrows", (_e, b) => ({ ...leerForm(b.form), competir: true }))]),
      boton("tirar", "Tirar", "fa-dice-six", (_e, b) => leerForm(b.form), { default: true })
    ], { render: (_e, d) => cuentas((d.element ?? d).querySelector("form"), mods, base.dados, parecidas, ayudantes) });
    if (!el) return null;
    if (!op.fija && !op.despues) game.settings.set(ID, "ultimaDificultad", el.dificultad);
    const p = parecidas.find(x => x.prueba === el.similar);
    if (p) r = { ...p, dados: Math.max(0, p.dados - 1), suplente: tr("fanhunter.UI.EnLugarDeNombre1d", { nombre: r.nombre }) };
    else r = base;
    for (const a of ayudantes) if (el.ayudan.includes(a.id)) mods.push({ id: `pena-${a.id}`, nombre: tr("fanhunter.UI.EnPenaConNombre", { nombre: a.nombre }), dados: a.dados });
    el.mods.push(...el.ayudan.map(id => `pena-${id}`));
  } else r = sinHabilidad(actor, r);
  const puestos = mods.filter(m => el.mods.includes(m.id));
  if (el.extra) puestos.push({ id: "extra", nombre: el.extra > 0 ? tr("fanhunter.UI.Bonificacion") : tr("fanhunter.UI.Penalizacion"), dados: el.extra });
  if (puestos.some(m => m.id === "fanboyismo")) await actor.arquetipo.update({ "system.regla.usado": true });
  return { r, mods: puestos, dados: Math.max(0, r.dados + puestos.reduce((s, m) => s + m.dados, 0)), dificultad: el.dificultad, motivo: el.motivo, auto: el.auto, competir: el.competir, oculto: el.oculto };
}
function equivalente(actor, r) {
  if (r.clase !== "habilidad" || !HABILIDADES[r.clave].esp) return actor.reserva(r.clase === "poder" ? "atributo:" + r.atributo : `${r.clase}:${r.clave}`)?.dados * (r.clase === "poder" ? 0 : 1);
  return Math.max(0, ...actor.system.especialidades.filter(e => e.hab === r.clave).map(e => e.dados));
}
export function leerForm(form) {
  const e = form.elements, v = n => e[n]?.value ?? "", d = v("dificultad");
  return {
    mods: [...form.querySelectorAll("[name=mod]:checked, [name=mod][type=hidden]")].map(x => x.value), ayudan: [...form.querySelectorAll("[name=ayuda]:checked")].map(x => x.value),
    extra: Number(v("extra")) || 0, dificultad: Number(d === "otra" ? v("otra") : d) || 10, motivo: v("motivo").trim(), auto: !!e.auto?.checked, similar: v("similar"), oculto: !!e.oculto?.checked
  };
}
/** Mantiene a la vista cuántos dados salen. */
function cuentas(form, mods, base, parecidas, ayudantes) {
  const cifra = form.querySelector("[data-dados]"), otra = form.querySelector("[name=otra]");
  const ver = ev => {
    const el = leerForm(form), p = parecidas.find(x => x.prueba === el.similar);
    if (ev?.target?.dataset.unico && ev.target.checked) for (const x of form.querySelectorAll(`[data-unico="${ev.target.dataset.unico}"]`)) if (x !== ev.target) x.checked = false;
    const n = Math.max(0, (p ? p.dados - 1 : base) + el.extra + mods.filter(m => leerForm(form).mods.includes(m.id)).reduce((s, m) => s + m.dados, 0) + ayudantes.filter(a => el.ayudan.includes(a.id)).reduce((s, a) => s + a.dados, 0));
    cifra.textContent = n ? `${n}d` : tr("fanhunter.UI.N0dFalloAutomatico");
    if (otra) otra.hidden = form.elements.dificultad?.value !== "otra";
  };
  form.addEventListener("change", ver);
  for (const b of form.querySelectorAll("[data-paso]")) b.addEventListener("click", () => { const i = form.elements.extra; i.value = Math.max(-9, Math.min(9, Number(i.value) + Number(b.dataset.paso))); ver(); });
  ver();
}

/** Tira una reserva ya preparada: con dados o, para NNJs, contando un 4 por dado (217). */
export async function lanzar(prep, { explota = true } = {}) {
  if (prep.auto) return { total: prep.dados * 4, dados: Array(prep.dados).fill(4), roll: null };
  return tirarDados(prep.dados, explota);
}

/** Un chequeo completo. Devuelve el mensaje. */
export async function chequeo(actor, prueba, op = {}) {
  if (!actor?.isOwner) return avisar(tr("fanhunter.UI.EseNarizonNoEsTuyo"));
  if (prueba === "canguelo") return canguelo(actor, op);
  const prep = await preparar(actor, prueba, op);
  if (!prep) return;
  if (prep.competir) return abrirCompeticion(actor, prep, op);
  const t = await lanzar(prep);
  const d = {
    uuid: actor.uuid, nombre: actor.name, img: actor.img, prueba: prep.r.nombre, suplente: prep.r.suplente ?? "", reserva: prep.dados, dados: t.dados, total: t.total, potra: 0, dificultad: op.dificultad !== undefined && op.fija ? op.dificultad : prep.dificultad,
    mods: prep.mods.map(({ nombre, dados }) => ({ nombre, dados })), motivo: prep.motivo, auto: prep.auto, despues: op.despues ?? null, hecho: "", avanza: false, sinPotra: !!op.sinPotra || prep.dados <= 0 || (!!actor.concentrado && actor.concentrado.id !== prep.r.clave),
    elite: actor.elite
  };
  const m = await crearTarjeta("chequeo", d, { actor, rolls: t.roll ? [t.roll] : [], whisper: prep.oculto ? game.users.filter(u => u.isGM).map(u => u.id) : [] });
  // Sin nada que mejorar, las consecuencias salen solas.
  if (d.despues && (conResultado(d).exito || d.sinPotra || !actor.potraDisponible)) await aplicarDespues(m);
  return m;
}

const conResultado = d => {
  const r = resultado(d.total, d.dificultad), con = ajuste("criticos");
  return { ...r, exito: r.exito || d.avanza, critico: con && d.elite && r.critico, pifia: con && r.pifia && !d.avanza };
};
VISTAS.chequeo = d => {
  const r = conResultado(d), t = d.despues && !d.hecho ? DESPUES[d.despues.tipo]?.anuncio?.(d, r) : "";
  return { ...d, ...r, nivel: nombreDificultad(d.dificultad), grito: r.critico ? tr("fanhunter.UI.Critico") : r.pifia ? tr("fanhunter.UI.Pifia") : d.avanza ? tr("fanhunter.UI.PorLosPelos") : r.exito ? tr("fanhunter.UI.Conseguido") : "Fallo", faltan: Math.max(0, d.dificultad - d.total), anuncio: t, mods: d.mods.map(m => ({ ...m, signo: signo(m.dados) })) };
};

/* ---------- Canguelo ---------- */

export async function canguelo(actor, op = {}) {
  const fobia = !!op.fobia;
  if (actor.tiene("nervios-de-acero") && !fobia) return nota(tr("fanhunter.UI.NerviosDeAcero"), tr("fanhunter.UI.NameNiSeInmutaSuperaEl", { name: actor.name }), { actor });
  return chequeo(actor, "atributo:agallas", { titulo: tr("fanhunter.UI.ChequeoDeCanguelo"), dificultad: 10, motivo: tr("fanhunter.UI.Canguelo"), ...op, tipo: "canguelo", despues: { tipo: "canguelo" } });
}
export const nombreEstado = k => ESTADOS[k].name.toLowerCase();
export async function enloquecer(actor, grado) {
  if (!grado) return "";
  const ya = actor.chaladura;
  // Repetir un estado lo agrava (109).
  if (grado === "acarajotado" && ya === "acarajotado") grado = "escagarrinado";
  if (grado === "histerico" && ya === "histerico") grado = "catatonico";
  const d = ["escagarrinado", "catatonico"].includes(grado) ? await tirarDados(1, false) : { total: 1, roll: null };
  if (ya && ya !== grado) await actor.poner(ya, false);
  await actor.poner(grado);
  const asaltos = grado === "escagarrinado" ? (ya === "escagarrinado" ? actor.system.asaltos : 0) + d.total : grado === "acarajotado" ? 1 : 0;
  await actor.update({ "system.asaltos": asaltos });
  const conc = actor.concentrado;
  if (conc) await perderConcentracion(actor);
  return { acarajotado: tr("fanhunter.UI.AcarajotadoPierdeSuSiguienteAccionY"), escagarrinado: tr("fanhunter.UI.EscagarrinadoAsaltosAsaltoPSinHacer", { asaltos, p: asaltos === 1 ? "" : "s" }), histerico: tr("fanhunter.UI.HistericoHaraLoQueSeaPor"), catatonico: tr("fanhunter.UI.CatatonicoDuranteTotalDiaPDespues", { total: d.total, p: d.total === 1 ? "" : "s" }) }[grado];
}
/** Un golpe de 5 o más, o un susto, obliga a un chequeo Chungo del superpoder (46). */
export const perderConcentracion = actor => {
  const p = actor.concentrado;
  return p && chequeo(actor, `poder:${p.id}`, { rapido: true, dificultad: 15, fija: true, motivo: tr("fanhunter.UI.MantenerName", { name: p.name }), despues: { tipo: "concentracion", poder: p.id } });
};

/* ---------- Lo que pasa después ---------- */

const pupas = n => `${n} ${n === 1 ? "pupa" : "pupas"}`;
/** tipo → { anuncio(d, r): qué va a pasar, hacer(d, r, actor): lo hace y devuelve el texto } */
export const DESPUES = {
  canguelo: { anuncio: (d, r) => (r.exito ? "" : tr("fanhunter.UI.SeQuedariaP", { p: nombreEstado(chaladura(d.dificultad - d.total)) })), hacer: (d, r, a) => (r.exito ? tr("fanhunter.UI.SeQuedaMasAnchoQueUn") : enloquecer(a, chaladura(d.dificultad - d.total))) },
  machacado: { anuncio: (_d, r) => (r.exito ? "" : tr("fanhunter.UI.CaeriaInconsciente")), hacer: async (_d, r, a) => { if (r.exito) return tr("fanhunter.UI.AguantaConscienteYPuedeActuarEste"); await a.poner("machacado", false); await a.poner("inconsciente"); await soltarPoderes(a); return tr("fanhunter.UI.CaeInconsciente"); } },
  concentracion: { anuncio: (_d, r) => (r.exito ? "" : tr("fanhunter.UI.SeDesactivariaElSuperpoder")), hacer: async (d, r, a) => { if (r.exito) return tr("fanhunter.UI.MantieneLaConcentracion"); await a.items.get(d.despues.poder)?.update({ "system.activo": false }); return tr("fanhunter.UI.PierdeLaConcentracionYElSuperpoder"); } },
  auxilios: {
    hacer: async (d, r) => {
      const o = actorDe(d.despues.objetivo);
      if (!r.exito) { await pedir("curar", { uuid: d.despues.objetivo, cantidad: 0, auxilios: true }); return tr("fanhunter.UI.NoFuncionaYNameNoPuede", { name: o.name }); }
      const t = await tirarDados(r.critico ? 4 : 2, false), n = o.system.pupas.value <= 0 ? mitad(t.total) : t.total;
      await mostrarDados(t.roll);
      await pedir("curar", { uuid: d.despues.objetivo, cantidad: n, auxilios: true });
      return `${o.name} recupera ${pupas(n)} (${t.dados.join(" + ")}${n !== t.total ? tr("fanhunter.UI.ALaMitad") : ""}).`;
    }
  },
  apagarse: { hacer: async (_d, r, a) => { if (!r.exito) return tr("fanhunter.UI.SigueArdiendo"); await a.poner("enllamas", false); return tr("fanhunter.UI.SeApaga"); } },
  emboscada: { hacer: async (_d, r) => (r.exito ? tr("fanhunter.UI.ReaccionaATiempoYPuedeActuar") : tr("fanhunter.UI.LePillanEnBabiaPierdeSu")) },
  cables: { hacer: async (_d, r, a) => { if (r.exito) return tr("fanhunter.UI.MantieneLaCompostura"); await a.poner("cables"); return tr("fanhunter.UI.PierdeLosPapeles1dATodo"); } },
  fanpiro: {
    hacer: async (_d, r, a) => {
      if (r.exito) return tr("fanhunter.UI.AguantaElMonoOtraSemana");
      const n = a.system.fanpirismo + 1;
      await a.update({ "system.fanpirismo": n });
      if (n < a.system.atributos.agallas) return tr("fanhunter.UI.FanpirismoNDATodo", { n });
      await a.update({ "system.fanpirismo": 0 });
      return tr("fanhunter.UI.ElFanpirismoAlcanzaSusAgallasP", { p: await enloquecer(a, "catatonico") });
    }
  },
  pastoso: {
    hacer: async (d, r, a) => {
      const c = a.items.find(i => i.system.clave === "pastoso");
      if (!r.exito) { await c?.update({ "system.usado": true }); return tr("fanhunter.UI.ElContableDiceQueNiHablar"); }
      if (d.despues.item) await a.createEmbeddedDocuments("Item", [d.despues.item]);
      return tr("fanhunter.UI.LoPagaLaFortunaFamiliar");
    }
  },
  peequis: {
    anuncio: (_d, r) => (r.exito ? "" : tr("fanhunter.UI.LosPeequisSePerderian")),
    hacer: async (d, r, a) => {
      const { coste, ruta, valor, texto } = d.despues;
      if (a.system.peequis.value < coste) return tr("fanhunter.UI.YaNoTienePeequisParaEso");
      await a.update({ "system.peequis.value": a.system.peequis.value - coste, ...(r.exito ? rutaEspecialidad(a, ruta, valor) : {}) });
      return r.exito ? tr("fanhunter.UI.TextoGastaCostePeequis", { texto, coste }) : tr("fanhunter.UI.NoLoConsigueYPierdeLos", { coste });
    }
  },
  tacticas: { hacer: async (d, r, a) => { if (!r.exito) return tr("fanhunter.UI.NadieEntiendeLasOrdenes"); await crearTarjeta("tacticas", { uuid: a.uuid, nombre: a.name, puntos: a.system.habilidades.tacticas, dados: [] }, { actor: a }); return tr("fanhunter.UI.RepartePotraTemporalEntreLosSuyos"); } },
  campo: {
    anuncio: (_d, r) => (r.exito ? "" : tr("fanhunter.UI.ElCampoPetaria")),
    hacer: async (d, r, a) => {
      const p = a.items.get(d.despues.poder);
      if (r.exito) return tr("fanhunter.UI.ElCampoAguanta");
      await p?.update({ "system.activo": false });
      const n = await a.herir(d.despues.dano, { motivo: "campo" });
      return tr("fanhunter.UI.ElCampoPetaYSeCome", { n: pupas(n) });
    }
  },
  caida: {
    hacer: async (d, _r, a) => {
      const menos = d.total >= 15 ? 2 : d.total >= 10 ? 1 : 0, t = await tirarDados(Math.max(0, d.despues.dados - menos), false);
      await mostrarDados(t.roll);
      const n = d.despues.mitad ? mitad(t.total) : t.total;
      await a.herir(n, { motivo: tr("fanhunter.UI.Caida") });
      return tr("fanhunter.UI.PPierdeN", { p: menos ? tr("fanhunter.UI.CaeBienMenosDMenosDe", { menos }) : "", n: pupas(n) });
    }
  },
  toxina: { hacer: async (d, r, a) => { if (r.exito) return tr("fanhunter.UI.LaToxinaNoLeAfecta"); const n = await a.herir(d.despues.dano, { motivo: "toxina" }); return tr("fanhunter.UI.EfectoPTendraQueRepetirEl", { efecto: d.despues.efecto, p: n ? tr("fanhunter.UI.YNDeDanoDirecto", { n: pupas(n) }) : "", incubacion: d.despues.incubacion }); } },
  frio: { hacer: async (_d, r, a) => { if (r.exito) return tr("fanhunter.UI.LoSoporta"); const t = await tirarDados(2, false); await mostrarDados(t.roll); await a.herir(t.total, { motivo: "clima" }); return tr("fanhunter.UI.PierdeTotal", { total: pupas(t.total) }); } },
  bajona: { hacer: async (d, r, a) => { if (r.exito) return tr("fanhunter.UI.SeLePasaSinBajona"); await a.createEmbeddedDocuments("Item", [{ name: tr("fanhunter.UI.BajonaDeDrogasDeCombate"), type: "efecto", img: icono("efecto"), system: { ambito: d.despues.ambito, dados: -1, duracion: "24 horas" } }]); return tr("fanhunter.UI.LeEntraLaBajona1dA"); } },
  marcha: { hacer: async (d, r) => (d.total >= 30 ? tr("fanhunter.UI.QuintupleDeLoNormal") : r.exito ? tr("fanhunter.UI.CuadrupleDeLoNormal") : tr("fanhunter.UI.EnAlgunPuntoDelRecorridoSe")) }
};
export const rutaEspecialidad = (a, ruta, valor) => {
  if (!ruta.startsWith("especialidad:")) return { [ruta]: valor };
  return { "system.especialidades": a.system.toObject().especialidades.map(e => (e.id === ruta.slice(13) ? { ...e, dados: valor } : e)) };
};
export async function soltarPoderes(a) {
  const l = a.de("superpoder").filter(p => p.system.activo && p.activacion !== "innato").map(p => ({ _id: p.id, "system.activo": false }));
  if (l.length) await a.updateEmbeddedDocuments("Item", l);
}
async function aplicarDespues(m) {
  const d = datosDe(m);
  if (!d.despues || d.hecho) return;
  const hecho = await DESPUES[d.despues.tipo].hacer(d, conResultado(d), actorDe(d.uuid));
  return repintar(m, { hecho: hecho || "Hecho." });
}

/* ---------- Competiciones ---------- */

async function abrirCompeticion(actor, prep, op) {
  const t = await lanzar(prep);
  const contra = op.contra ?? (HABILIDADES[prep.r.clave]?.contra ? `habilidad:${HABILIDADES[prep.r.clave].contra}` : prep.r.prueba.startsWith("atributo") ? prep.r.prueba : "");
  return crearTarjeta("competicion", { motivo: prep.motivo, contra, nota: op.nota ?? "", participantes: [participante(actor, prep, t)] }, { actor, rolls: t.roll ? [t.roll] : [] });
}
const participante = (actor, prep, t) => ({ uuid: actor.uuid, nombre: actor.name, img: actor.img, prueba: `${prep.r.nombre} ${prep.dados}d`, total: t.total, dados: t.dados, potra: 0, sinPotra: !!actor.concentrado && actor.concentrado.id !== prep.r.clave });
const nombrePrueba = p => { const [c, k] = p.split(":"); return c === "habilidad" ? HABILIDADES[k]?.nombre : c === "atributo" ? { agallas: tr("fanhunter.UI.Agallas"), musculos: tr("fanhunter.UI.Musculos"), hostias: tr("fanhunter.UI.Hostias") }[k] ?? k : ""; };
VISTAS.competicion = d => {
  const r = clasificar(d.participantes), con = ajuste("criticos"), abierta = d.participantes.length < 2;
  return { ...d, abierta, contraNombre: d.contra ? nombrePrueba(d.contra) : "", empate: !abierta && !r.some(x => x.gana), participantes: d.participantes.map((p, i) => ({ ...p, ...r[i], critico: con && r[i].critico, pifia: con && r[i].pifia })) };
};

/** Añade a una tirada los dados de un punto de potra. Si la tarjeta la publicó otro cliente, lo hace el del Animador. */
export async function sumarDados(m, t, potra = 1) {
  if (!m.isOwner) return pedir("sumarDados", { id: m.id, total: t.total, dados: t.dados, potra });
  const d = datosDe(m);
  await repintar(m, { total: d.total + t.total, dados: [...d.dados, ...t.dados], potra: d.potra + potra });
  if (d.despues && !d.hecho && conResultado(datosDe(m)).exito) await aplicarDespues(m);
}
const deQuien = (id, usuario) => {
  const m = game.messages.get(id), d = m?.flags[ID]?.datos;
  if (!d?.uuid || (usuario && !usuario.isGM && !actorDe(d.uuid)?.testUserPermission(usuario, "OWNER"))) throw new Error(tr("fanhunter.UI.EsaTiradaNoEsTuya"));
  return m;
};
PETICIONES.sumarDados = async ({ id, total, dados, potra }, usuario) => {
  if (!Array.isArray(dados) || dados.some(n => !(n >= 1 && n <= 6)) || dados.reduce((s, n) => s + n, 0) !== total) throw new Error(tr("fanhunter.UI.TiradaNoValida"));
  await sumarDados(deQuien(id, usuario), { total, dados }, potra ? 1 : 0);
};
PETICIONES.resolver = async ({ id }, usuario) => { await aplicarDespues(deQuien(id, usuario)); };

PETICIONES.potraTemporal = async ({ id, uuid }) => {
  const m = game.messages.get(id), d = datosDe(m), a = actorDe(uuid), asalto = game.combat?.started ? `${game.combat.id}-${game.combat.round}` : "";
  if (m.flags[ID].tipo !== "tacticas" || !a || d.dados.length >= d.puntos) throw new Error(tr("fanhunter.UI.YaNoQuedaPotraQueRepartir"));
  if (asalto && a.getFlag(ID, "potraAsalto") === asalto) throw new Error(`${a.name} ya ha recibido potra este asalto.`);
  await a.update({ "system.potra.temporal": a.system.potra.temporal + 1, [`flags.${ID}.potraAsalto`]: asalto });
  await repintar(m, { dados: [...d.dados, a.name] });
};

/* ---------- Botones ---------- */

Object.assign(BOTONES, {
  potra: {
    puede: d => !d.hecho && !d.sinPotra && !d.auto && esMio(d.uuid) && (actorDe(d.uuid)?.potraDisponible ?? 0) > 0,
    async hacer(m, d) {
      const a = actorDe(d.uuid);
      if (!(await a.gastarPotra())) return avisar(tr("fanhunter.UI.NoTeQuedaPotraEnFanhunter"));
      const t = await tirarDados(1);
      await mostrarDados(t.roll);
      await sumarDados(m, t);
    }
  },
  /** 5 peequis devuelven toda la potra, incluso a mitad de una tirada (113). */
  rellenarPotra: {
    puede: d => !d.hecho && !d.sinPotra && !conResultado(d).exito && esMio(d.uuid) && !actorDe(d.uuid)?.potraDisponible && actorDe(d.uuid)?.system.peequis?.value >= 5,
    async hacer(m, d) { const a = actorDe(d.uuid); await a.update({ "system.peequis.value": a.system.peequis.value - 5, "system.potra.value": a.system.potra.max }); await sumarDados(m, { total: 0, dados: [] }, 0); }
  },
  despues: { puede: d => !!d.despues && !d.hecho && esMio(d.uuid), hacer: m => (m.isOwner ? aplicarDespues(m) : pedir("resolver", { id: m.id })) },
  /** Avanzar fallando (79): lo decide el Animador y solo si ya no queda potra. */
  avanzar: {
    puede: d => game.user.isGM && !d.hecho && !conResultado(d).exito && !d.avanza && actorDe(d.uuid)?.type === "narizon",
    async hacer(m, d) {
      if (actorDe(d.uuid)?.potraDisponible && !d.sinPotra) return avisar(tr("fanhunter.UI.PrimeroQueSeGasteLaPotra"));
      await repintar(m, { avanza: true });
      if (d.despues) await aplicarDespues(m);
    }
  },
  oponerse: {
    async hacer(m, d) {
      const { miNarizon } = await import("./documentos.mjs"), a = miNarizon();
      if (!a) return avisar(tr("fanhunter.UI.SeleccionaElTokenDeQuienSe"));
      if (d.participantes.some(p => p.uuid === a.uuid)) return avisar(`${a.name} ya participa.`);
      const prep = await preparar(a, d.contra || "atributo:agallas", { competir: true, fija: true, motivo: d.motivo, titulo: tr("fanhunter.UI.NameSeOpone", { name: a.name }) });
      if (!prep) return;
      const t = await lanzar(prep);
      await mostrarDados(t.roll);
      await participar(m, participante(a, prep, t));
    }
  },
  potraCompeticion: {
    puede: (d, _m, x) => { const p = d.participantes[x.i]; return !!p && !p.sinPotra && d.participantes.length > 1 && esMio(p.uuid) && (actorDe(p.uuid)?.potraDisponible ?? 0) > 0; },
    async hacer(m, d, { i }) {
      const p = d.participantes[i];
      if (!(await actorDe(p.uuid).gastarPotra())) return avisar(tr("fanhunter.UI.NoTeQuedaPotra"));
      const t = await tirarDados(1);
      await mostrarDados(t.roll);
      await participar(m, { ...p, total: p.total + t.total, dados: [...p.dados, ...t.dados], potra: p.potra + 1 });
    }
  },
  /** Petición del Animador: cada cual tira con su narizón. */
  tirarPedido: {
    async hacer(_m, d, _x, ev) {
      const { miNarizon } = await import("./documentos.mjs"), a = miNarizon();
      if (!a) return avisar(tr("fanhunter.UI.SeleccionaUnTokenOAsignaUn"));
      return chequeo(a, d.prueba, { dificultad: d.dificultad, fija: true, motivo: d.motivo, rapido: ev.shiftKey, ...(d.prueba === "canguelo" ? { fobia: d.fobia } : {}) });
    }
  },
  /** Tácticas (94): cada uno coge como mucho 1 punto por asalto. */
  cogerPotra: {
    puede: d => d.dados.length < d.puntos,
    async hacer(m, _d) {
      const { miNarizon } = await import("./documentos.mjs"), a = miNarizon();
      if (!a) return avisar(tr("fanhunter.UI.SeleccionaElTokenDeQuienRecibe"));
      await pedir("potraTemporal", { id: m.id, uuid: a.uuid });
    }
  }
});
