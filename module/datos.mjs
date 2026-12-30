import { ATRIBUTOS, HABILIDADES, ACTIVACIONES, MEJORAS, PERIODOS, CLASES_ARMA, CATEGORIAS_ARMA, CATEGORIAS_ARMADURA, MUNICIONES, EQUIPO, ESPECIALES } from "./config.mjs";
import { pupasMax } from "./reglas.mjs";

const { NumberField, StringField, BooleanField, HTMLField, SchemaField, ArrayField } = foundry.data.fields;
const num = (initial = 0, min = 0) => new NumberField({ required: true, nullable: false, integer: true, initial, min });
const nulo = () => new NumberField({ required: true, nullable: true, integer: true, initial: null, min: 0 });
const texto = (initial = "") => new StringField({ required: true, blank: true, initial });
const html = () => new HTMLField({ required: true, blank: true, initial: "" });
const si = (initial = false) => new BooleanField({ initial });
const opcion = (o, initial) => new StringField({ required: true, blank: "" in o, initial, choices: () => Object.keys(o) });
const grupo = c => new SchemaField(c);
const cada = (claves, f) => grupo(Object.fromEntries(claves.map(k => [k, f(k)])));
const Modelo = esquema => class extends foundry.abstract.TypeDataModel { static defineSchema() { return esquema(); } };

const personaje = () => ({
  concepto: texto(), detalle: texto(), notas: html(), apuntes: html(),
  atributos: cada(Object.keys(ATRIBUTOS), () => num(1)),
  habilidades: cada(Object.keys(HABILIDADES).filter(k => !HABILIDADES[k].esp), () => num()),
  especialidades: new ArrayField(grupo({ id: texto(), hab: texto(), nombre: texto(), dados: num(), temporal: si() })),
  pupas: grupo({ value: num(10, -9999), base: nulo() }),
  potra: grupo({ value: num(), base: nulo(), temporal: num() }),
  panoja: num(), carga: texto(), fanpirismo: num(), auxilios: si(), asaltos: num(),
  punteria: grupo({ asaltos: num(), blanco: texto() }), haAtacado: si(), furiaGastada: si()
});

class Personaje extends foundry.abstract.TypeDataModel {
  prepareDerivedData() {
    const a = this.atributos, veces = k => this.parent.items.filter(i => i.system.clave === k && ["cona", "tara"].includes(i.type)).length;
    this.pupas.max = this.pupas.base ?? pupasMax(a.musculos, veces("duro-de-pelar"), veces("debilucho"));
    this.potra.max = this.potra.base ?? (this.elite ? (a.percepcion + a.agallas + a.carisma) * (veces("suerte") ? 2 : 1) : 0);
    this.parada = a.reflejos * 4;
  }
}
export class NarizonData extends Personaje {
  static defineSchema() { return { ...personaje(), jugador: texto(), creado: si(), peequis: grupo({ value: num(), total: num() }) }; }
  get elite() { return true; }
}
export class PersonajilloData extends Personaje {
  static defineSchema() { return { ...personaje(), estatus: new StringField({ required: true, initial: "mindundi", choices: ["mindundi", "elite"] }), bando: texto(), cloaquero: si(), pag: num() }; }
  get elite() { return this.estatus === "elite"; }
}
export class VehiculoData extends Modelo(() => ({
  descripcion: html(), precio: num(), velocidad: grupo({ kmh: num(), asalto: num() }), proteccion: num(), conductor: texto(),
  pupas: grupo({ value: num(0, -9999), max: num() })
})) {}
export const ACTORES = { narizon: NarizonData, personajillo: PersonajilloData, vehiculo: VehiculoData };

const comun = () => ({ clave: texto(), pag: num(), descripcion: html() });
const comprable = () => ({ precio: num(), precioTexto: texto(), disponible: si(true), cantidad: num(1) });
/** `periodo` y `usado`: cosas de una vez por sesión o por aventura. */
const uso = () => ({ periodo: opcion(PERIODOS, ""), usado: si() });
const rasgo = () => ({ ...comun(), ...uso(), detalle: texto(), pide: texto(), multiple: si(), temporal: si(), chequeo: texto(), dificultad: num(10) });

export const ITEMS = {
  arquetipo: Modelo(() => ({
    ...comun(), detalle: texto(), chequeo: texto(), regalo: texto(), total: num(14), minimo: num(10), libresPoder: num(4), maximo: num(4), puntosPoder: num(), obligatorios: new ArrayField(texto()),
    regla: grupo({ nombre: texto(), texto: html(), minutos: num(), ...uso() })
  })),
  superpoder: Modelo(() => ({
    ...comun(), detalle: texto(), pide: texto(), multiple: si(), coste: num(4), atributo: opcion(ATRIBUTOS, "hostias"), activacion: opcion(ACTIVACIONES, "activado"), dados: num(1), activo: si(),
    uso: texto(), contra: texto(), dificultad: num(10), gastados: num(), mejoras: cada(Object.keys(MEJORAS), () => si())
  })),
  cona: Modelo(rasgo), tara: Modelo(rasgo),
  arma: Modelo(() => ({
    ...comun(), ...comprable(), clase: opcion(CLASES_ARMA, "cuerpo"), categoria: opcion(CATEGORIAS_ARMA, "arcaica"), tipo: texto(), manos: num(1), rafaga: si(), equipada: si(), improvisada: si(),
    dano: grupo({ musculos: si(), dados: num(0, -9) }), alcance: new ArrayField(num(), { initial: [0, 0, 0] }), cargador: grupo({ value: num(), max: num() }), cargada: opcion(MUNICIONES, "normal"),
    especiales: cada(Object.keys(ESPECIALES), k => (ESPECIALES[k].valor ? num() : si()))
  })),
  armadura: Modelo(() => ({ ...comun(), ...comprable(), proteccion: num(8), categoria: opcion(CATEGORIAS_ARMADURA, "M"), engorro: si(), puesta: si() })),
  municion: Modelo(() => ({ ...comun(), precio: num(), arma: texto(), tipo: opcion(MUNICIONES, "normal"), unidades: num(), paquete: num() })),
  equipo: Modelo(() => ({ ...comun(), ...comprable(), categoria: opcion(EQUIPO, "vario"), pide: texto(), detalle: texto(), velocidad: grupo({ kmh: num(), asalto: num() }) })),
  /** Bonificación o penalización pasajera. `ambito`: todo, atributo:x o habilidad:x. */
  efecto: Modelo(() => ({ ...comun(), ambito: texto("todo"), dados: num(-1, -9), duracion: texto(), escena: si() }))
};
