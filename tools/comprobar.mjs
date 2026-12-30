// Comprueba que existe todo lo que citan el manifiesto, el código, el CSS y los compendios, y que cada acción tiene quien la atienda.
import fs from "node:fs";
import Handlebars from "handlebars";
import { compendios } from "./compendios.mjs";

const m = JSON.parse(fs.readFileSync("system.json", "utf8")), docs = compendios();
const faltan = [...m.esmodules, ...m.styles, ...m.languages.map(l => l.path), m.license, "lib/pdfjs/pdf.min.mjs", "lib/pdfjs/pdf.worker.min.mjs"].filter(f => !fs.existsSync(f));
for (const p of m.packs) if (!docs[p.name]?.length) faltan.push(`compendio ${p.name}`);
const texto = d => fs.readdirSync(d, { withFileTypes: true }).map(e => (e.isDirectory() ? texto(`${d}/${e.name}`) : fs.readFileSync(`${d}/${e.name}`, "utf8"))).join("\n");
const js = texto("module") + fs.readFileSync("fanhunter.mjs", "utf8"), hbs = texto("templates");
for (const [, t] of (js + hbs).matchAll(/templates\/([\w-]+)\.hbs/g)) if (!fs.existsSync(`templates/${t}.hbs`)) faltan.push(`templates/${t}.hbs`);
for (const [, t] of js.matchAll(/pintar\("([\w-]+)"/g)) if (!fs.existsSync(`templates/${t}.hbs`)) faltan.push(`templates/${t}.hbs`);
for (const [, t] of js.matchAll(/crearTarjeta\("(\w+)"/g)) if (!fs.existsSync(`templates/chat-${t}.hbs`)) faltan.push(`chat-${t}`);
for (const [, a] of JSON.stringify(docs).matchAll(/systems\/fanhunter\/(assets\/[\w./-]+)/g)) if (!fs.existsSync(a)) faltan.push(a);
for (const [, i] of js.matchAll(/icono\("([\w-]+)"\)/g)) if (!fs.existsSync(`assets/iconos/${i}.svg`)) faltan.push(`icono ${i}`);
const { ESTADOS } = await import("../module/config.mjs");
for (const e of Object.values(ESTADOS)) if (!fs.existsSync(`assets/iconos/estado-${e.icon}.svg`)) faltan.push(`estado ${e.icon}`);
for (const [, u] of fs.readFileSync("styles/fanhunter.css", "utf8").matchAll(/url\("\.\.\/([^"]+)"\)/g)) if (!fs.existsSync(u)) faltan.push(u);
for (const t of fs.readdirSync("templates")) Handlebars.precompile(fs.readFileSync(`templates/${t}`, "utf8"));
for (const [, a] of hbs.matchAll(/data-action="(\w+)"/g)) if (a !== "editImage" && !new RegExp(`\\b${a}\\b\\s*[:(,]`).test(js)) faltan.push(`acción ${a}`);
for (const [, a] of hbs.matchAll(/data-fh="(\w+)"/g)) if (!new RegExp(`\\b${a}\\b\\s*[:(]`).test(js)) faltan.push(`botón ${a}`);
if (faltan.length) { console.error("Faltan:", [...new Set(faltan)].join(", ")); process.exit(1); }
console.log("Manifiesto, plantillas, imágenes, acciones y compendios en orden");
