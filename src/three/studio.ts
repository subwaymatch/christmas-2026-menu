import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'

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
  return hit.then((s) => clone(s) as THREE.Group)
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
    if (!m.isMesh) return
    m.castShadow = m.receiveShadow = true
    m.frustumCulled = false // bones move the skin outside its original bounds
  })
  const out = new THREE.Group()
  out.add(wrap)
  return out
}
