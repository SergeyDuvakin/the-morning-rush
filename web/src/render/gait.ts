import { frame, type Brush } from './art'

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
const cache = new Map<string, HTMLCanvasElement>()
// Создаём компактную ленту один раз на тип. Вторая половина зеркальна вплоть до носка.
function strip(name: string, npc: boolean, fast: boolean) {
  const surface = document.createElement('canvas')
  surface.width = 8 * 34
  surface.height = 96
  const c = surface.getContext('2d')!
  c.imageSmoothingEnabled = false
  const style = styles[name]!
  for (let i = 0; i < 8; i++) {
    const pose = i >> 1
    const f = frame(npc ? 'ch' : 'heroes', name + (fast ? '_run_' : '_walk_') + pose)
    c.setTransform(1, 0, 0, 1, i * 34, 0)
    leg(c, style, (i + 4) % 8, false, fast, npc)
    leg(c, style, i, true, fast, npc)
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
    if (name === 'zina') {
      const center = (fast ? [16, 19, 22, 19] : [15, 16, 17, 16])[pose]!
      const y = fast ? 30 - (pose % 2) : 34 - (pose % 2)
      c.fillStyle = ink
      c.fillRect(center - 3, y + 1, 7, 7)
      c.fillStyle = '#f8eaca'
      c.fillRect(center - 2, y + 2, 5, 5)
      c.fillStyle = '#c63950'
      c.fillRect(center - 1, y + 2, 1, 5)
      c.fillRect(center - 2, y + 4, 5, 1)
      c.fillStyle = '#f2b48a'
      c.fillRect(center - 1, y, 2, 2)
    }
    if (name === 'tima') {
      const x = (fast ? [17, 21, 23, 21] : [15, 17, 19, 17])[pose]!
      const y = (fast ? 34 : 37) - (pose % 2)
      c.fillStyle = ink
      c.fillRect(x - 2, y - 2, 5, 8)
      c.fillStyle = '#5b72bd'
      c.fillRect(x - 1, y, 3, 5)
      c.fillStyle = '#eeecbf'
      c.fillRect(x - 1, y - 1, 3, 1)
      c.fillStyle = '#2c3a6e'
      c.fillRect(x - 1, y + 3, 3, 2)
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
  npc: boolean,
  fast = false
) {
  const key = fast ? name + 'Run' : name
  let img = cache.get(key)
  if (!img) {
    img = strip(name, npc, fast)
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
