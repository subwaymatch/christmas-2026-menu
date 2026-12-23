import { asset, greeting, grumpy, sunny } from '../data/menu'

const COPIES = [0, 1, 2]
const BETWEEN = [sunny.still, grumpy.still]

/** The big words of the greeting, running past without end. One copy is read out, the others only fill the row. */
export function Marquee({ id }: { id: string }) {
  return (
    <h2 id={id} className="marquee">
      {COPIES.map((copy) => (
        <span key={copy} aria-hidden={copy > 0}>
          {greeting.banner.map((words, i) => (
            <span key={words}>
              {words}
              <img src={asset(BETWEEN[i % 2])} alt="" />
            </span>
          ))}
        </span>
      ))}
    </h2>
  )
}
