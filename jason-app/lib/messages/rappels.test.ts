import { describe, it, expect } from 'vitest'
import { creneauDe, ligneAccueil, messagesDus, notificationRappel } from './rappels'
import { stayKey, type StayForMessages } from './sequence'

const today = '2026-12-27'
const stay = (prenom: string | null, a: string, d: string, lg = 'Casa'): StayForMessages => ({ key: stayKey(lg, a), prenom, logementNom: lg, dateArrivee: a, dateDepart: d, platform: 'airbnb' })
const d = (stays: StayForMessages[], sent: string[] = []) => ({ stays, settings: [], sent, textes: [] })

describe('rappels des messages', () => {
  it('rien à envoyer : rien', () => {
    const s = stay('Paul', '2026-12-28', '2026-12-31')
    const dus = messagesDus(d([s], [`${s.key}|veille-arrivee`, `${s.key}|avant-arrivee`]), today)
    expect(dus).toEqual([])
    expect(ligneAccueil(dus, [], today)).toBeNull()
    expect(notificationRappel(dus, [], today, 'matin')).toBeNull()
  })
  it('arrivée demain : à envoyer le matin, toujours pas envoyé le soir', () => {
    const dus = messagesDus(d([stay('Paul', '2026-12-28', '2026-12-31')]), today)
    expect(dus.map(i => i.moment)).toEqual(['veille-arrivee'])
    expect(ligneAccueil(dus, [], today)).toEqual({ label: 'Message à envoyer à Paul', sub: "Message d'arrivée, arrive demain", retard: false })
    expect(notificationRappel(dus, [], today, 'matin')?.titre).toBe('Message à envoyer à Paul')
    expect(notificationRappel(dus, [], today, 'soir')?.titre).toBe('Message toujours pas envoyé à Paul')
  })
  it('« Tout va bien ? » attend le soir et n’est pas en retard', () => {
    const s = stay(null, today, '2026-12-31')
    const dus = messagesDus(d([s]), today)
    expect(dus.map(i => i.moment)).toEqual(['arrivee'])
    expect(notificationRappel(dus, [], today, 'matin')).toBeNull()
    expect(notificationRappel(dus, [], today, 'soir')?.titre).toBe('Message à envoyer ce soir à ton voyageur')
    expect(ligneAccueil(dus, [], today)?.sub).toBe('Tout va bien ?, ce soir')
  })
  it('oublié hier : dit dès le matin, plusieurs messages réunis', () => {
    const hier = messagesDus(d([stay('Léa', '2026-12-29', '2027-01-02')]), today)
    expect(notificationRappel(hier, [], today, 'matin')?.titre).toBe('Message toujours pas envoyé à Léa')
    const deux = messagesDus(d([stay('Léa', '2026-12-29', '2027-01-02'), stay('Paul', '2026-12-28', '2026-12-31', 'Studio')]), today)
    expect(ligneAccueil(deux, [], today)).toMatchObject({ label: '2 messages à envoyer', sub: 'Léa, Paul', retard: true })
    expect(notificationRappel(deux, [], today, 'soir')).toMatchObject({ titre: '2 messages toujours pas envoyés', ids: deux.map(i => i.id) })
  })
  it('créneaux', () => { expect([7, 8, 17, 18, 23].map(creneauDe)).toEqual([null, 'matin', 'matin', 'soir', 'soir']) })
})
