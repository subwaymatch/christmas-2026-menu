import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

let drop: THREE.SphereGeometry | undefined
const water = () =>
  new THREE.MeshStandardMaterial({ color: '#7fd0ff', emissive: '#2f8fd8', emissiveIntensity: 0.28, roughness: 0.06, transparent: true, opacity: 0.88 })

/** Tears that well up, roll down both cheeks and fall. `paths` run from the eye to the jaw, relative to the head. */
export function createTears(head: THREE.Object3D, paths: number[][]) {
  const DROPS = 4
  if (!drop) {
    drop = new THREE.SphereGeometry(1, 20, 16)
    const p = drop.attributes.position
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i)
      const slim = y > 0 ? 1 - y * y * 0.86 : 1
      p.setXYZ(i, p.getX(i) * slim, y > 0 ? y * 1.7 : y, p.getZ(i) * slim)
    }
    drop.computeVertexNormals()
  }
  const wet = water()
  const trail = water()
  trail.opacity = 0.42
  const sides = paths.map((flat, side) => {
    const points = Array.from({ length: flat.length / 3 }, (_, i) => new THREE.Vector3().fromArray(flat, i * 3))
    const curve = new THREE.CatmullRomCurve3(points)
    head.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.011, 8), trail))
    const beads = Array.from({ length: DROPS }, () => new THREE.Mesh(drop, wet))
    head.add(...beads)
    return { curve, beads, out: side ? 1 : -1 }
  })
  const at = new THREE.Vector3()
  return (t: number, sob: number) => {
    for (const { curve, beads, out } of sides)
      beads.forEach((bead, i) => {
        const age = (t * 0.42 + i / beads.length + (out > 0 ? 0.13 : 0)) % 1
        const roll = Math.min(age / 0.62, 1)
        const fall = Math.max(age - 0.62, 0) / 0.38
        curve.getPoint(roll * roll * 0.5 + roll * 0.5, at)
        bead.position.set(at.x + out * fall * 0.1, at.y - fall * fall * 0.62 + fall * 0.05, at.z + 0.008 + fall * 0.12)
        const size = 0.03 * Math.min(age * 7, 1) * (1 - THREE.MathUtils.smoothstep(fall, 0.78, 1)) * (1 + sob * 0.25)
        bead.scale.setScalar(Math.max(size, 1e-4))
      })
  }
}

/** Whatever it takes to be sent home. `spot` is [x, y, z, size], relative to the body. */
export function giveOnion(body: THREE.Object3D, [x, y, z, size]: number[]) {
  const profile = [[0, -0.86], [0.34, -0.82], [0.78, -0.56], [1, -0.08], [0.9, 0.36], [0.5, 0.7], [0.18, 0.9], [0.12, 1.22], [0.2, 1.42], [0, 1.4]]
  const skin = new THREE.LatheGeometry(new THREE.SplineCurve(profile.map(([a, b]) => new THREE.Vector2(a, b))).getPoints(36), 40)
  const p = skin.attributes.position
  const paint = new Float32Array(p.count * 3)
  const [gold, line, root] = ['#e79a3c', '#c26f22', '#f3dba6'].map((c) => new THREE.Color(c))
  const c = new THREE.Color()
  for (let i = 0; i < p.count; i++) {
    const stripe = Math.cos(Math.atan2(p.getZ(i), p.getX(i)) * 10) ** 8
    c.copy(gold).lerp(line, stripe * 0.6).lerp(root, THREE.MathUtils.smoothstep(p.getY(i), 0.8, 1.35))
    c.toArray(paint, i * 3)
  }
  skin.setAttribute('color', new THREE.BufferAttribute(paint, 3))
  const onion = new THREE.Mesh(skin, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, side: THREE.DoubleSide }))
  onion.position.set(x, y, z)
  onion.scale.setScalar(size)
  onion.rotation.set(0.16, 0, 0.12)
  onion.castShadow = onion.receiveShadow = true
  body.add(onion)
  return onion
}

/** The top of a gift box counts as high ground. Its lid is LEDGE above the floor. */
export const LEDGE = 0.56
export function giftBox() {
  const box = new THREE.Group()
  const put = (color: string, size: [number, number, number], at: [number, number, number], round: number) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(...size, 5, round), new THREE.MeshStandardMaterial({ color, roughness: 0.62 }))
    m.position.set(...at)
    m.castShadow = m.receiveShadow = true
    box.add(m)
  }
  put('#dc3a2c', [1.36, LEDGE - 0.12, 0.94], [0, (LEDGE - 0.12) / 2, 0], 0.05)
  put('#e8483a', [1.46, 0.17, 1.04], [0, LEDGE - 0.085, 0], 0.06)
  put('#f6e8cb', [0.24, LEDGE - 0.1, 0.97], [0, (LEDGE - 0.1) / 2, 0], 0.03)
  put('#f6e8cb', [0.24, 0.19, 1.07], [0, LEDGE - 0.085, 0], 0.06)
  box.position.set(0, -1.08, -0.42)
  return box
}
