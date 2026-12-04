/**
 * ============================================================================
 * EJEMPLO DE REGRESIÓN LINEAL CON SIMPLE-STATISTICS
 * ============================================================================
 * 
 * Requisitos para ejecutar en Node.js:
 *   1. Instalar la librería:
 *        npm install simple-statistics
 *   2. Ejecutar este archivo:
 *        node ejemplo.js
 * 
 * (Nota: Requiere que package.json tenga "type": "module" o usar extensión .mjs)
 */

import * as ss from "simple-statistics";

// Datos de entrada: días y consumo en kWh
const datos = [
  { dia: 1, kwh: 12 },
  { dia: 2, kwh: 15 },
  { dia: 3, kwh: 14 },
  { dia: 4, kwh: 18 },
  { dia: 5, kwh: 22 },
  { dia: 6, kwh: 20 }
];

console.log("=================================================");
console.log("   EJEMPLO DE REGRESIÓN LINEAL (simple-statistics)");
console.log("=================================================\n");

// 1. Ingesta y depuración
const limpios = datos.filter(d => Number.isFinite(d.kwh));

console.log("1. Ingesta y depuración:");
console.log(`   Total datos limpios: ${limpios.length}`);
console.table(limpios);

// 2. Partición 80/20
const mezcla = ss.shuffle(limpios);
const corte  = Math.floor(mezcla.length * 0.8);
const train  = mezcla.slice(0, corte);
const test   = mezcla.slice(corte);

console.log("2. Partición 80/20:");
console.log(`   - Entrenamiento (Train, 80% -> ${train.length} registros):`);
train.forEach(d => console.log(`       Día ${d.dia}: ${d.kwh} kWh`));

console.log(`   - Prueba (Test, 20% -> ${test.length} registros):`);
test.forEach(d => console.log(`       Día ${d.dia}: ${d.kwh} kWh`));

// 3. Ajuste del modelo
const par = d => [d.dia, d.kwh];
const modelo = ss.linearRegression(train.map(par)); // Retorna { m: pendiente, b: intercepto }
const f = ss.linearRegressionLine(modelo);          // Retorna función f(x) = m*x + b

const signo = modelo.b >= 0 ? "+" : "-";
console.log("\n3. Ajuste del modelo:");
console.log(`   - Pendiente (m) : ${modelo.m.toFixed(4)}`);
console.log(`   - Intercepto (b): ${modelo.b.toFixed(4)}`);
console.log(`   - Ecuación      : ŷ = ${modelo.m.toFixed(4)} * x ${signo} ${Math.abs(modelo.b).toFixed(4)}`);

// 4. Evaluación
const r2 = ss.rSquared(test.map(par), f);

console.log("\n4. Evaluación con conjunto de prueba (Test):");
test.forEach(d => {
  const estimado = f(d.dia);
  const error = d.kwh - estimado;
  console.log(`   - Día ${d.dia}: Real = ${d.kwh} kWh | Estimado = ${estimado.toFixed(2)} kWh | Error = ${error.toFixed(2)} kWh`);
});

console.log(`\n   -> Coeficiente de Determinación (R²): ${Number.isFinite(r2) ? r2.toFixed(4) : "No calculable con pocos puntos"}`);

// 5. Proyección de ejemplo (Día 7)
const proximoDia = 7;
const prediccion = f(proximoDia);
console.log("\n5. Proyección para el día siguiente:");
console.log(`   - Predicción Día ${proximoDia}: ${prediccion.toFixed(2)} kWh\n`);

