// Genera assets/iconos/ a partir de game-icons.net (CC BY 3.0): pegatinas de tebeo, con trama y contorno gordo. Uso: node tools/iconos.mjs
import { createRequire } from "node:module";
import fs from "node:fs";
const set = createRequire(import.meta.url)("@iconify-json/game-icons/icons.json");
const OUT = new URL("../assets/iconos/", import.meta.url).pathname;

const ROJO = ["#e5392c", "#c02318"], CIAN = ["#62cdd0", "#35a9ae"], AMARILLO = ["#f8cb3a", "#eda81e"], GRIS = ["#8fa1b8", "#6d8099"], MORADO = ["#8d6bb0", "#6d4a93"], VERDE = ["#7dba58", "#569638"], NARANJA = ["#f28c33", "#d66d14"];
/** color → { archivo: glifo } */
const MAPA = [
  [ROJO, {
    "arma-de-mano": "bowie-knife", "arma-larga": "machete", "arma-enorme": "battle-axe", desarmado: "fist", katanote: "katana", motosierra: "chainsaw", ametralladora: "machine-gun", "arco-o-ballesta": "crossbow", escopeton: "sawed-off-shotgun",
    fusilaco: "winchester-rifle", impaciente: "minigun", lanzacobetes: "rocket", lanzagranadas: "missile-launcher", lanzallamas: "flamethrower", pistolon: "pistol-gun", remendona: "blunderbuss", "rifle-de-francotirador": "lee-enfield", subfusil: "uzi",
    "arma-de-mano-arrojadiza": "thrown-knife", "arma-improvisada": "clay-brick", granada: "grenade", "hacha-arrojadiza": "hatchet", lanza: "thrown-spear", shuriken: "shuriken", "garras-y-colmillos": "claws", "biblia-de-combate": "evil-book"
  }],
  [GRIS, { "armadura-medieval": "chest-armor", "armadura-medieval-completa": "visored-helm", "campo-de-fuerza-aparato": "bubble-field", "chaleco-antibalas": "kevlar-vest", "servoarmadura-de-space-mariachi": "space-suit", "uniforme-militar-de-combate": "barracks" }],
  [AMARILLO, {
    municion: "ammo-box", "balas-de-ametralladora": "machine-gun-magazine", "flechas-o-virotes": "quiver", "cartuchos-de-escopeton": "shotgun-rounds", "balas-de-fusilaco": "bullets", "cinta-de-impaciente": "heavy-bullets", cobetes: "incoming-rocket",
    "granadas-para-lanzagranadas": "bundle-grenade", "deposito-de-lanzallamas": "gas-pump", "balas-de-pistolon": "bullets", "canana-de-remendona": "ammo-box", "balas-de-rifle": "silver-bullet", "balas-de-subfusil": "reload-gun-barrel",
    equipo: "swap-bag", "aparato-de-test-voight-fan": "cyber-eye", "drogas-de-combate": "syringe", "explosivo-plastico": "dynamite", "kit-de-especialista": "toolbox", "rastreador-de-movimiento": "radar-sweep", "traje-camaleonico": "chameleon-glyph",
    cochazo: "race-car", fragoneta: "truck", guagua: "horse-head", motaza: "full-motorcycle-helmet", retropropulsor: "jetpack", spinner: "interceptor-ship", vehiculo: "city-car", tienda: "shopping-cart"
  }],
  [CIAN, {
    superpoder: "lightning-frequency", absorcion: "magnet-blast", armadura: "stone-block", autonomia: "bubbles", "campo-de-fuerza": "aura", clarividencia: "crystal-ball", "control-mental": "brainstorm", curacion: "healing", deteccion: "radar-dish", ilusion: "magic-lamp",
    incorporeidad: "ghost", invisibilidad: "invisible", "manipular-energias": "fire-ray", multiformidad: "werewolf", plasticidad: "coiled-nail", rayo: "laser-blast", regeneracion: "regeneration", resistencia: "rock", supermovimiento: "sprint", supersentido: "semi-closed-eye",
    telekinesis: "psychic-waves", telepatia: "brain-tentacle", teleportacion: "teleport", toque: "hand", "trepar-muros": "spider-face"
  }],
  [VERDE, {
    cona: "clover", "alto-estatus": "crown", amigotes: "three-friends", "armas-improvisadas": "wooden-chair", "artes-marciales": "high-kick", "asesino-nato": "cloak-dagger", bolsillazos: "belt", camaleon: "domino-mask", chosenguan: "star-formation", "companero-animal": "sitting-dog",
    "duro-de-pelar": "muscle-up", "enciclopedia-viviente": "bookshelf", "furia-berserker": "enrage", mcgyver: "swiss-army-knife", "nervios-de-acero": "ice-cube", "no-hay-dolor": "bandaged", "odio-loco": "angry-eyes", pastoso: "money-stack", "perro-viejo": "pipes", popularidad: "microphone",
    "senor-de-las-bestias": "paw-print", suerte: "horseshoe", superatributo: "biceps", "superpoderes-adicionales": "upgrade", "superpoder-supermolon": "star-swirl"
  }],
  [NARANJA, {
    tara: "broken-heart", archienemigo: "evil-minion", atrofia: "broken-bone", cenizo: "lightning-storm", "codigo-de-conducta": "scales", "cruce-de-cables": "plug", debilucho: "skeleton", despistado: "night-sleep", estigma: "face-to-face", fanpiro: "vampire-dracula", fobia: "terror", paranoia: "all-seeing-eye", vulnerabilidad: "achilles-heel", efecto: "sands-of-time"
  }],
  [MORADO, {
    arquetipo: "character", cerebrito: "chemical-drop", fanzineroso: "pencil", influencer: "video-camera", investigador: "magnifying-glass", megafan: "game-console", mercenario: "crossed-pistols", poli: "police-badge", super: "cape",
    narizon: "nose-side", personajillo: "cowled", chequeo: "rolling-dice-cup", peligro: "hazard-sign", tabla: "dice-six-faces-six"
  }],
  // Personajillos: los sustituye su retrato si el Animador importa el arte de su PDF.
  [VERDE, { konstantin: "top-hat", "ridli-scott": "sergeant", "starsky-hutch": "police-car", "don-depresor": "blindfold", belit: "crossed-swords", "milton-o-roke": "cape", morsa: "walrus-head", "padre-merrin": "holy-symbol", "robin-hood": "robin-hood-hat", "cels-denbrough": "fedora", "la-gusa": "worm-mouth", "jefe-ryback": "chef-toque", "dra-lazarus-munoz": "stethoscope", "nando-dixkontrol": "headphones", "fanhunter-flamenca": "robot-golem", "dr-locualo": "erlenmeyer" }],
  [ROJO, { fanhunter: "robot-helmet", macute: "clown", "macute-degenerado": "sharped-teeth-skull", mutazoide: "toad-teeth", memomio: "devil-mask", dracula: "vampire-dracula", "killer-dog": "wolf-head", "alejo-i": "pope-crown", "nancy-lamonequita": "baby-face", "luke-starfucker-jr": "psychic-waves", "zombi-dimensional": "shambling-zombie", "el-memomio-kokonut": "horned-skull" }]
];
const ESTADOS = {
  machacado: "knocked-out-stars", inconsciente: "night-sleep", muerto: "tombstone", coma: "heart-beats", sangrando: "bleeding-wound", enllamas: "flame", acarajotado: "surprised", escagarrinado: "terror", histerico: "screaming", catatonico: "spiral-shell", berserker: "enrage", cables: "plug",
  defensa: "checked-shield", sacrificada: "shield-reflect", apuntando: "crosshair"
};
const pegatina = (glifo, [a, b]) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512"><defs><pattern id="t" width="34" height="34" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><circle cx="17" cy="17" r="9" fill="${b}"/></pattern></defs><path fill="${a}" d="M0 0h512v512H0z"/><path fill="url(#t)" d="M0 512V250L512 60v452z"/><g transform="translate(56 56) scale(.78)" fill="#fff" stroke="#141414" stroke-width="44" stroke-linejoin="round" paint-order="stroke">${glifo.replaceAll('fill="currentColor"', "")}</g><path fill="none" stroke="#141414" stroke-width="20" d="M10 10h492v492H10z"/></svg>\n`;
const estado = glifo => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512"><g transform="translate(26 26) scale(.9)" fill="#ffd23f" stroke="#141414" stroke-width="48" stroke-linejoin="round" paint-order="stroke">${glifo.replaceAll('fill="currentColor"', "")}</g></svg>\n`;

const todos = [...MAPA.flatMap(([, m]) => Object.entries(m)), ...Object.entries(ESTADOS)], faltan = todos.filter(([, g]) => !set.icons[g]);
if (faltan.length) { console.error("Glifos inexistentes:", faltan.map(f => f.join("→")).join(", ")); process.exit(1); }
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
for (const [color, m] of MAPA) for (const [archivo, g] of Object.entries(m)) fs.writeFileSync(`${OUT}${archivo}.svg`, pegatina(set.icons[g].body, color));
for (const [archivo, g] of Object.entries(ESTADOS)) fs.writeFileSync(`${OUT}estado-${archivo}.svg`, estado(set.icons[g].body));
console.log(`${fs.readdirSync(OUT).length} iconos`);
