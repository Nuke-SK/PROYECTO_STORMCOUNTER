/**
 * ============================================================================
 * VISUALIZACIÓN NATIVA EN <CANVAS>
 * Dibuja puntos reales (Entrenamiento 80% / Prueba 20%), recta de regresión,
 * punto de proyección para el próximo mes y anomalías (|z| > 2) resaltadas.
 * Incluye soporte para pantallas High-DPI y tooltip interactivo.
 * ============================================================================
 */

// Almacena las coordenadas proyectadas en pantalla para el tooltip interactivo
let puntosInteractivosCanvas = [];

/**
 * Dibuja el gráfico estadístico completo en el elemento <canvas id="lienzo-grafico">
 * @param {object} estado - Objeto con detalleAnomalias, modelo y proyeccion
 */
function dibujarGraficoCanvas(estado) {
  const canvas = document.getElementById("lienzo-grafico");
  if (!canvas || !estado) return;
  const ctx = canvas.getContext("2d");

  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  const width = rect.width || 800;
  const height = rect.height || 370;

  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.scale(dpr, dpr);

  ctx.clearRect(0, 0, width, height);
  puntosInteractivosCanvas = [];

  const { detalleAnomalias, modelo, proyeccion, descriptivas } = estado;
  const n = detalleAnomalias.length;
  const maxX = proyeccion.indiceProximoMes;

  const todosY = detalleAnomalias.map((d) => d.kwh).concat([
    proyeccion.kwhProximoMes,
    modelo.predecir(1),
    modelo.predecir(maxX)
  ]);
  const minVal = Math.min(...todosY);
  const maxVal = Math.max(...todosY);
  const margenY = Math.max(15, (maxVal - minVal) * 0.18);
  const minY = Math.max(0, Math.floor((minVal - margenY) / 10) * 10);
  const maxY = Math.ceil((maxVal + margenY) / 10) * 10;

  const pad = { top: 30, right: 38, bottom: 52, left: 64 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const posX = (x) => pad.left + ((x - 1) / Math.max(1, maxX - 1)) * plotW;
  const posY = (y) => pad.top + plotH - ((y - minY) / Math.max(1, maxY - minY)) * plotH;

  // 0. Banda sombreada de normalidad (±2σ respecto a la media) si cabe en el rango
  if (descriptivas && descriptivas.desviacionEstandar > 0) {
    const limSup = Math.min(maxY, descriptivas.media + 2 * descriptivas.desviacionEstandar);
    const limInf = Math.max(minY, descriptivas.media - 2 * descriptivas.desviacionEstandar);
    const yTopBanda = posY(limSup);
    const yBotBanda = posY(limInf);

    ctx.fillStyle = "rgba(5, 150, 105, 0.045)";
    ctx.fillRect(pad.left, yTopBanda, plotW, Math.max(0, yBotBanda - yTopBanda));
  }

  // 1. Cuadrícula horizontal y etiquetas del eje Y (kWh)
  const pasosY = 5;
  ctx.font = "12px 'DM Sans', sans-serif";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";

  for (let i = 0; i <= pasosY; i++) {
    const valorY = minY + ((maxY - minY) / pasosY) * i;
    const yPx = posY(valorY);

    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.left, yPx);
    ctx.lineTo(width - pad.right, yPx);
    ctx.stroke();

    ctx.fillStyle = "#64748b";
    ctx.fillText(`${Math.round(valorY)} kWh`, pad.left - 8, yPx);
  }

  // 2. Etiquetas del eje X (Meses)
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  const pasoEtiquetaX = n > 14 ? 2 : 1;

  detalleAnomalias.forEach((d, idx) => {
    if (idx % pasoEtiquetaX === 0 || idx === n - 1) {
      const xPx = posX(d.x);
      ctx.fillStyle = "#64748b";
      ctx.fillText(d.mes, xPx, pad.top + plotH + 10);
    }
  });

  // Etiqueta X para la proyección (Próximo mes)
  const xProyPx = posX(proyeccion.indiceProximoMes);
  ctx.fillStyle = "#b45309";
  ctx.font = "bold 12px 'DM Sans', sans-serif";
  ctx.fillText("Proy.", xProyPx, pad.top + plotH + 10);

  // 3. Recta de regresión lineal (desde x = 1 hasta x = n + 1)
  const yInicio = Math.max(minY, modelo.predecir(1));
  const yFin = Math.max(minY, modelo.predecir(maxX));

  ctx.save();
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 2.25;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(posX(1), posY(yInicio));
  ctx.lineTo(posX(maxX), posY(yFin));
  ctx.stroke();
  ctx.restore();

  // 4. Línea conectora suave de la serie histórica real
  ctx.strokeStyle = "rgba(5, 150, 105, 0.28)";
  ctx.lineWidth = 1.75;
  ctx.beginPath();
  detalleAnomalias.forEach((d, idx) => {
    const px = posX(d.x);
    const py = posY(d.kwh);
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();

  // 5. Puntos reales y resaltado de anomalías (|z| > 2)
  detalleAnomalias.forEach((d) => {
    const px = posX(d.x);
    const py = posY(d.kwh);

    if (d.esAnomalia) {
      ctx.save();
      ctx.fillStyle = "rgba(220, 38, 38, 0.18)";
      ctx.beginPath();
      ctx.arc(px, py, 13, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, 9, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "#991b1b";
      ctx.font = "bold 11px 'Space Grotesk', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`¡Anomalía! (${d.kwh} kWh)`, px, py - 18);
      ctx.restore();
    }

    ctx.beginPath();
    ctx.arc(px, py, 5.5, 0, Math.PI * 2);
    if (d.esAnomalia) {
      ctx.fillStyle = "#dc2626";
    } else if (d.conjunto.startsWith("Prueba")) {
      ctx.fillStyle = "#2563eb";
    } else {
      ctx.fillStyle = "#059669";
    }
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();

    puntosInteractivosCanvas.push({
      px,
      py,
      titulo: `Mes ${d.x}: ${d.mes}`,
      subtitulo: d.conjunto,
      kwh: `${formatoNumero.format(d.kwh)} kWh`,
      costo: formatoCOP.format(d.kwh * proyeccion.tarifaCOP),
      extra: `Estimado: ${formatoNumero.format(d.estimado)} kWh | z = ${d.z >= 0 ? "+" : ""}${d.z.toFixed(2)}`,
      alerta: d.esAnomalia ? "⚠️ Posible fuga, daño o cobro atípico" : ""
    });
  });

  // 6. Punto de proyección (Próximo mes x = n + 1)
  const pyProy = posY(proyeccion.kwhProximoMes);
  ctx.save();
  ctx.fillStyle = "#d97706";
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(xProyPx, pyProy, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#92400e";
  ctx.font = "bold 12px 'Space Grotesk', sans-serif";
  ctx.textAlign = "right";
  ctx.fillText(
    `${formatoNumero.format(proyeccion.kwhProximoMes)} kWh`,
    xProyPx - 10,
    pyProy - 10
  );
  ctx.restore();

  puntosInteractivosCanvas.push({
    px: xProyPx,
    py: pyProy,
    titulo: `Proyección Próximo Mes (x = ${proyeccion.indiceProximoMes})`,
    subtitulo: "Pronóstico por regresión lineal",
    kwh: `${formatoNumero.format(proyeccion.kwhProximoMes)} kWh`,
    costo: formatoCOP.format(proyeccion.costoProximoMes),
    extra: `Tarifa: ${formatoCOP.format(proyeccion.tarifaCOP)}/kWh`,
    alerta: ""
  });
}

/**
 * Inicializa el detector de movimiento del mouse sobre el <canvas> para mostrar detalles
 */
function inicializarInteraccionCanvas() {
  const canvas = document.getElementById("lienzo-grafico");
  const tooltip = document.getElementById("tooltip-grafico");
  if (!canvas || !tooltip) return;

  canvas.addEventListener("mousemove", (e) => {
    if (!puntosInteractivosCanvas.length) {
      tooltip.classList.add("hidden");
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    let cercano = null;
    let minDist = 18;

    puntosInteractivosCanvas.forEach((p) => {
      const dist = Math.hypot(mx - p.px, my - p.py);
      if (dist < minDist) {
        minDist = dist;
        cercano = p;
      }
    });

    if (!cercano) {
      tooltip.classList.add("hidden");
      return;
    }

    tooltip.innerHTML = `
      <div style="font-weight:700; color:#6ee7b7;">${escaparHTML(cercano.titulo)}</div>
      <div style="font-size:0.76rem; color:#cbd5e1; margin-bottom:0.25rem;">${escaparHTML(cercano.subtitulo)}</div>
      <div><strong>Consumo:</strong> ${escaparHTML(cercano.kwh)} (${escaparHTML(cercano.costo)})</div>
      <div style="font-size:0.78rem; color:#e2e8f0;">${escaparHTML(cercano.extra)}</div>
      ${cercano.alerta ? `<div style="color:#fca5a5; font-weight:700; margin-top:0.2rem;">${escaparHTML(cercano.alerta)}</div>` : ""}
    `;
    tooltip.classList.remove("hidden");

    const leftPos = Math.min(rect.width - 210, Math.max(10, cercano.px + 14));
    const topPos = Math.max(10, cercano.py - 28);
    tooltip.style.left = `${leftPos}px`;
    tooltip.style.top = `${topPos}px`;
  });

  canvas.addEventListener("mouseleave", () => {
    tooltip.classList.add("hidden");
  });
}

