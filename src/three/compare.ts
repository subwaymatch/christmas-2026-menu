import { mountStage } from './mount'

// Decode textures through <img>, which also works on pages that restrict fetch().
Reflect.deleteProperty(globalThis, 'createImageBitmap')

const input = { mood: 0 }
const stages = await Promise.all(
  [...document.querySelectorAll('canvas')].map((c, i) =>
    mountStage(c, import.meta.env.BASE_URL + c.dataset.model, input, { yaw: 0.16, seed: i * 0.7 }),
  ),
)
const button = document.querySelector('button')!
button.addEventListener('click', () => {
  input.mood = input.mood ? 0 : 1
  button.textContent = input.mood ? 'Make them grumpy again' : 'Cheer them up'
  stages.forEach((s) => s.hop())
})
