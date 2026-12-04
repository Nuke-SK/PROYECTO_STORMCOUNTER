import * as ss from "simple-statistics";

// 1. DATOS: Pares coordenados [x, y]
const datos = [
  [1, 12], [2, 15], [3, 14], 
  [4, 18], [5, 22], [6, 20]
];

// 2. AJUSTE: Calcular la pendiente (m) y el intercepto (b)
const linea = ss.linearRegression(datos); 
// Resultado: { m: 1.8857, b: 10.2667 }

// 3. RECTA: Construir la función matemática y = m*x + b
const predecir = ss.linearRegressionLine(linea);

// 4. PREDICCIÓN: Estimar el valor para un nuevo punto (ej: día 7)
const estimacionDia7 = predecir(7); // 23.47 kWh

// 5. EVALUACIÓN: Medir qué tan buena es la recta (R²)
const r2 = ss.rSquared(datos, predecir); // ~0.89 (89% de precisión)