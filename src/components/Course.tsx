import { useState } from 'react'
import type { Course as CourseData } from '../data/menu'
import { Chatter } from './Chatter'
import { Floater } from './Floater'
import { Stamp } from './Stamp'

type Props = { course: CourseData; flip: boolean; picks: string[]; onToggle: (id: string) => void }

export function Course({ course, flip, picks, onToggle }: Props) {
  const [cheer, setCheer] = useState(0)
  const chosen = course.dishes.some((d) => picks.includes(d.id))

  return (
    <section className={`course ink-${course.ink} ${flip ? 'is-flipped' : ''}`} aria-labelledby={`${course.id}-title`}>
      <h2 id={`${course.id}-title`} lang="en">{course.title}</h2>
      <div className="course__stage" data-hosts={course.hosts.length}>
        <div className="course__frame" aria-hidden="true" />
        {course.hosts.map((h, i) => (
          <Floater key={h.still} animal={h} cheer={cheer} yaw={h.yaw} seed={i * 1.3 + course.title.length} />
        ))}
        {course.chatter && <Chatter lines={course.chatter} />}
        <p className="aside" aria-live="polite">{chosen ? course.cheer : course.idle}</p>
      </div>
      <div className="course__menu">
        <p className="course__line">{course.line}</p>
        <ul>
          {course.dishes.map((d) => {
            const on = picks.includes(d.id)
            return (
              <li key={d.id}>
                <button
                  type="button"
                  className="dish"
                  aria-pressed={on}
                  onClick={() => {
                    if (!on) setCheer((n) => n + 1)
                    onToggle(d.id)
                  }}
                >
                  <span className="dish__text">
                    <span className="dish__ko">{d.ko}</span>
                    <span className="dish__en" lang="en">{d.en}</span>
                    <span className="dish__note">{d.note}</span>
                  </span>
                  <Stamp dish={d} cancelled={on} />
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
