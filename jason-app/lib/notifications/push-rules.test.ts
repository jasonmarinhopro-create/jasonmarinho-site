import { describe, it, expect } from 'vitest'
import { pushPayload, doitSonner, groupePush, heureCalme, rattrapageNuit, resumeLundi, REGLAGES_TEL_DEFAUT as R, deviceLabel, isGoneStatus } from './push-rules'

describe('push', () => {
  it('lien interne seulement, textes raccourcis', () => {
    const p = pushPayload({ title: 'Nouvelle réservation Airbnb', body: 'x'.repeat(300), href: 'https://evil.com', type: 'ical_nouvelle', dedupKey: 'k' })
    expect(p.url).toBe('/dashboard/notifications')
    expect(p.body.length).toBe(180)
    expect(p.body.endsWith('…')).toBe(true)
    expect(pushPayload({ title: 'T', href: '//evil.com', type: 't', dedupKey: 'k' }).url).toBe('/dashboard/notifications')
    expect(pushPayload({ title: 'T', href: '/dashboard/contrats', type: 't', dedupKey: 'k' }).url).toBe('/dashboard/contrats')
  })
  it('trois réglages, rien la nuit sauf urgence', () => {
    expect(groupePush('stripe_incomplet')).toBeNull()
    expect(groupePush('envoi_auto')).toBeNull()
    expect(groupePush('contrat_non_signe')).toBe('action')
    expect(groupePush('contrat_signe')).toBe('nouvelle')
    expect(groupePush('date_journal')).toBe('resume')
    expect([20, 21, 3, 7, 8].map(heureCalme)).toEqual([false, true, true, true, false])
    expect(doitSonner('contrat_signe', 10, R)).toBe(true)
    expect(doitSonner('contrat_signe', 10, { ...R, tel_nouvelles: false })).toBe(false)
    expect(doitSonner('demande_recue', 23, R)).toBe(false)
    expect(doitSonner('ical_nouvelle', 23, R, true)).toBe(true)
    expect(doitSonner('date_journal', 10, { ...R, tel_resume: true })).toBe(false)
  })
  it('la nuit et la semaine en une seule fois', () => {
    const n = (type: string, title: string) => ({ type, title, body: 'b', cta_href: '/dashboard/contrats' })
    expect(rattrapageNuit([], R)).toBeNull()
    expect(rattrapageNuit([n('date_journal', 'x')], R)).toBeNull()
    expect(rattrapageNuit([n('loyer', 'Loyer payé')], R)).toEqual({ title: 'Loyer payé', body: 'b', url: '/dashboard/contrats' })
    expect(rattrapageNuit([n('loyer', 'A'), n('ical_nouvelle', 'B')], R)?.title).toBe('2 nouvelles cette nuit')
    expect(resumeLundi([n('loyer', 'A')])).toBeNull()
    expect(resumeLundi([n('date_journal', 'Taxe de séjour')])?.body).toBe('Taxe de séjour.')
  })
  it('nom des appareils', () => {
    expect(deviceLabel('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit Safari/604.1')).toBe('iPhone')
    expect(deviceLabel('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/128.0 Safari/537.36')).toBe('Chrome sur Mac')
    expect(deviceLabel('Mozilla/5.0 (Linux; Android 14) Chrome/128.0 Mobile Safari/537.36')).toBe('Chrome sur Android')
    expect(deviceLabel(null)).toBe('Appareil')
  })
  it('abonnements morts', () => {
    expect(isGoneStatus(410)).toBe(true)
    expect(isGoneStatus(500)).toBe(false)
  })
})
