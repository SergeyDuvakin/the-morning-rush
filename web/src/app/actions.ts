import { Session, today } from './session'
import { purchases, type Screen, type Choice } from '../ui/screens'
import { bonus, selectRoute, buyHero, fresh } from '../domain/profile'
import { settle } from '../domain/result'
import { equip, closeWeekend, weekendPending } from '../domain/week'
import { heroIds, routeIds, supported, outings } from '../content/catalog'
import { download, exportProfile } from '../storage/store'
type Hooks = {
  s: Session
  choice: Choice
  nav: { focus: string; aboutFrom: Screen; heroFrom?: 'title' | 'route' }
  render: (view: Screen, focus?: string) => void
  play: () => void
  requestWrite: (after?: () => void, boundary?: boolean) => void
  after: (() => void) | undefined
}
export function menuAction(id: string, { s, choice, nav, render, play, requestWrite, after }: Hooks) {
  const p = s.p
  const save = (dest: Screen, button = '') => requestWrite(() => render(dest, button))
  const home = () => render('title')
  const route = routeIds.find((r) => r === id),
    hero = heroIds.find((h) => h === id)
  if (route) {
    if (p.migration) {
      render('migration')
      return
    }
    choice.route = route
    nav.aboutFrom = 'catalog'
    if (!p.open.includes(route)) {
      render('about')
      return
    }
    if (p.run && p.route !== route) {
      render('switch')
      return
    }
    if (selectRoute(p, route)) save('route', 'go')
    return
  }
  if (hero) {
    choice.hero = hero
    render('bio')
    return
  }
  if (/^lesson[0-3]$/.test(id)) {
    const chapter = Number(id.slice(-1))
    s.begin('tutorial', p.lesson?.extra.chapter === chapter ? p.lesson : undefined, chapter)
    requestWrite(play)
    return
  }
  if (/^wear[0-9]$/.test(id)) {
    equip(p, Number(id.slice(-1)))
    save('collection', id)
    return
  }
  const outing = outings.find((zone) => zone === id)
  if (outing && weekendPending(p) && !p.week.run) {
    s.begin('weekend', undefined, outings.indexOf(outing))
    requestWrite(play)
    return
  }
  switch (id) {
    case 'collection':
      render('collection')
      break
    case 'outing':
      if (p.week.run) {
        s.current = p.week.run
        play()
      }
      break
    case 'sleep':
      if (closeWeekend(p, 3)) save('rest')
      break
    case 'start':
      if (weekendPending(p)) {
        render('weekend')
        break
      }
      if (p.migration) {
        render('migration')
        break
      }
      if (!p.prefs.tutorial && !p.run) {
        s.begin('tutorial', p.lesson ?? undefined)
        requestWrite(play)
      } else if (p.run) {
        s.current = p.run
        render(p.run.status === 'active' ? 'route' : 'summary')
      } else render('route')
      break
    case 'lesson':
    case 'tutorial':
      s.begin('tutorial', p.lesson ?? undefined)
      requestWrite(play)
      break
    case 'quick':
      bonus(p, today())
      s.begin('quick')
      play()
      break
    case 'go':
      if (p.migration) {
        render('migration')
        break
      }
      if (!supported(p.route)) {
        choice.route = p.route
        nav.aboutFrom = 'route'
        render('about')
        break
      }
      if (p.run && p.run.status !== 'active') {
        s.current = p.run
        render('summary')
        break
      }
      bonus(p, today())
      s.begin('ranked', p.run ?? undefined)
      requestWrite(play, true)
      break
    case 'resume':
      play()
      break
    case 'route':
    case 'stay':
      render(p.migration ? 'migration' : 'route')
      break
    case 'leave':
      render(
        s.current?.mode === 'ranked'
          ? 'route'
          : s.current?.mode === 'weekend'
            ? 'weekend'
            : s.current?.mode === 'tutorial'
              ? 'learn'
              : 'title'
      )
      break
    case 'home':
      home()
      break
    case 'reset':
      render('reset')
      break
    case 'erase': {
      const clean = fresh()
      clean.revision = p.revision
      bonus(clean, today())
      s.p = clean
      s.current = null
      save('title')
      break
    }
    case 'catalog':
      render('catalog', p.route)
      break
    case 'heroes':
      if (p.run) {
        render('bioLocked')
        break
      }
      render('heroes', p.hero)
      break
    case 'same':
      if (!p.seen.includes(choice.route)) p.seen.push(choice.route)
      save('route')
      break
    case 'change':
      if (selectRoute(p, choice.route, true)) save('route')
      break
    case 'pick':
      if (buyHero(p, choice.hero)) save(nav.heroFrom ?? 'route', 'heroes')
      break
    case 'purchase':
    case 'stars':
    case 'restart':
    case 'details':
    case 'closeDay':
      render(id)
      break
    case 'prefs':
    case 'help':
    case 'wallet':
    case 'learn':
      nav.focus = id
      render(id)
      break
    case 'sound':
      p.prefs.mute = !p.prefs.mute
      save('pause')
      break
    case 'calm':
      p.prefs.calm = !p.prefs.calm
      save('pause')
      break
    case 'retry':
    case 'practice':
      s.repeat(id === 'practice')
      requestWrite(play)
      break
    case 'next':
      {
        p.receipt = null
        const next = p.open.find((id) => !p.seen.includes(id))
        if (next && !weekendPending(p)) {
          choice.route = next
          save('offer')
        } else save('route')
      }
      break
    case 'settle':
      settle(p, s.current!)
      p.receipt = null
      save('route')
      break
    case 'token':
    case 'rides':
    case 'unlim':
      choice.product = id
      render('goods')
      break
    case 'buy': {
      const product = choice.product,
        cost = purchases[product].price
      if (!p.run && p.wallet.coins >= cost && (product !== 'unlim' || p.wallet.unlim !== today())) {
        p.wallet.coins -= cost
        if (product === 'token') p.wallet.tokens++
        if (product === 'rides') p.wallet.rides += 10
        if (product === 'unlim') p.wallet.unlim = today()
        save('wallet')
      }
      break
    }
    case 'export':
      try {
        download(exportProfile(p))
      } catch {
        s.failure = 'Не удалось подготовить проверенную копию прогресса'
        render('storage')
      }
      break
    case 'damaged':
      download(s.store.raw)
      break
    case 'original':
      download(p.legacy || s.store.raw)
      break
    case 'import':
      document.getElementById('file')?.click()
      break
    case 'replace':
      if (s.pending) {
        s.pending.revision = p.revision
        s.p = s.pending
        s.pending = null
        s.current = null
        bonus(s.p, today())
        save('title')
      }
      break
    case 'restore0':
      if (p.migration) p.migration.issue = 'ambiguous'
      s.restore()
      save('route')
      break
    case 'restore':
      s.restore()
      save('route')
      break
    case 'temporary':
      s.store.temporary = true
      s.p = fresh()
      bonus(s.p, today())
      home()
      break
    case 'write':
      requestWrite(after ?? home, true)
      break
  }
}
