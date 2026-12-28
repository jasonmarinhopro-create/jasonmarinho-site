import { describe, it, expect } from 'vitest'
import { elementFile, elementValide, fileDuJour, resumeFile, type ProFile } from './file'

const now = new Date('2026-12-26T10:00:00Z'), today = '2026-12-26'
const pro = (o: Partial<ProFile> & { id: string }): ProFile => ({
  audience: 'photographe', email: 'a@exemple.fr', prenom: 'Luc', ville: 'Lyon', stage: 'a_repondu', next_action_on: null,
  replied_at: '2026-12-10T08:00:00Z', reply_excerpt: 'Oui, avec plaisir', ...o,
})

describe('file du jour', () => {
  it('à répondre, partant : texte prêt et relances automatiques conseillées', () => {
    expect(elementFile(pro({ id: 'a' }), today, now)).toMatchObject({ action: 'repondre', sens: 'oui', suivi: true, ecrit: false })
  })
  it('rappel après 5 jours sans nouvelles, rien avant', () => {
    expect(elementFile(pro({ id: 'a', my_reply_at: '2026-12-15T08:00:00Z' }), today, now)?.action).toBe('rappel')
    expect(elementFile(pro({ id: 'a', my_reply_at: '2026-12-24T08:00:00Z' }), today, now)).toBeNull()
  })
  it('« Intéressé » : les relances automatiques suffisent, sauf s’il réécrit', () => {
    const c = pro({ id: 'a', stage: 'interesse', my_reply_at: '2026-12-15T08:00:00Z' })
    expect(elementFile(c, today, now)).toBeNull()
    expect(elementFile({ ...c, last_reply_at: '2026-12-20T08:00:00Z' }, today, now)?.action).toBe('repondre')
  })
  it('jamais de texte à envoyer après un stop, un refus déjà traité ou un conseil de ne pas répondre', () => {
    expect(elementFile(pro({ id: 'a', reply_excerpt: 'Merci d\'arrêter de m\'écrire' }), today, now)).toMatchObject({ action: 'classer', texte: '' })
    expect(elementFile(pro({ id: 'a', reply_excerpt: 'Non merci, pas intéressé', my_reply_at: '2026-12-15T08:00:00Z' }), today, now)).toMatchObject({ action: 'classer', texte: '' })
    expect(elementFile(pro({ id: 'a', proposition: { objet: 'x', texte: '', conseil: 'Robot', ecrit_le: '2026-12-22T00:00:00Z' } }), today, now)).toMatchObject({ action: 'classer', conseil: 'Robot' })
  })
  it('texte écrit pris en priorité, périmé dès qu’il réécrit', () => {
    const proposition = { objet: 'Re: x', texte: 'Bonjour Luc, texte écrit', conseil: null, ecrit_le: '2026-12-22T00:00:00Z' }
    expect(elementFile(pro({ id: 'a', proposition }), today, now)?.texte).toBe('Bonjour Luc, texte écrit')
    expect(elementFile(pro({ id: 'a', proposition, last_reply_at: '2026-12-23T08:00:00Z' }), today, now)?.ecrit).toBe(false)
  })
  it('« Plus tard » sort de la file jusqu’à la date', () => {
    expect(elementFile(pro({ id: 'a', next_action_on: '2026-12-27' }), today, now)).toBeNull()
    expect(elementFile(pro({ id: 'a', next_action_on: '2026-12-26' }), today, now)).not.toBeNull()
  })
  it('ordre : réponses les plus anciennes, rappels les plus partants, puis à classer', () => {
    const moi = '2026-12-15T08:00:00Z'
    const l = fileDuJour([
      pro({ id: 'stop', reply_excerpt: 'stop' }),
      pro({ id: 'r2', reply_excerpt: 'Bien reçu', my_reply_at: '2026-12-12T08:00:00Z' }),
      pro({ id: 'r1', my_reply_at: moi }),
      pro({ id: 'b2', replied_at: '2026-12-20T08:00:00Z' }),
      pro({ id: 'b1' }),
      pro({ id: 'ailleurs', stage: 'client' }),
    ], today, now)
    expect(l.map(x => x.id)).toEqual(['b1', 'b2', 'r1', 'r2', 'stop'])
    expect(resumeFile(l)).toMatchObject({ total: 5, phrase: '2 réponses, 2 rappels et 1 à classer' })
    expect(resumeFile([])).toBeNull()
  })
})

describe('textes validés d’avance', () => {
  const ecrit = (o: object = {}) => ({ objet: 'Re: x', texte: 'Bonjour, un mot rien que pour vous.', conseil: null, ecrit_le: '2026-12-26T09:00:00Z', valide: true, ...o })
  const attente = { my_reply_at: '2026-12-15T08:00:00Z' }
  it('part seulement si le texte est écrit pour lui et validé', () => {
    expect(elementValide(pro({ id: 'a', ...attente, proposition: ecrit() }), today, now)).toMatchObject({ action: 'rappel', puis: null })
    expect(elementValide(pro({ id: 'a', ...attente }), today, now)).toBeNull()
    expect(elementValide(pro({ id: 'a', ...attente, proposition: ecrit({ valide: undefined }) }), today, now)).toBeNull()
  })
  it('jamais deux fois, ni après un nouveau message de sa part', () => {
    const p = ecrit()
    expect(elementValide(pro({ id: 'a', my_reply_at: '2026-12-26T09:30:00Z', rappel_at: '2026-12-26T09:30:00Z', proposition: p }), today, now)).toBeNull()
    expect(elementValide(pro({ id: 'a', ...attente, last_reply_at: '2026-12-26T09:30:00Z', proposition: p }), today, now)).toBeNull()
  })
  it('sans texte : classé si une suite est prévue, sinon laissé à Jason', () => {
    expect(elementValide(pro({ id: 'a', ...attente, proposition: ecrit({ texte: '', puis: 'pas_interesse' }) }), today, now)).toMatchObject({ action: 'classer', puis: 'pas_interesse' })
    expect(elementValide(pro({ id: 'a', ...attente, proposition: ecrit({ texte: '' }) }), today, now)).toBeNull()
  })
})
