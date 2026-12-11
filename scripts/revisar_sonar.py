#!/usr/bin/env python3
"""Lee lo que encontró SonarQube Cloud y separa lo que importa de lo quisquilloso.

Es para Claude: lo corre antes de cerrar una tarea que tocó código, o cuando
Agus pregunta qué dijo Sonar (ADR 015). Lee la API pública del proyecto (el repo
es público: no hace falta clave). Sólo biblioteca estándar.

    python scripts/revisar_sonar.py                 # main entero
    python scripts/revisar_sonar.py --nuevo         # sólo el código nuevo
    python scripts/revisar_sonar.py --pr 12         # un pull request
    python scripts/revisar_sonar.py --detalle       # también lista el ruido
    python scripts/revisar_sonar.py --autoprueba    # los criterios contra una muestra fija

Tres niveles:
  ATENDER  se arregla antes de cerrar la tarea, o se explica por qué no.
  MIRAR    se lee; se arregla si es barato o si se está tocando ese archivo.
  RUIDO    sólo se cuenta, por regla.

Salida: 0 si no hay nada para ATENDER, 1 si hay, 2 si no se pudo leer Sonar.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter
from pathlib import Path

API = "https://sonarcloud.io/api"
PROYECTO = "aguschazaaa-sudo_zuko"
MUESTRA = Path(__file__).with_name("revisar_sonar_muestra.json")

# --- Los criterios (ADR 015). Cambiarlos es una decisión: va al ADR. ---------

# El eje de riesgo de Zuco (workflows.md, carril D): los cobros y todo lo que
# toca. Lo que Sonar encuentra acá sube de nivel, salvo que sea ruido.
# "a-pedido" no cuenta: es la página del taller (ADR 012), no el pedido que se cobra.
ZONA_DE_RIESGO = re.compile(
    r"^(functions/|packages/|firestore\.rules$|storage\.rules$|apphosting\.yaml$)"
    r"|cobro|pago|(?<!a-)pedido|stock|checkout|mercado.?pago|transferencia|comprobante",
    re.IGNORECASE,
)

# Reglas que se cuentan y no se listan, cada una con su motivo. Se agrega una
# sólo después de ver un caso real y con el motivo escrito: "molesta" no es un
# motivo. Una regla de seguridad (o de secretos) nunca entra acá.
RUIDO: dict[str, str] = {
    "shell:S7688": (
        "Estilo de bash: `[` es POSIX y anda igual que `[[` en estos scripts. "
        "Sonar la marca como confiabilidad alta (las 140 del primer análisis, "
        "2026-12-11); el arnés de hooks prueba que los scripts miden."
    ),
}

ORDEN_SEVERIDAD = {"INFO": 0, "LOW": 1, "MEDIUM": 2, "HIGH": 3, "BLOCKER": 4}


def severidad(issue: dict, calidad: str) -> int:
    """La severidad más alta del aviso en esa calidad (-1 si no la toca)."""
    valores = [
        ORDEN_SEVERIDAD.get(i.get("severity", ""), 0)
        for i in issue.get("impacts", [])
        if i.get("softwareQuality") == calidad
    ]
    return max(valores, default=-1)


def ruta(componente: str) -> str:
    return componente.split(":", 1)[1] if ":" in componente else componente


def clasificar_aviso(issue: dict) -> tuple[str, str]:
    """(nivel, motivo) de un aviso de /api/issues/search."""
    regla = issue["rule"]
    archivo = ruta(issue.get("component", ""))
    en_riesgo = bool(ZONA_DE_RIESGO.search(archivo))
    seguridad = severidad(issue, "SECURITY")
    confiabilidad = severidad(issue, "RELIABILITY")
    mantenibilidad = severidad(issue, "MAINTAINABILITY")

    # Seguridad y secretos van primero: ninguna lista de ruido los tapa.
    if regla.startswith("secrets:"):
        return "ATENDER", "un secreto en el código (se rota, no se borra: ADR 007)"
    if seguridad >= ORDEN_SEVERIDAD["LOW"] or issue.get("type") == "VULNERABILITY":
        return "ATENDER", "seguridad"
    if regla in RUIDO:
        return "RUIDO", RUIDO[regla]
    if en_riesgo and max(confiabilidad, mantenibilidad) >= ORDEN_SEVERIDAD["LOW"]:
        return "ATENDER", "zona de riesgo (cobros, pedidos, stock, reglas o functions)"
    if confiabilidad >= ORDEN_SEVERIDAD["HIGH"]:
        return "ATENDER", "confiabilidad alta: puede ser un bug"
    if confiabilidad >= ORDEN_SEVERIDAD["MEDIUM"]:
        return "MIRAR", "confiabilidad media"
    if mantenibilidad >= ORDEN_SEVERIDAD["HIGH"]:
        return "MIRAR", "mantenibilidad alta (complejidad, código muerto)"
    return "RUIDO", "mantenibilidad baja o media: estilo"


def clasificar_hotspot(hotspot: dict) -> tuple[str, str]:
    """Un security hotspot no es un bug: es código que alguien tiene que mirar."""
    probabilidad = hotspot.get("vulnerabilityProbability", "LOW")
    archivo = ruta(hotspot.get("component", ""))
    if probabilidad in ("HIGH", "MEDIUM") or ZONA_DE_RIESGO.search(archivo):
        return "ATENDER", f"hotspot de seguridad ({probabilidad.lower()})"
    return "MIRAR", "hotspot de seguridad (baja)"


# --- Lectura de Sonar ----------------------------------------------------------


def pedir(endpoint: str, parametros: dict) -> dict:
    url = f"{API}/{endpoint}?{urllib.parse.urlencode(parametros)}"
    pedido = urllib.request.Request(url, headers={"User-Agent": "revisar-sonar"})
    # Con el repo público no hace falta. Si algún día es privado, la clave se
    # lee del entorno: nunca de un archivo (ADR 007).
    if os.environ.get("SONAR_TOKEN"):
        pedido.add_header("Authorization", f"Bearer {os.environ['SONAR_TOKEN']}")
    with urllib.request.urlopen(pedido, timeout=30) as respuesta:
        return json.load(respuesta)


def leer_todo(endpoint: str, parametros: dict, clave: str) -> list[dict]:
    elementos: list[dict] = []
    pagina = 1
    while True:
        datos = pedir(endpoint, {**parametros, "ps": 500, "p": pagina})
        elementos += datos.get(clave, [])
        total = datos.get("paging", {}).get("total", datos.get("total", 0))
        if len(elementos) >= total or not datos.get(clave):
            return elementos
        pagina += 1


def alcance(args: argparse.Namespace) -> dict:
    if args.pr:
        return {"pullRequest": args.pr}
    filtro = {"branch": args.rama}
    if args.nuevo:
        filtro["inNewCodePeriod"] = "true"
    return filtro


def ultimo_analisis(args: argparse.Namespace) -> dict | None:
    if args.pr:
        return None  # la API no lista análisis por pull request sin clave
    datos = pedir("project_analyses/search", {"project": PROYECTO, "branch": args.rama, "ps": 1})
    analisis = datos.get("analyses", [])
    return analisis[0] if analisis else None


RAIZ = Path(__file__).resolve().parent.parent


def git(*argumentos: str) -> str | None:
    # Siempre desde la raíz: las rutas de ANALIZADO son relativas a ella, y git
    # las lee relativas a la carpeta de trabajo (desde scripts/ daba 0 cambios).
    try:
        return subprocess.run(
            ["git", "-C", str(RAIZ), *argumentos], capture_output=True, text=True, check=True
        ).stdout.strip()
    except (OSError, subprocess.CalledProcessError):
        return None


# Lo que analiza Sonar (sonar.sources y sonar.tests de sonar-project.properties).
ANALIZADO = ["apps/tienda", "functions/src", "apps/gestion/lib", "apps/gestion/test", "scripts"]


def sin_analizar(revision: str) -> list[str] | None:
    """Archivos analizables que cambiaron después del análisis (None: no se sabe)."""
    cambios = git("diff", "--name-only", revision, "HEAD", "--", *ANALIZADO)
    return None if cambios is None else [c for c in cambios.splitlines() if c]


# --- Informe -------------------------------------------------------------------


def informe(avisos: list[dict], hotspots: list[dict], detalle: bool) -> int:
    niveles: dict[str, list[str]] = {"ATENDER": [], "MIRAR": []}
    ruido: Counter[str] = Counter()
    motivo_ruido: dict[str, str] = {}

    for a in avisos:
        nivel, motivo = clasificar_aviso(a)
        donde = f"{ruta(a['component'])}:{a.get('line', '-')}"
        if nivel == "RUIDO":
            ruido[a["rule"]] += 1
            motivo_ruido[a["rule"]] = motivo
            continue
        enlace = f"https://sonarcloud.io/project/issues?id={PROYECTO}&open={a['key']}"
        niveles[nivel].append(f"  - {donde} [{a['rule']}] {a['message']}\n    {motivo} · {enlace}")

    for h in hotspots:
        nivel, motivo = clasificar_hotspot(h)
        donde = f"{ruta(h['component'])}:{h.get('line', '-')}"
        enlace = f"https://sonarcloud.io/project/security_hotspots?id={PROYECTO}&hotspots={h['key']}"
        niveles[nivel].append(f"  - {donde} [{h.get('ruleKey', '?')}] {h.get('message', '')}\n    {motivo} · {enlace}")

    for nivel in ("ATENDER", "MIRAR"):
        print(f"\n{nivel} ({len(niveles[nivel])})")
        print("\n".join(niveles[nivel]) if niveles[nivel] else "  nada")

    print(f"\nRUIDO ({sum(ruido.values())}, sólo contado)")
    if not ruido:
        print("  nada")
    for regla, n in ruido.most_common():
        print(f"  {n:4} {regla}" + (f" — {motivo_ruido[regla]}" if detalle else ""))

    return 1 if niveles["ATENDER"] else 0


def autoprueba() -> int:
    """Los criterios contra una muestra fija, con lo que tiene que dar cada caso."""
    muestra = json.loads(MUESTRA.read_text(encoding="utf-8"))
    fallos = 0
    for caso in muestra["avisos"]:
        nivel, _ = clasificar_aviso(caso)
        if nivel != caso["_espera"]:
            fallos += 1
            print(f"FALLO aviso {caso['_caso']}: dio {nivel}, se esperaba {caso['_espera']}")
    for caso in muestra["hotspots"]:
        nivel, _ = clasificar_hotspot(caso)
        if nivel != caso["_espera"]:
            fallos += 1
            print(f"FALLO hotspot {caso['_caso']}: dio {nivel}, se esperaba {caso['_espera']}")
    total = len(muestra["avisos"]) + len(muestra["hotspots"])
    print(f"revisar_sonar --autoprueba: {total - fallos} ok · {fallos} fallos")
    return 1 if fallos else 0


def main() -> int:
    for canal in (sys.stdout, sys.stderr):
        if hasattr(canal, "reconfigure"):
            canal.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--nuevo", action="store_true", help="sólo el código nuevo")
    parser.add_argument("--pr", help="número de pull request")
    parser.add_argument("--rama", default="main")
    parser.add_argument("--detalle", action="store_true", help="el motivo de cada regla de ruido")
    parser.add_argument("--autoprueba", action="store_true", help="probar los criterios, sin red")
    args = parser.parse_args()

    if args.autoprueba:
        return autoprueba()

    filtro = alcance(args)
    try:
        analisis = ultimo_analisis(args)
        avisos = leer_todo(
            "issues/search",
            {"componentKeys": PROYECTO, "resolved": "false", **filtro},
            "issues",
        )
        hotspots = leer_todo(
            "hotspots/search",
            {"projectKey": PROYECTO, "status": "TO_REVIEW", **filtro},
            "hotspots",
        )
    except urllib.error.HTTPError as error:
        que = f"el pull request {args.pr}" if args.pr else f"la rama {args.rama}"
        if error.code == 404:
            print(f"SonarQube Cloud no tiene {que}: todavía no se analizó o no existe.", file=sys.stderr)
        else:
            print(f"No se pudo leer SonarQube Cloud: HTTP {error.code}", file=sys.stderr)
        return 2
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as error:
        print(f"No se pudo leer SonarQube Cloud: {error}", file=sys.stderr)
        return 2

    que = f"pull request {args.pr}" if args.pr else f"rama {args.rama}"
    que += ", sólo código nuevo" if args.nuevo else ""
    print(f"SonarQube Cloud · {PROYECTO} · {que}")
    if analisis:
        revision = analisis.get("revision", "")
        print(f"Último análisis: {analisis['date']} sobre {revision[:7]}")
        cambios = sin_analizar(revision) if revision else None
        if cambios is None:
            print(f"OJO: no se pudo comparar {revision[:7]} con HEAD (¿falta un git fetch?).")
        elif cambios:
            print(
                f"OJO: {len(cambios)} archivo(s) analizables cambiaron después de "
                f"{revision[:7]} y Sonar todavía no los vio (corre en el CI, después del push):"
            )
            for c in cambios[:10]:
                print(f"  {c}")
    elif not args.pr:
        print(f"OJO: la rama {args.rama} no tiene ningún análisis.")

    return informe(avisos, hotspots, args.detalle)


if __name__ == "__main__":
    sys.exit(main())
