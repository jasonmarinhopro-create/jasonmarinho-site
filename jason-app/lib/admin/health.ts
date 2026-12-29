// Règles de la page « État de santé » de l'admin (05/10/2026, idée validée
// par Jason : « tout au même endroit au lieu de lancer des workflows »).
// Pures et testées : le chargement est dans health-load.ts.

import {
  STORAGE_STOP_TOTAL_BYTES, PORTFOLIO_STOP_BYTES, PORTFOLIO_BUCKET, PHOTOS_MAX,
  PHOTO_EGRESS_BUDGET_BYTES, photoEgressEstimate, type StorageUsageRow,
} from '@/lib/pros/fiche-vitrine'

export type HealthLevel = 'ok' | 'warn' | 'alert' | 'unknown'

export interface HealthItem {
  label: string
  detail?: string
  href?: string
  level?: HealthLevel
}

export interface HealthCheck {
  key: string
  title: string
  level: HealthLevel
  /** Une phrase : ce qui se passe */
  summary: string
  items: HealthItem[]
  /** Ce qu'il faut faire, quand ce n'est pas évident */
  advice?: string
  action?: { href: string; label: string; external?: boolean }
  /** Serveur : part utilisée, en % */
  place?: { memoire: number; disque: number }
  /** Tâches : sauvegarde des 7 dernières nuits, la plus ancienne d'abord */
  nuits?: NuitSauvegarde[]
}

const RANK: Record<HealthLevel, number> = { ok: 0, unknown: 1, warn: 2, alert: 3 }

export function worst(levels: HealthLevel[]): HealthLevel {
  return levels.reduce<HealthLevel>((w, l) => (RANK[l] > RANK[w] ? l : w), 'ok')
}

export function overallSummary(checks: HealthCheck[]): { level: HealthLevel; alerts: number; warns: number; text: string } {
  const alerts = checks.filter(c => c.level === 'alert').length
  const warns = checks.filter(c => c.level === 'warn').length
  const level = worst(checks.map(c => c.level))
  const text = alerts > 0
    ? `${alerts} point${alerts > 1 ? 's' : ''} à régler${warns ? `, ${warns} à surveiller` : ''}`
    : warns > 0
      ? `${warns} point${warns > 1 ? 's' : ''} à surveiller`
      : 'Tout va bien'
  return { level, alerts, warns, text }
}

// ── Comptes Stripe des hôtes ─────────────────────────────────────────────

export interface StripeAccountInfo {
  id: string
  mcc: string | null
  chargesEnabled: boolean
  payoutsEnabled: boolean
  currentlyDue: number
  pastDue: number
  disabledReason: string | null
  feesPayer: string | null
  detailsSubmitted: boolean
}

/** Code d'activité attendu : hébergement (hôtels, locations de vacances). */
export const EXPECTED_MCC = '7011'

export function stripeAccountIssues(a: StripeAccountInfo): { level: HealthLevel; issues: string[] } {
  const issues: string[] = []
  let level: HealthLevel = 'ok'
  const bump = (l: HealthLevel) => { level = worst([level, l]) }
  if (!a.detailsSubmitted) { issues.push('inscription Stripe pas terminée'); bump('warn') }
  if (a.detailsSubmitted && !a.chargesEnabled) { issues.push('paiements bloqués par Stripe'); bump('alert') }
  if (a.detailsSubmitted && !a.payoutsEnabled) { issues.push('virements bloqués par Stripe'); bump('alert') }
  if (a.pastDue > 0) { issues.push(`${a.pastDue} information${a.pastDue > 1 ? 's' : ''} en retard demandée${a.pastDue > 1 ? 's' : ''} par Stripe`); bump('alert') }
  else if (a.currentlyDue > 0) { issues.push(`${a.currentlyDue} information${a.currentlyDue > 1 ? 's' : ''} demandée${a.currentlyDue > 1 ? 's' : ''} par Stripe`); bump('warn') }
  if (a.disabledReason) { issues.push(`motif Stripe : ${a.disabledReason}`); bump('alert') }
  // Code d'activité : simple information (05/10/2026). 7011 (hébergement) ne
  // compte que si Stripe accorde l'autorisation étendue des cautions ; un
  // compte d'activité de services garde son code sans souci.
  if (a.mcc && a.mcc !== EXPECTED_MCC) issues.push(`code d'activité ${a.mcc} (7011 utile seulement pour bloquer une caution plus de 7 jours)`)
  if (a.feesPayer && a.feesPayer !== 'application') { issues.push(`frais payés par « ${a.feesPayer} »`); bump('warn') }
  return { level, issues }
}

// ── Migrations à coller dans Supabase ────────────────────────────────────

export interface MigrationProbe {
  file: string
  /** Ce que la migration apporte, en clair */
  what: string
  table: string
  column: string
}

/** Migrations récentes à vérifier : une table ou une colonne qu'elles créent. */
export const MIGRATION_PROBES: MigrationProbe[] = [
  { file: '20261229_260_refontes_espace.sql', what: 'Annonces Airbnb : journal daté du client', table: 'refontes', column: 'corrections' },
  { file: '20261229_259_refontes_telephone.sql', what: 'Annonces Airbnb : téléphone facultatif du client', table: 'refontes_clients', column: 'telephone' },
  { file: '20261229_258_refontes_suivi.sql', what: 'Annonces Airbnb : suivi du client et parrainage', table: 'refontes_clients', column: 'suivi' },
  { file: '20261229_257_refontes_invitation.sql', what: 'Annonces Airbnb : date du message d’invitation', table: 'refontes', column: 'invitation_at' },
  { file: '20261229_256_vitesse_reelle.sql', what: 'État de santé : vitesse réelle du site', table: 'site_visits', column: 'lcp_ms' },
  { file: '20261228_255_refontes.sql', what: 'Refonte d’annonce : commandes, photos et relecture', table: 'refontes', column: 'jeton' },
  { file: '20261228_254_notifications_reglages.sql', what: 'Notifications : réglages du téléphone, envois automatiques et relances', table: 'notification_reglages', column: 'auto_arrivee' },
  { file: '20261227_251_factures_auto.sql', what: 'Ventes : factures relevées dans Gmail et converties en euros', table: 'admin_factures_mails', column: 'message_id' },
  { file: '20261227_250_admin_conseils.sql', what: 'Trafic & SEO : « C’est fait » sur les conseils', table: 'admin_conseils', column: 'regle_semaine' },
  { file: '20261227_249_admin_compta.sql', what: 'Ventes : factures et versements de la comptabilité', table: 'admin_pieces', column: 'chemin' },
  { file: '20261227_248_admin_suivi_personnes.sql', what: 'Hôtes, Pros et Investisseurs : « C’est réglé » retire la personne de la liste pendant 14 jours', table: 'admin_suivi_personnes', column: 'regle_le' },
  { file: '20261226_247_qg_suivi_couts.sql', what: 'QG : relances du jour 5, rangement au jour 14, et coûts de la page Ventes', table: 'admin_couts', column: 'conseil' },
  { file: '20261225_245_espace_investisseur.sql', what: 'Espace investisseur : situation de la personne et biens étudiés', table: 'investor_situation', column: 'vu_le' },
  { file: '20261225_246_trouver_voyageurs.sql', what: 'Trouver des voyageurs : publications notées, réglages et « Comment t’a-t-il trouvé ? »', table: 'visibilite_actions', column: 'type' },
  { file: '20261225_243_devis_factures.sql', what: 'Facturation des pros : devis acceptés notés « C’est facturé »', table: 'pro_documents', column: 'facture_at' },
  { file: '20261225_240_finances_factures.sql', what: 'Mes finances : photo des factures, capital du crédit et réglages', table: 'finances_reglages', column: 'reglages' },
  { file: '20261225_241_logement_conciergerie.sql', what: 'Logement géré en conciergerie, dit par l\'hôte', table: 'logements', column: 'gere_conciergerie' },
  { file: '20261224_239_actualites_detail.sql', what: 'Journal de l’hôte : page détaillée d’une nouvelle, étapes et dates cochées', table: 'journal_coches', column: 'cle' },
  { file: '20261224_238_social_portee.sql', what: 'Portée, enregistrements et partages des publications', table: 'social_post_targets', column: 'reach_count' },
  { file: '20261224_237_lien_menage_separe.sql', what: 'Lien de l’équipe de ménage séparé de l’export du calendrier (noms des voyageurs protégés)', table: 'profiles', column: 'menage_token' },
  { file: '20261224_236_actualites_journal.sql', what: 'Journal de l’hôte : « Ce que tu fais », ville, feuilletons et dates à retenir', table: 'actualites', column: 'action' },
  { file: '20261224_235_pinterest_stats.sql', what: 'Statistiques Pinterest (vues, enregistrements et clics de chaque épingle)', table: 'pinterest_pins', column: 'pin_id' },
  { file: '20261223_233_voyageurs_a_regler.sql', what: 'Mes voyageurs : « C’est fait » et « Je ne peux pas vérifier » dans « À régler », fiche complète (bilan, rappel, fiches réunies)', table: 'voyageurs', column: 'suivi' },
  { file: '20261224_234_message_textes.sql', what: 'Mes messages : textes réécrits par l’hôte et messages ajoutés', table: 'message_textes', column: 'cle' },
  { file: '20261223_232_clients_recontactes.sql', what: 'Mes clients : date du dernier message envoyé', table: 'pro_clients', column: 'recontacte_at' },
  { file: '20261223_231_menages_notes_main.sql', what: 'Mes ménages : ménages notés à la main par l’équipe', table: 'menage_manuels', column: 'id' },
  { file: '20261222_229_prospection_proposition_ecrite.sql', what: 'Prospection : réponses écrites d’après tout l’échange', table: 'outreach_contacts', column: 'proposition' },
  { file: '20261222_228_admin_mails_alertes.sql', what: 'Admin Mails : alertes sur le téléphone et recopie des réponses Gmail', table: 'admin_mail_etat', column: 'gmail_ok_at' },
  { file: '20261222_227_prospection_journal_echanges.sql', what: 'Prospection : journal des échanges avec les pros (statistiques de réponse et de relance)', table: 'outreach_echanges', column: 'sens' },
  { file: '20261222_221_prospection_reponses_liens.sql', what: 'Prospection : texte des réponses des pros et liste des sites pour les liens (backlinks)', table: 'backlink_cibles', column: 'statut' },
  { file: '20261222_223_reponses_de_jason_liens_auto.sql', what: 'Prospection : qui a écrit en dernier (réponses de Jason) et liens vers guidhote.fr en automatique', table: 'backlink_cibles', column: 'email_cherche_le' },
  { file: '20261221_219_social_comments_linkedin.sql', what: 'Commentaires LinkedIn de la page Guidhôte (pas de colonne nouvelle : vérifier qu’un commentaire LinkedIn s’enregistre)', table: 'social_comments', column: 'platform' },
  { file: '20261222_220_social_threads.sql', what: 'Compte et réponses Threads (pas de colonne nouvelle : vérifier que le compte Threads s’enregistre)', table: 'social_accounts', column: 'platform' },
  { file: '20261222_221_social_target_options.sql', what: 'Lien en premier commentaire, sujet et sondage Threads', table: 'social_post_targets', column: 'options' },
  { file: '20261222_222_social_youtube.sql', what: 'Chaîne YouTube (pas de colonne nouvelle : vérifier que la chaîne s’enregistre)', table: 'social_accounts', column: 'platform' },
  { file: '20261222_225_social_view_count.sql', what: 'Vues des Shorts YouTube (clé d’API publique)', table: 'social_post_targets', column: 'view_count' },
  { file: '20261218_218_photo_obligatoire.sql', what: 'Fiche complète : une photo obligatoire, le logo seul ne suffit plus (pas de colonne nouvelle, vérifier une fiche avec logo sans photo)', table: 'photographers', column: 'fiche_complete' },
  { file: '20261214_217_fiches_expiration.sql', what: 'Fiches non revendiquées : retrait automatique 14 jours après le premier e-mail', table: 'pros_non_revendiques', column: 'expire_le' },
  { file: '20261214_215_pros_non_revendiques.sql', what: 'Fiches non revendiquées : pros listés sur les pages de ville, revendication et retrait', table: 'pros_non_revendiques', column: 'claim_token' },
  { file: '20261209_212_relance_fiche.sql', what: 'Admin Pros : date du dernier rappel « fiche incomplète »', table: 'cleaners', column: 'relance_fiche_at' },
  { file: '20261208_211_messages_a_envoyer.sql', what: 'Messages à envoyer : séquence par moment et messages marqués envoyés', table: 'message_sends', column: 'reservation_key' },
  { file: '20261206_209_relance_avis_parrainage.sql', what: 'Relance des hôtes à 48 h, avis vérifiés des pros, parrainage entre pros', table: 'avis_pros', column: 'pro_id' },
  { file: '20261206_208_vues_publiques_offre.sql', what: 'Annuaire : fiches incomplètes masquées, fiches gratuites sans téléphone ni site', table: 'public_cleaners_view', column: 'payant' },
  { file: '20261206_206_demandes_verrouillees.sql', what: 'Pros gratuits : aperçus verrouillés des demandes, coordonnées gardées par le serveur', table: 'demandes_hotes', column: 'apercus_to' },
  { file: '20261206_205_offre_gratuite_pros.sql', what: 'Offre des pros : formule Gratuite, demande offerte, SIRET et téléphone vérifiés, fiche complète', table: 'cleaners', column: 'fiche_complete' },
  { file: '20261205_202_copie_comptee_une_fois.sql', what: 'Modèles : une copie comptée une seule fois par compte et par modèle', table: 'template_copies', column: 'template_id' },
  { file: '20261120_196_suivi_emails.sql', what: 'Suivi des e-mails de la plateforme (remise, rejets, clics) : Prospection > E-mails de la plateforme', table: 'email_events', column: 'categorie' },
  { file: '20261115_191_analyses_outil.sql', what: 'Audit express public de la fiche Google : suivi par outil dans l’admin', table: 'annonce_analyses', column: 'outil' },
  { file: '20261115_190_analyses_annonce_lien.sql', what: 'Analyses d’annonce : lien de l’annonce et sous-notes dans la carte de l’admin', table: 'annonce_analyses', column: 'annonce_id' },
  { file: '20261115_189_analyses_annonce.sql', what: 'Compteur des analyses d’annonce Airbnb (page Visibilité de l’admin)', table: 'annonce_analyses', column: 'score' },
  { file: '20261115_187_paypal_bailleur.sql', what: 'Lien PayPal.me du bailleur : bouton « Payer avec PayPal » sur le contrat signé', table: 'profiles', column: 'paypal_me' },
  { file: '20261110_181_cgv_bailleur.sql', what: 'Conditions générales de vente du bailleur jointes aux contrats (Mon compte)', table: 'profiles', column: 'cgv' },
  { file: '20261107_180_groupes_pros.sql', what: 'Groupes Facebook par public (hôtes, photographes, ménage, dépannage, recrutement) : page Trouver des clients des pros', table: 'community_groups', column: 'audiences' },
  { file: '20261104_178_montee_en_charge.sql', what: 'Reconstructions du site regroupées et calendriers synchronisés toutes les heures', table: 'site_rebuild_state', column: 'requested_at' },
  { file: '20261103_177_photos_retirees.sql', what: 'Photo retirée d’une fiche pro gardée un jour (plus de photo cassée sur la fiche publique)', table: 'photographers', column: 'portfolio_retired' },
  { file: '20261102_176_charges_recurrentes.sql', what: 'Charges récurrentes (assurance, crédit, abonnements) dans Mes finances', table: 'revenus_charges', column: 'frequence' },
  { file: '20261031_170_depannage_pros.sql', what: 'Annuaire Dépannage et maintenance (fiches et demandes reçues)', table: 'depannage_pros', column: 'specialites' },
  { file: '20261029_168_demandes_groupe.sql', what: 'Demandes d’hôtes en plusieurs villes (liées entre elles)', table: 'demandes_hotes', column: 'groupe' },
  { file: '20261027_167_fiche_brouillon.sql', what: 'Brouillon de Ma fiche des pros (enregistré seul, mis en ligne d’un geste)', table: 'cleaners', column: 'fiche_draft' },
  { file: '20261026_165_suggestions_traitees.sql', what: 'Suggestions des membres marquées traitées', table: 'suggestions', column: 'treated_at' },
  { file: '20261026_164_contacts_telephone.sql', what: 'Téléphone facultatif dans les demandes de devis des fiches', table: 'photographer_contacts', column: 'contact_phone' },
  { file: '20261026_163_masquer_annonces_formations.sql', what: 'Comptes qui ne reçoivent pas l’annonce des nouvelles formations', table: 'profiles', column: 'masquer_annonces_formations' },
  { file: '20261024_160_social_stories.sql', what: 'Réseaux sociaux : story publiée avec chaque post', table: 'social_post_targets', column: 'media_override' },
  { file: '20261024_155_social_commentaires.sql', what: 'Réseaux sociaux : commentaires relevés et réponses de la routine', table: 'social_comments', column: 'reply_status' },
  { file: '20261024_154_hotels_clienteles.sql', what: 'Hôtels, conciergeries, gîtes : type d’hébergement des demandes et clientèles des pros', table: 'photographers', column: 'clienteles' },
  { file: '20261024_153_telephone_visible.sql', what: 'Téléphone affiché sur la fiche des pros, à leur choix', table: 'photographers', column: 'telephone_public' },
  { file: '20261023_147_actualites_vues_par_espace.sql', what: 'Actualités : point « du neuf » propre à chaque espace pro', table: 'profiles', column: 'last_seen_actualites_menage_at' },
  { file: '20261031_175_actualites_vues_depannage.sql', what: 'Actualités : point « du neuf » de l’espace dépannage', table: 'profiles', column: 'last_seen_actualites_depannage_at' },
  { file: '20261013_134_idees_pour_tous.sql', what: 'Idées & feuille de route ouvertes à tous (espace, réponse de Jason)', table: 'roadmap_items', column: 'espace' },
  { file: '20261014_135_prospection_montee_en_charge.sql', what: 'Prospection : montée en charge automatique du plafond d\'envoi', table: 'outreach_settings', column: 'warmup_enabled' },
  { file: '20261017_137_actualites_public.sql', what: 'Actualités : public (hôtes, photographes, ménage)', table: 'actualites', column: 'audience' },
  { file: '20261017_138_demandes_villes.sql', what: 'Demandes de page de ville (compteur)', table: 'city_requests', column: 'ville_key' },
  { file: '20261018_139_demandes_suivi_hote.sql', what: 'Suivi des demandes par l’hôte (lien secret)', table: 'demandes_hotes', column: 'suivi_token' },
  { file: '20261017_136_photographes_videastes.sql', what: 'Annuaire : photographes et vidéastes (métier, options, lien vidéo)', table: 'photographers', column: 'video_url' },
  { file: '20261012_133_demandes_suivi_admin.sql', what: 'suivi des demandes d’hôtes dans le QG (vue, note, traitée)', table: 'demandes_hotes', column: 'admin_note' },
  { file: '20261012_132_demandes_hotes.sql', what: 'demande inversée : besoins des hôtes envoyés aux pros', table: 'demandes_hotes', column: 'ville' },
  { file: '20261012_131_fiches_pros_vitrine.sql', what: 'photos, formules, villes et étapes des fiches pros (et mesure du stockage)', table: 'cleaners', column: 'formules' },
  { file: '20261012_130_group_replies.sql', what: 'onglet Groupes de Provenance (messages préparés)', table: 'group_replies', column: 'code' },
  { file: '20261011_128_newsletter_suivi.sql', what: 'choix newsletter gardé sur le compte et contenu des lettres envoyées', table: 'profiles', column: 'newsletter_opt_in' },
  { file: '20261011_129_last_seen.sql', what: 'dernière visite des membres (Membres de l’admin)', table: 'profiles', column: 'last_seen_at' },
  { file: '20261011_127_newsletter_issues.sql', what: 'newsletter mensuelle automatique (une lettre par mois au plus)', table: 'newsletter_issues', column: 'month' },
  { file: '20261010_126_provenance.sql', what: "provenance des inscriptions et liens suivis (groupes Facebook)", table: 'tracked_links', column: 'code' },
  { file: '20261005_123_visibilite.sql', what: 'statistiques des fiches (pays, écran, temps passé, clics par jour)', table: 'pro_fiche_clicks_daily', column: 'clicks' },
  { file: '20261006_124_google_places_usage.sql', what: "compteur Google Places (aucun appel Google sans lui, pour rester dans la part gratuite)", table: 'google_places_usage', column: 'count' },
  { file: '20261007_125_pro_reseaux.sql', what: 'réseaux sociaux et fiche Google des pros', table: 'photographers', column: 'reseaux' },
  { file: '20261004_122_pro_devis.sql', what: 'devis des photographes et équipes de ménage', table: 'pro_documents', column: 'id' },
  { file: '20261001_121', what: 'modèles de messages en anglais et portugais', table: 'user_template_customizations', column: 'content_en' },
  { file: '20260930_119', what: 'notifications sur le téléphone', table: 'push_subscriptions', column: 'id' },
  { file: '20260929_118', what: 'contrat détaillé (état descriptif, clauses)', table: 'contracts', column: 'details' },
  { file: '20260929_117', what: 'taux d\'ouverture de la prospection', table: 'outreach_open_stats', column: 'sequence_id' },
  { file: '20260929_116', what: 'étiquettes et rappels de la prospection', table: 'outreach_contacts', column: 'tags' },
  { file: '20260929_115', what: 'prospection par e-mail', table: 'outreach_contacts', column: 'id' },
  { file: '20260928_113', what: 'signalements avec e-mail et téléphone', table: 'reported_guests', column: 'extra_identifiers' },
  { file: '20260928_112', what: 'objectif par logement', table: 'logements', column: 'objectif_ca_annuel' },
  { file: '20260927_107', what: 'état des synchros iCal', table: 'ical_feeds', column: 'consecutive_failures' },
]

/** Codes renvoyés par Supabase quand une table ou une colonne n'existe pas. */
export function isMissingRelation(code: string | null | undefined): boolean {
  return code === '42P01' || code === '42703' || code === 'PGRST204' || code === 'PGRST205'
}

// ── Tâches automatiques (workflows GitHub) ───────────────────────────────

export interface WorkflowRun {
  path: string
  status: string
  conclusion: string | null
  createdAt: string
}

export interface WatchedWorkflow {
  path: string
  label: string
  /** Au-delà, la tâche est considérée comme arrêtée */
  maxAgeHours: number
}

export const WATCHED_WORKFLOWS: WatchedWorkflow[] = [
  { path: '.github/workflows/sauvegarde.yml', label: 'Sauvegarde de la base', maxAgeHours: 30 },
  { path: '.github/workflows/check-indexation.yml', label: 'Indexation Google', maxAgeHours: 30 },
  { path: '.github/workflows/process-actualites.yml', label: 'Publication des actualités', maxAgeHours: 50 },
  { path: '.github/workflows/guidhote-mise-en-ligne.yml', label: 'Mise en ligne sur le serveur', maxAgeHours: 30 },
  { path: '.github/workflows/serveur-surveillance.yml', label: 'Surveillance du serveur', maxAgeHours: 30 },
]

export function workflowHealth(w: WatchedWorkflow, runs: WorkflowRun[], now: Date): HealthItem {
  const mine = runs.filter(r => r.path === w.path).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  // Un passage annulé (remplacé par un envoi plus récent, 22/12/2026 : la mise
  // en ligne annulée par le push suivant s'affichait « en échec ») ou sauté
  // ne dit rien de l'état : on regarde le dernier vraiment terminé.
  const last = mine.find(r => r.status === 'completed' && r.conclusion !== 'cancelled' && r.conclusion !== 'skipped')
  if (!last) return { label: w.label, detail: 'aucun passage récent', level: 'warn' }
  const ageH = (now.getTime() - new Date(last.createdAt).getTime()) / 3_600_000
  const when = ageH < 1 ? 'il y a moins d\'une heure' : ageH < 48 ? `il y a ${Math.round(ageH)} h` : `il y a ${Math.round(ageH / 24)} jours`
  if (last.conclusion !== 'success') return { label: w.label, detail: `dernier passage en échec (${when})`, level: 'alert' }
  if (ageH > w.maxAgeHours) return { label: w.label, detail: `pas de passage depuis ${when.replace('il y a ', '')}`, level: 'warn' }
  return { label: w.label, detail: `réussi ${when}`, level: 'ok' }
}

/** Premier passage de la prospection sur le serveur (deploy/guidhote/crontab.txt), en UTC, du lundi au vendredi */
const PROSPECTION_PASSAGE = { h: 7, min: 15 }

/**
 * Envois de la prospection (28/12/2026) : lancés par le serveur, plus par GitHub, dont les
 * passages programmés arrivaient des heures en retard et déclenchaient de fausses alertes le
 * lundi. On compare le dernier vrai passage au dernier attendu, avec une heure de marge.
 */
export function prospectionHealth(s: { lastRunAt: string | null; envoyesJour: number; pause: boolean }, now: Date): HealthItem {
  const label = 'Envois de la prospection'
  if (s.pause) return { label, detail: 'en pause (réglage de la page Prospection)', level: 'ok' }
  const attendu = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), PROSPECTION_PASSAGE.h, PROSPECTION_PASSAGE.min))
  while (now.getTime() - attendu.getTime() < 3_600_000 || attendu.getUTCDay() === 0 || attendu.getUTCDay() === 6) attendu.setUTCDate(attendu.getUTCDate() - 1)
  const jour = (d: Date) => d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Paris' })
  if (!s.lastRunAt || new Date(s.lastRunAt) < attendu) return { label, detail: `le passage du ${jour(attendu)} n'a pas eu lieu`, level: 'warn' }
  const envoyes = s.envoyesJour ? `, ${s.envoyesJour} e-mail${s.envoyesJour > 1 ? 's' : ''} parti${s.envoyesJour > 1 ? 's' : ''} aujourd'hui` : ''
  return { label, detail: `dernier passage le ${jour(new Date(s.lastRunAt))}${envoyes}`, level: 'ok' }
}

// ── Configuration (variables d'environnement) ────────────────────────────

export interface EnvRequirement {
  keys: string[]
  /** Autre jeu de clés qui remplit la même fonction (serveur OVH au lieu de Vercel) */
  alt?: string[]
  label: string
  /** Sans elle, une fonction importante est coupée */
  critical: boolean
}

export const ENV_REQUIREMENTS: EnvRequirement[] = [
  { keys: ['RESEND_API_KEY'], label: 'E-mails de l\'app (Resend)', critical: true },
  { keys: ['STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET'], label: 'Stripe (abonnements)', critical: true },
  { keys: ['STRIPE_CONNECT_WEBHOOK_SECRET'], label: 'Stripe (paiements des hôtes, webhook Comptes connectés)', critical: true },
  { keys: ['VAPID_PRIVATE_KEY'], label: 'Notifications sur le téléphone', critical: false },
  { keys: ['OUTREACH_SMTP_HOST', 'OUTREACH_SMTP_USER', 'OUTREACH_SMTP_PASS'], label: 'Boîte de prospection', critical: false },
  { keys: ['GOOGLE_PLACES_API_KEY'], label: 'Audit express Google (Places API)', critical: false },
  { keys: ['VERCEL_DEPLOY_HOOK_URL'], alt: ['SITE_REBUILD_WORKFLOW', 'GITHUB_DISPATCH_TOKEN'], label: 'Mise en ligne des fiches pros', critical: true },
  { keys: ['AFFILAE_API_KEY'], label: 'Ventes Affilae', critical: false },
  { keys: ['PARTNERSTACK_API_KEY'], label: 'Ventes Brevo (PartnerStack)', critical: false },
]

export function envHealth(env: Record<string, string | undefined>): HealthItem[] {
  return ENV_REQUIREMENTS.map(r => {
    const altOk = !!r.alt && r.alt.every(k => !!env[k])
    const missing = altOk ? [] : r.keys.filter(k => !env[k])
    // Upstash : deux jeux de noms possibles, traité à part.
    if (missing.length === 0) return { label: r.label, detail: 'configurée', level: 'ok' as const }
    return {
      label: r.label,
      detail: `manque ${missing.join(', ')}`,
      level: r.critical ? 'alert' as const : 'warn' as const,
    }
  })
}

// ── Place des photos (Supabase Pro depuis le 07/12/2026) ──────────────────────────────────────────
// Demande de Jason (12/10/2026) : « ne pas dépasser les versions gratuites ».
// Stockage : place prise par bucket (storage_usage, migration 131) face au
// 750 Mo que l'app s'autorise. Sortie : estimation des photos des fiches (vues du mois ×
// vignettes), la seule grosse source de sortie que l'on maîtrise.

const MB = 1024 ** 2

export function freeQuotaCheck(rows: StorageUsageRow[] | null, monthViews: number | null): HealthCheck {
  const items: HealthItem[] = []
  let level: HealthLevel = 'ok'
  let summary = ''
  if (!rows) {
    level = 'unknown'
    summary = 'Mesure du stockage indisponible (migration 131 absente) : les envois de photos des fiches sont bloqués par sécurité.'
  } else {
    // Factures des hôtes : comptées dans les 100 Go de Supabase Pro, pas ici (ligne à part)
    const total = rows.filter(r => r.bucket_id !== 'factures').reduce((n, r) => n + r.bytes, 0)
    level = total > STORAGE_STOP_TOTAL_BYTES ? 'alert' : total > STORAGE_STOP_TOTAL_BYTES * 0.8 ? 'warn' : 'ok'
    summary = `Stockage : ${Math.round(total / MB)} Mo de photos et de fichiers (les nouvelles photos sont refusées à partir de ${Math.round(STORAGE_STOP_TOTAL_BYTES / MB)} Mo)`
    for (const r of [...rows].sort((a, b) => b.bytes - a.bytes)) {
      items.push({ label: r.bucket_id, detail: `${Math.round(r.bytes / MB * 10) / 10} Mo${r.objects ? ` · ${r.objects} fichiers` : ''}` })
    }
    const portfolio = rows.find(r => r.bucket_id === PORTFOLIO_BUCKET)?.bytes ?? 0
    if (portfolio > PORTFOLIO_STOP_BYTES * 0.8) level = worst([level, portfolio > PORTFOLIO_STOP_BYTES ? 'alert' : 'warn'])
  }
  if (monthViews !== null) {
    const est = photoEgressEstimate(monthViews, PHOTOS_MAX)
    const egLevel: HealthLevel = est > PHOTO_EGRESS_BUDGET_BYTES ? 'warn' : 'ok'
    items.unshift({
      label: 'Sortie des photos des fiches (estimation du mois)',
      detail: `${Math.round(est / MB)} Mo sur ${Math.round(PHOTO_EGRESS_BUDGET_BYTES / MB)} Mo prévus (${monthViews} vues de fiches)${egLevel === 'warn' ? ' : les fiches n’affichent plus que la photo principale' : ''}`,
      level: egLevel,
    })
    level = worst([level, egLevel])
  }
  return {
    key: 'quotas',
    title: 'Place des photos',
    level,
    summary,
    items,
    advice: level === 'alert' || level === 'warn'
      ? 'Les nouvelles photos de fiches sont refusées au-delà de 750 Mo en tout (350 Mo pour les fiches). Pour faire de la place : supprimer d’anciennes photos (tâche « Stockage » dans GitHub), ou relever cette limite (Supabase Pro a encore de la place).'
      : undefined,
    action: { href: 'https://supabase.com/dashboard/project/_/settings/billing/usage', label: 'Voir l’usage dans Supabase', external: true },
  }
}

// ── Serveur (VPS OVH) ────────────────────────────────────────────────────
// 13/12/2026 : l'app quitte Vercel pour un serveur de 4 Go de mémoire et
// 40 Go de disque. La mémoire « disponible » compte le cache du système
// (libérable à tout moment) : c'est elle qu'il faut regarder, pas la
// mémoire « utilisée » que montre le graphique d'OVH.

export interface ServerStats {
  memTotal: number
  memAvailable: number
  diskTotal: number
  diskFree: number
  load1: number
  cpus: number
  uptimeSec: number
  /** Jours avant la fin du certificat HTTPS, null si non mesuré */
  certDays: number | null
  version?: string
}

const GB = 1024 ** 3
const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 100) : 0)

export function serverHealthCheck(s: ServerStats): HealthCheck {
  const items: HealthItem[] = []
  const memFreePct = pct(s.memAvailable, s.memTotal)
  items.push({
    label: 'Mémoire disponible',
    detail: `${memFreePct} % (${(s.memAvailable / GB).toFixed(1)} Go sur ${(s.memTotal / GB).toFixed(1)} Go)`,
    level: memFreePct < 10 ? 'alert' : memFreePct < 20 ? 'warn' : 'ok',
  })
  const diskUsedPct = 100 - pct(s.diskFree, s.diskTotal)
  items.push({
    label: 'Disque utilisé',
    detail: `${diskUsedPct} % (${(s.diskFree / GB).toFixed(0)} Go libres)`,
    level: diskUsedPct > 90 ? 'alert' : diskUsedPct > 80 ? 'warn' : 'ok',
  })
  const loadPct = pct(s.load1, Math.max(1, s.cpus))
  items.push({
    label: 'Charge du processeur',
    detail: `${loadPct} % sur ${s.cpus} cœurs`,
    level: loadPct > 150 ? 'alert' : loadPct > 90 ? 'warn' : 'ok',
  })
  if (s.certDays !== null) {
    items.push({
      label: 'Certificat HTTPS',
      detail: s.certDays < 0 ? 'expiré' : `valable encore ${s.certDays} jours (renouvelé tout seul)`,
      level: s.certDays < 7 ? 'alert' : s.certDays < 20 ? 'warn' : 'ok',
    })
  }
  const days = Math.floor(s.uptimeSec / 86400)
  items.push({ label: 'Serveur allumé depuis', detail: days >= 1 ? `${days} jour${days > 1 ? 's' : ''}` : `${Math.max(1, Math.round(s.uptimeSec / 3600))} h`, level: 'ok' })
  if (s.version) items.push({ label: 'Version en ligne', detail: s.version, level: 'ok' })
  const level = worst(items.map(i => i.level ?? 'ok'))
  return {
    key: 'serveur',
    title: 'Serveur',
    level,
    place: { memoire: 100 - memFreePct, disque: diskUsedPct },
    summary: level === 'ok'
      ? `Mémoire et disque à l'aise (${memFreePct} % de mémoire disponible, disque à ${diskUsedPct} %)`
      : 'Le serveur arrive à une limite',
    items,
    advice: level !== 'ok' ? 'Le relevé quotidien « Serveur : surveillance » dans GitHub Actions détaille la mémoire de chaque partie.' : undefined,
    action: { href: 'https://github.com/jasonmarinhopro-create/jasonmarinho-site/actions/workflows/serveur-surveillance.yml', label: 'Voir la surveillance', external: true },
  }
}

/** Lit MemTotal et MemAvailable (en octets) dans le texte de /proc/meminfo */
export function parseMeminfo(txt: string): { total: number; available: number } | null {
  const get = (k: string) => { const m = txt.match(new RegExp(`^${k}:\\s+(\\d+) kB`, 'm')); return m ? Number(m[1]) * 1024 : null }
  const total = get('MemTotal'); const available = get('MemAvailable')
  return total && available !== null ? { total, available } : null
}

/** Clé de chiffrement des jetons sociaux : 32 octets en base64 */
export function encryptionKeyValid(b64: string | undefined): boolean {
  if (!b64) return false
  try { return Buffer.from(b64, 'base64').length === 32 } catch { return false }
}

// ── Lecture en clair (26/12/2026, maquette validée par Jason) ────────────

export interface NuitSauvegarde { jour: string; etat: 'ok' | 'echec' | 'attente' | 'rien' }

/** Les 7 derniers jours (heure de Paris) : une copie réussie dans la journée suffit ; pas encore passée aujourd'hui = en attente */
export function nuitsSauvegarde(runs: WorkflowRun[], now: Date): NuitSauvegarde[] {
  const cle = (d: Date) => d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' })
  return [6, 5, 4, 3, 2, 1, 0].map(i => {
    const d = new Date(now.getTime() - i * 86_400_000)
    const mine = runs.filter(r => cle(new Date(r.createdAt)) === cle(d))
    const etat = mine.some(r => r.conclusion === 'success') ? 'ok'
      : mine.some(r => r.status === 'completed' && r.conclusion !== 'cancelled' && r.conclusion !== 'skipped') ? 'echec'
        : i === 0 ? 'attente' : 'rien'
    return { jour: d.toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', weekday: 'short' }).replace('.', ''), etat }
  })
}

export interface QuestionSante { question: string; reponse: string; level: HealthLevel; details: Array<{ label: string; detail: string; level: HealthLevel }> }

const SAUVEGARDE = 'Sauvegarde de la base'
const QUESTIONS: Array<{ question: string; oui: string; cles: string[] }> = [
  { question: 'L’app est ouverte et rapide ?', oui: 'Oui, rien à signaler', cles: ['serveur', 'erreurs', 'pages-lentes', 'vitesse-site', 'config'] },
  { question: 'L’argent circule ?', oui: 'Oui, loyers et cautions dans les temps', cles: ['paiements', 'loyers', 'cautions', 'stripe'] },
  { question: 'Les e-mails et calendriers partent ?', oui: 'Oui, les tâches automatiques aussi', cles: ['emails', 'ical', 'taches'] },
  { question: 'Tes données sont à l’abri ?', oui: 'Oui, la dernière copie est bonne', cles: ['sauvegarde', 'migrations', 'quotas'] },
]

/** Les contrôles, rangés sous quatre questions simples. La sauvegarde compte pour les données, pas pour les autres tâches. */
export function quatreQuestions(checks: HealthCheck[]): QuestionSante[] {
  const taches = checks.find(c => c.key === 'taches')
  const copie = taches?.items.find(i => i.label === SAUVEGARDE)
  const vus: HealthCheck[] = checks.map(c => {
    if (c.key !== 'taches' || !copie) return c
    const items = c.items.filter(i => i !== copie)
    const level = worst(items.map(i => i.level ?? 'ok'))
    const ko = items.filter(i => (i.level ?? 'ok') !== 'ok')
    return { ...c, items, level, summary: ko.length ? ko.map(i => `${i.label} : ${i.detail}`).join(', ') : 'toutes passées' }
  })
  if (copie) vus.push({ key: 'sauvegarde', title: SAUVEGARDE, level: copie.level ?? 'ok', summary: copie.detail ?? '', items: [] })
  return QUESTIONS.map(q => {
    const mine = q.cles.map(k => vus.find(c => c.key === k)).filter((c): c is HealthCheck => !!c)
    const level = worst(mine.map(c => c.level))
    const pire = mine.find(c => c.level === level)
    return {
      question: q.question, level,
      reponse: !mine.length ? 'Pas mesuré ici' : level === 'ok' ? q.oui : level === 'unknown' ? `Je n’ai pas pu tout vérifier : ${pire!.title.toLowerCase()}` : `${level === 'alert' ? 'À régler' : 'Oui, mais à surveiller'} : ${pire!.title.toLowerCase()}`,
      details: mine.map(c => ({ label: c.title, detail: c.summary, level: c.level })),
    }
  }).filter(q => q.details.length)
}

export interface AFaireSante { titre: string; texte: string; level: 'alert' | 'warn'; action?: { href: string; label: string; external?: boolean } }

/** Ce qu'il y a à régler ou à surveiller, le plus grave d'abord, avec quoi faire et un seul bouton */
export function aFaireSante(checks: HealthCheck[]): AFaireSante[] {
  return checks.filter(c => c.level === 'alert' || c.level === 'warn').sort((a, b) => RANK[b.level] - RANK[a.level]).map(c => {
    const pire = c.items.find(i => i.level === c.level)
    const estCopie = c.key === 'taches' && pire?.label === SAUVEGARDE
    const externe = !!pire?.href?.startsWith('http')
    return {
      titre: estCopie ? SAUVEGARDE : c.title,
      level: c.level as 'alert' | 'warn',
      texte: estCopie
        ? 'La dernière copie de ta base n’est pas passée. Tes données ne sont pas touchées, mais relance la copie : ouvre la page, puis « Run workflow ».'
        : [`${c.title} : ${pire ? `${pire.label}${pire.detail ? `, ${pire.detail}` : ''}` : c.summary}.`.replace('..', '.'), c.advice].filter(Boolean).join(' '),
      action: estCopie ? { href: pire!.href!, label: 'Relancer la sauvegarde', external: true }
        : pire?.href ? { href: pire.href, label: externe ? 'Ouvrir dans GitHub' : pire.href.includes('/membres/') ? 'Voir l’hôte' : 'Voir', external: externe }
          : c.action,
    }
  })
}
