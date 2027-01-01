import { it, expect } from 'vitest'
import { pitch } from '../web/src/fx/audio'
it('natural variation is limited to everyday sounds and never samples randomness for warning cues', () => {
  for (const cue of ['step', 'push'] as const) {
    expect(pitch(cue, () => 0)).toBeCloseTo(0.95)
    expect(pitch(cue, () => 0.5)).toBe(1)
    expect(pitch(cue, () => 1)).toBeCloseTo(1.05)
  }
  for (const cue of [
    'door',
    'alarm',
    'go',
    'click',
    'farewell',
    'please',
    'ticket',
    'win',
    'lose',
    'hold'
  ] as const)
    expect(
      pitch(cue, () => {
        throw Error('must keep original tone')
      })
    ).toBe(1)
})
