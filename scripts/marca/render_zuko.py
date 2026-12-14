"""Renders del Zúko 3D para la web, con Blender. No guarda ni toca el .blend.

Uso (el .blend está fuera del repo; corre en segundo plano, ~1 min por imagen):
  blender -b castor_3colores_v7.blend --python scripts/marca/render_zuko.py -- <salida> vistas
  blender -b castor_3colores_v7.blend --python scripts/marca/render_zuko.py -- <salida> orbita

Por cada toma salen dos PNG transparentes: `<toma>.png` (la figura, sin piso) y
`<toma>-sombra.png` (sólo la sombra). Los junta scripts/marca/componer_zuko.py: la
sombra del piso llega al borde del cuadro y, sin desvanecerla, se ve cortada.
"""
import math
import os
import sys
import time

import bpy
from mathutils import Vector

SALIDA, MODO = sys.argv[sys.argv.index("--") + 1:][:2]

# Los colores de apps/tienda/app/globals.css (--naranja, --marron-claro, --tinta).
# Los objetos del .blend se llaman `pieza_color`.
PALETA = {"naranja": "#EC802B", "crema": "#E8CCAD", "marron": "#5A2E0E"}

LADO = 640
CUADROS = 72  # 3 s a 24 por segundo
CENTRO = Vector((18, 0, 39))  # el medio del castor con su cola, en mm
DISTANCIA = 360

escena = bpy.context.scene


def lineal(hexa):
    canales = [int(hexa[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in canales] + [1]


def nodo(arbol, tipo):
    return next(n for n in arbol.nodes if n.type == tipo)


def pintar(piezas):
    for color, hexa in PALETA.items():
        material = bpy.data.materials.new("web_" + color)
        material.use_nodes = True
        bsdf = nodo(material.node_tree, "BSDF_PRINCIPLED")
        bsdf.inputs["Base Color"].default_value = lineal(hexa)
        bsdf.inputs["Roughness"].default_value = 0.6
        bsdf.inputs["Specular IOR Level"].default_value = 0.25
        for pieza in piezas:
            if pieza.name.endswith(color):
                pieza.data.materials.clear()
                pieza.data.materials.append(material)


def iluminar():
    """Luz cálida de estudio. Va colgada de `giro`, que acompaña a la cámara."""
    mundo = bpy.data.worlds.new("web")
    mundo.use_nodes = True
    fondo = nodo(mundo.node_tree, "BACKGROUND")
    fondo.inputs[0].default_value = (1, 0.97, 0.93, 1)
    fondo.inputs[1].default_value = 0.55
    escena.world = mundo
    giro = bpy.data.objects.new("giro", None)
    escena.collection.objects.link(giro)
    for lugar, energia, talle in (
        ((-150, -190, 260), 420000, 160),
        ((200, -120, 90), 90000, 160),
        ((60, 200, 180), 130000, 120),
    ):
        luz = bpy.data.objects.new("luz", bpy.data.lights.new("luz", "AREA"))
        luz.data.energy, luz.data.size = energia, talle
        escena.collection.objects.link(luz)
        luz.location = lugar
        luz.rotation_euler = (Vector((0, 0, 35)) - luz.location).to_track_quat("-Z", "Y").to_euler()
        luz.parent = giro
    return giro


def preparar():
    piezas = [o for o in escena.objects if o.type == "MESH" and not o.hide_render]
    pintar(piezas)
    bpy.ops.mesh.primitive_plane_add(size=2000, location=(0, 0, 0))
    piso = bpy.context.object
    piso.is_shadow_catcher = True
    giro = iluminar()

    camara = bpy.data.objects.new("camara", bpy.data.cameras.new("camara"))
    escena.collection.objects.link(camara)
    escena.camera = camara
    camara.data.lens = 98
    camara.data.clip_end = 5000

    render = escena.render
    render.engine = "CYCLES"
    render.resolution_x = render.resolution_y = LADO
    render.resolution_percentage = 100
    render.film_transparent = True
    render.use_persistent_data = True
    render.image_settings.file_format = "PNG"
    render.image_settings.color_mode = "RGBA"
    escena.view_settings.view_transform = "Standard"
    escena.cycles.device = "CPU"
    escena.cycles.use_denoising = True
    escena.cycles.max_bounces = 4
    return piezas, piso, giro, camara


piezas, piso, giro, camara = preparar()


def sacar(nombre, grados, altura, muestras):
    a, e = math.radians(grados), math.radians(altura)
    desde = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * DISTANCIA
    camara.location = CENTRO + desde
    camara.rotation_euler = (-desde).to_track_quat("-Z", "Y").to_euler()
    giro.rotation_euler[2] = a
    inicio = time.time()
    for sufijo, con_figura in (("", True), ("-sombra", False)):
        ruta = os.path.join(SALIDA, nombre + sufijo + ".png")
        if os.path.exists(ruta):  # se puede cortar y retomar
            continue
        piso.hide_render = con_figura
        for pieza in piezas:
            pieza.visible_camera = con_figura
        escena.cycles.samples = muestras if con_figura else 16
        escena.render.filepath = ruta
        bpy.ops.render.render(write_still=True)
    print("LISTO", nombre, round(time.time() - inicio), "s", flush=True)


if MODO == "vistas":
    # El orden en que la da vuelta la vitrina de la home.
    for nombre, grados in (("frente", 0), ("tres-cuartos", 28), ("costado", 90), ("espalda", 180)):
        sacar(nombre, grados, 8, 48)
elif MODO == "orbita":
    # Da una vuelta entera, y en el medio sube y baja: el último cuadro empalma con el primero.
    for i in range(CUADROS):
        t = i / CUADROS
        sacar(f"orbita-{i:03d}", 360 * t, 8 + 7 * (1 - math.cos(2 * math.pi * t)), 20)
else:
    raise SystemExit(f"modo desconocido: {MODO}")
