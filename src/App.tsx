import { useEffect, useRef, useState } from 'react'
import { Course } from './components/Course'
import { Hero } from './components/Hero'
import { Order } from './components/Order'
import { courses, dishById } from './data/menu'

const KEY = 'nojimaru-2026'

function savedPicks(): string[] {
  try {
    const ids = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(ids) ? ids.filter((id) => dishById(id)) : []
  } catch {
    return []
  }
}

export function App() {
  const [picks, setPicks] = useState(savedPicks)
  const [cheer, setCheer] = useState(0)
  const [atOrder, setAtOrder] = useState(false)
  const order = useRef<HTMLElement>(null)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(picks))
    } catch {
      /* private mode: the order simply isn't remembered */
    }
  }, [picks])

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setAtOrder(e.isIntersecting), { rootMargin: '0px 0px -25% 0px' })
    io.observe(order.current!)
    return () => io.disconnect()
  }, [])

  const toggle = (id: string) => {
    const adding = !picks.includes(id)
    setPicks(adding ? [...picks, id] : picks.filter((p) => p !== id))
    if (adding) setCheer((n) => n + 1)
  }

  return (
    <>
      <main>
        <Hero cheer={cheer} mood={Math.min(picks.length / 3, 1)} />
        {courses.map((c, i) => (
          <Course key={c.id} course={c} flip={i % 2 === 1} picks={picks} onToggle={toggle} />
        ))}
        <Order ref={order} picks={picks} onRemove={toggle} cheer={cheer} />
      </main>
      <a className={`tray ${picks.length && !atOrder ? 'is-up' : ''}`} href="#order" inert={!picks.length || atOrder}>
        <b>{picks.length}개</b> 골랐어요
        <span>주문서 쓰기</span>
      </a>
    </>
  )
}
