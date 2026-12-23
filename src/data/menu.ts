// Everything she reads lives here. Edit freely; nothing else needs to change.

export type Dish = { id: string; ko: string; en: string; note: string; paper: string }

/** Files live in /public. `model` is a GLB; without one the cut-out picture floats instead. `yaw` turns it sideways. */
export type Animal = {
  still: string
  model?: string
  alt: string
  yaw?: number
  /** Shown underneath. */
  name?: string
  /** Speech bubble. Pieces between " / " pop up one after another. */
  says?: string[]
  /** This many copies of the model, all over the place. */
  crowd?: number
  /** Room to jump, as a share of its own picture. */
  headroom?: number
}

export type Course = {
  id: string
  title: string
  ink: 'red' | 'green'
  /** Above the dishes. */
  line?: string
  hosts: Animal[]
  dishes: Dish[]
}

const MINT = '#c3e4df'
const PINE = '#1f6b45'
const CREAM = '#f3e3c3'
const BERRY = '#d9483a'
const SKY = '#8fc1cf'
const HONEY = '#efb84a'

export const chef: Animal = {
  still: 'cast/chipmunk-chef.webp',
  model: 'models/chipmunk-chef.glb',
  alt: '요리사 모자를 쓰고 초록 줄무늬 목도리를 두른 뾰로통한 다람쥐',
}
export const her: Animal = {
  still: 'cast/chipmunk-her.webp',
  model: 'models/chipmunk-her.glb',
  alt: '빨간 털모자와 리본 목도리를 한 뾰로통한 다람쥐',
}
export const sunny: Animal = {
  name: '미지',
  still: 'cast/chipmunk-sunny.webp',
  model: 'models/chipmunk-sunny.glb',
  alt: '두 팔을 벌리고 방긋 웃는 아기 다람쥐',
}
export const grumpy: Animal = {
  name: '소미',
  still: 'cast/chipmunk-grumpy.webp',
  model: 'models/chipmunk-grumpy.glb',
  alt: '부모님을 닮아 입이 삐죽 나온 아기 다람쥐',
}
export const pika: Animal = {
  name: '피카',
  still: 'cast/pika.webp',
  model: 'models/pika.glb',
  alt: '한 손을 번쩍 들고 활짝 웃는 피카',
  says: ['요리 레시피는 / 제 유튜브를 / 참고해주시피카! / 마음에 들면 / 좋댓구알 / 부탁드리피카!'],
}

/** The last word, next to 피카. */
export const greeting = {
  title: '메리 쿠리스마스',
  lines: ['올 한 해도 정말 수고 많았뿌.', '뭘 고르든 셰프 람따뚜이가 정성껏 만들어 주겠뿌.', '따뜻하고 배부른 크리스마스 보내뿌!'],
  from: '노지마루 식구들 일동',
}
export const penguins = ['cast/penguin-scarf.webp', 'cast/penguin-bow.webp']

export const courses: Course[] = [
  {
    id: 'noodle',
    title: 'NOODLE',
    ink: 'green',
    line: '후루룩 소리 크게 내도 되는 크리스마스',
    hosts: [
      {
        name: '파랑새',
        still: 'cast/bluebird.webp',
        model: 'models/bluebird.glb',
        alt: '쉬지 않고 추억을 이야기하는 파랑새',
        yaw: 0.28,
        // Always starts with 파랑파랑~ and always about the old days.
        says: [
          '파랑파랑~ / 크리스마스 메뉴를 보니, / 나홀로집에를 보며 / 우아하게 / 스파클링와인을 마시던 / 기억이 새록새록 / 나파랑~',
          '파랑파랑~ / 알리오 올리오라니, / 마늘밭에 불시착해서 / 사흘 동안 / 마늘 냄새가 나던 여름이 / 떠올라파랑~',
          '파랑파랑~ / 어릴 땐 / 국수 한 가닥을 / 안 끊고 다 먹으면 / 하늘을 날 수 있다고 / 믿었던 기억이 / 나파랑~',
          '파랑파랑~ / 숙제를 채점하던 시절엔 / 빨간 펜을 물고 자다가 / 부리가 빨개진 적도 / 있었지파랑~',
          '파랑파랑~ / 눈사람 머리 위에서 / 캐럴을 부르다가 / 발이 얼어붙었던 / 크리스마스도 있었어파랑~',
          '파랑파랑~ / 투움바까지 날아갔다가 / 크림소스에 반해서 / 돌아온 게 / 엊그제 같아파랑~',
          '파랑파랑~ / 쿠를 처음 만난 날도 / 이렇게 추웠어. / 그때도 내가 / 먼저 말을 걸었지파랑~',
        ],
      },
      {
        name: '쿠',
        still: 'cast/ku.webp',
        model: 'models/ku.glb',
        alt: '선물 상자 위로 뛰어오르는 여우 쿠',
        yaw: -0.24,
        headroom: 0.24,
        says: ['메리 쿠리스마스 / 쿠우우우우우우우우우우우우!'],
      },
    ],
    dishes: [
      { id: 'aglio', ko: '알리오 올리오', en: 'Aglio e Olio', note: '15분이면 만들 수 있는 클래식 파스타', paper: PINE },
      { id: 'toowoomba', ko: '투움바 파스타', en: 'Toowoomba Pasta', note: '또 돌아온 람따뚜이 키친 특별 메뉴!', paper: SKY },
      { id: 'janchiguksu', ko: '잔치국수', en: 'Janchi Guksu', note: '며칠전 먹어서 안고를거 알지만... 일단 추가뿌', paper: BERRY },
    ],
  },
  {
    id: 'stew',
    title: 'STEW',
    ink: 'red',
    hosts: [
      {
        name: '마멋',
        still: 'cast/marmot.webp',
        model: 'models/marmot.glb',
        alt: '양파를 까며 하염없이 우는 마멋',
        yaw: 0.16,
        says: ['양파 다 까면 / 집에 보내주시멋?', '집에 보내주시멋...', '흑흑... / Mahomet에 / 돌아가고 싶멋...'],
      },
      { name: '오합지졸', still: 'cast/meerkats.webp', model: 'models/meerkat.glb', alt: '제각각 딴 데를 보는 미어캣 다섯 마리', crowd: 5 },
    ],
    dishes: [
      { id: 'galbijjim', ko: '갈비찜', en: 'Galbijjim', note: '제일 오래 걸리는 메뉴. 그래도 고르면 한뿌.', paper: HONEY },
      { id: 'kimchijjigae', ko: '김치찌개', en: 'Kimchi Jjigae', note: '전골처럼 오랜시간 자글자글 졸인 삼겹살 가득 김치찌개', paper: MINT },
      { id: 'budaejjigae', ko: '부대찌개', en: 'Budae Jjigae', note: '부대찌개는 산마루에서만 먹나요?', paper: PINE },
      { id: 'dakbokkeumtang', ko: '닭볶음탕', en: 'Dakbokkeumtang', note: '감자까지 빨갛게 졸였뿌. 아래 사는 피피새한테는 비밀이뿌.', paper: SKY },
    ],
  },
  {
    id: 'rice',
    title: 'RICE',
    ink: 'green',
    hosts: [
      {
        name: '붱이',
        still: 'cast/bungi.webp',
        model: 'models/bungi.glb',
        alt: '눈썹을 치켜세운 근엄한 붱이',
        says: ['메뉴 만들어도 / 여기 없는거 / 고를것같붱'],
      },
    ],
    dishes: [
      { id: 'kimchirice', ko: '김치볶음밥', en: 'Kimchi Fried Rice', note: '마법의 백색가루 미원은 조금만 넣을께요', paper: MINT },
      { id: 'eggrice', ko: '계란볶음밥', en: 'Egg Fried Rice', note: '계란은 인당 세 알. 협상 가능하뿌.', paper: BERRY },
      { id: 'thairice', ko: '태국식 볶음밥', en: 'Thai Fried Rice', note: '비행기표보다 훨씬 저렴하게 모십니다', paper: SKY },
    ],
  },
  {
    id: 'pan',
    title: 'PAN',
    ink: 'red',
    hosts: [
      {
        name: '피피새',
        still: 'cast/pipi.webp',
        model: 'models/pipi.glb',
        alt: '고개를 갸웃거리며 칭찬만 하는 노란 피피새',
        yaw: -0.36,
        says: [
          '뭘 골라도 / 다 맛있피피!',
          '오늘도 / 너무 예쁘피피!',
          '와아~ / 팬케익이다! / 벌써 행복하피피!',
          '셰프님 요리는 / 세계 최고피피!',
          '괜찮아, / 다 잘될거피피!',
          '크리스마스에 / 다 같이 있어서 / 너무 좋피피!',
        ],
      },
    ],
    dishes: [
      { id: 'pancake', ko: '팬케익', en: 'Pancake', note: '이거 믹스에 물만 넣으면 되는거 맞나요', paper: PINE },
      { id: 'eggroll', ko: '계란말이', en: 'Korean Egg Roll', note: '냉장고에 계란이 넘칠땐… 동결건조 대파가 아직 많이 남아있을때…', paper: BERRY },
      { id: 'samgyeopsal', ko: '삼겹살', en: 'Pork Belly', note: '코스트코 삼겹살은 항상 옳다', paper: CREAM },
    ],
  },
]

export const asset = (path: string) => import.meta.env.BASE_URL + path

export const dishes = courses.flatMap((c) => c.dishes)
export const dishById = (id: string) => dishes.find((d) => d.id === id)
