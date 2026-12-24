import { useEffect, useRef, useState } from 'react'
import { asset, type Animal } from '../data/menu'
import { Chatter } from './Chatter'
import { Nameplate } from './Nameplate'

type Props = {
  animal: Animal
  yaw?: number
  seed?: number
  className?: string
}

/** An animal hanging in the air: a live 3D model when there is one, otherwise its cut-out. */
export function Floater({ animal, yaw = 0, seed = 0, className = '' }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const stage = useRef<{ dispose: () => void } | null>(null)
  const [live, setLive] = useState(false)
  const { model, crowd = 1, headroom = 0 } = animal

  useEffect(() => {
    if (!model || !canvas.current) return
    let gone = false
    // three.js loads after the menu is already readable.
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        near.disconnect()
        import('../three/mount')
          .then(({ mountStage }) => (gone ? null : mountStage(canvas.current!, asset(model), { yaw, seed, crowd, headroom })))
          .then((s) => {
            if (!s) return
            if (gone) return s.dispose()
            stage.current = s
            setLive(true)
          })
          .catch((e) => console.warn('3D unavailable, keeping the picture', e))
      },
      { rootMargin: '600px' },
    )
    near.observe(box.current!)
    return () => {
      gone = true
      near.disconnect()
      stage.current?.dispose()
      stage.current = null
    }
  }, [model, yaw, seed, crowd, headroom])

  return (
    <div ref={box} className={`floater ${live ? 'is-live' : ''} ${crowd > 1 ? 'is-crowd' : ''} ${className}`} style={{ '--seed': seed, '--headroom': headroom } as React.CSSProperties}>
      <div className="floater__drift">
        <img src={asset(animal.still)} alt={live ? '' : animal.alt} draggable={false} />
      </div>
      <i className="floater__shadow" />
      {model && <canvas ref={canvas} role="img" aria-label={`${animal.alt}. 좌우로 돌려볼 수 있어요.`} aria-hidden={!live} />}
      {animal.says && <Chatter says={animal.says} mouths={animal.mouths} turn={animal.turn} wait={seed * 260} />}
      {animal.name && <Nameplate animal={animal} />}
    </div>
  )
}
