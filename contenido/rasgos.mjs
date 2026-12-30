// Arquetipos, superpoderes, coñas y taras. Resumidos con palabras propias; el texto completo está en la página indicada.
const arq = (name, pag, x) => ({ name, type: "arquetipo", system: { pag, total: 14, minimo: 10, libresPoder: 4, maximo: 4, puntosPoder: 0, obligatorios: [], ...x } });
export const ARQUETIPOS = [
  arq("Cerebrito", 21, { clave: "cerebrito", obligatorios: ["culturilla", "idioma", "investigar", "manitas", "matasanos"], descripcion: "<p>Científico loco, erudito, inventor o hacker: quien lleva hasta el límite alguna rama del saber.</p>",
    regla: { nombre: "¡Eureka!", periodo: "aventura", texto: "<p>Elige qué clase de cerebrito eres. Una vez por aventura (o capítulo) puedes inventar un cachivache o procedimiento revolucionario de tu campo: describe qué pretendes y supera un chequeo de Neuronas de la dificultad que ponga el Animador. Se recomienda que no dure más de una sesión.</p>" }, chequeo: "neuronas" }),
  arq("Fanzineroso", 22, { clave: "fanzineroso", total: 12, minimo: 6, libresPoder: 6, obligatorios: ["culturilla", "talento"], descripcion: "<p>Escritor, dibujante, guionista, diseñador… un artista del frikerío perseguido por el Papado.</p>",
    regla: { nombre: "Licencia artística", periodo: "aventura", minutos: 5, texto: "<p>Una vez por aventura (o capítulo) haces de Animador durante 5 minutos como mucho, solo para la escena en curso. No puedes cambiar de escena, cargarte a otro NJ ni a un NNJ de élite, ni mirar el material del Animador.</p>" } }),
  arq("Influencer", 24, { clave: "influencer", obligatorios: ["culturilla", "comecocos", "farolear", "tacticas"], regalo: "control-mental", descripcion: "<p>Vive de comerle el tarro a su audiencia con un tema friqui, y lo hace con un optimismo suicida.</p>",
    regla: { nombre: "Mis dieses", texto: "<p>Recibes gratis el superpoder Control mental, pero antes de usarlo tienes que hablarle a la víctima al menos 1d de minutos sobre algo relacionado con tu canal. Si te desacreditan, lo pierdes hasta recuperar tu prestigio.</p>" } }),
  arq("Investigador", 25, { clave: "investigador", obligatorios: ["chanchullos", "comecocos", "crimen", "farolear", "investigar"], descripcion: "<p>Detective, periodista o abogado: resuelve entuertos con la mollera antes que con los puños.</p>",
    regla: { nombre: "Sabueso", periodo: "sesion", texto: "<p>Una vez por sesión le haces al Animador una pregunta sobre la trama que se responda con sí, no o una frase corta. No puede resolver la aventura de golpe y tienes que justificar cómo lo deduces. El Animador contesta sin mentir, aunque puede ser vago.</p>" } }),
  arq("Megafan", 26, { clave: "megafan", minimo: 0, maximo: 3, descripcion: "<p>El friqui de a pie llevado al extremo, que mantiene viva la subcultura en la clandestinidad.</p>",
    regla: { nombre: "Fanboyismo", periodo: "sesion", texto: "<p>Elige un tema friqui concreto. Una vez por sesión, en un chequeo de habilidad, sumas tus dados de Agallas si le justificas al Animador qué tiene que ver tu tema.</p>" } }),
  arq("Mercenario", 27, { clave: "mercenario", obligatorios: ["artilleria", "defensa", "explosivos", "lanzar", "maestria", "precision", "sigilo", "supervivencia", "tacticas", "vehiculos"], descripcion: "<p>Experto en todo tipo de armas y en repartir estopa: marines, cazarrecompensas, asesinos a sueldo…</p>",
    regla: { nombre: "Batallitas", texto: "<p>Al empezar cada sesión ganas gratis, hasta la siguiente, una de estas coñas que no tengas ya: Armas improvisadas, Asesino nato, Nervios de acero o No hay dolor. No cuenta para el máximo de tres.</p>" } }),
  arq("Poli", 28, { clave: "poli", obligatorios: ["chanchullos", "crimen", "intimidar", "vehiculos", "sigilo"], regalo: "amigotes", descripcion: "<p>Pertenece o ha pertenecido a alguna organización que mantiene la ley y el orden.</p>",
    regla: { nombre: "Amigotes", texto: "<p>Recibes gratis la coña Amigotes, relacionada con tu pasado de poli. No cuenta para el máximo de tres coñas.</p>" } }),
  arq("Súper", 29, { clave: "super", total: 7, minimo: 0, libresPoder: 0, puntosPoder: 20, descripcion: "<p>Justiciero enmascarado con superpoderes, sea cual sea la excusa.</p>",
    regla: { nombre: "Superpoderes a tutiplén", texto: "<p>Tienes 20 puntos que debes gastar enteros en superpoderes. No puedes pasar dados de habilidad a superpoderes.</p>" } })
];

const pod = (name, coste, atributo, activacion, pag, descripcion, x = {}) => ({ name, type: "superpoder", system: { coste, atributo, activacion, pag, descripcion: `<p>${descripcion}</p>`, ...x } });
export const SUPERPODERES = [
  pod("Absorción", 8, "hostias", "innato", 47, "Elige un tipo de ataque. Cuando te alcance, compite con la tirada de daño: si ganas no pierdes pupas y subes un atributo 1d por cada 10 puntos absorbidos hasta el final de la escena, sin pasar del doble de su valor.", { clave: "absorcion", multiple: true, pide: "Tipo de ataque" }),
  pod("Armadura", 6, "hostias", "innato", 47, "4 puntos de blindaje mixto por cada dado.", { clave: "armadura" }),
  pod("Autonomía", 6, "musculos", "innato", 47, "Respiras sin problemas en un entorno en el que los demás se ahogan: bajo el agua, en el vacío, entre toxinas…", { clave: "autonomia", multiple: true, pide: "Entorno" }),
  pod("Campo de fuerza", 4, "neuronas", "concentrado", 48, "Campo de 1 metro de radio hasta tantos como dados, con un blindaje mixto de 5 puntos por dado. Si un ataque lo supera, haz un chequeo del superpoder con dificultad igual al daño: si fallas, el campo peta y te comes el daño entero; el resto de los de dentro, no.", { clave: "campo-de-fuerza" }),
  pod("Clarividencia", 4, "percepcion", "concentrado", 48, "Ves sucesos del pasado, del presente o del futuro. Dificultad orientativa: Normal si la visión llega sola, Chunga si la buscas. Si fallas una buscada, no puedes repetir sobre ese tema hasta que lo diga el Animador.", { clave: "clarividencia", multiple: true, pide: "Marco temporal", uso: "chequeo", dificultad: 15 }),
  pod("Control mental", 6, "carisma", "concentrado", 49, "Compites contra las Agallas de alguien que veas a 10 metros o menos. Si ganas, te obedece tantos minutos como dados; hay que repetir al agotarse o si le mandas algo contra sus principios. Al romperse, −1d acumulativo contra esa víctima durante la aventura.", { clave: "control-mental", uso: "competicion", contra: "atributo:agallas" }),
  pod("Curación", 4, "neuronas", "activado", 49, "Cada día tienes tantos dados de curación como tu valor, para repartir entre quien quieras. No es un chequeo: los 6 no se repiten. Los recuperas en un momento fijo del día si has descansado 6 horas.", { clave: "curacion", pide: "Momento del día" }),
  pod("Detección", 4, "percepcion", "innato", 49, "Detectas un tipo de emisión: vida, energía, pichurrina, material friqui… Dificultad Normal, que sube con la distancia, si la fuente es tenue o si quieres más detalles.", { clave: "deteccion", multiple: true, pide: "Tipo de emisión", uso: "chequeo", dificultad: 10 }),
  pod("Ilusión", 4, "carisma", "concentrado", 50, "Creas imágenes con todos sus sentidos en un lugar que veas, a 10 metros o menos y no mayores que un elefante. No mueven objetos. Si alguien sospecha, compite con su Alerta.", { clave: "ilusion", uso: "competicion", contra: "habilidad:alerta" }),
  pod("Incorporeidad", 6, "agallas", "concentrado", 50, "Atraviesas cualquier material. Si el poder se corta mientras estás dentro de algo sólido, te mueres.", { clave: "incorporeidad" }),
  pod("Invisibilidad", 8, "neuronas", "activado", 50, "No te ven. Quien te ataque sin poder detectarte tira −2d para impactar, y tú tiras +2d contra él.", { clave: "invisibilidad" }),
  pod("Manipular energías", 8, "tiros", "activado", 50, "Controlas una energía, un elemento o una fuerza mística en un área de 3 metros por dado. Chequeos de dificultad variable según lo que intentes.", { clave: "manipular-energias", multiple: true, pide: "Energía o elemento", uso: "chequeo", dificultad: 10 }),
  pod("Multiformidad", 4, "agallas", "activado", 51, "Te conviertes en una sola cosa con sus propiedades, o en cualquiera (de ratón a elefante) sin ellas. Mientras dure no puedes usar otros superpoderes.", { clave: "multiformidad", multiple: true, pide: "Forma, o «cualquiera»" }),
  pod("Plasticidad", 4, "reflejos", "activado", 51, "Estiras cualquier parte del cuerpo hasta 2 metros por dado.", { clave: "plasticidad" }),
  pod("Rayo", 4, "tiros", "activado", 51, "Disparas un rayo con tu atributo de Tiros. Alcance 10/20/30 y tantos dados de daño como tu valor.", { clave: "rayo", multiple: true, pide: "Tipo de rayo", uso: "ataque" }),
  pod("Regeneración", 8, "musculos", "innato", 51, "Recuperas 1 pupa cada 10 minutos sin hacer nada. No hace crecer miembros ni funciona si estás muerto.", { clave: "regeneracion" }),
  pod("Resistencia", 4, "musculos", "innato", 52, "Elige un daño o efecto. Tienes 3 puntos de protección por dado contra ese daño, sumas tus dados a las tiradas para resistirlo y lo aguantas ese número de veces más tiempo. Cogerla dos veces para lo mismo puede dar Invulnerabilidad si el Animador lo permite.", { clave: "resistencia", multiple: true, pide: "Daño o efecto" }),
  pod("Supermovimiento", 6, "reflejos", "activado", 52, "Supercarrera, Supersalto o Supervuelo. Carrera y vuelo dan tantas acciones gratuitas de movimiento por asalto como dados; el salto cubre 10 metros por dado, el doble con un chequeo Normal. Supervuelo no puede superar tus Vehículos (voladores). Mientras está activo, quien te ataque tira la mitad de tu valor en dados menos.", { clave: "supermovimiento", multiple: true, pide: "Supercarrera, Supersalto o Supervuelo", uso: "chequeo", dificultad: 10 }),
  pod("Supersentido", 4, "percepcion", "innato", 53, "Un sentido hiperdesarrollado: infravisión, sonar, sexto sentido… Haz chequeos si lo fuerzas.", { clave: "supersentido", multiple: true, pide: "Sentido o efecto", uso: "chequeo", dificultad: 10 }),
  pod("Telekinesis", 6, "tiros", "concentrado", 53, "Mueves hasta 50 kilos por dado, repartidos en tantos objetos como dados, hasta 60 metros y a 30 por asalto. Si alguien se resiste, compite con sus Agallas. Puedes golpear con lo que muevas usando Hostias o tu valor, y tu valor en vez de Músculos para el daño, sin Maestría ni coñas de combate.", { clave: "telekinesis", uso: "competicion", contra: "atributo:agallas" }),
  pod("Telepatía", 4, "carisma", "concentrado", 54, "Hablas mentalmente con hasta 5 mentes por dado, a un kilómetro por dado. Con conocidos es automático; con un desconocido compites contra sus Agallas y, si fallas, no puedes reintentarlo en 24 horas.", { clave: "telepatia", uso: "competicion", contra: "atributo:agallas" }),
  pod("Teleportación", 6, "agallas", "concentrado", 55, "Segura (lugar visible o conocido, a 10 metros por dado): dificultad Normal. Peligrosa: Chunga y un nivel más por cada otra condición que falte; si fallas, acabas donde diga el Animador. Puedes llevar a tantas criaturas como dados.", { clave: "teleportacion", uso: "chequeo", dificultad: 10 }),
  pod("Toque", 6, "hostias", "activado", 55, "Impacta sin arma y gana una competición contra los Músculos de la víctima. Si es dañino, causa el doble de tu valor en dados, sin sumar Músculos. Si es un efecto raro, dura tantos asaltos como la diferencia.", { clave: "toque", multiple: true, pide: "Tipo de toque", uso: "ataque", contra: "atributo:musculos" }),
  pod("Trepar muros", 4, "reflejos", "innato", 55, "Caminas y corres por cualquier superficie, también boca abajo. Chequeo solo si resbala muchísimo.", { clave: "trepar-muros", uso: "chequeo", dificultad: 10 })
];

const con = (name, clave, pag, descripcion, x = {}) => ({ name, type: "cona", system: { clave, pag, descripcion: `<p>${descripcion}</p>`, ...x } });
export const CONAS = [
  con("Alto estatus", "alto-estatus", 56, "Tienes rango o prestigio en alguna organización o en la sociedad. Suele resolverse con Agallas o Carisma.", { pide: "Rango u organización" }),
  con("Amigotes", "amigotes", 57, "Una vez por aventura pides ayuda a un grupo de aliados: contáctalos y supera un chequeo de Carisma según lo que les pidas.", { pide: "Quiénes son", periodo: "aventura", chequeo: "atributo:carisma" }),
  con("Armas improvisadas", "armas-improvisadas", 57, "Cualquier objeto cotidiano funciona en tus manos como el arma a la que se parezca por tamaño."),
  con("Artes marciales", "artes-marciales", 57, "+1d para impactar cuerpo a cuerpo (Hostias y Maestría), +1d al daño cuerpo a cuerpo y +1d en Defensa."),
  con("Asesino nato", "asesino-nato", 57, "+2d de daño contra quien no se entera del peligro que corre, con disparos o cuerpo a cuerpo."),
  con("Bolsillazos", "bolsillazos", 58, "Llevas encima cualquier trasto que quepa en un bolsillo: di qué buscas y supera un chequeo de Percepción según lo raro que sea.", { chequeo: "atributo:percepcion" }),
  con("Camaleón", "camaleon", 58, "Tienes tantas identidades falsas como Carisma, con documentos y trasfondo. Si descubren una, la rehaces entre aventuras.", { pide: "Identidades" }),
  con("Chosenguán", "chosenguan", 58, "Tienes un destino que decide el Animador. Hasta cumplirlo, si mueres te quedas a las puertas y pierdes para siempre 1 punto de un atributo, habilidad o superpoder en el que tengas 2d o más."),
  con("Compañero animal", "companero-animal", 59, "Un bicho fiel y muy listo te acompaña y te hace caso.", { pide: "Qué bicho", multiple: true }),
  con("Duro de pelar", "duro-de-pelar", 59, "20 pupas más. Se anula con Debilucho.", { multiple: true }),
  con("Enciclopedia viviente", "enciclopedia-viviente", 60, "Una vez por sesión tienes 5d en una Culturilla que no tuvieras, hasta que acabe la sesión.", { periodo: "sesion" }),
  con("Furia berserker", "furia-berserker", 60, "En combate puedes entrar en furia: +2d para impactar cuerpo a cuerpo y +2d de daño, −1d a todo lo demás. Se pasa al acabar el combate o si terminas un asalto sin atacar cuerpo a cuerpo, y ya no vuelve en ese combate."),
  con("McGyver", "mcgyver", 60, "Reparas o fabricas casi cualquier aparato sin herramientas ni piezas con un chequeo de Manitas. Aguanta lo justo para lo que querías.", { chequeo: "habilidad:manitas" }),
  con("Nervios de acero", "nervios-de-acero", 61, "Superas cualquier chequeo de canguelo sin tirar, salvo los de tu Fobia si la tienes."),
  con("No hay dolor", "no-hay-dolor", 61, "No quedas Machacado ni Inconsciente por las heridas, ni te afectan las Heridas tochas. Desangrarse, sí."),
  con("Odio loco", "odio-loco", 61, "+1d para impactar y al daño contra un tipo de enemigo. Si es un solo individuo, +2d.", { pide: "A quién odias" }),
  con("Pastoso", "pastoso", 61, "Empiezas con diez veces más pasta. Al comprar puedes tirar de fortuna: con un chequeo de Carisma no pagas nada; si fallas, no vuelves a intentarlo hasta la siguiente aventura.", { periodo: "aventura" }),
  con("Perro viejo", "perro-viejo", 62, "3 puntos más para habilidades, sin poner los tres en la misma.", { multiple: true }),
  con("Popularidad", "popularidad", 62, "Cualquiera que aparezca puede ser conocido tuyo: chequeo de Carisma según de quién se trate.", { chequeo: "atributo:carisma" }),
  con("Señor de las bestias", "senor-de-las-bestias", 62, "Los animales te entienden y obedecen órdenes sencillas. Para algo más complejo, chequeo de Carisma.", { chequeo: "atributo:carisma" }),
  con("Suerte", "suerte", 62, "Empiezas con el doble de potra."),
  con("Superatributo", "superatributo", 62, "+1d permanente a un atributo, aunque pase de 5d.", { pide: "Atributo", multiple: true }),
  con("Superpoderes adicionales", "superpoderes-adicionales", 63, "4 puntos más para comprar superpoderes.", { multiple: true }),
  con("Superpoder supermolón", "superpoder-supermolon", 63, "Elige un superpoder y aplícale dos mejoras distintas: activación, alcance, blancos, duración, extensión o potencia. Se marcan en la ficha del superpoder.", { pide: "Superpoder y mejoras", multiple: true })
];

const tar = (name, clave, pag, descripcion, x = {}) => ({ name, type: "tara", system: { clave, pag, descripcion: `<p>${descripcion}</p>`, multiple: true, ...x } });
export const TARAS = [
  tar("Archienemigo", "archienemigo", 65, "Un enemigo poderoso y recurrente que asoma cada tres o cuatro sesiones.", { pide: "Quién es" }),
  tar("Atrofia", "atrofia", 65, "−2d en los chequeos de atributos y habilidades relacionados con tu atrofia.", { pide: "Cuál" }),
  tar("Cenizo", "cenizo", 65, "Las desgracias te buscan. Cada dos o tres sesiones el Animador puede hacer que falles un chequeo, incluso después de tirar."),
  tar("Código de conducta", "codigo-de-conducta", 66, "Para romper tu código necesitas un chequeo Chunguísimo de Agallas, y el Animador puede dejarte sin peequis.", { pide: "Código", chequeo: "atributo:agallas", dificultad: 20 }),
  tar("Cruce de cables", "cruce-de-cables", 66, "Ante tu detonante, chequeo de Agallas o pierdes los papeles: −1d a todo hasta que se te pase.", { pide: "Detonante", chequeo: "atributo:agallas", dificultad: 15 }),
  tar("Debilucho", "debilucho", 66, "10 pupas menos. Si ya solo te quedan 10, te quedas en 5. Se anula con Duro de pelar."),
  tar("Despistado", "despistado", 67, "−1d en lo que no tenga que ver con aquello en lo que estás absorto. En tareas aburridas, chequeo Chungo de Agallas cada hora o te distraes.", { chequeo: "atributo:agallas", dificultad: 15 }),
  tar("Estigma", "estigma", 67, "−1d en atributos y habilidades para tratar con los demás de buen rollo. No cuenta con íntimos, con quien comparta tu estigma ni al intimidar.", { pide: "Cuál" }),
  tar("Fanpiro", "fanpiro", 68, "Necesitas cultura pop nueva cada semana (o comerte la vieja). Si no, el lunes haces un chequeo Chungo de Agallas o te llevas −1d a todo, acumulativo. Si llega a tus Agallas, quedas catatónico.", { chequeo: "atributo:agallas", dificultad: 15 }),
  tar("Fobia", "fobia", 69, "Ante lo que te aterra, chequeo de canguelo Chungo cada asalto hasta que desaparezca.", { pide: "A qué", chequeo: "canguelo", dificultad: 15 }),
  tar("Paranoia", "paranoia", 69, "En situaciones de peligro, chequeo Chungo de Neuronas o empiezas a ver tu conspiración por todas partes.", { pide: "Qué conspiración", chequeo: "atributo:neuronas", dificultad: 15 }),
  tar("Vulnerabilidad", "vulnerabilidad", 69, "Algo te deja fuera de combate físicamente. Los efectos concretos los acuerdas con el Animador.", { pide: "A qué" })
];
