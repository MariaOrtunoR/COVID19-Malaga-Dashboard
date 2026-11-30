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

Después, abre <http://localhost:8000> en el navegador.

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
