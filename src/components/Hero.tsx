import { dishById } from '../data/menu'
import { Family } from './Family'
import { Stamp } from './Stamp'

export function Hero() {
  return (
    <header className="hero ink-red">
      <h1>
        <span className="hero__word" lang="en">NOJIMARU</span>
        <span className="hero__line">올해 크리스마스엔 뭐가 먹고 싶어?</span>
        <span className="hero__title">성탄특선</span>
      </h1>
      <div className="hero__frame" aria-hidden="true" />
      <Family>
        <p className="aside">쏘미지 뭐먹고싶어?</p>
      </Family>
      <Stamp dish={dishById('galbijjim')!} className="hero__stamp hero__stamp--a" />
      <Stamp dish={dishById('pancake')!} className="hero__stamp hero__stamp--b" />
      <Stamp dish={dishById('toowoomba')!} className="hero__stamp hero__stamp--c" />
      <p className="hero__story">
        올해는 미지와 소미가 고르는
        <br />
        크리스마스 특선 메뉴!
        <br />
        할라카푸! 마-미-무-마-무!
        <br />
        <b>알랄랄랄랄랄랄랄라!!!</b>
      </p>
    </header>
  )
}
