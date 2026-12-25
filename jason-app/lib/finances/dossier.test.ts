import { describe, it, expect } from 'vitest'
import { buildChargeLines, buildRevenueLines } from './engine'
import { csvDossier, nomFacture, pdfDossier } from './dossier'

const lignes = buildRevenueLines({ sejours: [{ id: 's', logement: 'Gîte', date_arrivee: '2026-05-02', date_depart: '2026-05-04', montant: 200, contrat_plateforme: 'airbnb' }], contracts: [], entries: [], today: '2026-12-25' })
const charges = buildChargeLines([
  { id: 'c', logement_nom: 'Gîte', montant: 45, date_charge: '2026-05-04', categorie: 'menage', description: '=cmd("x")', facture_chemin: 'u/a.jpg' },
  { id: 'k', logement_nom: 'Gîte', montant: 165, capital: 375, date_charge: '2026-05-05', categorie: 'credit' },
])
const d = { annee: 2026, today: '2026-12-25', lieu: 'Gîte', lignes, charges, factures: new Map([['u/a.jpg', nomFacture(charges.find(c => c.id === 'c')!, 1)]]) }

describe('dossier de l’année', () => {
  it('nomme la facture par date et type', () => expect(d.factures.get('u/a.jpg')).toMatch(/^2026-05-04-menage.*-45,00-1\.jpg$/))
  it('tableau : crédit entier, facture reliée, aucune formule exécutable', () => {
    const csv = csvDossier(d)
    expect(csv).toContain('"-540,00"')
    expect(csv).toContain('"375,00"')
    expect(csv).toContain(`"'=cmd(""x"")"`)
    expect(csv).toContain(d.factures.get('u/a.jpg')!)
    expect(csv.trim().split('\r\n')).toHaveLength(4)
  })
  it('résumé PDF', async () => expect(new TextDecoder('latin1').decode((await pdfDossier(d)).slice(0, 5))).toBe('%PDF-'))
})
