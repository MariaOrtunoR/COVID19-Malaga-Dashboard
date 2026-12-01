# Evolución COVID-19 en Málaga

Proyecto de análisis y visualización de la evolución epidemiológica de la COVID-19 en la provincia de Málaga.

El repositorio recoge el desarrollo de un dashboard interactivo originalmente creado en R mediante Shiny y su posterior actualización a una interfaz web desarrollada con HTML, CSS y JavaScript.

---

# 1. Proyecto original (2021)

## Contexto y objetivo

Este proyecto tiene como objetivo analizar y visualizar la evolución de la COVID-19 en la provincia de Málaga, ofreciendo una visión global de la situación epidemiológica y de su evolución a lo largo del tiempo.

Para ello, se recopilan datos publicados por la **Junta de Andalucía**, que permiten estudiar diferentes aspectos de la pandemia, como la incidencia de la enfermedad, la situación hospitalaria, la evolución por municipios y distritos y el avance de la vacunación.

El propósito es transformar los datos disponibles en información visual e interactiva que facilite su consulta, análisis y comprensión.

## Desarrollo

El proyecto se desarrolla utilizando **R** y la librería **Shiny**, que permite construir aplicaciones web interactivas desde el propio entorno de R.

El dashboard integra diferentes indicadores, gráficos y herramientas de visualización para explorar la evolución epidemiológica desde distintas perspectivas:

- Evolución general de la pandemia.
- Situación hospitalaria.
- Distribución y evolución de los casos por municipios.
- Análisis territorial por distritos.
- Evolución de la vacunación.

El desarrollo incluye la recopilación y preparación de los datos, su tratamiento y transformación, el cálculo de indicadores y la construcción de las visualizaciones.

**Tecnologías utilizadas:**

- R
- Shiny
- Librerías de análisis y visualización de datos de R.

## Datos

La fuente principal de información es el portal de datos de la **Junta de Andalucía**, a partir de los datos epidemiológicos publicados durante la pandemia.

Los datos y archivos utilizados en el proyecto se encuentran en el directorio `data/`, junto con los scripts R empleados para su procesamiento.

---

# 2. Actualización del proyecto (2026)

Cinco años después de su desarrollo original, se retoma el proyecto para renovar la interfaz del dashboard y facilitar el acceso a la información histórica.

En esta nueva etapa se rehace la capa de visualización mediante tecnologías web, trasladando las funcionalidades del dashboard original a una aplicación independiente de R y Shiny.

El desarrollo se centra exclusivamente en la interfaz del dashboard. El código original en R, los datos y los archivos de configuración de Shiny se conservan sin modificaciones.

## Nueva interfaz web

La nueva aplicación se encuentra en el directorio `web/` y está desarrollada con **HTML, CSS y JavaScript**.

Permite consultar los datos históricos directamente desde el navegador, sin necesidad de instalar R ni ejecutar una aplicación Shiny.

La navegación se organiza en las siguientes secciones:

- **Resumen:** visión general de la evolución epidemiológica.
- **Hospitales:** seguimiento de los indicadores hospitalarios.
- **Municipios:** análisis de la evolución a nivel municipal.
- **Distritos:** consulta de la información por distritos.
- **Vacunas:** seguimiento de la evolución de la vacunación.

La aplicación utiliza archivos JSON con los datos históricos exportados y archivos GeoJSON con las geometrías municipales.

## Tecnologías utilizadas

- HTML
- CSS
- JavaScript
- JSON
- GeoJSON
- Python (preparación y exportación de datos).

## Ejecutar la aplicación

Para visualizar la nueva versión, es necesario iniciar un servidor HTTP local desde la raíz del proyecto:

```powershell
python -m http.server 8000 --directory web
```

A continuación, abrir en el navegador:

[http://localhost:8000](http://localhost:8000)

Se requiere un servidor HTTP local porque la aplicación carga los datos mediante `fetch`. Abrir directamente `web/index.html` puede impedir estas peticiones.

## Datos históricos

La nueva interfaz trabaja con los datos históricos del proyecto original, sin incorporar nuevas actualizaciones epidemiológicas.

La información disponible termina el **13 de agosto de 2021**, mientras que la serie hospitalaria alcanza el **14 de agosto de 2021**.

Los datos originales se mantienen en `data/` sin modificaciones. Las exportaciones necesarias para la aplicación web se encuentran en `web/data/`.

### Regenerar los datos de la aplicación web

Si se necesita regenerar los archivos que consume la nueva interfaz, se pueden ejecutar los siguientes comandos desde la raíz del repositorio:

```powershell
python -m pip install -r scripts/requirements.txt
python scripts/export_web_data.py
```

Este proceso genera o actualiza exclusivamente los archivos de `web/data/`.

---

# 3. Estructura del repositorio

El repositorio conserva los archivos correspondientes a las dos etapas del proyecto:

- **Proyecto original (2021):** dashboard desarrollado en R y Shiny, scripts de procesamiento y fuentes de datos.
- **Actualización (2026):** nueva interfaz web, archivos de datos exportados y herramientas para su generación.

El punto de entrada principal del dashboard original es `prueba-kpi.R`

# Evolución COVID-19 en Málaga

Este repositorio conserva el dashboard histórico sobre la evolución de la
COVID-19 en Málaga y su nueva interfaz web estática.

> **Datos históricos:** la información disponible termina el 13 de agosto de
> 2021; la serie hospitalaria alcanza el 14 de agosto de 2021. Este proyecto no
> vuelve a actualizar los datos epidemiológicos.

## Dashboard web

La nueva interfaz está en `web/` y utiliza HTML, CSS y JavaScript. No necesita
R, Shiny ni un backend para ejecutarse: carga datos históricos exportados en
JSON y las geometrías municipales en GeoJSON. La navegación incluye Resumen,
Hospitales, Municipios, Distritos y Vacunas; las secciones restantes se
incorporan de forma incremental.

Para abrirla localmente desde la raíz del proyecto:

```powershell
python -m http.server 8000 --directory web
```

Después, abre [http://localhost:8000](http://localhost:8000) en el navegador.

Se requiere un servidor HTTP local porque el navegador carga los datos mediante
`fetch`; abrir `web/index.html` directamente puede impedir esas peticiones.

### Validación

- Las cinco secciones y todas sus pestañas se contrastaron con los datos,
  fórmulas y textos del dashboard R.
- La suite de datos cubre filtros, agregaciones, umbrales, series históricas y
  exportaciones: `node --test tests/*.test.mjs`.
- La auditoría Lighthouse alcanza 1.0 en accesibilidad, buenas prácticas y SEO
  en las cinco secciones principales.
- El diseño se comprobó a 1440, 768 y 390 píxeles de ancho, sin desbordamiento
  de página en ninguna sección o pestaña.
- Los scripts R, las fuentes CSV/XLS/XLSX y la configuración Shiny permanecen
  sin cambios.

### Regenerar los datos web

Los datos originales se mantienen en `data/` sin modificaciones. Si se necesita
regenerar las exportaciones UTF-8 que consume la web, instala sus dependencias y
ejecuta:

```powershell
python -m pip install -r scripts/requirements.txt
python scripts/export_web_data.py
```

Este proceso solo crea o actualiza los archivos de `web/data/`.

## Dashboard R original

El dashboard Shiny y los scripts R siguen intactos para preservar el trabajo
histórico y servir de referencia de paridad durante la migración. Su punto de
entrada principal es `prueba-kpi.R`.
