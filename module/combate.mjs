/** Asaltos (83-85, 93-94, 99, 104): iniciativa por Reflejos, emboscadas, aguantar y lo que pasa al empezar cada turno. */
import { ID } from "./config.mjs";
import { penaMachacado } from "./reglas.mjs";
import { chequeo, nombreEstado } from "./chequeo.mjs";
import { nota, tirarDados, unaVez } from "./tarjetas.mjs";
import { t as tr } from "./i18n.mjs";

/** En los empates actúa antes un NJ que un NNJ (84). */
const orden = a => (a?.esPersonaje ? a.atributo("reflejos") + (a.type === "narizon" ? 0.5 : 0) : 0);

export class FHCombat extends Combat {
  async rollInitiative(ids) {
    const l = (typeof ids === "string" ? [ids] : [...ids]).map(id => this.combatants.get(id)).filter(c => c?.isOwner)
      .map(c => ({ _id: c.id, initiative: c.getFlag(ID, "emboscador") && this.round <= 1 ? 10 + orden(c.actor) / 100 : orden(c.actor) }));
    if (l.length) await this.updateEmbeddedDocuments("Combatant", l);
    return this;
  }
  async startCombat() {
    await this.rollInitiative(this.combatants.map(c => c.id));
    return super.startCombat();
  }
  /** Quien aguantaba la iniciativa actúa ahora mismo, antes que el que tiene el turno. */
  async actuarAhora(c) {
    const actual = this.combatant;
    await c.update({ initiative: (actual?.initiative ?? 0) + 0.001, [`flags.${ID}`]: { aguanta: false, restaurar: true } });
    const i = this.turns.findIndex(t => t.id === c.id);
    if (i >= 0) await this.update({ turn: i });
    return nota(tr("fanhunter.UI.Ahora"), tr("fanhunter.UI.NameDejaDeAguantarLaIniciativa", { name: c.name }), { actor: c.actor });
  }
}

const esDJ = () => game.user === game.users.activeGM;

/** Se dispara en todos los clientes al cambiar de turno; las reglas solo las aplica el DJ activo. */
export async function alCambiarTurno(combate, previo, ahora) {
  const c = combate.combatants.get(ahora?.combatantId), a = c?.actor;
  if (a?.isOwner && !game.user.isGM && game.settings.get(ID, "avisoTurno")) ui.notifications.info(tr("fanhunter.UI.TeTocaName", { name: c.name }));
  if (!esDJ()) return;
  const antes = combate.combatants.get(previo?.combatantId);
  if (antes?.actor && antes.id !== c?.id) await antes.actor.poner("sacrificada", false);
  // Nuevo asalto: se deshacen la emboscada y los que se colaron.
  if (ahora && previo && ahora.round > previo.round) {
    const mal = combate.combatants.filter(x => x.getFlag(ID, "restaurar") || (previo.round === 1 && x.getFlag(ID, "emboscador")));
    if (mal.length) {
      // Sin combatTurn, el núcleo conserva a quien tenía el turno: si pasa al final de la lista, los demás pierden el asalto entero.
      await combate.updateEmbeddedDocuments("Combatant", mal.map(x => ({ _id: x.id, initiative: orden(x.actor), [`flags.${ID}`]: { restaurar: false, emboscador: false } })), { combatTurn: ahora.turn });
      if (combate.combatant?.id !== c?.id) return; // El turno ya es de otro y su cambio llega aparte.
    }
  }
  if (a?.esPersonaje) await empezarTurno(a, c, combate);
}

export async function empezarTurno(a, c, combate) {
  if (a.statuses.has("muerto")) return;
  const s = a.system, lineas = [];
  if (a.statuses.has("defensaTotal")) await a.poner("defensaTotal", false);
  // La potra temporal de Tácticas dura hasta el turno de quien la dio (94): se simplifica a un asalto de quien la recibe.
  if (s.potra.temporal && a.getFlag(ID, "potraAsalto") !== `${combate?.id}-${combate?.round}`) await a.update({ "system.potra.temporal": 0 });
  if (a.statuses.has("berserker") && c) {
    const inicio = a.getFlag(ID, "furiaDesde") === `${combate?.id}-${combate?.round}`;
    if (!s.haAtacado && !inicio) { await a.poner("berserker", false); await a.update({ "system.furiaGastada": true }); lineas.push(tr("fanhunter.UI.SeLePasaLaFuriaBerserker")); }
  }
  if (s.haAtacado) await a.update({ "system.haAtacado": false });
  if (a.statuses.has("enllamas")) { await a.herir(5, { motivo: "fuego" }); lineas.push(tr("fanhunter.UI.Arde5DeDanoDirectoPuede")); }
  if (a.statuses.has("sangrando")) {
    const t = await tirarDados(1, false);
    await a.herir(t.total, { motivo: "hemorragia" });
    lineas.push(tr("fanhunter.UI.SeDesangraPierdeTotalP", { total: t.total, p: t.total === 1 ? tr("fanhunter.UI.LaHemorragiaSeDetiene") : "" }));
    if (t.total === 1) await a.poner("sangrando", false);
  }
  if (a.statuses.has("sacrificada")) lineas.push(tr("fanhunter.UI.SacrificoSuAccionParaDefenderseEste"));
  const loco = a.chaladura;
  if (loco === "acarajotado" || loco === "escagarrinado") {
    const queda = Math.max(0, s.asaltos - 1);
    lineas.push(tr("fanhunter.UI.EstaLocoPierdeEsteAsaltoP", { loco: nombreEstado(loco), p: queda ? tr("fanhunter.UI.YLeQuedanQuedaMas", { queda }) : "" }));
    await a.update({ "system.asaltos": queda });
    if (!queda) await a.poner(loco, false);
  } else if (loco === "histerico") lineas.push(tr("fanhunter.UI.EstaHistericoSoloPiensaEnAlejarse"));
  const v = s.pupas.value;
  if (a.statuses.has("coma") || a.statuses.has("inconsciente")) { if (lineas.length) await nota(a.name, "", { actor: a, lista: lineas }); return; }
  if (c?.getFlag(ID, "emboscado") && combate?.round === 1) await chequeo(a, "habilidad:alerta", { rapido: true, dificultad: 15, fija: true, motivo: tr("fanhunter.UI.ReaccionarALaEmboscada"), despues: { tipo: "emboscada" } });
  if (v <= 0 && !a.tiene("no-hay-dolor")) {
    const pena = penaMachacado(v);
    await chequeo(a, "atributo:musculos", { rapido: true, dificultad: 10, fija: true, motivo: tr("fanhunter.UI.MantenerseConscienteEstandoMachacado"), mods: pena ? [{ id: "machacado", nombre: `${v} pupas`.replace("-", "−"), dados: -pena, fijo: true, marcado: true }] : [], despues: { tipo: "machacado" } });
  }
  if (lineas.length) await nota(a.name, "", { actor: a, lista: lineas });
}

/** Furia berserker (60): voluntaria, una vez por combate. */
export async function enfurecer(a) {
  if (a.statuses.has("berserker")) { await a.poner("berserker", false); await a.update({ "system.furiaGastada": true }); return nota(a.name, tr("fanhunter.UI.SeLePasaLaFuriaBerserker2"), { actor: a }); }
  if (a.system.furiaGastada && game.combat?.started) return ui.notifications.warn(tr("fanhunter.UI.YaSeLeHaPasadoLa"));
  await a.setFlag(ID, "furiaDesde", `${game.combat?.id}-${game.combat?.round}`);
  await a.poner("berserker");
  return nota(tr("fanhunter.UI.FuriaBerserker2"), tr("fanhunter.UI.Name2dParaImpactarCuerpoA", { name: a.name }), { actor: a });
}
export async function alAcabarCombate(combate) {
  if (!esDJ()) return;
  for (const c of combate.combatants) {
    const a = c.actor;
    if (!a?.esPersonaje) continue;
    for (const e of ["berserker", "sacrificada", "defensaTotal", "apuntando", "acarajotado", "escagarrinado"]) await a.poner(e, false);
    await a.update({ "system.furiaGastada": false, "system.haAtacado": false, "system.potra.temporal": 0, "system.punteria": { asaltos: 0, blanco: "" }, "system.asaltos": 0 });
  }
}
/** Regla opcional de Desangrarse (104): sangra quien queda Machacado o vuelve a recibir estando así. */
Hooks.on(`${ID}.herido`, async (a, _n, motivo) => {
  if (!game.settings.get(ID, "desangrarse") || motivo === "hemorragia" || a.system.pupas.value > 0 || a.system.pupas.value < -a.system.pupas.max) return;
  await a.poner("sangrando");
});

export function vestirRastreador(app, html) {
  const combate = app.viewed, raiz = html instanceof HTMLElement ? html : html?.[0];
  if (!combate || !raiz) return;
  for (const li of raiz.querySelectorAll("[data-combatant-id]")) {
    const c = combate.combatants.get(li.dataset.combatantId), controles = li.querySelector(".combatant-controls");
    if (!c || !controles) continue;
    const boton = (icono, texto, activo, accion) => {
      const b = raiz.ownerDocument.createElement("button");
      b.type = "button";
      b.className = `inline-control combatant-control icon fa-solid ${icono}${activo ? " active" : ""}`;
      b.dataset.tooltip = texto; b.setAttribute("aria-label", texto);
      b.addEventListener("click", ev => { ev.preventDefault(); ev.stopPropagation(); unaVez(`turno-${c.id}`, accion); });
      controles.prepend(b);
    };
    const marca = async k => { await c.setFlag(ID, k, !c.getFlag(ID, k)); if (k === "emboscador") await combate.rollInitiative([c.id]); };
    if (c.isOwner && combate.started) {
      if (combate.combatant?.id === c.id) boton("fa-hourglass-half", tr("fanhunter.UI.AguantarLaIniciativa"), false, async () => { await c.setFlag(ID, "aguanta", true); await nota(tr("fanhunter.UI.AguantoLaIniciativa"), tr("fanhunter.UI.NameEsperaSuMomento", { name: c.name }), { actor: c.actor }); await combate.nextTurn(); });
      else if (c.getFlag(ID, "aguanta") && game.user.isGM) boton("fa-bolt", tr("fanhunter.UI.ActuarAhora"), true, () => combate.actuarAhora(c));
      else if (c.getFlag(ID, "aguanta")) boton("fa-bolt", tr("fanhunter.UI.AguantandoAvisaAlAnimadorParaActuar"), true, () => nota(tr("fanhunter.UI.Ahora"), tr("fanhunter.UI.NameQuiereActuarYaAntesQue", { name: c.name }), { actor: c.actor }));
    }
    if (game.user.isGM && combate.round <= 1) {
      boton("fa-user-ninja", c.getFlag(ID, "emboscador") ? tr("fanhunter.UI.EmboscadorActuaConReflejos10dEl") : tr("fanhunter.UI.MarcarComoEmboscador"), !!c.getFlag(ID, "emboscador"), () => marca("emboscador"));
      boton("fa-face-surprise", c.getFlag(ID, "emboscado") ? tr("fanhunter.UI.EmboscadoChequeoChungoDeAlertaPara") : tr("fanhunter.UI.MarcarComoEmboscado"), !!c.getFlag(ID, "emboscado"), () => marca("emboscado"));
    }
  }
}
