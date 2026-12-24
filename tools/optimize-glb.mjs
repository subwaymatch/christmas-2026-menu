// Shrinks a GLB for the web: node tools/optimize-glb.mjs in.glb out.glb [ratio] [error] [textureSize] [shade] [rig.json]
// shade (0 to 1) bakes soft contact shadows into the vertex colours; image-to-3D models come out flat without it.
// rig.json (see rig.mjs) adds bones and eyelids so the figure can move.
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, KHRMaterialsSpecular } from '@gltf-transform/extensions'
import { dedup, meshopt, prune, simplifyPrimitive, textureCompress, weldPrimitive } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'
import { readFileSync, statSync } from 'node:fs'
import { BufferAttribute, BufferGeometry, DoubleSide, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { remember, repack } from './repack.mjs'
import { rig } from './rig.mjs'

const [src, out, ratio = '0.3', error = '0.0004', size = '1024', shade = '0', spec] = process.argv.slice(2)
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready])
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })
const doc = await io.read(src)
const count = () =>
  doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives()).reduce((n, p) => n + p.getIndices().getCount() / 3, 0)
const before = count()
let dense
await doc.transform(
  dedup(),
  (d) => {
    for (const p of d.getRoot().listMeshes().flatMap((m) => m.listPrimitives())) {
      weldPrimitive(p)
      // Stripes and soft shade live in the vertex colours, so clothes keep every vertex.
      if (/knit|cloth/.test(p.getMaterial()?.getName() ?? '') || p.listTargets().length) continue
      if (+shade) dense = remember(p)
      simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio: +ratio, error: +error })
    }
  },
  (d) => +shade && bakeShade(d, +shade),
  (d) => +shade && deepen(d),
  (d) => +shade && repack(d, +size, dense),
  prune(),
  (d) => spec && rig(d, JSON.parse(readFileSync(spec, 'utf8')), smooth),
  textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [+size, +size], quality: 86 }),
  meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 14, quantizeNormal: 10, quantizeColor: 12 }),
)
await io.write(out, doc)
console.log(`${out}: ${before} -> ${count()} triangles, ${(statSync(out).size / 1024).toFixed(0)} KB`)

/** Darkens each vertex by how much of the sky around it is blocked, with a warm brown rather than grey. */
function bakeShade(d, amount) {
  // Fur and wool barely shine; full reflections wash the colours out.
  const matte = d.createExtension(KHRMaterialsSpecular).createSpecular().setSpecularFactor(0.25)
  for (const m of d.getRoot().listMaterials()) m.setExtension('KHR_materials_specular', matte)
  const RAYS = 128
  const dirs = Array.from({ length: RAYS }, (_, i) => {
    const y = 1 - (2 * i + 1) / RAYS
    const a = i * 2.399963
    return new Vector3(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y))
  })
  for (const p of d.getRoot().listMeshes().flatMap((m) => m.listPrimitives())) {
    const pos = p.getAttribute('POSITION')
    const nor = p.getAttribute('NORMAL')
    const geo = new BufferGeometry()
    geo.setAttribute('position', new BufferAttribute(Float32Array.from(pos.getArray()), 3))
    geo.setIndex(new BufferAttribute(Uint32Array.from(p.getIndices().getArray()), 1))
    geo.computeBoundingBox()
    const height = geo.boundingBox.max.y - geo.boundingBox.min.y
    const reach = height * 0.5
    const bvh = new MeshBVH(geo)
    let dark = new Float32Array(pos.getCount())
    const n = new Vector3()
    const ray = new Ray()
    for (let i = 0; i < pos.getCount(); i++) {
      n.fromArray(nor.getElement(i, []))
      ray.origin.fromArray(pos.getElement(i, [])).addScaledVector(n, height * 0.004)
      let open = 0
      let all = 0
      for (const dir of dirs) {
        const w = dir.dot(n)
        if (w <= 0.05) continue
        ray.direction.copy(dir)
        const hit = bvh.raycastFirst(ray, DoubleSide)
        all += w
        open += w * (hit ? Math.min(hit.distance / reach, 1) ** 0.8 : 1)
      }
      dark[i] = all ? 1 - open / all : 0
    }
    dark = smooth(dark, pos, p.getIndices().getArray(), 3)
    const color = Float32Array.from({ length: dark.length * 3 }, (_, i) => 1 - Math.min(dark[(i / 3) | 0] * amount, 0.9) * [0.72, 0.92, 1][i % 3])
    p.setAttribute('COLOR_0', d.createAccessor().setType('VEC3').setArray(color).setBuffer(d.getRoot().listBuffers()[0]))
  }
}

/** Averages values along edges. Vertices split by texture seams share one value, so seams stay invisible. */
function smooth(values, pos, tris, rounds, shared = 'max') {
  const ids = new Map()
  const id = Uint32Array.from(values, (_, i) => {
    const key = pos.getElement(i, []).map((v) => v.toFixed(5)).join()
    if (!ids.has(key)) ids.set(key, ids.size)
    return ids.get(key)
  })
  let v = new Float32Array(ids.size)
  if (shared === 'max') id.forEach((k, i) => (v[k] = Math.max(v[k], values[i])))
  else id.forEach((k, i) => (v[k] = values[i]))
  for (let r = 0; r < rounds; r++) {
    const sum = v.map((x) => x * 2)
    const n = new Float32Array(v.length).fill(2)
    for (let t = 0; t < tris.length; t += 3)
      for (let e = 0; e < 3; e++) {
        const a = id[tris[t + e]]
        const b = id[tris[t + ((e + 1) % 3)]]
        sum[a] += v[b]
        sum[b] += v[a]
        n[a]++
        n[b]++
      }
    v = sum.map((x, i) => x / n[i])
  }
  return values.map((_, i) => v[id[i]])
}

/** These models are painted for flat light. Darker darks bring back the eyes and stripes of the drawing. */
async function deepen(d) {
  for (const t of new Set(d.getRoot().listMaterials().map((m) => m.getBaseColorTexture())))
    if (t) t.setImage(await sharp(t.getImage()).linear(1.2, -22).png().toBuffer()).setMimeType('image/png')
}
