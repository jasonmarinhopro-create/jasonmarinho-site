import { describe, it, expect } from 'vitest'
import { nextStep, type StepIn } from './next-step'

const st = (key: string, done: boolean): StepIn => ({ key, label: key, done, ctaLabel: 'Go', ctaHref: `/${key}` })
const base = { calendarSkipped: false, formation: null, joinedGroups: 0 }

describe('nextStep', () => {
  it('propose la première étape non faite, dans l’ordre', () => {
    const r = nextStep([st('account', true), st('logement', false), st('calendrier', false)], base)
    expect(r.key).toBe('logement')
    expect(r.done).toBe(0)
    expect(r.total).toBe(2)
  })
  it('saute le calendrier passé par l’hôte et le compte comme fait', () => {
    const r = nextStep([st('logement', true), st('calendrier', false), st('contrat', false)], { ...base, calendarSkipped: true })
    expect(r.key).toBe('contrat')
    expect(r.done).toBe(2)
  })
  it('le calendrier peut être passé', () => {
    expect(nextStep([st('logement', true), st('calendrier', false)], base).skippable).toBe(true)
  })
  it('tout fait : formation en cours, sinon groupes Facebook', () => {
    const all = [st('logement', true), st('calendrier', true)]
    const f = nextStep(all, { ...base, formation: { title: 'Annonce 360°', href: '/f', completed: 8, total: 14 } })
    expect(f.kind).toBe('formation')
    expect(f.desc).toContain('8 leçons sur 14')
    expect(nextStep(all, { ...base, joinedGroups: 6 }).title).toBe('Publie tes dates libres')
    expect(nextStep(all, base).title).toBe('Trouve des voyageurs en direct')
  })
})
