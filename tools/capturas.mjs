// Pinta las plantillas reales con datos de los compendios y hace las capturas de docs/capturas/.
// Uso: node tools/capturas.mjs [carpeta]   (rutas opcionales: PLAYWRIGHT, CHROMIUM, FA (Font Awesome) y ARTE (recortes del PDF, solo para mirar en local))
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { createRequire } from "node:module";
import { cargar, esperar, leerPack, pintar, pulsar, simulador as sim } from "../tests/simulador.mjs";

const raiz = path.resolve(new URL("..", import.meta.url).pathname), salida = path.resolve(process.argv[2] ?? `${raiz}/docs/capturas`), ARTE = process.env.ARTE;
fs.mkdirSync(salida, { recursive: true });
const { chromium } = createRequire(process.env.PLAYWRIGHT ?? import.meta.url)("playwright-core");
const B = await cargar();
const slug = n => n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
const cara = d => (ARTE && fs.existsSync(`${ARTE}/${slug(d.arte ?? d.name)}.webp`) ? { ...d, img: `/arte/${slug(d.arte ?? d.name)}.webp` } : d);
const eq = n => { const o = structuredClone(leerPack("equipo").find(o => o.name === n)); return o; };

const locualo = new B.FHActor(cara(leerPack("narizones")[0]));
await locualo.update({ "system.pupas.value": 7, "system.potra.value": 6, "system.peequis.value": 4, "system.panoja": 7650, "system.notas": "<p>Fan total del Dr. Who. Busca piezas para su máquina del tiempo entre la chatarra de Barnacity.</p>" });
await locualo.createEmbeddedDocuments("Item", ["Pistolón", "Shuriken", "Chaleco antibalas", "Balas de pistolón", "Kit de especialista", "Drogas de combate", "Guagua"].map(eq));
for (const i of locualo.items.contents) { if (i.name === "Chaleco antibalas") await i.update({ "system.puesta": true }); if (i.name === "Kit de especialista") await i.update({ "system.detalle": "relojería temporal" }); if (i.name === "Pistolón") await i.update({ "system.cargador.value": 4 }); }
const nnj = n => new B.FHActor(cara({ ...leerPack("personajillos").find(p => p.name === n), arte: n.replace(/^(Fanhunter|Macute) con.*/, "$1") }));
const flamenca = nnj("Fanhunter Flamenca"), fan = nnj("Fanhunter con escopetón"), alejo = nnj("Alejo I"), macute = nnj("Macute con subfusil");
await fan.update({ "system.pupas.value": -4 }); await fan.poner("machacado");

const T = [], ultimo = () => game.messages.contents.at(-1), token = a => ({ actor: a, name: a.name, document: { uuid: a.uuid, texture: { src: a.img } }, center: { x: 0, y: 0 } });
sim.dados.push(6, 5, 6, 4); await B.chequeo(locualo, "habilidad:manitas", { rapido: true, dificultad: 15, motivo: "Puentear la guagua antes de que doblen la esquina" }); T.push(ultimo());
game.user.targets = [token(macute)];
sim.dados.push(6, 6, 4); await B.atacar(locualo, locualo.items.find(i => i.name === "Pistolón"), { rapido: true }); const at = ultimo(); T.push(at);
sim.dados.push(6, 2, 4, 5); await pulsar(B.prepararMensaje, at, "tirarDano"); await pulsar(B.prepararMensaje, at, "aplicarDano", { uuid: macute.uuid });
sim.dados.push(1, 1, 2); await B.canguelo(locualo, { rapido: true, dificultad: 15, motivo: "Un macute degenerado sale de la alcantarilla" }); T.push(ultimo());
sim.dados.push(2, 5, 4, 3); await B.chequeo(alejo, "habilidad:comecocos", { rapido: true, competir: true, motivo: "Vender una colección incompleta" }); const co = ultimo(); T.push(co);
{ const p = [...co.flags.fanhunter.datos.participantes, { uuid: locualo.uuid, nombre: locualo.name, img: locualo.img, prueba: "Investigar 3d", total: 9, dados: [2, 3, 4], potra: 0 }]; await B.repintar(co, { participantes: p }); }
await B.nota("¡Recargando!", "Dr. Locualo recarga Pistolón: 10 de 10. Gasta toda su acción.", { actor: locualo }); T.push(ultimo());
await esperar();

const nucleo = `*{box-sizing:border-box} body{margin:0;background:#26303a;font:14px Signika,sans-serif;color:#eee}
button{display:flex;align-items:center;justify-content:center;gap:4px;height:32px;width:100%;padding:0 8px;background:#333;color:#eee;border:1px solid #777;border-radius:4px;font-size:14px;line-height:1}
input[type=text],input[type=number],select{height:32px;width:100%;padding:0 8px;background:rgba(0,0,0,.2);color:#eee;border:1px solid #777;border-radius:4px}
h1,h2,h3{margin:0 0 .5rem;font-weight:bold;border-bottom:1px solid #999} ul,ol{margin:.5em 0;padding-left:20px} li{margin-bottom:.5em} p{margin:.5em 0} img{border:1px solid #000;max-width:100%} fieldset{border:1px solid #999;border-radius:4px;padding:8px} label{display:block}
.application{display:flex;flex-direction:column;position:relative;border-radius:6px} .window-header{display:flex;align-items:center;height:36px;padding:0 8px;flex:none} .window-title{flex:1} .window-content{flex:1;display:flex;flex-direction:column;padding:16px;overflow:hidden;min-height:0} .form-footer{display:flex;gap:8px}
.chat{display:grid;gap:10px;align-content:start} .chat-message{padding:8px;border:2px solid #888} prose-mirror{display:block} [hidden]{display:none!important} .message-header{display:flex;justify-content:space-between;margin-bottom:6px}`;
const fondos = ARTE ? `:root{${fs.readdirSync(ARTE).map(f => `--fh-${f.replace(".webp", "")}:url("/arte/${f}")`).join(";")}}` : "";
const pagina = c => `<!DOCTYPE html><meta charset="utf-8"><base href="/"><style>@layer core{${nucleo}}${fondos}</style><link rel="stylesheet" href="/fa/css/all.min.css"><style>@import url("/systems/fanhunter/styles/fanhunter.css") layer(system);</style><body class="${ARTE ? "fh-con-arte" : ""}">${c}`;
const ventana = (clases, titulo, w, h, cuerpo) => `<form class="application fanhunter ${clases}" style="width:${w}px;${h ? `height:${h}px` : ""}"><header class="window-header"><span class="window-title">${titulo}</span></header><section class="window-content">${cuerpo}</section></form>`;
const hoja = async (C, doc, t, op = {}) => { const h = new C(doc); Object.assign(h, op); return pintar(`templates/${t}.hbs`, await h._prepareContext({})); };
/** El chat, con los botones que vería el Animador. */
const chat = (l, w = 300) => `<div class="chat" style="width:${w}px">${l.map(x => `<li class="chat-message message fh-mensaje" data-id="${x.id}" style="list-style:none"><header class="message-header"><h4 class="message-sender" style="margin:0">${x._source.speaker?.alias ?? ""}</h4><time>hace 1 min</time></header><div class="message-content">${x.content}</div></li>`).join("")}</div>`;
const sobran = {}; for (const m of T) sobran[m.id] = [...m.content.matchAll(/data-fh="(\w+)"(?: data-uuid="([^"]+)")?(?: data-i="(\d+)")?/g)].filter(([, k, uuid, i]) => B.BOTONES[k].puede && !B.BOTONES[k].puede(m.flags.fanhunter.datos, m, { uuid, i })).map(([, k]) => k);
const dlg = async (f, w, resp = null) => { sim.respuestas.push(resp); await f(); const o = sim.ultimoDialogo; return ventana("fh-dialogo", o.window.title, w, 0, `<div class="dialog-form"><div class="dialog-content">${o.content}</div><footer class="form-footer">${o.buttons.map(b => `<button type="button" class="${b.default ? "default" : ""}"><i class="${b.icon}"></i>${b.label}</button>`).join("")}</footer></div>`); };
const nj = (a, w, h, op) => hoja(B.HojaNarizon, a, "personaje", op).then(c => ventana("fh-hoja fh-personaje fh-narizon", a.name, w, h, c));
const pnj = (a, w, h) => hoja(B.HojaPersonajillo, a, "personaje").then(c => ventana("fh-hoja fh-personaje fh-personajillo", a.name, w, h, c));
const app = async (o, t, clases, titulo, w, h) => ventana(`fh-hoja ${clases}`, titulo, w, h, pintar(`templates/${t}.hbs`, await o._prepareContext()));

const nuevo = new B.FHActor({ name: "Galadriel Torrente", type: "narizon" }), cr = new B.Creacion({ actor: nuevo }), arq = game.packs.get("fanhunter.arquetipos").index.contents, pod = game.packs.get("fanhunter.superpoderes").index.contents, con = game.packs.get("fanhunter.conas").index.contents, tar = game.packs.get("fanhunter.taras").index.contents;
if (ARTE) for (const a of arq) a._source.img = `/arte/arq-${slug(a.name)}.webp`;
Object.assign(cr.e, { concepto: "Una mezcla de Galadriel y Torrente", arquetipo: arq.find(a => a.name === "Investigador").uuid, atributos: { hostias: 2, tiros: 3, musculos: 2, reflejos: 2, neuronas: 4, percepcion: 3, agallas: 2, carisma: 2 }, habilidades: { chanchullos: 3, comecocos: 2, farolear: 2, investigar: 2 }, especialidades: [{ hab: "crimen", nombre: "abrir cerraduras", dados: 1 }],
  poderes: [{ uuid: pod.find(p => p.name === "Telepatía").uuid, detalle: "" }], conas: [{ uuid: con.find(c => c.name === "Superatributo").uuid, detalle: "neuronas" }, { uuid: con.find(c => c.name === "Amigotes").uuid, detalle: "La Comarca" }], taras: [{ uuid: tar.find(c => c.name === "Fobia").uuid, detalle: "Los anillos" }] });
game.user.targets = [token(macute)];
const Panel = new B.Panel(), poli = leerPack("arquetipos").find(a => a.name === "Mercenario");
const obj = (d, t, w = 560, h = 640) => hoja(B.HojaObjeto, new B.FHItem(structuredClone(d)), "objeto").then(c => ventana("fh-hoja fh-objeto", t, w, h, c));
const escenas = {
  hoja: [await nj(locualo, 860, 2050), 860, 2050],
  editar: [await nj(locualo, 860, 2300, { editando: true }), 860, 2300],
  estrecha: [await nj(locualo, 560, 1500), 560, 1500],
  nueva: [await nj(nuevo, 860, 900), 860, 900],
  flamenca: [await pnj(flamenca, 780, 1900), 780, 1900],
  fan: [await pnj(fan, 780, 820), 780, 820],
  creacion: [await app(cr, "creacion", "fh-creacion", "Creación de narizones", 860, 2060), 860, 2060],
  panel: [`<div style="display:flex;gap:16px;padding:16px">${await app(Panel, "panel", "fh-panel", "Panel del Animador", 620, 860)}${await app(new B.Tienda({ actor: locualo }), "tienda", "fh-tienda", "Panoja y equipo", 640, 860)}</div>`, 1310, 892],
  objetos: [`<div style="display:flex;gap:16px;padding:16px">${await obj(eq("Lanzallamas"), "Arma", 560, 900)}${await obj(poli, "Arquetipo", 560, 900)}${ventana("fh-hoja fh-vehiculo", "Cochazo", 600, 900, await hoja(B.HojaVehiculo, new B.FHActor(leerPack("vehiculos")[0]), "vehiculo"))}</div>`, 1790, 932],
  chat: [`<div style="display:flex;gap:16px;padding:16px;align-items:start">${chat([T[0], T[2]])}${chat([T[1], T[4]])}${chat([T[3]])}</div>`, 964, 10],
  dialogos: [`<div style="display:flex;gap:16px;padding:16px;align-items:start">${await dlg(() => B.chequeo(locualo, "habilidad:sigilo"), 480)}${await dlg(() => B.atacar(locualo, locualo.items.find(i => i.name === "Pistolón")), 540)}${await dlg(() => B.curarse(locualo), 480)}</div>`, 1564, 640],
  dialogos2: [`<div style="display:flex;gap:16px;padding:16px;align-items:start">${await dlg(() => B.gastarPeequis(locualo), 520)}${await dlg(() => B.peligro(), 480)}${await dlg(() => B.pedirChequeo(), 480)}${await dlg(() => B.chequeo(locualo, "habilidad:explosivos"), 480)}</div>`, 2040, 820]
};
{ const c = await nj(locualo, 860, 900); escenas.portada = [`<div style="display:flex;gap:24px;padding:24px;align-items:start">${c}${chat([T[0], T[1]], 320)}</div>`, 1252, 948]; }

const MIME = { ".css": "text/css", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2" };
const servidor = http.createServer((q, s) => {
  const u = decodeURIComponent(q.url.split("?")[0]);
  if (u.startsWith("/v/")) { s.setHeader("content-type", "text/html"); return s.end(pagina(escenas[u.slice(3)][0])); }
  const f = u.startsWith("/fa/") ? path.join(process.env.FA ?? "/nada", u.slice(4)) : u.startsWith("/arte/") ? path.join(ARTE, u.slice(6)) : path.join(raiz, u.replace("/systems/fanhunter/", "/"));
  if (!fs.existsSync(f)) { s.statusCode = 404; if (!u.startsWith("/fa/") && !u.includes("favicon")) console.log("404", u); return s.end(); }
  s.setHeader("content-type", MIME[path.extname(f)] ?? "application/octet-stream"); s.end(fs.readFileSync(f));
}).listen(0);
const nav = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ["--no-sandbox"] }), p = await nav.newPage({ deviceScaleFactor: Number(process.env.ESCALA ?? 1.5) }), solo = process.env.SOLO?.split(",");
for (const [n, [, width, height]] of Object.entries(escenas)) {
  if (solo && !solo.includes(n)) continue;
  await p.setViewportSize({ width, height });
  await p.goto(`http://127.0.0.1:${servidor.address().port}/v/${n}`); await p.evaluate(() => document.fonts.ready);
  await p.evaluate(s => { for (const m of document.querySelectorAll("[data-id]")) for (const k of s[m.dataset.id] ?? []) m.querySelector(`[data-fh="${k}"]`)?.remove(); for (const d of document.querySelectorAll("form")) { const t = d.querySelector("[name=tipo], [name=metodo]"); if (t) for (const x of d.querySelectorAll("[data-t]")) x.hidden = !x.dataset.t.split(" ").includes(t.value); } for (const g of document.querySelectorAll(".fh-botones")) if (!g.children.length) g.remove(); }, sobran);
  await p.waitForTimeout(500);
  // Texto cortado o fuera de su caja.
  const mal = await p.evaluate(() => [...document.querySelectorAll("button,span,h1,h2,h3,b,p,input,select,li")].filter(e => e.offsetParent && getComputedStyle(e).display !== "inline" && e.scrollWidth > e.clientWidth + 2).map(e => `${e.className || e.tagName}: ${(e.value ?? e.textContent).trim().slice(0, 40)}`));
  if (mal.length) console.log(n, "cortado →", [...new Set(mal)].slice(0, 8));
  await p.screenshot({ path: `${salida}/${n}.jpg`, type: "jpeg", quality: 86, fullPage: ["chat", "dialogos", "dialogos2"].includes(n) });
}
await nav.close(); servidor.close();
console.log(`Capturas en ${salida}`);
process.exit(0);
