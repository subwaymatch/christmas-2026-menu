import { greeting, pika } from '../data/menu'
import { Floater } from './Floater'
import { Flock } from './Flock'
import { Marker } from './Marker'
import { Marquee } from './Marquee'

export function Greeting() {
  return (
    <section className="greeting" aria-labelledby="greeting-title">
      <Marquee id="greeting-title" />
      <div className="greeting__card">
        <Floater animal={pika} seed={0.6} />
        <div className="greeting__words">
          {greeting.lines.map((line) => (
            <p key={line}>{line.split('*').map((bit, i) => (i % 2 ? <Marker key={i}>{bit}</Marker> : bit))}</p>
          ))}
          <p className="greeting__from">{greeting.from}</p>
        </div>
      </div>
      <Flock />
      <p className="greeting__sign" lang="en">MERRY CHRISTMAS 2026</p>
    </section>
  )
}
