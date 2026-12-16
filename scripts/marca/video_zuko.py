"""Arma los videos de la órbita con el codificador que trae Blender (no hace falta ffmpeg).

Uso, con los cuadros de scripts/marca/componer_zuko.py en modo orbita:
  blender -b --python scripts/marca/video_zuko.py -- <cuadros> <destino>

Salen `zuko-orbita-v2-{320,640}.mp4` (sobre crema) y sus `-transparente.webm`.
"""
import os
import sys

import bpy

CUADROS, DESTINO = (os.path.realpath(p) for p in sys.argv[sys.argv.index("--") + 1:][:2])

# Los videos se escriben sólo adentro del repo (lo normal: apps/tienda/public/marca/video).
# Un destino que apunte a otro lado se rechaza antes de crear nada.
RAIZ = os.path.realpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
if os.path.commonpath([RAIZ, DESTINO]) != RAIZ:
    raise SystemExit(f"El destino tiene que estar adentro del repo ({RAIZ}).")

# (lado, serie de cuadros, contenedor, códec, kb/s, transparente)
VIDEOS = [
    (lado, serie, contenedor, codec, tasa, alfa)
    for lado, tasas in ((320, (260, 420)), (640, (700, 1200)))
    for (serie, contenedor, codec, alfa), tasa in zip(
        (("crema", "MPEG4", "H264", False), ("alfa", "WEBM", "WEBM", True)), tasas
    )
]


def armar(lado, serie, contenedor, codec, tasa, alfa):
    nombres = sorted(n for n in os.listdir(CUADROS) if n.startswith(serie + "-"))
    escena = bpy.data.scenes.new(f"{serie}-{lado}")
    escena.sequence_editor_create()
    tira = escena.sequence_editor.strips.new_image(
        name=serie, filepath=os.path.join(CUADROS, nombres[0]), channel=1, frame_start=1
    )
    for nombre in nombres[1:]:
        tira.elements.append(nombre)
    tira.transform.scale_x = tira.transform.scale_y = lado / 640
    tira.blend_type = "REPLACE"  # los bordes transparentes, tal cual

    escena.frame_start, escena.frame_end = 1, len(nombres)
    escena.view_settings.view_transform = "Standard"
    render = escena.render
    render.fps = 24
    render.resolution_x = render.resolution_y = lado
    render.resolution_percentage = 100
    render.film_transparent = alfa
    if hasattr(render.image_settings, "media_type"):
        render.image_settings.media_type = "VIDEO"
    render.image_settings.file_format = "FFMPEG"
    video = render.ffmpeg
    video.format = contenedor
    video.codec = codec
    # Después del códec: RGBA sólo existe si el códec elegido tiene transparencia.
    render.image_settings.color_mode = "RGBA" if alfa else "RGB"
    video.constant_rate_factor = "NONE"
    video.video_bitrate = tasa
    video.maxrate = tasa * 2
    video.gopsize = 24
    video.audio_codec = "NONE"
    nombre = f"zuko-orbita-v2-{lado}" + ("-transparente.webm" if alfa else ".mp4")
    render.filepath = os.path.join(DESTINO, nombre)
    render.use_file_extension = False
    with bpy.context.temp_override(scene=escena):
        bpy.ops.render.render(animation=True, scene=escena.name)
    print("LISTO", nombre, os.path.getsize(render.filepath), flush=True)


os.makedirs(DESTINO, exist_ok=True)
for video in VIDEOS:
    armar(*video)
