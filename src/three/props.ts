import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

/** One tear per eye, taking turns: it wells up, rolls down the cheek and is gone. `paths` run from the eye to the jaw, relative to the head. */
export function createTears(head: THREE.Object3D, paths: number[][]) {
  const drop = new THREE.SphereGeometry(1, 24, 18)
  const p = drop.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i)
    const slim = y > 0 ? 1 - y * y * 0.86 : 1
    p.setXYZ(i, p.getX(i) * slim, y > 0 ? y * 1.6 : y, p.getZ(i) * slim * 0.7)
  }
  drop.computeVertexNormals()
  const water = new THREE.MeshStandardMaterial({ color: '#8ad4ff', emissive: '#2f8fd8', emissiveIntensity: 0.25, roughness: 0.15 })
  const tears = paths.map((flat) => {
    const points = Array.from({ length: flat.length / 3 }, (_, i) => new THREE.Vector3().fromArray(flat, i * 3))
    const tear = new THREE.Mesh(drop, water)
    head.add(tear)
    return { tear, curve: new THREE.CatmullRomCurve3(points) }
  })
  return (t: number) =>
    tears.forEach(({ tear, curve }, side) => {
      const age = (t * 0.36 + side * 0.5) % 1
      const roll = THREE.MathUtils.smoothstep(age, 0.22, 0.95)
      curve.getPoint(0.2 + roll * 0.76, tear.position)
      tear.scale.setScalar(Math.max(0.036 * THREE.MathUtils.smoothstep(age, 0, 0.22) * (1 - THREE.MathUtils.smoothstep(age, 0.84, 0.97)), 1e-4))
    })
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
