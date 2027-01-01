import { paceLimit } from '../sim/pace'
import { routePreview } from '../sim/forks'
import { planDay, season, allowance } from '../sim/timetable'
import { taskHint } from '../domain/task'
import { dailyNews } from '../sim/pressure'
import { weekendPending } from '../domain/week'
import {
  taskFor,
  coinsText,
  pointsText,
  heroes,
  heroIds,
  routeIds,
  routes,
  routeNumber,
  week,
  spriteName,
  timeText,
  tasks,
  numberText,
  supported,
  type HeroId,
  type RouteId
} from '../content/catalog'
import { type Profile, remaining, currentBuild } from '../domain/profile'
import { marker, locationText, stageAt, resumeHint, stopIcon } from './itinerary'
import { duration } from '../sim/plan'
import { portrait } from '../render/art'
export const btn = (id: string, label: string, style = '', attrs = '') =>
  '<button type="button" class="' + style + '" data-id="' + id + '" ' + attrs + '>' + label + '</button>'
export const top = (label: string, end = '') =>
  '<header>' + btn('back', '‹ Назад') + '<b>' + label + '</b>' + end + '</header>'
export const box = (label: string, body: string, actions: string) =>
  '<section class="panel"><div class="paper"><h2>' +
  label +
  '</h2>' +
  body +
  '</div><footer>' +
  actions +
  '</footer></section>'
export const badge = (id: RouteId) => '<i class="badge">' + routeNumber(id) + '</i>'
export const stars = (n: number) => '★'.repeat(n) + '☆'.repeat(3 - n)
export function title(p: Profile) {
  const hero = heroes[p.hero],
    r = p.run
  const main = weekendPending(p) ? 'Выходной' : r ? 'Продолжить' : p.prefs.tutorial ? 'Мой маршрут' : 'Играть'
  return (
    '<section class="home"><div class="poster"><small class="version">' +
    currentBuild.replace('5.0.0-alpha.', '5.0 α') +
    '</small><img src="./art/cover.png" alt="Давка до работы"><div class="ticker"><span class="dot"></span><b>' +
    (weekendPending(p) ? (p.week.completed % 2 ? 'Воскресенье' : 'Суббота') : week[p.days % 5]) +
    '</b><span>' +
    (weekendPending(p) ? 'Выходной' : 'В офис к 09:00') +
    '</span></div></div><div class="launch"><button type="button" class="player" data-id="heroes"><span class="avatar">' +
    portrait(spriteName(p.hero)) +
    '</span><span class="identity"><b>' +
    hero.name +
    '</b><small>' +
    (r
      ? locationText(r) + ' · ' + timeText(Math.ceil(r.left / 60))
      : pointsText(p.career) + ' · ' + coinsText(p.wallet.coins)) +
    '</small></span><span class="change">' +
    (r ? 'В пути' : 'Сменить героя') +
    ' ›</span></button>' +
    btn('start', main + '<span aria-hidden="true">▶</span>', 'main') +
    btn('quick', 'Быстрый матч  ·  14 с') +
    '<div class="duo">' +
    btn('learn', 'Обучение') +
    btn('wallet', 'Кошелёк') +
    '</div><div class="duo">' +
    btn('help', 'Как играть') +
    btn('prefs', 'Настройки') +
    '</div></div></section>'
  )
}
export function card(p: Profile, seed: number) {
  const r = p.run,
    id = p.route,
    route = routes[id],
    stage = r ? stageAt(r) : 1,
    pos = r ? route.nodes.indexOf(marker(r)) : 0
  const next = routeIds.find((n) => !p.open.includes(n))
  const path = route.nodes
    .map((name, i) => {
      return (
        '<div class="node ' +
        (pos === i ? 'here' : i < pos ? 'past' : '') +
        '"><small>' +
        (i < pos
          ? 'ГОТОВО'
          : i === pos
            ? r
              ? 'ВЫ ЗДЕСЬ'
              : 'СТАРТ'
            : i === route.nodes.length - 1
              ? 'К 09:00'
              : '') +
        '</small><i>' +
        (i < pos ? '✓' : stopIcon(name)) +
        '</i><b>' +
        name +
        '</b></div>'
      )
    })
    .join('')
  const line = '<div class="rail" style="--gap-end:' + 50 / route.nodes.length + '%">' + path + '</div>'
  const subtitle = r
    ? 'Этап ' + stage + '/3 · ' + locationText(r)
    : week[p.days % 5] + ' · ' + season(p.days + 1) + ' · До 09:00'
  const news = dailyNews(id, p.days + 1, seed)
  const plan = r ? r.schedule : planDay(id, p.days + 1, seed)
  const pace =
    plan && (!r || r.planVersion >= 3) && p.days > 0
      ? ' · Темп ' + timeText(paceLimit(id, plan, r?.planVersion))
      : ''
  const urgent = id !== 'R01' && allowance(id, p.days + 1) <= 2
  const target = r ? resumeHint(r) : urgent ? 'Час пик · время впритык.' : news ? news + '.' : route.description
  return (
    '<section class="route">' +
    top(subtitle, btn('catalog', 'Все маршруты · ' + p.open.length + '/8', 'light')) +
    '<div class="ticket"><div class="ticket-head">' +
    badge(id) +
    '<h1>' +
    route.name +
    '</h1>' +
    btn('stars', stars(p.stars[id] ?? 0), 'stars', 'aria-label="Условия получения звёзд"') +
    '<span>' +
    (r ? 'Осталось' : 'На дорогу') +
    '<b>' +
    (r ? timeText(Math.ceil(r.left / 60)) : timeText(duration(id, seed, p.days + 1))) +
    '</b></span></div>' +
    line +
    '<div class="ribbon"><strong>' +
    (r ? 'В пути' : 'Сегодня') +
    '</strong><span>' +
    target +
    ' <b>' +
    (r ? taskHint(r) : tasks[taskFor(id, p.days + 1, p.wallet.coins)]) +
    '</b>' +
    pace +
    '</span></div></div>' +
    '<footer>' +
    btn(
      'heroes',
      portrait(spriteName(p.hero)) +
        '<span>' +
        heroes[p.hero].name +
        '<small>' +
        (r ? 'В пути' : 'Сменить ›') +
        '</small></span>',
      'hero-button'
    ) +
    '<div class="next">' +
    (next
      ? '<b>До маршрута ' + routeNumber(next) + '</b>' + remaining(p, next)
      : '<b>Открыты все 8</b>Рекорд · ' + numberText(p.best[id] ?? 0)) +
    '</div>' +
    btn('go', r ? 'Продолжить ▶' : supported(id) ? 'Поехали ▶' : 'О маршруте', 'main') +
    '</footer></section>'
  )
}
export function catalog(p: Profile) {
  return (
    '<section class="list">' +
    top('Открыто ' + p.open.length + ' из 8 · Выбери маршрут') +
    '<div class="rows">' +
    routeIds
      .map((id) => {
        const d = routes[id],
          open = p.open.includes(id),
          current = p.route === id
        return btn(
          id,
          badge(id) +
            '<span>' +
            d.name +
            '<small>' +
            (!open
              ? remaining(p, id)
              : routePreview(id) +
                '<span class="range"> · ' +
                timeText(d.min) +
                '–' +
                timeText(d.max) +
                '</span>') +
            '</small></span><i>' +
            (!open ? 'Закрыт' : current ? '✓' : '›') +
            '</i>',
          'row ' + (current ? 'selected' : open ? '' : 'locked')
        )
      })
      .join('') +
    '</div></section>'
  )
}
export function gallery(p: Profile) {
  return (
    '<section class="list">' +
    top('Герои · ' + coinsText(p.wallet.coins)) +
    '<div class="rows">' +
    heroIds
      .map((h) =>
        btn(
          h,
          portrait(spriteName(h)) +
            '<span>' +
            heroes[h].name +
            '<small>' +
            (h === p.hero
              ? 'В игре'
              : p.owned.includes(h)
                ? 'Доступен'
                : h === 'tima'
                  ? 'Прогулка в выходной'
                  : pointsText(heroes[h].threshold - p.career) + ' до открытия') +
            '</small></span>',
          'row ' + (h === p.hero ? 'selected' : '')
        )
      )
      .join('') +
    '</div></section>'
  )
}
export function bio(p: Profile, h: HeroId) {
  const d = heroes[h],
    owned = p.owned.includes(h)
  const can = owned || (d.price > 0 && p.wallet.coins >= d.price)
  const cost = owned
    ? 'Герой доступен'
    : h === 'tima'
      ? 'Заверши активную прогулку'
      : 'Ещё ' + pointsText(d.threshold - p.career) + (d.price ? ' или ' + coinsText(d.price) : '')
  return box(
    d.name,
    portrait(spriteName(h), 'happy') + '<p>' + d.trait + '</p><b>' + cost + '</b>',
    btn('heroes', '‹ К героям') +
      (can ? btn(owned ? 'pick' : 'purchase', owned ? 'Выбрать' : 'Купить · ' + d.price, 'main') : '')
  )
}
