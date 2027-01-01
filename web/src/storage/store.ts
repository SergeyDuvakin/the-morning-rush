import { currentBuild, fresh, profileSchema, type Profile } from '../domain/profile'
import { migrate } from './migrate'
import { currentPlan } from '../sim/rules'
const key = 'profile'
const bucket = 'snapshots'
function database(name: string) {
  return new Promise<IDBDatabase>((ok, fail) => {
    const req = indexedDB.open(name, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(bucket)
    req.onerror = () => fail(req.error)
    req.onblocked = () => fail(Error('Закройте предыдущую вкладку с игрой'))
    req.onsuccess = () => {
      req.result.onversionchange = () => req.result.close()
      ok(req.result)
    }
  })
}
function value(db: IDBDatabase, id: string) {
  return new Promise<unknown>((ok, fail) => {
    const request = db.transaction(bucket).objectStore(bucket).get(id)
    request.onsuccess = () => ok(request.result)
    request.onerror = () => fail(request.error)
  })
}
function future(v: unknown) {
  if (!v || typeof v !== 'object') return false
  if (('schema' in v && Number(v.schema) > 4) || ('contentVersion' in v && Number(v.contentVersion) > 1))
    return true
  const w = Reflect.get(v, 'week')
  return [Reflect.get(v, 'run'), Reflect.get(v, 'last'), Reflect.get(v, 'lesson'), w?.run].some((run) => {
    return run && typeof run === 'object' && Number(run.planVersion) > currentPlan
  })
}
export function parseProfile(data: unknown) {
  if (future(data)) throw Error('Для этого сохранения нужна более новая версия игры')
  const p = profileSchema.parse(data)
  if (new Blob([JSON.stringify(p)]).size > 524288) throw Error('Размер профиля превышает 512 КиБ')
  return p
}
export class Store {
  private db: IDBDatabase | null = null
  private previous: Profile | null = null
  private invalid: unknown
  raw = ''
  recovered = false
  migrated = false
  temporary = false
  async open(name: string, legacy: boolean) {
    const db = (this.db = await database('the-morning-rush.' + name))
    const current = await value(db, key)
    if (current === undefined) {
      const raw = legacy ? localStorage.getItem('davka_v1') : null
      if (!raw) return fresh()
      this.raw = raw
      this.migrated = true
      return migrate(raw, localStorage.getItem('davka_rot_hint1') !== null)
    }
    this.raw = JSON.stringify(current)
    try {
      this.previous = parseProfile(current)
    } catch (error) {
      if (future(current)) throw error
      this.invalid = current
      const backup = await value(db, 'backup')
      if (!backup) throw Error('Не удалось прочитать профиль и резервную копию')
      this.previous = parseProfile(backup)
      this.recovered = true
    }
    return structuredClone(this.previous)
  }
  async save(state: Profile, boundary = false) {
    if (this.temporary) return
    if (!this.db) throw Error('Хранилище недоступно')
    const next = parseProfile({
      ...state,
      build: currentBuild,
      createdAt: state.createdAt || Date.now(),
      updatedAt: Date.now(),
      revision: state.revision + 1
    })
    const db = this.db
    await new Promise<void>((ok, fail) => {
      const tx = db.transaction(bucket, 'readwrite'),
        s = tx.objectStore(bucket),
        read = s.get(key)
      let conflict = false
      read.onsuccess = () => {
        const old = read.result
        if (
          this.recovered
            ? JSON.stringify(old) !== JSON.stringify(this.invalid)
            : this.previous === null
              ? old !== undefined
              : old?.revision !== state.revision || old?.days !== this.previous.days
        ) {
          conflict = true
          tx.abort()
          return
        }
        if (this.previous) s.put(this.previous, 'backup')
        if (this.recovered) s.put(old, 'damaged')
        if (boundary) s.put(next, 'boundary')
        s.put(next, key)
      }
      tx.onabort = () =>
        fail(
          Error(
            conflict
              ? 'Игра уже сохранена в другой вкладке'
              : 'Не удалось записать поездку. Проверьте свободное место'
          )
        )
      tx.oncomplete = () => ok()
    })
    this.previous = next
    this.recovered = false
    state.build = next.build
    state.revision = next.revision
    state.createdAt = next.createdAt
    state.updatedAt = next.updatedAt
  }
}
export function exportProfile(profile: Profile) {
  return JSON.stringify(parseProfile(profile))
}
export function download(data: unknown) {
  const blob = new Blob([typeof data === 'string' ? data : JSON.stringify(data)], { type: 'application/json' })
  const a = document.createElement('a')
  a.download = 'davka-save.json'
  a.href = URL.createObjectURL(blob)
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
