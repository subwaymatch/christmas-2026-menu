import { chef, grumpy, her, sunny } from '../data/menu'
import { Floater } from './Floater'

/** The four chipmunks together: the couple behind, the little ones in front. */
export function Family({ cheer, seed = 0, children }: { cheer: number; seed?: number; children?: React.ReactNode }) {
  return (
    <div className="family">
      <Floater animal={chef} cheer={cheer} yaw={0.16} seed={seed + 0.2} />
      <Floater animal={her} cheer={cheer} yaw={-0.06} seed={seed + 1.7} />
      <Floater animal={sunny} cheer={cheer} yaw={0.1} seed={seed + 2.6} className="is-little" />
      <Floater animal={grumpy} cheer={cheer} yaw={-0.12} seed={seed + 3.9} className="is-little" />
      {children}
    </div>
  )
}
