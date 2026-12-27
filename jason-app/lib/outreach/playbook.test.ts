import { describe, it, expect } from 'vitest'
import { PLAYBOOK, PLAYBOOK_TEXT_FIXES, applyPlaybookFixes, OUTREACH_PHONE } from './playbook'
import { renderTemplate, STAGES, isFormalText, FORMAL_AUDIENCES } from './engine'

describe('séquences proposées', () => {
  it('clés uniques et enchaînements valides', () => {
    const keys = PLAYBOOK.map(p => p.key)
    expect(new Set(keys).size).toBe(keys.length)
    for (const p of PLAYBOOK) if (p.then_key) expect(keys).toContain(p.then_key)
  })
  it('étapes déclencheuses et finales connues', () => {
    const stages = STAGES.map(s => s.key)
    for (const p of PLAYBOOK) {
      if (p.trigger === 'etape') expect(stages).toContain(p.trigger_stage)
      if (p.end_stage) expect(stages).toContain(p.end_stage)
      expect(p.steps.length).toBeGreaterThan(0)
    }
  })
  it('textes sans tiret cadratin, emoji ni variable inconnue', () => {
    for (const p of PLAYBOOK) for (const st of p.steps) {
      const all = `${st.subject}\n${st.body}`
      expect(all).not.toMatch(/—/)
      expect(all).not.toMatch(/\p{Extended_Pictographic}/u)
      const vars = Array.from(all.matchAll(/\{(?:[^{}]*\s)?([a-z_]+)\}/g)).map(m => m[1])
      for (const v of vars) expect(['prenom', 'nom', 'entreprise', 'ville', 'lien_fiche', 'lien_retrait']).toContain(v)
      // Rendu sans aucune variable : pas de « {  } » ni d'espace avant une virgule
      const bare = renderTemplate(all, {})
      expect(bare).not.toMatch(/[{}]/)
      expect(bare).not.toMatch(/ ,/)
    }
  })
  it('premier e-mail court (moins de 170 mots)', () => {
    for (const p of PLAYBOOK) {
      const words = p.steps[0].body.split(/\s+/).length
      expect(words).toBeLessThan(170)
    }
  })
  it('corrections en base : sans effet sur les textes à jour et rejouables', () => {
    const fix = (t: string) => PLAYBOOK_TEXT_FIXES.reduce((acc, [a, b]) => acc.split(a).join(b), t)
    for (const p of PLAYBOOK) for (const st of p.steps) {
      expect(fix(st.subject)).toBe(st.subject)
      expect(fix(st.body)).toBe(st.body)
    }
    for (const [a] of PLAYBOOK_TEXT_FIXES) expect(fix(fix(a))).toBe(fix(a))
  })
  it('e-mails de revendication comparés : aucun prix, retrait annoncé et possible en un clic', () => {
    const tests = PLAYBOOK.filter(x => /^revendication_.*_[ab]$/.test(x.key))
    expect(tests).toHaveLength(6)
    for (const p of tests) for (const st of p.steps) {
      expect(st.body).not.toMatch(/€|Fondateur/)
      expect(st.body).toMatch(/retirée automatiquement/)
      expect(st.body).toContain('{lien_fiche}')
      expect(st.body).toContain('{lien_retrait}')
    }
  })
  it('photographes : les vidéastes sont cités dans chaque séquence de prospection', () => {
    for (const p of PLAYBOOK.filter(x => x.audience === 'photographe' && x.key !== 'photo_premiers_pas')) {
      expect(p.steps.some(st => /vidéo/.test(st.subject + st.body))).toBe(true)
    }
  })
  it('nombre de villes des séquences en base remis à jour, rejouable', () => {
    expect(applyPlaybookFixes("l'annuaire mis en avant sur nos guides photo de 60 villes, lus par", 62)).toBe("l'annuaire mis en avant sur nos guides photo de 62 villes, lus par")
    expect(applyPlaybookFixes('nos guides ménage de 61 villes.', 63)).toBe('nos guides ménage de 63 villes.')
    expect(applyPlaybookFixes('nos guides de plus de 60 villes.', 62)).toBe('nos guides de 62 villes.')
    const t = applyPlaybookFixes('guides photo de 60 villes', 62)
    expect(applyPlaybookFixes(t, 62)).toBe(t)
    expect(applyPlaybookFixes('120 nuits dans 60 villes', 62)).toBe('120 nuits dans 60 villes')
  })

  // Règles de rédaction du 20/11/2026 (voir docs/claude/prospection.md)
  const coldOpeners = PLAYBOOK.filter(p => p.trigger === 'nouveau_contact' || p.key === 'photo_hotellerie' || p.key === 'hote_premier_contact')
  it('premier contact : 3 e-mails au plus, premier e-mail sans lien, court, qui parle du destinataire', () => {
    for (const p of coldOpeners) {
      expect(p.steps.length).toBeLessThanOrEqual(3)
      const first = p.steps[0].body
      expect(first).not.toMatch(/https?:\/\//)
      expect(first).not.toMatch(/Je m'appelle/)
      expect(first.split(/\s+/).length).toBeLessThan(110)
      expect(first.trim().endsWith('?')).toBe(true)
      expect(p.steps.slice(1).every(st => st.delay_days >= 3)).toBe(true)
    }
  })
  it('le deuxième e-mail donne le téléphone de Jason', () => {
    for (const p of coldOpeners) expect(p.steps[1].body).toContain(OUTREACH_PHONE)
  })
  it('jamais de demande d\'hôtes inventée', () => {
    for (const p of PLAYBOOK) for (const st of p.steps) expect(`${st.subject} ${st.body}`).not.toMatch(/continuent de|te cherchent|vous cherchent/)
  })
  it('vouvoiement partout (06/12/2026)', () => {
    for (const p of PLAYBOOK) {
      expect(FORMAL_AUDIENCES).toContain(p.audience)
      for (const st of p.steps) expect(isFormalText(`${st.subject}\n${st.body}`)).toBe(true)
    }
  })
  it('chaque e-mail commence par « Bonjour {prenom}, » et aucune ligne ne commence par une variable', () => {
    for (const p of PLAYBOOK) for (const st of p.steps) {
      expect(st.body.startsWith('Bonjour {prenom},\n')).toBe(true)
      expect(st.body).not.toMatch(/(^|\n)\{/)
      const bare = renderTemplate(st.body, {})
      expect(bare).not.toMatch(/(^|\n)\s*,/)
      expect(bare.startsWith('Bonjour,\n')).toBe(true)
    }
  })
  it('offre du 06/12/2026 : gratuit, Fondateur à vie, puis le vrai prix', () => {
    for (const p of PLAYBOOK.filter(x => x.audience !== 'hote' && /premier_contact|hotellerie/.test(x.key))) {
      const second = p.steps[1].body
      expect(second).toMatch(/gratuitement/)
      expect(second).toMatch(/39,98 € par an, à vie/)
      expect(second).toMatch(/79,98 €/)
    }
  })
})

