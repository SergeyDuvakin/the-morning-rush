export const routeIds = ['R01', 'R02', 'R03', 'R04', 'R05', 'R06', 'R07', 'R08'] as const
export type RouteId = (typeof routeIds)[number]
export const heroIds = ['serega', 'baba', 'varya', 'rustam', 'lena', 'gena', 'kostya', 'tima'] as const
export type HeroId = (typeof heroIds)[number]
export const zones = [
  'street1',
  'gate',
  'escalator',
  'platform',
  'car',
  'exit',
  'street2',
  'bus',
  'transfer',
  'mcd',
  'mck',
  'office',
  'park',
  'shop',
  'garden'
] as const
export type Zone = (typeof zones)[number]
export const labels: Record<Zone, string> = {
  street1: 'Улица',
  gate: 'Турникеты',
  escalator: 'Эскалатор',
  platform: 'Платформа',
  car: 'Вагон',
  exit: 'Выход в город',
  street2: 'У офиса',
  bus: 'Остановка',
  transfer: 'Пересадка',
  mcd: 'МЦД',
  mck: 'МЦК',
  office: 'Бизнес-центр',
  park: 'В парке',
  shop: 'Магазин',
  garden: 'На дачу'
}
export const stages: Record<Zone, number> = {
  street1: 1,
  gate: 2,
  escalator: 2,
  platform: 2,
  car: 2,
  exit: 2,
  street2: 3,
  bus: 1,
  transfer: 2,
  mcd: 1,
  mck: 2,
  office: 3,
  park: 1,
  shop: 1,
  garden: 1
}
export const week = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница'] as const
export const tasks = [
  'Никого не толкни',
  'Займи сиденье',
  'Держись за поручень',
  'Уступи место',
  'Сохрани 20 секунд',
  'Обойдись без скандала',
  'Купи кофе',
  'Заряди телефон',
  'Найди секрет',
  'Проедь без проверки'
] as const
function route(
  idx: number,
  name: string,
  points: number,
  days: number,
  min: number,
  max: number,
  plan: string,
  description: string
) {
  return { idx, name, points, days, min, max, nodes: plan.split('|'), description }
}
export const routes: Record<RouteId, ReturnType<typeof route>> = {
  R01: route(1, 'Первый день', 0, 0, 150, 180, 'Дом|Метро|Офис', 'Сядь в поезд и доберись до офиса к 09:00.'),
  R02: route(
    4,
    'Через светофор',
    1200,
    2,
    180,
    220,
    'Дом|Переход|Метро|Офис',
    'Сложный перекрёсток, лужи и кофе на бегу.'
  ),
  R03: route(
    8,
    'С пересадкой',
    3500,
    4,
    220,
    265,
    'Дом|Метро|Пересадка|Офис',
    'Две линии метро и встречный поток на пересадке.'
  ),
  R04: route(
    10,
    'Автобус до метро',
    6500,
    6,
    220,
    275,
    'Дом|Автобус|Метро|Офис',
    'Успей к автобусу и обойди стройку.'
  ),
  R05: route(
    12,
    'Бизнес-центр',
    10000,
    8,
    255,
    315,
    'Дом|Метро|БЦ|Офис',
    'Лифт с очередью или четырнадцать этажей пешком?'
  ),
  R06: route(
    14,
    'По кольцу',
    15000,
    11,
    290,
    350,
    'Дом|Метро|МЦК|Офис',
    'Пересядь на кольцо и найди нужный вагон.'
  ),
  R07: route(
    16,
    'Из области',
    21000,
    14,
    330,
    385,
    'Дом|МЦД|Метро|БЦ|Офис',
    'Покажи билет контролёру до посадки в электричку. Впереди метро.'
  ),
  R08: route(
    19,
    'Через весь город',
    28000,
    18,
    375,
    420,
    'Дом|Автобус|Метро|МЦК|БЦ|Офис',
    'Автобус, пересадка в метро, кольцо и офис.'
  )
}
function hero(name: string, speed: number, threshold: number, price: number, trait: string) {
  return { name, speed, threshold, price, trait }
}
export const heroes: Record<HeroId, ReturnType<typeof hero>> = {
  serega: hero('Серёга', 72, 0, 0, 'Знает дорогу наизусть. Всё равно опаздывает.'),
  baba: hero('Бабка Зинаида', 68, 2450, 0, 'Толпа меньше замедляет. На прямой идёт медленнее.'),
  varya: hero('Варя', 76, 980, 45, 'Теряет вдвое меньше нервов. Позже замечает двери.'),
  rustam: hero('Рустам', 84, 3140, 75, 'Бежит быстрее. Короб мешает пройти турникет.'),
  lena: hero('Лена', 70, 4030, 80, 'Кофе ускоряет старт. На лестнице осторожничает.'),
  gena: hero('Гена', 68, 5050, 100, 'Стоит как скала. Быстрее доводит до скандала.'),
  kostya: hero('Костя', 72, 6090, 110, 'Заранее видит место. Хуже переносит давку.'),
  tima: hero('Тимоха', 78, -1, 0, 'Легко протискивается. Слабый толчок.')
}
export const spriteName = (h: HeroId) => (h === 'baba' ? 'zina' : h)
export const routeNumber = (r: RouteId) => routeIds.indexOf(r) + 1
export const timeText = (s: number) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')
export const cityTime = (left: number, total: number) =>
  '0' + timeText(Math.floor((1200 * (total - left)) / total / 60) + 520)
export const numberText = (n: number) => n.toLocaleString('ru-RU')
function counted(n: number, one: string, few: string, many: string) {
  const mod = n % 10
  const form = n % 100 >= 11 && n % 100 <= 14 ? many : mod === 1 ? one : mod >= 2 && mod <= 4 ? few : many
  return numberText(n) + ' ' + form
}
export const formatDays = (d: number) => counted(d, 'день', 'дня', 'дней')
export const coinsText = (n: number) => counted(n, 'монета', 'монеты', 'монет')
export const pointsText = (n: number) => counted(n, 'очко', 'очка', 'очков')
export function fromIndex(idx: unknown) {
  return routeIds.find((id) => routes[id].idx === idx)
}
export function fromNumber(n: unknown) {
  return typeof n === 'number' && Number.isInteger(n) ? routeIds[n - 1] : undefined
}
export const supported = (r: RouteId) => journeys[r].length > 0
export const journeys: Record<RouteId, Zone[]> = {
  R01: ['street1', 'gate', 'escalator', 'platform', 'car', 'exit', 'street2'],
  R02: ['street1', 'gate', 'escalator', 'platform', 'car', 'exit', 'street2'],
  R03: ['street1', 'gate', 'escalator', 'platform', 'car', 'transfer', 'platform', 'car', 'exit', 'street2'],
  R04: ['street1', 'bus', 'gate', 'escalator', 'platform', 'car', 'exit', 'street2'],
  R05: ['street1', 'gate', 'escalator', 'platform', 'car', 'exit', 'street2', 'office'],
  R06: ['street1', 'gate', 'escalator', 'platform', 'car', 'transfer', 'mck', 'car', 'exit', 'street2'],
  R07: ['street1', 'mcd', 'car', 'gate', 'escalator', 'platform', 'car', 'exit', 'street2', 'office'],
  R08: [
    'street1',
    'bus',
    'gate',
    'escalator',
    'platform',
    'car',
    'transfer',
    'platform',
    'car',
    'transfer',
    'mck',
    'car',
    'exit',
    'street2',
    'office'
  ]
}
export const chapters = ['Метро', 'Улица', 'Железная дорога', 'Бизнес-центр']
export const lessons: Zone[][] = [['platform', 'car'], ['street1'], ['mcd'], ['office']]
export const souvenirs = [
  'Пакет',
  'Панама',
  'Сердечко',
  'Колпак',
  'Уши',
  'Очки',
  'Морковка',
  'Значок',
  'Шарф',
  'Термос'
]
export const outings = ['shop', 'garden', 'park'] as const
export type Outing = (typeof outings)[number]
export function taskFor(id: RouteId, day: number, money: number) {
  if (day >= 4 && day % 5 === 3) return 4
  if ((id === 'R07' || id === 'R08') && day % 2) return 7
  if (id === 'R02' && money >= 8) return 6
  if (id === 'R03' && day % 2) return 8
  if (id === 'R07') return 9
  return (day - 1) % 6
}
export function lineName(zone: Zone, plan: Zone[], index: number) {
  const leg = zone === 'car' ? plan[index - 1] : zone
  return leg === 'mcd' ? 'МЦД' : leg === 'mck' ? 'МЦК' : 'Метро'
}
export function station(plan: Zone[], index: number) {
  const next = plan[index + 1]
  if (next === 'transfer') return plan[index + 2] === 'mck' ? 'Кольцевая' : 'Пересадочная'
  if (next === 'gate') return 'Сонная'
  return 'Планёрная'
}
