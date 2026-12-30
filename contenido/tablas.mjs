const fila = (a, b, t) => ({ rango: [a, b], texto: t });
export const TABLAS = [
  { name: "Disparos desviados", pag: 91, formula: "1d6", descripcion: "Cada desvío es de 2d metros.", filas: [fila(1, 1, "El disparo se queda corto."), fila(2, 3, "Se desvía a la derecha."), fila(4, 5, "Se desvía a la izquierda."), fila(6, 6, "Se pasa de largo.")] },
  { name: "Superpoder cloaquero", pag: 208, formula: "1d6", descripcion: "Uno por mutazoide; dos si es el líder.", filas: ["Armadura", "Autonomía (respirar bajo el agua)", "Multiformidad", "Regeneración", "Toque venenoso", "Trepar muros"].map((t, i) => fila(i + 1, i + 1, t)) },
  { name: "Encuentros cloaqueros", pag: 223, formula: "2d6", descripcion: "Una tirada por cada media hora en las alcantarillas (Narizona Baby).", filas: [
    fila(2, 4, "El guía se pierde con el mapa: una hora más para cruzar las alcantarillas."),
    fila(5, 5, "Unos roleros en vivo. Si caen bien, enseñan un atajo: media hora menos. La próxima vez que salga un 5 cuenta como un 7."),
    fila(6, 6, "Patrulla de la División Undercity: 2 fanhunters por NJ, que abren fuego."), fila(7, 7, "Todo bien."),
    fila(8, 8, "Comando de mutazoides: 1 por NJ, hostiles o con ganas de hablar."), fila(9, 9, "Habéis entrado en la zona de caza de un macute degenerado."),
    fila(10, 10, "Zona saturada de gae: chequeo Chungo de Agallas o Paranoia para el resto de la aventura."), fila(11, 12, "Todo bien.")] }
];
