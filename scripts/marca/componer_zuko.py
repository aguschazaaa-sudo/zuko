"""Junta la figura y su sombra (scripts/marca/render_zuko.py) en las imágenes de la web.

Uso: python scripts/marca/componer_zuko.py <renders> vistas|orbita <destino>

- vistas: las 4 `zuko-saluda-<ángulo>.webp`, sobre el mismo fondo que las otras poses, y
  `zuko-saluda-3d-transparente.webp`. El fondo es opaco a propósito: la vitrina de la home
  apila los cuatro ángulos, y con transparencia se verían unos a través de otros.
  Van en WebP porque la tienda publicada manda el archivo tal cual, sin achicarlo.
- orbita: los cuadros sobre crema (`crema-NNN.png`) y transparentes (`alfa-NNN.png`).

Necesita Pillow y numpy.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

TINTA = (0x5A, 0x2E, 0x0E)  # sombra cálida, nunca gris
FONDO_VISTAS = (0xFF, 0xF7, 0xEE)
CREMA = (0xFB, 0xF3, 0xE8)  # --crema

WEBP = {"quality": 97, "method": 6}  # con 90 el pelaje se lava

ANGULOS = ("frente", "tres-cuartos", "costado", "espalda")


def desvanecido(lado):
    """1 en las patas, 0 antes de llegar al borde: la sombra no se corta contra el cuadro."""
    y, x = np.mgrid[0:lado, 0:lado] / lado
    lejos = np.hypot((x - 0.5) / 0.48, (y - 0.78) / 0.17)
    return np.clip(1.6 - 1.6 * lejos, 0, 1) ** 0.8


def componer(renders, toma):
    figura = Image.open(renders / f"{toma}.png").convert("RGBA")
    sombra = np.asarray(Image.open(renders / f"{toma}-sombra.png").convert("RGBA"))[..., 3] / 255
    alfa = (sombra * desvanecido(sombra.shape[0]) * 0.75 * 255).astype("uint8")
    piso = np.dstack([np.full(alfa.shape, c, "uint8") for c in TINTA] + [alfa])
    return Image.alpha_composite(Image.fromarray(piso, "RGBA"), figura)


def sobre(imagen, color):
    return Image.alpha_composite(Image.new("RGBA", imagen.size, color + (255,)), imagen).convert("RGB")


def main():
    renders, modo, destino = Path(sys.argv[1]), sys.argv[2], Path(sys.argv[3])
    destino.mkdir(parents=True, exist_ok=True)
    if modo == "vistas":
        for angulo in ANGULOS:
            imagen = componer(renders, angulo)
            sobre(imagen, FONDO_VISTAS).save(destino / f"zuko-saluda-{angulo}.webp", **WEBP)
            if angulo == "frente":
                imagen.save(destino / "zuko-saluda-3d-transparente.webp", **WEBP)
    elif modo == "orbita":
        for i, _ in enumerate(sorted(renders.glob("orbita-*-sombra.png"))):
            imagen = componer(renders, f"orbita-{i:03d}")
            sobre(imagen, CREMA).save(destino / f"crema-{i:03d}.png")
            imagen.save(destino / f"alfa-{i:03d}.png")
    else:
        raise SystemExit(f"modo desconocido: {modo}")


if __name__ == "__main__":
    main()
