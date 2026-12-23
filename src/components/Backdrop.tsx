import { TabbiedPattern } from 'tabbied/react'
import disque from 'tabbied/patterns/disque'
import foliage from 'tabbied/patterns/foliage'
import mixtape from 'tabbied/patterns/mixtape'
import pennantbox from 'tabbied/patterns/pennantbox'
import type { Course } from '../data/menu'

const patterns = { disque, foliage, mixtape, pennantbox }

/** The quiet pattern behind the animals. The seed keeps it the same on every visit. */
export function Backdrop({ pattern, palette, seed }: Course['backdrop']) {
  return (
    <div className="course__frame">
      <TabbiedPattern pattern={patterns[pattern]} palette={palette} seed={seed} cellSize={56} />
    </div>
  )
}
