import { type Session, seedFor } from '../app/session'
import { suggestions, souvenirText } from '../domain/week'
import {
  chapters,
  labels,
  outings,
  souvenirs,
  routes,
  heroes,
  type HeroId,
  type RouteId,
  numberText,
  timeText
} from '../content/catalog'
import { remaining, currentBuild } from '../domain/profile'
import { box, btn, card, title, catalog, gallery, bio } from './cards'
import { summary, wallet, prefs, details } from './dialogs'
export const purchases = {
  token: { price: 5, name: 'Жетон' },
  rides: { price: 40, name: '10 поездок' },
  unlim: { price: 25, name: 'Безлимит до полуночи' }
}
export const screenIds = [
  'offer',
  'title',
  'route',
  'catalog',
  'weekend',
  'rest',
  'collection',
  'heroes',
  'bio',
  'wallet',
  'prefs',
  'privacy',
  'summary',
  'details',
  'switch',
  'about',
  'stars',
  'purchase',
  'help',
  'pause',
  'restart',
  'closeDay',
  'import',
  'badFile',
  'storage',
  'migration',
  'readError',
  'goods',
  'learn',
  'bioLocked',
  'recovered',
  'reset',
  'loading',
  'rotate',
  'error',
  'lesson'
] as const
export type Screen = (typeof screenIds)[number]
export type Choice = { route: RouteId; hero: HeroId; product: keyof typeof purchases }
const escapeText = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
export function screen(s: Session, id: Screen, choice: Choice, diagnostics = false, memoryOnly = false) {
  const p = s.p,
    r = s.current,
    h = heroes[choice.hero],
    line = routes[choice.route],
    m = p.migration
  const back = btn('back', 'Назад'),
    home = btn('home', 'В меню')
  const ok = (action: string, label: string) => btn(action, label, 'main')
  const dialog = (label: string, text: string, actions: string) => box(label, '<p>' + text + '</p>', actions)
  switch (id) {
    case 'rotate':
      return dialog(
        'Поверни телефон',
        'Для поездки удобнее держать экран горизонтально.',
        ok('turn', 'Продолжить боком')
      )
    case 'loading':
      return '<b>Поезд прибывает…</b>'
    case 'title':
      return title(p)
    case 'route':
      return card(p, seedFor(p))
    case 'catalog':
      return catalog(p)
    case 'bioLocked':
      return dialog(
        'Поездка уже началась',
        'Сменить героя можно перед следующей поездкой.',
        ok('route', 'Понятно')
      )
    case 'heroes':
      return gallery(p)
    case 'bio':
      return bio(p, choice.hero)
    case 'wallet':
      return wallet(p)
    case 'privacy':
      return box(
        'Об игре',
        '<p><b>Давка до работы</b> · ' +
          currentBuild +
          '</p><p>Прогресс хранится в браузере без регистрации. Перед очисткой данных сайта скачай копию в настройках.</p>' +
          '<p>Файлы игры загружаются с GitHub Pages. Отчёты никуда не отправляются.</p>' +
          (diagnostics
            ? '<p><b>Диагностика включена.</b> До 50 событий о поездках, ошибках и работе экрана ' +
              (memoryOnly ? 'остаются в памяти вкладки.' : 'хранятся здесь до замены или очистки.') +
              ' Для отключения открой обычную ссылку.</p>'
            : '<p>Диагностика выключена. Журнал можно удалить отдельно от прогресса.</p>') +
          '<div role="status" aria-live="polite"></div><textarea hidden readonly aria-label="Текст отчёта"></textarea>',
        btn('back', 'К настройкам', 'main') +
          (diagnostics ? btn('copyReport', 'Скопировать диагностику') : '') +
          btn('clearReport', 'Очистить журнал')
      )
    case 'prefs':
      return prefs(p)
    case 'summary':
      return summary(r!, s.result(), s.reward, p.quickBest)
    case 'details':
      return details(r!, p, s.result()!)
    case 'pause':
      return box(
        'Пауза',
        '<p>Время остановлено. ' +
          (s.store.temporary ? 'Временный режим.' : r?.mode === 'ranked' ? 'Поездка сохранена.' : '') +
          '</p><div class="inline">' +
          btn('sound', p.prefs.mute ? 'Включить звук' : 'Выключить звук') +
          btn('calm', p.prefs.calm ? 'Обычный режим' : 'Спокойный режим') +
          '</div>',
        btn(
          'leave',
          r?.mode === 'ranked'
            ? 'К маршруту'
            : r?.mode === 'tutorial'
              ? 'К урокам'
              : r?.mode === 'weekend'
                ? 'К выходному'
                : 'В меню'
        ) +
          btn('restart', 'Сначала') +
          ok('resume', 'Продолжить')
      )
    case 'restart':
      return dialog(
        'Начать сначала?',
        'Текущая попытка будет заменена новой. Останутся те же условия и стартовый кошелёк.',
        back + btn('retry', 'Начать заново', 'risk')
      )
    case 'closeDay':
      return dialog(
        'Закончить день?',
        'Поражение пойдёт в зачёт. Серия прервётся, расходы сохранятся.',
        back + btn('settle', 'Закончить', 'risk')
      )
    case 'offer':
      return dialog(
        'Открыт новый маршрут',
        line.name + ' · ' + line.description,
        btn('same', 'Оставить прежний') + ok(choice.route, 'Выбрать маршрут')
      )
    case 'switch':
      return dialog(
        'Начать другую поездку?',
        'Сейчас у тебя есть незавершённая поездка. Её результат пропадёт. Выбрано «' + line.name + '».',
        ok('stay', 'Остаться') + btn('change', 'Сменить маршрут', 'risk')
      )
    case 'about': {
      const allowed = p.open.includes(choice.route)
      const text = !allowed
        ? remaining(p, choice.route) +
          '. Сейчас ' +
          numberText(p.career) +
          ' очков, дней в зачёте — ' +
          p.days +
          '.'
        : ''
      return dialog(
        line.name,
        line.description +
          '<br>' +
          line.nodes.join(' → ') +
          ' · ' +
          timeText(line.min) +
          '–' +
          timeText(line.max) +
          '<br>' +
          text,
        ok('back', 'Понятно')
      )
    }
    case 'stars':
      return dialog(
        'Как получить три звезды',
        '★ Успей к 09:00.<br>★★ На первом маршруте оставь 20% времени, на остальных — 6 секунд.<br>★★★ Уложись в этот запас и займи угол или сиденье. Можно уступить место.<br>Темп — личная цель на скорость с учётом времени в поезде. На звёзды и награду она не влияет.',
        ok('back', 'Понятно')
      )
    case 'purchase':
      return dialog(
        'Открыть героя? ',
        h.name + ' · ' + h.price + ' монет. Останется ' + (p.wallet.coins - h.price) + '.',
        back + ok('pick', 'Купить')
      )
    case 'goods': {
      const a = purchases[choice.product],
        diff = p.wallet.coins - a.price
      return dialog(
        a.name,
        a.price +
          ' монет. ' +
          (diff < 0
            ? 'Не хватает ' + -diff + '.'
            : choice.product === 'unlim' && p.wallet.unlim === p.daily
              ? 'Уже действует.'
              : 'Останется ' + diff + '.'),
        back +
          (diff < 0 || (choice.product === 'unlim' && p.wallet.unlim === p.daily) ? '' : ok('buy', 'Купить'))
      )
    }
    case 'learn':
      return box(
        'Обучение',
        '<p>Попробуй каждый участок без траты билетов.</p><div class="options">' +
          chapters
            .map((name, i) =>
              btn(
                'lesson' + i,
                (p.week.lessons.includes(i) ? '✓ ' : '') +
                  name +
                  (p.lesson?.extra.chapter === i ? ' · продолжить' : '')
              )
            )
            .join('') +
          '</div>',
        back
      )
    case 'weekend':
      return dialog(
        p.week.completed % 2 ? 'Воскресенье' : 'Суббота',
        'Сегодня можно не спешить. За прогулку откроется Тимоха. Серия сохранится.',
        home +
          (p.week.run
            ? ok('outing', 'Продолжить прогулку')
            : suggestions(p)
                .map((zone) => btn(zone, labels[zone] + ' · ' + souvenirs[outings.indexOf(zone)]))
                .join('') + btn('sleep', 'Обратно спать'))
      )
    case 'rest':
      return dialog('Ещё пять минуточек…', 'Выспался! В коллекции появился колпак.', ok('route', 'К маршруту'))
    case 'collection':
      return dialog(
        'Коллекция · ' + p.week.owned.length + '/10',
        souvenirText(p) +
          '<br>' +
          p.week.owned
            .map((i) =>
              btn('wear' + i, (p.week.equipped.includes(i) ? 'Снять · ' : 'Надеть · ') + souvenirs[i])
            )
            .join(' ') +
          '<br><br>Кофе · ' +
          p.week.coffee +
          ' из 10 &nbsp; Без проверки · ' +
          p.week.hare +
          ' из 20',
        btn('wallet', 'Кошелёк') + home
      )
    case 'help':
      return dialog(
        'Успей к девяти',
        'Веди стик к жёлтой метке. На жёлтой кнопке появится действие. Попроси уступить дорогу или толкни, рискуя скандалом.<br><br>Клавиатура · стрелки или WASD, действие K или Enter, толчок J или пробел, пауза Esc.',
        back + ok('tutorial', 'Попробовать')
      )
    case 'badFile':
      return dialog(
        'Не удалось перенести прогресс',
        'Нужна корректная копия совместимой версии до 2 МиБ. Текущий профиль сохранён.',
        ok('prefs', 'К настройкам')
      )
    case 'import':
      return dialog(
        'Заменить прогресс?',
        'Сейчас ' +
          p.days +
          ' дн. · ' +
          p.career +
          ' очк. · ' +
          p.wallet.coins +
          ' монет.<br>Из файла ' +
          s.pending?.days +
          ' дн. · ' +
          s.pending?.career +
          ' очк. · ' +
          s.pending?.wallet.coins +
          ' монет.',
        back + btn('export', 'Скачать свой') + btn('replace', 'Заменить', 'risk')
      )
    case 'storage':
      return dialog(
        'Запись остановлена',
        escapeText(s.failure) + '. Текущая попытка пока в памяти.',
        btn('export', 'Скачать копию') + btn('reload', 'Открыть последнее') + ok('write', 'Повторить запись')
      )
    case 'reset':
      return dialog(
        'Сбросить прогресс?',
        'Все поездки, награды и настройки этого профиля будут заменены. Сначала можно скачать копию.',
        back + btn('export', 'Скачать копию') + btn('erase', 'Сбросить', 'risk')
      )
    case 'recovered':
      return dialog(
        'Восстановлена копия',
        'Последнюю запись не удалось прочитать. Загружено предыдущее сохранение.',
        btn('damaged', 'Скачать исходную запись') + ok('home', 'В меню')
      )
    case 'readError':
      return dialog(
        'Данные не изменены',
        escapeText(s.failure) + '. Можно скачать исходную копию или играть без записи.',
        (s.store.raw ? btn('original', 'Скачать копию') : '') +
          btn('temporary', 'Временно') +
          ok('reload', 'Повторить')
      )
    case 'migration':
      return dialog(
        'Поездка из 4.1.11',
        m?.issue === 'incomplete'
          ? 'Сохранены маршрут и время. В старой записи нет очков и места. Доиграй с этапа с неполным результатом или начни заново без платы за вход.'
          : m?.issue === 'unavailable'
            ? 'Маршрут пока не перенесён. Исходная копия осталась. Для перехода на первый маршрут начни день заново.'
            : 'Маршрут не определён однозначно. Открытия и кошелёк перенесены. Доступен новый старт без платы за вход.',
        home +
          btn('original', 'Скачать копию') +
          btn('restore0', 'Начать заново') +
          (m?.issue === 'incomplete' ? ok('restore', 'С этапа') : '')
      )
    case 'error':
      return dialog(
        'Не удалось загрузить игру',
        'Время не идёт. Проверь подключение и повтори запуск.',
        ok('reload', 'Повторить')
      )
    default:
      return title(p)
  }
}
