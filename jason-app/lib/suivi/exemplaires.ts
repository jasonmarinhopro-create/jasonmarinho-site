import 'server-only'
// Exemplaires réels des e-mails de suivi (06/12/2026, demande de Jason) : relance
// de l'hôte, demande d'avis, avis reçu par le pro, filleul qui paie. Envoyés
// seulement à l'adresse d'une demande d'exemple (demandes_hotes.source = 'exemple',
// créée à la main en base), avec des liens qui fonctionnent sur ces données de
// test. Une demande d'exemple n'est jamais transmise à de vrais pros (relancerMaintenant).
import { Resend } from 'resend'
import { getServiceClient } from '@/lib/supabase/service'
import { memberMailSecret } from '@/lib/admin/member-mail-secret'
import { EMAIL_FROM, EMAIL_REPLY_TO } from '@/lib/email/template'
import { lienDesinscription, entetesDesinscription } from '@/lib/email/desinscription-lien'
import { lienRelance, prosDeLaDemande, relanceHoteEmail } from '@/lib/demandes/relance'
import { prosPourRelance } from '@/lib/demandes/send'
import { demandeAvisEmail, nouvelAvisProEmail } from '@/lib/avis/regles'
import { urlAvis } from '@/lib/avis/serveur'
import { filleulPayeEmail, montantReduit } from '@/lib/parrainage/regles'
import { METIERS } from '@/lib/pros/metiers'
import { KIND_DE_METIER, type DemandeMetier } from '@/lib/demandes/metier-kind'

const APP = 'https://app.jasonmarinho.com'
const urlReponse = (token: string) => `${APP}/demande/reponse/${token}`

interface Demande { id: string; metier: DemandeMetier; ville: string; nom: string; email: string; hote_reponse: string | null; sent_to: Array<{ id: string }> }

export async function envoyerExemplaires(now = new Date()): Promise<{ envoyes: string[]; erreur?: string }> {
  const key = process.env.RESEND_API_KEY
  const secret = memberMailSecret()
  if (!key || !secret) return { envoyes: [], erreur: 'configuration' }
  const db = getServiceClient()
  const { data, error } = await db.from('demandes_hotes').select('id, metier, ville, nom, email, hote_reponse, sent_to').eq('source', 'exemple').order('created_at').limit(5)
  if (error) return { envoyes: [], erreur: 'lecture' }
  const demandes = (data ?? []) as unknown as Demande[]
  const relance = demandes.find(d => !d.hote_reponse)
  if (!relance) return { envoyes: [], erreur: 'aucune demande d’exemple' }
  const to = relance.email
  const resend = new Resend(key)
  const envoyes: string[] = []
  const envoyer = async (nom: string, m: { subject: string; html: string; text: string }) => {
    const { error: e } = await resend.emails.send({ from: EMAIL_FROM, to, replyTo: EMAIL_REPLY_TO, subject: `[Exemple] ${m.subject}`, html: m.html, text: m.text, headers: entetesDesinscription(to) })
    if (!e) envoyes.push(nom)
  }

  // 1. Relance de l'hôte (liens signés sur la demande d'exemple)
  const pros = await prosPourRelance(relance.metier, prosDeLaDemande(relance))
  await envoyer('relance', relanceHoteEmail({
    nom: relance.nom, metier: relance.metier, ville: relance.ville,
    pros: pros.map(p => ({ nom: p.nom, url: p.url, lien: urlReponse(lienRelance(relance.id, 'trouve', p.id, secret, now)) })),
    pasEncoreUrl: urlReponse(lienRelance(relance.id, 'pas_encore', null, secret, now)),
    plusBesoinUrl: urlReponse(lienRelance(relance.id, 'plus_besoin', null, secret, now)),
    desinscriptionUrl: lienDesinscription(to),
  }))

  // 2. Demande d'avis (mise en relation d'exemple, rattachée à une demande d'exemple)
  const { data: mers } = await db.from('mises_en_relation').select('id, pro_kind, pro_id, ville, hote_nom').in('demande_id', demandes.map(d => d.id)).limit(1)
  const mer = (mers ?? [])[0] as { id: string; pro_kind: string; pro_id: string; ville: string; hote_nom: string | null } | undefined
  const metierMer = (Object.keys(KIND_DE_METIER) as DemandeMetier[]).find(k => KIND_DE_METIER[k] === mer?.pro_kind)
  const proMer = mer && metierMer ? (await prosPourRelance(metierMer, [mer.pro_id]))[0] : null
  if (mer && proMer) {
    await envoyer('demande_avis', demandeAvisEmail({ hoteNom: mer.hote_nom ?? relance.nom, proNom: proMer.nom, proKind: mer.pro_kind, ville: mer.ville, lien: urlAvis(mer.id, now), relance: false, desinscriptionUrl: lienDesinscription(to) }))
  }

  // 3. Avis reçu par le pro (texte d'exemple, lien vers l'espace du pro)
  const kind = KIND_DE_METIER[relance.metier]
  await envoyer('avis_pro', nouvelAvisProEmail({ proPrenom: (pros[0]?.nom ?? 'Camille').split(' ')[0], note: 5, commentaire: 'Photos superbes, livrées en 48 h. Mes réservations ont décollé dès la semaine suivante.', auteur: 'Marie D.', espaceUrl: `${APP}${METIERS[kind].espace}/avis` }))

  // 4. Filleul qui paie (parrain Standard, 2e filleul de la période : -40 %)
  const fin = new Date(now.getTime() + 200 * 86_400_000)
  await envoyer('filleul', filleulPayeEmail({
    prenom: (pros[0]?.nom ?? 'Camille').split(' ')[0], pct: 40, montantCentimes: montantReduit(7998, 40), normalCentimes: 7998,
    dateRenouvellement: fin.toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'long', year: 'numeric' }),
    espaceUrl: `${APP}${METIERS[kind].espace}/parrainage`, desinscriptionUrl: lienDesinscription(to),
  }))
  return { envoyes }
}
