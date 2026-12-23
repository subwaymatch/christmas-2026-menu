import * as THREE from 'three'
import { createRig } from './rig'
import { addFelt, loadModel, normalise, studioEnvironment, studioLights } from './studio'

/** `turn` spins the model by that many radians and holds it there. */
export type StageInput = { mood: number; turn?: number }

/** Fraction of the canvas height the model fills; the rest is room to float and hop. */
export const FILL = 0.74

/** Puts a floating, draggable model on a canvas. Only renders while it is on screen. */
export async function mountStage(canvas: HTMLCanvasElement, url: string, input: StageInput, opts: { yaw: number; seed: number }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' })
  renderer.toneMapping = THREE.NoToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.VSMShadowMap

  const scene = new THREE.Scene()
  scene.environment = studioEnvironment(renderer)
  scene.environmentIntensity = 0.72
  const camera = new THREE.PerspectiveCamera(22, 1, 0.1, 50)

  let model: THREE.Object3D
  try {
    model = await loadModel(url)
  } catch (e) {
    renderer.dispose()
    throw e
  }
  addFelt(model)
  const figure = normalise(model, 2)
  const turntable = new THREE.Group()
  turntable.rotation.y = opts.yaw
  turntable.add(figure)
  const dist = 2 / FILL / (2 * Math.tan(THREE.MathUtils.degToRad(11)))
  camera.position.set(0, 0.22, dist)
  camera.lookAt(0, 0, 0)

  const spot = document.createElement('canvas')
  spot.width = spot.height = 128
  const g = spot.getContext('2d')!
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, 'rgba(70,40,24,.5)')
  grad.addColorStop(0.45, 'rgba(70,40,24,.2)')
  grad.addColorStop(1, 'rgba(70,40,24,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 0.26),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(spot), transparent: true, depthWrite: false }),
  )
  shadow.position.set(0, -1.17, -0.2)
  scene.add(turntable, shadow, studioLights())

  const rig = createRig(figure, opts.seed)
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const look = { x: 0, y: 0 }
  let dragging = false
  let lastX = 0
  let visible = false
  let frame = 0
  let last = 0
  let time = 0
  let ready = false

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas
    if (!w || !h) return
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    // Resizing wipes the canvas, and off screen nothing else would repaint it.
    if (ready) renderer.render(scene, camera)
  }
  const draw = (now: number) => {
    frame = requestAnimationFrame(draw)
    const dt = Math.min((now - last) / 1000, 0.05)
    last = now
    time += dt
    const lift = rig.update(time, dt, { mood: input.mood, x: look.x, y: look.y, dragging, still: calm.matches })
    turntable.rotation.y = THREE.MathUtils.damp(turntable.rotation.y, opts.yaw + (input.turn ?? 0), 4, dt)
    const s = 1 - lift * 2.2
    shadow.scale.set(s, s, 1)
    ;(shadow.material as THREE.MeshBasicMaterial).opacity = 0.9 - lift * 3.5
    renderer.render(scene, camera)
  }
  const run = () => {
    cancelAnimationFrame(frame)
    if (!visible || document.hidden) return
    last = performance.now()
    frame = requestAnimationFrame(draw)
  }

  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect()
    look.x = THREE.MathUtils.clamp((e.clientX - r.left - r.width / 2) / (innerWidth / 2), -1, 1)
    look.y = THREE.MathUtils.clamp(-(e.clientY - r.top - r.height * 0.4) / (innerHeight / 2), -1, 1)
    if (dragging) rig.drag((e.clientX - lastX) * 0.012)
    lastX = e.clientX
  }
  const onDown = (e: PointerEvent) => {
    dragging = true
    lastX = e.clientX
    canvas.setPointerCapture(e.pointerId)
  }
  const onUp = () => void (dragging = false)
  const events = new AbortController()
  const on = { signal: events.signal }
  addEventListener('pointermove', onMove, { ...on, passive: true })
  canvas.addEventListener('pointerdown', onDown, on)
  canvas.addEventListener('pointerup', onUp, on)
  canvas.addEventListener('pointercancel', onUp, on)
  document.addEventListener('visibilitychange', run, on)
  const ro = new ResizeObserver(resize)
  ro.observe(canvas)
  const io = new IntersectionObserver(([e]) => ((visible = e.isIntersecting), run()), { rootMargin: '80px' })
  io.observe(canvas)
  resize()
  await renderer.compileAsync(scene, camera)
  // The picture underneath hides as soon as we return, so there must be something to see.
  ready = true
  renderer.render(scene, camera)

  return {
    hop: rig.hop,
    dispose() {
      cancelAnimationFrame(frame)
      events.abort()
      ro.disconnect()
      io.disconnect()
      scene.environment?.dispose()
      renderer.dispose()
    },
  }
}
