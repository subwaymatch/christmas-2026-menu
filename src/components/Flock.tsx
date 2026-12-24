import { useEffect, useRef, useState } from 'react'
import { asset, chant, penguins } from '../data/menu'

const SCARF = 0
const BOW = 1

// A flock, not a grid: every penguin gets its own size, tilt and tempo.
const FLOCK = Array.from({ length: 16 }, (_, i) => ({
  kind: (i * 5 + (i >> 2)) % 2,
  size: 0.72 + ((i * 37) % 11) / 20,
  tilt: ((i * 29) % 9) - 4,
  beat: 2.6 + ((i * 17) % 7) / 4,
  delay: -((i * 13) % 10) / 3,
}))

/** One bubble with a little air around it, in px. */
const ROOM = 128
/** The scarves call, the bow ties answer, then everybody catches their breath. */
const SONG = [
  { kind: SCARF, stay: 2100 },
  { kind: BOW, stay: 2100 },
  { kind: -1, stay: 1500 },
]

type Bubble = { side: 'is-left' | ''; lift: number }

/** Which penguins of one kind can speak at once without their bubbles touching each other, the edge or anybody's face. */
function choir(birds: HTMLElement[], kind: number) {
  const picks = new Map<number, Bubble>()
  const boxes = birds.map((b) => b.getBoundingClientRect())
  // How far up a bubble has to go to clear every head below it.
  const lift = (i: number, from: number, to: number) =>
    boxes[i].top - Math.min(...boxes.filter((b) => b.right - b.width * 0.2 > from && b.left + b.width * 0.2 < to).map((b) => b.top), boxes[i].top)
  let taken = 4
  boxes.forEach(({ left, width }, i) => {
    if (FLOCK[i].kind !== kind) return
    const x = left + width / 2
    if (x < 12 || x > innerWidth - 12) return
    if (x >= taken && x + ROOM < innerWidth) {
      picks.set(i, { side: '', lift: lift(i, x, x + ROOM) })
      taken = x + ROOM
    } else if (x - ROOM >= taken) {
      picks.set(i, { side: 'is-left', lift: lift(i, x - ROOM, x) })
      taken = x + 8
    }
  })
  return picks
}

export function Flock() {
  const row = useRef<HTMLDivElement>(null)
  const [singers, setSingers] = useState(() => new Map<number, Bubble>())

  useEffect(() => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    const birds = [...row.current!.children] as HTMLElement[]
    let next = 0
    const sing = (step: number) => {
      const { kind, stay } = SONG[step]
      setSingers(choir(birds, kind))
      if (!calm) next = window.setTimeout(sing, stay, (step + 1) % SONG.length)
    }
    // Nobody sings to an empty room, and the scarves always go first.
    const near = new IntersectionObserver(([e]) => {
      clearTimeout(next)
      if (e.isIntersecting) sing(0)
    })
    near.observe(row.current!)
    return () => {
      near.disconnect()
      clearTimeout(next)
    }
  }, [])

  return (
    <div ref={row} className="flock" role="img" aria-label={`${chant} 하고 외치는 펭귄들`}>
      {FLOCK.map((p, i) => {
        const bubble = singers.get(i)
        return (
          <span key={i} className={bubble && 'is-singing'} style={{ '--size': p.size, '--tilt': `${p.tilt}deg`, '--beat': `${p.beat}s`, '--delay': `${p.delay}s` } as React.CSSProperties}>
            <img src={asset(penguins[p.kind])} alt="" />
            {bubble && (
              <i className={`chatter ${bubble.side}`} style={{ '--stay': '2s', '--lift': `${Math.round(bubble.lift)}px`, animationDelay: `${(i % 4) * 0.05}s` } as React.CSSProperties}>
                {chant}
              </i>
            )}
          </span>
        )
      })}
    </div>
  )
}
