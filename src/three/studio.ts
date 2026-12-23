import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const cache = new Map<string, Promise<THREE.Group>>()

/** Loads a GLB once; every caller gets its own clone sharing geometry and textures. */
export function loadModel(url: string) {
  let hit = cache.get(url)
  if (!hit) {
    hit = loader.loadAsync(url).then((g) => g.scene)
    hit.catch(() => cache.delete(url))
    cache.set(url, hit)
  }
  return hit.then((s) => s.clone(true))
}

/** A white photo studio: big warm softbox above, cool fill, bright floor bounce. */
export function studioEnvironment(renderer: THREE.WebGLRenderer) {
  const room = new THREE.Scene()
  const panel = (color: string, power: number, size: [number, number], at: [number, number, number]) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(...size),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }),
    )
    m.position.set(...at)
    m.lookAt(0, 0, 0)
    room.add(m)
  }
  room.background = new THREE.Color('#d9d2cb').multiplyScalar(0.62)
  panel('#fff3e2', 6.5, [6, 4], [-3.5, 6.5, 5])
  panel('#ffffff', 2.4, [4, 7], [7, 2.5, 3])
  panel('#ffe9d2', 1.5, [14, 14], [0, -7, 0])
  panel('#e8f0ff', 3.2, [5, 5], [2, 5, -7])
  const pmrem = new THREE.PMREMGenerator(renderer)
  const target = pmrem.fromScene(room, 0.03)
  pmrem.dispose()
  return target.texture
}

export function studioLights(scale = 1) {
  const g = new THREE.Group()
  const key = new THREE.DirectionalLight('#fff1de', 1.7)
  key.position.set(-3.2, 6, 6).multiplyScalar(scale)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.radius = 7
  key.shadow.blurSamples = 12
  key.shadow.bias = -0.0006
  key.shadow.normalBias = 0.03 * scale
  const c = key.shadow.camera
  c.left = c.bottom = -2.4 * scale
  c.right = c.top = 2.4 * scale
  c.near = 0.5 * scale
  c.far = 16 * scale
  const rim = new THREE.DirectionalLight('#ffffff', 0.9)
  rim.position.set(4, 4, -5).multiplyScalar(scale)
  g.add(key, rim)
  return g
}

/** Centres a model on the origin and scales it to unit height. */
export function normalise(model: THREE.Object3D, height = 1) {
  const wrap = new THREE.Group()
  wrap.add(model)
  model.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(model)
  const s = height / (box.max.y - box.min.y)
  const mid = box.getCenter(new THREE.Vector3())
  wrap.scale.setScalar(s)
  model.position.sub(mid)
  model.traverse((o) => {
    const m = o as THREE.Mesh
    if (m.isMesh) m.castShadow = m.receiveShadow = true
  })
  const out = new THREE.Group()
  out.add(wrap)
  return out
}

/** Short-pile felt: grain in object space, so sculpted meshes need no textures. */
export function addFelt(model: THREE.Object3D) {
  model.traverse((o) => {
    const mat = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined
    if (!mat || (mat.name !== 'fur' && mat.name !== 'cloth') || mat.userData.felt) return
    mat.userData.felt = true
    const amount = mat.name === 'fur' ? 0.16 : 0.08
    mat.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vFelt;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFelt = position;')
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vFelt;
          float h31(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
          float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
            return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
                       mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
          float pile(vec3 p){ return n3(p * vec3(46., 17., 46.)) * .55 + n3(p * vec3(95., 34., 95.)) * .45; }`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          vec3 fq = vFelt * FELT_SCALE; float e = .009;
          float f0 = pile(fq);
          vec3 fg = vec3(pile(fq + vec3(e,0,0)) - f0, pile(fq + vec3(0,e,0)) - f0, pile(fq + vec3(0,0,e)) - f0) / e;
          float near = clamp(1. - length(fwidth(fq)) * 14., 0., 1.);
          normal = normalize(normal - (normalMatrixF * fg) * ${(amount * 0.02).toFixed(4)} * near);
          diffuseColor.rgb *= 1. + (f0 - .5) * ${amount.toFixed(2)} * near;`,
        )
        .replace('void main() {', 'uniform mat3 normalMatrix;\n#define normalMatrixF normalMatrix\n#define FELT_SCALE 1.\nvoid main() {')
    }
    mat.needsUpdate = true
  })
}
