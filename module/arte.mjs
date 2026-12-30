/**
 * Ilustraciones del manual. El sistema no las reparte: el Animador elige su PDF, se recortan en su navegador
 * y se guardan en una carpeta de datos que comparten todos sus mundos.
 */
import { ID, RUTA } from "./config.mjs";
import { avisar, boton, dialogo } from "./tarjetas.mjs";

const CARPETA = "fanhunter-manual", PAGINAS = 248;
/** Aquí no hay imágenes, solo dónde están: página del PDF, recorte entero, cara para el token y trozos de texto que tapar (con el color de al lado), en fracciones de página [x, y, ancho, alto]. */
const RETRATOS = {
  "Konstantin": [192,[0.5197,0.1273,0.447,0.3745],[0.5652,0.1349,0.2576,0.1835]],
  "Ridli Scott": [193,[0.497,0.6496,0.4,0.3],[0.5288,0.654,0.197,0.1403]],
  "Starsky Hutch": [194,[0.5121,0.518,0.4348,0.4014],[0.6394,0.5428,0.2273,0.1619]],
  "Don Depresor": [195,[0.503,0.1619,0.4667,0.2806],[0.697,0.1996,0.2121,0.1511]],
  "Belit": [196,[0.5,0.0453,0.4939,0.341],[0.503,0.0486,0.2,0.1424]],
  "Milton O'Roke": [197,[0.5,0.613,0.4515,0.3345],[0.6212,0.6205,0.2652,0.1889]],
  "Morsa": [198,[0.5606,0.041,0.3455,0.3173],[0.6455,0.0432,0.2,0.1424]],
  "Padre Merrin": [199,[0.4818,0.0475,0.4455,0.3356],[0.597,0.0518,0.2273,0.1619]],
  "Robin Hood": [200,[0.0879,0.6043,0.4424,0.3507],[0.2424,0.6529,0.2045,0.1457]],
  "Cels Denbrough": [201,[0.5576,0.041,0.3333,0.4036],[0.6258,0.232,0.1818,0.1295]],
  "La Gusa": [202,[0.4758,0.6097,0.4121,0.3486],[0.6348,0.6367,0.25,0.1781]],
  "Jefe Ryback": [203,[0.5061,0.0917,0.4561,0.3939],[0.6212,0.1079,0.2273,0.1619]],
  "Dra. Lázarus Muñoz": [204,[0.5273,0.0809,0.397,0.3237],[0.55,0.0842,0.2197,0.1565]],
  "Nando Dixkontrol": [205,[0.5515,0.0755,0.4091,0.4079],[0.6152,0.1079,0.2045,0.1457]],
  "Fanhunter Flamenca": [206,[0.5227,0.0755,0.4318,0.3615],[0.6242,0.0842,0.2197,0.1565]],
  "Fanhunter": [207,[0.4909,0.1295,0.5061,0.4317],[0.6333,0.1597,0.1818,0.1295]],
  "Macute": [209,[0.5212,0.3615,0.4727,0.4371],[0.5242,0.3648,0.1894,0.1349]],
  "Macute degenerado": [211,[0.4273,0.0809,0.5727,0.3701],[0.4318,0.095,0.2424,0.1727],[[0.4091,0.0755,0.1045,0.054],[0.4091,0.246,0.1045,0.2072]]],
  "Mutazoide": [212,[0.6864,0.655,0.2955,0.3162],[0.7182,0.6734,0.1742,0.1241],[[0.6788,0.6475,0.0758,0.0227],[0.6788,0.6701,0.0409,0.2061],[0.7197,0.6701,0.0136,0.0291]]],
  "Memomio": [213,[0.6303,0.5914,0.3485,0.3637],[0.6303,0.5957,0.197,0.1403]],
  "Drácula": [214,[0.7152,0.6907,0.2818,0.2806],[0.7348,0.696,0.1742,0.1241],[[0.7152,0.6907,0.0254,0.0253]]],
  "Killer Dog": [215,[0.5303,0.0777,0.4621,0.3237],[0.6485,0.0842,0.2348,0.1673]],
  "Alejo I": [216,[0.5439,0.5374,0.4561,0.4468],[0.6652,0.545,0.2273,0.1619]],
  "Nancy Lamoñequita": [230,[0.103,0.4101,0.3894,0.5342],[0.1485,0.5201,0.2576,0.1835]],
  "Luke Starfucker Jr.": [231,[0.5348,0.0917,0.4045,0.3162],[0.6515,0.095,0.197,0.1403]],
  "Zombi dimensional": [237,[0.5242,0.4101,0.4091,0.5266],[0.6652,0.4263,0.2197,0.1565]],
  "El memomio Kokonut": [238,[0.5455,0.0755,0.3485,0.5072],[0.5788,0.0842,0.2121,0.1511]],
  "Dr. Locualo": [39,[0.3958333333333333,0.27596439169139464,0.140625,0.14836795252225518],[0.39791666666666664,0.2818991097922849,0.13541666666666666,0.09643916913946587]]
};
const FONDOS = {
  "arq-cerebrito": [25,[0.0602,0.4594,0.8645,0.5145]],
  "arq-fanzineroso": [27,[0.0452,0.6309,0.8538,0.3216]],
  "arq-influencer": [28,[0.4237,0.0613,0.5742,0.3798]],
  "arq-investigador": [29,[0.0065,0.6968,0.9828,0.291]],
  "arq-megafan": [30,[0.1828,0.6401,0.6882,0.3063]],
  "arq-mercenario": [31,[0.4989,0.0735,0.4387,0.3767]],
  "arq-poli": [32,[0.0086,0.0704,0.9892,0.4012]],
  "arq-super": [33,[0.1785,0.5253,0.6344,0.4364]],
  "cabecera": [10,[0.0,0.2527,0.972,0.4288]],
  "ciudad": [9,[0.0065,0.6738,0.9892,0.2634]],
  "logo": [239,[0.2625,0.0104,0.6146,0.1231]]
};
/** Personajillos que comparten dibujo. */
const MISMO = [[/^(Sargento fanhunter|Fanhunter con)/, "Fanhunter"], [/^(Sargento macute|Macute con)/, "Macute"], [/^Líder mutazoide/, "Mutazoide"]];

const slug = n => n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const Archivos = () => foundry.applications.apps.FilePicker.implementation;
const lienzo = (w, h) => Object.assign(document.createElement("canvas"), { width: Math.round(w), height: Math.round(h) });
const webp = (c, nombre) => new Promise(r => c.toBlob(b => r(new File([b], nombre, { type: "image/webp" })), "image/webp", 0.88));

function recortar(pagina, [x, y, w, h], tapar = [], lado = 0) {
  const W = pagina.width, H = pagina.height, c = lienzo(lado || w * W, lado || h * H), g = c.getContext("2d");
  if (tapar.length) { const p = lienzo(W, H), k = p.getContext("2d", { willReadFrequently: true }); k.drawImage(pagina, 0, 0); for (const [a, b, d, e] of tapar) { const [r, v, z] = k.getImageData((a + d) * W + 2, b * H + 2, 1, 1).data; k.fillStyle = `rgb(${r} ${v} ${z})`; k.fillRect(a * W, b * H, d * W, e * H); } pagina = p; }
  g.drawImage(pagina, x * W, y * H, w * W, h * H, 0, 0, c.width, c.height);
  return c;
}
/** Recorre el PDF y entrega cada recorte. Devuelve cuántos ha sacado o null si no es el manual. */
export async function extraer(archivo, alHallar) {
  const lib = await import("../lib/pdfjs/pdf.min.mjs");
  lib.GlobalWorkerOptions.workerSrc = new URL("../lib/pdfjs/pdf.worker.min.mjs", import.meta.url).href;
  const url = URL.createObjectURL(archivo), tarea = lib.getDocument({ url, verbosity: 0 });
  try {
    const pdf = await tarea.promise;
    if (pdf.numPages !== PAGINAS) return null;
    const lista = [...Object.entries(FONDOS).map(([n, [p, r]]) => [p, async pag => [await webp(recortar(pag, r), `${n}.webp`)], n]),
      ...Object.entries(RETRATOS).map(([n, [p, r, cara, tapar]]) => [p, async pag => [await webp(recortar(pag, r, tapar), `${slug(n)}.webp`), await webp(recortar(pag, cara, tapar, 400), `${slug(n)}-cara.webp`)], n])];
    let n = 0;
    for (const [num, sacar, nombre] of lista) {
      const p = await pdf.getPage(num), vista = p.getViewport({ scale: 1240 / p.getViewport({ scale: 1 }).width }), c = lienzo(vista.width, vista.height);
      await p.render({ canvasContext: c.getContext("2d"), canvas: c, viewport: vista }).promise;
      await alHallar(nombre, await sacar(c), ++n / lista.length);
      p.cleanup();
    }
    return n;
  } finally { await tarea.destroy(); URL.revokeObjectURL(url); }
}

const hay = () => !!game.settings.get(ID, "arte").listo;
const ruta = n => `${CARPETA}/${n}.webp`;
const generica = img => !img || img.startsWith(`${RUTA}/assets/iconos/`);

function cambiosDe(actor) {
  if (!hay() || !generica(actor._source?.img ?? actor.img)) return null;
  const n = MISMO.find(([r]) => r.test(actor.name))?.[1] ?? actor.name;
  return RETRATOS[n] ? { img: ruta(slug(n)), "prototypeToken.texture.src": ruta(`${slug(n)}-cara`) } : null;
}
export function alImportarActor(actor) { const c = cambiosDe(actor); if (c) actor.updateSource(c); }

/** Pone los fondos como variables de CSS y los retratos en el índice del compendio. */
export function aplicarArte() {
  if (!hay()) return;
  const raiz = document.documentElement;
  for (const n of Object.keys(FONDOS)) raiz.style.setProperty(`--fh-${n}`, `url("${foundry.utils.getRoute(ruta(n))}")`);
  document.body.classList.add("fh-con-arte");
  for (const p of ["personajillos", "narizones"]) for (const e of game.packs.get(`${ID}.${p}`)?.index ?? []) e.img = cambiosDe(e)?.img ?? e.img;
  for (const e of game.packs.get(`${ID}.arquetipos`)?.index ?? []) if (FONDOS[`arq-${slug(e.name)}`]) e.img = ruta(`arq-${slug(e.name)}`);
}
/** En un mundo nuevo se aprovecha lo que ya se importó en otro. */
export async function buscarArte() {
  if (game.user !== game.users.activeGM || hay()) return;
  const b = await Archivos().browse("data", CARPETA).catch(() => null);
  if (b?.files.some(f => f.endsWith("/logo.webp"))) await game.settings.set(ID, "arte", { listo: true });
}

export async function importarArte() {
  const archivo = await dialogo("Ilustraciones del manual", `<p>Elige tu PDF de Fanhunter, el juego de rol epicodecadente (3.ª edición, ${PAGINAS} páginas). El logotipo, los retratos y los fondos se recortan en este ordenador y se guardan en tu carpeta de datos, para todos tus mundos.</p>
    <label class="fh-campo"><span>Archivo PDF</span><input type="file" name="pdf" accept="application/pdf"></label>`, [boton("ok", "Importar", "fa-scissors", (_e, b) => b.form.elements.pdf.files[0] ?? null, { default: true })], { icon: "fa-solid fa-image" });
  if (!(archivo instanceof File)) return;
  await Archivos().createDirectory("data", CARPETA).catch(() => { /* ya existe */ });
  const aviso = ui.notifications.info("Abriendo el manual", { progress: true });
  try {
    const n = await extraer(archivo, async (nombre, ficheros, pct) => {
      for (const f of ficheros) if (!(await Archivos().upload("data", CARPETA, f, {}, { notify: false }))?.path) throw new Error(`No se pudo guardar ${f.name}. Comprueba que tu usuario puede subir archivos.`);
      aviso.update({ pct, message: nombre });
    });
    if (n === null) return avisar(`${archivo.name} no parece el manual: se esperaban ${PAGINAS} páginas.`);
    await game.settings.set(ID, "arte", { listo: true });
    aplicarArte();
    for (const a of game.actors) { const c = cambiosDe(a); if (c) await a.update(c); }
    ui.notifications.info(`${n} ilustraciones listas. Los demás clientes las verán al recargar.`);
  } catch (e) { console.error("Fanhunter |", e); ui.notifications.error(e.message); }
  finally { ui.notifications.remove?.(aviso); }
}
/** El menú de ajustes abre el diálogo directamente. */
export class MenuArte extends foundry.applications.api.ApplicationV2 { async render() { importarArte(); return this; } }
