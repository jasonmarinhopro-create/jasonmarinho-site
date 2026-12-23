import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it, expect } from 'vitest'
import { PILLARS, QUESTIONS, computeGlobalScore, getOptimalAnswer, getTopActions, type AnswerValue } from './questions'

const parfait = Object.fromEntries(QUESTIONS.map(q => [q.id, getOptimalAnswer(q)])) as Record<string, AnswerValue>

describe('audit complet de la fiche Google', () => {
  it('chaque thème a ses questions, chaque question son thème', () => {
    for (const p of PILLARS) expect(QUESTIONS.some(q => q.pillar === p.id)).toBe(true)
    for (const q of QUESTIONS) expect(PILLARS.some(p => p.id === q.pillar)).toBe(true)
  })
  it('toutes les bonnes réponses donnent 100, sans action restante', () => {
    expect(computeGlobalScore(parfait).score).toBe(100)
    expect(getTopActions(parfait)).toHaveLength(0)
  })
  it('un ancien audit ne perd pas de points sur ce que Google a supprimé', () => {
    const ancien = { ...parfait, qa_preanswered: 'none', messaging_active: 'off', photos_renamed: false }
    expect(computeGlobalScore(ancien).score).toBe(100)
    expect(getTopActions(ancien)).toHaveLength(0)
  })
  it('ne parle plus de la messagerie ni des questions-réponses de Google', () => {
    const textes = QUESTIONS.map(q => `${q.label} ${q.help ?? ''} ${q.actionIfMissing}`).join(' ')
    expect(textes).not.toMatch(/messagerie|questions\/réponses|Q&A|—/i)
  })
  it('le site annonce le bon nombre de points', () => {
    const racine = join(__dirname, '../../..')
    for (const f of ['services/audit-gbp/index.html', 'services/index.html', 'llms.txt']) {
      const trouves = [...readFileSync(join(racine, f), 'utf8').matchAll(/complet en (\d+) points/g)].map(m => Number(m[1]))
      expect(trouves.length).toBeGreaterThan(0)
      expect(trouves.every(n => n === QUESTIONS.length)).toBe(true)
    }
  })
})
