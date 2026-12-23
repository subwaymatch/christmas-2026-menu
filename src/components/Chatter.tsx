import { useEffect, useMemo, useState } from 'react'

/** A speech bubble that says every line piece by piece, then starts over. " / " marks the breaks. */
export function Chatter({ lines, mouths, wait = 0 }: { lines: string[]; mouths?: [number, number][]; wait?: number }) {
  const [calm] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const parts = useMemo(() => lines.flatMap((l, line) => l.split(' / ').map((said) => ({ said, line }))), [lines])
  const [i, setI] = useState(0)
  const { said, line } = parts[i % parts.length]
  // Long pieces stay up longer; the last one of all lingers when there is nothing else to say.
  const stay = 950 + said.length * 85 + (lines.length === 1 && i % parts.length === parts.length - 1 ? 1200 : 0) + (i ? 0 : wait)

  useEffect(() => {
    if (calm) return
    const next = setTimeout(() => setI((n) => n + 1), stay)
    return () => clearTimeout(next)
  }, [i, stay, calm])

  // In a group the bubble moves on with every line. On the right half it opens to the left, to stay on the page.
  const [x, y] = mouths?.[line % mouths.length] ?? []
  const side = x && x >= 50 ? 'is-left' : ''
  const place: React.CSSProperties = x ? { left: side ? 'auto' : `${x}%`, right: side ? `${100 - x}%` : 'auto', bottom: `${y}%` } : {}

  // Without motion the first line simply stands there, whole.
  if (calm) return <p className={`chatter is-calm ${side}`} style={place}>{lines[0].replaceAll(' / ', ' ')}</p>

  return (
    <p className={`chatter ${side}`} key={i} aria-hidden="true" style={{ ...place, '--stay': `${stay}ms` } as React.CSSProperties}>
      {said}
    </p>
  )
}
