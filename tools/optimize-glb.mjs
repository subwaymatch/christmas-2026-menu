// Shrinks a GLB for the web: node tools/optimize-glb.mjs in.glb out.glb [ratio] [error] [textureSize]
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, meshopt, prune, simplifyPrimitive, textureCompress, weldPrimitive } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'
import { statSync } from 'node:fs'

const [src, out, ratio = '0.3', error = '0.0004', size = '1024'] = process.argv.slice(2)
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready])
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })
const doc = await io.read(src)
const count = () =>
  doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives()).reduce((n, p) => n + p.getIndices().getCount() / 3, 0)
const before = count()
await doc.transform(
  dedup(),
  (d) => {
    for (const p of d.getRoot().listMeshes().flatMap((m) => m.listPrimitives())) {
      weldPrimitive(p)
      // Stripes and soft shade live in the vertex colours, so clothes keep every vertex.
      if (/knit|cloth/.test(p.getMaterial()?.getName() ?? '') || p.listTargets().length) continue
      simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio: +ratio, error: +error })
    }
  },
  prune(),
  textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [+size, +size], quality: 86 }),
  meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 14, quantizeNormal: 10, quantizeColor: 12 }),
)
await io.write(out, doc)
console.log(`${out}: ${before} -> ${count()} triangles, ${(statSync(out).size / 1024).toFixed(0)} KB`)
