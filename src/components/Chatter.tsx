import { useEffect, useMemo, useState } from 'react'

/** A speech bubble that says every line piece by piece, then starts over. " / " marks the breaks. */
export function Chatter({ lines, wait = 0 }: { lines: string[]; wait?: number }) {
  const [calm] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const parts = useMemo(() => lines.flatMap((l) => l.split(' / ')), [lines])
  const [i, setI] = useState(0)
  const said = parts[i % parts.length]
  // Long pieces stay up longer; the last one of all lingers when there is nothing else to say.
  const stay = 950 + said.length * 85 + (lines.length === 1 && i % parts.length === parts.length - 1 ? 1200 : 0) + (i ? 0 : wait)

  useEffect(() => {
    if (calm) return
    const next = setTimeout(() => setI((n) => n + 1), stay)
    return () => clearTimeout(next)
  }, [i, stay, calm])

  // Without motion the first line simply stands there, whole.
  if (calm) return <p className="chatter is-calm">{lines[0].replaceAll(' / ', ' ')}</p>

  return (
    <p className="chatter" key={i} aria-hidden="true" style={{ '--stay': `${stay}ms` } as React.CSSProperties}>
      {said}
    </p>
  )
}
