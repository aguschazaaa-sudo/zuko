// El programa que corre en Cloud Build con cada cotización (en-vivo.ts, ADR 021). Es Python
// porque es lo que trae una imagen que esas máquinas ya tienen: con otra, tarda el doble.
//
// Los datos NO van adentro del programa: llegan en la variable PREGUNTA, como JSON. No lleva
// ningún signo pesos, que Cloud Build tomaría por una variable suya. Lo prueba
// consulta-en-vivo.test.ts, corriéndolo contra un Andreani de mentira.
//
//   1. ¿Existe el código postal? Y mientras tanto, el precio a domicilio.
//   2. Dónde queda: sus localidades, en Georef (el mapa del Estado). Un código abarca
//      varias; se toma la del medio. Si Georef no las conoce (CABA), la ubicación guardada.
//   3. Los puntos que entregan cerca de ahí: sucursales y comercios adheridos (HOP).
//   4. El precio a sucursal del código postal de cada punto. El de un HOP no lo publican:
//      sale de su localidad.
//
// Deja un JSON en la salida del trabajo, que entra en 4 KB: por eso recorta los textos.

export const CONSULTA_EN_VIVO = String.raw`
import json, math, os, re, unicodedata, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

P = json.loads(os.environ["PREGUNTA"])
bloqueos = []

def pedir(url, cuerpo=None):
    """Lo que contesto, o None. Un bloqueo queda anotado."""
    datos = None if cuerpo is None else json.dumps(cuerpo).encode()
    pedido = urllib.request.Request(url, data=datos, headers={"Content-Type": "application/json", "User-Agent": "zuco-cotizador"})
    try:
        with urllib.request.urlopen(pedido, timeout=10) as respuesta:
            return json.loads(respuesta.read())
    except urllib.error.HTTPError as error:
        pagina = error.read().decode("utf-8", "replace")
        if url.startswith(P["andreani"]) and (error.code in (401, 403, 429) or re.search(P["fraseDeBloqueo"], pagina, re.I)):
            bloqueos.append(error.code)
    except Exception:
        pass
    return None

def lista(valor):
    return [x for x in valor if isinstance(x, dict)] if isinstance(valor, list) else []

def llano(texto):
    sin_tildes = unicodedata.normalize("NFD", str(texto or "")).encode("ascii", "ignore").decode()
    llano = " ".join(re.sub("[^a-z0-9]+", " ", sin_tildes.lower()).split())
    return "caba" if llano in ("c a b a", "ciudad autonoma de buenos aires") else llano

def buscar(texto):
    return pedir(P["andreani"] + "/cotizador/locations?search=" + urllib.parse.quote(texto))

def precio(cp):
    return pedir(P["andreani"] + "/cotizador/prices", dict(P["cuerpo"], codigoPostalDestino=cp))

def ubicar(localidades):
    consultas = [{"nombre": n, "provincia": p, "campos": "nombre,centroide", "max": 1} for n, p in localidades[:60]]
    respuesta = pedir(P["georef"] + "/localidades", {"localidades": consultas}) if consultas else None
    puntos = []
    for (nombre, _), resultado in zip(localidades, (respuesta or {}).get("resultados", [])):
        for hallada in lista(resultado.get("localidades"))[:1]:
            # Georef contesta tambien nombres parecidos: vale solo el mismo.
            if llano(hallada.get("nombre")) == llano(nombre):
                puntos.append((hallada["centroide"]["lat"], hallada["centroide"]["lon"]))
    if not puntos:
        return P["respaldo"]
    lejos = lambda a: sum(math.hypot(a[0] - b[0], a[1] - b[1]) for b in puntos)
    return min(puntos, key=lejos)

def cp_de(punto, localidades):
    propio = P["propias"].get(str(punto.get("idSucursal")))
    if propio:
        return propio
    partes = [llano(x) for x in str(punto.get("direccionSucursal")).split(",")]
    localidad = partes[-1] if partes[-1] == "caba" else (partes[-2] if len(partes) > 1 else "")
    # En la misma localidad de quien cotiza, el suyo: una ciudad tiene muchos.
    if localidad in [llano(n) for n, _ in localidades]:
        return P["cp"]
    for x in lista(buscar(localidad)) if localidad else []:
        if llano(x.get("localidad")) == localidad and llano(x.get("provincia")) == partes[-1]:
            return x.get("codigoPostal")
    return P["cp"]

def recortar(texto, largo):
    """Por bytes, no por letras: una con tilde ocupa dos."""
    return " ".join(str(texto or "").split()).encode()[:largo].decode("utf-8", "ignore")

def cotizar(hilos):
    casa = hilos.submit(precio, P["cp"])
    conocidos = buscar(P["cp"])
    if conocidos is None:
        return {"existe": None, "casa": casa.result(), "puntos": None}
    localidades = [(x.get("localidad"), x.get("provincia")) for x in lista(conocidos) if x.get("codigoPostal") == P["cp"]]
    if not localidades:
        return {"existe": False, "casa": None, "puntos": []}
    donde = ubicar(localidades)
    todos = pedir(P["andreani"] + "/sucursales/byCoordenadas?lat=%s&lng=%s" % tuple(donde)) if donde else None
    cerca = []
    if isinstance(todos, list):
        cerca = [x for x in lista(todos) if x.get("entregaEnvios") is True and x.get("distancia", 1e9) <= P["km"] * 1000]
        cerca = sorted(cerca, key=lambda x: x["distancia"])[:P["maximo"]]
    cps = list(hilos.map(lambda x: cp_de(x, localidades), cerca))
    precios = dict(zip(set(cps), hilos.map(precio, set(cps))))
    puntos = []
    for x, cp in zip(cerca, cps):
        propia = x.get("tipo") == "Sucursal"
        puntos.append({
            "tipo": "sucursal" if propia else "hop",
            "id": str(x.get("idSucursal") if propia else x.get("id")),
            "nombre": recortar(x.get("descripcion") if propia else x.get("nombreFantasia") or x.get("descripcion"), 60),
            "direccion": recortar(x.get("direccionSucursal"), 120),
            "horario": recortar(x.get("horarioDeAtencion"), 150) or "Horario a confirmar",
            "cp": cp,
            "precio": [y for y in lista(precios[cp]) if y.get("type") == "branch"],
        })
    # Vacia: no hay ninguno cerca. None: no se pudo averiguar.
    return {"existe": True, "casa": casa.result(), "puntos": puntos if isinstance(todos, list) else None}

with ThreadPoolExecutor(12) as hilos:
    resultado = cotizar(hilos)
resultado["bloqueado"] = bool(bloqueos)
with open(os.path.join(os.environ["BUILDER_OUTPUT"], "output"), "w", encoding="utf-8") as salida:
    json.dump(resultado, salida, ensure_ascii=False, separators=(",", ":"))
`;
