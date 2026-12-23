import * as THREE from 'three'
import { createTears, giveOnion, LEDGE } from './props'

const { clamp, damp, smoothstep, randFloat, randFloatSpread } = THREE.MathUtils

/** 쿠's routine: [start, seconds, from, to, how high]. 0 is the floor and 1 the top of the box. */
const LEAPS = [
  [0.45, 0.4, 0, 0, 0.16],
  [1.2, 0.62, 0, 1, 0.42],
  [2.25, 0.42, 1, 1, 0.24],
  [2.8, 0.42, 1, 1, 0.24],
  [3.35, 0.42, 1, 1, 0.24],
  [4.5, 0.58, 1, 0, 0.3],
]
const ROUND = 5.5

function leap(t: number) {
  const now = t % ROUND
  let [level, air, squash] = [0, 0, 0]
  for (const [start, long, from, to, high] of LEAPS) {
    const u = (now - start) / long
    if (u < 0) {
      squash -= 0.13 * smoothstep(now, start - 0.17, start - 0.03) // winds up
      break
    }
    level = to
    if (u < 1) {
      level = from + (to - from) * smoothstep(u, 0.08, 0.8)
      air = 4 * u * (1 - u) * high
      squash += 0.1 * Math.cos(u * Math.PI) ** 2 * (u < 0.5 ? 1 : 0.4)
    } else {
      const since = now - start - long
      squash -= Math.cos(since * 21) * Math.exp(-since * 8) * 0.12
    }
  }
  return { level, air, squash }
}

/** Chases a target with a little weight behind it, so ends overshoot and settle. */
function spring(stiff: number, drag: number) {
  let x = 0
  let v = 0
  return (target: number, dt: number) => {
    v += ((target - x) * stiff - v * drag) * dt
    x += v * dt
    return x
  }
}

/** Fires now and then, never on a beat. Returns seconds since the last time it fired. */
function whim(first: number, min: number, max: number) {
  let next = first
  let since = 99
  return (dt: number, onFire?: () => void) => {
    since += dt
    if ((next -= dt) < 0) {
      next = randFloat(min, max)
      since = 0
      onFire?.()
    }
    return since
  }
}

/** A figure's looks and temperament, written in its tools/rigs/*.json and carried inside the model. */
type Traits = {
  lid?: string
  glints?: number[]
  brows?: number[]
  /** Tempo of everything it does. */
  pep?: number
  /** How far arms flap in greeting, hang down, and how far the tuft leans. */
  reach?: number
  droop?: number
  tuft?: number
  /** How freely the head turns; less for birds without a neck. */
  turn?: number
  /** Where it looks when nothing else is going on: [sideways, down]. */
  look?: [number, number]
  /** Never stops talking. The number is how far the beak closes, in radians. */
  talk?: number
  /** Nods along to somebody else's story. */
  nod?: number
  /** Sweeps its eyes slowly over everything. */
  scan?: number
  /** Cries without end, in sobs. `tears` are the paths down its cheeks and `onion` is what it has to peel. */
  weep?: number
  tears?: number[][]
  onion?: number[]
  /** Waves its raised left arm (as you look at it) at whoever is watching. */
  greet?: number
  /** Leaps onto the highest thing around, over and over. */
  climb?: number
  /** Pops up tall to keep a lookout. */
  peek?: number
}

export type Senses = { x: number; y: number; watching: boolean; dragging: boolean; still: boolean }

/**
 * Brings a figure to life. Rigged models (tools/rig.mjs) have named bones and move part by
 * part; a model without bones still floats, sways, hops and squashes.
 */
export function createRig(root: THREE.Object3D, seed = 0) {
  const bone = (name: string) => root.getObjectByName(name)
  const rest = new Map<THREE.Object3D, THREE.Vector3>()
  root.traverse((o) => rest.set(o, o.position.clone()))
  const pose = (o: THREE.Object3D | undefined, x = 0, y = 0, z = 0) => o?.rotation.set(x, y, z)

  const head = bone('head')
  const hat = bone('hat')
  const nose = bone('nose')
  const jaw = bone('jaw')
  const belly = bone('belly')
  const tail = bone('tail')
  const tailTip = bone('tail_tip')
  const scarf = bone('scarf_end')
  const bow = [bone('bow_L'), bone('bow_R')]
  const pair = (name: string) => [bone(name + '_L'), bone(name + '_R')] as const
  const [arms, ears, feet] = [pair('arm'), pair('ear'), pair('foot')]

  let traits: Traits = {}
  root.traverse((o) => void (o.userData.lid && (traits = o.userData)))
  const pep = traits.pep ?? 1
  const { reach = 0, droop = 0, tuft = 0, turn = 1, look = [0, 0], talk = 0, nod = 0, scan = 0, weep = 0, greet = 0, climb = 0, peek = 0 } = traits
  const eyes = { shut: { value: 0 }, gaze: { value: new THREE.Vector2() } }
  if (traits.lid) addEyes(root, traits.lid, traits, eyes)

  const cry = weep && head && traits.tears ? createTears(head, traits.tears) : undefined
  const onion = weep && traits.onion ? giveOnion(bone('body')!, traits.onion) : undefined

  const s = { spin: 0, spinV: 0, hop: 9, yaw: look[0], pitch: look[1], tilt: 0, flick: 0 }
  const chase = {
    yaw: spring(34, 8.5),
    pitch: spring(34, 9),
    tilt: spring(26, 7),
    hatYaw: spring(60, 6),
    hatTilt: spring(70, 5.5),
    tail: spring(22, 4.5),
    tip: spring(30, 4),
    scarf: spring(45, 5),
    lift: spring(90, 7),
  }
  const glance = whim(1 + seed * 0.4, 2.2, 5.5)
  const blink = whim(0.8 + seed * 0.7, 1.8, 5)
  const twitch = whim(2 + seed * 0.5, 3.5, 8)
  const flick = whim(1.5 + seed * 0.6, 2.5, 7)
  const wave = whim(1.2, 2.5, 5)
  const agree = whim(1.5, 1.6, 3.4)
  const lookout = whim(1.8, 3.5, 6.5)
  let twice = false

  return {
    climbs: climb > 0,
    /** Little ones jump a beat after the grown-ups; `late` holds it back further. */
    hop: (late = 0) => void (s.hop = -late - (pep > 1 ? 0.14 : 0)),
    drag: (dx: number) => {
      s.spin += dx
      s.spinV = dx * 40
    },
    /** Returns how high the figure is floating, for the shadow. */
    update(t: number, dt: number, on: Senses) {
      const k = (t + seed * 7.3) * pep
      const live = on.still ? 0 : 1
      const hop = Math.max((s.hop += dt), 0)

      if (!on.dragging) {
        s.spin += s.spinV * dt
        s.spinV = damp(s.spinV, 0, 2.2, dt)
        const home = Math.round(s.spin / (Math.PI * 2)) * Math.PI * 2
        if (Math.abs(s.spinV) < 1.2) s.spin = damp(s.spin, home, 1.8, dt)
      }

      // Two slow waves that never quite line up read as drifting, not looping.
      const up = climb && !on.still ? leap(t) : { level: 0, air: 0, squash: 0 }
      const drift = (climb ? 0 : live) * (Math.sin(k * 1.15) * 0.028 + Math.sin(k * 0.47 + 1) * 0.014)
      const jump = live * Math.sin(Math.PI * Math.min(hop / 0.72, 1))
      const squash = up.squash + live * (hop < 1.1 ? Math.sin(hop * 17) * Math.exp(-hop * 4.6) * 0.09 : 0)
      const lift = drift + jump * 0.13 + up.air + up.level * LEDGE
      const lag = lift - chase.lift(lift, dt)
      root.scale.set(1 - squash * 0.6, 1 + squash, 1 - squash * 0.6)
      // Squashes towards the feet when there is something to stand on.
      root.position.y = lift + (climb ? squash - 0.05 : 0)
      if (climb) root.position.z = 0.5 - up.level * 0.86
      root.rotation.set(
        live * Math.sin(k * 0.8 + 2) * 0.028,
        s.spin + live * Math.sin(k * 0.42) * 0.08 + (head ? 0.08 : 0.22) * (on.watching ? on.x : 0),
        live * Math.sin(k * 0.63) * 0.03 + jump * 0.05,
      )
      if (!head) return lift

      // Looks at the pointer while it moves; otherwise finds something of its own to look at.
      glance(dt, () => {
        const away = Math.random() > 0.35 ? 1 : 0
        s.yaw = look[0] + randFloatSpread(0.66) * away
        s.pitch = look[1] + randFloat(-0.12, 0.09) * away
        s.tilt = randFloatSpread(0.2)
      })
      if (scan) s.yaw = Math.sin(k * 0.62) * scan
      const yaw = chase.yaw(live * (on.watching ? on.x * 0.36 : s.yaw), dt)
      const pitch = chase.pitch(live * (on.watching ? -on.y * 0.17 : s.pitch), dt)
      const tilt = chase.tilt(live * (on.watching ? on.x * -0.05 : s.tilt), dt)
      const breath = live * Math.sin(k * 2.1)

      // Syllables run on without a full stop; the only pause is a quick gulp of air.
      const chat = talk && live * (0.62 + 0.38 * Math.sin(k * 2.7) * Math.sin(k * 1.1 + 1)) * (1 - clamp(Math.sin(k * 1.25) * 9 - 8, 0, 1))
      const open = chat * Math.abs(Math.sin(k * 10 + Math.sin(k * 3.1) * 1.6))
      if (talk) pose(jaw, live * (open - 1) * talk)
      const n = agree(dt)
      const yes = nod * live * (n < 0.9 ? Math.sin((n / 0.9) * Math.PI * 2) ** 2 : 0)
      // Three hiccuping sobs, a long sniff, and again.
      const beat = (k * 0.36) % 1
      const sob = weep * live * (beat < 0.55 ? Math.sin((beat / 0.55) * Math.PI * 3) ** 2 * (1 - beat) : 0)
      const inhale = weep * live * (beat > 0.62 && beat < 0.86 ? Math.sin(((beat - 0.62) / 0.24) * Math.PI) : 0)
      cry?.(live ? t : 0.4, sob)
      if (weep && jaw) jaw.position.y = rest.get(jaw)!.y - sob * 0.018 + live * Math.sin(k * 31) * 0.0022
      if (onion) onion.rotation.y = live * Math.sin(k * 1.9) * 0.5
      const p = lookout(dt)
      const tall = peek * live * smoothstep(p, 0, 0.16) * (1 - smoothstep(p, 1.5, 1.9))

      pose(
        head,
        turn * (pitch + breath * 0.012 - jump * 0.1) + chat * Math.sin(k * 4.7) * 0.06 + yes * 0.17 + sob * 0.11 - inhale * 0.13,
        turn * yaw + tall * Math.sin(p * 5.2) * 0.42,
        turn * tilt + chat * Math.sin(k * 2.3) * 0.07,
      )
      head.position.y = rest.get(head)!.y + breath * 0.004 + lag * 0.12 + tall * 0.045 + inhale * 0.012 - sob * 0.01
      belly?.scale.set(1 + breath * 0.022, 1 + breath * 0.012, 1 + breath * 0.05 + inhale * 0.05)

      pose(hat, lag * 1.6, (chase.hatYaw(yaw, dt) - yaw) * 0.5, (chase.hatTilt(tilt, dt) - tilt) * 0.9 - yaw * 0.05 + tuft)

      const f = flick(dt, () => (s.flick = Math.random() > 0.5 ? 1 : 0))
      const snap = live * Math.sin(f * 26) * Math.exp(-f * 6.5) * 0.42
      ears.forEach((e, i) => pose(e, 0, 0, (i ? -1 : 1) * (snap * (s.flick === i ? 1 : 0.15) + lag * 1.5 + breath * 0.012)))

      const w = twitch(dt)
      const sniff = live * (w < 0.7 ? Math.sin(w * 34) * Math.sin((w / 0.7) * Math.PI) : 0)
      if (nose) nose.position.y = rest.get(nose)!.y + sniff * 0.006
      pose(nose, sniff * 0.05)

      const swish = live * (Math.sin(k * 1.5) * 0.11 + Math.sin(k * 0.6) * 0.07)
      const base = chase.tail(swish - yaw * 0.25, dt)
      pose(tail, lag * 1.4, base * 0.9, base)
      pose(tailTip, lag * 2.2, 0, chase.tip(base * 1.5, dt) * 1.1)
      pose(scarf, live * Math.sin(k * 1.25 + 1) * 0.05 - lag * 1.5, 0, chase.scarf(live * Math.sin(k * 0.95) * 0.06 - yaw * 0.12, dt))
      bow.forEach((o, i) => pose(o, live * Math.sin(k * 1.25 + i) * 0.05 - lag * 1.5, 0, (i ? 1 : -1) * (breath * 0.03 - lag * 1.2) - yaw * 0.12))

      // `reach` is for little ones with their arms up: they flap in bursts to be picked up.
      const g = wave(dt)
      const flap = reach * live * (Math.sin(k * 1.8) * 0.06 + (g < 1.1 ? Math.sin(g * 21) * Math.sin((g / 1.1) * Math.PI) * 0.26 : 0)) + chat * Math.sin(k * 5.3) * 0.16 + sob * 0.05
      // Hello, hello, hello, short rest. Only ever swings away from the head.
      const hello = (k * 0.3) % 1
      const waving = greet * live * smoothstep(hello, 0, 0.08) * (1 - smoothstep(hello, 0.62, 0.72)) * (0.5 - 0.5 * Math.cos(k * 12)) * 0.3
      arms.forEach((a, i) =>
        pose(
          a,
          live * Math.sin(k * 1.05 + i * 1.7) * 0.07,
          0,
          greet && !i ? waving + 0.02 : (i ? 1 : -1) * (0.03 - droop + breath * 0.025 + jump * 0.3 + up.air * 1.3 + flap - lag * 0.8),
        ),
      )
      feet.forEach((o, i) => pose(o, live * Math.sin(k * 1.35 + i * 2.2) * 0.14 - lag * 1.5, 0, 0))

      const b = blink(dt, () => (twice = Math.random() > 0.75))
      const lash = (at: number) => (b > at && b < at + 0.2 ? Math.sin(((b - at) / 0.2) * Math.PI) ** 0.6 : 0)
      // Squeezes its eyes shut at the top of a hop: the closest a grump gets to laughing.
      eyes.gaze.value.set(yaw * 0.35, -pitch * 0.5)
      eyes.shut.value = live * Math.max(lash(0), twice ? lash(0.27) : 0, hop < 0.75 ? Math.min(jump * 1.6, 1) : 0)
      return lift
    },
  }
}

/**
 * Slides a fur-coloured eyelid over the painted eyes and gives them a glint that drifts with the gaze.
 * The second UV set says where the eyes are: left eye on the left half, right eye on the right.
 */
export function addEyes(root: THREE.Object3D, color: string, { glints = [9, 9, 9, 9], brows = [9, 0, 9, 0] }: Traits, eyes: { shut: { value: number }; gaze: { value: THREE.Vector2 } }) {
  const uniforms = {
    uShut: eyes.shut,
    uGaze: eyes.gaze,
    uLid: { value: new THREE.Color(color) },
    uGlint: { value: new THREE.Vector4().fromArray(glints) },
    uBrow: { value: new THREE.Vector4().fromArray(brows) },
  }
  root.traverse((o) => {
    const mesh = o as THREE.Mesh
    if (!mesh.isMesh || !mesh.geometry.attributes.uv1) return
    const mat = (mesh.material = (mesh.material as THREE.MeshStandardMaterial).clone())
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms)
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec2 uv1;\nvarying vec2 vEye;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvEye = uv1;')
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec2 vEye;\nuniform float uShut;\nuniform vec2 uGaze;\nuniform vec3 uLid;\nuniform vec4 uGlint;\nuniform vec4 uBrow;',
        )
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          float side = step(.5, vEye.x);
          vec2 eye = vec2(vEye.x * 2. - side, vEye.y) * 4. - 2.;
          float rim = 1. - smoothstep(.96, 1.06, length(eye));
          vec2 brow = mix(uBrow.xy, uBrow.zw, side);
          float under = 1. - smoothstep(-.05, .03, eye.y - brow.x - brow.y * eye.x);
          float bow = 1. - eye.x * eye.x;
          float edge = mix(1.25, -.3, uShut) + bow * mix(.2, -.42, uShut);
          float lidded = rim * under * max(smoothstep(edge - .05, edge + .05, eye.y), smoothstep(.8, 1., uShut));
          float lashes = rim * under * (1. - smoothstep(.05, .14, abs(eye.y - edge))) * smoothstep(.02, .15, uShut);
          float glint = (1. - smoothstep(.15, .21, length(eye - mix(uGlint.xy, uGlint.zw, side) - uGaze))) * rim * under * (1. - lidded);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.), glint);`,
        )
        // After the baked shading, which would otherwise draw the eyeball on the lid.
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          diffuseColor.rgb = mix(diffuseColor.rgb, uLid * .82, lidded);
          diffuseColor.rgb = mix(diffuseColor.rgb, uLid * vec3(.14, .09, .07), lashes);`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          '#include <normal_fragment_maps>\nnormal = normalize(mix(normal, vec3(eye * .3, 1.), lidded));',
        )
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .9, lidded);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += glint * .3;')
    }
  })
}
