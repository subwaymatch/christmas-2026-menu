import { useEffect, useRef, useState } from 'react'

/** A word gone over by hand with a marker pen, there and back. It is drawn when the word comes into view. */
export function Marker({ children }: { children: string }) {
  const word = useRef<HTMLElement>(null)
  const [drawn, setDrawn] = useState(false)

  useEffect(() => {
    const seen = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        seen.disconnect()
        setDrawn(true)
      },
      { rootMargin: '0px 0px -12% 0px' },
    )
    seen.observe(word.current!)
    return () => seen.disconnect()
  }, [])

  return (
    <mark ref={word} className={`marker ${drawn ? 'is-drawn' : ''}`}>
      {children}
      <svg viewBox="0 0 100 36" preserveAspectRatio="none" aria-hidden="true">
        <path pathLength="1" d="M4 12.5C28 9.5 66 12.5 96 9.5C99 13 97 20 93 22.5C64 26 34 22.5 5 26" />
      </svg>
    </mark>
  )
}
