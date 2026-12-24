import * as THREE from 'three'
import { giftBox } from './props'
import { createRig } from './rig'
import { loadModel, normalise, studioEnvironment, studioLights } from './studio'

/** Fraction of the canvas height the model fills; the rest is room to float. */
export const FILL = 0.74

const VIEW = 2 / FILL
const REACH = VIEW / (2 * Math.tan(THREE.MathUtils.degToRad(11)))

/** Where everyone in a crowd stands: [x, z, size, facing]. Nobody keeps the line. */
const RABBLE = [
  [-1.52, 0.1, 0.84, 0.5],
  [-0.74, -0.55, 0.98, -0.35],
  [0.02, 0.35, 0.8, 0.12],
  [0.76, -0.5, 0.94, 2.75],
  [1.5, 0.12, 0.86, -0.7],
]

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

  const stages = new Set<Stage>()
  const size = new THREE.Vector2()
  let frame = 0
  let last = 0
  let pace = 0
  let turn = 0
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick)
    const dt = Math.max(now - last, 0) / 1000 // the first frame can be stamped before wake() ran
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
    shoot(figure: THREE.Object3D, to: CanvasRenderingContext2D, headroom = 0) {
      const { width: w, height: h } = to.canvas
      if (!w || !h) return
      renderer.getSize(size)
      if (w > size.x || h > size.y) renderer.setSize(Math.max(w, size.x), Math.max(h, size.y), false)
      renderer.setViewport(0, 0, w, h)
      renderer.setScissor(0, 0, w, h)
      // More headroom steps back and looks up, so the ground stays where it is.
      const up = (headroom * VIEW) / 2
      camera.position.set(0, 0.22 + up, REACH * (1 + headroom))
      camera.lookAt(0, up, 0)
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
export async function mountStage(canvas: HTMLCanvasElement, url: string, opts: { yaw: number; seed: number; crowd?: number; headroom?: number }) {
  const studio = (shared ??= createStudio())
  const { crowd = 1, headroom = 0 } = opts
  const models = await Promise.all(Array.from({ length: crowd }, () => loadModel(url)))
  const set = new THREE.Group()
  const cast = models.map((model, i) => {
    const [x, z, size, facing] = crowd > 1 ? RABBLE[i % RABBLE.length] : [0, 0, 1, 0]
    const figure = normalise(model, 2)
    const turntable = new THREE.Group()
    turntable.rotation.y = opts.yaw + facing
    turntable.position.set(x, size - 1, z)
    turntable.scale.setScalar(size)
    turntable.add(figure)
    const shadow = contactShadow()
    shadow.mesh.position.x = x
    shadow.mesh.position.y += z * -0.06
    shadow.mesh.position.z += z
    set.add(turntable, shadow.mesh)
    const rig = createRig(figure, opts.seed + i * 1.9)
    if (rig.climbs) turntable.add(giftBox())
    return { figure, rig, shadow, size: crowd > 1 ? size * 0.62 : 1 }
  })
  const paper = canvas.getContext('2d')!

  // Whoever jumps takes their speech bubble along: `--head` is how high the head is, in % of the picture.
  const jumper = cast.length === 1 && cast[0].rig.climbs ? cast[0].figure : null
  const crown = new THREE.Vector3()
  let head = 0
  const carry = () => {
    if (!jumper) return
    jumper.updateWorldMatrix(true, false)
    crown.set(0, 1, 0).applyMatrix4(jumper.matrixWorld).project(studio.camera)
    const now = Math.round((crown.y + 1) * 500 * (1 + headroom)) / 10
    if (now === head) return
    head = now
    canvas.parentElement!.style.setProperty('--head', `${now}`)
  }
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
      cast.forEach(({ rig, shadow, size }, i) => {
        // In a crowd there is always one who isn't paying attention.
        const lift = rig.update(time, dt, { x: look.x, y: look.y, watching: watching && i !== 3, dragging, still: calm.matches })
        const s = Math.max(1 - lift * 2.2, 0.4) * size
        shadow.mesh.scale.set(s, s, 1)
        shadow.material.opacity = Math.max(0.9 - lift * 3.5, 0.15)
      })
      studio.shoot(set, paper, headroom)
      carry()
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
    if (dragging) for (const { rig } of cast) rig.drag((e.clientX - lastX) * 0.012)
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
    dispose() {
      events.abort()
      ro.disconnect()
      io.disconnect()
      studio.stages.delete(stage)
      studio.scene.remove(set)
      studio.wake()
      for (const { shadow } of cast) {
        shadow.material.map!.dispose()
        shadow.material.dispose()
        shadow.mesh.geometry.dispose()
      }
    },
  }
}
