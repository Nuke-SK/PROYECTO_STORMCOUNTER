/**
 * ============================================================================
 * ESQUEMA OPCIONAL CON DRIZZLE ORM (FASE 2 — PERSISTENCIA BAJO HABEAS DATA)
 * ============================================================================
 * Nota arquitectónica:
 * En el MVP actual, el procesamiento ocurre 100% en memoria volátil del navegador
 * (sin servidor, sin localStorage ni cookies) para cumplir estrictamente con las
 * restricciones del enunciado y el tratamiento transitorio bajo la Ley 1581 de 2012.
 *
 * Este esquema en TypeScript con Drizzle ORM (SQLite / LibSQL / Turso) queda listo
 * para una Fase 2 en la que el usuario autorice expresamente el almacenamiento
 * histórico de auditorías, consentimientos y anomalías.
 */

import { sqliteTable, integer, text, real } from "drizzle-orm/sqlite-core";

/**
 * Tabla 1: Registro de Consentimientos Informados (Ley 1581 de 2012 y Decreto 1377 de 2013)
 */
export const consentimientosHabeasData = sqliteTable("consentimientos_habeas_data", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  versionAviso: text("version_aviso").notNull().default("v1.0-Ley1581-Dec1377"),
  otorgado: integer("otorgado", { mode: "boolean" }).notNull(),
  fechaOtorgamiento: text("fecha_otorgamiento").notNull(),
  finalidadAutorizada: text("finalidad_autorizada")
    .notNull()
    .default("Auditoría estadística y proyección tarifaria de consumo eléctrico residencial")
});

/**
 * Tabla 2: Sesiones de Auditoría y Parámetros del Modelo Lineal
 */
export const sesionesAuditoria = sqliteTable("sesiones_auditoria", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  consentimientoId: integer("consentimiento_id")
    .notNull()
    .references(() => consentimientosHabeasData.id, { onDelete: "cascade" }),
  semillaPrng: integer("semilla_prng").notNull().default(1581),
  tarifaKwhCop: real("tarifa_kwh_cop").notNull().default(920),
  nValidos: integer("n_validos").notNull(),
  nDescartados: integer("n_descartados").notNull(),
  nEntrenamiento: integer("n_entrenamiento").notNull(),
  nPrueba: integer("n_prueba").notNull(),
  mediaKwh: real("media_kwh").notNull(),
  medianaKwh: real("mediana_kwh").notNull(),
  desviacionEstandarKwh: real("desviacion_estandar_kwh").notNull(),
  percentil90Kwh: real("percentil_90_kwh").notNull(),
  pendienteM: real("pendiente_m").notNull(),
  interceptoB: real("intercepto_b").notNull(),
  rCuadradoPrueba: real("r_cuadrado_prueba").notNull(),
  nivelFiabilidad: text("nivel_fiabilidad").notNull(), // 'Alta fiabilidad' | 'Media' | 'Baja: no confiar'
  kwhProximoMes: real("kwh_proximo_mes").notNull(),
  costoProximoMesCop: real("costo_proximo_mes_cop").notNull(),
  creadoEn: text("creado_en").notNull()
});

/**
 * Tabla 3: Registros Mensuales de Consumo y Diagnóstico de Anomalías (Z-Score)
 */
export const consumosMensuales = sqliteTable("consumos_mensuales", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  sesionId: integer("sesion_id")
    .notNull()
    .references(() => sesionesAuditoria.id, { onDelete: "cascade" }),
  indiceX: integer("indice_x").notNull(),
  periodoMes: text("periodo_mes").notNull(),
  conjuntoParticion: text("conjunto_particion").notNull(), // 'Entrenamiento (80%)' | 'Prueba (20%)'
  kwhReal: real("kwh_real").notNull(),
  kwhEstimado: real("kwh_estimado").notNull(),
  puntajeZ: real("puntaje_z").notNull(),
  esAnomalia: integer("es_anomalia", { mode: "boolean" }).notNull(),
  diagnostico: text("diagnostico").notNull()
});

