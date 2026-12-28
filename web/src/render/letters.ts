// Строка одного знака — 7 рядов по 5 бит, слева старший разряд.
// Каждая табличка рисуется один раз в натуральном размере, без дробного масштаба.
const glyph: Record<string, string> = {
  А: '0e11111f111111',
  Б: '1f10101e11111e',
  В: '1e11111e11111e',
  Г: '1f101010101010',
  Д: '0e0a0a0a0a1f11',
  Е: '1f10101e10101f',
  Ё: '0a001f101e101f',
  Ж: '1515150e151515',
  З: '0e11010601110e',
  И: '11111315191111',
  Й: '0a041113151911',
  К: '11121418141211',
  Л: '0f090909090911',
  М: '111b1515111111',
  Н: '1111111f111111',
  О: '0e11111111110e',
  П: '1f111111111111',
  Р: '1e11111e101010',
  С: '0e11101010110e',
  Т: '1f040404040404',
  У: '1111110f01010e',
  Ф: '040e1515150e04',
  Х: '11110a040a1111',
  Ц: '12121212121f01',
  Ч: '1111110f010101',
  Ш: '1515151515151f',
  Щ: '15151515151f01',
  Ъ: '1810080e09090e',
  Ы: '1111111d15151d',
  Ь: '1010101e11111e',
  Э: '0e11010701110e',
  Ю: '1215151d151512',
  Я: '0f11110f050911',
  0: '0e11131519110e',
  1: '040c140404040e',
  2: '0e11010204081f',
  3: '1f02040601110e',
  4: '02060a121f0202',
  5: '1f10101e01011e',
  6: '0e10101e11110e',
  7: '1f010204080808',
  8: '0e11110e11110e',
  9: '0e11110f01010e',
  '№': '11191515131213',
  '→': '0004021f020400',
  '←': '0004081f080400',
  '↑': '040e1504040404',
  '↓': '04040404150e04',
  '✓': '00000102140800',
  '·': '00000004000000',
  '•': '0000040e040000',
  '.': '00000000000c0c',
  '?': '0e110102040004',
  '!': '04040404040004',
  '%': '19190204081313',
  U: '1111111111110e',
  S: '0f10100e01011e',
  B: '1e11111e11111e'
}
const signs = new Map<string, HTMLCanvasElement>()
export function lettering(
  c: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  width: number,
  fg: string
) {
  const key = text + fg + width
  let panel = signs.get(key)
  if (!panel) {
    const value = text.replace(/ +/g, ' ')
    const length = [...value].reduce((n, ch) => n + (ch === ' ' ? 3 : 6), -1)
    if (length > width || [...value].some((ch) => ch !== ' ' && !glyph[ch])) {
      c.fillStyle = fg
      c.font = 'bold 9px Arial'
      c.textAlign = 'center'
      c.fillText(value, Math.round(x + width / 2), Math.round(y + 7), width)
      return
    }
    panel = document.createElement('canvas')
    panel.width = width
    panel.height = 7
    const ctx = panel.getContext('2d')!
    ctx.fillStyle = fg
    let at = Math.floor((width - length) / 2)
    for (const ch of value) {
      if (ch === ' ') {
        at += 3
        continue
      }
      for (let row = 0; row < 7; row++) {
        const bits = parseInt(glyph[ch]!.slice(row * 2, row * 2 + 2), 16)
        for (let i = 0; i < 5; i++) if (bits & (16 >> i)) ctx.fillRect(at + i, row, 1, 1)
      }
      at += 6
    }
    if (signs.size >= 128) signs.clear()
    signs.set(key, panel)
  }
  c.drawImage(panel, Math.round(x), Math.round(y))
}
