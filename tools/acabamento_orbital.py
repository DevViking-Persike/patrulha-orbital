"""Texturas procedurais originais dos materiais da cabine."""

import math
import struct
from pathlib import Path
from tempfile import TemporaryDirectory
import zlib

import bpy
import numpy as np


def png(path, rgb):
    height, width, _ = rgb.shape

    def chunk(kind, payload):
        return (struct.pack(">I", len(payload)) + kind + payload
                + struct.pack(">I", zlib.crc32(kind + payload)))

    rows = b"".join(b"\0" + row.tobytes() for row in rgb)
    path.write_bytes(
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0))
        + chunk(b"IDAT", zlib.compress(rows, 9))
        + chunk(b"IEND", b"")
    )


def packed_image(name, rgb, colorspace):
    with TemporaryDirectory(prefix="orbital-textura-") as folder:
        path = Path(folder) / f"{name}.png"
        png(path, np.rint(rgb.clip(0, 255)).astype(np.uint8))
        bitmap = bpy.data.images.load(str(path))
        bitmap.name = name
        bitmap.colorspace_settings.name = colorspace
        bitmap.pack()
        bitmap.filepath = f"//{name}.png"
    return bitmap


def wrap_noise(rng, width, grid_x, grid_y):
    grid = rng.normal(size=(grid_y, grid_x))
    x = np.arange(width) * grid_x / width
    y = np.arange(width) * grid_y / width
    ix = np.floor(x).astype(int)
    iy = np.floor(y).astype(int)
    tx, ty = x % 1, y % 1
    tx, ty = tx * tx * (3 - 2 * tx), ty * ty * (3 - 2 * ty)
    along_x = grid[:, ix] * (1 - tx) + grid[:, (ix + 1) % grid_x] * tx
    return along_x[iy] * (1 - ty[:, None]) + along_x[(iy + 1) % grid_y] * ty[:, None]


def surface(mat, name, base, seed, wear, grain, tiles_per_meter):
    size = 384
    rng = np.random.default_rng(seed)
    mottling = wrap_noise(rng, size, 5, 5) * .42 + wrap_noise(rng, size, 17, 13) * .26 + wrap_noise(rng, size, 39, 37) * .08
    brushing = wrap_noise(rng, size, 19, 176) * grain + rng.normal(0, .10, (size, size))
    scratches = np.zeros((size, size))
    for _ in range(175):
        x, y = rng.integers(0, size, 2)
        length = int(rng.integers(3, 44))
        step = rng.choice([-.27, -.12, 0., .09, .15])
        along = np.arange(length)
        xx = (x + along) % size
        yy = (y + np.rint(along * step).astype(int)) % size
        value = float(rng.uniform(.15, .92)) * np.sin(math.pi * (along + .5) / length)
        scratches[yy, xx] += value
        scratches[(yy + 1) % size, xx] -= value * .36
    highs = np.asarray(base)
    tone = wear * (mottling + brushing + scratches * 1.16)
    rgb = highs[None, None, :] + tone[:, :, None] * np.array([1.0, 1.03, 1.08])
    color_texture = packed_image(name, rgb, "sRGB")

    ridges = (scratches * .7 + brushing * .45) * .14
    dx = (np.roll(ridges, 1, 1) - np.roll(ridges, -1, 1)) * .38
    dy = (np.roll(ridges, -1, 0) - np.roll(ridges, 1, 0)) * .38
    z = np.sqrt(np.maximum(0, 1 - dx * dx - dy * dy))
    normals = packed_image(f"{name}-relevo", (np.stack([dx, dy, z], axis=2) + 1) * 127.5, "Non-Color")

    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    principled = nodes.get("Principled BSDF")
    uv = nodes.new("ShaderNodeUVMap")
    uv.uv_map = "Acabamento"
    for bitmap, destination, x, y in [
        (color_texture, principled.inputs["Base Color"], -490, 220),
        (normals, principled.inputs["Normal"], -490, -90),
    ]:
        node = nodes.new("ShaderNodeTexImage")
        node.image = bitmap
        node.label = bitmap.name
        node.location = (x, y)
        links.new(uv.outputs["UV"], node.inputs["Vector"])
        if bitmap == normals:
            normal = nodes.new("ShaderNodeNormalMap")
            normal.location = (-200, -70)
            links.new(node.outputs["Color"], normal.inputs["Color"])
            links.new(normal.outputs["Normal"], destination)
        else:
            links.new(node.outputs["Color"], destination)
    mat["densidade_uv"] = tiles_per_meter


def project_uv(mesh_objects):
    bpy.context.view_layer.update()
    for obj in mesh_objects:
        if obj.type != "MESH" or not obj.data.materials:
            continue
        mat = obj.data.materials[0]
        density = mat.get("densidade_uv")
        if density is None:
            continue
        uv = obj.data.uv_layers.new(name="Acabamento")
        normal_transform = obj.matrix_world.to_3x3().inverted_safe().transposed()
        world = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
        for face in obj.data.polygons:
            normal = normal_transform @ face.normal
            axis = max(range(3), key=lambda i: abs(normal[i]))
            horizontal, vertical = [(1, 2), (0, 2), (0, 1)][axis]
            invert = -1 if (normal[axis] < 0) != (axis == 1) else 1
            for i in face.loop_indices:
                point = world[obj.data.loops[i].vertex_index]
                uv.data[i].uv = (point[horizontal] * density * invert, point[vertical] * density)
