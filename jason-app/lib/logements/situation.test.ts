import { describe, expect, it } from 'vitest'
import { situationLogement } from './situation'

const s = (nom: string, arrive: string, depart: string) => ({ nom, arrive, depart })
describe('situationLogement', () => {
  it('voyageur présent', () => {
    expect(situationLogement([s('Paul', '2026-12-30', '2027-01-02'), s('Tom', '2026-12-24', '2026-12-27')], '2026-12-25')).toBe('Tom, jusqu’au 27 décembre')
  })
  it('le jour du départ, la nuit est libre', () => {
    expect(situationLogement([s('Tom', '2026-12-24', '2026-12-27'), s('Paul', '2026-12-30', '2027-01-02')], '2026-12-27')).toBe('Libre ce soir. Paul, le 30 décembre')
  })
  it('rien de prévu', () => {
    expect(situationLogement([s('Tom', '2026-12-01', '2026-12-04')], '2026-12-25')).toBe('Libre, rien de prévu')
  })
})
