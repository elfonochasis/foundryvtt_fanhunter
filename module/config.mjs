import { t, registraDatos } from "./i18n.mjs";
/** Datos fijos del juego. Los números entre paréntesis son páginas del manual. */
export const ID = "fanhunter";
export const RUTA = `systems/${ID}`;
export const icono = n => `${RUTA}/assets/iconos/${n}.svg`;

export const ATRIBUTOS = {
  hostias: "Hostias", tiros: "Tiros", musculos: "Músculos", reflejos: "Reflejos",
  neuronas: "Neuronas", percepcion: "Percepción", agallas: "Agallas", carisma: "Carisma"
};
export const FISICOS = ["hostias", "tiros", "musculos", "reflejos"];

/** `in`: recibe dados gratis al crear el narizón (19). `esp`: familia de especialidades (37). */
export const HABILIDADES = {
  defensa: { nombre: "Defensa", atributo: "hostias", in: true, pag: 92, ayuda: "Evitar un ataque que acaba de impactar. La dificultad es el total del atacante." },
  tacticas: { nombre: "Tácticas", atributo: "hostias", pag: 94, ayuda: "Planear y dar órdenes: con éxito Normal repartes potra temporal entre los tuyos." },
  maestria: { nombre: "Maestría", atributo: "hostias", esp: true, corto: "Maest.", pag: 93, ayuda: "Un ataque extra cuerpo a cuerpo por asalto con ese tipo de arma." },
  artilleria: { nombre: "Artillería", atributo: "tiros", pag: 38, ayuda: "Disparar o dirigir cualquier arma mayor que un lanzacobetes." },
  lanzar: { nombre: "Lanzar", atributo: "tiros", in: true, pag: 40, ayuda: "Arrojar cosas con fuerza y puntería, armas arrojadizas incluidas." },
  precision: { nombre: "Precisión", atributo: "tiros", esp: true, corto: "Precis.", pag: 93, ayuda: "Un disparo extra por asalto con ese tipo de arma." },
  atletismo: { nombre: "Atletismo", atributo: "musculos", in: true, pag: 37, ayuda: "Correr, nadar, trepar y aguantar esfuerzos." },
  intimidar: { nombre: "Intimidar", atributo: "musculos", pag: 40, contra: "intimidar", ayuda: "Amenazas, interrogatorios y arengas. Compite contra Intimidar." },
  supervivencia: { nombre: "Supervivencia", atributo: "musculos", esp: true, corto: "Superv.", pag: 42, ayuda: "Comida, refugio, rastros y orientación en un tipo de territorio." },
  cabriolas: { nombre: "Cabriolas", atributo: "reflejos", in: true, pag: 38, ayuda: "Equilibrios, acrobacias y caer bien." },
  manitas: { nombre: "Manitas", atributo: "reflejos", pag: 41, ayuda: "Reparar y modificar cacharros. −1d sin herramientas o si no lo has visto nunca, −2d si ambas." },
  vehiculos: { nombre: "Vehículos", atributo: "reflejos", esp: true, corto: "Vehíc.", pag: 43, ayuda: "Manejar una categoría de transporte: terrestres, voladores, acuáticos, espaciales o animales." },
  investigar: { nombre: "Investigar", atributo: "neuronas", in: true, pag: 40, ayuda: "Buscar pistas e información de forma activa." },
  matasanos: { nombre: "Matasanos", atributo: "neuronas", pag: 41, ayuda: "Primeros auxilios, diagnósticos y cirugía." },
  culturilla: { nombre: "Culturilla", atributo: "neuronas", esp: true, corto: "Cultur.", pag: 39, ayuda: "Lo que sabes de una rama concreta del saber." },
  alerta: { nombre: "Alerta", atributo: "percepcion", in: true, pag: 37, ayuda: "Enterarte de lo que pasa cuando no lo estás buscando." },
  chanchullos: { nombre: "Chanchullos", atributo: "percepcion", pag: 38, ayuda: "Moverte por los bajos fondos y el mercado negro." },
  idioma: { nombre: "Idioma", atributo: "percepcion", esp: true, corto: "Idioma", pag: 39, ayuda: "Lenguas exóticas. 1d chapurreas, 2d-3d conversas, 4d perfecto, 5d nativo." },
  sigilo: { nombre: "Sigilo", atributo: "agallas", in: true, pag: 42, contra: "alerta", ayuda: "Esconderte y moverte en silencio, a mitad de velocidad. Compite contra Alerta." },
  explosivos: { nombre: "Explosivos", atributo: "agallas", pag: 39, ayuda: "Colocar, improvisar y desactivar artefactos." },
  crimen: { nombre: "Crimen", atributo: "agallas", esp: true, corto: "Crimen", pag: 38, ayuda: "Una actividad delictiva concreta: cerraduras, carterismo, falsificar…" },
  comecocos: { nombre: "Comecocos", atributo: "carisma", in: true, pag: 38, contra: "investigar", ayuda: "Convencer a alguien. Compite contra Investigar." },
  farolear: { nombre: "Farolear", atributo: "carisma", pag: 39, contra: "alerta", ayuda: "Fingir, mentir y disfrazarte. Compite contra Alerta." },
  talento: { nombre: "Talento", atributo: "carisma", esp: true, corto: "Talento", pag: 43, ayuda: "Un arte, pasatiempo o proeza sin más utilidad que la que le saques." }
};
export const habilidadesDe = atributo => Object.entries(HABILIDADES).filter(([, h]) => h.atributo === atributo);

export const DIFICULTADES = { 5: "Facilona", 10: "Normal", 15: "Chunga", 20: "Chunguísima", 30: "Absurda" };
export const nombreDificultad = n => DIFICULTADES[n] ?? (n > 30 ? t("fanhunter.UI.LoSiguiente2") : t("fanhunter.UI.DificultadN", { n }));

export const ACTIVACIONES = { innato: "Innato", activado: "Activado", concentrado: "Concentrado" };
export const MEJORAS = { activacion: "Activación mejorada", alcance: "Alcance mejorado", blancos: "Blancos mejorados", duracion: "Duración mejorada", extension: "Extensión mejorada", potencia: "Potencia mejorada (+1d)" };
export const PERIODOS = { "": "Sin límite", sesion: "Una vez por sesión", aventura: "Una vez por aventura" };

export const CLASES_ARMA = { cuerpo: "Cuerpo a cuerpo", disparo: "Disparo", arrojadiza: "Arrojadiza", artilleria: "Artillería" };
/** Contra qué protege cada armadura (101). `otra`: lanzallamas y cosas parecidas. */
export const CATEGORIAS_ARMA = { arcaica: "Arcaica", moderna: "Moderna (de fuego)", otra: "Ni arcaica ni de fuego" };
export const CATEGORIAS_ARMADURA = { A: "Arcaica", M: "Moderna", X: "Mixta" };
export const MUNICIONES = { normal: "Normal", kabum: "Kabum", perforante: "Perforante", ambas: "Perforante-kabum" };
export const EQUIPO = { vario: "Equipo vario", kit: "Kit de especialista", vehiculo: "Vehículo", implante: "Ciberimplante", otro: "Otras cosas" };

/** Reglas especiales del equipo (132-133). */
export const ESPECIALES = {
  antiblindaje: { nombre: "Antiblindaje", ayuda: "Ignora hasta 20 puntos de protección del blanco directo." },
  barrido: { nombre: "Barrido", ayuda: "Con −1d a Hostias, un ataque contra cada enemigo a tu alcance." },
  chorrazo: { nombre: "Chorrazo", valor: true, ayuda: "Área en línea recta hasta el impacto, con ese ancho en metros. No admite Defensa." },
  lejano: { nombre: "Disparo lejano", ayuda: "Si apuntas al menos un asalto, los alcances se triplican." },
  dosPorUna: { nombre: "Dos por una", ayuda: "Con una en cada mano, disparas con ambas en acción combinada." },
  engorro: { nombre: "Engorro", ayuda: "Hace falta 4d en Reflejos o Cabriolas para no llevarse −1d en lo físico." },
  explosion: { nombre: "Explosión", valor: true, ayuda: "Área con ese radio en metros. No admite Defensa." },
  finura: { nombre: "Finura", ayuda: "Puedes usar Reflejos en lugar de Músculos para el daño." },
  hijos: { nombre: "¡Hijosdepuuutaaa!", ayuda: "Una vez empiezas a disparar, para dejarlo hace falta un chequeo Chungo de Agallas (Normal si no quedan enemigos a la vista)." },
  imprecisa: { nombre: "Imprecisa", ayuda: "Nunca tiras más de 2d para impactar." },
  incendiaria: { nombre: "Incendiaria", ayuda: "El blanco arde: 5 de daño directo por asalto hasta apagarse. Las armaduras arcaicas y modernas no protegen." },
  ojocuidao: { nombre: "Ojocuidao", ayuda: "Si fallas y todos los dados son 1, te das a ti mismo." },
  ratata: { nombre: "Ratatá", ayuda: "En ráfaga, el primer disparo no lleva el −1d." },
  revientatripas: { nombre: "Revientatripas", ayuda: "+2d de daño contra blancos sin armadura ni cobertura." },
  tormenta: { nombre: "Tormenta de balas", ayuda: "Solo dispara en ráfaga, y son cuatro disparos." },
  trasto: { nombre: "Trasto", ayuda: "Hace falta 4d en Músculos o Atletismo para no llevarse −1d al impactar y en Defensa." },
  zurriagazo: { nombre: "Zurriagazo", ayuda: "Gastas dos proyectiles y haces +2d de daño." }
};

/** Ejemplos de dados de bonificación y penalización en combate (91). */
export const MODS_COMBATE = {
  enorme: ["Blanco enorme", 1], chiquitico: ["Blanco chiquitico", -1], elevada: ["Golpear desde una posición elevada", 1, "cuerpo"],
  rapido: ["Blanco que se mueve muy rápido", -1, "disparo"], carga: ["Golpear tras lanzarse a la carga", 1, "cuerpo"],
  cobertura: ["Blanco con buena cobertura", -1, "disparo"], bipode: ["Bípode, trípode o puntero láser", 1, "disparo"],
  enzarzado: ["Blanco enzarzado con un hamijo", -1, "disparo"], sorpresa: ["Blanco por sorpresa", 1], atadas: ["Manos atadas", -1, "cuerpo"]
};

/** Estados del token. Los de pupas se ponen solos. */
export const ESTADOS = {
  machacado: { name: "Machacado", icon: "machacado" }, inconsciente: { name: "Inconsciente", icon: "inconsciente" }, muerto: { name: "Muerto", icon: "muerto" }, coma: { name: "En coma", icon: "coma" },
  sangrando: { name: "Desangrándose", icon: "sangrando" }, enllamas: { name: "En llamas", icon: "enllamas" },
  acarajotado: { name: "Acarajotado", icon: "acarajotado" }, escagarrinado: { name: "Escagarrinado", icon: "escagarrinado" }, histerico: { name: "Histérico", icon: "histerico" }, catatonico: { name: "Catatónico", icon: "catatonico" },
  berserker: { name: "Furia berserker", icon: "berserker" }, cables: { name: "Papeles perdidos", icon: "cables" },
  defensaTotal: { name: "Centrado en defenderse", icon: "defensa" }, sacrificada: { name: "Ha sacrificado su acción", icon: "sacrificada" }, apuntando: { name: "Apuntando", icon: "apuntando" }
};
export const CHALADURAS = ["acarajotado", "escagarrinado", "histerico", "catatonico"];

/** Peligros de «Otras maneras gilipuertas de palmarla» (103-106). */
export const ACCIDENTES = [
  ["Chocar corriendo contra un puesto de fruta", "1d"], ["Ser arrollado por un patinete", "2d"], ["Chocar corriendo de cabeza contra un muro", "3d"],
  ["Atropello en modo paseo (coche o moto)", "4d-6d"], ["Bajar rodando unas escaleras muy largas", "7d-8d"], ["Atropello a toda leche (coche o moto)", "9d-10d"],
  ["Accidente automovilístico a toda leche", "60-80"], ["Pisotón de King Kong (sin querer)", "100"], ["Pisotón de King Kong (queriendo)", "150"],
  ["Arrollado por el transiberiano", "200"], ["Accidente de avión de pasajeros", "300"]
];
/** nombre: [transmisión, incubación, potencia, efecto, daño directo] */
export const TOXINAS = {
  "Arsénico": ["Ingesta", "2d6 horas", 20, "Cagalera tremenda", 20], "Cianuro": ["Inhalación o ingesta", "2d6 minutos", 20, "Claqué involuntario", 40],
  "Cicuta": ["Ingesta", "2d6 minutos", 15, "Psicodelias", 30], "Cloromorfo": ["Inhalación", "2d6 segundos", 20, "A dormir", 0],
  "Curare": ["Herida", "2d6 segundos", 30, "Parálisis", 80], "Gae": ["Exposición", "2d6 minutos", 15, "Mutaciones loquísimas", 0],
  "Gas mostaza": ["Inhalación", "2d6 minutos", 20, "Ojos de huevo y asfixia", 40], "Radiación fuertecita": ["Exposición", "2d6 segundos", 30, "1d6 puntos incurables al día", 0],
  "Setas con lunares gordos": ["Ingesta", "2d6 horas", 15, "Vomitonas", 60], "Veneno de serpiente": ["Herida", "2d6 minutos", 30, "Ahogamientos", 30],
  "Veneno de escorpión": ["Herida", "2d6 horas", 15, "Sudores mil", 20], "Virus zombi": ["Herida", "Según la peli", 30, "Te conviertes en un zombi sin mente", 0]
};
export const MATERIALES = { 10: "Puerta de madera, barra de bar", 15: "Empalizada, tronco", 20: "Pared de ladrillo, saco terrero", 25: "Plancha fina de acero, puerta de coche", 30: "Cristal blindado, hormigón", 40: "Plancha gruesa de acero, muro de piedra" };
export const DESVIOS = { 1: "se queda corto", 2: "se desvía a la derecha", 3: "se desvía a la derecha", 4: "se desvía a la izquierda", 5: "se desvía a la izquierda", 6: "se pasa de largo" };

registraDatos({ ATRIBUTOS, HABILIDADES, DIFICULTADES, ACTIVACIONES, MEJORAS, PERIODOS, CLASES_ARMA, CATEGORIAS_ARMA, CATEGORIAS_ARMADURA, EQUIPO, ESPECIALES, MODS_COMBATE, ESTADOS, ACCIDENTES, TOXINAS, MATERIALES, DESVIOS });
