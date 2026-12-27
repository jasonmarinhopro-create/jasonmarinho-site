// Ce que l'app sait des logements de l'hôte, pour des outils déjà remplis.
import 'server-only'
import { cache } from 'react'
import { redirect } from 'next/navigation'
import { getProfile } from '@/lib/queries/profile'
import { createClient } from '@/lib/supabase/server'
import { loadFinances } from '@/lib/finances/load'
import { inScope, periodOf } from '@/lib/finances/engine'
import { estimerFR, paysDesRecettes } from '@/lib/finances/fiscal'
import { microApplicable } from '@/lib/finances/reste'
import { tauxDe } from '@/lib/finances/reglages'
import { communeParNom, marcheDe } from '@/lib/investor/marche'
import type { Marche } from '@/lib/investor/calcul'
import type { LogementAffiche } from '@/lib/affiche/types'
import type { InfosPratiques } from '@/lib/logements/infos-pratiques'

export interface FicheOutil {
  id: string; nom: string; pays: string; ville: string | null; dep: string | null
  etoiles: number; chambreHotes: boolean; chambres: number
  prix: { airbnb: number | null; booking: number | null; direct: number | null; basse: number; haute: number }
  nuitMoyenne: number | null
  /** Douze derniers mois : payé par les voyageurs, gardé après la plateforme */
  an: { brut: number; garde: number; nuits: number; sejours: number }
  menage: number | null
  taxe: { v: number; mode: 'euro' | 'pct' } | null
  marche: Marche | null
  affiche: LogementAffiche
}
export interface DonneesOutils {
  userId: string; plan: string; annee: number; logements: FicheOutil[]; actif: string | null
  taux: { airbnb: number; booking: number; airbnbChoisi: boolean }
  impot: { ca: number; classe: boolean; base: number; micro: boolean; annee: number } | null
  /** Tous les logements au Portugal */
  portugal: boolean
}

const n = (v: unknown) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v))
const t = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null)

export const chargerOutils = cache(async (voulu?: string): Promise<DonneesOutils> => {
  const profile = await getProfile()
  if (!profile) redirect('/auth/login')
  const supabase = await createClient()
  const [fin, { data }] = await Promise.all([
    loadFinances(),
    supabase.from('logements').select('id, nom, adresse, type_logement, nb_chambres, tarif_nuitee_moyen, prix_airbnb_nuit, prix_booking_nuit, prix_direct_nuit, prix_saison_basse_pct, prix_saison_haute_pct, wifi_nom, wifi_mdp, heure_depart, contact_urgence_nom, contact_urgence_tel, telephone, fumeur_accepte, animaux_acceptes, infos_pratiques').eq('user_id', profile.userId),
  ])
  const vide: DonneesOutils = { userId: profile.userId, plan: profile.plan ?? 'decouverte', annee: new Date().getFullYear(), logements: [], actif: null, taux: { airbnb: 15.5, booking: 15, airbnbChoisi: false }, impot: null, portugal: false }
  if (!fin) return vide
  const { today, reglages } = fin, annee = Number(today.slice(0, 4)), p = periodOf('12mois', today)
  const fiches = new Map((data ?? []).map(f => [String(f.id), f as Record<string, unknown>]))

  const logements = fin.logements.map((l): FicheOutil => {
    const f = fiches.get(l.id) ?? {}, infos = (f.infos_pratiques ?? {}) as InfosPratiques, r = reglages.logements[l.id]
    const lignes = fin.allLines.filter(x => inScope(x, { logement: { id: l.id, nom: l.nom } }) && !x.horsRevenus && x.brut > 0 && (x.nuits ?? 0) > 0 && x.date >= p.start && x.date <= today)
    const an = lignes.reduce((a, x) => ({ brut: a.brut + x.brut, garde: a.garde + x.brut - (x.commission ?? 0), nuits: a.nuits + (x.nuits ?? 0), sejours: a.sejours + 1 }), { brut: 0, garde: 0, nuits: 0, sejours: 0 })
    const chambres = n(f.nb_chambres) ?? (l.typeLogement === 'studio' ? 0 : 1), pays = (l.pays ?? 'FR').toUpperCase()
    const marche = pays === 'FR' ? marcheDe(communeParNom(l.ville, l.dep), chambres) : null
    return {
      id: l.id, nom: l.nom, pays, ville: l.ville, dep: pays === 'FR' ? l.dep ?? null : null, etoiles: l.classementEtoiles ?? 0, chambreHotes: l.typeLogement === 'chambres-hotes', chambres,
      prix: { airbnb: n(f.prix_airbnb_nuit), booking: n(f.prix_booking_nuit), direct: n(f.prix_direct_nuit), basse: n(f.prix_saison_basse_pct) ?? 70, haute: n(f.prix_saison_haute_pct) ?? 140 },
      nuitMoyenne: n(f.tarif_nuitee_moyen), an, menage: r?.menage ?? null, taxe: r?.taxe ? { v: r.taxe, mode: r.taxeMode ?? 'euro' } : null, marche,
      affiche: {
        id: l.id, nom: l.nom, ville: l.ville, dep: l.dep ?? null, pays, grandeVille: !!marche && ['75', '69123', '13055', '33063', '31555', '44109', '34172', '59350', '35238', '67482', '21231', '51454', '37261'].some(c => marche.insee.startsWith(c)),
        wifiNom: t(f.wifi_nom) ?? t(infos.wifi_nom), wifiMdp: t(f.wifi_mdp) ?? t(infos.wifi_password), depart: t(f.heure_depart),
        hote: t(f.contact_urgence_nom), tel: t(f.contact_urgence_tel) ?? t(f.telephone), fumeur: (f.fumeur_accepte as boolean | null) ?? null, animaux: (f.animaux_acceptes as boolean | null) ?? null,
        parking: t(infos.parking_info), poubelles: t(infos.poubelles_localisation), chauffage: t(infos.chauffage_climatisation), adresse: t(f.adresse),
      },
    }
  })

  let impot: DonneesOutils['impot'] = null
  if (paysDesRecettes(fin.allLines, fin.logements, annee).includes('FR')) {
    const fr = estimerFR({ lines: fin.allLines, charges: fin.allCharges, logements: fin.logements, year: annee, today })
    const micro = microApplicable(fin.allLines, fin.logements, annee)
    if (fr.recettesAnnee > 0) impot = { ca: Math.round(fr.recettesAnnee), classe: fr.parCat.nonClasse < fr.recettesAnnee / 2, base: micro ? (fr.recettesAnnee < 305 ? 0 : fr.baseMicro) : fr.baseReel, micro, annee }
  }
  return {
    ...vide, annee, logements, impot,
    actif: logements.find(l => l.id === voulu)?.id ?? logements.find(l => l.id === fin.logement?.id)?.id ?? logements[0]?.id ?? null,
    taux: { airbnb: tauxDe(reglages, 'airbnb') ?? 15.5, booking: tauxDe(reglages, 'booking') ?? 15, airbnbChoisi: reglages.taux.airbnb !== undefined },
    portugal: logements.length > 0 && logements.every(l => l.pays === 'PT'),
  }
})

/** Prix gardé par nuit : ce que l'hôte a réglé, sinon ce qu'il a vraiment gardé, sinon le marché */
export function netDeDepart(l: FicheOutil | null, tauxAirbnb: number): { net: number; d: 'regle' | 'reel' | 'marche' | 'vide' } {
  if (l?.prix.direct) return { net: Math.round(l.prix.direct), d: 'regle' }
  if (l?.prix.airbnb) return { net: Math.round(l.prix.airbnb * (1 - tauxAirbnb / 100)), d: 'regle' }
  if (l && l.an.nuits > 0) return { net: Math.round(l.an.garde / l.an.nuits), d: 'reel' }
  if (l?.nuitMoyenne) return { net: Math.round(l.nuitMoyenne), d: 'regle' }
  if (l?.marche?.nuit) return { net: Math.round(l.marche.nuit.prix * (1 - tauxAirbnb / 100)), d: 'marche' }
  return { net: 80, d: 'vide' }
}
