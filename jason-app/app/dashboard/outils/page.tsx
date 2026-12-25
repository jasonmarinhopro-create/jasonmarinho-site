import { getProfile } from '@/lib/queries/profile'
import { createClient } from '@/lib/supabase/server'
import { loadFinances } from '@/lib/finances/load'
import { estimerFR, paysDesRecettes, PRELEVEMENTS_SOCIAUX } from '@/lib/finances/fiscal'
import { baseImposee, microApplicable } from '@/lib/finances/reste'
import { inScope, perfStats, periodOf } from '@/lib/finances/engine'
import { findMarketBenchmark } from '@/lib/lcd/market-benchmarks'
import { TAXE_SEJOUR_2026, type CategorieTaxe } from '@/lib/lcd/taxe-sejour'
import OutilsView, { type OutilsData } from './OutilsView'

export const metadata = { title: 'Outils' }

/**
 * « Outils » (refonte 25/12/2026, maquette validée par Jason) : la question
 * d'abord, la réponse tout de suite quand l'app la connaît. Chaque carte mène au
 * calcul complet (#fiscal, #mes-prix…, hash gérés par SimulateursUI et
 * CalculateursUI). Les sous-pages gardent leur URL (liens du blog).
 */
export default async function OutilsHubPage() {
  const profile = await getProfile()
  if (!profile) return null
  const supabase = await createClient()
  const [fin, { data: fiches }] = await Promise.all([
    loadFinances(),
    supabase.from('logements').select('nom, adresse, type_logement, classement_etoiles, tarif_nuitee_moyen, pays').eq('user_id', profile.userId).order('created_at', { ascending: true }),
  ])

  const d: OutilsData = { impot: null, prix: null, taxe: { categorie: 'nc', plafond: null, prixNuit: 120, prixConnu: false, ileDeFrance: false }, portugal: false }
  if (fin) {
    const { today } = fin
    const year = Number(today.slice(0, 4))
    const l = fin.logement ?? fin.logements[0] ?? null
    const fiche = l && (fiches ?? []).find(x => x.nom === l.nom)

    d.portugal = fin.logements.length > 0 && fin.logements.every(x => x.pays === 'PT')
    if (paysDesRecettes(fin.allLines, fin.logements, year).includes('FR')) {
      const fr = estimerFR({ lines: fin.allLines, charges: fin.allCharges, logements: fin.logements, year, today })
      const base = baseImposee(fr, microApplicable(fin.allLines, fin.logements, year))
      if (fr.recettesAnnee > 0 && base !== null) d.impot = { base, ps: PRELEVEMENTS_SOCIAUX, annee: year }
    }
    if (l) {
      const an = periodOf('12mois', today)
      const scope = { logement: { id: l.id, nom: l.nom } }
      const adr = perfStats(fin.allLines.filter(x => inScope(x, scope)), [], 1, an.start, an.end, today).adr
      const nuit = Math.round(adr > 0 ? adr : Number(fiche?.tarif_nuitee_moyen ?? 0))
      const b = findMarketBenchmark(l.ville, l.pays ?? 'FR')
      if (nuit > 0 && b) d.prix = { toi: nuit, ville: b.adrEur, nomVille: b.ville }
      const e = l.classementEtoiles ?? 0
      const categorie: CategorieTaxe = l.typeLogement === 'chambres-hotes' || e === 1 || e === 2 ? 'cdh12' : e === 3 ? 'e3' : e === 4 ? 'e4' : e >= 5 ? 'e5' : 'nc'
      const cp = /\b(\d{5})\b/.exec((fiche?.adresse as string | null) ?? '')?.[1].slice(0, 2)
      d.taxe = {
        categorie, plafond: TAXE_SEJOUR_2026.categories.find(c => c.id === categorie)?.plafond ?? null,
        prixNuit: nuit > 0 ? nuit : 120, prixConnu: nuit > 0,
        ileDeFrance: ['75', '77', '78', '91', '92', '93', '94', '95'].includes(cp ?? '') || (l.ville ?? '').toLowerCase() === 'paris',
      }
    }
  }
  return <OutilsView d={d} />
}
