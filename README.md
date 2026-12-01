# COVID-19 Málaga · Dashboard histórico

> Dashboard para consultar la evolución histórica de la COVID-19 en la provincia de Málaga: incidencia municipal, ocupación hospitalaria, municipios, distritos y vacunación.

**[Ver demo](https://mariaortunor.github.io/COVID19-Malaga-Dashboard/)**

![Vista general del dashboard](docs/images/dashboard-resumen.jpg)

## Sobre el proyecto

Este proyecto nace en **2021**, durante la pandemia, con un dashboard desarrollado en **R y Shiny** para seguir la evolución de la COVID-19 en la provincia de Málaga a partir de datos públicos de la Junta de Andalucía y del Ministerio de Sanidad.

El objetivo era transformar informes epidemiológicos dispersos en una herramienta visual que permitiera consultar la incidencia, la situación hospitalaria, la evolución territorial y el avance de la vacunación desde un único lugar.

En **2026** se retoma el proyecto para migrar la capa de visualización a una **web estática** en HTML, CSS y JavaScript. La nueva aplicación conserva el análisis, la estructura y los criterios visuales del dashboard original, pero elimina la dependencia de R y Shiny en tiempo de ejecución.

> **Datos históricos:** la información termina el **13 de agosto de 2021**; la serie hospitalaria alcanza el **14 de agosto de 2021**. El proyecto no se actualiza con datos posteriores.

## Objetivos

- Reconstruir el análisis histórico del dashboard original en una aplicación accesible desde cualquier navegador.
- Mantener la paridad con los datos, cálculos, umbrales, etiquetas y fuentes de referencia de R.
- Facilitar la consulta mediante navegación por secciones, filtros, gráficos interactivos y tablas.
- Garantizar un diseño adaptable a escritorio, tableta y móvil.
- Conservar intactos los scripts R, los datos originales y la configuración Shiny como fuente histórica.
- Documentar y validar el resultado con pruebas de datos, revisión de accesibilidad y comprobaciones responsive.

## Solución desarrollada

### Etapa original · Dashboard R/Shiny (2021)

El dashboard original se construyó en R con Shiny y librerías de análisis y visualización como `ggplot2`, `dplyr`, `readxl`, `formattable` y `geojsonio`.

Incluye la preparación de los datos, el cálculo de indicadores epidemiológicos y hospitalarios, la construcción de gráficos y mapas, y la publicación de tablas interactivas. Esta etapa se conserva en el repositorio como referencia funcional y documental.

### Actualización · Web estática (2026)

La nueva interfaz vive en `web/` y está desarrollada sin frameworks de JavaScript. Los datos históricos se exportan a JSON y las geometrías municipales se sirven en GeoJSON.

La arquitectura es completamente estática:

- **HTML y CSS** para estructura, componentes y diseño responsive.
- **JavaScript** para carga de datos, estado, filtros, cálculos y renderizado.
- **SVG generado desde JavaScript** para los gráficos.
- **Python** para convertir las fuentes históricas a exportaciones UTF-8 consumibles por el navegador.
- **GitHub Actions y GitHub Pages** para publicar la aplicación.

La migración se validó contra el dashboard R y sus fórmulas para conservar los resultados y el significado de los umbrales epidemiológicos.

## Funcionalidades

- **Resumen**
  - Incidencia I: mapas municipales de incidencia a 14 y 7 días, filtros por fecha y distrito, y tabla resumen.
  - Incidencia II: evolución del porcentaje de municipios por encima de 250 casos y sin casos, además de un ranking de municipios por incidencia.
  - Tramos de edad: distribuciones y evolución de incidencia por grupos de edad en Andalucía y Málaga.
  - Serie corregida: positivos, fallecidos y fallecidos acumulados por meses.

- **Hospitales**
  - Ocupación hospitalaria, UCI, ingresos y variación semanal.
  - Tabla histórica con búsqueda, ordenación, paginación y desplazamiento.

- **Municipios**
  - Selector de municipio, distrito o provincia.
  - Situación actual, casos, fallecidos, activos e incidencia a 14 días.

- **Distritos**
  - Tabla de situación y mapa de calor municipal.
  - Evolución de la incidencia general y en mayores de 65 años.

- **Vacunas**
  - Cobertura de Málaga y Andalucía.
  - Evolución de una dosis y pauta completa.
  - Vacunación por edades en Andalucía.
  - Tablas históricas interactivas.

La interfaz incorpora tooltips al pasar el cursor por los gráficos, estados de foco para navegación por teclado y un diseño adaptable sin ocultar análisis en pantallas pequeñas.

## Tecnologías utilizadas

| Tecnología | Utilización |
|---|---|
| R | Desarrollo original del dashboard y análisis de datos |
| Shiny | Interfaz interactiva de la versión original |
| ggplot2, dplyr, readxl, formattable, geojsonio | Visualización, transformación y tratamiento de datos en R |
| HTML | Estructura de la aplicación web |
| CSS | Diseño responsive, componentes visuales y accesibilidad |
| JavaScript | Carga de datos, filtros, cálculos, estado y gráficos SVG |
| JSON | Exportaciones web de los datos históricos |
| GeoJSON | Geometrías municipales de la provincia de Málaga |
| Python | Generación de las exportaciones UTF-8 |
| Node.js | Pruebas automatizadas de la capa de datos |
| GitHub Actions | Despliegue automático en GitHub Pages |
| Cloudflare Web Analytics | Medición de audiencia sin cookies ni datos personales |

## Datos y fuentes

Los datos proceden de los informes públicos utilizados por el dashboard original:

- **Junta de Andalucía**: Informe COVID-19 y Comunicado COVID.
- **Ministerio de Sanidad**: datos de vacunación por edades.

El periodo histórico cubre desde el inicio de las series disponibles, en **2020**, hasta la última actualización de **agosto de 2021**. Las distintas fuentes no terminan exactamente el mismo día: la serie hospitalaria alcanza el 14 de agosto de 2021 y el resto de series principales finalizan el 13 de agosto.

Los archivos originales se conservan en `data/`:

- CSV para las series epidemiológicas, hospitalarias y de vacunación.
- XLS/XLSX para las distribuciones por edad y vacunación.
- GeoJSON para las geometrías municipales.

El script `scripts/export_web_data.py` lee estas fuentes, corrige codificaciones heredadas y genera las exportaciones UTF-8 de `web/data/`. Los archivos originales no se modifican.

**Limitaciones de los datos:** son datos históricos congelados, no una fuente de consulta actual. Algunas series presentan fechas finales distintas y los registros pueden reflejar retrasos propios de la notificación epidemiológica.

## Estructura del repositorio

```text
COVID19-Malaga-Dashboard/
├── data/                         # Fuentes históricas CSV/XLS/XLSX
├── docs/
│   └── images/                   # Capturas para la documentación
├── scripts/
│   ├── export_web_data.py        # Exportación de datos para la web
│   └── requirements.txt          # Dependencias de exportación
├── tests/                        # Pruebas de la capa de datos
├── web/
│   ├── assets/                   # CSS, JavaScript y favicon
│   ├── data/                     # JSON y GeoJSON exportados
│   └── index.html                # Aplicación web
├── .github/workflows/deploy.yml  # Despliegue en GitHub Pages
├── prueba-kpi.R                  # Dashboard R/Shiny original
├── municipios_malaga.geojson     # Geometría municipal original
├── COVID-19.Rproj                # Proyecto R
├── LICENSE                       # Licencia MIT del código
└── README.md
```

## Ejecución local

### Requisitos

- Python 3.10 o superior para servir la web y regenerar datos.
- Node.js 22 o superior para ejecutar las pruebas.
- R y RStudio solo si se quiere ejecutar el dashboard original.

### Abrir la aplicación web

Desde la raíz del repositorio:

```powershell
python -m http.server 8000 --directory web
```

Después, abrir [http://localhost:8000](http://localhost:8000).

Es necesario usar un servidor HTTP porque la aplicación carga los datos mediante `fetch`. Abrir `web/index.html` directamente puede impedir esas peticiones.

### Regenerar los datos web

```powershell
python -m pip install -r scripts/requirements.txt
python scripts/export_web_data.py
```

El proceso solo crea o actualiza los archivos de `web/data/`.

### Ejecutar las pruebas

```powershell
node --test tests/*.test.mjs
```

### Dashboard R original

El dashboard original se conserva sin modificaciones. Para ejecutarlo, abrir `COVID-19.Rproj` en RStudio y ejecutar `prueba-kpi.R`.

## Validación y calidad

- **35 pruebas automatizadas** de la capa de datos, filtros, agregaciones, umbrales, series históricas, exportaciones y estructura del sitio.
- Contraste de cálculos y resultados con las fórmulas del dashboard R.
- **Lighthouse 1.0** en accesibilidad, buenas prácticas y SEO en las cinco secciones principales.
- Comprobaciones responsive en **1440, 768 y 390 píxeles** sin desbordamiento de página.
- Navegación por teclado, foco visible, etiquetas accesibles y tooltips interactivos.
- **Analítica sin cookies** mediante Cloudflare Web Analytics, con política de privacidad publicada.
- Scripts R, fuentes CSV/XLS/XLSX, GeoJSON y configuración Shiny sin modificaciones.

## Limitaciones y posibles mejoras

- Los datos no se actualizan desde 2021; el proyecto tiene valor histórico, no epidemiológico actual.
- La regeneración de datos es un proceso manual mediante el script de exportación.
- Algunas fuentes originales mantienen formatos heredados y fechas finales diferentes.
- El dashboard R original conserva sus dependencias históricas y no se ha containerizado.
- Como mejoras futuras se podrían añadir pruebas automáticas y auditorías de accesibilidad en CI, exportación de gráficos o tablas, y una página de metodología y trazabilidad de datos.

## Licencia

Este proyecto está publicado bajo la licencia MIT.

Copyright (c) 2026 MariaOrtunoR.

El texto completo está en [LICENSE](LICENSE).

> **Sobre los datos:** la licencia MIT cubre **únicamente el código** (HTML, CSS, JavaScript, Python y R). Los datos epidemiológicos, hospitalarios y de vacunación proceden de la Junta de Andalucía y del Ministerio de Sanidad, y las geometrías municipales de sus fuentes originales; su reutilización se rige por las condiciones de dichos organismos, no por esta licencia.

---

*Proyecto desarrollado por **MariaOrtunoR** como parte de mi portfolio de Data Analytics & Business Intelligence.*
