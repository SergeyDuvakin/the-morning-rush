import type { HeroId } from '../content/catalog'
import { fit } from './wardrobe'
import { baggage } from './baggage'

// Спина, плечи, положение кисти и видимая плоскость рюкзака в ракурсе сзади.
// Строки идут от воротника до пояса. A — ткань, S — тень, L — свет.
// Плечевой сустав и хват задаются в системе исходного кадра героя.
type Jacket = {
  shade: string
  light: string
  shoulder: number
  hand: number
  rows: readonly string[]
}
const jackets: Record<HeroId, Jacket> = {
  serega: {
    shade: '#4f337c',
    light: '#9572cc',
    shoulder: 6,
    hand: 30,
    rows: [
      '  ##########',
      ' #LAAAAAASS#',
      '##LAAAAAASS#',
      '#bbbbbb#AAS#',
      '#Bbbbbd#AAS#',
      '#Bbbbbd#AAS#',
      '#dddddd#AAS#',
      '#bbbbbd#AAS#',
      '#Bbbbbd#AAS#',
      '#Bbbbbd#AAS#',
      '#bbbbbd#AAS#',
      '########SSS#',
      '  ##########'
    ]
  },
  baba: {
    shade: '#974f6d',
    light: '#ed95b9',
    shoulder: 6,
    hand: 33,
    rows: [
      '  #########',
      ' #LAASAAAAS#',
      ' #LAASAAAAS#',
      ' #LAASAAAAS#',
      ' #LAASAAAAS#',
      ' #LAASAAAAS#',
      ' #LAASAAAAS#',
      ' #SSSSSSSSS#',
      ' #AAAAAAAAS#',
      '#LAAASAAAAAS#',
      '#LAAASAAAAAS#',
      '#AAAAAAAAAAS#',
      '#SSSSSSSSSSS#'
    ]
  },
  varya: {
    shade: '#a68829',
    light: '#ffdb65',
    shoulder: 6,
    hand: 30,
    rows: [
      '  #########',
      ' #LLLLLLLAA#',
      '##SSSSSSSAS#',
      '#vvvvvV#AAS#',
      '#PvvvvV#AAS#',
      '#PvvvvV#AAS#',
      '#VVVVVV#AAS#',
      '#vvvvvV#AAS#',
      '#PvvvvV#AAS#',
      '#PvvvvV#AAS#',
      '#vvvvvV#AAS#',
      '########SSS#',
      '  ##########'
    ]
  },
  rustam: {
    shade: '#a6336a',
    light: '#ff72b5',
    shoulder: 6,
    hand: 30,
    rows: [
      ' #############',
      '#LLLLLLLLLLSS#',
      '#AAAAAAAAAAS#',
      '#SSSSSSSSSSS#',
      '#AAAAAAAAAAS#',
      '#AAAAwwwwAAS#',
      '#AAAAwSSwAAS#',
      '#AAAAwwwwAAS#',
      '#AAAAAAAAAAS#',
      '#AAAAAAAAAAS#',
      '#SSSSSSSSSSS#',
      ' ############',
      '   #########'
    ]
  },
  lena: {
    shade: '#a6a29c',
    light: '#fffbf3',
    shoulder: 5,
    hand: 30,
    rows: [
      '  ########',
      ' #LLAAAASS#',
      '#LLAAAAAAS#',
      '#LLAAAAAAS#',
      '#LLAAAAAAS#',
      '#LLAAAAAAS#',
      '#LLAAAAAAS#',
      '#LLAAAAAAS#',
      '#LLAAAAAAS#',
      '#LLAAAAAAS#',
      '#LLAAAAAAS#',
      '#mmmmmmmmm#',
      '#ppppppppp#',
      '#ppppppppp#',
      '#ppppppppp#',
      '#ppppppppp#',
      '###########'
    ]
  },
  gena: {
    shade: '#a63030',
    light: '#ff6e6e',
    shoulder: 8,
    hand: 30,
    rows: [
      '   ############',
      ' #LLLAASSSAAAASS#',
      '#LLLAAAAAAAAAAASS#',
      '#LLAAAAAAAAAAAAAS#',
      ' #LAAAAAAAAAAAAS#',
      ' #LAAAAAAAAAAAAS#',
      '  #LAAAAAAAAAAS#',
      '  #LAAAAAAAAAAS#',
      '  #LAAAAAAAAAAS#',
      '  #LAAAAAAAAAAS#',
      '  #LAAAAAAAAAAS#',
      '  #SSSSSSSSSSSS#',
      '   ############'
    ]
  },
  kostya: {
    shade: '#525660',
    light: '#989da9',
    shoulder: 5,
    hand: 27,
    rows: [
      '  ########',
      ' #LSSSSSAS#',
      '#LSLAAASAS#',
      '#LAAAAASAS#',
      '#LAAAAASAS#',
      '#LAAAAASAS#',
      '#LAAAAASAS#',
      '#LAAAAASAS#',
      '#LAAAAASAS#',
      '#LAAAAASAS#',
      '#LAAAAASAS#',
      '#SSSSSSSSS#',
      '###########'
    ]
  },
  tima: {
    shade: '#456d97',
    light: '#88b9ed',
    shoulder: 5,
    hand: 35,
    rows: [
      ' #########',
      '#rrrrrr#AS#',
      '#Rrrrrr#AS#',
      '#Rrrrrr#AS#',
      '#DDDDDD#AS#',
      '#rrrrrr#AS#',
      '#Ryyrrr#AS#',
      '#Ryyrrr#AS#',
      '#rrrrrr#SS#',
      '###########'
    ]
  }
}
const ink = '#120c18'
const palette: Record<string, string> = {
  '#': ink,
  b: '#6aa8e8',
  B: '#88b9ed',
  d: '#456d97',
  v: '#7a4fbf',
  P: '#9572cc',
  V: '#4f337c',
  w: '#fffaf0',
  m: '#a6876d',
  p: '#4a4752',
  r: '#ff4a4a',
  R: '#ff6e6e',
  D: '#a63030',
  y: '#ffd23f'
}
const swing = [0, -1, 0, 1]
export function wristX(id: HeroId) {
  return jackets[id].shoulder
}
export function wristY(id: HeroId, phase: number) {
  return jackets[id].hand + (phase < 0 ? 0 : swing[phase]!)
}
export function back(c: CanvasRenderingContext2D, id: HeroId, lean: number, lift: number, phase: number) {
  const shape = jackets[id],
    body = fit[id]
  const neck = body.eyes + 5 + lift
  const shoulder = 16 + lean
  const start = shoulder - Math.floor(shape.rows[3]!.length / 2)
  function arm(d: number) {
    const x = shoulder + d * wristX(id)
    const armPhase = d < 0 && phase >= 0 ? (phase + 2) % 4 : phase
    const wrist = wristY(id, armPhase) + lift - lean * (d === 1 ? 3 : 1)
    const top = neck + 2
    const bottom = Math.max(top, wrist)
    c.fillStyle = ink
    c.fillRect(x - 2, Math.min(top, wrist) - 1, 5, Math.abs(wrist - top) + 4)
    c.fillStyle = d < 0 ? shape.shade : body.sleeve
    c.fillRect(x - 1, Math.min(top, wrist), 3, Math.max(1, bottom - Math.min(top, wrist)))
    c.fillStyle = body.skin
    c.fillRect(x - 1, wrist, 3, 2)
    if (d === 1) baggage(c, id, x, wrist)
    if (id === 'varya' && d === 1) {
      c.fillStyle = '#3ff0ff'
      c.fillRect(x - 1, wrist - 1, 3, 1)
    }
  }
  arm(-1)
  for (let i = 0; i < shape.rows.length; i++) {
    const row = shape.rows[i]!
    for (let j = 0; j < row.length; j++) {
      const ch = row[j]!
      if (ch === ' ') continue
      c.fillStyle =
        ch === 'A' ? body.sleeve : ch === 'L' ? shape.light : ch === 'S' ? shape.shade : palette[ch]!
      c.fillRect(start + j, neck + i, 1, 1)
    }
  }
  arm(1)
}
