# Diseño

**El objeto:** la hoja oficial de Fanhunter impresa como una página de tebeo a cuatro tintas, que además funciona.

## Principios

- Manda la hoja del manual: mismo orden (nombre, regla especial, parada, potra, pupas, atributos en 4 × 2, armas, superpoderes, coñas, taras, panoja) y mismos marcos rojos.
- **La portada es la viñeta grande.** Ahí se gasta el atrevimiento: ciudad, trama, retrato torcido y rótulo. Debajo, todo recto y legible.
- Una sola página con desplazamiento vertical. El índice se queda arriba y lleva a cada sección.
- Jugar y editar son dos modos. Al jugar no hay casillas vacías ni papeleras.
- El estado nunca depende solo del color: la barra de pupas lleva rayas en negativo y una palabra al lado, lo gastado se tacha y la potra se cuenta en cifra y en tréboles.
- Todo dato es HTML. Las imágenes no llevan texto ni valores.

## Color

| Nombre | Valor | Uso |
|---|---|---|
| tinta | `#161616` | Contornos, cajas de cifras, texto |
| papel | `#fffdf4`, hacia `#f9d98a` en los bordes | Fondo, amarillento como el manual |
| rojo | `#d42a20` | Titulares, marcos, pupas, acción principal |
| cian | `#62cdd0` | Atributos, cabeceras de tarjeta, cajas de texto |
| amarillo | `#ffd23f` | Parada, reglas especiales, avisos |
| verde y naranja | `#2f7d3a`, `#f28c33` | Potra y coñas; taras y efectos |

## Tipografía

- **Goldman** oblicua: titulares y nombres, como los rótulos cuadrados del manual.
- **Bangers:** cifras grandes, gritos y botones de pegar. Solo mayúsculas y nunca en frases.
- **Saira Semi Condensed:** todo lo demás, a 15 o 16 px. Nada por debajo de 13.
- **Comic Neue** cursiva: estados y trasfondo, la voz del bocadillo.

## Con las ilustraciones del manual

Al importar el PDF, `body.fh-con-arte` cambia la ciudad por Barnacity, el rótulo por el logotipo, los iconos de personajillos y arquetipos por sus dibujos, y añade una viñeta al pie. La composición no cambia.

## Revisar

`node tools/capturas.mjs` pinta las plantillas reales a varios tamaños y avisa del texto cortado.
