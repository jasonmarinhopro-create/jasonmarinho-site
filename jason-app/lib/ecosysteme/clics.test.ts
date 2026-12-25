import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { PARTNERS as SUIVIS } from '@/lib/visibility/partners'
import { INDY_URL, TIIME_URL } from '@/lib/pros/invoicing-partners'
import { PARTNERS } from './partenaires'
import { CONSEILS } from './besoins'
import { PAGES_APP, estClicApp, pageDeLApp, partenaireDuLien } from './clics'

describe('clics de l’app vers les partenaires', () => {
  it('reconnaît tous les liens affiliés du catalogue et des conseils', () => {
    const liens = [
      ...PARTNERS.flatMap(p => p.liens.filter(l => l.sponsored).map(l => l.href)),
      ...Object.values(CONSEILS).map(c => c.href), INDY_URL, TIIME_URL, 'https://get.brevo.com/ui6inugm9ub6',
    ]
    for (const href of liens) expect(Object.keys(SUIVIS), href).toContain(partenaireDuLien(href))
  })
  it('garde les mêmes identifiants que le suivi du site', () => {
    const src = readFileSync(path.resolve(__dirname, '../../../api/track/[type].js'), 'utf8')
    const bloc = (nom: string) => [...(src.match(new RegExp(`const ${nom} = \\{([^}]*)\\}`))?.[1] ?? '').matchAll(/'([^']+)': '([^']+)'/g)]
    for (const [, id, slug] of bloc('AFFILAE_PROGRAMS')) expect(partenaireDuLien(`https://lb.affilae.com/r/?p=${id}`)).toBe(slug)
    for (const [, id, slug] of bloc('AE_PARTNERS')) expect(partenaireDuLien(`https://exemple.fr/?ae=${id}`)).toBe(slug)
    for (const [, id, slug] of bloc('SHORT_LINKS')) expect(partenaireDuLien(`https://${id}`)).toBe(slug)
    expect(bloc('AFFILAE_PROGRAMS').length).toBeGreaterThan(3)
  })
  it('ne garde jamais une adresse avec un identifiant', () => {
    expect(pageDeLApp('/dashboard/entre-hotes/ecosysteme')).toBe('/app/partenaires')
    expect(pageDeLApp('/dashboard/finances/fiscalite')).toBe('/app/finances')
    expect(pageDeLApp('/dashboard/ma-fiche-menage/facturation')).toBe('/app/pros')
    expect(pageDeLApp('/dashboard/logements/3f2a')).toBe('/app/autre')
    for (const p of Object.keys(PAGES_APP)) expect(estClicApp(p)).toBe(true)
    expect(estClicApp('/partenaires/indy')).toBe(false)
  })
  it('un lien illisible ne donne rien', () => { expect(partenaireDuLien('pas un lien')).toBe('') })
})
