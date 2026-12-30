// Capítulo 7: Panoja y equipo (117-133).
const p = t => `<p>${t}</p>`;
const M = n => ({ musculos: true, dados: n }), D = n => ({ musculos: false, dados: n });
const arma = (name, clase, dano, manos, precio, x = {}, descripcion = "") => ({ name, type: "arma", system: { clase, dano, manos, precio: precio ?? 0, disponible: precio !== null, categoria: clase === "disparo" ? "moderna" : "arcaica", ...x, descripcion: p(descripcion) } });
const cuerpo = (n, d, m, pr, tipo, esp, t, pag = 120) => arma(n, "cuerpo", M(d), m, pr, { tipo, especiales: esp ?? {}, pag }, t);
const tiro = (n, alc, carg, m, raf, d, pr, tipo, esp, t, x = {}) => arma(n, "disparo", D(d), m, pr, { alcance: alc, cargador: { value: carg, max: carg }, rafaga: raf, tipo, especiales: esp ?? {}, pag: 121, ...x }, t);
const tira = (n, alc, raf, d, pr, tipo, esp, t, x = {}) => arma(n, "arrojadiza", d, 1, pr, { alcance: alc, rafaga: raf, tipo, especiales: esp ?? {}, pag: 126, cantidad: 1, ...x }, t);

export const ARMAS = [
  cuerpo("Arma de mano", 0, 1, 100, "mano cortas", null, "Cualquier cosa pequeña y contundente: cuchillo, porra, destornillador, sartén…"),
  cuerpo("Arma larga", 1, 1, 150, "largas", null, "Más grande, pero aún a una mano: sable, maza, nunchakus, bate."),
  cuerpo("Arma enorme", 2, 2, 450, "enormes", { trasto: true }, "Hacha doble, espadón, nodachi: a dos manos."),
  cuerpo("Desarmado", -1, 1, 0, "desarmado", null, "Soplamocos sin más. Las armaduras protegen siempre su valor completo (102)."),
  cuerpo("Katanote", 1, 2, 700, "katanote largas", { barrido: true, finura: true }, "La evolución de lujo de la katana. Un sable láser del Reverso Oscuro se le parece mucho."),
  cuerpo("Motosierra", 3, 2, 400, "motosierra enormes", { ojocuidao: true, trasto: true }, "Corta macutes en rebanadas. Y a ti, si te descuidas."),
  tiro("Ametralladora", [50, 100, 200], 100, 2, true, 5, 5000, "ametralladora", { ratata: true, trasto: true }, "Arma pesada con bípode, trípode o arnés."),
  tiro("Arco o ballesta", [30, 60, 120], 0, 2, false, 3, 600, "arco ballesta", null, "Cualquier arma de tensión que dispare cosas que pinchan.", { categoria: "arcaica" }),
  tiro("Escopetón", [20, 40, 0], 8, 2, true, 3, 600, "escopeton", { revientatripas: true }, "Ruidoso y de poca penetración, pero abre buenos agujeros."),
  tiro("Fusilaco", [40, 80, 160], 20, 2, true, 4, 1000, "fusilaco fusil chufuchil", null, "El arma de dotación de cualquier ejército."),
  tiro("Impaciente", [30, 60, 120], 200, 2, true, 7, null, "impaciente ametralladora", { hijos: true, tormenta: true }, "La «Cerda»: ametralladora rotatoria artesanal de La Resistencia. No se vende."),
  tiro("Lanzacobetes", [20, 40, 80], 1, 2, false, 10, 1500, "lanzacobetes", { antiblindaje: true, explosion: 6 }, "Para abrir tanques."),
  tiro("Lanzagranadas", [20, 40, 80], 4, 2, false, 8, 800, "lanzagranadas", { explosion: 4 }, "Granadas con más alcance y puntería que a brazo."),
  tiro("Lanzallamas", [10, 0, 0], 6, 2, false, 5, 3500, "lanzallamas", { chorrazo: 2, incendiaria: true, trasto: true }, "Escupe llamas o plasma.", { categoria: "otra" }),
  tiro("Pistolón", [20, 40, 80], 10, 1, false, 3, 450, "pistolon pistola cortas", { dosPorUna: true }, "Arma corta de una mano y calibre serio."),
  tiro("Remendona", [10, 20, 0], 2, 2, false, 5, 200, "remendona", { imprecisa: true, zurriagazo: true }, "La «curra»: mezcla de recortada y trabuco hecha con chatarra."),
  tiro("Rifle de francotirador", [50, 100, 200], 10, 2, false, 5, 3000, "rifle francotirador", { lejano: true }, "Con mira telescópica y maletín."),
  tiro("Subfusil", [20, 40, 80], 30, 2, true, 3, 600, "subfusil", null, "Metralleta ligera que cabe en una mochila."),
  tira("Arma de mano arrojadiza", [5, 10, 20], true, M(0), 100, "mano cuchillos", null, "Dagas y cuchillos. La mayoría sirven también cuerpo a cuerpo como arma de mano."),
  tira("Arma improvisada", [0, 0, 0], false, M(-1), 0, "improvisada", null, "Lo que pilles. El alcance sale de Músculos + Lanzar (89); a la mitad si pesa o tiene mala forma.", { improvisada: true, precioTexto: "Gratis y eso" }),
  tira("Granada", [5, 10, 20], false, D(8), 150, "granadas", { explosion: 5 }, "De fragmentación. Las cegadoras o lacrimógenas las resuelve el Animador con Cabriolas o Alerta.", { categoria: "moderna" }),
  tira("Hacha arrojadiza", [5, 10, 20], false, M(1), 200, "hacha", null, "Cuerpo a cuerpo cuenta como arma larga."),
  tira("Lanza", [10, 20, 30], false, M(2), 450, "lanza", null, "Cuerpo a cuerpo cuenta como arma enorme."),
  tira("Shuriken", [5, 10, 20], true, D(2), 50, "shuriken", null, "Fáciles de esconder y de lanzar en batería. El precio es por media docena.", { cantidad: 6, precioTexto: "50 MD la media docena" })
];
const arm = (name, proteccion, categoria, precio, engorro, descripcion, disponible = true) => ({ name, type: "armadura", system: { proteccion, categoria, precio, engorro, disponible, pag: 127, descripcion: p(descripcion) } });
export const ARMADURAS = [
  arm("Armadura medieval", 8, "A", 600, false, "Petos de cuero, cotas de malla y armaduras de samurái."),
  arm("Armadura medieval completa", 12, "A", 1500, true, "De caballero, de la cabeza a los pies."),
  arm("Campo de fuerza (aparato)", 16, "X", 30000, false, "Prototipo del tamaño de un reloj. Solo lo tienen los agentes de la Federación de Planetas Federados.", false),
  arm("Chaleco antibalas", 8, "M", 900, false, "Cubre el torso y se disimula bajo la ropa."),
  arm("Servoarmadura de space mariachi", 10, "X", 12000, false, "Protege por igual contra todo, con visores, retrorreactores, soporte vital y mininevera."),
  arm("Uniforme militar de combate", 12, "M", 500, true, "Chaleco con casco y protecciones por todo el cuerpo.")
];
const mun = (name, arma, unidades, precio, envase) => ({ name, type: "municion", system: { arma, unidades, paquete: unidades, precio, tipo: "normal", pag: 125, descripcion: p(envase) } });
export const MUNICION = [
  mun("Balas de ametralladora", "ametralladora", 100, 100, "Cargador de 100 balas."), mun("Flechas o virotes", "arco", 12, 50, "Carcaj de 12 proyectiles."),
  mun("Cartuchos de escopetón", "escopeton", 8, 15, "Cargador de 8 balas."), mun("Balas de fusilaco", "fusilaco", 20, 20, "Cargador de 20 balas."),
  mun("Cinta de Impaciente", "impaciente", 200, 200, "Cinta de 200 balas."), mun("Cobetes", "lanzacobetes", 4, 400, "Caja de 4 cobetes."),
  mun("Granadas para lanzagranadas", "lanzagranadas", 4, 160, "Cargador de 4 granadas."), mun("Depósito de lanzallamas", "lanzallamas", 6, 100, "Depósito de 6 disparos."),
  mun("Balas de pistolón", "pistolon", 10, 10, "Cargador de 10 balas."), mun("Canana de remendona", "remendona", 20, 10, "Canana con 20 cartuchos."),
  mun("Balas de rifle", "rifle", 10, 20, "Cargador de 10 balas."), mun("Balas de subfusil", "subfusil", 30, 30, "Cargador de 30 balas.")
];
const eq = (name, categoria, precio, descripcion, x = {}) => ({ name, type: "equipo", system: { categoria, precio, pag: 129, descripcion: p(descripcion), ...x } });
const veh = (name, kmh, asalto, precio, descripcion) => eq(name, "vehiculo", precio, descripcion, { velocidad: { kmh, asalto }, pag: 128 });
export const EQUIPO = [
  eq("Aparato de test Voight-Fan", "vario", 5000, "Detector de mentiras. Tras diez minutos de test hay que superar un chequeo de Farolear «Muy Chungo» o descubre si mientes, qué te aqueja y de qué eres friqui."),
  eq("Drogas de combate", "vario", 500, "+1d a un atributo (no a una habilidad) durante 8 horas; elígelo al comprarla. Al pasarse, chequeo Normal de Agallas o −1d a ese atributo durante 24 horas. Dos dosis no suman al mismo atributo, pero las bajonas sí.", { clave: "droga", pide: "Atributo" }),
  eq("Explosivo plástico", "vario", 300, "Cada kilo hace 50 de daño directo en 10 metros de diámetro, y cada kilo más suma lo mismo. Con 3d en Explosivos y un chequeo Normal puedes doblar o partir por la mitad daño y radio.", { clave: "plastico", pag: 130 }),
  eq("Kit de especialista", "kit", 400, "+1d a los chequeos relacionados con aquello para lo que se diseñó. Dos kits no suman al mismo chequeo.", { clave: "kit", pide: "De qué", pag: 130 }),
  eq("Rastreador de movimiento", "vario", 1200, "Capta lo que se mueva y sea mayor que un mapache: hasta 200 metros de diámetro en campo abierto o unos 50 en interiores.", { pag: 130 }),
  eq("Traje camaleónico", "vario", 3000, "+2d a los chequeos de Sigilo para que no te vean. Que no te vean: el ruido va aparte.", { clave: "camaleonico", pag: 130 }),
  veh("Cochazo", 180, 100, 15000, "Coche futurista. Ejemplo del manual para un coche estándar: protección 25X y 50 pupas (103)."),
  veh("Fragoneta", 100, 50, 60000, "Transporte acorazado para una escuadra de 10, con sitio para torretas y lo que quieras."),
  veh("Guagua", 180, 100, 20000, "Moto voladora con cabeza de caballito. Sube hasta unos 100 metros."),
  veh("Motaza", 200, 120, 12000, "Moto futurista."),
  veh("Retropropulsor", 150, 60, 18000, "Arnés antigravedad con propulsor a la espalda."),
  veh("Spinner", 120, 50, 80000, "Coche que también vuela, hasta un centenar de metros.")
];
