import { describe, it, expect } from 'vitest'
import { mobileNav, mobileSpace, activeTab } from './mobile-tabs'

describe('mobileSpace', () => {
  it('suit l’adresse comme le menu de gauche', () => {
    expect(mobileSpace('/dashboard')).toEqual({ kind: 'host' })
    expect(mobileSpace('/dashboard/ma-fiche-menage/planning')).toEqual({ kind: 'pro', pro: 'cleaner' })
    expect(mobileSpace('/dashboard/ma-fiche-photographe')).toEqual({ kind: 'pro', pro: 'photographer' })
    expect(mobileSpace('/dashboard/investir/estimateur')).toEqual({ kind: 'investor' })
  })
  it('mode admin sur les pages admin, pas de barre hors du dashboard', () => {
    expect(mobileSpace('/dashboard/admin/pros')).toEqual({ kind: 'admin' })
    expect(mobileSpace('/sign/abc')).toBeNull()
  })
  it('admin : QG avec sa pastille, Stats, bouton du milieu = les utilisateurs', () => {
    const a = mobileNav('/dashboard/admin', { qgCount: 3 })!
    expect(a.tabs.map(t => t.label)).toEqual(['Accueil', 'QG', 'Stats'])
    expect(a.tabs[1].count).toBe(3)
    expect(a.center).toBe('users')
    expect(a.actions.map(x => x.label)).toEqual(['Hôtes', 'Pros', 'Investisseurs'])
    expect(activeTab(a, '/dashboard/admin/visibilite')).toBe(2)
    expect(activeTab(a, '/dashboard/admin/pros')).toBe(-1)
    expect(activeTab(a, '/dashboard/admin/prospection')).toBe(3)
  })
})

describe('mobileNav', () => {
  it('hôtes : Accueil, Calendrier, Formations, point sur Plus si contrats à traiter', () => {
    const n = mobileNav('/dashboard', { contratsTodo: 2, hasLogement: true })!
    expect(n.tabs.map(t => t.label)).toEqual(['Accueil', 'Calendrier', 'Formations'])
    expect(n.plusDot).toBe(true)
    expect(n.actions[0].label).toBe('Nouvelle réservation')
    expect(n.actions.at(-1)!.label).toBe('Ajouter un logement')
  })
  it('hôte sans logement : « Ajouter un logement » en premier', () => {
    expect(mobileNav('/dashboard', { hasLogement: false })!.actions[0].href).toBe('/dashboard/logements?new=1')
  })
  it('pros : 4e onglet selon le métier et pastille des demandes', () => {
    const m = mobileNav('/dashboard/ma-fiche-menage', { demandes: { cleaner: 3 } })!
    expect(m.tabs.map(t => t.label)).toEqual(['Accueil', 'Demandes', 'Mes ménages'])
    expect(m.tabs[1].count).toBe(3)
    expect(mobileNav('/dashboard/ma-fiche-depannage')!.tabs[2].label).toBe('Mes clients')
    expect(m.actions[0].href).toBe('/dashboard/ma-fiche-menage/devis/nouveau')
  })
  it('investisseurs : le « + » mène droit à l’estimateur', () => {
    const i = mobileNav('/dashboard/investir')!
    expect(i.actions).toHaveLength(1)
    expect(i.actions[0].href).toBe('/dashboard/investir/estimateur')
  })
})

describe('activeTab', () => {
  const host = mobileNav('/dashboard')!
  it('allume le bon onglet, Plus pour les autres pages', () => {
    expect(activeTab(host, '/dashboard')).toBe(0)
    expect(activeTab(host, '/dashboard/calendrier/menage')).toBe(1)
    expect(activeTab(host, '/dashboard/reservations')).toBe(1)
    expect(activeTab(host, '/dashboard/formations/optimiser-annonce-airbnb')).toBe(2)
    expect(activeTab(host, '/dashboard/contrats')).toBe(3)
  })
  it('pros : Accueil sur sa page, Demandes et Clients sur les leurs', () => {
    const pro = mobileNav('/dashboard/ma-fiche-photographe')!
    expect(activeTab(pro, '/dashboard/ma-fiche-photographe/accueil')).toBe(0)
    expect(activeTab(pro, '/dashboard/ma-fiche-photographe/demandes')).toBe(1)
    expect(activeTab(pro, '/dashboard/ma-fiche-photographe/devis')).toBe(3)
  })
})

describe('moreSections (menu Plus compact)', () => {
  it('hôtes : 4 pages visibles, Contrats en tête avec son compteur', async () => {
    const { moreSections, groupHasNews } = await import('./mobile-tabs')
    const m = moreSections({ kind: 'host' }, { contratsTodo: 2, hasNewActualites: true })
    expect(m.main.map(i => i.label)).toEqual(['Contrats & paiements', 'Mes voyageurs', 'Mes réservations', 'Mes finances'])
    expect(m.main[0].count).toBe(2)
    expect(m.others?.items.find(i => i.label === 'S’informer')?.dot).toBe(true)
    expect(groupHasNews(m.others!.items)).toBe(true)
    expect(m.account.map(i => i.href)).toEqual(['/dashboard/profil', '/dashboard/abonnement', '/dashboard/aide'])
  })
  it('groupe replié sans nouveauté : pas de point', async () => {
    const { moreSections, groupHasNews } = await import('./mobile-tabs')
    expect(groupHasNews(moreSections({ kind: 'host' }).others!.items)).toBe(false)
  })
  it('pros : Mes clients dans la liste seulement pour le ménage (sinon dans la barre)', async () => {
    const { moreSections } = await import('./mobile-tabs')
    expect(moreSections({ kind: 'pro', pro: 'cleaner' }).main.some(i => i.label === 'Mes clients')).toBe(true)
    expect(moreSections({ kind: 'pro', pro: 'photographer' }).main.some(i => i.label === 'Mes clients')).toBe(false)
    expect(moreSections({ kind: 'pro', pro: 'photographer' }).others).toBeNull()
    // Parrainage et Mes avis, comme en bas du menu de l'ordinateur (07/12/2026)
    expect(moreSections({ kind: 'pro', pro: 'depannage' }).main.slice(-2).map(i => i.href)).toEqual(['/dashboard/ma-fiche-depannage/parrainage', '/dashboard/ma-fiche-depannage/avis'])
  })
  it('admin : les utilisateurs dans un groupe replié', async () => {
    const { moreSections } = await import('./mobile-tabs')
    expect(moreSections({ kind: 'admin' }).others?.label).toBe('Utilisateurs')
    // Mails en premier, avec le nombre à répondre (22/12/2026, Jason : « sur le menu, je ne la trouve pas »)
    expect(moreSections({ kind: 'admin' }, { mailCount: 4 }).main[0]).toMatchObject({ label: 'Mails', count: 4 })
    expect(mobileNav('/dashboard/admin', { mailCount: 4 })!.plusDot).toBe(true)
  })
})
