"""Tiny sculpting kit: signed-distance shapes -> smooth meshes -> GLB.

Shapes are functions taking an (N, 3) array and returning distances. `polygonise`
turns one into a mesh, `cut` splits a mesh along a colour boundary so edges stay
crisp at any zoom, and `write_glb` stores named, separately animatable nodes.
"""
import json
import struct

import numpy as np
from skimage.measure import marching_cubes

F = np.float32


# ---------- shapes ----------
def V(*p):
    return np.array(p, F)


def length(p):
    return np.sqrt(np.einsum("ij,ij->i", p, p))


def sphere(c, r):
    c = V(*c)
    return lambda p: length(p - c) - r


def ellipsoid(c, r, rot=None):
    c, r = V(*c), V(*r)

    def f(p):
        q = p - c
        if rot is not None:
            q = q @ rot
        k0, k1 = length(q / r), length(q / (r * r))
        return k0 * (k0 - 1) / np.maximum(k1, 1e-6)

    return f


def round_cone(a, b, ra, rb):
    """Capsule whose radius blends from ra to rb."""
    a, b = V(*a), V(*b)
    ab = b - a
    l2 = float(ab @ ab)

    def f(p):
        t = np.clip((p - a) @ ab / l2, 0, 1)
        return length(p - a - t[:, None] * ab) - (ra + (rb - ra) * t)

    return f


def chain(points, radii, k=0.12):
    parts = [round_cone(points[i], points[i + 1], radii[i], radii[i + 1]) for i in range(len(points) - 1)]
    return union(*parts, k=k)


def union(*fs, k=0.0):
    def f(p):
        d = fs[0](p)
        for g in fs[1:]:
            e = g(p)
            if k:
                h = np.maximum(k - np.abs(d - e), 0) / k
                d = np.minimum(d, e) - h * h * k * 0.25
            else:
                d = np.minimum(d, e)
        return d

    return f


def subtract(a, b, k=0.0):
    def f(p):
        d, e = a(p), -b(p)
        if k:
            h = np.maximum(k - np.abs(d - e), 0) / k
            return np.maximum(d, e) + h * h * k * 0.25
        return np.maximum(d, e)

    return f


def mirror(f):
    def g(p):
        q = p.copy()
        q[:, 0] = np.abs(q[:, 0])
        return f(q)

    return g


def rot(x=0, y=0, z=0):
    """Degrees; returned so that ellipsoid(rot=...) turns the shape by these angles."""
    x, y, z = np.radians([x, y, z])
    X = np.array([[1, 0, 0], [0, np.cos(x), -np.sin(x)], [0, np.sin(x), np.cos(x)]])
    Y = np.array([[np.cos(y), 0, np.sin(y)], [0, 1, 0], [-np.sin(y), 0, np.cos(y)]])
    Z = np.array([[np.cos(z), -np.sin(z), 0], [np.sin(z), np.cos(z), 0], [0, 0, 1]])
    return (Z @ Y @ X).astype(F)


def surface_z(f, x, y, start=4.0):
    """Where a ray fired straight back from the viewer meets the shape."""
    z = np.full(np.shape(x), start, F)
    x, y = np.broadcast_to(np.asarray(x, F), z.shape), np.broadcast_to(np.asarray(y, F), z.shape)
    for _ in range(90):
        z = z - 0.7 * f(np.stack([x.ravel(), y.ravel(), z.ravel()], 1)).reshape(z.shape)
    return z


# ---------- meshing ----------
class Mesh:
    def __init__(self, v, f, n, c=None, uv=None, morph=None):
        self.v, self.f, self.n, self.c, self.uv, self.morph = v, f, n, c, uv, morph


def gradient(f, p, e=0.004):
    g = np.stack([f(p + d) - f(p - d) for d in np.eye(3, dtype=F) * e], 1)
    return g / np.maximum(length(g), 1e-9)[:, None]


def polygonise(f, lo, hi, h):
    lo, hi = np.array(lo, F), np.array(hi, F)
    dims = np.ceil((hi - lo) / h).astype(int) + 1
    axes = [lo[i] + h * np.arange(dims[i], dtype=F) for i in range(3)]
    yz = np.stack(np.meshgrid(axes[1], axes[2], indexing="ij"), -1).reshape(-1, 2)
    vol = np.empty(dims, F)
    for i, x in enumerate(axes[0]):
        p = np.empty((len(yz), 3), F)
        p[:, 0], p[:, 1:] = x, yz
        vol[i] = f(p).reshape(dims[1:])
    v, faces, _, _ = marching_cubes(vol, 0.0, spacing=(h,) * 3, gradient_direction="ascent")
    v = v.astype(F) + lo
    n = gradient(f, v)
    for _ in range(2):  # settle vertices exactly onto the surface
        v = v - f(v)[:, None] * n
        n = gradient(f, v)
    a, b, c = v[faces[:, 0]], v[faces[:, 1]], v[faces[:, 2]]
    if np.einsum("ij,ij->i", np.cross(b - a, c - a), n[faces[:, 0]]).sum() < 0:
        faces = faces[:, ::-1]
    return Mesh(v, faces, n)


def cut(mesh, field):
    """Split into (inside, outside) meshes along field == 0."""
    v, f, n = mesh.v, mesh.f, mesh.n
    s = field(v)
    s = np.where(np.abs(s) < 1e-6, 1e-6, s)
    neg = s < 0
    count = neg[f].sum(1)
    e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
    e = np.unique(np.sort(e[neg[e[:, 0]] != neg[e[:, 1]]], 1), axis=0)
    key = {(int(a), int(b)): i + len(v) for i, (a, b) in enumerate(e)}
    if len(e):
        lo, hi = np.zeros(len(e), F), np.ones(len(e), F)
        for _ in range(12):
            t = (lo + hi) / 2
            m = field(v[e[:, 0]] + (v[e[:, 1]] - v[e[:, 0]]) * t[:, None]) < 0
            same = m == neg[e[:, 0]]
            lo, hi = np.where(same, t, lo), np.where(same, hi, t)
        t = ((lo + hi) / 2)[:, None]
        nn = n[e[:, 0]] * (1 - t) + n[e[:, 1]] * t
        v = np.concatenate([v, v[e[:, 0]] * (1 - t) + v[e[:, 1]] * t])
        n = np.concatenate([n, nn / np.maximum(length(nn), 1e-9)[:, None]])
    k = lambda a, b: key[(min(a, b), max(a, b))]
    inside, outside = [f[count == 3]], [f[count == 0]]
    for tri in f[(count == 1) | (count == 2)]:
        lone = neg[tri].sum() == 1
        i = next(i for i in range(3) if neg[tri[i]] == lone)
        a, b, c = (int(x) for x in np.roll(tri, -i))
        ab, ac = k(a, b), k(a, c)
        (inside if lone else outside).append(np.array([[a, ab, ac]]))
        (outside if lone else inside).append(np.array([[ab, b, c], [ab, c, ac]]))
    out = []
    for faces in (inside, outside):
        faces = np.concatenate(faces).astype(int)
        used, inv = np.unique(faces, return_inverse=True)
        out.append(Mesh(v[used], inv.reshape(-1, 3), n[used]))
    return out


def srgb(*c):
    c = np.array(c, float) / 255
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def paint(mesh, base, *regions):
    """regions: (field, colour) pairs, later ones on top."""
    layers = [(mesh, base)]
    for field, colour in regions:
        nxt = []
        for m, c in layers:
            a, b = cut(m, field)
            nxt += [(x, y) for x, y in ((a, colour), (b, c)) if len(x.f)]
        layers = nxt
    for m, c in layers:
        c = c(m.v) if callable(c) else c
        m.c = np.broadcast_to(np.asarray(c, F), m.v.shape).copy()
    return merge([m for m, _ in layers])


def merge(ms):
    off, v, f = 0, [], []
    for m in ms:
        f.append(m.f + off)
        off += len(m.v)
    cat = lambda k: None if getattr(ms[0], k) is None else np.concatenate([getattr(m, k) for m in ms])
    return Mesh(cat("v"), np.concatenate(f), cat("n"), cat("c"), cat("uv"), cat("morph"))


def sweep(path, frame_u, frame_v, section, colours, uv_scale=None, caps=True):
    """Loft a closed cross-section along a path. section(i) -> (M, 2) offsets."""
    path = np.asarray(path, F)
    rings = [path[i] + section(i)[:, :1] * frame_u[i] + section(i)[:, 1:] * frame_v[i] for i in range(len(path))]
    R = np.stack(rings).astype(F)
    n, m = R.shape[:2]
    idx = np.arange(n * m).reshape(n, m)
    a, b = idx[:-1, :-1], idx[1:, :-1]
    c, d = idx[1:, 1:], idx[:-1, 1:]
    f = np.concatenate([np.stack([a, b, c], -1).reshape(-1, 3), np.stack([a, c, d], -1).reshape(-1, 3)])
    v = R.reshape(-1, 3)
    fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    centre = np.repeat(path, m, 0)
    if np.einsum("ij,ij->i", fn, v[f[:, 0]] - centre[f[:, 0]]).sum() < 0:
        f, fn = f[:, ::-1], -fn
    nrm = np.zeros_like(v)
    for i in range(3):
        np.add.at(nrm, f[:, i], fn)
    N = nrm.reshape(n, m, 3)
    N[:, 0] = N[:, -1] = N[:, 0] + N[:, -1]
    if np.allclose(R[0], R[-1], atol=1e-4):
        N[0] = N[-1] = N[0] + N[-1]
    nrm = N.reshape(-1, 3)
    nrm /= np.maximum(length(nrm), 1e-9)[:, None]
    col = np.repeat(np.asarray(colours, F), m, 0)
    uv = None
    if uv_scale:
        along = np.concatenate([[0], np.cumsum(length(np.diff(path, axis=0)))])
        around = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(section(n // 2), axis=0), axis=1))])
        su, sv = [max(1, round(t[-1] * uv_scale)) / t[-1] for t in (along, around)]
        uv = np.stack(np.meshgrid(along * su, around * sv, indexing="ij"), -1).reshape(-1, 2).astype(F)
    return Mesh(v, f, nrm, col, uv)


def occlude(mesh, scene, reach=1.1, strength=1.0, tint=(0.75, 1.0, 1.15)):
    """Bake soft contact shade into the vertex colours, warm like light through clay."""
    n = mesh.n
    t = np.cross(n, np.where(np.abs(n[:, :1]) > 0.8, V(0, 1, 0), V(1, 0, 0)))
    t /= length(t)[:, None]
    b = np.cross(n, t)
    occ = np.zeros(len(n), F)
    dirs = [(0, 0, 1)] + [(0.75 * np.cos(a), 0.75 * np.sin(a), 0.66) for a in np.arange(6) * np.pi / 3]
    steps = reach * np.array([0.08, 0.2, 0.45, 1.0])
    for dx, dy, dz in dirs:
        d = t * dx + b * dy + n * dz
        for h in steps:
            occ += np.clip(1 - scene(mesh.v + (d * h).astype(F)) / (h * dz), 0, 1)
    ao = np.clip(1 - strength * occ / (len(dirs) * len(steps)), 0.06, 1)
    mesh.c = mesh.c * ao[:, None] ** (np.array(tint, F) * 1.35)
    return mesh


# ---------- GLB ----------
def write_glb(path, nodes, materials, images=()):
    """nodes: {name, pivot, parent?, prims: [(Mesh, material index)]}"""
    blob, views, accs = bytearray(), [], []

    def view(b, target=None):
        while len(blob) % 4:
            blob.append(0)
        views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": len(b), **({"target": target} if target else {})})
        blob.extend(b)
        return len(views) - 1

    def acc(a, ctype, kind, target, norm=False):
        x = {"bufferView": view(a.tobytes(), target), "componentType": ctype, "count": len(a), "type": kind}
        if norm:
            x["normalized"] = True
        if kind == "VEC3" and not norm:
            x["min"], x["max"] = a.min(0).tolist(), a.max(0).tolist()
        accs.append(x)
        return len(accs) - 1

    index = {n["name"]: i for i, n in enumerate(nodes)}
    out, meshes, shells = [], [], []
    for n in nodes:
        pivot = np.array(n.get("pivot", (0, 0, 0)), float)
        parent = n.get("parent")
        origin = np.array(nodes[index[parent]].get("pivot", (0, 0, 0)), float) if parent else 0
        g = {"name": n["name"], "translation": (pivot - origin).tolist()}
        prims = []
        for m, mat in n.get("prims", []):
            at = {
                "POSITION": acc((m.v - pivot).astype("<f4"), 5126, "VEC3", 34962),
                "NORMAL": acc(m.n.astype("<f4"), 5126, "VEC3", 34962),
            }
            if m.c is not None:
                rgba = np.concatenate([np.clip(m.c, 0, 1), np.ones((len(m.c), 1))], 1)
                at["COLOR_0"] = acc((rgba * 65535 + 0.5).astype("<u2"), 5123, "VEC4", 34962, True)
            if m.uv is not None:
                at["TEXCOORD_0"] = acc(m.uv.astype("<f4"), 5126, "VEC2", 34962)
            p = {"attributes": at, "indices": acc(m.f.astype("<u4").ravel(), 5125, "SCALAR", 34963), "material": mat}
            if m.morph is not None:
                p["targets"] = [{"POSITION": acc(m.morph.astype("<f4"), 5126, "VEC3", 34962)}]
            prims.append(p)
        kids = [index[k["name"]] for k in nodes if k.get("parent") == n["name"]]
        if prims:  # its own child, so quantisation never moves the joint above it
            kids.append(len(nodes) + len(meshes))
            shells.append({"name": n["name"] + "_mesh", "mesh": len(meshes)})
            meshes.append({"name": n["name"], "primitives": prims})
        if kids:
            g["children"] = kids
        out.append(g)
    doc = {
        "asset": {"version": "2.0", "generator": "nojimaru sculpt"},
        "scene": 0,
        "scenes": [{"nodes": [index[n["name"]] for n in nodes if not n.get("parent")]}],
        "nodes": out + shells, "meshes": meshes, "materials": materials,
    }
    used = sorted({k for m in materials for k in m.get("extensions", {})})
    if used:
        doc["extensionsUsed"] = used
    if images:
        doc["images"] = [{"bufferView": view(b), "mimeType": "image/png"} for b in images]
        doc["samplers"] = [{"wrapS": 10497, "wrapT": 10497, "magFilter": 9729, "minFilter": 9987}]
        doc["textures"] = [{"source": i, "sampler": 0} for i in range(len(images))]
    while len(blob) % 4:
        blob.append(0)
    doc.update(accessors=accs, bufferViews=views, buffers=[{"byteLength": len(blob)}])
    j = json.dumps(doc, separators=(",", ":")).encode()
    j += b" " * (-len(j) % 4)
    with open(path, "wb") as fh:
        fh.write(struct.pack("<III", 0x46546C67, 2, 28 + len(j) + len(blob)))
        fh.write(struct.pack("<II", len(j), 0x4E4F534A) + j + struct.pack("<II", len(blob), 0x004E4942) + blob)
