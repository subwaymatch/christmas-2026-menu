import { asset, type Dish } from '../data/menu'

export function Stamp({ dish, cancelled = false, className = '' }: { dish: Dish; cancelled?: boolean; className?: string }) {
  return (
    <span className={`stamp ${cancelled ? 'is-cancelled' : ''} ${className}`}>
      <span className="stamp__paper">
        <span className="stamp__art" style={{ background: dish.paper }}>
          <img src={asset(`dishes/${dish.id}.webp`)} alt="" loading="lazy" width="420" height="420" />
        </span>
        <span className="stamp__legend">MERRY KOORISTMAS</span>
      </span>
      <Postmark />
    </span>
  )
}

export function Postmark() {
  return (
    <svg className="postmark" viewBox="0 0 200 110" aria-hidden="true">
      <defs>
        <path id="postmark-arc" d="M 15 55 a 40 40 0 0 1 80 0" />
      </defs>
      <g fill="none" stroke="currentColor" strokeWidth="3">
        <circle cx="55" cy="55" r="50" />
        <circle cx="55" cy="55" r="31" strokeWidth="2" />
        {[22, 38, 54, 70, 86].map((y) => (
          <path key={y} d={`M 108 ${y} q 11 -9 22 0 t 22 0 t 22 0 t 22 0`} />
        ))}
      </g>
      <g fill="currentColor" textAnchor="middle" fontFamily="Outfit, sans-serif" fontWeight="900">
        <text fontSize="13.5" letterSpacing="1.5">
          <textPath href="#postmark-arc" startOffset="50%">NOJIMARU</textPath>
        </text>
        <text x="55" y="53" fontSize="15">12.25</text>
        <text x="55" y="70" fontSize="15">2026</text>
      </g>
    </svg>
  )
}
