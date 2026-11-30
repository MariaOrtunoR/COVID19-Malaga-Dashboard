"""Export the historical sources required by the static COVID dashboard.

The original files remain the source of truth. This script only creates
UTF-8 JSON copies for use in a browser, which cannot reliably consume the
legacy encodings in the source CSV and GeoJSON files.
"""

import csv
import json
from datetime import datetime
from pathlib import Path

import openpyxl
import xlrd


ROOT = Path(__file__).resolve().parents[1]
SOURCE_DATA = ROOT / "data"
OUTPUT_DATA = ROOT / "web" / "data"

PIRAMIDE_AGE_ORDER = (
    "De 0 a 4 años",
    "De 5 a 9 años",
    "De 10 a 14 años",
    "De 15 a 19 años",
    "De 20 a 24 años",
    "De 25 a 29 años",
    "De 30 a 34 años",
    "De 35 a 39 años",
    "De 40 a 44 años",
    "De 45 a 49 años",
    "De 50 a 54 años",
    "De 55 a 59 años",
    "De 60 a 64 años",
    "De 65 a 69 años",
    "De 70 a 74 años",
    "De 75 a 79 años",
    "De 80 a 84 años",
    "De 85 a 89 años",
    "De 90 a 94 años",
    "De 95 a 99 años",
    "De 100 y más años",
)

INCIDENCE_AGE_GROUPS = (
    "De 0 a 9 años",
    "De 10 a 19 años",
    "De 20 a 29 años",
    "De 30 a 39 años",
    "De 40 a 49 años",
    "De 50 a 59 años",
    "De 60 a 69 años",
    "De 70 a 79 años",
    "De 80 y más años",
)

SUMMARY_FIELDS = (
    "territorio",
    "fecha",
    "distrito",
    "tasa_PDIA_14_dias",
    "tasa_PDIA_7_dias",
    "poblacion",
    "ocupacion_hospitalizados",
    "ocupacion_UCI",
    "casos_nuevos",
    "fallecidos_nuevos",
    "activos",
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
CORRECTED_SERIES_FIELDS = (
    "fecha",
    "Confirmados_PDIA",
    "Fallecidos",
)
MONTHLY_DEATH_FIELDS = (
    "sum_fallecidos",
    "order",
    "Year_Month",
)
HOSPITAL_FIELDS = (
    "fecha",
    "total",
    "UCI",
    "hospitalizados",
    "ocupacion_hospitalizados",
    "ocupacion_UCI",
    "semanal",
    "ocupacion_hospitalizados_anterior",
    "ocupacion_UCI_anterior",
)
VACCINATION_FIELDS = (
    "fecha",
    "total",
    "una_dosis",
    "dos_dosis",
    "poblacion",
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


def read_age_distribution():
    workbook = openpyxl.load_workbook(
        SOURCE_DATA / "piramide_edad.xlsx", data_only=True
    )
    sheet = workbook["Datos"]
    headers = [cell.value for cell in next(sheet.iter_rows(max_row=1))]
    indexes = {header: headers.index(header) for header in (
        "Edad",
        "casos",
        "hosp",
        "uci",
        "fall",
        "porc_casos",
        "porc_hosp",
        "porc_uci",
        "porc_fall",
    )}
    rows_by_age = {}

    for row in sheet.iter_rows(min_row=2, values_only=True):
        edad = row[indexes["Edad"]]
        if not edad:
            continue

        rows_by_age[edad] = {
            "edad": edad,
            "casos": row[indexes["casos"]],
            "hospitalizados": row[indexes["hosp"]],
            "uci": row[indexes["uci"]],
            "fallecidos": row[indexes["fall"]],
            "porcentaje_casos": row[indexes["porc_casos"]],
            "porcentaje_hospitalizados": row[indexes["porc_hosp"]],
            "porcentaje_uci": row[indexes["porc_uci"]],
            "porcentaje_fallecidos": row[indexes["porc_fall"]],
        }

    return [rows_by_age[edad] for edad in PIRAMIDE_AGE_ORDER]


def read_age_incidence(name, sheet_name):
    workbook = xlrd.open_workbook(SOURCE_DATA / name)
    sheet = workbook.sheet_by_name(sheet_name)
    headers = [str(value).strip() for value in sheet.row_values(0)]
    indexes = [headers.index(group) for group in INCIDENCE_AGE_GROUPS]
    rows = []

    for row_index in range(1, sheet.nrows):
        values = sheet.row_values(row_index)
        if not values[0]:
            continue

        rows.append({
            "fecha": datetime.strptime(values[0].strip(), "%d/%m/%Y").date().isoformat(),
            "valores": [float(values[index]) for index in indexes],
        })

    return rows


def read_corrected_series():
    rows = read_csv("serie_actualizada.csv", CORRECTED_SERIES_FIELDS)
    monthly_rows = read_csv("tablet_pivot.csv", MONTHLY_DEATH_FIELDS)

    return {
        "positivos": [
            {"fecha": row["fecha"], "valor": row["Confirmados_PDIA"]}
            for row in rows
        ],
        "fallecidos": [
            {"fecha": row["fecha"], "valor": row["Fallecidos"]}
            for row in rows
        ],
        "fallecidos_mes": [
            {
                "orden": int(row["order"]),
                "etiqueta": row["Year_Month"],
                "total": row["sum_fallecidos"],
            }
            for row in monthly_rows
            if row["order"] is not None
        ],
    }


def read_hospitals():
    rows = read_csv("hospitales.csv", HOSPITAL_FIELDS)

    return [
        {
            "fecha": row["fecha"],
            "total": row["total"],
            "uci": row["UCI"],
            "hospitalizados": row["hospitalizados"],
            "ocupacion_hospitalizados": row["ocupacion_hospitalizados"],
            "ocupacion_uci": row["ocupacion_UCI"],
            "semanal": row["semanal"],
            "ocupacion_hospitalizados_anterior": row["ocupacion_hospitalizados_anterior"],
            "ocupacion_uci_anterior": row["ocupacion_UCI_anterior"],
        }
        for row in rows
    ]


def read_vaccinations(name):
    return read_csv(name, VACCINATION_FIELDS)


def read_vaccination_ages():
    workbook = openpyxl.load_workbook(
        SOURCE_DATA / "vacunas_edad.xlsx", data_only=True
    )
    sheet = workbook["Hoja3"]
    headers = [cell.value for cell in next(sheet.iter_rows(max_row=1))]
    indexes = {
        header: headers.index(header) for header in (
            "fecha",
            "edades",
            "una_dosis",
            "dos_dosis",
            "poblacion",
            "% una dosis",
            "% dos dosis",
        )
    }
    rows = []

    for row in sheet.iter_rows(min_row=2, values_only=True):
        fecha = row[indexes["fecha"]]
        edades = row[indexes["edades"]]
        if not fecha or not edades:
            continue

        rows.append({
            "fecha": fecha.strftime("%Y-%m-%d"),
            "edades": edades,
            "una_dosis": row[indexes["una_dosis"]],
            "dos_dosis": row[indexes["dos_dosis"]],
            "poblacion": row[indexes["poblacion"]],
            "porcentaje_una_dosis": row[indexes["% una dosis"]],
            "porcentaje_dos_dosis": row[indexes["% dos dosis"]],
        })

    return rows


def export():
    OUTPUT_DATA.mkdir(parents=True, exist_ok=True)

    summary_rows = read_csv("datos.csv", SUMMARY_FIELDS)
    senior_rows = read_csv("datos_mayores.csv", SENIOR_FIELDS)
    evolution_rows = read_csv("evolucion.csv", EVOLUTION_FIELDS)
    age_rows = read_age_distribution()
    age_incidence_andalucia = read_age_incidence("IMPACTO_EDADES.xls", "Hoja3")
    age_incidence_malaga = read_age_incidence(
        "IMPACTO_EDADES_MALAGA.xls", "Hoja2"
    )
    corrected_series = read_corrected_series()
    hospital_rows = read_hospitals()
    vaccination_rows = read_vaccinations("vacunas.csv")
    vaccination_malaga_rows = read_vaccinations("vacunas_malaga.csv")
    vaccination_age_rows = read_vaccination_ages()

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
                "tramos_edad": {
                    "distribucion": age_rows,
                    "incidencia": {
                        "grupos": list(INCIDENCE_AGE_GROUPS),
                        "andalucia": age_incidence_andalucia,
                        "malaga": age_incidence_malaga,
                    },
                },
                "serie_corregida": corrected_series,
                "hospitales": hospital_rows,
                "vacunas": vaccination_rows,
                "vacunas_malaga": vaccination_malaga_rows,
                "vacunas_edad": vaccination_age_rows,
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
