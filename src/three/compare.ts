import { mountStage } from './mount'

// Decode textures through <img>, which also works on pages that restrict fetch().
Reflect.deleteProperty(globalThis, 'createImageBitmap')

const input = { mood: 0, turn: 0 }
const stages = await Promise.all(
  [...document.querySelectorAll('canvas')].map((c, i) =>
    mountStage(c, import.meta.env.BASE_URL + c.dataset.model, input, { yaw: 0.16, seed: i * 0.7 }),
  ),
)
const turn = document.querySelector<HTMLButtonElement>('#turn')!
turn.addEventListener('click', () => {
  input.turn = input.turn ? 0 : Math.PI - 0.32
  turn.textContent = input.turn ? 'Show their faces' : 'Show their backs'
})
document.querySelector('#hop')!.addEventListener('click', () => stages.forEach((s) => s.hop()))
