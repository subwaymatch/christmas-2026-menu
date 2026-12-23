// Image-to-3D models pack their texture patches edge to edge, and shrinking the mesh nudges the
// seams, so neighbours' colours show up as dotted lines. This lays the patches out again with a
// margin around each one and repaints them from the nearest point on the full-detail model.
import sharp from 'sharp'
import { BufferAttribute, BufferGeometry, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'

const MARGIN = 9
const RIM = 1

/** Keeps the full-detail surface to paint from. Call it before simplifying. */
export function remember(prim) {
  const geo = new BufferGeometry()
  geo.setAttribute('position', new BufferAttribute(Float32Array.from(prim.getAttribute('POSITION').getArray()), 3))
  geo.setIndex(new BufferAttribute(Uint32Array.from(prim.getIndices().getArray()), 1))
  return { geo, uv: Float32Array.from(prim.getAttribute('TEXCOORD_0').getArray()) }
}

export async function repack(doc, size, dense) {
  const prim = doc.getRoot().listMeshes()[0].listPrimitives()[0]
  const uvs = prim.getAttribute('TEXCOORD_0')
  const tris = prim.getIndices().getArray()
  const n = uvs.getCount()

  // Patches are the islands of triangles that share vertices.
  const up = Uint32Array.from({ length: n }, (_, i) => i)
  const find = (i) => {
    while (up[i] !== i) i = up[i] = up[up[i]]
    return i
  }
  for (let t = 0; t < tris.length; t += 3) {
    up[find(tris[t])] = find(tris[t + 1])
    up[find(tris[t + 1])] = find(tris[t + 2])
  }
  const patches = new Map()
  for (let i = 0; i < n; i++) {
    const [u, v] = uvs.getElement(i, [])
    const p = patches.get(find(i)) ?? { u0: 9, v0: 9, u1: -9, v1: -9 }
    patches.set(find(i), { u0: Math.min(p.u0, u), v0: Math.min(p.v0, v), u1: Math.max(p.u1, u), v1: Math.max(p.v1, v) })
  }
  const list = [...patches.values()].sort((a, b) => b.v1 - b.v0 - (a.v1 - a.v0))

  // Rows of patches, tallest first; find the largest scale at which they all fit.
  const layout = (scale) => {
    let [x, y, row] = [0, 0, 0]
    for (const p of list) {
      const w = (p.u1 - p.u0) * scale + MARGIN * 2
      const h = (p.v1 - p.v0) * scale + MARGIN * 2
      if (x + w > size) [x, y, row] = [0, y + row, 0]
      if (y + h > size || w > size) return false
      Object.assign(p, { x: x + MARGIN, y: y + MARGIN })
      x += w
      row = Math.max(row, h)
    }
    return true
  }
  let [low, high] = [0, size * 2]
  for (let i = 0; i < 24; i++) {
    const mid = (low + high) / 2
    if (layout(mid)) low = mid
    else high = mid
  }
  layout(low)

  const old = Float32Array.from(uvs.getArray())
  const at = new Float32Array(n * 2)
  for (let i = 0; i < n; i++) {
    const p = patches.get(find(i))
    at[i * 2] = p.x + (old[i * 2] - p.u0) * low
    at[i * 2 + 1] = p.y + (old[i * 2 + 1] - p.v0) * low
  }

  // For every pixel of the new sheet, where on the old one its colour lives.
  const bvh = new MeshBVH(dense.geo)
  const faces = dense.geo.index.array
  const shape = dense.geo.attributes.position
  const pos = prim.getAttribute('POSITION').getArray()
  const source = new Float32Array(size * size * 2).fill(-1)
  const p = new Vector3()
  const hit = { point: new Vector3() }
  const corner = [new Vector3(), new Vector3(), new Vector3()]
  for (let t = 0; t < tris.length; t += 3) {
    const [a, b, c] = [tris[t], tris[t + 1], tris[t + 2]]
    const [ax, ay, bx, by, cx, cy] = [at[a * 2], at[a * 2 + 1], at[b * 2], at[b * 2 + 1], at[c * 2], at[c * 2 + 1]]
    const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
    if (!area) continue
    for (let y = Math.floor(Math.min(ay, by, cy)); y < Math.max(ay, by, cy); y++)
      for (let x = Math.floor(Math.min(ax, bx, cx)); x < Math.max(ax, bx, cx); x++) {
        const wb = ((x + 0.5 - ax) * (cy - ay) - (cx - ax) * (y + 0.5 - ay)) / area
        const wc = ((bx - ax) * (y + 0.5 - ay) - (x + 0.5 - ax) * (by - ay)) / area
        if (wb < 0 || wc < 0 || wb + wc > 1) continue
        const mix = (k) => pos[a * 3 + k] * (1 - wb - wc) + pos[b * 3 + k] * wb + pos[c * 3 + k] * wc
        bvh.closestPointToPoint(p.set(mix(0), mix(1), mix(2)), hit)
        const f = [0, 1, 2].map((k) => faces[hit.faceIndex * 3 + k])
        f.forEach((v, k) => corner[k].fromBufferAttribute(shape, v))
        const w = barycentric(hit.point, corner)
        const to = (y * size + x) * 2
        for (const k of [0, 1]) source[to + k] = w.reduce((s, wi, i) => s + wi * dense.uv[f[i] * 2 + k], 0)
      }
  }

  const mat = prim.getMaterial()
  for (const tex of new Set([mat.getBaseColorTexture(), mat.getMetallicRoughnessTexture()])) {
    if (!tex) continue
    const { data, info } = await sharp(tex.getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true })
    const out = new Float32Array(size * size * 3)
    const hits = new Float32Array(size * size)
    for (let i = 0; i < hits.length; i++) {
      if (source[i * 2] < 0) continue
      const u = Math.min((source[i * 2] * info.width) | 0, info.width - 1)
      const v = Math.min((source[i * 2 + 1] * info.height) | 0, info.height - 1)
      for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const from = (Math.min(Math.max(v + dy, 0), info.height - 1) * info.width + Math.min(Math.max(u + dx, 0), info.width - 1)) * 3
        for (let k = 0; k < 3; k++) out[i * 3 + k] += data[from + k]
        hits[i]++
      }
    }
    const mean = [0, 0, 0]
    let filled = 0
    for (let i = 0; i < hits.length; i++) {
      if (!hits[i]) continue
      filled++
      for (let k = 0; k < 3; k++) mean[k] += out[i * 3 + k] /= hits[i]
      hits[i] = 1
    }
    const around = (i) => [i % size && i - 1, i % size < size - 1 && i + 1, i - size, i + size].filter((j) => j > 0 && hits[j])
    // The rim of every patch already holds a neighbour's colour, so drop it and grow the inside back
    // out. Patches too thin to have an inside keep what they have.
    const rim = []
    for (let round = 0; round < RIM; round++) {
      const edge = []
      for (let i = 0; i < hits.length; i++) if (hits[i] && around(i).length < 4) edge.push(i)
      for (const i of edge) hits[i] = 0
      rim.push(...edge)
    }
    const spread = (rounds) => {
      for (let round = 0; round < rounds; round++) {
        const grown = []
        for (let i = 0; i < hits.length; i++) {
          if (hits[i]) continue
          const near = around(i)
          if (near.length) grown.push([i, [0, 1, 2].map((k) => near.reduce((s, j) => s + out[j * 3 + k], 0) / near.length)])
        }
        for (const [i, rgb] of grown) {
          out.set(rgb, i * 3)
          hits[i] = 1
        }
      }
    }
    spread(RIM + 2)
    for (const i of rim) hits[i] = 1
    spread(MARGIN)
    for (let i = 0; i < hits.length; i++) if (!hits[i]) out.set(mean.map((m) => m / filled), i * 3)
    const png = await sharp(Buffer.from(Uint8Array.from(out, Math.round)), { raw: { width: size, height: size, channels: 3 } }).png().toBuffer()
    tex.setImage(png).setMimeType('image/png')
  }
  uvs.setArray(at.map((x) => x / size))
  return { patches: list.length, scale: low / size }
}

function barycentric(p, [a, b, c]) {
  const [ab, ac, ap] = [b.clone().sub(a), c.clone().sub(a), p.clone().sub(a)]
  const [d00, d01, d11, d20, d21] = [ab.dot(ab), ab.dot(ac), ac.dot(ac), ap.dot(ab), ap.dot(ac)]
  const den = d00 * d11 - d01 * d01 || 1
  const v = (d11 * d20 - d01 * d21) / den
  const w = (d00 * d21 - d01 * d20) / den
  return [1 - v - w, v, w]
}
