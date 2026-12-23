import { chef, dishById, her } from '../data/menu'
import { Floater } from './Floater'
import { Stamp } from './Stamp'

export function Hero({ mood, cheer }: { mood: number; cheer: number }) {
  return (
    <header className="hero ink-red">
      <h1>
        <span className="hero__word" lang="en">NOJIMARU</span>
        <span className="hero__line">올해 크리스마스엔 뭐가 먹고 싶어?</span>
        <span className="hero__title">성탄특선</span>
      </h1>
      <div className="hero__frame" aria-hidden="true" />
      <div className="hero__pair">
        <Floater animal={chef} mood={mood} cheer={cheer} yaw={0.16} seed={0.2} />
        <Floater animal={her} cheer={cheer} seed={1.7} />
        <p className="aside">천천히 골라보시뿌</p>
      </div>
      <Stamp dish={dishById('galbijjim')!} className="hero__stamp hero__stamp--a" />
      <Stamp dish={dishById('pancake')!} className="hero__stamp hero__stamp--b" />
      <Stamp dish={dishById('toowoomba')!} className="hero__stamp hero__stamp--c" />
      <p className="hero__story">
        기자가 노지마루 오너셰프, 람따뚜이에게 물었다.
        <br />
        “올해는 메뉴가 왜 열두 개나 되죠?”
        <br />
        그는 모자를 고쳐 쓰며 말했다.
        <br />
        <b>“그녀가 뭘 고를지 아직 모르거든요.”</b>
      </p>
    </header>
  )
}
