import { passengerMass } from './rules'
import { populationChange } from './forks'
import { railEntry, passingLane } from './rail-entry'
import { type Run, random } from './model'
import { incline, extension } from './space'
const amount = {
  street1: 6,
  gate: 12,
  escalator: 8,
  platform: 17,
  car: 24,
  exit: 10,
  street2: 7,
  bus: 8,
  mcd: 16,
  mck: 13,
  transfer: 16,
  office: 11,
  shop: 8,
  garden: 6,
  park: 5
}
export function populate(r: Run, count = r.mode === 'tutorial' ? 3 : r.mode === 'quick' ? 18 : amount[r.zone]) {
  if (count < 30 && (r.mode === 'ranked' || r.mode === 'practice')) {
    const factor = r.dayId >= 4 && r.dayId % 5 === 1 ? 1.15 : r.dayId % 5 === 0 ? 0.9 : 1
    count = Math.min(
      48,
      Math.round(
        (count +
          populationChange(r) -
          (railEntry(r).staffed ? 8 : 0) +
          (r.route === 'R01' ? 0 : Number(r.route.slice(-1)))) *
          factor
      )
    )
  }
  const size = extension(r)
  const slope = incline(r)
  if (slope) count = 8
  if (size && count < 40) count = Math.min(48, count + (r.zone === 'car' ? 6 : 4))
  r.people = []
  const train = r.zone === 'car',
    platform = r.zone === 'platform',
    street = r.zone.startsWith('street')
  for (let i = 0; i < count; i++) {
    let x = 74 + random(r) * 302,
      y = 103 + random(r) * 67
    let kind = Math.floor(random(r) * 12)
    // Соседние участники потока отличаются силуэтами. Специальные группы задаются ниже.
    if (r.planVersion >= 4) {
      for (let j = 0; j < 11 && r.people.slice(-6).some((a) => a.kind === kind); j++) kind = (kind + 5) % 12
    }
    let lane = i % 2 ? 1 : -1
    if (train || platform || r.zone === 'gate') lane = 0
    if (street) y = i % 2 ? 116 : 159
    if (r.zone === 'street1' && x >= 166 && x <= 270) x = lane > 0 ? 136 + (i % 3) * 12 : 287 + (i % 5) * 14
    if (r.zone === 'street1' && i < 3) {
      if (r.schedule?.event === 'couriers') kind = 8
      if (r.schedule?.event === 'market') {
        kind = i === 0 ? 1 : 0
        x = 282 + i * 15
        y = i === 0 ? 121 : 111
        lane = 0
      }
    }
    if (r.zone === 'transfer' && i < 6) {
      y = 102 + i * 4
      lane = -1
    }
    if (r.zone === 'gate' && i < 4) {
      x = 238 - i * 20
      y = 135
    }
    if (platform && i === 0) {
      x = 312
      y = 111
    }
    if (r.mode === 'tutorial' && i > 0) {
      x = 155 + i * 28
      y = 141
    }
    if (platform && i > 0 && i < 4 && r.mode !== 'tutorial') {
      x = 320 + i * 6
      y = 103
    }
    if (r.zone === 'escalator') {
      y = i % 3 ? 150 : 115
      x = (i * 303) / Math.max(1, count - 1) + 75
      lane = 1
    }
    if (train && y < 131 && x < 236) y += 33
    if (i !== 0 && (platform || train) && x > 303 && x < 354 && y < 128) y += 28
    if (x < 112 && y > 111 && y < 154) x += 55
    if (street && size && i >= count - 4) {
      x = 40 - size + ((i + 4 - count) * size) / 4
      y = i % 2 ? 116 : 159
      lane = i % 2 ? 1 : -1
    }
    if (train && size) {
      const other = i === 7 || i === 8 || i >= count - Math.floor(count * 0.36)
      x = 63 + ((i * 113) % 311) - (other ? 448 : 0)
      y = 134 + (i % 3) * 16
      if (i === 5 || i === 6 || i === 7 || i === 8) x = (i % 2 ? 112 : 352) - (other ? 448 : 0)
    }
    if (r.zone === 'mcd' && railEntry(r).required) y = Math.min(y, passingLane(x))
    if (slope) {
      x = i % 2 ? 192 : 256
      y =
        (slope > 0 ? 101 : 172) +
        slope * ((i % 2 ? 17 + (r.seed % 6) : 11) + Math.floor(i / 2) * (i % 2 ? 17 : 13))
      lane = 0
    }
    if (r.zone === 'street1' && x > 165 && x < 271) x = x < 218 ? 165 : 271
    r.people.push({
      x,
      y,
      home: { x, y },
      offset: 0,
      kind,
      lane,
      id: i,
      mass: passengerMass(kind),
      told: 0,
      yielding: 0
    })
  }
}
