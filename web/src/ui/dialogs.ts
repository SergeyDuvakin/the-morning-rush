import { incline } from '../sim/space'
import { paceResult } from '../sim/pace'
import { selectedPath } from '../sim/forks'
import { railEntry } from '../sim/rail-entry'
import { laneY } from '../sim/timetable'
import { taskReason } from '../domain/task'
import { btn, box, stars } from './cards'
import type { Profile, Receipt } from '../domain/profile'
import { type Run } from '../sim/model'
import {
  coinsText,
  pointsText,
  souvenirs,
  chapters,
  labels,
  tasks,
  timeText,
  spriteName
} from '../content/catalog'
import { portrait } from '../render/art'
export function prefs(p: Profile) {
  const v = p.prefs
  const flags = {
    mute: 'Без звука',
    calm: 'Спокойный режим',
    haptic: 'Вибрация',
    left: 'Левая рука',
    large: 'Текст 125%'
  }
  return box(
    'Настройки',
    '<div class="options">' +
      Object.entries(flags)
        .map(
          ([k, label]) =>
            '<label><input type="checkbox" data-flag="' +
            k +
            '" ' +
            (v[k as keyof typeof flags] ? 'checked' : '') +
            '>' +
            label +
            '</label>'
        )
        .join('') +
      (['music', 'sfx', 'voice'] as const)
        .map(
          (k, i) =>
            '<label>' +
            ['Музыка', 'Эффекты', 'Реплики'][i] +
            ' <input type="range" min="0" max="100" data-volume="' +
            k +
            '" value="' +
            v[k] +
            '"></label>'
        )
        .join('') +
      '</div>',
    btn('back', 'Готово', 'main') +
      btn('privacy', 'Об игре') +
      btn('export', 'Скачать копию') +
      btn('import', 'Перенести прогресс') +
      btn('reset', 'Сброс') +
      '<input hidden type="file" id="file" accept=".json,application/json">'
  )
}
export function wallet(p: Profile) {
  const w = p.wallet
  return box(
    'Кошелёк · ' + coinsText(w.coins),
    '<p>Оплаченные жетоны · ' +
      w.tokens +
      ' &nbsp; Поездки · ' +
      w.rides +
      ' &nbsp; Долг · ' +
      w.debt +
      '</p><p>' +
      (w.unlim && w.unlim === p.daily ? 'Безлимит до полуночи по Москве. ' : '') +
      (p.run ? 'Покупки доступны после поездки.' : 'В метро без денег можно пройти в долг с потерей 15 с.') +
      '</p><b>Первый вход за день даёт 10 монет и жетон.</b>',
    btn('back', 'Назад') +
      btn('collection', 'Коллекция') +
      (p.run ? '' : btn('token', 'Жетон · 5') + btn('rides', '10 поездок · 40') + btn('unlim', 'Безлимит · 25'))
  )
}
export function summary(r: Run, result: Receipt | null, reward: number, best: number) {
  const menu = btn('home', 'В меню')
  if (r.mode === 'quick')
    return box(
      r.status === 'escaped' ? 'Успел выйти!' : 'Двери закрылись',
      r.status === 'escaped'
        ? '<p>Вышел за ' +
            (r.tick / 60).toFixed(1) +
            ' с · +' +
            coinsText(reward) +
            '</p><p>Рекорд · ' +
            best.toFixed(1) +
            ' с</p>'
        : '<p>' +
            (r.nearDoor
              ? 'Был у двери. Нажми «Выйти», пока горит зелёная рамка.'
              : 'Не дошёл до двери. Попробуй пройти сверху, ближе к окнам.') +
            '</p>',
      menu + btn('quick', 'Ещё раз', 'main')
    )
  if (r.mode === 'weekend')
    return box(
      'Выходной удался',
      portrait(spriteName(r.hero), 'happy') +
        '<p>В коллекции · ' +
        souvenirs[r.extra.chapter] +
        '. Тимоха доступен!</p>',
      btn('collection', 'Коллекция') + btn('route', 'К маршруту', 'main')
    )
  if (r.mode === 'tutorial' && r.extra.chapter !== 0)
    return box(
      'Готово!',
      portrait('serega', 'happy') + '<p>' + chapters[r.extra.chapter] + ' · Упражнение пройдено.</p>',
      btn('learn', 'К урокам') + btn('route', 'К маршруту', 'main')
    )
  if (r.mode === 'tutorial')
    return box(
      'Втиснулся!',
      portrait('serega', 'happy') + '<p>Теперь до офиса. Начальник уже на месте.</p>',
      btn('tutorial', 'Ещё раз') + btn('route', 'К маршруту', 'main')
    )
  if (!result) throw Error('Нет результата')
  const a = r.tally
  const tale = [
    a.courtesy
      ? 'Уступил место.'
      : a.pushHits
        ? 'Растолкал очередь.'
        : a.asked
          ? 'Договорился с пассажирами.'
          : '',
    r.extra.coffee
      ? 'Захватил кофе.'
      : r.extra.charged
        ? 'Подзарядил телефон.'
        : r.extra.stairs
          ? 'Взлетел на 14-й этаж.'
          : r.extra.secret
            ? 'Нашёл значок.'
            : ''
  ]
    .filter(Boolean)
    .join(' ')
  const reason = r.status === 'depot' ? 'Проспал до депо' : 'Опоздал · ' + labels[r.zone]
  const tips: Partial<Record<Run['zone'], string>> = {
    street1: 'Дождись зелёного, переходи по зебре.',
    gate: 'Забери жетон в кассе, затем опусти его в турникет. С проездным можно сразу к турникету.',
    escalator: incline(r) ? 'Для обгона сместись влево и держи стик вниз ↓.' : 'Иди вправо. Внизу едет лента.',
    platform: 'Дожидайся открытия перед дверью № 2.',
    car: 'Заранее подойди к двери и нажми «Выйти».',
    exit: incline(r) ? 'Для обгона сместись влево и держи стик вверх ↑.' : 'Иди вправо, к выходу № 2.',
    bus: 'Автобус останавливается справа. Внутри подойди к поручню.',
    mck: r.extra.validated ? 'Вход в поезд справа.' : 'Сначала приложи билет к валидатору.',
    mcd: r.extra.validated
      ? 'Вход в поезд справа.'
      : railEntry(r).required
        ? 'Покажи билет контролёру и дождись отметки.'
        : 'Приложи билет до посадки. Без билета рискуешь потерять 10 с.',
    transfer: laneY(r) > 130 ? 'Обойди ремонт снизу и иди вправо.' : 'Обойди ремонт сверху и иди вправо.',
    street2: r.plan.includes('office') ? 'У вывески нажми «Войти в БЦ».' : 'Встань у вывески и нажми «В офис».',
    office: !r.extra.pass
      ? 'Сначала покажи пропуск охране.'
      : r.extra.stairs
        ? 'Продолжай идти вправо до конца лестницы.'
        : 'Наверху жди лифт или выбери лестницу внизу.'
  }
  return box(
    result.won ? (r.dayId % 5 === 0 ? 'Пятница! Успел в ' : 'Успел в ') + result.city : reason,
    '<div class="result">' +
      portrait(spriteName(r.hero), result.won ? 'happy' : 'surprised') +
      '<b>' +
      stars(result.stars) +
      '</b></div>' +
      '<p>' +
      (result.won
        ? tale +
          ' До планёрки ' +
          (result.time === 0 ? 'меньше секунды' : timeText(result.time)) +
          '. ' +
          (result.margin
            ? 'До второй звезды не хватило ' + result.margin + ' с.'
            : result.stars < 3
              ? 'Для третьей займи угол или сиденье.'
              : paceResult(r)?.met
                ? 'Три звезды! Темп выдержан ✓'
                : 'Три звезды!')
        : r.status === 'depot'
          ? 'Нажми «Проснуться» до депо.'
          : (tips[r.zone] ?? 'Подойди к жёлтой метке и нажми действие.') +
            (r.penalties ? ' Штрафы · ' + r.penalties / 60 + ' с.' : '')) +
      '</p><b>' +
      pointsText(result.points) +
      ' · ' +
      (result.personal ? 'Тренировка без наград' : '+' + coinsText(result.coins)) +
      '</b>',
    btn('details', 'Подробнее') +
      (result.personal
        ? btn('route', 'К маршруту', 'main')
        : result.won
          ? btn('practice', 'Переиграть') + btn('next', 'Следующий день', 'main')
          : btn('closeDay', 'Закончить день') + btn('retry', 'Повторить день', 'main'))
  )
}
export function details(r: Run, p: Profile, receipt: Receipt) {
  const path = selectedPath(r)
  const t = r.tally
  const pace = paceResult(r)
  const reading = r.extra.readTicks ?? 0
  const actual = Math.max(0, r.tick - reading)
  return box(
    'Итоги поездки',
    '<p>' +
      tasks[r.task] +
      ' · ' +
      (receipt.task ? 'Выполнено ✓' : taskReason(r)) +
      (pace
        ? '</p><p>В пути со штрафами · ' +
          timeText(pace.time) +
          ' / ' +
          timeText(pace.limit) +
          (pace.met ? ' · Темп выдержан ✓' : ' · Улучши на ' + (pace.time - pace.limit) + ' с')
        : '') +
      (path ? '</p><p>Выбор · ' + path : '') +
      '</p><p>В пути · ' +
      timeText(Math.floor(actual / 60)) +
      ' &nbsp; Штрафы · ' +
      r.penalties / 60 +
      ' с' +
      (reading ? ' &nbsp; Чтение · ' + (reading / 60).toFixed(1).replace('.', ',') + ' с без списания' : '') +
      '</p><p>Просьбы · ' +
      t.asked +
      ' &nbsp; Толчки · ' +
      t.pushHits +
      ' &nbsp; Скандалы · ' +
      t.scandals +
      '</p><p>Лучшее место · ' +
      ['стоя', 'поручень', 'угол', 'сиденье'][t.bestComfort] +
      (r.extra.found && receipt.won
        ? ' &nbsp; Находка · +5 очков' + (receipt.personal ? '' : ' и 1 монета')
        : '') +
      '</p><b>Серия · ' +
      p.streak +
      ' &nbsp; Лучшая · ' +
      p.bestStreak +
      '</b>',
    btn('back', 'К итогу', 'main')
  )
}
