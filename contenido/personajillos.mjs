// Capítulo 10 y Dramatis Narizonae (185-234). Atributos en el orden de la hoja: Hostias, Tiros, Músculos, Reflejos, Neuronas, Percepción, Agallas, Carisma.
// Habilidades, superpoderes, coñas y taras van escritos como en el manual: «Nombre (detalle) valor; …»
const n = (name, pag, bando, atributos, estatus, pupas, potra, x) => ({ name, pag, bando, atributos, estatus, pupas, potra, ...x });
const E = "elite", MI = "mindundi";

const FANHUNTER = {
  habilidades: "Alerta 3; Atletismo 2; Cabriolas 2; Chanchullos 2; Defensa 3; Explosivos 2; Intimidar 4; Investigar 3; Lanzar 2; Manitas 1; Precisión (chufuchil, escopetón, fusil de asalto, pistolón) 2; Sigilo 2; Vehículos (terrestres y voladores) 3",
  notas: "Policía paramilitar del régimen papal, medio cyborg. Dispara primero y luego sigue disparando. El pelotón estándar son 10: uno es sargento y otro lleva ametralladora o lanzallamas; puede partirse en dos escuadras de 5. Llevan también gafas-visor con infrarrojos e intensificador de luz."
};
const fan = (name, armas, municion, x = {}) => n(name, 203, "enemijos", [3, 3, 3, 3, 3, 3, 4, 1], MI, 30, 0, { ...FANHUNTER, armas: [...armas, "Arma de mano", "Pistolón"], armadura: "Chaleco antibalas", municion: { ...municion, "Balas de pistolón": 30 }, arte: "Fanhunter", carpeta: "Fanhunters", ...x });
const MACUTE = {
  habilidades: "Alerta 1; Atletismo 1; Cabriolas 1; Culturilla (el cómic francobelga) 2; Defensa 1; Explosivos 1; Intimidar 2; Investigar 2; Lanzar 1; Sigilo 2; Vehículos (terrestres y voladores) 2",
  taras: "Debilucho; Estigma (invasor clónico tontolaba); Fobia (claustrofobia)",
  notas: "Soldado clónico barato, torpe y sin iniciativa, pero no conoce el miedo y siempre hay más. El pelotón estándar son 10: un sargento y otro con ametralladora; se parte en dos escuadras de 5. Mochila de dotación: callejero, tarjeta de transporte, silbato, toallitas, sándwich, agua y fruta."
};
const mac = (name, armas, municion, x = {}) => n(name, 205, "enemijos", [2, 2, 2, 2, 2, 2, 4, 0], MI, 10, 0, { ...MACUTE, armas, municion, arte: "Macute", carpeta: "Macutes", ...x });
const MUTAZOIDE = {
  habilidades: "Alerta 3; Atletismo 2; Cabriolas 2; Defensa 2; Intimidar 3; Investigar 1; Lanzar 3; Manitas 1; Sigilo 3; Supervivencia (alcantarillas) 4; Talento (profanar todo lo que pilla) 4",
  conas: "Armas improvisadas; Nervios de acero; Odio loco (fanhunters)", taras: "Estigma (olor intenso a requesón)", cloaquero: true, arte: "Mutazoide", carpeta: "Mutazoides", municion: { "Balas de pistolón": 10 }
};

export const PERSONAJILLOS = [
  n("Konstantin", 188, "hamijos", [2, 3, 2, 2, 4, 4, 4, 5], E, 20, 13, { arquetipo: "Investigador",
    habilidades: "Alerta 4; Atletismo 1; Cabriolas 1; Chanchullos 3; Comecocos 3; Culturilla (parapsicología) 4; Defensa 2; Farolear 2; Idioma (sin especificar) 2; Intimidar 2; Investigar 4; Lanzar 2; Manitas 2; Sigilo 2; Vehículos (terrestres) 3; Vehículos (voladores) 1",
    poderes: "Control mental (solo con memomios) 5; Manipular energías (pichurrina) 2", conas: "Alto estatus (La Resistencia); Amigotes (Los Desesperados); Chosenguán (liderar a la Resistencia a la victoria)", taras: "Archienemigo (demasiados para contarlos); Paranoia (cree hablar con estrellas de rock muertas)",
    notas: "Investigador de lo paranormal y primer líder de La Resistencia. Hoy asesora más que manda. Casado con Belit e hijo secreto de Alejo I." }),
  n("Ridli Scott", 189, "hamijos", [5, 5, 3, 3, 2, 3, 5, 1], E, 30, 9, { arquetipo: "Mercenario",
    habilidades: "Alerta 4; Atletismo 2; Cabriolas 1; Chanchullos 1; Defensa 4; Explosivos 4; Intimidar 3; Investigar 1; Lanzar 3; Maestría (armas cortas y largas) 4; Manitas 1; Matasanos 1; Precisión (todas las armas de fuego) 4; Sigilo 3; Supervivencia (jungla, ártico) 3; Tácticas 3; Vehículos (aéreos, acuáticos y terrestres) 3",
    poderes: "Toque (ácido; solo con Cruce de cables) 5", conas: "Alto estatus (sargento honorífico de los marines coloniales); Amigotes (Los Desesperados); Artes marciales; Nervios de acero", taras: "Código de conducta (disciplina militar); Cruce de cables (que se metan con Sigourney Weaver o la trilogía original de Alien)",
    notas: "Exmarine colonial y mejor cabeza militar de La Resistencia. Cuando se le cruzan los cables gana Toque ácido 5d, siempre activo, que daña de forma continua y automática todo lo que tenga a medio metro." }),
  n("Starsky Hutch", 190, "hamijos", [4, 5, 3, 4, 2, 3, 4, 3], E, 30, 10, { arquetipo: "Poli",
    habilidades: "Alerta 2; Atletismo 2; Cabriolas 2; Chanchullos 4; Comecocos 2; Defensa 3; Farolear 3; Intimidar 3; Investigar 2; Lanzar 2; Manitas 2; Precisión (pistolón, rifle de francotirador) 4; Sigilo 3; Vehículos (terrestres) 6",
    conas: "Amigotes (la policía urbana de Barnacity)", taras: "Estigma (exfanhunter); Paranoia (cree que los polis de las películas son amigos suyos)",
    notas: "Exfanhunter metido a policía urbano e informante. Tirador de élite y conductor de persecuciones." }),
  n("Don Depresor", 191, "hamijos", [3, 3, 3, 4, 2, 5, 3, 5], E, 30, 26, { arquetipo: "Megafan", detalle: "Daredevil",
    habilidades: "Alerta 2; Atletismo 1; Cabriolas 3; Chanchullos 1; Comecocos 2; Crimen (abrir cerraduras) 2; Culturilla (cómics de Daredevil) 3; Defensa 3; Farolear 2; Investigar 2; Lanzar 4; Manitas 2; Sigilo 2; Vehículos (aéreos y terrestres) 2",
    poderes: "Supersentido (sonar o radar) 5", conas: "Amigotes (Los Desesperados); Artes marciales; Suerte", taras: "Atrofia (cegato); Cenizo",
    notas: "Justiciero gafe y pesimista, la cara más conocida de La Resistencia. Su Supersentido y su Atrofia se compensan y no tienen efecto en reglas, salvo que al Animador le haga gracia." }),
  n("Belit", 192, "hamijos", [4, 2, 2, 4, 3, 3, 4, 4], E, 40, 10, { arquetipo: "Mercenario",
    habilidades: "Alerta 3; Atletismo 2; Cabriolas 2; Chanchullos 1; Comecocos 2; Crimen (abrir cerraduras) 2; Culturilla (cómics de todo tipo) 3; Defensa 4; Explosivos 1; Farolear 1; Intimidar 4; Investigar 3; Lanzar 2; Maestría (armas largas) 4; Manitas 2; Sigilo 4; Vehículos (terrestres) 3",
    conas: "Amigotes (Los Desesperados); Artes marciales", taras: "Código de conducta (vengativa a saco)",
    notas: "Exlibrera, espadachina sin igual e instructora de los Fans Letales. Casada con Konstantin." }),
  n("Milton O'Roke", 193, "hamijos", [3, 3, 4, 3, 3, 2, 5, 2], E, 60, 18, { arquetipo: "Súper", detalle: "pero rarito",
    habilidades: "Alerta 2; Atletismo 2; Cabriolas 2; Chanchullos 2; Comecocos 1; Culturilla (Mutantes Marvel) 5; Defensa 3; Farolear 2; Intimidar 3; Investigar 2; Lanzar 2; Manitas 1; Sigilo 2",
    conas: "Amigotes (Los Desesperados); Duro de pelar; Suerte", taras: "Cruce de cables (fantasmones y otras criaturas ectoplásmicas); Fobia (castillos escoceses); Paranoia (cree ser un superhéroe)",
    notas: "Alias X-Tremo. Efecto Milton O'Roke: replica cualquier superpoder si nombra a un mutante que lo tenga (o supera un chequeo Chungo de Culturilla). Gasta tanta potra como el coste del poder y lo tiene 15 minutos, o la mitad por 5 minutos en versión reducida." }),
  n("Morsa", 194, "hamijos", [3, 3, 4, 3, 2, 2, 3, 4], E, 40, 9, { arquetipo: "Megafan", detalle: "wargamero",
    habilidades: "Alerta 2; Artillería 3; Atletismo 2; Cabriolas 1; Chanchullos 3; Comecocos 2; Defensa 2; Farolear 3; Idioma (francés, inuit y romulano) 3; Intimidar 1; Investigar 1; Lanzar 2; Manitas 2; Sigilo 2; Talento (beber como un cosaco) 4; Talento (wargamero empedernido) 5; Tácticas 2; Vehículos (espaciales) 4; Vehículos (acuáticos, aéreos y terrestres) 3",
    conas: "Amigotes (Federación de Planetas Federados)", notas: "Aniforme azul con cabeza de morsa, agente y suboficial en excedencia de la Federación. Jovial, wargamero y gran comandante de naves." }),
  n("Padre Merrin", 195, "hamijos", [2, 3, 2, 2, 4, 4, 5, 3], E, 20, 12, { arquetipo: "Cerebrito", detalle: "erudito",
    habilidades: "Alerta 2; Atletismo 1; Cabriolas 1; Chanchullos 2; Comecocos 4; Culturilla (religión, memonología y ocultismo) 4; Defensa 1; Idioma (todas las lenguas muertas) 3; Intimidar 3; Investigar 3; Lanzar 3; Manitas 2; Matasanos 3; Sigilo 2; Talento (exorcismos) 4; Vehículos (terrestres) 2",
    poderes: "Detección (el MAL) 4; Campo de fuerza (sagrado; solo contra memomios y no muertos) 4", conas: "Alto estatus (El Vaticano); Nervios de acero; Odio loco (Alejo y Satanás)", taras: "Archienemigo (todos los memomios del infierno); Código de conducta (la iglesia católica, cuando le conviene)", biblia: true,
    notas: "Cura experto en exorcismos y uno de los padres de La Resistencia. El manual no da valor a su Campo de fuerza: se usa el de Neuronas, como manda la regla general (46)." }),
  n("Robin Hood", 196, "hamijos", [3, 4, 3, 4, 3, 4, 4, 4], E, 30, 12, { arquetipo: "Megafan", detalle: "jugón", armas: ["Arco o ballesta"],
    habilidades: "Alerta 3; Atletismo 2; Cabriolas 4; Chanchullos 5; Comecocos 3; Crimen (carterismo, abrir cerraduras) 2; Culturilla (juegos de rol y tablero) 4; Defensa 3; Explosivos 2; Farolear 3; Intimidar 3; Investigar 3; Lanzar 4; Matasanos 1; Manitas 3; Precisión (arco o ballesta) 7; Sigilo 4; Tácticas 3; Talento (jugar a rol y a tablero) 4; Vehículos (animales y terrestres) 4",
    conas: "Amigotes (el MI-6 y los Merry Men); Asesino nato (solo con arco o ballesta)", notas: "Arquero, superagente y maestro del disfraz, descendiente del auténtico." }),
  n("Cels Denbrough", 197, "hamijos", [3, 3, 3, 3, 4, 4, 4, 4], E, 30, 24, { arquetipo: "Investigador",
    habilidades: "Alerta 3; Atletismo 3; Cabriolas 2; Chanchullos 2; Comecocos 2; Culturilla (cómics comestibles) 2; Culturilla (la galaxia y sus costumbres) 3; Culturilla (el Reverso Oscuro de la Pichurrina) 4; Defensa 3; Farolear 2; Idioma (intergaláctico) 4; Intimidar 2; Investigar 3; Lanzar 3; Maestría (armas largas) 2; Manitas 2; Precisión (armas cortas) 2; Sigilo 2; Vehículos (de todo) 3",
    conas: "Alto estatus (Federación de Planetas Federados); McGyver; Suerte", taras: "Archienemigo (el hampón Pizza the Hutt); Fanpiro", notas: "Agente de la Federación que lleva siglos protegiendo la subcultura terrestre. Fanpiro: tiene que devorar tebeos." }),
  n("La Gusa", 198, "hamijos", [2, 0, 4, 3, 1, 1, 4, 4], E, 80, 18, { detalle: "ni pajolera idea",
    habilidades: "Atletismo 2; Cabriolas 1; Comecocos 2; Defensa 1; Intimidar 2; Sigilo 2; Supervivencia (en cualquier entorno) 3; Talento (tragaldabas) 4; Talento (piano clásico) 1",
    conas: "Chosenguán (no lo sabe ni ella); Compañero animal (humano: Cels Denbrough); Duro de pelar; Furia berserker; Popularidad; Suerte", taras: "Despistado",
    notas: "Bicharraco extraterrestre verde, bonachón y cinéfilo, mascota de Cels Denbrough. Superpoderes tiene, pero no se sabe cuáles: el Animador le pone los que quiera." }),
  n("Jefe Ryback", 199, "hamijos", [5, 3, 4, 4, 2, 3, 5, 2], E, 60, 10, { arquetipo: "Mercenario",
    habilidades: "Alerta 3; Artillería 1; Atletismo 3; Cabriolas 2; Chanchullos 2; Comecocos 1; Crimen (petar sistemas electrónicos de seguridad) 2; Culturilla (Steven Seagal y su mundo) 3; Defensa 5; Explosivos 2; Intimidar 2; Investigar 1; Lanzar 4; Maestría (desarmado, herramientas de cocina) 4; Manitas 2; Sigilo 2; Supervivencia (jungla, desierto) 2; Tácticas 1; Talento (cocina de vanguardia) 3; Talento (cocina de retaguardia) 2; Vehículos (terrestres) 3",
    conas: "Armas improvisadas (solo herramientas de cocina); Artes marciales; Asesino nato; Duro de pelar; Nervios de acero; No hay dolor", taras: "Código de conducta (nunca deja un plato a medio cocinar); Despistado", notas: "Ex Navy Seal, expresidiario y cocinero jefe de La Resistencia. Una bestia cuerpo a cuerpo." }),
  n("Dra. Lázarus Muñoz", 200, "hamijos", [3, 2, 2, 3, 4, 4, 4, 4], E, 20, 12, { arquetipo: "Cerebrito", detalle: "científica",
    habilidades: "Alerta 3; Atletismo 1; Cabriolas 1; Chanchullos 1; Comecocos 3; Culturilla (fanología) 4; Defensa 2; Idioma (intergaláctico) 1; Intimidar 2; Investigar 3; Lanzar 2; Manitas 2; Matasanos 4; Sigilo 2; Vehículos (espaciales y terrestres) 2",
    notas: "Jefa médica de La Resistencia, busca una cura para el fanpirismo. Pareja de Cels Denbrough." }),
  n("Nando Dixkontrol", 201, "hamijos", [2, 3, 3, 3, 3, 4, 5, 4], E, 30, 13, { detalle: "Autor (DJ extremo)",
    habilidades: "Alerta 2; Atletismo 1; Cabriolas 1; Chanchullos 3; Comecocos 2; Crimen (hackeos finos) 4; Culturilla (música electrónica) 5; Culturilla (informática, ciberpunk y cosas high-tech) 4; Defensa 3; Explosivos 2; Investigar 1; Lanzar 2; Manitas 4; Precisión (fusil de asalto) 3; Sigilo 3; Supervivencia (Ibiza) 4; Tácticas 1; Talento (DJ, organizar fiestones rave) 5; Vehículos (terrestres) 3",
    conas: "Amigotes (circuito de DJs); Popularidad", taras: "Cruce de cables (el reguetón)", notas: "DJ clandestino y ciberpunk, organizador de las Fan Parades. El manual le pone de arquetipo «Autor», que no está entre los ocho." }),
  n("Fanhunter Flamenca", 202, "hamijos", [5, 5, 7, 2, 2, 2, 10, 2], E, 90, 14, {
    habilidades: "Alerta 4; Artillería 4; Atletismo 4; Cabriolas 2; Comecocos 2; Culturilla (todo sobre Konstantin) 4; Defensa 4; Explosivos 4; Intimidar 4; Investigar 2; Lanzar 4; Maestría (todas las armas existentes) 4; Manitas 4; Precisión (todas las armas existentes) 4; Sigilo 2; Supervivencia (todos los entornos) 4; Talento (soltar sentencias cortas) 4; Vehículos (todos) 4",
    poderes: "Armadura 6; Autonomía (total) 7; Supersentido (los cinco normales y alguno más) 3; Resistencia (calor y frío extremos) 7", conas: "Artes marciales; Duro de pelar; Nervios de acero; No hay dolor; Superatributo (Músculos); Superatributo (Agallas)", taras: "Archienemigo (el resto de Liquideitors del futuro); Código de conducta (proteger a Konstantin); Despistado; Estigma (cyborg)",
    notas: "Cyborg Liquideitor L-800 venido del futuro para proteger a Konstantin. El vestido de flamenca le pareció un uniforme de camuflaje." }),

  fan("Fanhunter con escopetón", ["Escopetón"], { "Cartuchos de escopetón": 24 }),
  fan("Fanhunter con fusilaco", ["Fusilaco"], { "Balas de fusilaco": 60 }),
  fan("Fanhunter con ametralladora", ["Ametralladora"], { "Balas de ametralladora": 100 }),
  fan("Fanhunter con lanzallamas", ["Lanzallamas"], { "Depósito de lanzallamas": 6 }),
  fan("Sargento fanhunter", ["Fusilaco"], { "Balas de fusilaco": 60 }, { estatus: E, potra: 8, habilidades: `${FANHUNTER.habilidades}; Tácticas 2` }),
  mac("Macute con arma larga", ["Arma larga"], {}),
  mac("Macute con subfusil", ["Subfusil"], { "Balas de subfusil": 120 }),
  mac("Macute con ametralladora", ["Ametralladora"], { "Balas de ametralladora": 100 }),
  mac("Sargento macute", ["Pistolón", "Arma larga"], { "Balas de pistolón": 10 }, { notas: `Como un macute normal, pero con bigotito. ${MACUTE.notas}` }),
  n("Macute degenerado", 207, "enemijos", [3, 0, 8, 3, 0, 2, 7, 0], E, 120, 9, { carpeta: "Macutes", natural: "Garras y colmillos",
    habilidades: "Alerta 1; Atletismo 5; Cabriolas 1; Defensa 3; Intimidar 4; Sigilo 5; Supervivencia (cualquier entorno) 4", poderes: "Armadura 4; Regeneración 8; Supersentido (olfato) 4", conas: "Duro de pelar; Duro de pelar; Furia berserker; No hay dolor", taras: "Atrofia; Fobia (los gnomos de jardín)",
    notas: "Bestia de unos cinco metros, con dos brazacos con garras y sin piernas, que ataca a todo lo que se mueve. Puede acompañar a un líder mutazoide, al que obedece mientras viva. El manual menciona Talento sin valor." }),
  n("Mutazoide", 208, "enemijos", [3, 2, 4, 3, 2, 4, 3, 1], MI, 40, 0, { ...MUTAZOIDE, armas: ["Pistolón", "Arma de mano"],
    notas: "Okupas de las alcantarillas. Cada uno tiene un superpoder cloaquero: tíralo con el botón de su ficha. Van de patrullas de 3 o 4 a tribus de 15 o 20, con pistolones, remendonas, escopetones y armas de mano o largas." }),
  n("Líder mutazoide", 208, "enemijos", [3, 2, 4, 3, 2, 4, 3, 1], E, 40, 8, { ...MUTAZOIDE, armas: ["Fusilaco", "Arma larga"], municion: { "Balas de fusilaco": 20 },
    notas: "Como un mutazoide, pero de élite, con 8 de potra, un arma mejor y dos superpoderes cloaqueros. Si sale dos veces el mismo, solo tiene ese, con +2d." }),
  n("Memomio", 209, "enemijos", [3, 1, 4, 2, 2, 3, 3, 1], MI, 40, 0, {
    habilidades: "Alerta 1; Atletismo 2; Cabriolas 1; Chanchullos 3; Culturilla (religión) 5; Defensa 2; Farolear 4; Idioma (latín, infernal, hablar al revés) 4; Intimidar 5; Investigar 2; Lanzar 3; Sigilo 3; Talento (profanar todo lo que pilla) 4",
    poderes: "Control mental 2; Regeneración 4; Resistencia (invulnerable al fuego) 4", conas: "Amigotes (los memomios son Legión); No hay dolor", taras: "Archienemigo (el padre Merrin); Estigma (cuernos, escamas y azufre); Fobia (quincalla religiosa)", notas: "Pazuzu de nivel 1, el memomio más común. Suelen venir en grupo a poseer gente." }),
  n("Drácula", 210, "enemijos", [4, 1, 5, 4, 5, 5, 4, 5], E, 50, 14, {
    habilidades: "Alerta 4; Atletismo 4; Cabriolas 4; Chanchullos 3; Comecocos 3; Culturilla (de todo un poco) 3; Defensa 4; Farolear 5; Idioma (la mayoría de lenguas de la Tierra) 4; Intimidar 4; Investigar 4; Lanzar 2; Maestría (combate desarmado, armas largas) 4; Matasanos 3; Sigilo 5; Tácticas 2; Talento (tocar el órgano dramáticamente) 4; Vehículos (animales) 3",
    poderes: "Control mental 5; Multiformidad (lobo, murciélago, ratas y niebla) 4; Regeneración 5; Resistencia (calor y frío) 5; Resistencia (invulnerable a las armas, salvo mágicas o consagradas) 5; Supermovimiento (Supervuelo) 4; Supersentido (vista, oído y olfato) 5; Toque (vampirizante) 4; Trepar muros 4",
    conas: "Chosenguán (establecer un imperio vampírico); Furia berserker; No hay dolor; Señor de las bestias (lobos, ratas y morciégalos)", taras: "Archienemigo (el padre Merrin y los cazavampiros); Fobia (ajos, crucifijos de los buenos, agua corriente, luz solar); Vulnerabilidad (luz solar: 5d de daño por asalto; una estaca de álamo temblón en el corazón lo paraliza y le quita la invulnerabilidad)",
    notas: "Conde vampiro de primera generación: úsalo con precaución. Toque vampirizante: si te deja sin sangre eres un vampiro draculino, con sus poderes salvo Control mental y Multiformidad, hasta que él muera." }),
  n("Killer Dog", 211, "enemijos", [4, 4, 4, 3, 4, 3, 5, 2], E, 40, 10, { arquetipo: "Mercenario",
    habilidades: "Alerta 2; Artillería 2; Atletismo 2; Cabriolas 1; Chanchullos 4; Comecocos 1; Crimen (prácticamente todos) 2; Culturilla (tiranología, dictadores famosos, contrainsurgencia) 3; Defensa 3; Explosivos 3; Farolear 3; Intimidar 5; Investigar 3; Lanzar 2; Maestría (armas cortas) 4; Manitas 3; Precisión (pistola, chufuchil, fusil de asalto) 4; Sigilo 3; Supervivencia (climas árticos) 3; Tácticas 4; Talento (falsificar la firma de Alejo) 2; Vehículos (aéreos y terrestres) 4",
    conas: "Alto estatus (Reverso Oscuro de la Pichurrina); Amigotes (todos los capos criminales de Eurasia); Asesino nato; Nervios de acero", taras: "Cruce de cables (cuando Alejo le echa la bronca); Estigma (cara de perro)", notas: "Aniforme perruno, segundo del Papado y comandante de los fanhunters. En cuanto Alejo falta, ocupa su silla." }),
  n("Alejo I", 212, "enemijos", [1, 1, 2, 2, 7, 3, 6, 5], E, 20, 28, { arquetipo: "Influencer", detalle: "Philip K. Dick",
    habilidades: "Alerta 1; Atletismo 1; Cabriolas 1; Chanchullos 4; Comecocos 5; Crimen (falsificar documentos) 2; Culturilla (vida y milagros de Philip K. Dick) 8; Culturilla (literatura fantástica) 5; Farolear 5; Idioma (dothraki, romulano, lengua de Mordor) 3; Intimidar 7; Investigar 3; Sigilo 3; Tácticas 3; Talento (dictaduras sostenibles, go, VGA Planets y Magic) 4",
    poderes: "Clarividencia (pasado) 3; Control mental (solo para cerrar una venta) 5; Detección (pichurrina, combos de Magic, chollos editoriales) 3; Manipular energías (gravedad) 2; Rayo (mental) 3; Telekinesis 2",
    conas: "Amigotes (toda la corte papal); Chosenguán (traer el equilibrio al Reverso Oscuro); Enciclopedia viviente; Nervios de acero; Popularidad; Suerte; Superatributo (Neuronas); Superatributo (Agallas)", taras: "Archienemigo (todos los sometidos bajo su yugo); Cruce de cables (recordar que solo es un librero con problemas); Paranoia (cree ser el profeta de Philip K. Dick)",
    notas: "Exlibrero, dictador de Europa y padre sorpresa de Konstantin. El macrovillano del juego." }),

  n("Nancy Lamoñequita", 226, "aventurillas", [1, 1, 1, 2, 2, 3, 3, 5], E, 5, 22, { habilidades: "Alerta 3; Atletismo 2; Cabriolas 2; Defensa 3; Farolear 3; Lanzar 2; Sigilo 2; Talento (llorar a gritos en el peor momento) 3",
    conas: "Chosenguán; Suerte", taras: "Debilucho; Vulnerabilidad (chupete con wasabi, o un sonajero y el Chuchuwá: se queda en trance)", notas: "Niña de la aventura Narizona Baby. Superpoderes: el Animador gasta 24 puntos en ella, o decide que en realidad no tiene ninguno." }),
  n("Luke Starfucker Jr.", 227, "aventurillas", [4, 4, 3, 4, 4, 3, 4, 4], E, 30, 11, {
    habilidades: "Alerta 3; Atletismo 2; Cabriolas 2; Chanchullos 2; Comecocos 3; Culturilla (psionicismo, repostería) 3; Defensa 4; Farolear 3; Intimidar 3; Investigar 3; Lanzar 2; Sigilo 3; Tácticas 3; Talento (carcajada de villano demente) 4; Vehículos (aéreos y terrestres) 3",
    poderes: "Absorción (pichurrina) 3; Campo de fuerza 4; Clarividencia (pasado reciente) 3; Detección (emisiones pichurrínicas) 4; Telekinesis 5; Telepatía 4", conas: "Alto estatus (capitán de la División Psi); Odio loco (quien le impida capturar a Lamoñequita)", taras: "Estigma (albino y lampiño); Fobia (muestras efusivas de cariño)", notas: "Villano de Narizona Baby. Quiere el mando de la División Psi y ve a la niña como una rival a la que sacrificar." }),
  n("Zombi dimensional", 233, "aventurillas", [2, 0, 3, 2, 1, 2, 5, 1], MI, 30, 0, { habilidades: "Alerta 3; Atletismo 2; Cabriolas 1; Defensa 2; Lanzar 1", poderes: "Resistencia (cualquier ataque que no acierte en la cabeza) 5; Telepatía (entre zombis dimensionales) 3", conas: "No hay dolor",
    notas: "De Terror en la campiña. Dado de quijotera: tras impactarle, tira 1d; con un 6 le has dado en la cabeza. Si apuntas a la cabeza tiras −1d para impactar y basta un 4 o más." }),
  n("El memomio Kokonut", 234, "aventurillas", [4, 1, 4, 4, 4, 4, 4, 1], E, 60, 9, {
    habilidades: "Alerta 3; Atletismo 3; Cabriolas 3; Chanchullos 3; Culturilla (religión) 5; Defensa 4; Farolear 4; Idioma (latín, infernal, gallego, silbo gomero, hablar al revés) 4; Intimidar 5; Investigar 2; Lanzar 3; Sigilo 3",
    poderes: "Control mental 4; Ilusión 4; Regeneración (solo en su minidimensión) 4; Resistencia (ataques no mágicos) 4; Resistencia (invulnerable al fuego) 4; Telepatía (solo con zombis dimensionales) 4; Teleportación 4", conas: "Duro de pelar; No hay dolor", taras: "Fobia (quincalla religiosa)", notas: "Jefe de Terror en la campiña. Solo aparece cuando los NJs van a escaparse, y huye si se tuerce la cosa. Las armas bañadas en agua bendita cuentan como mágicas contra él." })
];

/** El ejemplo de creación del manual (16-35). */
export const LOCUALO = n("Dr. Locualo", 35, "nj", [2, 2, 1, 2, 4, 3, 3, 4], E, null, null, { arquetipo: "Cerebrito", detalle: "científico", panoja: 10000,
  habilidades: "Alerta 1; Cabriolas 1; Comecocos 2; Culturilla (Historia) 4; Culturilla (Viajes en el tiempo) 2; Defensa 1; Investigar 3; Lanzar 1; Manitas 3; Sigilo 1", poderes: "Regeneración 1; Telepatía 4",
  conas: "Superatributo (Tiros); Superpoderes adicionales; Superpoderes adicionales", taras: "Despistado; Vulnerabilidad (fármacos terrícolas)", notas: "Joe Perkins Jr., científico loco de Alcorcón y fan total del Dr. Who." });
