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
  // Questionnaire retiré de l'app le 25/12/2026 (un point à corriger à la fois)
  it('le site ne promet plus d\'audit complet dans l\'app', () => {
    const racine = join(__dirname, '../../..')
    for (const f of ['services/audit-gbp/index.html', 'services/audit-gbp/page.md', 'services/index.html', 'llms.txt']) {
      expect(readFileSync(join(racine, f), 'utf8')).not.toMatch(/audit complet|en \d+ points/i)
    }
  })
})
