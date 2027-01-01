[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/B0B83H7BQ)

# Fanhunter · Foundry VTT

> **No oficial.** Sistema hecho por un aficionado, sin relación con la editorial. *Fanhunter* y sus textos pertenecen a sus autores y editoriales; para jugar necesitas los manuales originales. El sistema lo recuerda al iniciar un mundo.

[![Última versión](https://img.shields.io/github/v/release/elfonochasis/foundryvtt_fanhunter?label=versi%C3%B3n)](https://github.com/elfonochasis/foundryvtt_fanhunter/releases/latest)
![Foundry v13–v14](https://img.shields.io/badge/Foundry-v13%20%E2%80%93%20v14-orange)
[![Descargas](https://img.shields.io/github/downloads/elfonochasis/foundryvtt_fanhunter/total?label=descargas)](https://github.com/elfonochasis/foundryvtt_fanhunter/releases)

Sistema no oficial para jugar a *Fanhunter, el juego de rol epicodecadente* (3.ª edición, Devir) en **Foundry VTT v14**, compatible con v13. Interfaz en español. Hace falta el manual.

![Ficha y tarjetas de chat](docs/capturas/portada.jpg)

**[Wiki con todas las guías](docs/wiki/Home.md)**

## Instalación

En Foundry VTT: **Configuración → Sistemas de juego → Instalar sistema** y pega la URL de manifiesto:

```
https://github.com/elfonochasis/foundryvtt_fanhunter/releases/latest/download/system.json
```

Cada commit en `main` publica una versión nueva y Foundry avisa de la actualización.

La [wiki](https://github.com/elfonochasis/foundryvtt_fanhunter/wiki) explica cómo se usa el sistema en Foundry: la hoja, las tiradas, las herramientas del director y los ajustes.

## Las ilustraciones del manual

El sistema no reparte dibujos de Cels Piñol. Si tienes el PDF, en **Configurar ajustes → Fanhunter → Ilustraciones del manual** (o en el panel del Animador) eliges el archivo y el sistema recorta el logotipo, Barnacity, los ocho arquetipos y 28 retratos con su token. Tarda unos segundos, se hace en tu ordenador y sirve para todos tus mundos.

## La ficha

![Ficha completa](docs/capturas/hoja.jpg)

Una sola página con desplazamiento vertical. El lápiz cambia entre jugar y editar. Las decisiones están en [`DESIGN.md`](DESIGN.md).

- **Clic en un atributo, habilidad, arma, superpoder, coña o tara** para usarlo. **Mayús+clic** tira sin diálogo.
- **Pupas:** escribe `-5` o `+5` para restar o sumar.
- **Arrastra** habilidades, armas, superpoderes, coñas y taras a la barra de macros.
- **Mayús+N** abre tu narizón. **Mayús+M**, el panel del Animador.

## Crear un narizón

![Creación](docs/capturas/creacion.jpg)

Los seis pasos en una ventana, con las cuentas siempre a la vista: 20 dados de atributos, habilidades innatas gratis, mínimos del arquetipo, dados cambiados por superpoderes, coñas que piden tara y lo que regala cada arquetipo. Al terminar calcula pupas, parada y potra y tira la pasta.

## Tiradas y tortas

![Tarjetas de chat](docs/capturas/chat.jpg)

- Los 6 se repiten solos. Desde la tarjeta gastas potra de punto en punto, recuperas toda la potra por 5 peequis o aceptas el resultado. Las consecuencias esperan a que decidas.
- El diálogo trae lo que suma y resta en tu ficha: armadura que estorba, carga, concentración, taras, kits, drogas, artes marciales, odio loco y ayudantes.
- **Ataques:** alcance medido en el mapa, apuntar, ráfagas, Tormenta de balas, dos por una, barrido, zurriagazo, acción combinada y el ataque extra de Maestría o Precisión con el arma que toca.
- **Defensa** desde la misma tarjeta, con el sacrificio de la siguiente acción. Después, daño, blindaje A, M o X, munición especial, cobertura, resistencias, absorción y campo de fuerza.
- **Explosiones y chorrazos:** desvío, y búsqueda en el mapa de a quién pilla.
- **Competiciones** a dos o más bandas: el rival pulsa **Oponerse**.

![Diálogos](docs/capturas/dialogos.jpg)

## En cada turno

Iniciativa por Reflejos, con los narizones por delante en los empates. Al empezar el turno el sistema tira para aguantar machacado, quema, desangra, descuenta los asaltos de chaladura y avisa a quien le toca. El rastreador tiene botones para emboscar y para aguantar la iniciativa.

También van solos: machacado, inconsciente, muerto o en coma según las pupas; canguelo y sus cuatro estados; concentración; furia berserker; curas y primeros auxilios; caídas, fuego, asfixia, clima, toxinas y explosivos; potra temporal de Tácticas; subidas con peequis.

## Panel del Animador y tienda

![Panel y tienda](docs/capturas/panel.jpg)

Estado del grupo, chequeos pedidos a la mesa, maneras de palmarla, fin de escena, de sesión y de aventura, reparto de peequis y tablas. Los jugadores compran desde su ficha y la tienda descuenta los MegaDicks.

## Compendios

8 arquetipos, 24 superpoderes, 24 coñas, 12 taras, 24 armas, 6 armaduras, munición, equipo, 6 vehículos, los personajillos del capítulo 10 y de las aventuras, Dr. Locualo como narizón de ejemplo, tablas y una pantalla del Animador. Los textos son resúmenes propios y cada entrada indica su página.

## Reglas opcionales del manual, en los ajustes

Qué pasa sin la habilidad necesaria (perriflauter, sensata o joperra), los tres modos de muerte, críticos y pifias, Heridas tochas, Desangrarse, potra por Talentos, pasta inicial fija y distancia John Woo.

## Cómo resuelve el sistema lo que el manual deja abierto

- **Sigilo** depende de Agallas (lista, hoja y pág. 19), aunque la pág. 42 diga Reflejos. **Talento**, de Carisma (hoja), aunque la 43 diga Percepción. **Cabriolas** es innata y Manitas no (págs. 19 y 38).
- **Potencia mejorada** suma 1 dado (pág. 63), no 2 (pág. 46).
- **Superpoder de Armadura y armadura puesta** se suman.
- **Granadas:** cuentan como arma moderna.
- **Vehículos:** solo el coche estándar tiene protección y pupas (pág. 103). En el resto las pone el Animador.
- **Accidentes con horquilla de dados:** los escribe el Animador.
- **Personajillos:** se respetan sus valores impresos aunque no cuadren, como las 40 pupas de Belit. El arquetipo «Autor» de Nando Dixkontrol no existe y queda como texto. Al campo de fuerza de Merrin le falta el valor y usa sus Neuronas. Las garras del macute degenerado no tienen daño propio y usan Músculos.
- **Potra temporal de Tácticas:** un punto por narizón y asalto, y se pierde al acabar el combate.

## Traducir

Todo el texto del sistema está en `lang/es.json`. Para traducirlo, copia ese archivo como `lang/xx.json` (con el código del idioma), traduce los textos sin tocar las claves ni lo que va entre llaves, como `{nombre}`, y añádelo a `languages` en `system.json`. Los pasos y detalles están en la [wiki](https://github.com/elfonochasis/foundryvtt_fanhunter/wiki/Traducir). Las traducciones son bienvenidas como *pull request*.

## Soporte y otros sistemas

En **Configurar ajustes → Fanhunter → Soporte y otros sistemas**, o en la sección **Soporte y comunidad** de la barra lateral:

- **Informar de un error:** abre una [incidencia en GitHub](https://github.com/elfonochasis/foundryvtt_fanhunter/issues) o un correo con el diagnóstico ya relleno.
- **Más sistemas y módulos:** el catálogo del [recopilatorio](https://github.com/elfonochasis/recopilatorio_foundryvtt).

## Desarrollo

```
npm install
npm run check   # rutas, plantillas, iconos y acciones
npm test        # reglas, partida, fichas y compendios
node tools/trampas.mjs   # fallos conocidos de Foundry
npm run packs   # compila contenido/ en packs/ para usarlo en local
```

## Licencia y créditos

Código bajo licencia MIT. *Fanhunter: el juego de rol epicodecadente* © 2020 Jose María Ricart, Cels Piñol y Devir Iberia. Sistema no oficial, sin relación con ellos. Detalles en [`LICENSE.txt`](LICENSE.txt) y [`assets/CREDITOS.md`](assets/CREDITOS.md).
