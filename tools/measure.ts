// Draws a model against a grid, so the positions in tools/rigs/*.json can be read off the screen.
// npm run dev, then /tools/measure.html?m=/models/name.glb (&v=front,left,back &at=x,y,half-height &step=0.1)
import * as THREE from 'three'
import { loadModel, studioEnvironment } from '../src/three/studio'

const q = new URLSearchParams(location.search)
const views = (q.get('v') ?? 'front,left,back').split(',') as (keyof typeof SIDES)[]
const [cx, cy, half] = (q.get('at') ?? '0,0,0.52').split(',').map(Number)
const step = Number(q.get('step') ?? 0.1)
/** Where the camera stands, and which way the numbers run across the screen. */
const SIDES = { front: { from: [0, 0, 3], sign: 1 }, back: { from: [0, 0, -3], sign: -1 }, left: { from: [-3, 0, 0], sign: 1 }, right: { from: [3, 0, 0], sign: -1 } }

const w = innerWidth / views.length
const h = innerHeight
const renderer = new THREE.WebGLRenderer({ canvas: document.querySelector<HTMLCanvasElement>('#model')!, antialias: true })
renderer.setSize(innerWidth, h)
renderer.setClearColor('#fff')
renderer.setScissorTest(true)
const paper = document.querySelector<HTMLCanvasElement>('#grid')!
Object.assign(paper, { width: innerWidth, height: h })
const pen = paper.getContext('2d')!
pen.fillStyle = '#00f'
pen.font = '11px sans-serif'

const scene = new THREE.Scene()
scene.environment = studioEnvironment(renderer)
scene.add(await loadModel(q.get('m')!))

views.forEach((view, i) => {
  const { from, sign } = SIDES[view]
  const across = view === 'front' || view === 'back' ? cx : 0
  const wide = half * (w / h)
  const camera = new THREE.OrthographicCamera(-wide, wide, half, -half, 0.01, 10)
  camera.position.set(from[0] + across, cy, from[2])
  camera.lookAt(across, cy, 0)
  renderer.setViewport(i * w, 0, w, h)
  renderer.setScissor(i * w, 0, w, h)
  renderer.render(scene, camera)

  for (let n = -Math.round(2 / step); n <= 2 / step; n++) {
    const at = n * step
    const x = i * w + w / 2 + ((sign * (at - across)) / wide) * (w / 2)
    const y = h / 2 - ((at - cy) / half) * (h / 2)
    pen.strokeStyle = n ? 'rgba(0,60,255,.3)' : 'rgba(0,60,255,.8)'
    pen.beginPath()
    if (x > i * w && x < (i + 1) * w) {
      pen.moveTo(x, 0)
      pen.lineTo(x, h)
      pen.fillText(at.toFixed(2), x + 2, 10)
    }
    if (y > 0 && y < h) {
      pen.moveTo(i * w, y)
      pen.lineTo((i + 1) * w, y)
      pen.fillText(at.toFixed(2), i * w + 2, y - 2)
    }
    pen.stroke()
  }
  pen.fillText(`${view} (${view === 'left' || view === 'right' ? 'z' : 'x'} across, y up)`, i * w + 40, 24)
})
document.title = 'ready'
