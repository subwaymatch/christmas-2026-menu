import { useState, type Ref } from 'react'
import { asset, dishById, penguins, pika } from '../data/menu'
import { Family } from './Family'
import { Floater } from './Floater'
import { Postmark, Stamp } from './Stamp'

type Props = { picks: string[]; onRemove: (id: string) => void; cheer: number; ref: Ref<HTMLElement> }
type Sent = null | 'shared' | 'copied' | 'manual'

const RECEIPT: Record<Exclude<Sent, null>, string> = {
  shared: '주문이 셰프에게 날아갔뿌!',
  copied: '주문서를 복사했뿌! 셰프에게 붙여넣기만 하면 끝이뿌!',
  manual: '아래 주문서를 길게 눌러 복사한 뒤 셰프에게 보내뿌.',
}

// A flock, not a grid: every penguin gets its own size, tilt and tempo.
const FLOCK = Array.from({ length: 16 }, (_, i) => ({
  src: penguins[(i * 5 + (i >> 2)) % 2],
  size: 0.72 + ((i * 37) % 11) / 20,
  tilt: ((i * 29) % 9) - 4,
  beat: 2.6 + ((i * 17) % 7) / 4,
  delay: -((i * 13) % 10) / 3,
}))

export function Order({ picks, onRemove, cheer, ref }: Props) {
  const [sent, setSent] = useState<Sent>(null)
  const [party, setParty] = useState(0)
  const chosen = picks.map((id) => dishById(id)!)
  const letter = ['노지마루 성탄특선 주문서', ...chosen.map((d) => `· ${d.ko}`)].join('\n')

  const send = async () => {
    let how: Sent = null
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try {
        await navigator.share({ text: letter })
        how = 'shared'
      } catch (e) {
        if ((e as Error).name === 'AbortError') return
      }
    }
    if (!how) {
      try {
        await navigator.clipboard.writeText(letter)
        how = 'copied'
      } catch {
        how = 'manual'
      }
    }
    setSent(how)
    setParty((n) => n + 1)
  }
  const remove = (id: string) => {
    setSent(null)
    onRemove(id)
  }

  return (
    <section id="order" ref={ref} className="order" aria-labelledby="order-title">
      <h2 id="order-title">주문서</h2>

      {chosen.length === 0 ? (
        <div className="order__empty">
          <Floater animal={pika} seed={0.6} />
          <div>
            <p className="order__hello">아직 하나도 안 골랐지만 피카는 긍정적이뿌. 천천히 고르면 된뿌!</p>
            <a className="button" href="#noodle-title">메뉴 보러 가기</a>
          </div>
        </div>
      ) : (
        <div className="order__desk">
          <form
            className={`card ${sent ? 'is-sent' : ''}`}
            onSubmit={(e) => {
              e.preventDefault()
              void send()
            }}
          >
            <div className="card__stamps" data-many={chosen.length > 4 ? 1 : 0} aria-hidden="true">
              {chosen.map((d) => (
                <Stamp key={d.id} dish={d} />
              ))}
            </div>
            <div className="card__write">
              <p className="card__to">
                받는 사람 <b>셰프 람따뚜이</b>
              </p>
              <ul>
                {chosen.map((d) => (
                  <li key={d.id}>
                    <span>{d.ko}</span>
                    <button type="button" onClick={() => remove(d.id)} aria-label={`${d.ko} 빼기`}>
                      빼기
                    </button>
                  </li>
                ))}
              </ul>
              <button className="button" type="submit">{sent ? '한 번 더 보내기' : '셰프에게 보내기'}</button>
            </div>
            <Postmark />
          </form>
          <Family cheer={party || cheer} seed={2.2} />
          <div className="order__receipt" role="status">
            {sent && (
              <>
                <p>{RECEIPT[sent]}</p>
                {sent === 'manual' ? <pre>{letter}</pre> : <p className="order__ps">셋은 표정이 저래도, 넷 다 지금 아주 신났뿌.</p>}
              </>
            )}
          </div>
          <Floater animal={pika} cheer={party || cheer} yaw={0.12} seed={0.6} className="order__pika" />
        </div>
      )}

      <div className={`flock ${party ? 'is-party' : ''}`} key={party} aria-hidden="true">
        {FLOCK.map((p, i) => (
          <img
            key={i}
            src={asset(p.src)}
            alt=""
            style={{ '--size': p.size, '--tilt': `${p.tilt}deg`, '--beat': `${p.beat}s`, '--delay': `${p.delay}s`, '--i': i } as React.CSSProperties}
          />
        ))}
      </div>
      <p className="order__sign" lang="en">MERRY CHRISTMAS 2026</p>
    </section>
  )
}
