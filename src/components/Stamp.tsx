import { asset, type Dish } from '../data/menu'

export function Stamp({ dish, className = '' }: { dish: Dish; className?: string }) {
  return (
    <span className={`stamp ${className}`}>
      <span className="stamp__paper">
        <span className="stamp__art" style={{ background: dish.paper }}>
          <img src={asset(`dishes/${dish.id}.webp`)} alt="" loading="lazy" width="420" height="420" />
        </span>
        <span className="stamp__legend">MERRY KOORISTMAS</span>
      </span>
    </span>
  )
}
