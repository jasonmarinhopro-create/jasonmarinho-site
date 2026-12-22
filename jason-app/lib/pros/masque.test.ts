import { describe, it, expect } from 'vitest'
import { COLONNES_CLIENTS, COLONNES_CONTACTS, COLONNES_DOCS, masquerClients, masquerContacts, masquerDocs, masquerMenages } from './masque'

const SECRET = 'Nadège 0612345678 nadege@exemple.fr'
const at = (d: number) => `2026-12-0${d}T10:00:00Z`

describe('vue admin : rien de personnel', () => {
  it('ne demande aucune colonne personnelle à la base', () => {
    for (const c of [COLONNES_CONTACTS, COLONNES_CLIENTS, COLONNES_DOCS]) {
      expect(c).not.toMatch(/name|nom|mail|phone|tel|message|note|address|adresse|ville|logement|title|lines|seller|token|siren|client/)
    }
  })
  it('efface les textes même si la ligne en contient', () => {
    const plein = { contact_name: SECRET, contact_email: SECRET, message: SECRET, pro_notes: SECRET, nom: SECRET, email: SECRET, notes: SECRET, client_name: SECRET, title: SECRET, public_token: SECRET, seller: SECRET }
    const out = JSON.stringify([
      masquerContacts([{ id: 'a', status: 'nouvelle', created_at: at(1), ...plein }]),
      masquerClients([{ id: 'a', statut: 'client', created_at: at(1), ...plein }]),
      masquerDocs([{ id: 'a', created_at: at(1), total_ttc: 90, ...plein }]),
      masquerMenages([[{ id: SECRET, client: SECRET, logement: SECRET, adresse: SECRET }]]),
    ])
    expect(out).not.toContain('Nadège')
    expect(out).toContain('"total_ttc":90')
  })
  it('numérote du plus ancien au plus récent, sans changer l’ordre', () => {
    const r = masquerContacts([{ id: 'b', status: 'x', created_at: at(2) }, { id: 'a', status: 'x', created_at: at(1) }])
    expect(r.map(c => c.contact_name)).toEqual(['Hôte 2', 'Hôte 1'])
  })
  it('garde le même repère pour un même logement', () => {
    const s = (l: string) => ({ id: l, client: 'C', logement: l, adresse: null })
    expect(masquerMenages([[s('Mer'), s('Bel'), s('Mer')], [s('Bel')]]).map(x => x.logement)).toEqual(['Logement 1B', 'Logement 1A', 'Logement 1B', 'Logement 2A'])
  })
})
