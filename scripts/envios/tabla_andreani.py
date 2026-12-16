"""Arma la tabla de precios de Andreani desde su cotizador web publico (sin cuenta).

Uso:  python scripts/envios/tabla_andreani.py <carpeta_de_salida> <cp_origen> [otro_cp ...]

El origen se pasa a mano y la salida va a docs/privado/envios: desde donde se despacha no se
escribe en el repo, que es publico. El precio DEPENDE del origen.

Como trabaja, con HILOS consultas a la vez:
  1. Cotiza cada ciudad a 1 kg y a 5 kg. Las que dan los mismos precios son una misma zona.
  2. Cotiza todos los escalones de peso en UNA ciudad por zona.
  3. Control: vuelve a cotizar otras ciudades en otros pesos y compara con la tabla.

Si algo falla o da raro, corta: una tabla incompleta no se escribe.

Lo medido el 2026-12-12 sobre la tarifa:
  - Escalones de 1, 2, 3, 5, 10, 15, 20, 25 y 30 kg. Se cobra el mayor entre el peso real y
    el volumen en cm3 / 2857.
  - El precio incluye IVA y el seguro sobre el minimo declarable ($30.000): 1,21 % = $363.
  - 2001 g devuelve el precio de 50 kg (2005 g, no): es un error de ellos. Por eso aca se
    cotiza en kilos justos, nunca pegado al borde de arriba de un escalon.
"""
import csv
import datetime
import json
import pathlib
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor

BASE = "https://www.andreani.com/api/cotizador"
PAQUETERIA = "9c16612c-a916-48cf-9fbb-dbad2b097e9e"
BULTO = "b1a076ac-5b7b-4b16-aec1-e0b90bae7c6c"
ESCALONES_KG = (1, 2, 3, 5, 10, 15, 20, 25, 30)
FIRMA_KG = (1, 5)
# Seis alcanza para bajar de minutos a segundos sin cargarles el sitio. Si rechazan, se corta.
HILOS = 6

# Capital y ciudades del interior de cada jurisdiccion. Que el CP sea de esa provincia lo
# confirma Andreani en cada corrida.
DESTINOS = {
    "CABA": {"1425": "CABA"},
    "Buenos Aires": {
        "1704": "Ramos Mejia", "1900": "La Plata", "1629": "Pilar", "1814": "Canuelas",
        "2800": "Zarate", "6700": "Lujan", "7100": "Dolores", "2900": "San Nicolas",
        "6000": "Junin", "7600": "Mar del Plata", "7000": "Tandil", "8000": "Bahia Blanca",
    },
    "Catamarca": {"4700": "Catamarca", "4740": "Andalgala"},
    "Chaco": {"3500": "Resistencia", "3700": "Saenz Pena"},
    "Chubut": {"9103": "Rawson", "9000": "Comodoro Rivadavia", "9200": "Esquel"},
    "Cordoba": {
        "5000": "Cordoba", "5152": "Villa Carlos Paz", "5186": "Alta Gracia",
        "2400": "San Francisco", "5800": "Rio Cuarto", "5900": "Villa Maria",
    },
    "Corrientes": {"3400": "Corrientes", "3450": "Goya"},
    "Entre Rios": {"3100": "Parana", "3200": "Concordia"},
    "Formosa": {"3600": "Formosa", "3610": "Clorinda"},
    "Jujuy": {"4600": "San Salvador de Jujuy", "4650": "La Quiaca"},
    "La Pampa": {"6300": "Santa Rosa", "6360": "General Pico"},
    "La Rioja": {"5300": "La Rioja", "5360": "Chilecito"},
    "Mendoza": {"5500": "Mendoza", "5600": "San Rafael"},
    "Misiones": {"3300": "Posadas", "3370": "Puerto Iguazu"},
    "Neuquen": {"8300": "Neuquen", "8370": "San Martin de los Andes"},
    "Rio Negro": {"8500": "Viedma", "8400": "Bariloche"},
    "Salta": {"4400": "Salta", "4560": "Tartagal"},
    "San Juan": {"5400": "San Juan", "5460": "Jachal"},
    "San Luis": {"5700": "San Luis", "5730": "Villa Mercedes"},
    "Santa Cruz": {"9400": "Rio Gallegos", "9405": "El Calafate"},
    "Santa Fe": {"3000": "Santa Fe", "2000": "Rosario", "3560": "Reconquista"},
    "Santiago del Estero": {"4200": "Santiago del Estero", "4300": "La Banda"},
    "Tierra del Fuego": {"9410": "Ushuaia", "9420": "Rio Grande"},
    "Tucuman": {"4000": "San Miguel de Tucuman", "4146": "Concepcion"},
}


def en_paralelo(funcion, casos):
    """Los resultados, en el orden de los casos. El primer error cancela lo que falta."""
    with ThreadPoolExecutor(HILOS) as hilos:
        tareas = [hilos.submit(funcion, *caso) for caso in casos]
        try:
            return [tarea.result() for tarea in tareas]
        except BaseException:
            hilos.shutdown(cancel_futures=True)
            raise


def pedir(ruta, cuerpo=None):
    for intento in (1, 2, 3):
        time.sleep(intento - 1)
        req = urllib.request.Request(
            BASE + ruta,
            data=json.dumps(cuerpo).encode() if cuerpo else None,
            headers={"Content-Type": "application/json", "User-Agent": "Mozilla/5.0"},
        )
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.load(r)
        except OSError as error:
            # Un rechazo (4xx) no se reintenta: o el dato esta mal, o no nos quieren ahi.
            if 400 <= getattr(error, "code", 0) < 500 or intento == 3:
                raise SystemExit(f"CORTADO en {ruta} {cuerpo}: {error}")


def precio(origen, destino, kg):
    bulto = {"itemId": BULTO, "altoCm": "5", "anchoCm": "5", "largoCm": "5",
             "peso": str(kg * 1000), "unidad": "grs", "valorDeclarado": "30000"}
    r = pedir("/prices", {"codigoPostalOrigen": origen, "codigoPostalDestino": destino,
                          "tipoDeEnvioId": PAQUETERIA, "bultos": [bulto]})
    p = {x["type"]: x["price"] for x in r}
    # Sin sucursal (None) es un dato; sin domicilio y sin sucursal, un error.
    par = (p.get("branch"), p.get("home"))
    if not any(par):
        raise SystemExit(f"CORTADO: sin precio para {origen} -> {destino}, {kg} kg: {r}")
    return par


def es_de(cp, prov):
    """Andreani conoce ese CP y lo ubica en esa provincia?"""
    esperada = {"CABA": "CAPITAL FEDERAL"}.get(prov, prov.upper())
    limpio = str.maketrans("ÁÉÍÓÚ", "AEIOU")
    return any(x["codigoPostal"] == cp and x["provincia"].upper().translate(limpio) == esperada
               for x in pedir(f"/locations?search={cp}"))


def pesos(n):
    return "—" if n is None else "$" + f"{n:,.0f}".replace(",", ".")


def legible(hoy, nombres, provincia, resultados):
    """La misma tabla, para leer."""
    ls = [f"# Andreani: precios al {hoy}", "",
          "Del cotizador web publico, con IVA y el seguro minimo ($363). Se cobra el mayor entre el",
          "peso real y el volumen (largo x ancho x alto en cm, dividido 2857).", ""]
    for origen, (zona, tabla) in resultados.items():
        ls += [f"## Despachando desde el CP {origen}", "",
               "| Hasta | " + " | ".join(f"Zona {z}, sucursal | Zona {z}, domicilio" for z in tabla) + " |",
               "|---|" + "---|" * (2 * len(tabla))]
        for kg in ESCALONES_KG:
            ls.append(f"| {kg} kg | " + " | ".join(pesos(v) for z in tabla for v in tabla[z][kg]) + " |")
        ls.append("")
        for z in tabla:
            provs = {}
            for cp in nombres:
                if zona[cp] == z:
                    provs.setdefault(provincia[cp], []).append(nombres[cp])
            ls.append(f"- **Zona {z}:** " + "; ".join(f"{p} ({', '.join(c)})" for p, c in provs.items()) + ".")
        ls.append("")
    return "\n".join(ls)


def recorrer(origen, nombres):
    """Devuelve (zona de cada CP, tabla zona -> kg -> (sucursal, domicilio), controles)."""
    casos = [(origen, cp, kg) for cp in nombres for kg in FIRMA_KG]
    medidos = dict(zip(casos, en_paralelo(precio, casos)))
    firmas = {cp: tuple(medidos[origen, cp, kg] for kg in FIRMA_KG) for cp in nombres}
    orden = sorted(set(firmas.values()), key=lambda f: [x or 0 for par in f for x in par])
    zona = {cp: orden.index(f) + 1 for cp, f in firmas.items()}

    muestras = {z: next(cp for cp in nombres if zona[cp] == z) for z in range(1, len(orden) + 1)}
    casos = [(origen, cp, kg) for cp in muestras.values() for kg in ESCALONES_KG if kg not in FIRMA_KG]
    medidos.update(zip(casos, en_paralelo(precio, casos)))
    tabla = {}
    for z, muestra in muestras.items():
        tabla[z] = {kg: medidos[origen, muestra, kg] for kg in ESCALONES_KG}
        for modo in (0, 1):
            serie = [tabla[z][kg][modo] for kg in ESCALONES_KG if tabla[z][kg][modo]]
            if serie != sorted(serie):
                raise SystemExit(f"CORTADO: en la zona {z} un peso mayor sale menos: {serie}")

    # Control: hasta tres ciudades por zona que NO son la muestra, en pesos que no se midieron ahi.
    casos = []
    for z in tabla:
        otras = [cp for cp in nombres if zona[cp] == z][1:]
        casos += [(origen, cp, kg) for cp, kg in zip(otras[-3:], (2, 10, 20))]
    reales = en_paralelo(precio, casos)
    controles = [(cp, kg, real, tabla[zona[cp]][kg]) for (_, cp, kg), real in zip(casos, reales)]
    return zona, tabla, controles


def main():
    if len(sys.argv) < 3:
        raise SystemExit(__doc__)
    # La salida trae el origen de los envíos (un dato privado): sólo puede ir adentro de
    # docs/privado/, que no se versiona. Un argumento que apunte a otro lado se rechaza.
    privado = (pathlib.Path(__file__).resolve().parents[2] / "docs" / "privado").resolve()
    salida = pathlib.Path(sys.argv[1]).resolve()
    if not salida.is_relative_to(privado):
        raise SystemExit(f"La salida tiene que ir adentro de {privado} (el repo es público).")
    origenes = sys.argv[2:]
    hoy = datetime.date.today().isoformat()

    nombres, provincia = {}, {}
    casos = [(cp, prov) for prov, cps in DESTINOS.items() for cp in cps]
    for (cp, prov), bien in zip(casos, en_paralelo(es_de, casos)):
        if not bien:
            print(f"AVISO: Andreani no ubica el CP {cp} en {prov}; se saltea")
            continue
        nombres[cp], provincia[cp] = DESTINOS[prov][cp], prov

    precios, zonas, resultados, fallos = [], [], {}, 0
    for origen in origenes:
        zona, tabla, controles = recorrer(origen, nombres)
        resultados[origen] = zona, tabla
        for z, filas in tabla.items():
            for kg, (suc, dom) in filas.items():
                precios.append([hoy, origen, z, kg, suc, dom])
        for cp, z in zona.items():
            zonas.append([hoy, origen, z, provincia[cp], cp, nombres[cp]])
        malos = [c for c in controles if c[2] != c[3]]
        fallos += len(malos)
        print(f"origen {origen}: {len(tabla)} zonas, {len(controles)} controles, {len(malos)} distintos")
        for cp, kg, real, esperado in malos:
            print(f"  DISTINTO {cp} {nombres[cp]} {kg} kg: da {real}, la tabla dice {esperado}")

    if fallos:
        raise SystemExit("No se escribe nada: la zona no alcanza para explicar el precio.")
    salida.mkdir(parents=True, exist_ok=True)
    for archivo, cabecera, filas in (
        ("andreani-precios.csv", ["fecha", "cp_origen", "zona", "hasta_kg", "sucursal", "domicilio"], precios),
        ("andreani-zonas.csv", ["fecha", "cp_origen", "zona", "provincia", "cp", "ciudad"], zonas),
    ):
        with open(salida / archivo, "w", newline="", encoding="utf-8") as f:
            csv.writer(f).writerows([cabecera, *filas])
        print("escrito", salida / archivo, len(filas), "filas")
    texto = legible(hoy, nombres, provincia, resultados)
    (salida / "andreani-tabla.md").write_text(texto, encoding="utf-8")


if __name__ == "__main__":
    main()
