// Everything she reads lives here. Edit freely; nothing else needs to change.

export type Dish = { id: string; ko: string; en: string; note: string; paper: string }

/** Files live in /public. `model` is a GLB; without one the cut-out picture floats instead. `yaw` turns it sideways. */
export type Animal = {
  still: string
  model?: string
  alt: string
  yaw?: number
  /** Shown underneath, in `tint` if there is one. */
  name?: string
  tint?: string
  /** Speech bubble. Pieces between " / " pop up one after another. */
  says?: string[]
  /**
   * Where the bubbles come from, line by line: [% from the left, % from the bottom] of the picture.
   * On the right half they open to the left, to stay on the page, unless a third value says otherwise.
   */
  mouths?: [x: number, y: number, opens?: 'left' | 'right'][]
  /** For two who take turns: 0 goes first, 1 answers. */
  turn?: 0 | 1
  /** This many copies of the model, all over the place. */
  crowd?: number
  /** Room to jump, as a share of its own picture. */
  headroom?: number
}

export type Course = {
  id: string
  title: string
  ink: 'red' | 'green'
  /** Tabbied pattern behind the animals. The first color is the ground, 'transparent' lets the page show through. */
  backdrop: { pattern: 'mixtape' | 'disque' | 'foliage' | 'pennantbox'; palette: string[]; seed: string }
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
  alt: '요리사 모자를 쓰고 초록 줄무늬 목도리를 두른, 인자하게 웃는 다람쥐',
}
export const her: Animal = {
  still: 'cast/chipmunk-her.webp',
  model: 'models/chipmunk-her.glb',
  alt: '빨간 털모자와 리본 목도리를 한 뾰로통한 다람쥐',
}
export const sunny: Animal = {
  name: '미지',
  tint: '#a86125', // the fur, next to the belly
  still: 'cast/chipmunk-sunny.webp',
  model: 'models/chipmunk-sunny.glb',
  alt: '두 팔을 벌리고 방긋 웃는 아기 다람쥐',
  says: ['미지당!'],
  mouths: [[75, 58, 'right']],
  turn: 0,
}
export const grumpy: Animal = {
  name: '소미',
  tint: '#9c4418',
  still: 'cast/chipmunk-grumpy.webp',
  model: 'models/chipmunk-grumpy.glb',
  alt: '엄마를 닮아 입이 삐죽 나온 아기 다람쥐',
  says: ['소미당!'],
  mouths: [[25, 58, 'left']],
  turn: 1,
}
export const pika: Animal = {
  name: '피카',
  still: 'cast/pika.webp',
  model: 'models/pika.glb',
  alt: '한 손을 번쩍 들고 활짝 웃는 피카',
  says: ['요리 레시피는 / 제 유튜브를 / 참고해주시피카! / 마음에 들면 / 좋댓구알 / 부탁드리피카!'],
}

/** The last word, next to 피카. Words between *stars* are gone over with a marker. */
export const greeting = {
  banner: ['메리 쿠리스마스', '미지당, 소미당 오픈소식을 전합니다'],
  lines: ['노지마루는 고객 여러분의 성원에 힘입어', '내년부터 두개의 패밀리 브랜드를 확장할 예정입니다', '*소미당*과 *미지당* 많이 사랑해주세요'],
  from: '노지마루 식구들 일동',
}
/** The ones with the red scarf call it out, the ones with the bow tie answer. */
export const penguins = ['cast/penguin-scarf.webp', 'cast/penguin-bow.webp']
export const chant = '마-미-무-마-무'

export const courses: Course[] = [
  {
    id: 'noodle',
    title: 'NOODLE',
    ink: 'green',
    backdrop: { pattern: 'mixtape', palette: ['transparent', '#e6e0cf', '#eee9db', '#e9e3d3', '#f0ecdf', '#e2dbc8'], seed: 'noodle' },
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
          '파랑파랑~ / 알리오 올리오라니, / 마늘밭에 불시착해서 / 사흘 동안 / 마늘 냄새가 나던 여름이 / 떠오르파랑~',
          '파랑파랑~ / 어릴 땐 / 국수 한 가닥을 / 안 끊고 다 먹으면 / 하늘을 날 수 있다고 / 믿었던 기억이 / 나파랑~',
          '파랑파랑~ / 숙제를 채점하던 시절엔 / 빨간 펜을 물고 자다가 / 부리가 빨개진 적도 / 있었파랑~',
          '파랑파랑~ / 눈사람 머리 위에서 / 캐럴을 부르다가 / 발이 얼어붙었던 / 크리스마스도 있었파랑~',
          '파랑파랑~ / 투움바까지 날아갔다가 / 크림소스에 반해서 / 돌아온 게 / 엊그제 같파랑~',
          '파랑파랑~ / 쿠를 처음 만난 날도 / 이렇게 추웠어. / 그때도 내가 / 먼저 말을 걸었파랑~',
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
      { id: 'janchiguksu', ko: '잔치국수', en: 'Janchi Guksu', note: '며칠전 먹어서 안고를거 알지만... 일단 추가합니다', paper: BERRY },
    ],
  },
  {
    id: 'stew',
    title: 'STEW',
    ink: 'red',
    backdrop: { pattern: 'disque', palette: ['transparent', '#ece2d8', '#eadfd4', '#f0e7de', '#fcf9f5', '#e6d9cc'], seed: 'stew' },
    hosts: [
      {
        name: '마멋',
        still: 'cast/marmot.webp',
        model: 'models/marmot.glb',
        alt: '양파를 까며 하염없이 우는 마멋',
        yaw: 0.16,
        says: ['양파 다 까면 / 집에 보내주시멋?', '집에 보내주시멋...', '흑흑... / Mahomet에 / 돌아가고 싶멋...'],
      },
      {
        name: '오합지졸',
        still: 'cast/meerkats.webp',
        model: 'models/meerkat.glb',
        alt: '제각각 딴 데를 보는 미어캣 다섯 마리',
        crowd: 5,
        // One line each. The fourth comes from the one who stands with its back to everybody.
        says: [
          '어... / 이렇게 많은 메뉴가 / 다 요리 가능하캣?',
          '어... / 저희도 / 먹고 싶캣',
          '어... / 가족이 / 늘어났캣',
          '어... / 다들 / 어디 보고 있캣?',
          '어... / 근데 / 누가 대장이캣?',
        ],
        mouths: [[35, 84], [86, 77], [14, 76], [66, 82], [50, 73]],
      },
    ],
    dishes: [
      { id: 'galbijjim', ko: '갈비찜', en: 'Galbijjim', note: '인스턴트팟으로 두번째 도전', paper: HONEY },
      { id: 'kimchijjigae', ko: '김치찌개', en: 'Kimchi Jjigae', note: '멸치육수코인으로 먹으면 둘이먹다 둘이 쓰러져도 모르는 김치찌개', paper: MINT },
      { id: 'budaejjigae', ko: '부대찌개', en: 'Budae Jjigae', note: '라면사리랑 치즈 들어갑니다', paper: PINE },
      { id: 'dakbokkeumtang', ko: '닭볶음탕', en: 'Dakbokkeumtang', note: '정호영 셰프님 메뉴 그대로!', paper: SKY },
    ],
  },
  {
    id: 'rice',
    title: 'RICE',
    ink: 'green',
    backdrop: { pattern: 'foliage', palette: ['transparent', '#e3e4d6', '#dcdecd', '#eaebdf', '#e0e0d0', '#d8dac8'], seed: 'rice' },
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
      { id: 'kimchirice', ko: '김치볶음밥', en: 'Kimchi Fried Rice', note: '안먹은지 오래돼서... 쿨타임 돌아왔나요?', paper: MINT },
      { id: 'eggrice', ko: '계란볶음밥', en: 'Egg Fried Rice', note: '노지마루의 2026년 클래식으로 자리잡고 있는 메뉴', paper: BERRY },
      { id: 'thairice', ko: '태국식 볶음밥', en: 'Thai Fried Rice', note: '태국에서 만났던 자객 아주머니 레시피 느낌으로...', paper: SKY },
    ],
  },
  {
    id: 'pan',
    title: 'PAN',
    ink: 'red',
    // Its folded corners are painted in the ground color, so that one has to be the white of the page.
    backdrop: { pattern: 'pennantbox', palette: ['#ffffff', '#f0e8d6', '#ebe1cb', '#f3ecdd', '#e8dec8', '#eee5d1'], seed: 'pan' },
    hosts: [
      {
        name: '피피새',
        still: 'cast/pipi.webp',
        model: 'models/pipi.glb',
        alt: '고개를 갸웃거리며 칭찬만 하는 노란 피피새',
        yaw: -0.36,
        says: [
          '뭘 골라도 / 다 맛있피!',
          '오늘도 / 너무 예쁘피!',
          '와아~ / 팬케익이다! / 벌써 행복하피!',
          '남편람뿌 요리는 / 세계 최고피!',
          '괜찮아, / 다 잘될거피!',
          '크리스마스에 / 다 같이 있어서 / 너무 좋피!',
        ],
      },
    ],
    dishes: [
      { id: 'pancake', ko: '팬케익', en: 'Pancake', note: '이틀에 한번은 먹고있지만... 크리스마스에도?', paper: PINE },
      { id: 'eggroll', ko: '계란말이', en: 'Korean Egg Roll', note: '노지마루 오프닝때부터 스테디셀러', paper: BERRY },
      { id: 'samgyeopsal', ko: '삼겹살', en: 'Pork Belly', note: '코스트코 삼겹살은 항상 옳다', paper: CREAM },
    ],
  },
]

export const asset = (path: string) => import.meta.env.BASE_URL + path

export const dishes = courses.flatMap((c) => c.dishes)
export const dishById = (id: string) => dishes.find((d) => d.id === id)
