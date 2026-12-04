/**
 * ============================================================================
 * MOTOR ESTADÍSTICO — PREDICTOR DE GASTO ELÉCTRICO
 * Funciones principales:
 * limpiar(), particionar(), ajustar(), evaluar(), detectarAnomalias()
 * ============================================================================
 */

/**
 * 1. limpiar(textoCrudo)
 * Depura el texto de entrada (CSV "mes,kWh" o JSON), descartando nulos, textos
 * y valores NaN o infinitos mediante Number() y Number.isFinite().
 *
 * @param {string} textoCrudo - Contenido pegado o leído con FileReader
 * @returns {{ validos: Array<{x: number, mes: string, kwh: number}>, descartados: Array<{linea: number, contenido: string, motivo: string}> }}
 */
function limpiar(textoCrudo) {
  const validos = [];
  const descartados = [];

  if (!textoCrudo || typeof textoCrudo !== "string" || !textoCrudo.trim()) {
    return { validos, descartados };
  }

  const textoLimpio = textoCrudo.trim();
  let filasCrudas = [];

  // Soportar tanto formato JSON como texto CSV separado por líneas
  if (textoLimpio.startsWith("[") || textoLimpio.startsWith("{")) {
    try {
      const parseado = JSON.parse(textoLimpio);
      const lista = Array.isArray(parseado) ? parseado : (parseado.datos || []);
      filasCrudas = lista.map((item, idx) => ({
        linea: idx + 1,
        mes: item && item.mes !== undefined ? String(item.mes).trim() : "",
        valorCrudo: item && (item.kwh ?? item.kWh ?? item.consumo ?? item.valor)
      }));
    } catch (err) {
      descartados.push({
        linea: 1,
        contenido: "Archivo JSON",
        motivo: "Estructura JSON inválida o corrupta"
      });
      return { validos, descartados };
    }
  } else {
    const lineas = textoLimpio.split(/\r?\n/);
    lineas.forEach((lineaTexto, i) => {
      const recorte = lineaTexto.trim();
      if (!recorte) return;

      // Omitir encabezado si la primera fila contiene nombres de columna ("mes,kWh")
      if (i === 0 && /mes/i.test(recorte) && /kwh|consumo|valor/i.test(recorte)) {
        return;
      }

      const partes = recorte.split(/[;,|\t]/);
      if (partes.length < 2) {
        descartados.push({
          linea: i + 1,
          contenido: recorte,
          motivo: "Fila incompleta (falta separador coma entre mes y kWh)"
        });
        return;
      }

      filasCrudas.push({
        linea: i + 1,
        mes: partes[0].trim(),
        valorCrudo: partes[1].trim()
      });
    });
  }

  // Validación estricta con Number() y Number.isFinite()
  filasCrudas.forEach((item) => {
    if (!item.mes) {
      descartados.push({
        linea: item.linea,
        contenido: `${item.mes},${item.valorCrudo}`,
        motivo: "Etiqueta de mes vacía o nula"
      });
      return;
    }

    if (item.valorCrudo === null || item.valorCrudo === undefined || String(item.valorCrudo).trim() === "") {
      descartados.push({
        linea: item.linea,
        contenido: `${item.mes}, (vacío)`,
        motivo: "Valor de consumo nulo o vacío"
      });
      return;
    }

    const textoNumero = String(item.valorCrudo).trim().replace(",", ".");
    const numero = Number(textoNumero);

    if (!Number.isFinite(numero)) {
      descartados.push({
        linea: item.linea,
        contenido: `${item.mes}, "${item.valorCrudo}"`,
        motivo: "Texto no numérico, NaN o infinito"
      });
      return;
    }

    if (numero <= 0) {
      descartados.push({
        linea: item.linea,
        contenido: `${item.mes}, ${numero}`,
        motivo: "Consumo menor o igual a cero (no válido para facturación activa)"
      });
      return;
    }

    validos.push({
      x: validos.length + 1, // Índice cronológico del mes (1..n)
      mes: item.mes,
      kwh: numero
    });
  });

  return { validos, descartados };
}

/**
 * Calcula las estadísticas descriptivas requeridas con simple-statistics:
 * media, mediana, desviación estándar, mínimo, máximo y percentil 90.
 *
 * @param {Array<{x: number, mes: string, kwh: number}>} registrosValidos
 */
function calcularDescriptivas(registrosValidos) {
  const valores = registrosValidos.map((r) => r.kwh);
  return {
    media: ss.mean(valores),
    mediana: ss.median(valores),
    desviacionEstandar: ss.standardDeviation(valores),
    minimo: ss.min(valores),
    maximo: ss.max(valores),
    percentil90: ss.quantile(valores, 0.9)
  };
}

/**
 * 2. particionar(registrosValidos, semilla)
 * Baraja los datos con ss.shuffle y el generador reproducible mulberry32,
 * separando el 80% para entrenamiento y el 20% para prueba.
 *
 * @param {Array<{x: number, mes: string, kwh: number}>} registrosValidos
 * @param {number} semilla
 */
function particionar(registrosValidos, semilla) {
  const semillaEntera = Number.isFinite(Number(semilla)) ? Number(semilla) : 1581;
  const generador = mulberry32(semillaEntera);
  const barajados = ss.shuffle(registrosValidos, generador);

  // Garantizar al menos 2 observaciones en el conjunto de prueba cuando n >= 8
  const nTotal = barajados.length;
  const nPrueba = Math.max(2, Math.round(nTotal * 0.2));
  const nEntrenamiento = nTotal - nPrueba;

  const entrenamiento = barajados.slice(0, nEntrenamiento).sort((a, b) => a.x - b.x);
  const prueba = barajados.slice(nEntrenamiento).sort((a, b) => a.x - b.x);

  const conjuntoPorIndice = new Map();
  entrenamiento.forEach((r) => conjuntoPorIndice.set(r.x, "Entrenamiento (80%)"));
  prueba.forEach((r) => conjuntoPorIndice.set(r.x, "Prueba (20%)"));

  return {
    semilla: semillaEntera,
    nTotal,
    nEntrenamiento,
    nPrueba,
    entrenamiento,
    prueba,
    conjuntoPorIndice
  };
}

/**
 * 3. ajustar(entrenamiento)
 * Ejecuta ss.linearRegression sobre el 80% de entrenamiento (x = índice del mes, y = kWh)
 * y genera la función predictora con ss.linearRegressionLine.
 *
 * @param {Array<{x: number, mes: string, kwh: number}>} entrenamiento
 */
function ajustar(entrenamiento) {
  const paresEntrenamiento = entrenamiento.map((r) => [r.x, r.kwh]);
  const parametros = ss.linearRegression(paresEntrenamiento); // { m, b }
  const predecir = ss.linearRegressionLine(parametros);

  const signo = parametros.b >= 0 ? "+" : "-";
  const ecuacion = `ŷ = ${parametros.m.toFixed(3)}·x ${signo} ${Math.abs(parametros.b).toFixed(2)}`;

  return {
    pendiente: parametros.m,
    intercepto: parametros.b,
    ecuacion,
    predecir
  };
}

/**
 * 4. evaluar(prueba, funcionPredecir)
 * Calcula el coeficiente de determinación R² con ss.rSquared sobre el 20% de prueba
 * y devuelve el semáforo de fiabilidad (>= 0.85 Alta, 0.60-0.85 Media, < 0.60 Baja).
 *
 * @param {Array<{x: number, mes: string, kwh: number}>} prueba
 * @param {function(number): number} funcionPredecir
 */
function evaluar(prueba, funcionPredecir) {
  const paresPrueba = prueba.map((r) => [r.x, r.kwh]);
  const r2Crudo = ss.rSquared(paresPrueba, funcionPredecir);
  const r2 = Number.isFinite(r2Crudo) ? r2Crudo : 0;

  let nivel = "";
  let claseBadge = "";
  let recomendacion = "";

  if (r2 >= 0.85) {
    nivel = "Alta fiabilidad";
    claseBadge = "badge-high";
    recomendacion = "El modelo lineal explica sólidamente la variación en el conjunto de prueba (R² ≥ 0.85). Proyección apta para presupuesto mensual.";
  } else if (r2 >= 0.60) {
    nivel = "Media";
    claseBadge = "badge-medium";
    recomendacion = "Ajuste moderado (0.60 ≤ R² < 0.85). Existen fluctuaciones moderadas entre meses; usa la proyección con un margen de reserva.";
  } else {
    nivel = "Baja: no confiar";
    claseBadge = "badge-low";
    recomendacion = "El comportamiento histórico presenta alta volatilidad o no linealidad (R² < 0.60). No confíes únicamente en la recta para proyectar tu factura.";
  }

  return { r2, nivel, claseBadge, recomendacion };
}

/**
 * Calcula los kWh y costos en COP para el cierre del mes actual y para el próximo mes.
 */
function calcularProyecciones(registrosValidos, modelo, tarifaCOP, lecturaParcial, diasTranscurridos) {
  const n = registrosValidos.length;
  const indiceProximoMes = n + 1;
  const kwhProximoMes = Math.max(0, modelo.predecir(indiceProximoMes));

  let kwhCierreActual = Math.max(0, modelo.predecir(n));
  let notaCierreActual = `Estimado por tendencia lineal al cierre del periodo actual (x = ${n})`;

  const parcialNum = Number(lecturaParcial);
  const diasNum = Number(diasTranscurridos);
  if (
    lecturaParcial !== "" &&
    diasTranscurridos !== "" &&
    Number.isFinite(parcialNum) &&
    parcialNum > 0 &&
    Number.isFinite(diasNum) &&
    diasNum >= 1 &&
    diasNum <= 30
  ) {
    const proyeccionRitmoDiario = (parcialNum / diasNum) * 30;
    kwhCierreActual = (proyeccionRitmoDiario + kwhProximoMes) / 2;
    notaCierreActual = `Ponderado con lectura parcial (${parcialNum} kWh en ${diasNum} días) y tendencia`;
  }

  return {
    indiceProximoMes,
    kwhCierreActual,
    costoCierreActual: kwhCierreActual * tarifaCOP,
    notaCierreActual,
    kwhProximoMes,
    costoProximoMes: kwhProximoMes * tarifaCOP,
    tarifaCOP
  };
}

/**
 * 5. detectarAnomalias(registrosValidos, estadisticas, funcionPredecir, conjuntoPorIndice)
 * Calcula ss.zScore por registro y marca con alerta los valores con |z| > 2,
 * explicando "posible fuga, daño o cobro atípico".
 */
function detectarAnomalias(registrosValidos, estadisticas, funcionPredecir, conjuntoPorIndice) {
  const { media, desviacionEstandar } = estadisticas;
  const detalle = registrosValidos.map((r) => {
    const z = desviacionEstandar > 0
      ? ss.zScore(r.kwh, media, desviacionEstandar)
      : 0;
    const esAnomalia = Math.abs(z) > 2;
    const estimado = Math.max(0, funcionPredecir(r.x));

    return {
      ...r,
      conjunto: conjuntoPorIndice.get(r.x) || "Entrenamiento (80%)",
      estimado,
      z,
      esAnomalia,
      diagnostico: esAnomalia
        ? "⚠️ Alerta (|z| > 2): posible fuga, daño o cobro atípico"
        : "Normal (dentro de ±2σ)"
    };
  });

  const anomalias = detalle.filter((d) => d.esAnomalia);
  return { detalle, anomalias };
}

