import { describe, it, expect } from 'vitest'
import { apiVersion, escapeLittleText, buildLinkedInPost } from './linkedin'
import { linkedinSlot, checkLinkedIn, linkedinCaption, linkedinFirstComment } from '../../../scripts/social/spec.mjs'

describe('LinkedIn : API', () => {
  it('version de l’API : le mois d’il y a deux mois', () => {
    expect(apiVersion(new Date('2026-12-20T10:00:00Z'))).toBe('202610')
    expect(apiVersion(new Date('2027-01-05T10:00:00Z'))).toBe('202611')
  })
  it('échappe les caractères réservés mais garde les hashtags', () => {
    expect(escapeLittleText('Taxe (2026) : 1,70 € @mairie #airbnb #')).toBe('Taxe \\(2026\\) : 1,70 € \\@mairie #airbnb \\#')
    expect(escapeLittleText('a_b *c*')).toBe('a\\_b \\*c\\*')
  })
  it('texte seul, image seule ou document, jamais de mosaïque', () => {
    expect(buildLinkedInPost('urn:li:organization:1', 'Texte', null).content).toBeUndefined()
    const doc = buildLinkedInPost('urn:li:organization:1', 'Texte', { id: 'urn:li:document:a', title: 'Titre' })
    expect(doc.content).toEqual({ media: { id: 'urn:li:document:a', title: 'Titre' } })
    expect(doc.visibility).toBe('PUBLIC')
  })
})

const spec = {
  reseau: 'linkedin', slug: 'test-linkedin', format: 'carrousel', public: 'hotes',
  slides: [{ type: 'couverture', titre: 'Titre' }, { type: 'point', titre: 'Un' }, { type: 'point', titre: 'Deux' }],
  legende: 'Une légende assez longue pour passer la validation des posts.',
  hashtags: ['#airbnb'], lien: 'https://guidhote.fr/blog/x',
  sources: [{ titre: 'Service-Public.fr', url: 'https://www.service-public.fr/x' }],
}

describe('LinkedIn : file de la routine', () => {
  it('créneaux mardi, mercredi, jeudi à 8 h UTC', () => {
    expect(linkedinSlot(new Date('2026-12-20T10:00:00Z')).toISOString()).toBe('2026-12-22T08:00:00.000Z')
    expect(linkedinSlot(new Date('2026-12-20T10:00:00Z'), ['2026-12-22']).toISOString()).toBe('2026-12-23T08:00:00.000Z')
    expect(linkedinSlot(new Date('2026-12-24T07:00:00Z'), []).toISOString()).toBe('2026-12-29T08:00:00.000Z')
  })
  it('sources obligatoires', () => {
    expect(checkLinkedIn(spec)).toEqual([])
    expect(checkLinkedIn({ ...spec, sources: [] }).join()).toMatch(/sources/)
    expect(checkLinkedIn({ ...spec, sources: [{ titre: 'X', url: 'http://x' }] }).join()).toMatch(/url https/)
    expect(checkLinkedIn({ ...spec, format: 'reel' }).join()).toMatch(/carrousel ou photo/)
  })
  it('texte publié sans lien (sources nommées), liens en premier commentaire', () => {
    const t = linkedinCaption(spec)
    expect(t).not.toMatch(/https?:/)
    expect(t).toContain('Sources : Service-Public.fr (liens en commentaire).')
    expect(t.endsWith('#airbnb')).toBe(true)
    const c = linkedinFirstComment(spec)!
    expect(c).toContain('utm_source=linkedin')
    expect(c).toContain('Sources :\n- Service-Public.fr : https://www.service-public.fr/x')
  })
})

describe('LinkedIn : page Guidhôte seulement, commentaires', async () => {
  const { toLinkedInComment, isGuidhotePage, GUIDHOTE_LINKEDIN_ORG, isAccountFor } = await import('./linkedin')
  it('seule la page Guidhôte est retenue, jamais Driing', () => {
    expect(isGuidhotePage({ id: GUIDHOTE_LINKEDIN_ORG })).toBe(true)
    expect(isGuidhotePage({ id: '71933830', name: 'Driing' })).toBe(false)
    expect(isAccountFor({ platform: 'linkedin', external_account_id: '71933830' }, 'linkedin')).toBe(false)
    expect(isAccountFor({ platform: 'linkedin', external_account_id: GUIDHOTE_LINKEDIN_ORG }, 'linkedin')).toBe(true)
    expect(isAccountFor({ platform: 'facebook', external_account_id: '1' }, 'facebook')).toBe(true)
  })
  it('commentaire LinkedIn : urn, texte, date, auteur page reconnu', () => {
    const c = toLinkedInComment({ $URN: 'urn:li:comment:(urn:li:activity:1,2)', actor: `urn:li:organization:${GUIDHOTE_LINKEDIN_ORG}`, message: { text: 'Merci' }, created: { time: Date.UTC(2026, 11, 21) } })
    expect(c?.commentId).toBe('urn:li:comment:(urn:li:activity:1,2)')
    expect(c?.authorId).toBe(GUIDHOTE_LINKEDIN_ORG)
    expect(c?.createdAt).toBe('2026-12-21T00:00:00.000Z')
    expect(toLinkedInComment({})).toBeNull()
  })
})

describe('statistiques d’un post LinkedIn', () => {
  const rep = (ok: boolean, body: unknown) => ({ ok, status: ok ? 200 : 403, json: async () => body, text: async () => JSON.stringify(body) }) as unknown as Response
  it('lit tout dans les statistiques, sinon passe par l’autre voie', async () => {
    const { vi } = await import('vitest')
    const { getLinkedInPostStats } = await import('./linkedin')
    vi.stubGlobal('fetch', async (u: string) => String(u).includes('socialActions') ? rep(false, { message: 'non' }) : rep(true, { elements: [{ totalShareStatistics: { impressionCount: 40, uniqueImpressionsCount: 25, shareCount: 1, likeCount: 3, commentCount: 2 } }] }))
    expect(await getLinkedInPostStats('urn:li:ugcPost:1', 't', '9')).toMatchObject({ likeCount: 3, commentCount: 2, viewCount: 40, reachCount: 25 })
    vi.stubGlobal('fetch', async (u: string) => String(u).includes('socialActions') ? rep(true, { likesSummary: { totalLikes: 4 } }) : rep(false, {}))
    expect(await getLinkedInPostStats('urn:li:ugcPost:1', 't', '9')).toMatchObject({ likeCount: 4 })
    vi.stubGlobal('fetch', async () => rep(false, {}))
    await expect(getLinkedInPostStats('urn:li:ugcPost:1', 't', '9')).rejects.toThrow('403')
    vi.unstubAllGlobals()
  })
})

describe('liens dans le texte quand le commentaire est refusé', () => {
  const body = 'Accroche.\n\nSources : BOFiP (liens en commentaire). Vérifie.\n\nEt toi ?\n\nSources : BOFiP, doc (liens en commentaire).\n\n#a #b'
  const liens = 'À lire : https://guidhote.fr/x\n\nSources :\n- BOFiP, doc : https://bofip.impots.gouv.fr/y'
  it('remplace la liste des noms et garde les hashtags à la fin', async () => {
    const { texteAvecLiens } = await import('./linkedin')
    expect(texteAvecLiens(body, liens)).toBe('Accroche.\n\nSources : BOFiP. Vérifie.\n\nEt toi ?\n\n' + liens + '\n\n#a #b')
    expect(() => texteAvecLiens('x'.repeat(2990), liens)).toThrow('trop long')
  })
  it('ne modifie le post que si le commentaire est refusé', async () => {
    const { vi } = await import('vitest')
    const { posteLiensLinkedIn } = await import('./linkedin')
    const appels: string[] = []
    const stub = (statut: number) => vi.stubGlobal('fetch', async (u: string) => { appels.push(String(u)); const ko = String(u).includes('socialActions') && statut !== 201; return { ok: !ko, status: ko ? statut : 204, headers: new Headers(), text: async () => 'x', json: async () => ({}) } as unknown as Response })
    stub(201); expect(await posteLiensLinkedIn('9', 't', 'urn:li:ugcPost:1', body, liens)).toBeNull()
    stub(403); expect(await posteLiensLinkedIn('9', 't', 'urn:li:ugcPost:1', body, liens)).toContain('https://bofip')
    expect(appels.at(-1)).toContain('/posts/')
    stub(500); await expect(posteLiensLinkedIn('9', 't', 'urn:li:ugcPost:1', body, liens)).rejects.toThrow('500')
    vi.unstubAllGlobals()
  })
})

describe('carrousel LinkedIn en document PDF', () => {
  const appels: Array<{ u: string; corps: string }> = []
  const stub = async (statuts: string[], put = 201) => {
    const { vi } = await import('vitest')
    appels.length = 0
    vi.stubGlobal('fetch', async (u: string, init?: RequestInit) => {
      appels.push({ u: String(u), corps: typeof init?.body === 'string' ? init.body : '' })
      const r = (body: unknown, status = 200, h = {}) => ({ ok: status < 400, status, headers: new Headers(h), json: async () => body, text: async () => 'x', arrayBuffer: async () => new TextEncoder().encode('%PDF-1.4').buffer }) as unknown as Response
      if (String(u).includes('initializeUpload')) return r({ value: { uploadUrl: 'https://envoi', document: 'urn:li:document:D' } })
      if (u === 'https://envoi') return r({}, put)
      if (String(u).includes('/documents/')) return r({ status: statuts.shift() ?? 'PROCESSING' })
      if (String(u).endsWith('/posts')) return r({}, 201, { 'x-restli-id': 'urn:li:share:1' })
      return r({})
    })
    return () => vi.unstubAllGlobals()
  }
  const contenu = { body: 'Texte', mediaUrls: ['https://x/document.pdf'], title: 'Mon titre' }
  it('envoie le PDF, attend qu’il soit prêt, puis publie avec son titre', async () => {
    const { publishToLinkedIn } = await import('./linkedin')
    const fin = await stub(['PROCESSING', 'AVAILABLE'])
    expect(await publishToLinkedIn('1', 't', contenu, 0)).toBe('urn:li:share:1')
    expect(JSON.parse(appels.at(-1)!.corps).content).toEqual({ media: { id: 'urn:li:document:D', title: 'Mon titre' } })
    fin()
  })
  it('PDF refusé : erreur visible, aucun post créé, nouvel essai sans risque', async () => {
    const { publishToLinkedIn, LinkedInEnvoiError } = await import('./linkedin')
    for (const [statuts, put] of [[['PROCESSING_FAILED'], 201], [[], 503]] as Array<[string[], number]>) {
      const fin = await stub(statuts, put)
      await expect(publishToLinkedIn('1', 't', contenu, 0)).rejects.toBeInstanceOf(LinkedInEnvoiError)
      expect(appels.some(a => a.u.endsWith('/posts'))).toBe(false)
      fin()
    }
  })
  it('plusieurs images : refus, rien n’est envoyé', async () => {
    const { publishToLinkedIn } = await import('./linkedin')
    const fin = await stub([])
    await expect(publishToLinkedIn('1', 't', { body: 'x', mediaUrls: ['https://x/1.png', 'https://x/2.png'] })).rejects.toThrow('mosaïque')
    expect(appels).toHaveLength(0)
    fin()
  })
})
