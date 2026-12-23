// Everything she reads or picks lives here. Edit freely; nothing else needs to change.

export type Dish = { id: string; ko: string; en: string; note: string; paper: string }

/** Files live in /public. `model` is a GLB; without one the cut-out picture floats instead. `yaw` turns it sideways. */
export type Animal = { still: string; model?: string; alt: string; yaw?: number }

export type Course = {
  id: string
  title: string
  ink: 'red' | 'green'
  line: string
  hosts: Animal[]
  /** What the first host keeps saying, over and over. */
  chatter?: string[]
  idle: string
  cheer: string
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
  still: 'cast/chipmunk-sunny.webp',
  model: 'models/chipmunk-sunny.glb',
  alt: '두 팔을 벌리고 방긋 웃는 아기 다람쥐',
}
export const grumpy: Animal = {
  still: 'cast/chipmunk-grumpy.webp',
  model: 'models/chipmunk-grumpy.glb',
  alt: '부모님을 닮아 입이 삐죽 나온 아기 다람쥐',
}
export const zebra: Animal = { still: 'cast/zebra.webp', alt: '등을 돌리고 선 얼룩말' }
export const penguins = ['cast/penguin-scarf.webp', 'cast/penguin-bow.webp']

export const courses: Course[] = [
  {
    id: 'noodle',
    title: 'NOODLE',
    ink: 'green',
    line: '후루룩 소리 크게 내도 되는 크리스마스',
    hosts: [
      { still: 'cast/bluebird.webp', alt: '쉬지 않고 떠드는 파랑새', yaw: 0.3 },
      { still: 'cast/ku.webp', alt: '활짝 웃으며 들어주는 여우 쿠', yaw: -0.3 },
    ],
    chatter: ['근데 있잖아', '내 말 좀 들어봐', '아니 그게 아니라', '면은 말이야', '아 맞다!', '어디까지 했더라?', '그래서 내가 그랬지', '쿠, 듣고 있지?'],
    idle: '파랑새는 한 시간째 면 얘기 중. 쿠는 듣는 중.',
    cheer: '우리도 그거 고르려고 했는데!',
    dishes: [
      { id: 'aglio', ko: '알리오 올리오', en: 'Aglio e Olio', note: '파프리카 가루로 한층 더 맛을 업그레이드 시킨 알리오 올리오', paper: PINE },
      { id: 'toowoomba', ko: '투움바 파스타', en: 'Toowoomba Pasta', note: '또 돌아온 람따뚜이 키친 특별 메뉴!', paper: SKY },
      { id: 'janchiguksu', ko: '잔치국수', en: 'Janchi Guksu', note: '잔치가 별건가요. 둘이 먹으면 잔치죠.', paper: BERRY },
    ],
  },
  {
    id: 'stew',
    title: 'STEW',
    ink: 'red',
    line: '밥 한 공기는 서비스, 두 공기도 서비스',
    hosts: [
      { still: 'cast/marmot.webp', alt: '배를 움켜쥔 배고픈 마멋', yaw: 0.1 },
      { still: 'cast/meerkat.webp', alt: '깜짝 놀라 두리번거리는 미어캣', yaw: -0.14 },
    ],
    idle: '마멋은 배고프고, 미어캣은 망보는 중',
    cheer: '이제 좀 살 것 같아요…',
    dishes: [
      { id: 'galbijjim', ko: '갈비찜', en: 'Galbijjim', note: '제일 오래 걸리는 메뉴. 그래도 고르시면 합니다.', paper: HONEY },
      { id: 'kimchijjigae', ko: '김치찌개', en: 'Kimchi Jjigae', note: '전골처럼 오랜시간 자글자글 졸인 삼겹살 가득 김치찌개', paper: MINT },
      { id: 'budaejjigae', ko: '부대찌개', en: 'Budae Jjigae', note: '부대찌개는 산마루에서만 먹나요?', paper: PINE },
      { id: 'dakbokkeumtang', ko: '닭볶음탕', en: 'Dakbokkeumtang', note: '감자까지 빨갛게 졸였습니다. 아래 사는 피피새한테는 비밀이에요.', paper: SKY },
    ],
  },
  {
    id: 'rice',
    title: 'RICE',
    ink: 'green',
    line: '불맛은 셰프의 자존심입니다',
    hosts: [{ still: 'cast/bungi.webp', alt: '눈썹을 치켜세운 근엄한 붱이' }],
    idle: '붱이가 밥알 하나하나 지켜보고 있다',
    cheer: '…훌륭한 선택이다',
    dishes: [
      { id: 'kimchirice', ko: '김치볶음밥', en: 'Kimchi Fried Rice', note: '마법의 백색가루 미원은 조금만 넣을께요', paper: MINT },
      { id: 'eggrice', ko: '계란볶음밥', en: 'Egg Fried Rice', note: '계란은 인당 세 알. 협상 가능합니다.', paper: BERRY },
      { id: 'thairice', ko: '태국식 볶음밥', en: 'Thai Fried Rice', note: '비행기표보다 훨씬 저렴하게 모십니다', paper: SKY },
    ],
  },
  {
    id: 'pan',
    title: 'PAN',
    ink: 'red',
    line: '프라이팬 하나로 어디까지 되나 봅시다',
    hosts: [{ still: 'cast/pipi.webp', alt: '고개를 갸웃거리는 노란 피피새', yaw: -0.42 }],
    idle: '피피새, 계란말이에 대해서는 노코멘트',
    cheer: '…못 본 걸로 할게요',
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
