import { describe, it, expect, vi } from 'vitest'
import { createRequire } from 'node:module'
vi.mock('server-only', () => ({}))
vi.mock('@/lib/supabase/service', () => ({ getServiceClient: () => { throw new Error('pas de base en test') } }))

describe('offre-serveur', () => {
  it('mêmes messages que l’inscription du site (scripts/lib/pro-offre.cjs)', async () => {
    const { MESSAGES_IDENTITE } = await import('./offre-serveur')
    const site = createRequire(import.meta.url)('../../../scripts/lib/pro-offre.cjs')
    for (const k of Object.keys(MESSAGES_IDENTITE) as Array<keyof typeof MESSAGES_IDENTITE>) expect(MESSAGES_IDENTITE[k]).toBe(site.MESSAGES[k])
  })
  it('refuse avant tout appel quand un champ manque ou est faux', async () => {
    const { verifierIdentiteServeur } = await import('./offre-serveur')
    const base = { prenom: 'Claire', nom: 'Dupont', telephone: '06 12 34 56 78', siret: '73282932000074' }
    expect(await verifierIdentiteServeur('cleaner', { ...base, prenom: ' ' }, 'u')).toMatchObject({ ok: false, champ: 'prenom' })
    expect(await verifierIdentiteServeur('cleaner', { ...base, telephone: '0612' }, 'u')).toMatchObject({ ok: false, champ: 'telephone' })
    expect(await verifierIdentiteServeur('cleaner', { ...base, siret: '73282932000075' }, 'u')).toMatchObject({ ok: false, champ: 'siret' })
  })
  it('places Fondateur : disponible seulement si le compte est sûr et sous 20', async () => {
    const { fondateurDisponible } = await import('./offre-serveur')
    expect(fondateurDisponible(19)).toBe(true)
    expect(fondateurDisponible(20)).toBe(false)
    expect(fondateurDisponible(null)).toBe(false)
  })
})
