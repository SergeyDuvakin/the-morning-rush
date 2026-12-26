export function layout(root: HTMLElement, rotated: boolean) {
  const w = window.innerWidth,
    h = window.innerHeight,
    vertical = w < h
  const turn = vertical && rotated
  root.classList.toggle('rotated', turn)
  root.style.width = (turn ? h : w) + 'px'
  root.style.height = (turn ? w : h) + 'px'
  const bounds = root.querySelector<HTMLElement>('#view')!
  const width = bounds.clientWidth,
    height = bounds.clientHeight
  root.classList.toggle('compact', width < 720 || height < 360)
  root.classList.toggle('tiny', width < 520 || height < 300)
  const dpr = window.devicePixelRatio || 1
  const scale = Math.min(width / 448, height / 207)
  const fit = Math.floor(scale * dpr) / dpr
  root.style.setProperty('--field', 448 * (fit >= scale * 0.88 ? fit : scale) + 'px')
  return vertical && !turn
}
