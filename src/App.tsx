import { Course } from './components/Course'
import { Greeting } from './components/Greeting'
import { Hero } from './components/Hero'
import { courses } from './data/menu'

export function App() {
  return (
    <main>
      <Hero />
      {courses.map((c, i) => (
        <Course key={c.id} course={c} flip={i % 2 === 1} />
      ))}
      <Greeting />
    </main>
  )
}
