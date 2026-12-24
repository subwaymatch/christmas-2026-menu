import { useEffect, useMemo, useState } from 'react'
import type { Animal } from '../data/menu'

/** How long each of two gets when they take turns, in ms. */
const TURN = 1900

type Props = Required<Pick<Animal, 'says'>> & Pick<Animal, 'mouths' | 'turn'> & { wait?: number }

/** A speech bubble that says every line piece by piece, then starts over. " / " marks the breaks. */
export function Chatter({ says: lines, mouths, turn, wait = 0 }: Props) {
  const [calm] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const parts = useMemo(() => lines.flatMap((l, line) => l.split(' / ').map((said) => ({ said, line }))), [lines])
  const [i, setI] = useState(0)
  const { said, line } = parts[i % parts.length]
  // Long pieces stay up longer; the last one of all lingers when there is nothing else to say.
  const stay = turn !== undefined ? TURN : 950 + said.length * 85 + (lines.length === 1 && i % parts.length === parts.length - 1 ? 1200 : 0) + (i ? 0 : wait)

  useEffect(() => {
    if (calm || turn !== undefined) return
    const next = setTimeout(() => setI((n) => n + 1), stay)
    return () => clearTimeout(next)
  }, [i, stay, calm, turn])

  // Turns follow the clock, so the two never drift into talking over each other.
  useEffect(() => {
    if (calm || turn === undefined) return
    let next = 0
    const beat = () => {
      const now = performance.now() + 30 // timers may fire a hair early
      setI(Math.floor(now / TURN))
      next = window.setTimeout(beat, TURN - (now % TURN))
    }
    beat()
    return () => clearTimeout(next)
  }, [calm, turn])

  // In a group the bubble moves on with every line.
  const [x, y, opens = x && x >= 50 ? 'left' : 'right'] = mouths?.[line % mouths.length] ?? []
  const side = x && opens === 'left' ? 'is-left' : ''
  const place: React.CSSProperties = x ? { left: side ? 'auto' : `${x}%`, right: side ? `${100 - x}%` : 'auto', bottom: `${y}%` } : {}

  // Without motion the first line simply stands there, whole.
  if (calm)
    return (
      <p className={`chatter is-calm ${side}`} style={place}>
        {lines[0].split(' / ').map((piece) => <span key={piece}>{piece} </span>)}
      </p>
    )

  if (turn !== undefined && i % 2 !== turn) return null

  return (
    <p className={`chatter ${side}`} key={i} aria-hidden="true" style={{ ...place, '--stay': `${stay}ms` } as React.CSSProperties}>
      {said}
    </p>
  )
}
