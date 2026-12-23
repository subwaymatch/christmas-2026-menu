import type { Course as CourseData } from '../data/menu'
import { Floater } from './Floater'
import { Stamp } from './Stamp'

export function Course({ course, flip }: { course: CourseData; flip: boolean }) {
  return (
    <section className={`course ink-${course.ink} ${flip ? 'is-flipped' : ''}`} aria-labelledby={`${course.id}-title`}>
      <h2 id={`${course.id}-title`} lang="en">{course.title}</h2>
      <div className="course__stage" data-hosts={course.hosts.some((h) => h.crowd) ? 'crowd' : course.hosts.length}>
        <div className="course__frame" aria-hidden="true" />
        {course.hosts.map((h, i) => (
          <Floater key={h.still} animal={h} yaw={h.yaw} seed={i * 1.3 + course.title.length} />
        ))}
      </div>
      <div className="course__menu">
        {course.line && <p className="course__line">{course.line}</p>}
        <ul>
          {course.dishes.map((d) => (
            <li key={d.id} className="dish">
              <div className="dish__text">
                <h3 className="dish__ko">{d.ko}</h3>
                <p className="dish__en" lang="en">{d.en}</p>
                <p className="dish__note">{d.note}</p>
              </div>
              <Stamp dish={d} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
