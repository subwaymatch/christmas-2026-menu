import { chef, grumpy, her, sunny } from '../data/menu'
import { Floater } from './Floater'

/** The four chipmunks together: the couple behind, the little ones in front. */
export function Family({ children }: { children?: React.ReactNode }) {
  return (
    <div className="family">
      <Floater animal={chef} yaw={0.16} seed={0.2} />
      <Floater animal={her} yaw={-0.06} seed={1.7} />
      <Floater animal={sunny} yaw={0.1} seed={2.6} className="is-little" />
      <Floater animal={grumpy} yaw={-0.12} seed={3.9} className="is-little" />
      {children}
    </div>
  )
}
