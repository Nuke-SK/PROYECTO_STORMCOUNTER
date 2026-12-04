/**
 * ============================================================================
 * CONTROLADOR DE INTERFAZ Y FLUJO FUNCIONAL
 * Función principal de vista: render(estado)
 * ============================================================================
 */

// Estado volátil en memoria RAM del navegador (sin localStorage ni cookies)
let estadoEnMemoria = null;

/**
 * 6. render(estado)
 * Actualiza todos los paneles de la interfaz en función del estado calculado:
 * depuración, descriptivas, partición 80/20, modelo, R², proyecciones, anomalías y gráfico.
 *
 * @param {object|null} estado
 */
function render(estado) {
  const seccionDepuracion = document.getElementById("seccion-depuracion");
  const badgeDepuracion = document.getElementById("badge-depuracion");
  const contenidoDepuracion = document.getElementById("contenido-depuracion");
  const panelResultados = document.getElementById("panel-resultados");

  if (!estado) {
    seccionDepuracion.classList.add("hidden");
    panelResultados.classList.add("hidden");
    return;
  }

  seccionDepuracion.classList.remove("hidden");

  const { depuracion } = estado;
  const nValidos = depuracion.validos.length;
  const nDescartados = depuracion.descartados.length;

  badgeDepuracion.textContent = `${nValidos} válidos · ${nDescartados} descartados`;
  badgeDepuracion.className = `badge ${nValidos >= 8 ? "badge-high" : "badge-low"}`;

  let htmlDepuracion = `
    <p>
      Se procesaron <strong>${nValidos + nDescartados}</strong> registros de entrada:
      <strong>${nValidos}</strong> superaron la validación numérica (<code>Number()</code> y <code>Number.isFinite()</code>)
      y <strong>${nDescartados}</strong> fueron descartados.
    </p>
  `;

  if (nDescartados > 0) {
    const itemsDescarte = depuracion.descartados
      .map((d) => `<li>Línea ${d.linea} (<code>${escaparHTML(d.contenido)}</code>): <strong>${escaparHTML(d.motivo)}</strong></li>`)
      .join("");
    htmlDepuracion += `
      <div class="alert alert-warning">
        <strong>Detalle de registros descartados (${nDescartados}):</strong>
        <ul class="discard-list">${itemsDescarte}</ul>
      </div>
    `;
  }

  // Exigir mínimo de 8 registros válidos
  if (nValidos < 8) {
    htmlDepuracion += `
      <div class="alert alert-danger">
        <strong>⚠️ Advertencia de muestra insuficiente (n = ${nValidos} &lt; 8):</strong>
        "Un modelo con alta exactitud en pocos datos no es creíble". Se requieren al menos <strong>8 registros válidos</strong> para ejecutar la partición 80/20 y proyectar la factura con respaldo estadístico.
      </div>
    `;
    contenidoDepuracion.innerHTML = htmlDepuracion;
    panelResultados.classList.add("hidden");
    return;
  }

  contenidoDepuracion.innerHTML = htmlDepuracion;
  panelResultados.classList.remove("hidden");

  // 4. Estadística Descriptiva
  const { descriptivas } = estado;
  document.getElementById("grid-descriptiva").innerHTML = `
    <div class="stat-box">
      <div class="stat-label">Media (ss.mean)</div>
      <div class="metric-value">${formatoNumero.format(descriptivas.media)} <small>kWh</small></div>
      <div class="metric-sub">Promedio mensual</div>
    </div>
    <div class="stat-box">
      <div class="stat-label">Mediana (ss.median)</div>
      <div class="metric-value">${formatoNumero.format(descriptivas.mediana)} <small>kWh</small></div>
      <div class="metric-sub">Valor central robusto</div>
    </div>
    <div class="stat-box">
      <div class="stat-label">Desv. Estándar (σ)</div>
      <div class="metric-value">${formatoNumero.format(descriptivas.desviacionEstandar)} <small>kWh</small></div>
      <div class="metric-sub">Dispersión (ss.standardDeviation)</div>
    </div>
    <div class="stat-box">
      <div class="stat-label">Mínimo (ss.min)</div>
      <div class="metric-value">${formatoNumero.format(descriptivas.minimo)} <small>kWh</small></div>
      <div class="metric-sub">Menor consumo registrado</div>
    </div>
    <div class="stat-box">
      <div class="stat-label">Máximo (ss.max)</div>
      <div class="metric-value">${formatoNumero.format(descriptivas.maximo)} <small>kWh</small></div>
      <div class="metric-sub">Mayor consumo registrado</div>
    </div>
    <div class="stat-box">
      <div class="stat-label">Percentil 90 (P90)</div>
      <div class="metric-value">${formatoNumero.format(descriptivas.percentil90)} <small>kWh</small></div>
      <div class="metric-sub">Umbral superior (ss.quantile 0.9)</div>
    </div>
  `;

  // 5 y 6. Partición 80/20 y Regresión Lineal
  const { particion, modelo } = estado;
  document.getElementById("contenido-particion-modelo").innerHTML = `
    <div class="grid-3" style="margin-bottom: 0.9rem;">
      <div class="stat-box">
        <div class="stat-label">Muestra Total (n)</div>
        <div class="metric-value">${particion.nTotal}</div>
        <div class="metric-sub">Semilla: ${particion.semilla}</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">Entrenamiento (80%)</div>
        <div class="metric-value" style="color: var(--emerald-600);">${particion.nEntrenamiento}</div>
        <div class="metric-sub">Ajuste de la recta</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">Prueba (20%)</div>
        <div class="metric-value" style="color: var(--blue-600);">${particion.nPrueba}</div>
        <div class="metric-sub">Validación R²</div>
      </div>
    </div>
    <div class="grid-2" style="gap: 0.85rem;">
      <div class="stat-box">
        <div class="stat-label">Pendiente (m)</div>
        <div class="metric-value">${modelo.pendiente >= 0 ? "+" : ""}${modelo.pendiente.toFixed(3)}</div>
        <div class="metric-sub">Variación media de kWh por mes</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">Intercepto (b)</div>
        <div class="metric-value">${modelo.intercepto.toFixed(2)}</div>
        <div class="metric-sub">Consumo base estimado en x = 0</div>
      </div>
    </div>
    <div class="equation-banner">
      <span>Ecuación del modelo:</span>
      <strong>${modelo.ecuacion}</strong>
    </div>
  `;

  // 7. Calidad del Ajuste (R² sobre el 20% de prueba)
  const { evaluacion } = estado;
  const semaforoEl = document.getElementById("semaforo-r2");
  semaforoEl.className = `badge ${evaluacion.claseBadge}`;
  semaforoEl.textContent = evaluacion.nivel;

  document.getElementById("contenido-calidad").innerHTML = `
    <div class="stat-box" style="margin-bottom: 0.9rem;">
      <div class="stat-label">Coeficiente de Determinación (ss.rSquared en 20% prueba)</div>
      <div class="metric-value" style="font-size: 2rem;">R² = ${evaluacion.r2.toFixed(4)}</div>
      <div class="metric-sub">Semáforo: ≥ 0.85 Alta fiabilidad · 0.60–0.85 Media · &lt; 0.60 Baja: no confiar</div>
    </div>
    <div class="alert ${
      evaluacion.claseBadge === "badge-high"
        ? "alert-info"
        : evaluacion.claseBadge === "badge-medium"
        ? "alert-warning"
        : "alert-danger"
    }">
      <strong>Interpretación estadística:</strong> ${evaluacion.recomendacion}
    </div>
  `;

  // 8. Proyección de Consumo (kWh) y Factura en COP
  const { proyeccion } = estado;
  document.getElementById("grid-proyeccion").innerHTML = `
    <div class="stat-box" style="border-left: 4px solid var(--emerald-600);">
      <div class="stat-label">Cierre Estimado Mes Actual</div>
      <div class="metric-value">${formatoNumero.format(proyeccion.kwhCierreActual)} <small>kWh</small></div>
      <div class="metric-value" style="color: var(--emerald-700); font-size: 1.3rem;">
        ${formatoCOP.format(proyeccion.costoCierreActual)}
      </div>
      <div class="metric-sub">${proyeccion.notaCierreActual}</div>
    </div>
    <div class="stat-box" style="border-left: 4px solid var(--amber-600);">
      <div class="stat-label">Proyección Próximo Mes (x = ${proyeccion.indiceProximoMes})</div>
      <div class="metric-value">${formatoNumero.format(proyeccion.kwhProximoMes)} <small>kWh</small></div>
      <div class="metric-value" style="color: var(--amber-600); font-size: 1.3rem;">
        ${formatoCOP.format(proyeccion.costoProximoMes)}
      </div>
      <div class="metric-sub">Calculado con <code>ss.linearRegressionLine</code></div>
    </div>
    <div class="stat-box">
      <div class="stat-label">Tarifa Aplicada</div>
      <div class="metric-value">${formatoCOP.format(proyeccion.tarifaCOP)} <small>/ kWh</small></div>
      <div class="metric-sub">Diferencia próximo mes vs media: ${formatoCOP.format((proyeccion.kwhProximoMes - descriptivas.media) * proyeccion.tarifaCOP)}</div>
    </div>
  `;

  // 9. Anomalías (ss.zScore)
  const { detalleAnomalias, anomalias } = estado;
  const resumenAnomaliasEl = document.getElementById("resumen-anomalias");
  const bannerAnomaliasEl = document.getElementById("alerta-anomalias-banner");

  if (anomalias.length > 0) {
    resumenAnomaliasEl.className = "badge badge-low";
    resumenAnomaliasEl.textContent = `${anomalias.length} anomalía(s) detectada(s)`;
    const mesesAtipicos = anomalias.map((a) => `${a.mes} (${a.kwh} kWh, z = ${a.z.toFixed(2)})`).join(", ");
    bannerAnomaliasEl.innerHTML = `
      <div class="alert alert-danger" style="margin-bottom: 0.85rem;">
        <strong>🚨 Alerta de consumo atípico en: ${escaparHTML(mesesAtipicos)}.</strong><br />
        Supera las 2 desviaciones estándar (<code>|z| &gt; 2</code>): <strong>posible fuga, daño o cobro atípico</strong> (por ejemplo, aislamiento defectuoso en la red interna, electrodoméstico con falla de termostato o lectura estimada errónea en factura).
      </div>
    `;
  } else {
    resumenAnomaliasEl.className = "badge badge-high";
    resumenAnomaliasEl.textContent = "0 anomalías (|z| ≤ 2)";
    bannerAnomaliasEl.innerHTML = `
      <div class="alert alert-info" style="margin-bottom: 0.85rem;">
        No se detectaron meses con <code>|z| &gt; 2</code>. Todos los registros se encuentran dentro del rango normal de variación histórica.
      </div>
    `;
  }

  const tbody = document.getElementById("tabla-anomalias-body");
  tbody.innerHTML = detalleAnomalias
    .map(
      (d) => `
      <tr class="${d.esAnomalia ? "anomaly-row" : ""}">
        <td><strong>${d.x}</strong></td>
        <td>${escaparHTML(d.mes)}</td>
        <td><span class="badge ${d.conjunto.startsWith("Prueba") ? "badge-blue" : "badge-high"}">${d.conjunto}</span></td>
        <td><strong>${formatoNumero.format(d.kwh)} kWh</strong></td>
        <td>${formatoNumero.format(d.estimado)} kWh</td>
        <td><code>${d.z >= 0 ? "+" : ""}${d.z.toFixed(2)}</code></td>
        <td>
          <span class="badge ${d.esAnomalia ? "badge-low" : "badge-high"}">
            ${d.diagnostico}
          </span>
        </td>
      </tr>
    `
    )
    .join("");

  // 10. Dibujar el gráfico nativo en el <canvas>
  dibujarGraficoCanvas(estado);
}

/**
 * Ejecuta en orden todos los pasos estadísticos a partir de las entradas actuales
 */
function ejecutarFlujoCompleto() {
  const checkConsentimiento = document.getElementById("check-consentimiento");
  if (!checkConsentimiento.checked) return;

  const textoCrudo = document.getElementById("input-datos").value;
  const tarifaInput = Number(document.getElementById("input-tarifa").value);
  const tarifaCOP = Number.isFinite(tarifaInput) && tarifaInput > 0 ? tarifaInput : 920;
  const semillaInput = Number(document.getElementById("input-semilla").value);
  const semilla = Number.isFinite(semillaInput) ? semillaInput : 1581;
  const lecturaParcial = document.getElementById("input-lectura-parcial").value;
  const diasTranscurridos = document.getElementById("input-dias-transcurridos").value;

  const depuracion = limpiar(textoCrudo);

  if (depuracion.validos.length < 8) {
    estadoEnMemoria = { depuracion };
    render(estadoEnMemoria);
    return;
  }

  const descriptivas = calcularDescriptivas(depuracion.validos);
  const particion = particionar(depuracion.validos, semilla);
  const modelo = ajustar(particion.entrenamiento);
  const evaluacion = evaluar(particion.prueba, modelo.predecir);
  const proyeccion = calcularProyecciones(
    depuracion.validos,
    modelo,
    tarifaCOP,
    lecturaParcial,
    diasTranscurridos
  );
  const resultadoAnomalias = detectarAnomalias(
    depuracion.validos,
    descriptivas,
    modelo.predecir,
    particion.conjuntoPorIndice
  );

  estadoEnMemoria = {
    depuracion,
    descriptivas,
    particion,
    modelo,
    evaluacion,
    proyeccion,
    detalleAnomalias: resultadoAnomalias.detalle,
    anomalias: resultadoAnomalias.anomalias
  };

  render(estadoEnMemoria);
}

/**
 * Limpia el estado en memoria RAM y reinicia todos los campos y gráficos
 */
function borrarDatosMemoria() {
  estadoEnMemoria = null;
  puntosInteractivosCanvas = [];
  document.getElementById("input-datos").value = "";
  document.getElementById("input-archivo").value = "";
  document.getElementById("input-lectura-parcial").value = "";
  document.getElementById("input-dias-transcurridos").value = "";

  const canvas = document.getElementById("lienzo-grafico");
  if (canvas) {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  render(null);
}

// Inicialización de eventos del DOM
document.addEventListener("DOMContentLoaded", () => {
  const checkConsentimiento = document.getElementById("check-consentimiento");
  const controlesDependientes = [
    document.getElementById("input-datos"),
    document.getElementById("input-archivo"),
    document.getElementById("input-tarifa"),
    document.getElementById("input-semilla"),
    document.getElementById("input-lectura-parcial"),
    document.getElementById("input-dias-transcurridos"),
    document.getElementById("btn-ejemplo"),
    document.getElementById("btn-procesar"),
    document.getElementById("btn-borrar")
  ];

  checkConsentimiento.addEventListener("change", (e) => {
    const autorizado = e.target.checked;
    controlesDependientes.forEach((ctrl) => {
      ctrl.disabled = !autorizado;
    });
    if (!autorizado) {
      borrarDatosMemoria();
    }
  });

  document.getElementById("btn-ejemplo").addEventListener("click", () => {
    document.getElementById("input-datos").value = DATOS_EJEMPLO_CSV;
    ejecutarFlujoCompleto();
  });

  document.getElementById("btn-procesar").addEventListener("click", () => {
    ejecutarFlujoCompleto();
  });

  document.getElementById("input-archivo").addEventListener("change", (e) => {
    const archivo = e.target.files && e.target.files[0];
    if (!archivo) return;

    const lector = new FileReader();
    lector.onload = (evento) => {
      document.getElementById("input-datos").value = String(evento.target.result || "");
      ejecutarFlujoCompleto();
    };
    lector.readAsText(archivo, "UTF-8");
  });

  ["input-tarifa", "input-semilla", "input-lectura-parcial", "input-dias-transcurridos"].forEach((id) => {
    document.getElementById(id).addEventListener("input", () => {
      if (estadoEnMemoria && document.getElementById("input-datos").value.trim()) {
        ejecutarFlujoCompleto();
      }
    });
  });

  document.getElementById("btn-borrar").addEventListener("click", () => {
    borrarDatosMemoria();
  });

  inicializarInteraccionCanvas();

  window.addEventListener("resize", () => {
    if (estadoEnMemoria && estadoEnMemoria.depuracion && estadoEnMemoria.depuracion.validos.length >= 8) {
      dibujarGraficoCanvas(estadoEnMemoria);
    }
  });
});

