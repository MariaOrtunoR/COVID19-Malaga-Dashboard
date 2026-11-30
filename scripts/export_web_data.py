"""Export the historical sources required by the static COVID dashboard.

The original files remain the source of truth. This script only creates
UTF-8 JSON copies for use in a browser, which cannot reliably consume the
legacy encodings in the source CSV and GeoJSON files.
"""

import csv
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SOURCE_DATA = ROOT / "data"
OUTPUT_DATA = ROOT / "web" / "data"

SUMMARY_FIELDS = (
    "territorio",
    "fecha",
    "distrito",
    "tasa_PDIA_14_dias",
    "tasa_PDIA_7_dias",
    "poblacion",
    "ocupacion_hospitalizados",
    "ocupacion_UCI",
)
SENIOR_FIELDS = (
    "fecha",
    "territorio",
    "tasa_PDIA_14_dias",
    "tasa_PDIA_7_dias",
)
EVOLUTION_FIELDS = (
    "fecha",
    "porcentaje_num_mun_250",
    "porcentaje_num_mun_0",
)


def repair_text(value):
    if value is None:
        return None

    try:
        return value.encode("latin-1").decode("utf-8")
    except UnicodeDecodeError:
        return value


def parse_value(value):
    value = repair_text(value)
    if value in (None, "", "NA"):
        return None

    try:
        return float(value)
    except ValueError:
        return value


def read_csv(name, fields):
    with (SOURCE_DATA / name).open(encoding="latin-1", newline="") as source:
        reader = csv.DictReader(source)
        return [
            {field: parse_value(row[field]) for field in fields}
            for row in reader
        ]


def export():
    OUTPUT_DATA.mkdir(parents=True, exist_ok=True)

    summary_rows = read_csv("datos.csv", SUMMARY_FIELDS)
    senior_rows = read_csv("datos_mayores.csv", SENIOR_FIELDS)
    evolution_rows = read_csv("evolucion.csv", EVOLUTION_FIELDS)

    geojson = json.loads(
        (ROOT / "municipios_malaga.geojson").read_text(encoding="latin-1")
    )
    for feature in geojson["features"]:
        properties = feature.get("properties", {})
        properties["NAMEUNIT"] = repair_text(properties.get("NAMEUNIT"))

    (OUTPUT_DATA / "resumen.json").write_text(
        json.dumps(
            {
                "municipios": summary_rows,
                "mayores": senior_rows,
                "evolucion": evolution_rows,
            },
            ensure_ascii=False,
            separators=(",", ":"),
        ),
        encoding="utf-8",
    )
    (OUTPUT_DATA / "municipios_malaga.geojson").write_text(
        json.dumps(geojson, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )


if __name__ == "__main__":
    export()
