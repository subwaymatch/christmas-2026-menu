// Turns a one-piece figure into one that can move: adds bones, works out which bone pulls which
// part of the skin, and marks the eyes so the site can close them. Positions are in model units.

const ease = (a, b, x) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1)
  return t * t * (3 - 2 * t)
}

/** Position inside an eye: (0, 0) is its middle and 1 its rim. */
function inEye({ at, r, tilt = 0 }, x, y) {
  const [c, s, dx, dy] = [Math.cos(tilt), Math.sin(tilt), x - at[0], y - at[1]]
  return [(dx * c + dy * s) / r[0], (dy * c - dx * s) / r[1]]
}

/** The x of a border, given from bottom to top, at height y. */
function follow(border, y) {
  const up = border.findIndex((p) => p[1] > y)
  if (up < 1) return border.at(up)[0]
  const [[ax, ay], [bx, by]] = [border[up - 1], border[up]]
  return ax + ((bx - ax) * (y - ay)) / (by - ay)
}

/** Distance to a bent line, and how far along it (0 to 1) the nearest point is. */
function along(p, pts) {
  const seg = pts.slice(1).map((b, i) => Math.hypot(...b.map((v, k) => v - pts[i][k])))
  const total = seg.reduce((a, b) => a + b, 0)
  let best = { d: Infinity, t: 0 }
  let before = 0
  for (let i = 0; i < seg.length; i++) {
    const a = pts[i]
    const ab = pts[i + 1].map((v, k) => v - a[k])
    const t = Math.min(Math.max(ab.reduce((s, v, k) => s + v * (p[k] - a[k]), 0) / seg[i] ** 2, 0), 1)
    const d = Math.hypot(...p.map((v, k) => v - a[k] - ab[k] * t))
    if (d < best.d) best = { d, t: (before + t * seg[i]) / total }
    before += seg[i]
  }
  return best
}

/**
 * spec.neck   { y, soft, at }          everything above y follows the head
 * spec.parts  { name: { on, line, r, from } }  a limb: starts at line[0], fades in over `from` of its length
 *              `below`, `past` and `ahead` cut it off at a height, a side or a depth
 * spec.puffs  { name: { on, at, r, max } }     a soft bulge: belly, muzzle
 * spec.eyes   [{ at: [x, y], r: [rx, ry], tilt }], spec.lid '#rrggbb',
 * spec.glints [[x, y], [x, y]], spec.brows [[[x, y], [x, y]], ...] (lower edges), spec.front (smallest z of the face). Left eye first, as you look at it.
 * spec.tears  [[[x, y], ...], ...]    paths down the cheeks, laid onto the skin; spec.onion [x, y, z, size]
 */
export function rig(doc, spec, smooth) {
  const prim = doc.getRoot().listMeshes()[0].listPrimitives()[0]
  const buffer = doc.getRoot().listBuffers()[0]
  const pos = prim.getAttribute('POSITION')
  const nor = prim.getAttribute('NORMAL')
  const n = pos.getCount()
  const bones = [
    { name: 'body', at: spec.root ?? [spec.neck.at[0], spec.neck.at[1] - 0.2, 0] },
    { name: 'head', on: 'body', at: spec.neck.at },
    ...Object.entries(spec.parts).flatMap(([name, p]) => [
      { name, on: p.on, at: p.line[0] },
      ...(p.tip ? [{ name: name + '_tip', on: name, at: p.tip }] : []),
    ]),
    ...Object.entries(spec.puffs ?? {}).map(([name, p]) => ({ name, on: p.on, at: p.at })),
  ]
  const id = Object.fromEntries(bones.map((b, i) => [b.name, i]))
  const w = bones.map(() => new Float32Array(n))

  for (let i = 0; i < n; i++) {
    const v = pos.getElement(i, [])
    let outside = 0
    const pull = {}
    for (const [name, p] of Object.entries(spec.parts)) {
      const { d, t } = along(v, p.line)
      // `below` keeps an arm from tugging at a chin that hangs over it.
      const reach = p.below === undefined ? 1 : 1 - ease(p.below - (p.edge ?? 0.012), p.below + (p.edge ?? 0.012), v[1])
      // `past` keeps a wing from tugging at the flank it lies against: only skin beyond this x belongs to it. A list of
      // [x, y] points draws a border instead, for a raised arm next to a cheek.
      const border = Array.isArray(p.past) ? follow(p.past, v[1]) : p.past
      const beyond = border === undefined ? 1 : ease(Math.abs(border), Math.abs(border) + (p.past.length ? 0.004 : 0.014), v[0] * Math.sign(border))
      const member = (1 - ease(p.r, p.r * 1.35, d)) * reach * beyond * (p.ahead === undefined ? 1 : ease(p.ahead, p.ahead + 0.014, v[2]))
      if (p.on === 'body') outside = Math.max(outside, member)
      pull[name] = member * ease(0, p.from ?? 0.4, t)
      if (p.tip) {
        pull[name + '_tip'] = member * ease(0.45, 0.9, t)
        pull[name] -= Math.min(pull[name], pull[name + '_tip'])
      }
    }
    for (const [name, p] of Object.entries(spec.puffs ?? {})) {
      const d = Math.hypot(...v.map((x, k) => x - p.at[k])) / p.r
      pull[name] = (p.max ?? 0.8) * (1 - ease(0, 1, d))
    }
    const head = ease(spec.neck.y - spec.neck.soft, spec.neck.y + spec.neck.soft, v[1]) * (1 - outside)
    const left = { head, body: 1 - head }
    const top = (b) => (b === 'head' || b === 'body' ? b : top(bones[id[b]].on))
    for (const name in pull) {
      const base = top(name)
      const got = Math.min(pull[name], 1) * left[base]
      w[id[name]][i] = got
      left[base] -= got
    }
    w[0][i] = left.body
    w[1][i] = left.head
  }

  const soft = w.map((x) => smooth(x, pos, prim.getIndices().getArray(), 4, 'mean'))
  const joints = new Uint8Array(n * 4)
  const weights = new Uint8Array(n * 4)
  for (let i = 0; i < n; i++) {
    const top = soft.map((x, b) => [x[i], b]).sort((a, b) => b[0] - a[0]).slice(0, 4)
    const sum = top.reduce((s, x) => s + x[0], 0)
    const q = top.map((x) => Math.round((x[0] / sum) * 255))
    q[0] += 255 - q.reduce((a, b) => a + b, 0)
    top.forEach((x, k) => ((joints[i * 4 + k] = q[k] ? x[1] : 0), (weights[i * 4 + k] = q[k])))
  }
  const accessor = (type, array, norm = false) => doc.createAccessor().setType(type).setArray(array).setNormalized(norm).setBuffer(buffer)
  prim.setAttribute('JOINTS_0', accessor('VEC4', joints)).setAttribute('WEIGHTS_0', accessor('VEC4', weights, true))

  // Second UV set: where a point sits inside the nearest eye. The left eye uses the left half of the
  // sheet and the right eye the right half, so they meet far from both, on the bridge of the nose.
  if (spec.eyes) {
    const uv = new Float32Array(n * 2)
    for (let i = 0; i < n; i++) {
      const [x, y, z] = pos.getElement(i, [])
      const side = +(x > (spec.eyes[0].at[0] + spec.eyes[1].at[0]) / 2)
      const e = inEye(spec.eyes[side], x, y)
      // The back of the head sits behind the eyes too: push it outwards, never to one fixed spot, or
      // the triangles joining front and back would sweep across a whole tiny eye.
      const away = z < spec.front || nor.getElement(i, [])[2] < -0.3 ? Math.max(1, 2.9 / (Math.hypot(...e) || 1)) : 1
      const [u, v] = e.map((a) => Math.min(Math.max((a * away) / 4 + 0.5, 0), 1))
      uv[i * 2] = (u + side) / 2
      uv[i * 2 + 1] = v
    }
    prim.setAttribute('TEXCOORD_1', accessor('VEC2', uv))
  }

  const skinAt = ([x, y]) => {
    let best = [Infinity, 0]
    for (let i = 0; i < n; i++) {
      const v = pos.getElement(i, [])
      if (v[2] < spec.front || nor.getElement(i, [])[2] < 0) continue
      const d = Math.hypot(v[0] - x, v[1] - y)
      if (d < best[0]) best = [d, v[2]]
    }
    return [x, y, best[1]]
  }
  const from = (v, b) => v.map((x, k) => +(x - bones[id[b]].at[k]).toFixed(4))

  const nodes = bones.map((b) => doc.createNode(b.name))
  bones.forEach((b, i) => {
    const up = b.on ? bones[id[b.on]].at : [0, 0, 0]
    nodes[i].setTranslation(b.at.map((v, k) => v - up[k]))
    if (b.on) nodes[id[b.on]].addChild(nodes[i])
  })
  const inverse = new Float32Array(bones.length * 16)
  bones.forEach((b, i) => inverse.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -b.at[0], -b.at[1], -b.at[2], 1], i * 16))
  const skin = doc.createSkin('rig').setSkeleton(nodes[0]).setInverseBindMatrices(accessor('MAT4', inverse))
  nodes.forEach((x) => skin.addJoint(x))
  const scene = doc.getRoot().listScenes()[0]
  const figure = doc.getRoot().listNodes().find((x) => x.getMesh())
  figure.setSkin(skin)
  scene.addChild(nodes[0]).setExtras({
    lid: spec.lid,
    glints: spec.glints?.flatMap(([x, y], i) => inEye(spec.eyes[i], x, y)),
    // The underside of each eyebrow as height + slope, so lids close beneath it.
    brows: spec.brows?.flatMap((ends, i) => {
      const [[ax, ay], [bx, by]] = ends.map(([x, y]) => inEye(spec.eyes[i], x, y))
      const slope = (by - ay) / (bx - ax)
      return [ay - slope * ax, slope]
    }),
    tears: spec.tears?.map((line) => line.flatMap((p) => from(skinAt(p), 'head'))),
    onion: spec.onion && [...from(spec.onion.slice(0, 3), 'body'), spec.onion[3]],
    ...spec.extras,
  })
}
