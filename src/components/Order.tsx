import { useState, type Ref } from 'react'
import { asset, chef, dishById, her, penguins, zebra } from '../data/menu'
import { Floater } from './Floater'
import { Postmark, Stamp } from './Stamp'

type Props = { picks: string[]; onRemove: (id: string) => void; cheer: number; ref: Ref<HTMLElement> }
type Sent = null | 'shared' | 'copied' | 'manual'

const RECEIPT: Record<Exclude<Sent, null>, string> = {
  shared: '주문이 셰프에게 날아갔어요!',
  copied: '주문서를 복사했어요. 셰프에게 붙여넣기만 하면 끝!',
  manual: '아래 주문서를 길게 눌러 복사한 뒤 셰프에게 보내주세요.',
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
  const [memo, setMemo] = useState('')
  const [sent, setSent] = useState<Sent>(null)
  const [party, setParty] = useState(0)
  const chosen = picks.map((id) => dishById(id)!)
  const letter = ['노지마루 성탄특선 주문서', ...chosen.map((d) => `· ${d.ko}`), ...(memo.trim() ? ['', `“${memo.trim()}”`] : [])].join('\n')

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
  const edit = (fn: () => void) => {
    setSent(null)
    fn()
  }

  return (
    <section id="order" ref={ref} className="order" aria-labelledby="order-title">
      <h2 id="order-title">주문서</h2>

      {chosen.length === 0 ? (
        <div className="order__empty">
          <Floater animal={zebra} seed={0.6} />
          <div>
            <p className="order__sulk">아직 하나도 안 골라서 얼룩말이 삐졌어요.</p>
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
                    <button type="button" onClick={() => edit(() => onRemove(d.id))} aria-label={`${d.ko} 빼기`}>
                      빼기
                    </button>
                  </li>
                ))}
              </ul>
              <label htmlFor="memo">셰프에게 한마디</label>
              <textarea
                id="memo"
                rows={2}
                maxLength={200}
                value={memo}
                placeholder="예: 파는 많이, 설거지는 네가"
                onChange={(e) => edit(() => setMemo(e.target.value))}
              />
              <button className="button" type="submit">{sent ? '한 번 더 보내기' : '셰프에게 보내기'}</button>
            </div>
            <Postmark />
          </form>
          <div className="order__pair">
            <Floater animal={chef} mood={sent ? 1 : 0.35} cheer={party || cheer} yaw={0.16} seed={2.4} />
            <Floater animal={her} cheer={party || cheer} seed={3.1} />
          </div>
          <div className="order__receipt" role="status">
            {sent && (
              <>
                <p>{RECEIPT[sent]}</p>
                {sent === 'manual' ? <pre>{letter}</pre> : <p className="order__ps">셰프가 웃었습니다. 일 년에 한 번 있는 일입니다.</p>}
              </>
            )}
          </div>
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
