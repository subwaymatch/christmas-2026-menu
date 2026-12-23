// Everything she reads or picks lives here. Edit freely; nothing else needs to change.

export type Dish = { id: string; ko: string; en: string; note: string; paper: string }

/** Files live in /public. `model` is a GLB; without one the cut-out picture floats instead. */
export type Animal = { still: string; model?: string; alt: string }

export type Course = {
  id: string
  title: string
  ink: 'red' | 'green'
  line: string
  hosts: Animal[]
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
      { still: 'cast/bluebird.webp', alt: '날개를 활짝 편 파랑새' },
      { still: 'cast/fox.webp', alt: '신나서 웃는 여우' },
    ],
    idle: '둘은 벌써 면 얘기로 한 시간째',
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
    hosts: [{ still: 'cast/beaver.webp', alt: '배를 움켜쥔 배고픈 비버' }],
    idle: '배가 고파서 이러고 있습니다',
    cheer: '이제 좀 살 것 같아요…',
    dishes: [
      { id: 'galbijjim', ko: '갈비찜', en: 'Galbijjim', note: '제일 오래 걸리는 메뉴. 그래도 고르시면 합니다.', paper: HONEY },
      { id: 'kimchijjigae', ko: '김치찌개', en: 'Kimchi Jjigae', note: '전골처럼 오랜시간 자글자글 졸인 삼겹살 가득 김치찌개', paper: MINT },
      { id: 'budaejjigae', ko: '부대찌개', en: 'Budae Jjigae', note: '부대찌개는 산마루에서만 먹나요?', paper: PINE },
      { id: 'dakbokkeumtang', ko: '닭볶음탕', en: 'Dakbokkeumtang', note: '감자까지 빨갛게 졸였습니다. 아래 사는 병아리한테는 비밀이에요.', paper: SKY },
    ],
  },
  {
    id: 'rice',
    title: 'RICE',
    ink: 'green',
    line: '불맛은 셰프의 자존심입니다',
    hosts: [{ still: 'cast/hawk.webp', alt: '눈썹을 치켜세운 근엄한 매' }],
    idle: '밥알 하나하나 지켜보고 있다',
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
    hosts: [{ still: 'cast/chick.webp', alt: '옆을 흘겨보는 노란 병아리' }],
    idle: '계란말이에 대해서는 노코멘트',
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
