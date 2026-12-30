/** Nombre de archivo de un objeto: «Cañón loco (gordo)» → canon-loco-gordo. */
export const slug = n => n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
