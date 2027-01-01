import { DESVIOS, ESTADOS, ID, RUTA, icono } from "./module/config.mjs";
import { ACTORES, ITEMS } from "./module/datos.mjs";
import { FHActor, FHItem, miNarizon } from "./module/documentos.mjs";
import { atender, avisar, prepararMensaje } from "./module/tarjetas.mjs";
import { canguelo, chequeo } from "./module/chequeo.mjs";
import { atacar, recargar } from "./module/ataque.mjs";
import { FHCombat, alAcabarCombate, alCambiarTurno, vestirRastreador } from "./module/combate.mjs";
import { HojaNarizon, HojaObjeto, HojaPersonajillo, HojaVehiculo, usarPoder, usarRasgo } from "./module/hojas.mjs";
import { abrirPanel, abrirTienda, curarse, refrescarPanel } from "./module/mesa.mjs";
import { crear } from "./module/creacion.mjs";
import { MenuArte, alImportarActor, aplicarArte, buscarArte } from "./module/arte.mjs";
import { registrarSoporte } from "./module/soporte.mjs";
import { t as tr, D } from "./module/i18n.mjs";

registrarSoporte({ id: ID, tipo: "system", titulo: D("fanhunter.UI.Fanhunter", "Fanhunter"), repo: "https://github.com/elfonochasis/foundryvtt_fanhunter" });

/** Usa un objeto desde la barra de macros. */
const usar = (actor, item, ev = globalThis.event ?? {}) => {
  if (!actor || !item) return avisar(tr("fanhunter.UI.EseNarizonYaNoTieneEso"));
  if (item.type === "arma") return atacar(actor, item, { rapido: ev?.shiftKey });
  if (item.type === "superpoder") return usarPoder(actor, item, ev ?? {});
  if (item.type === "cona" || item.type === "tara") return usarRasgo(actor, item, ev ?? {});
  return item.sheet.render({ force: true });
};

Hooks.once("init", () => {
  const conMio = fn => (...args) => { const a = miNarizon(); return a ? fn(a, ...args) : avisar(tr("fanhunter.UI.SeleccionaUnTokenOAsignaUn")); };
  game.fanhunter = {
    chequeo: conMio(chequeo), canguelo: conMio(canguelo), atacar: conMio(atacar), recargar: conMio(recargar), curarse: conMio(curarse), tienda: () => abrirTienda(), panel: abrirPanel, crear: conMio(crear),
    usar: async uuid => { const i = await fromUuid(uuid); return usar(i?.actor, i); },
    probar: async (uuid, prueba) => chequeo((await fromUuid(uuid)), prueba, { rapido: !!globalThis.event?.shiftKey })
  };
  CONFIG.Actor.documentClass = FHActor;
  CONFIG.Item.documentClass = FHItem;
  CONFIG.Combat.documentClass = FHCombat;
  Object.assign(CONFIG.Actor.dataModels, ACTORES);
  Object.assign(CONFIG.Item.dataModels, ITEMS);
  CONFIG.Actor.trackableAttributes = { narizon: { bar: ["pupas", "potra"], value: ["parada", "panoja"] }, personajillo: { bar: ["pupas", "potra"], value: ["parada"] }, vehiculo: { bar: ["pupas"], value: [] } };
  CONFIG.queries[`${ID}.pedir`] = atender;

  // Nuestros estados delante y, detrás, los del núcleo que no se pisan (invisible, tumbado…).
  const nuestros = Object.entries(ESTADOS).map(([id, e]) => ({ id, name: e.name, img: icono(`estado-${e.icon}`) })), v13 = Array.isArray(CONFIG.statusEffects);
  const nucleo = (v13 ? CONFIG.statusEffects : Object.entries(CONFIG.statusEffects).map(([id, e]) => ({ id, ...e }))).filter(e => ["prone", "invisible", "blind", "deaf", "silence", "fly", "restrain"].includes(e.id));
  const estados = [...nuestros, ...nucleo];
  CONFIG.statusEffects = v13 ? estados : Object.fromEntries(estados.map(e => [e.id, e]));
  CONFIG.specialStatusEffects.DEFEATED = "muerto";

  const { DocumentSheetConfig } = foundry.applications.apps, hoja = (doc, clase, types, label) => DocumentSheetConfig.registerSheet(doc, ID, clase, { types, makeDefault: true, label });
  hoja(Actor, HojaNarizon, ["narizon"], tr("fanhunter.UI.FanhunterNarizon"));
  hoja(Actor, HojaPersonajillo, ["personajillo"], tr("fanhunter.UI.FanhunterPersonajillo"));
  hoja(Actor, HojaVehiculo, ["vehiculo"], tr("fanhunter.UI.FanhunterVehiculo"));
  hoja(Item, HojaObjeto, Object.keys(ITEMS), tr("fanhunter.UI.FanhunterFicha"));

  const mundo = (k, type, d, name, hint, x = {}) => game.settings.register(ID, k, { scope: "world", config: !!name, type, default: d, name, hint, ...x });
  mundo("sinHabilidad", String, "sensata", tr("fanhunter.UI.ChequeosSinLaHabilidadNecesaria"), tr("fanhunter.UI.Pag79QuePasaCuandoNo"), { choices: { perriflauter: tr("fanhunter.UI.PerriflauterSeUsaElAtributo"), sensata: tr("fanhunter.UI.SensataUnaHabilidadParecidaCon1d"), joperra: tr("fanhunter.UI.JoperraFalloAutomatico") } });
  mundo("modoMuerte", String, "epico", tr("fanhunter.UI.LaMuerteEnFanhunter"), tr("fanhunter.UI.Pag100EnChorraPulpLos"), { choices: { hostia: "Mundo-hostia", epico: "Epico-decadente", chorra: "Chorra-pulp" } });
  mundo("criticos", Boolean, true, tr("fanhunter.UI.CriticosYPifias"), tr("fanhunter.UI.Pag80LosMindundisNoSacan"));
  mundo("heridasTochas", Boolean, false, tr("fanhunter.UI.ReglaOpcionalHeridasTochas"), tr("fanhunter.UI.Pag1041dATodoCon"));
  mundo("desangrarse", Boolean, false, tr("fanhunter.UI.ReglaOpcionalDesangrarse"), tr("fanhunter.UI.Pag104LosMachacadosPierden1d"));
  mundo("talentoPotra", Boolean, false, tr("fanhunter.UI.ReglaOpcionalTalentosYPotra"), tr("fanhunter.UI.Pag43UnPuntoDePotra"));
  mundo("pastaFija", Boolean, false, tr("fanhunter.UI.ReglaOpcionalPastaFija"), tr("fanhunter.UI.Pag3310000MdIniciales"));
  mundo("distancias", Boolean, true, tr("fanhunter.UI.MedirDistanciasEnElMapa"), tr("fanhunter.UI.DesactivaloParaLaDistanciaJohnWoo"));
  mundo("contarMunicion", Boolean, true, tr("fanhunter.UI.ContarMunicion"), tr("fanhunter.UI.LosCargadoresSeVacianYHay"));
  mundo("arte", Object, {}, "", "", { onChange: aplicarArte });
  const cliente = (k, type, d, name, hint) => game.settings.register(ID, k, { scope: "client", config: !!name, type, default: d, name, hint });
  cliente("avisoTurno", Boolean, true, tr("fanhunter.UI.AvisarmeCuandoMeToque"), tr("fanhunter.UI.MuestraUnAvisoAlEmpezarTu"));
  cliente("ultimaDificultad", Number, 10);
  game.settings.registerMenu(ID, "menuArte", { name: tr("fanhunter.UI.IlustracionesDelManual"), label: tr("fanhunter.UI.ImportarDesdeTuPdf"), hint: tr("fanhunter.UI.RecortaElLogotipoLosRetratosY"), icon: "fa-solid fa-image", type: MenuArte, restricted: true });

  game.keybindings.register(ID, "ficha", { name: tr("fanhunter.UI.AbrirMiNarizon"), editable: [{ key: "KeyN", modifiers: ["Shift"] }], onDown: () => { miNarizon()?.sheet.render({ force: true }); return true; } });
  game.keybindings.register(ID, "panel", { name: tr("fanhunter.UI.PanelDelAnimador"), editable: [{ key: "KeyM", modifiers: ["Shift"] }], restricted: true, onDown: () => { abrirPanel(); return true; } });

  Handlebars.registerHelper("fhLista", (...a) => a.slice(0, -1));
  Handlebars.registerHelper("fhPar", t => { const [a, b, c] = t.split(":"); return { a, b, c }; });
  Handlebars.registerHelper("fhDado", n => `fa-dice-${["one", "two", "three", "four", "five", "six"][n - 1]}`);
  Handlebars.registerHelper("fhDesvio", n => DESVIOS[n]);
  Handlebars.registerHelper("fhTexto", String);
  Handlebars.registerHelper("fhMas", n => (n > 0 ? `+${n}` : String(n).replace("-", "−")));
  Handlebars.registerHelper("fhTooltip", (html, pag) => `${html ?? ""}${pag ? `<p>${tr("fanhunter.UI.ManualPagPag", { pag })}</p>` : ""}`);
  return foundry.applications.handlebars.loadTemplates(["mods", "dados"].map(t => `${RUTA}/templates/parte-${t}.hbs`));
});

Hooks.once("ready", async () => { await buscarArte(); aplicarArte(); });
Hooks.on("renderChatMessageHTML", prepararMensaje);
Hooks.on("preCreateActor", alImportarActor);
Hooks.on("renderCombatTracker", vestirRastreador);
Hooks.on("combatTurnChange", alCambiarTurno);
Hooks.on("deleteCombat", alAcabarCombate);
for (const h of ["updateActor", "createActor", "deleteActor"]) Hooks.on(h, a => { if (a.type === "narizon") refrescarPanel(); });

/** Arrastrar a la barra de macros armas, superpoderes, coñas y pruebas. */
Hooks.on("hotbarDrop", (_barra, d, hueco) => {
  const crea = async (name, img, command) => {
    const m = game.macros.find(m => m.command === command && m.isOwner) ?? await Macro.implementation.create({ name, img, type: "script", command });
    await game.user.assignHotbarMacro(m, hueco);
  };
  if (d.type === "FanhunterPrueba") { crea(d.nombre, icono("chequeo"), `game.fanhunter.probar("${d.uuid}", "${d.prueba}");`); return false; }
  if (d.type === "Item") {
    const i = fromUuidSync(d.uuid);
    if (i?.actor && ["arma", "superpoder", "cona", "tara"].includes(i.type)) { crea(i.name, i.img, `game.fanhunter.usar("${d.uuid}");`); return false; }
  }
});

Hooks.on("getSceneControlButtons", controles => {
  const t = controles.tokens?.tools;
  if (!t) return;
  t.fhTienda = { name: "fhTienda", title: tr("fanhunter.UI.PanojaYEquipo"), icon: "fa-solid fa-cart-shopping", order: 91, button: true, visible: true, onChange: () => abrirTienda() };
  if (game.user.isGM) t.fhPanel = { name: "fhPanel", title: tr("fanhunter.UI.PanelDelAnimador"), icon: "fa-solid fa-clapperboard", order: 90, button: true, visible: true, onChange: () => abrirPanel() };
});
