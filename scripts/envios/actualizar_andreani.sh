#!/bin/bash
# actualizar_andreani.sh — vuelve a medir los precios de Andreani, a pedido (ADR 021).
#
# Uso:  bash scripts/envios/actualizar_andreani.sh
#
# Sube functions/ y la corre en Cloud Build: esta máquina no trabaja y se puede apagar.
# Escribe en la base de PRODUCCIÓN (envios/andreani). El link que imprime muestra cómo va.

set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../.."
gcloud builds submit functions --config=scripts/envios/actualizar_andreani.yaml --project=zuko-3d --async
