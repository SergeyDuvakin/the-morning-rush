// Условия старых поездок задаёт сохранённый план, а не версия приложения.
export const scheduledPlans = [2, 3, 4, 5, 6, 7] as const
export type ScheduledPlan = (typeof scheduledPlans)[number]
export const currentPlan = 7 satisfies ScheduledPlan
export const hasConnections = (version: number) => version >= 7
export const inputWindow = (version: number) => (version >= 7 ? 18 : 6)
export const scooterPenalty = (version: number) => (version >= 6 ? 3 : 2)
export const scandalPenalty = (version: number, count: number) => (version >= 6 ? Math.min(7, 3 + count) : 3)
export const walkToMetroTicks = (version: number) => (version >= 4 ? 810 : 360)
export const bridgeSeconds = 35
export const passageBonus = 5
export const encounterBonus = 15
export const passageLead = 240
export const replyLead = 195
export const passengerMass = (kind: number) => (kind === 10 ? 1.6 : kind === 11 ? 0.8 : 1)
