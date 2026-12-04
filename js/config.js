/**
 * ============================================================================
 * CONFIGURACIÓN, DATOS DE EJEMPLO Y GENERADOR PSEUDOALEATORIO (PRNG)
 * ============================================================================
 */

// Serie de ejemplo realista de un hogar colombiano (incluye tendencia lineal,
// un mes atípico en diciembre con |z| > 2 y dos registros defectuosos para depuración)
const DATOS_EJEMPLO_CSV = [
  "mes,kWh",
  "2024-11,168",
  "2024-12,172",
  "2025-01,176",
  "2025-02,error_lectura",
  "2025-03,181",
  "2025-04,185",
  "2025-05,189",
  "2025-06,194",
  "2025-07,",
  "2025-08,198",
  "2025-09,203",
  "2025-10,207",
  "2025-11,212",
  "2025-12,298",
  "2026-01,221",
  "2026-02,225",
  "2026-03,230",
  "2026-04,234"
].join("\n");

// Formateador monetario en Pesos Colombianos (COP)
const formatoCOP = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0
});

// Formateador numérico estándar en español de Colombia
const formatoNumero = new Intl.NumberFormat("es-CO", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 2
});

/**
 * Generador pseudoaleatorio determinista de 32 bits (mulberry32).
 * Permite que ss.shuffle produzca exactamente la misma partición 80/20
 * en cualquier navegador siempre que se utilice la misma semilla.
 *
 * @param {number} semilla - Número entero para inicializar el generador
 * @returns {function(): number} Función generadora de números en [0, 1)
 */
function mulberry32(semilla) {
  let a = semilla >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Escapa caracteres especiales HTML para evitar inyección al renderizar texto del usuario
 * @param {string} texto
 * @returns {string}
 */
function escaparHTML(texto) {
  return String(texto)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

