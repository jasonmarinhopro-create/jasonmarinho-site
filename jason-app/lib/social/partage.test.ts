import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { controlePartage, creneauFacebook, lienVideo, postFacebook } from '../../../scripts/youtube/partage.mjs'
import { poser } from '../../../scripts/inject-videos.mjs'

const RACINE = '../'
const page = (p: string) => (existsSync(RACINE + p) ? readFileSync(RACINE + p, 'utf8') : null)
const videos = readdirSync(RACINE + 'data/youtube/videos').filter(f => f.endsWith('.json')).map(f => JSON.parse(readFileSync(`${RACINE}data/youtube/videos/${f}`, 'utf8'))).filter(v => v.partage)
const v = videos.find(x => x.slug === '100-euros-airbnb')

describe('partage des guides YouTube', () => {
  it('chaque partage du dépôt est publiable', () => { for (const x of videos) expect(controlePartage(x, page), x.slug).toEqual([]) })
  it('refuse un partage absent, un repère introuvable ou une page absente', () => {
    expect(controlePartage({ slug: 'abc' }, page)).toHaveLength(1)
    const casse = structuredClone(v); casse.partage.pages[1].apres = 'phrase absente'; casse.partage.pages[0].page = 'services/simulateurs/rien/index.html'
    expect(controlePartage(casse, page)).toHaveLength(2)
  })
  it('lien suivi vers le lecteur, hors du texte Facebook', () => {
    expect(lienVideo(v)).toBe('https://guidhote.fr/services/simulateurs/rentabilite-location-courte-duree#video')
    expect(postFacebook(v).body).not.toContain('http')
    expect(postFacebook(v).first_comment).toMatch(/utm_source=facebook&utm_medium=social&utm_campaign=100-euros-airbnb#video$/)
  })
  it('Facebook le samedi après une sortie du jeudi, sinon le mardi', () => {
    expect(creneauFacebook(new Date('2027-01-08T17:00:00Z')).toISOString()).toBe('2027-01-09T17:00:00.000Z')
    expect(creneauFacebook(new Date('2027-01-09T16:00:00Z')).toISOString()).toBe('2027-01-12T17:00:00.000Z')
    expect(creneauFacebook(new Date('2027-01-08T17:00:00Z'), ['2027-01-09']).toISOString()).toBe('2027-01-12T17:00:00.000Z')
  })
  it('poser deux fois le lecteur ne le double pas', () => {
    const x = { slug: 's', titre: 'T', date: '2027-01-07', duree: '3 min', youtube_id: 'aaaaaaaaaaa', site: v.partage.site }, h = '<p>Repère ici</p><p>suite</p>', p = { modele: 'article', apres: 'Repère' }
    const un = poser(h, x, p)!
    expect(poser(un, x, p)).toBe(un)
    expect(un.match(/gv-f" href/g)).toHaveLength(1)
  })
})
