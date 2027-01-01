/** Tarjetas de chat y peticiones al Animador. Lo que un jugador no puede escribir se lo pide al cliente del DJ activo. */
import { ID, RUTA } from "./config.mjs";
import { t as tr } from "./i18n.mjs";

const { DialogV2 } = foundry.applications.api;
export const pintar = (t, d) => foundry.applications.handlebars.renderTemplate(`${RUTA}/templates/${t}.hbs`, d);
export const avisar = t => { ui.notifications.warn(t); };
export const esc = t => foundry.utils.escapeHTML(String(t ?? ""));
export const dialogo = (titulo, content, buttons, { icon = "fa-solid fa-dice-six", ancho = 480, render } = {}) =>
  DialogV2.wait({ classes: [ID, "fh-dialogo"], window: { title: titulo, icon }, position: { width: ancho }, content, buttons, rejectClose: false, render });
export const confirmar = (titulo, texto) => DialogV2.confirm({ classes: [ID, "fh-dialogo"], window: { title: titulo }, content: `<p>${esc(texto)}</p>`, rejectClose: false });
export const boton = (action, label, icon, callback, extra = {}) => ({ action, label, icon: `fa-solid ${icon}`, callback, ...extra });

const enMarcha = new Set();
/** Un segundo clic con la acción a medias no la repite (comprar dos veces, tirar dos veces): trae al frente la pregunta que esté abierta. */
export async function unaVez(clave, fn) {
  if (enMarcha.has(clave)) return void [...foundry.applications.instances.values()].filter(a => a.element?.classList.contains("fh-dialogo")).at(-1)?.bringToFront();
  enMarcha.add(clave);
  try { return await fn(); } finally { enMarcha.delete(clave); }
}
/** Lo mismo para las acciones de una ventana. Las que no devuelven una promesa (sumar, restar…) no se frenan. */
export const unaVezCada = acciones => Object.fromEntries(Object.entries(acciones).map(([k, fn]) => [k, function (ev, el) {
  const fila = el?.closest("[data-item-id],[data-uuid]")?.dataset;
  return unaVez([this.id, k, el?.dataset.prueba ?? el?.dataset.id, fila?.itemId ?? fila?.uuid].join(), () => fn.call(this, ev, el));
}]));

/** Clases de tarjeta: cada una dice cómo se ven sus datos antes de pintarlos. */
export const VISTAS = {};
const contenido = (tipo, datos) => pintar(`chat-${tipo}`, VISTAS[tipo]?.(datos) ?? datos);

export async function crearTarjeta(tipo, datos, { actor = null, rolls = [], whisper = [], alias } = {}) {
  return ChatMessage.implementation.create({
    speaker: alias ? { alias } : ChatMessage.implementation.getSpeaker({ actor, token: actor?.token }), content: await contenido(tipo, datos), rolls, whisper,
    sound: rolls.length ? CONFIG.sounds?.dice : undefined, flags: { [ID]: { tipo, datos } }
  });
}
export const datosDe = m => foundry.utils.deepClone(m.flags[ID].datos);
export async function repintar(m, cambios) {
  const datos = { ...datosDe(m), ...cambios };
  return m.update({ content: await contenido(m.flags[ID].tipo, datos), [`flags.${ID}.datos`]: datos });
}
export const nota = (titulo, texto, { actor = null, ...extra } = {}) => crearTarjeta("nota", { titulo, texto, img: actor?.img ?? "", ...extra }, { actor, alias: actor ? undefined : tr("fanhunter.UI.Fanhunter"), whisper: extra.whisper ?? [] });

/** Tira xd6. Con `explota`, la regla del 6 (72): cada 6 añade otro dado. */
export async function tirarDados(n, explota = true) {
  if (n <= 0) return { total: 0, dados: [], roll: null };
  const roll = await new Roll(`${n}d6${explota ? "x6" : ""}`).evaluate();
  return { total: roll.total, dados: roll.dice[0].results.map(r => r.result), roll };
}
export const mostrarDados = async roll => { if (roll && game.dice3d) await game.dice3d.showForRoll(roll, game.user, true); };

export const actorDe = uuid => { const d = foundry.utils.fromUuidSync?.(uuid) ?? fromUuidSync(uuid); return d?.actor ?? d ?? null; };

/* ---------- Peticiones ---------- */

let cola = Promise.resolve();
/** Los cambios sobre una misma tarjeta van en serie, para que dos jugadores a la vez no se pisen. */
const enCola = fn => { const p = cola.then(fn); cola = p.catch(() => {}); return p; };

const mio = (uuid, usuario) => {
  const a = actorDe(uuid);
  if (!a) throw new Error(tr("fanhunter.UI.EseNarizonYaNoEsta"));
  if (usuario && !usuario.isGM && !a.testUserPermission(usuario, "OWNER")) throw new Error(tr("fanhunter.UI.EseNarizonNoEsTuyo"));
  return a;
};
const tarjeta = (id, tipo) => { const m = game.messages.get(id); if (m?.flags[ID]?.tipo !== tipo) throw new Error(tr("fanhunter.UI.EsaTarjetaYaNoExiste")); return m; };

/** Lo que puede pedir cualquiera. `usuario` es quien lo pide; en v13 llega vacío. Otros módulos del sistema añaden las suyas. */
export const PETICIONES = {
  curar({ uuid, cantidad, auxilios }) {
    const a = actorDe(uuid);
    if (!a || !Number.isInteger(cantidad) || cantidad < 0 || cantidad > 120) throw new Error(tr("fanhunter.UI.CuraNoValida"));
    return a.curar(cantidad).then(() => auxilios && a.update({ "system.auxilios": true }));
  },
  /** Un narizón entra (o actualiza su tirada) en una competición. */
  participar: ({ id, p }, usuario) => enCola(async () => {
    mio(p.uuid, usuario);
    const m = tarjeta(id, "competicion"), d = datosDe(m), limpio = { uuid: String(p.uuid), nombre: String(p.nombre).slice(0, 80), img: String(p.img), prueba: String(p.prueba).slice(0, 80), total: Number(p.total) || 0, dados: p.dados.map(Number).slice(0, 80), potra: Number(p.potra) || 0, sinPotra: !!p.sinPotra };
    const i = d.participantes.findIndex(x => x.uuid === limpio.uuid);
    if (i < 0) d.participantes.push(limpio); else d.participantes[i] = limpio;
    await repintar(m, d);
  }),
  /** El blanco intenta evitar el ataque. */
  defensa: ({ id, uuid, defensa }, usuario) => enCola(async () => {
    mio(uuid, usuario);
    const m = tarjeta(id, "ataque"), d = datosDe(m), o = d.objetivos.find(o => o.uuid === uuid);
    if (!o || o.aplicado) throw new Error(tr("fanhunter.UI.YaNoTePuedesDefenderDe"));
    o.defensa = { total: Number(defensa.total) || 0, dados: defensa.dados.map(Number).slice(0, 80), potra: Number(defensa.potra) || 0 };
    await repintar(m, { objetivos: d.objetivos });
  })
};

export async function atender({ accion, datos }, { user } = {}) {
  try {
    if (!Object.hasOwn(PETICIONES, accion)) throw new Error(tr("fanhunter.UI.PeticionDesconocida"));
    // shortcut: v13 no dice quién pregunta y allí se confía en la mesa; en v14 llega el usuario y se comprueba.
    const r = await PETICIONES[accion](datos ?? {}, user?.id ? user : null);
    return { ok: true, valor: typeof r === "number" ? r : null };
  } catch (e) { return { ok: false, error: e.message }; }
}
/** Devuelve true (o el número que conteste) si se ha hecho; si no, avisa. */
export async function pedir(accion, datos = {}) {
  const dj = game.users.activeGM;
  if (!dj) { avisar(tr("fanhunter.UI.HaceFaltaQueElAnimadorEste")); return false; }
  let r;
  try { r = game.user === dj ? await atender({ accion, datos }, { user: game.user }) : await dj.query(`${ID}.pedir`, { accion, datos }, { timeout: 15000 }); }
  catch (e) { r = { ok: false, error: tr("fanhunter.UI.ElAnimadorNoRespondeMessage", { message: e.message }) }; }
  if (!r?.ok) avisar(r?.error ?? tr("fanhunter.UI.NoSeHaPodidoHacer"));
  return r?.ok ? r.valor ?? true : false;
}
/** Se cambia directamente si la tarjeta es tuya y, si no, se le pide al Animador. */
export const participar = (m, p) => pedir("participar", { id: m.id, p });

/* ---------- Botones de las tarjetas ---------- */

/** accion → { puede(datos, mensaje), hacer(mensaje, datos, dataset, evento) } */
export const BOTONES = {};
export const esMio = uuid => game.user.isGM || !!actorDe(uuid)?.isOwner;

export function prepararMensaje(mensaje, html) {
  const f = mensaje.flags?.[ID];
  if (!f) return;
  const raiz = html instanceof HTMLElement ? html : html[0];
  raiz.classList.add("fh-mensaje");
  for (const el of raiz.querySelectorAll("[data-fh]")) {
    const b = BOTONES[el.dataset.fh];
    if (!b || (b.puede && !b.puede(f.datos, mensaje, el.dataset))) { el.remove(); continue; }
    el.addEventListener(el.matches("select") ? "change" : "click", async ev => {
      ev.preventDefault();
      if (el.disabled) return;
      el.disabled = true;
      try { await b.hacer(mensaje, datosDe(mensaje), { ...el.dataset, valor: el.value }, ev); }
      catch (e) { console.error("Fanhunter |", e); avisar(e.message); }
      finally { if (el.isConnected) el.disabled = false; }
    });
  }
  for (const g of raiz.querySelectorAll(".fh-botones")) if (!g.children.length) g.remove();
}
