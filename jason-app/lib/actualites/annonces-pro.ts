// Petites annonces du journal des pros (25/12/2026) : seulement leurs propres
// pages, vérifiées par annonces.test.ts.
import { METIERS, KINDS } from '@/lib/pros/metiers'
import type { Annonce } from './annonces'
import type { MetierJournal } from './detail'

/** `id` : fiche d'un pro ouverte par l'admin, gardée dans les liens */
export function annoncesPro(metier: MetierJournal, jour: string, id?: string): Annonce[] {
  const base = METIERS[KINDS.find(k => METIERS[k].slug === metier)!].espace
  const propre: Annonce = metier === 'menage'
    ? { id: 'planning', titre: 'Tes ménages au même endroit', texte: 'Le jour, l’heure, le logement : ton planning se remplit et tu coches quand c’est fait.', lien: 'Ouvrir Mes ménages', href: `${base}/planning` }
    : metier === 'photographe'
      ? { id: 'fiche', titre: 'Tes photos te ramènent des clients', texte: 'De belles photos récentes donnent envie de t’écrire.', lien: 'Compléter ma fiche', href: base }
      : { id: 'devis', titre: 'Un devis en quelques lignes', texte: 'Tu l’écris ici, ton client le reçoit et te répond.', lien: 'Faire un devis', href: `${base}/devis` }
  const autres: Annonce[] = [
    { id: 'clients', titre: 'Cherche nouveaux clients', texte: 'Les groupes où des hôtes cherchent quelqu’un comme toi.', lien: 'Trouver des clients', href: `${base}/trouver-des-clients` },
    { id: 'avis', titre: 'Un avis rassure', texte: 'Demande à un client content de laisser un mot sur ta fiche.', lien: 'Demander un avis', href: `${base}/avis` },
    { id: 'stats', titre: 'Qui a vu ta fiche\u00a0?', texte: 'Les visites et les demandes, mois par mois.', lien: 'Voir mes statistiques', href: `${base}/statistiques` },
    ...(metier === 'depannage' ? [] : [{ id: 'devis', titre: 'Un devis en quelques lignes', texte: 'Tu l’écris ici, ton client le reçoit et te répond.', lien: 'Faire un devis', href: `${base}/devis` }]),
    ...(metier === 'photographe' ? [] : [{ id: 'fiche', titre: 'Ta fiche à jour', texte: 'Tes prix, ton secteur, tes photos : c’est ce que l’hôte regarde.', lien: 'Compléter ma fiche', href: base }]),
  ]
  const debut = Math.floor(Date.parse(`${jour}T00:00:00Z`) / 86_400_000)
  return [propre, ...autres.map((_, i) => autres[(debut + i) % autres.length])].map(a => ({ ...a, href: id ? `${a.href}?id=${encodeURIComponent(id)}` : a.href }))
}
