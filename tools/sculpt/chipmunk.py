"""Chef chipmunk, hand-sculpted. 1 unit = 100 px of the reference drawing, feet at y = 0.

usage: python chipmunk.py out.glb
"""
import io
import sys

import numpy as np
from PIL import Image

from sculpt import *

BROWN, DEEP, DARK = srgb(182, 110, 50), srgb(144, 84, 36), srgb(98, 57, 30)
LIGHT, PINK = srgb(240, 182, 104), srgb(212, 132, 98)
GREEN, CREAM = srgb(38, 92, 46), srgb(246, 228, 200)
CLOTH = srgb(250, 244, 238)

# ---------- forms ----------
fluff = union(
    round_cone((1.9, 4.45, 0.1), (2.52, 4.3, 0.12), 0.42, 0.13),
    round_cone((1.9, 3.95, 0.3), (2.5, 3.84, 0.2), 0.5, 0.17),
    k=0.05,
)
skull = union(
    ellipsoid((0, 4.78, 0), (2.08, 1.5, 1.75)),
    mirror(ellipsoid((1.12, 3.88, 0.35), (1.42, 0.98, 1.3))),
    k=0.75,
)
skull = union(skull, ellipsoid((0, 3.72, 1.15), (1.15, 0.72, 0.85)), k=0.6)
skull = union(skull, mirror(fluff), k=0.16)

EYE, EYE_R = (0.93, 4.55), 0.66
eye_z = float(surface_z(skull, [EYE[0]], [EYE[1]])[0]) - 0.4
eye_c = (EYE[0], EYE[1], eye_z)
head = skull


def on_face(pts, lift=0.0):
    pts = np.asarray(pts, F)
    return np.column_stack([pts, surface_z(skull, pts[:, 0], pts[:, 1]) + lift])




def curve(pts, radii, n):
    """Resample a few control points into a smooth worm."""
    from scipy.interpolate import CubicSpline

    t = np.linspace(0, 1, len(pts))
    u = np.linspace(0, 1, n)
    return CubicSpline(t, np.asarray(pts, float))(u).astype(F), np.interp(u, t, radii) if n < 9 else np.maximum(CubicSpline(t, radii)(u), 0.03)


brow_pts, brow_r = curve(on_face([(0.36, 4.88), (0.8, 5.05), (1.2, 5.22), (1.5, 5.12)], [-0.02, -0.05, -0.17, -0.3]), [0.19, 0.26, 0.3, 0.2], 12)
brow = chain(brow_pts, brow_r, k=0.03)

ear = subtract(
    ellipsoid((1.72, 5.92, -0.15), (0.44, 0.58, 0.26), rot(z=-14)),
    ellipsoid((1.74, 5.86, 0.12), (0.27, 0.41, 0.24), rot(z=-14)),
    k=0.12,
)
nose = union(
    ellipsoid((0, 4.2, 0), (0.38, 0.2, 0.27)), ellipsoid((0, 4.05, -0.02), (0.19, 0.17, 0.2)), k=0.26
)
nz = float(surface_z(skull, [0.0], [4.15])[0]) + 0.08
nose_at = lambda p: nose(p - V(0, 0, nz))

torso = union(ellipsoid((0, 1.75, 0), (1.82, 1.32, 1.42)), ellipsoid((0, 2.7, 0), (1.35, 0.7, 1.05)), k=0.6)
arm = chain(*curve([(1.6, 2.4, 0.12), (1.96, 1.85, 0.25), (2.0, 1.4, 0.36), (1.86, 1.2, 0.46)], [0.42, 0.42, 0.37, 0.31], 10), k=0.03)
arm = union(
    arm,
    round_cone((1.72, 1.52, 0.56), (1.62, 1.32, 0.66), 0.17, 0.15),
    round_cone((1.84, 1.3, 0.62), (1.77, 1.08, 0.64), 0.2, 0.17),
    round_cone((2.02, 1.3, 0.46), (1.95, 1.05, 0.46), 0.22, 0.19),
    k=0.13,
)
turn = rot(y=16)
foot_local = union(
    ellipsoid((0, 0.3, 0), (0.6, 0.31, 0.78)), ellipsoid((0, 0.5, -0.35), (0.52, 0.42, 0.5)), k=0.3
)
toes = union(*[ellipsoid((x, 0.29, z), (0.25, 0.29, 0.42)) for x, z in ((-0.36, 0.36), (0, 0.46), (0.36, 0.36))], k=0.045)
foot_local = union(foot_local, toes, k=0.14)
foot = lambda p: foot_local((p - V(0.98, 0, 0.35)) @ turn)

tail_pts, tail_r = curve(
    [(-0.4, 0.95, -0.85), (-1.45, 0.92, -1.25), (-2.25, 1.5, -1.35), (-2.55, 2.35, -1.25), (-2.72, 2.72, -0.95), (-2.95, 2.35, -0.72)],
    [0.3, 0.4, 0.48, 0.6, 0.56, 0.4], 26,
)
tail = chain(tail_pts, tail_r, k=0.03)

HAT_Y = 6.02
tilt = rot(x=-7)
hat_in = lambda p: (p - V(0, HAT_Y, 0.02)) @ tilt


def band_local(p):
    r = np.hypot(p[:, 0], p[:, 2] * 1.08)
    wall = np.abs(r - (1.3 - 0.07 * p[:, 1])) - 0.07
    q = np.stack([wall, np.abs(p[:, 1]) - 0.4], 1)
    return length(np.maximum(q, 0)) + np.minimum(q.max(1), 0) - 0.05


lobes = [ellipsoid((1.0 * np.cos(a), 0.9 + 0.12 * np.sin(a), 0.92 * np.sin(a)), (0.72, 0.8, 0.7)) for i, a in enumerate(np.arange(7) * 2 * np.pi / 7 + np.pi / 2 + np.pi / 7)]
puff_local = union(union(*lobes, k=0.07), ellipsoid((0, 1.15, 0), (0.9, 0.62, 0.85)), ellipsoid((0, 0.42, 0), (1.22, 0.3, 1.12)), k=0.16)
band = lambda p: band_local(hat_in(p))
puff = lambda p: puff_local(hat_in(p))

RING_Y, RING = 2.62, (1.62, 1.42)


def ring_sdf(p):
    q = np.stack([p[:, 0] / RING[0], p[:, 2] / RING[1]], 1)
    r = np.linalg.norm(q, axis=1)
    return np.sqrt(((r - 1) * 1.5 / 0.42) ** 2 + ((p[:, 1] - RING_Y) / 0.47) ** 2) * 0.42 - 0.42


drop = np.array([(0.98, 2.55, 1.0), (1.03, 2.15, 1.32), (1.1, 1.78, 1.5), (1.18, 1.38, 1.52), (1.25, 1.02, 1.46)], F)
drop_sdf = chain(drop, [0.3, 0.32, 0.32, 0.32, 0.3])

scene = union(
    head, mirror(sphere(eye_c, EYE_R)), mirror(brow), mirror(ear), nose_at, torso, mirror(arm), mirror(foot), tail, band, puff, ring_sdf,
)

# ---------- colour borders ----------
blob = lambda p, c, r, a=0: ellipsoid((*c, 0), (*r, 50), rot(z=a))(np.column_stack([p[:, 0], p[:, 1], np.zeros(len(p), F)]))


def face_light(p):
    q = p.copy()
    q[:, 0] = np.abs(q[:, 0])
    patch = blob(q, (1.0, 4.78), (0.68, 0.74), 12)
    top = np.interp(q[:, 0], [0, 0.3, 0.62, 1.2, 1.7, 2.15, 2.6], [3.98, 4.12, 4.24, 4.32, 4.44, 4.44, 4.12])
    cheeks = q[:, 1] - top
    h = np.maximum(0.25 - np.abs(patch - cheeks), 0) / 0.25
    d = np.minimum(patch, cheeks) - h * h * 0.0625
    return np.maximum(d, -(p[:, 2] + 0.15 + 0.5 * (4.6 - p[:, 1])))


def face_dark(p):
    q = p.copy()
    q[:, 0] = np.abs(q[:, 0])
    flat = np.column_stack([q[:, :2], np.zeros(len(q), F)])
    fore = round_cone((0.56, 6.3, 0), (0.24, 5.1, 0), 0.25, 0.02)(flat)
    side = round_cone((1.78, 4.64, 0), (2.75, 4.38, 0), 0.12, 0.15)(flat)
    spine = np.where(p[:, 2] < -0.5, np.abs(p[:, 0]) - 0.2, 9)
    return np.minimum(np.minimum(np.where(p[:, 2] < -0.5, 9, fore), side), spine)


belly = lambda p: np.where(p[:, 2] > 0, blob(p, (0, 1.42), (0.98, 1.2)), 9.0)
back = lambda p: np.where(p[:, 2] < 0, np.minimum(np.abs(p[:, 0]) - 0.16, np.abs(np.abs(p[:, 0]) - 0.75) - 0.14), 9.0)
shift = lambda pts, d: [tuple(np.array(a) + d) for a in pts]
tail_edge = lambda p: -chain(shift(tail_pts, (0.1, 0.17, -0.04)), tail_r * 0.985, k=0.03)(p)


def shaded(top, low, y0, y1):
    """Vertical colour drift, the way the reference darkens towards the ground."""
    return lambda v: low + (top - low) * np.clip((v[:, 1:2] - y0) / (y1 - y0), 0, 1)


fur_body = shaded(BROWN, DEEP, 0.3, 2.6)
fur_light = shaded(LIGHT, srgb(216, 152, 86), 2.9, 4.6)


def flip(m):
    s = V(-1, 1, 1)
    return Mesh(m.v * s, m.f[:, ::-1], m.n * s, m.c, m.uv)


# ---------- thin lines and knitwear ----------
def tube(pts, r, colour):
    t = np.gradient(pts, axis=0)
    t /= length(t)[:, None]
    fu = np.cross(t, V(0, 0, 1))
    fu /= length(fu)[:, None]
    fv = np.cross(t, fu)
    a = np.linspace(0, 2 * np.pi, 11)
    ends = np.sin(np.linspace(0, np.pi, len(pts))) ** 0.35
    sec = lambda i: np.stack([np.cos(a), np.sin(a)], 1) * r * max(ends[i], 0.05)
    return sweep(pts, fu, fv, sec, np.tile(colour, (len(pts), 1)))


def mouth():
    x = np.linspace(-1, 1, 41)
    frown = on_face(np.column_stack([x * 0.47, 3.68 - 0.3 * np.abs(x) ** 2.1]), 0.005)
    smile = on_face(np.column_stack([x * 0.52, 3.55 + 0.24 * np.abs(x) ** 2.0]), 0.005)
    a, b = tube(frown, 0.028, srgb(74, 34, 18)), tube(smile, 0.03, srgb(74, 34, 18))
    a.morph = b.v - a.v
    y = np.linspace(4.0, 3.67, 14)
    line = tube(on_face(np.column_stack([y * 0, y]), 0.0), 0.024, srgb(74, 34, 18))
    line.morph = np.zeros_like(line.v)
    line.morph[:, 1] = np.clip((4.0 - line.v[:, 1]) / 0.33, 0, 1) * -0.12
    return merge([a, line])


def eye_rim(n=72):
    """Dark line exactly where the eyeball breaks through the face."""
    N = gradient(skull, on_face([EYE]).astype(F))[0]
    U = np.cross(V(0, 1, 0), N)
    U /= np.linalg.norm(U)
    W = np.cross(N, U)
    a = np.linspace(0, 2 * np.pi, n + 1)
    around = np.cos(a)[:, None] * U + np.sin(a)[:, None] * W
    lo, hi = np.zeros(n + 1), np.full(n + 1, 2.2)
    at = lambda t: (V(*eye_c) + EYE_R * (np.cos(t)[:, None] * N + np.sin(t)[:, None] * around)).astype(F)
    for _ in range(24):
        mid = (lo + hi) / 2
        out = skull(at(mid)) > 0
        lo, hi = np.where(out, mid, lo), np.where(out, hi, mid)
    path = at(lo)
    fu = path - V(*eye_c)
    fu /= length(fu)[:, None]
    t = np.roll(path[:-1], -1, 0) - np.roll(path[:-1], 1, 0)
    t = np.concatenate([t, t[:1]])
    fv = np.cross(t, fu)
    fv /= length(fv)[:, None]
    q = np.linspace(0, 2 * np.pi, 11)
    sec = np.stack([np.cos(q) * 0.034, np.sin(q) * 0.052], 1)
    return sweep(path, fu, fv, lambda i: sec, np.tile(srgb(66, 32, 18), (n + 1, 1)))


def rounded(w, h, n=40, e=2.6):
    a = np.linspace(0, 2 * np.pi, n + 1)
    c, s = np.cos(a), np.sin(a)
    return np.stack([w * np.sign(c) * np.abs(c) ** (2 / e), h * np.sign(s) * np.abs(s) ** (2 / e)], 1)


def stripes(t, edges):
    """Doubled rows at each edge keep the stripe borders razor sharp."""
    t = np.unique(np.concatenate([t, *[(e - 1e-3, e + 1e-3) for e in edges if t[0] < e < t[-1]]]))
    return t, np.array([(GREEN, CREAM)[np.searchsorted(edges, x) % 2] for x in t])


def scarf_ring():
    k = 14
    t, col = stripes(np.linspace(0, 1, 141), (np.arange(k) + 0.5) / k)
    a = t * 2 * np.pi + np.pi / 2
    wob = 0.03 * np.sin(5 * a)
    path = np.column_stack([RING[0] * np.cos(a), RING_Y + wob - 0.1 * np.sin(a), RING[1] * np.sin(a)])
    out = np.column_stack([np.cos(a), 0 * a, np.sin(a)])
    up = np.tile([0, 1, 0], (len(a), 1))
    return sweep(path, out, up, lambda i: rounded(0.42, 0.47), col, uv_scale=1.55)


def scarf_drop():
    from scipy.interpolate import CubicSpline

    s = CubicSpline(np.linspace(0, 1, len(drop)), drop)
    t, col = stripes(np.linspace(0, 1, 40), [0.42, 0.72])
    path = s(t)
    d = s(t, 1)
    d /= np.linalg.norm(d, axis=1)[:, None]
    fu = np.tile([1.0, 0, -0.42], (len(t), 1))
    fu -= (fu * d).sum(1)[:, None] * d
    fu /= np.linalg.norm(fu, axis=1)[:, None]
    fv = np.cross(d, fu)
    slab = sweep(path, fu, fv, lambda i: rounded(0.53, 0.13, e=3.2), col, uv_scale=1.55)
    slab.uv = slab.uv[:, ::-1] * V(1, -1)
    ms = [slab]
    for j, x in enumerate(np.linspace(-0.45, 0.45, 8)):
        top = path[-1] + fu[-1] * x
        sway = 0.035 * np.sin(j * 2.1)
        p = np.linspace(0, 1, 14)[:, None]
        pts = top + p * (d[-1] * (0.42 + 0.03 * np.cos(j * 1.7)) + fu[-1] * (x * 0.12 + sway))
        r = 0.066 * np.sqrt(np.clip(1 - np.clip((p[:, 0] - 0.86) / 0.14, 0, 1) ** 2, 0.004, 1))
        q = np.linspace(0, 2 * np.pi, 13)
        ms.append(sweep(pts, np.tile(fu[-1], (14, 1)), np.tile(fv[-1], (14, 1)), lambda i: np.stack([np.cos(q), np.sin(q)], 1) * r[i], np.tile(GREEN, (14, 1)), uv_scale=1.55))
    return merge(ms)


def knit_maps(n=512, cols=6, rows=6):
    """Tileable stockinette: V-shaped stitches as a height field -> normal + shade maps."""
    y, x = np.mgrid[0:n, 0:n] / n
    best = np.zeros((n, n))
    for dc in (-1, 0, 1):
        for dr in (-1, 0, 1, 2):
            for side in (-1, 1):
                u, w = x * cols, y * rows
                cu = np.floor(u) + 0.5 + dc + side * 0.235
                cw = np.floor(w) + 0.5 + dr
                a, b = u - cu, w - cw
                th = side * 0.36
                s, c = np.sin(th), np.cos(th)
                p, q = a * c - b * s, a * s + b * c
                e = (p / 0.235) ** 2 + (q / 0.95) ** 2
                ply = 0.05 * np.sin((q * 3.2 + p * 3) * 2 * np.pi)
                best = np.maximum(best, np.sqrt(np.clip(1 - e, 0, 1)) * (1 + ply))
    gx = (np.roll(best, -1, 1) - np.roll(best, 1, 1)) * n / cols * 0.17
    gy = (np.roll(best, -1, 0) - np.roll(best, 1, 0)) * n / rows * 0.17
    nrm = np.dstack([-gx, gy, np.ones_like(gx)])
    nrm /= np.linalg.norm(nrm, axis=2, keepdims=True)
    shade = np.clip(0.42 + 0.58 * best ** 0.8, 0, 1)
    out = []
    for img in ((nrm * 0.5 + 0.5) * 255, np.dstack([shade * 255] * 3)):
        b = io.BytesIO()
        Image.fromarray(img.round().astype("u1")).save(b, "PNG", optimize=True)
        out.append(b.getvalue())
    return out


# ---------- build ----------
def both(name, mesh, pivot, parent, mat):
    px = (-pivot[0], *pivot[1:])
    return [
        {"name": name + "_R", "pivot": pivot, "parent": parent, "prims": [(mesh, mat)]},
        {"name": name + "_L", "pivot": px, "parent": parent, "prims": [(flip(mesh), mat)]},
    ]


FUR, SOFT, GLOSS, EYE_M, KNIT = range(5)
materials = [
    {"name": n, "pbrMetallicRoughness": {"baseColorFactor": [1, 1, 1, 1], "metallicFactor": 0, "roughnessFactor": r}}
    for n, r in (("fur", 0.82), ("cloth", 0.92), ("gloss", 0.34), ("eye", 0.16), ("knit", 1.0))
]
for i in (FUR, SOFT, KNIT):  # fabric barely mirrors the room; full gloss greys the colour
    materials[i]["extensions"] = {"KHR_materials_specular": {"specularFactor": 0.25}}
materials[KNIT]["normalTexture"] = {"index": 0, "scale": 1.0}
materials[KNIT]["pbrMetallicRoughness"]["baseColorTexture"] = {"index": 1}


def build(out):
    shade = lambda m, **k: occlude(m, scene, **k)
    m_head = shade(paint(polygonise(head, (-2.9, 2.6, -2), (2.9, 6.5, 2.4), 0.042), fur_body, (face_light, fur_light), (face_dark, DARK)))
    m_brow = shade(paint(polygonise(brow, (0.0, 4.4, -0.2), (2.3, 5.8, 2.4), 0.035), LIGHT), strength=0.55)
    m_ear = shade(paint(polygonise(ear, (1.0, 5.1, -0.6), (2.4, 6.7, 0.4), 0.032), BROWN, (ellipsoid((1.74, 5.86, 0.12), (0.275, 0.415, 0.245), rot(z=-14)), PINK)))
    m_nose = paint(polygonise(nose_at, (-0.5, 3.7, nz - 0.4), (0.5, 4.6, nz + 0.4), 0.024), srgb(112, 56, 38))
    m_body = shade(paint(polygonise(torso, (-2, 0.3, -1.6), (2, 3.6, 1.6), 0.05), fur_body, (belly, shaded(LIGHT, srgb(214, 150, 84), 0.4, 1.8)), (back, DARK)))
    m_arm = shade(paint(polygonise(arm, (1.0, 0.7, -0.5), (2.6, 3.0, 1.1), 0.035), fur_body), strength=0.8)
    m_foot = shade(paint(polygonise(foot, (0.1, -0.1, -0.7), (2.1, 1.1, 1.6), 0.036), shaded(BROWN, DEEP, 0, 0.6)))
    m_tail = shade(paint(polygonise(tail, (-3.5, 0.3, -2.1), (-0.1, 3.5, -0.2), 0.05), DARK, (tail_edge, shaded(BROWN, DEEP, 0.5, 2.4))))
    m_band = shade(paint(polygonise(band, (-1.7, 5.3, -1.6), (1.7, 6.8, 1.6), 0.055), CLOTH), strength=0.7)
    m_puff = shade(paint(polygonise(puff, (-2, 6.0, -2), (2, 7.9, 2), 0.06), CLOTH), strength=1.25, reach=0.8)

    # Eyes are true spheres so the gaze can follow the pointer.
    eyeball = sphere(eye_c, EYE_R)
    ray = lambda deg, d=(0, 0, 1): (lambda p: np.cos(np.radians(deg)) - (p - V(*eye_c)) @ V(*d) / EYE_R)
    m_eye = paint(polygonise(eyeball, np.array(eye_c) - 0.7, np.array(eye_c) + 0.7, 0.028), srgb(250, 238, 220), (ray(35), srgb(98, 46, 18)), (ray(27), srgb(26, 14, 8)))
    m_eye.c *= np.clip(1.15 - 0.6 * np.clip((m_eye.v[:, 1:2] - eye_c[1] - 0.05) / 0.4, 0, 1), 0, 1)
    glint = sphere((eye_c[0] - 0.13, eye_c[1] + 0.17, eye_z + 0.605), 0.066)
    m_glint = paint(polygonise(glint, np.array(eye_c) + (-0.3, 0, 0.4), np.array(eye_c) + (0.1, 0.4, 0.75), 0.012), srgb(255, 250, 242))
    # Parked behind the eyeball; the rig rolls it over the top to blink.
    lid = lambda p: np.maximum(np.abs(length(p - V(*eye_c)) - (EYE_R + 0.03)) - 0.018, p[:, 2] - eye_c[2] + 0.05)
    m_lid = paint(polygonise(lid, np.array(eye_c) - 0.75, np.array(eye_c) + 0.75, 0.03), srgb(214, 150, 88))

    m_ring, m_drop = scarf_ring(), scarf_drop()
    occlude(m_ring, union(head, torso, mirror(arm)), strength=1.0)
    occlude(m_drop, union(torso, mirror(arm), ring_sdf), strength=0.7)

    neck, chin = (0, 2.9, 0), (0, 3.1, 0)
    ec, gl = eye_c, tuple(np.array(eye_c))
    nodes = [
        {"name": "body", "pivot": (0, 1.7, 0), "prims": [(m_body, FUR)]},
        {"name": "head", "pivot": chin, "parent": "body", "prims": [(m_head, FUR)]},
        {"name": "nose", "pivot": (0, 4.15, nz), "parent": "head", "prims": [(m_nose, GLOSS)]},
        {"name": "mouth", "pivot": (0, 3.6, nz), "parent": "head", "prims": [(mouth(), SOFT)]},
        {"name": "hat", "pivot": (0, HAT_Y, 0), "parent": "head", "prims": [(m_band, SOFT), (m_puff, SOFT)]},
        {"name": "scarf", "pivot": neck, "parent": "body", "prims": [(m_ring, KNIT)]},
        {"name": "scarf_end", "pivot": tuple(drop[0]), "parent": "body", "prims": [(m_drop, KNIT)]},
        {"name": "tail", "pivot": (-0.7, 0.95, -1.0), "parent": "body", "prims": [(m_tail, FUR)]},
        *both("eye", m_eye, ec, "head", EYE_M),
        *both("rim", eye_rim(), ec, "head", SOFT),
        *both("lid", m_lid, ec, "head", FUR),
        *both("brow", m_brow, tuple(brow_pts[2]), "head", FUR),
        *both("ear", m_ear, (1.5, 5.5, -0.15), "head", FUR),
        *both("arm", m_arm, (1.55, 2.5, 0.1), "body", FUR),
        *both("foot", m_foot, (0.95, 0.7, 0), "body", FUR),
        {"name": "glint_R", "pivot": gl, "parent": "head", "prims": [(m_glint, EYE_M)]},
        # Both highlights sit on the same side: there is one lamp in the room.
        {"name": "glint_L", "pivot": (-ec[0], *ec[1:]), "parent": "head", "prims": [(Mesh(m_glint.v - V(2 * ec[0], 0, 0), m_glint.f, m_glint.n, m_glint.c), EYE_M)]},
    ]
    write_glb(out, nodes, materials, knit_maps())
    print(out, "triangles:", sum(len(m.f) for n in nodes for m, _ in n["prims"]))


if __name__ == "__main__":
    build(sys.argv[1])
