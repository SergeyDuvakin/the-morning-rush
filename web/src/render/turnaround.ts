import { spriteName, type HeroId } from '../content/catalog'
import { frame } from './art'
import { back } from './back'
import { fit } from './wardrobe'

// Ракурс в три четверти со спины. Сетка 32 × 46 та же, что у исходных поз.
// Из исходного кадра берём верх причёски и головной убор. Кисти используют исходные вещи.
// Затылок начинается за две строки до глаз. Пустая ячейка оставляет видимым нижний слой.
type Rear = { hair: string; shade: string; rows: readonly string[] }
const chestnut = { hair: '#6a4028', shade: '#452a1a' }
const rear: Record<HeroId, Rear> = {
  serega: {
    ...chestnut,
    rows: [
      ' #hhhhhhhhhhhhh#',
      ' #hhhhhhhhhhhhh#',
      ' #hhhhhhhhhhhhs#',
      ' #hhshhhhhhhhhsx#',
      ' #hsshshhhshsssx#',
      '  #sssshhsssss##',
      '   #ssssssss##',
      '    ##ssss##',
      '      ####'
    ]
  },
  baba: {
    hair: '#b9b6c3',
    shade: '#6d6b75',
    rows: [
      ' #hhhhhhhhhhhhh#',
      '#hhhsghhhhsghhh#',
      '#hhsghhhhhhshhhs#',
      '#hshhhshhhhhhhss#',
      ' #hhhhhshhshhhsx#',
      '  #hsshhshhsss##',
      '   #shhhhhsss#',
      '    ##sssss##',
      '      #####'
    ]
  },
  varya: {
    hair: '#7a4fbf',
    shade: '#4f337c',
    rows: [
      '#shhhhhhhhhhcctc#',
      '#shhshhhhhhhcttc#',
      '#shhhshhhhhhcttc#',
      '#shhhshhhhhhcttc#',
      '#shhshhhhhshcccc#',
      '#shshhhshhhsss##',
      '#sshshhshssss#',
      '#ss#sssss###',
      '#s# ######'
    ]
  },
  rustam: {
    hair: '#2e2430',
    shade: '#1e171f',
    rows: [
      ' #hhhpwwwwphhhh#',
      ' #hhhhhhhhhhhhh#',
      ' #hhhhhhhhhhhhx#',
      ' #hhshhhhhhhhsxx#',
      ' #ssssshhhsshsxx#',
      '  #sssssssssss##',
      '   #ssssssss##',
      '    ##xxxx##',
      '      ####'
    ]
  },
  lena: {
    ...chestnut,
    rows: [
      ' #hhhhhhhhhhhhh#',
      ' #hshhhhhhhhhhh#',
      ' #hhshhhhhhhhhs#',
      ' #hhhshhhhhhshsx#',
      ' #shhhshhhhhshsx#',
      '  #shhhhhhshssg#',
      '   #sshshhsss##',
      '    ##sssss##',
      '      #####'
    ]
  },
  gena: {
    ...chestnut,
    rows: [
      ' #hhhhhhhhhhhhh#',
      ' #hhhhhhhhhhhhs#',
      ' #shhhhhhhhhshs#',
      ' #sshshhsshsssx#',
      ' #xsssssssssssx#',
      '  ##sssssssss##',
      '    #xxxxxx##',
      '     #xxxx#',
      '      ####'
    ]
  },
  kostya: {
    ...chestnut,
    rows: [
      ' #hhhhhhhhhhhhh#',
      ' #hhhhhhhhhhhhk#',
      ' #hhshhhhhhhkkx#',
      ' #hhshshhhhhssxx#',
      ' #hhshhhhhsshssx#',
      '  #hsshhshhsss##',
      '   #hsssssss##',
      '    ##sssss##',
      '      #####'
    ]
  },
  tima: {
    hair: '#e8c060',
    shade: '#977d3e',
    rows: [
      ' #hhhhhhhhhhhhh#',
      ' #hhhhhhhhhhhhh#',
      ' #hhhhhhhhhhshs#',
      ' #hshhhshhhshhsx#',
      ' #shhhshhhshhssx#',
      '  #hsshshhshss##',
      '   #shssssss##',
      '    ##sssss##',
      '      #####'
    ]
  }
}
const swatches: Record<string, string> = {
  '#': '#120c18',
  g: '#d8a050',
  k: '#64646d',
  w: '#fffaf0',
  p: '#a6336a',
  c: '#299ca6',
  t: '#3ff0ff'
}
export function drawRear(c: CanvasRenderingContext2D, id: HeroId, lean: number, lift: number, phase = -1) {
  const source = frame('heroes', spriteName(id) + '_idle_0')
  const x = 7 + lean,
    y = fit[id].eyes - 2 + lift
  const { hair, shade, rows } = rear[id]
  const skin = fit[id].skin
  const crown = fit[id].eyes - 2
  c.drawImage(source.img, source.x, source.y, source.w, crown, lean, lift, source.w, crown)
  back(c, id, lean, lift, phase)
  for (let j = 0; j < rows.length; j++) {
    const row = rows[j]!
    for (let k = 0; k < row.length; k++) {
      const key = row[k]!
      if (key === ' ') continue
      c.fillStyle = key === 'h' ? hair : key === 's' ? shade : key === 'x' ? skin : swatches[key]!
      c.fillRect(x + k, y + j, 1, 1)
    }
  }
}
