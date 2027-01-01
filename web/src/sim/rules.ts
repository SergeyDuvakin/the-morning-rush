// Условия старых поездок задаёт сохранённый план, а не версия приложения.
export const scheduledPlans = [2, 3, 4, 5, 6, 7, 8] as const
export type ScheduledPlan = (typeof scheduledPlans)[number]
export const currentPlan = 8 satisfies ScheduledPlan
export const hasFlow = (version: number) => version >= 8
export const hasConnections = (version: number) => version >= 7
export const inputWindow = (version: number) => (version >= 7 ? 18 : 6)
export const scooterPenalty = (version: number) => (version >= 6 ? 3 : 2)
export const scandalPenalty = (version: number, count: number) => (version >= 6 ? Math.min(7, 3 + count) : 3)
export const walkToMetroTicks = (version: number) => (version >= 4 ? 810 : 360)
export const bridgeSeconds = 35
export const inspectionTicks = 120
export const inspectionBonus = 15
export const readingTicks = 21
export function crowdResistance(version: number, hero: string) {
  if (hero === 'baba') return version >= 6 ? 0.52 : 0.7
  if (hero === 'gena' && hasFlow(version)) return 0.78
  return 1
}
export const supportBonus = 3
export const passageBonus = 5
export const encounterBonus = 15
export const passageLead = 240
export const replyLead = 195
export const passengerMass = (kind: number) => (kind === 10 ? 1.6 : kind === 11 ? 0.8 : 1)
