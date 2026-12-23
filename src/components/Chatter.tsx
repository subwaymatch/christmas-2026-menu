import { useEffect, useState } from 'react'

/** Somebody who will not stop talking. */
export function Chatter({ lines }: { lines: string[] }) {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const next = setInterval(() => setI((n) => n + 1), 1700)
    return () => clearInterval(next)
  }, [])
  return (
    <p className="chatter" key={i} aria-hidden="true">
      {lines[i % lines.length]}
    </p>
  )
}
