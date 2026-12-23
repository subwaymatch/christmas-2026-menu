import * as THREE from 'three'

const damp = THREE.MathUtils.damp

/**
 * Brings a model to life. Sculpted models expose named joints (head, eye_L, tail…) and
 * get a full performance; single-piece models still float, sway, hop and squash.
 */
export function createRig(root: THREE.Object3D, seed = 0) {
  const joint = (name: string) => root.getObjectByName(name)
  const pair = (name: string) => [joint(name + '_L'), joint(name + '_R')] as const
  const rest = new Map<THREE.Object3D, { r: THREE.Euler; p: THREE.Vector3 }>()
  root.traverse((o) => rest.set(o, { r: o.rotation.clone(), p: o.position.clone() }))
  const pose = (o: THREE.Object3D | undefined, x = 0, y = 0, z = 0) => {
    if (!o) return
    const r = rest.get(o)!.r
    o.rotation.set(r.x + x, r.y + y, r.z + z)
  }

  const head = joint('head')
  const [eyeL, eyeR] = pair('eye')
  const lids = pair('lid')
  const brows = pair('brow')
  const arms = pair('arm')
  const ears = pair('ear')
  const feet = pair('foot')
  const mouth: THREE.Mesh[] = []
  joint('mouth')?.traverse((o) => (o as THREE.Mesh).morphTargetInfluences && mouth.push(o as THREE.Mesh))

  const s = { mood: 0, lookX: 0, lookY: 0, hop: 9, nextBlink: 1.6 + seed, spin: 0, spinV: 0 }

  return {
    hop: () => void (s.hop = 0),
    drag: (dx: number) => {
      s.spin += dx
      s.spinV = dx * 40
    },
    /** Returns how high the model is floating, for the shadow. */
    update(t: number, dt: number, input: { mood: number; x: number; y: number; dragging: boolean; still: boolean }) {
      const k = t + seed * 7.3
      const live = input.still ? 0 : 1
      s.mood = damp(s.mood, input.mood, 3.5, dt)
      s.lookX = damp(s.lookX, input.x, 5, dt)
      s.lookY = damp(s.lookY, input.y, 5, dt)
      s.hop += dt

      if (!input.dragging) {
        s.spin += s.spinV * dt
        s.spinV = damp(s.spinV, 0, 2.2, dt)
        const home = Math.round(s.spin / (Math.PI * 2)) * Math.PI * 2
        if (Math.abs(s.spinV) < 1.2) s.spin = damp(s.spin, home, 1.8, dt)
      }

      // Two slow waves that never quite line up read as drifting, not looping.
      let lift = live * (Math.sin(k * 1.15) * 0.028 + Math.sin(k * 0.47 + 1) * 0.014)
      const h = Math.min(s.hop / 0.72, 1)
      const jump = live * Math.sin(Math.PI * h)
      lift += jump * 0.13
      const squash = live * (s.hop < 1.1 ? Math.sin(s.hop * 17) * Math.exp(-s.hop * 4.6) * 0.09 : 0)
      root.position.y = lift
      root.scale.set(1 - squash * 0.6, 1 + squash, 1 - squash * 0.6)
      root.rotation.set(
        live * Math.sin(k * 0.8 + 2) * 0.028,
        s.spin + live * Math.sin(k * 0.42) * 0.1 + s.lookX * (head ? 0.1 : 0.22),
        live * Math.sin(k * 0.63) * 0.03 + jump * 0.05,
      )

      pose(head, -s.lookY * 0.1 + live * Math.sin(k * 0.9) * 0.018, s.lookX * 0.2, live * Math.sin(k * 0.55 + 0.6) * 0.04)
      for (const e of [eyeL, eyeR]) pose(e, -s.lookY * 0.3, s.lookX * 0.42)

      if (s.nextBlink < t && live) s.nextBlink = t + 0.17 + 2 + Math.random() * 3.6
      const since = 0.17 - (s.nextBlink - t)
      const shut = since > 0 && since < 0.17 ? Math.sin((since / 0.17) * Math.PI) : 0
      for (const l of lids) pose(l, shut * 3.05)

      const wave = live * Math.sin(k * 1.7)
      brows.forEach((b, i) => {
        if (!b) return
        const side = i ? 1 : -1
        pose(b, 0, 0, side * (-0.42 * s.mood - 0.03 * wave))
        b.position.y = rest.get(b)!.p.y + s.mood * 0.13
      })
      for (const m of mouth) m.morphTargetInfluences![0] = s.mood
      arms.forEach((a, i) => pose(a, wave * 0.05, 0, (i ? 1 : -1) * (0.05 + 0.05 * wave + jump * 0.7)))
      feet.forEach((f, i) => pose(f, live * Math.sin(k * 1.3 + i * 2.2) * 0.13 + 0.06, 0, 0))
      ears.forEach((e, i) => pose(e, 0, 0, (i ? 1 : -1) * live * Math.max(0, Math.sin(k * 0.9 + i)) ** 24 * 0.22))
      pose(joint('tail'), live * Math.sin(k * 1.1) * 0.05, 0, live * Math.sin(k * 1.5) * 0.09)
      pose(joint('scarf_end'), live * Math.sin(k * 1.25 + 1) * 0.06 - jump * 0.3, 0, live * Math.sin(k * 0.95) * 0.06)
      pose(joint('hat'), live * Math.sin(k * 0.9 + 0.8) * 0.02 - squash * 0.6, 0, live * Math.sin(k * 0.55) * -0.025)
      return lift
    },
  }
}
