import { frame, type Brush } from './art'
import { drawRear } from './turnaround'
import { bob } from './wardrobe'
import { baggage } from './baggage'
import { heroIds, spriteName, type HeroId } from '../content/catalog'

export type WalkView = 'side' | 'slope' | 'down' | 'up'

// Координаты в исходном кадре 32 × 46. Четыре фазы корпуса и восемь рисунков ног.
// Подошва опорной ноги идёт назад на длину пройденного шага. Её край всегда на строке 43.
export const passengers = [
  'baba',
  'promo',
  'ctrlM',
  'ctrlF',
  'scoot',
  'guard',
  'colleague',
  'smoker',
  'courier',
  'nastya',
  'fat',
  'seed'
] as const
const ink = '#120c18'
type Legs = readonly [cut: number, dark: string, light: string, sole: string]
const denim: Legs = [33, '#1d2648', '#354880', '#fffaf0']
const suit: Legs = [33, '#302e35', '#535568', '#9295a3']
export const styles: Record<string, Legs> = {
  serega: denim,
  varya: denim,
  gena: denim,
  rustam: [33, '#302e35', '#50465a', '#fffaf0'],
  lena: [37, '#a6876d', '#ffd0a8', '#d2424d'],
  zina: [36, '#4f1422', '#83314b', '#9c7585'],
  kostya: [33, '#273b60', '#406398', '#ced6dc'],
  tima: [36, '#302e35', '#4a4752', '#fffaf0'],
  baba: [37, '#4f1422', '#7a1f34', '#928896'],
  promo: [37, '#302e35', '#4a4752', '#ff665b'],
  ctrlM: [33, '#172541', '#344a78', '#606071'],
  ctrlF: [37, '#172541', '#344a78', '#606071'],
  scoot: [33, '#283857', '#3d5a8a', '#fffaf0'],
  guard: suit,
  fat: suit,
  colleague: [33, '#4f3520', '#855837', '#6e6c75'],
  smoker: [35, '#454959', '#7e8494', '#424455'],
  courier: suit,
  nastya: [35, '#263957', '#486b99', '#fff1d2'],
  seed: [35, '#4f3520', '#825b40', '#533524']
}
const walk = [5, 3, 0, -2, -5, -4, -1, 3],
  short = [4, 2, 0, -2, -4, -3, 0, 2],
  dash = [6, 3, 0, -3, -5, -6, -2, 4]
const lift = [0, 0, 0, 0, 0, 2, 3, 2],
  high = [0, 0, 0, 0, 1, 4, 5, 3]
const walkingKnee = [2, 2, 0, -1, -2, 0, 2, 3],
  runningKnee = [3, 2, 1, -1, -2, 0, 4, 5]
function leg(c: CanvasRenderingContext2D, style: Legs, i: number, near: boolean, fast: boolean, npc: boolean) {
  const [cut, dark, light, sole] = style
  const color = near ? light : dark
  const low = cut >= 36
  const x = 15 + (fast ? dash : npc ? short : walk)[i]!
  const y = 43 - Math.min((fast ? high : lift)[i]!, low ? 3 : 6)
  const knee = 15 + (fast ? runningKnee : walkingKnee)[i]!
  const hip = near ? 16 : 14
  const joint = Math.min(cut + (low ? 1 : 3), y - 3)
  for (let row = cut - 1; row <= y - 2; row++) {
    const k =
      row <= joint
        ? hip + ((knee - hip) * (row - cut + 1)) / (joint - cut + 1)
        : knee + ((x - knee) * (row - joint)) / (y - 2 - joint)
    const left = Math.round(k) - 2
    c.fillStyle = ink
    c.fillRect(left, row, 5, 1)
    c.fillStyle = color
    c.fillRect(left + 1, row, 3, 1)
  }
  c.fillStyle = ink
  c.fillRect(x - 2, y - 2, 5, 3)
  c.fillRect(x + 3, y - 1, 2, 2)
  c.fillStyle = near ? sole : '#777382'
  c.fillRect(x - 1, y - 1, 5, 1)
  c.fillStyle = near ? light : dark
  c.fillRect(x - 1, y - 2, 3, 1)
}
// Один цикл переноса веса. На ступенях свободная стопа проходит выше опорной,
// при подъёме видна пятка, при спуске носок. Короткий шаг не уходит под подол.
const height = [0, 0, 0, 0, 1, 3, 5, 2]
const spread = [0, 0, 0, 0, 0, 1, 1, 0]
function verticalLeg(c: CanvasRenderingContext2D, id: HeroId, style: Legs, i: number, d: number, up: boolean) {
  const [cut, shade, fabric, sole] = style
  const raised = Math.min(height[i] ?? 0, 40 - cut)
  const foot = 43 - raised
  const hip = 15 + d * 3,
    toe = hip + d * (spread[i] ?? 0)
  const shadeSide = up ? d > 0 : d < 0
  for (let y = cut - 1; y <= foot - 2; y++) {
    const knee = y >= foot - 4 ? toe : hip
    c.fillStyle = ink
    c.fillRect(knee - 2, y, 5, 1)
    c.fillStyle = shadeSide ? shade : fabric
    c.fillRect(knee - 1, y, 3, 1)
    if (y === foot - 3 && i === 1) c.fillStyle = shadeSide ? fabric : shade
    else if (id === 'gena') c.fillStyle = shadeSide ? '#97917f' : '#fffaf0'
    else continue
    c.fillRect(knee + d, y, 1, 1)
  }
  c.fillStyle = ink
  c.fillRect(toe - 2, foot - 2, 5, 3)
  c.fillStyle = up && raised ? '#97917f' : sole
  c.fillRect(toe - 1, foot - 1, 3, 1)
  if (i === 2 || raised) {
    c.fillStyle = raised && up ? '#525660' : shadeSide ? fabric : shade
    c.fillRect(toe - 1, foot - 2, 3, 1)
  }
  if (i === 3) {
    c.fillStyle = sole
    c.fillRect(toe + d, foot - 2, 1, 1)
  }
}
const standing = new WeakMap<ReturnType<typeof frame>, HTMLCanvasElement>()
export function rearPose(
  b: Brush,
  source: ReturnType<typeof frame>,
  id: HeroId,
  x: number,
  y: number,
  lean: number,
  lift: number
) {
  let img = standing.get(source)
  if (!img) {
    img = document.createElement('canvas')
    img.width = source.w
    img.height = source.h
    const c = img.getContext('2d')!
    const style = styles[spriteName(id)]!
    verticalLeg(c, id, style, -1, -1, true)
    verticalLeg(c, id, style, -1, 1, true)
    drawRear(c, id, lean, lift)
    standing.set(source, img)
  }
  b.c.drawImage(img, x - 16, y - 44)
}
const cache = new Map<string, HTMLCanvasElement>()
// Создаём компактную ленту один раз на тип. Вторая половина зеркальна вплоть до носка.
const playerSprites = new Map<string, HeroId>(heroIds.map((id) => [spriteName(id), id]))
function strip(name: string, fast: boolean, view: WalkView) {
  const id = playerSprites.get(name)
  const npc = !id
  const surface = document.createElement('canvas')
  surface.width = 8 * 34
  surface.height = 96
  const c = surface.getContext('2d')!
  c.imageSmoothingEnabled = false
  const style = styles[name]!
  for (let i = 0; i < 8; i++) {
    const pose = i >> 1
    c.setTransform(1, 0, 0, 1, i * 34, 0)
    if (id && (view === 'down' || view === 'up')) {
      verticalLeg(c, id, style, i, -1, view === 'up')
      verticalLeg(c, id, style, (i + 4) % 8, 1, view === 'up')
    } else {
      leg(c, style, (i + 4) % 8, false, fast, npc)
      leg(c, style, i, true, fast, npc)
    }
    if (view === 'up' && id) {
      drawRear(c, id, 0, bob(i), pose)
      continue
    }
    const f = frame(npc ? 'ch' : 'heroes', name + (fast ? '_run_' : '_walk_') + pose)
    const cut = style[0]
    c.drawImage(f.img, f.x, f.y, 32, cut, 0, 0, 32, cut)
    // Нижний край длинных предметов находится перед коленом.
    if (name === 'courier') c.drawImage(f.img, f.x + 16, f.y + cut, 16, 4, 16, cut, 16, 4)
    if (name === 'baba') {
      const tip = [20, 21, 22, 21][pose]!
      c.fillStyle = ink
      c.fillRect(tip - 1, 35, 3, 9)
      c.fillStyle = '#b69254'
      c.fillRect(tip, 35, 1, 8)
    }
    if (id === 'baba' || id === 'tima') {
      const bag = id === 'baba'
      const center = bag
        ? fast
          ? [16, 19, 22, 19]
          : [15, 16, 17, 16]
        : fast
          ? [16, 19, 22, 19]
          : [14, 16, 18, 16]
      const y = (bag ? (fast ? 30 : 34) : fast ? 34 : 36) + bob(i)
      baggage(c, id, center[pose]!, y)
    }
  }
  c.setTransform(-1, 0, 0, 1, surface.width, 48)
  c.drawImage(surface, 0, 0, surface.width, 46, 0, 0, surface.width, 46)
  return surface
}
export function phase(distance: number, npc = false) {
  return Math.floor(distance * (npc ? 0.5 : 0.4)) % 8
}
export function stride(
  b: Brush,
  name: string,
  x: number,
  y: number,
  left: boolean,
  i: number,
  fast = false,
  view: WalkView = 'side'
) {
  const key = fast ? name + 'Run' : view === 'up' || view === 'down' ? name + view : name
  let img = cache.get(key)
  if (!img) {
    img = strip(name, fast, view)
    cache.set(key, img)
  }
  const sx = i * 34
  b.c.drawImage(
    img,
    left ? img.width - sx - 32 : sx,
    left ? 48 : 0,
    32,
    46,
    Math.round(x) - 16,
    Math.round(y) - 44,
    32,
    46
  )
}
