# Predictor de Gasto Eléctrico — Hogares Colombianos (MVP)

Aplicación web de estadística aplicada para auditar el historial mensual de energía (`kWh`), detectar cobros o fugas atípicas mediante puntaje estándar ($z\text{-score}$) y proyectar la factura en pesos colombianos (`COP`).

## Estructura del Proyecto

```text
PROYECTO_STORMCOUNTER/
├── index.html                                    # Interfaz principal (lista para abrir o desplegar en GitHub Pages)
├── css/
│   └── styles.css                                # Sistema de diseño (#059669, Space Grotesk + DM Sans, responsive)
├── js/
│   ├── config.js                                 # Datos de ejemplo, formateadores COP y generador PRNG mulberry32
│   ├── estadistica.js                            # limpiar(), particionar(), ajustar(), evaluar(), detectarAnomalias()
│   ├── grafico.js                                # Gráfico nativo en <canvas> con soporte High-DPI y tooltip interactivo
│   └── app.js                                    # render(), control de consentimiento (Ley 1581) y FileReader local
├── data/
│   ├── 1_pocos_datos_insuficiente.csv            # Caso n = 5 (< 8): dispara bloqueo por muestra insuficiente
│   ├── 2_pocos_datos_baja_confiabilidad.csv      # Caso n = 8 volátil: R² < 0.60 (Semáforo Rojo "Baja: no confiar")
│   ├── 3_fiabilidad_media_14_meses.csv           # Caso n = 14 moderado: R² ≈ 0.70 (Semáforo Amarillo "Media")
│   ├── 4_historial_largo_36_meses.csv            # Caso n = 36 (3 años): R² ≈ 0.95 ("Alta fiabilidad") + 2 anomalías |z| > 2
│   ├── ejemplo_hogar_colombia.csv                # Serie base de 16 meses válidos + 2 filas sucias
│   └── ejemplo_hogar_colombia.json               # Mismo escenario base en formato JSON
└── drizzle/
    └── schema.ts                                 # Esquema opcional en TypeScript (Drizzle ORM) para una eventual Fase 2
```

## Cómo ejecutar

1. Abre directamente [index.html](file:///c:/Users/Esteban/Documents/Trabajos%20Generales/Proyectos%20Universidad/PROYECTO_STORMCOUNTER/index.html) en cualquier navegador moderno (doble clic o servidor local / GitHub Pages).
2. Marca la casilla de **consentimiento previo, expreso e informado** (Ley 1581 de 2012 y Decreto 1377 de 2013).
3. Pulsa **"Cargar datos de ejemplo"** o sube cualquiera de los archivos incluidos en la carpeta `data/` desde el selector de archivos.
