import { asset, greeting, penguins, pika } from '../data/menu'
import { Floater } from './Floater'

// A flock, not a grid: every penguin gets its own size, tilt and tempo.
const FLOCK = Array.from({ length: 16 }, (_, i) => ({
  src: penguins[(i * 5 + (i >> 2)) % 2],
  size: 0.72 + ((i * 37) % 11) / 20,
  tilt: ((i * 29) % 9) - 4,
  beat: 2.6 + ((i * 17) % 7) / 4,
  delay: -((i * 13) % 10) / 3,
}))

export function Greeting() {
  return (
    <section className="greeting" aria-labelledby="greeting-title">
      <h2 id="greeting-title">{greeting.title}</h2>
      <div className="greeting__card">
        <Floater animal={pika} seed={0.6} />
        <div className="greeting__words">
          {greeting.lines.map((line) => (
            <p key={line}>{line}</p>
          ))}
          <p className="greeting__from">{greeting.from}</p>
        </div>
      </div>
      <div className="flock" aria-hidden="true">
        {FLOCK.map((p, i) => (
          <img
            key={i}
            src={asset(p.src)}
            alt=""
            style={{ '--size': p.size, '--tilt': `${p.tilt}deg`, '--beat': `${p.beat}s`, '--delay': `${p.delay}s` } as React.CSSProperties}
          />
        ))}
      </div>
      <p className="greeting__sign" lang="en">MERRY CHRISTMAS 2026</p>
    </section>
  )
}
