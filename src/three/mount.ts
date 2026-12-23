import * as THREE from 'three'
import { createRig } from './rig'
import { loadModel, normalise, studioEnvironment, studioLights } from './studio'

/** Fraction of the canvas height the model fills; the rest is room to float and hop. */
export const FILL = 0.74

type Stage = { visible: boolean; waited: number; draw: (dt: number) => void }

/**
 * One engine for every animal on the page. Browsers only allow a handful of WebGL canvases, so
 * each figure is drawn on a shared hidden one and copied to its own plain canvas.
 */
function createStudio() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
  renderer.toneMapping = THREE.NoToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.VSMShadowMap
  renderer.setScissorTest(true)
  const scene = new THREE.Scene()
  scene.environment = studioEnvironment(renderer)
  scene.environmentIntensity = 0.72
  scene.add(studioLights())
  const camera = new THREE.PerspectiveCamera(22, 1, 0.1, 50)
  camera.position.set(0, 0.22, 2 / FILL / (2 * Math.tan(THREE.MathUtils.degToRad(11))))
  camera.lookAt(0, 0, 0)

  const stages = new Set<Stage>()
  const size = new THREE.Vector2()
  let frame = 0
  let last = 0
  let pace = 0
  let turn = 0
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick)
    const dt = (now - last) / 1000
    last = now
    // On a phone that can't keep up, the figures take turns instead of all stuttering.
    pace += (Math.min(dt, 0.1) - pace) * 0.05
    const share = pace > 0.028 ? 2 : 1
    let i = ++turn
    for (const s of stages) {
      if (!s.visible) continue
      s.waited += dt
      if (i++ % share) continue
      s.draw(Math.min(s.waited, 0.06))
      s.waited = 0
    }
  }
  const wake = () => {
    cancelAnimationFrame(frame)
    if (document.hidden || ![...stages].some((s) => s.visible)) return
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }
  document.addEventListener('visibilitychange', wake)

  return {
    renderer,
    scene,
    camera,
    stages,
    wake,
    /** Draws one figure alone and copies it to `to`. */
    shoot(figure: THREE.Object3D, to: CanvasRenderingContext2D) {
      const { width: w, height: h } = to.canvas
      if (!w || !h) return
      renderer.getSize(size)
      if (w > size.x || h > size.y) renderer.setSize(Math.max(w, size.x), Math.max(h, size.y), false)
      renderer.setViewport(0, 0, w, h)
      renderer.setScissor(0, 0, w, h)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      figure.visible = true
      renderer.render(scene, camera)
      figure.visible = false
      to.clearRect(0, 0, w, h)
      to.drawImage(renderer.domElement, 0, renderer.domElement.height - h, w, h, 0, 0, w, h)
    },
  }
}
let shared: ReturnType<typeof createStudio> | undefined

function contactShadow() {
  const spot = document.createElement('canvas')
  spot.width = spot.height = 128
  const g = spot.getContext('2d')!
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, 'rgba(70,40,24,.5)')
  grad.addColorStop(0.45, 'rgba(70,40,24,.2)')
  grad.addColorStop(1, 'rgba(70,40,24,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
  const material = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(spot), transparent: true, depthWrite: false })
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.26), material)
  mesh.position.set(0, -1.17, -0.2)
  return { mesh, material }
}

/** Puts a floating, draggable model on a canvas. Only draws while it is on screen. */
export async function mountStage(canvas: HTMLCanvasElement, url: string, opts: { yaw: number; seed: number }) {
  const studio = (shared ??= createStudio())
  const model = await loadModel(url)
  const figure = normalise(model, 2)
  const turntable = new THREE.Group()
  turntable.rotation.y = opts.yaw
  turntable.add(figure)
  const shadow = contactShadow()
  const set = new THREE.Group()
  set.add(turntable, shadow.mesh)

  const rig = createRig(figure, opts.seed)
  const paper = canvas.getContext('2d')!
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const look = { x: 0, y: 0, at: -9e9 }
  let dragging = false
  let lastX = 0
  let time = 0

  const stage: Stage = {
    visible: false,
    waited: 0,
    draw(dt) {
      time += dt
      const watching = dragging || performance.now() - look.at < 2600
      const lift = rig.update(time, dt, { x: look.x, y: look.y, watching, dragging, still: calm.matches })
      const s = 1 - lift * 2.2
      shadow.mesh.scale.set(s, s, 1)
      shadow.material.opacity = 0.9 - lift * 3.5
      studio.shoot(set, paper)
    },
  }
  const resize = () => {
    const ratio = Math.min(devicePixelRatio, 2)
    canvas.width = Math.round(canvas.clientWidth * ratio)
    canvas.height = Math.round(canvas.clientHeight * ratio)
    // Resizing wipes the canvas, and off screen nothing else would repaint it.
    stage.draw(0)
  }

  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect()
    look.x = THREE.MathUtils.clamp((e.clientX - r.left - r.width / 2) / (innerWidth / 2), -1, 1)
    look.y = THREE.MathUtils.clamp(-(e.clientY - r.top - r.height * 0.4) / (innerHeight / 2), -1, 1)
    look.at = performance.now()
    if (dragging) rig.drag((e.clientX - lastX) * 0.012)
    lastX = e.clientX
  }
  const onDown = (e: PointerEvent) => {
    dragging = true
    lastX = e.clientX
    canvas.setPointerCapture(e.pointerId)
  }
  const onUp = () => void (dragging = false)

  // Hidden except while it is being drawn, so figures never appear in each other's pictures.
  set.visible = false
  studio.scene.add(set)
  await studio.renderer.compileAsync(set, studio.camera, studio.scene)

  const events = new AbortController()
  const on = { signal: events.signal }
  addEventListener('pointermove', onMove, { ...on, passive: true })
  canvas.addEventListener('pointerdown', onDown, on)
  canvas.addEventListener('pointerup', onUp, on)
  canvas.addEventListener('pointercancel', onUp, on)
  const ro = new ResizeObserver(resize)
  const io = new IntersectionObserver(([e]) => ((stage.visible = e.isIntersecting), studio.wake()), { rootMargin: '80px' })
  studio.stages.add(stage)
  resize()
  ro.observe(canvas)
  io.observe(canvas)

  return {
    hop: rig.hop,
    dispose() {
      events.abort()
      ro.disconnect()
      io.disconnect()
      studio.stages.delete(stage)
      studio.scene.remove(set)
      studio.wake()
      shadow.material.map!.dispose()
      shadow.material.dispose()
      shadow.mesh.geometry.dispose()
    },
  }
}
