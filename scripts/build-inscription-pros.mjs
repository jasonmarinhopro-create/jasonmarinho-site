#!/usr/bin/env node
// Pages d'inscription des pros : /annuaires/photographes/inscription et
// /annuaires/menage/inscription.
//
// 13/10/2026 : bandeau vert avec le prix et les places Fondateur en direct,
// ce que la fiche apporte, FAQ (gardés tels quels, Jason : « j'aime bien le haut
// de la page »).
// 24/10/2026 (Jason : « le formulaire est obsolète, modernise-le comme la
// demande inversée ; une personne peut tout remplir en une fois et tout
// apparaît ; il y a plusieurs endroits pour mettre sa zone ») : parcours pas à
// pas comme /trouver-un-pro (une question par écran, réponses à toucher,
// brouillon, barre d'actions collée en bas, retour du téléphone géré), avec
// photos, formules et villes dès l'inscription, une seule étape pour la zone
// (ville + rayon + autres villes), téléphone avec « afficher sur ma fiche »,
// aperçu de la carte en direct, et après le paiement, arrivée connecté sur Ma
// fiche (app/apres-paiement).
// Les noms des champs envoyés sont ceux lus par api/photographer/signup.js et
// api/cleaner/signup.js. Photos : compressées dans le navigateur (mêmes tailles
// que l'app), envoyées une par une après la création de la fiche (action
// « photo », scripts/lib/pro-signup-extras.cjs), puis départ vers Stripe.
// 06/12/2026 (offre des pros, Jason) : choix Fondateur / Gratuit côte à côte au
// début du parcours, prénom, nom, téléphone et SIRET obligatoires pour les 3
// métiers, vérifiés en direct (action « verifier » : registre un SIRET = un
// compte, un téléphone = un compte, puis INSEE), et places Fondateur restantes
// écrites dans le HTML à la construction (rafraîchies ensuite par
// /api/annuaire-places). Gratuit : pas de paiement, arrivée connecté dans
// l'espace (lien loginUrl) ; Fondateur : paiement Stripe d'abord.
// Usage : node scripts/build-inscription-pros.mjs  (lancé aussi au build, scripts/build-site.sh,
// pour le nombre de places ; sans accès à la base, aucun nombre n'est écrit)

import { METIERS_VISUELS, OPTIONS_VISUELLES } from './lib/pro-visuel.mjs'
import { CLIENTELES } from './lib/pro-clienteles.mjs'
import { SPECIALITES_DEPANNAGE } from './lib/metiers.mjs'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function loadCities() {
  const src = fs.readFileSync(path.join(ROOT, 'footer.js'), 'utf8')
  const start = src.indexOf('var CITIES = [')
  if (start === -1) return []
  const open = src.indexOf('[', start)
  const end = src.indexOf('];', open)
  try { return new Function('return ' + src.slice(open, end + 1))() } catch { return [] }
}
const cities = loadCities().map(c => c.name).filter(Boolean).sort((a, b) => a.localeCompare(b, 'fr'))

// Places Fondateur restantes par métier, même règle que api/annuaire-places.js et
// jason-app/lib/pros/founder-seats.ts (20 par métier ; une inscription non payée
// garde sa place 7 jours). Erreur ou pas d'accès : null (aucun nombre affiché,
// jamais un nombre faux). Nouveaux essais sur 5xx ou réseau.
const FOUNDER_QUOTA = 20
async function compterFondateurs(table) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  const cutoff = new Date(Date.now() - 7 * 86400000).toISOString().replace(/\.\d{3}Z$/, 'Z')
  const q = `${url}/rest/v1/${table}?tier=eq.fondateur&or=(status.in.(active,approved_pending_payment),and(status.eq.pending_payment,created_at.gte.${cutoff}))&select=id`
  for (let essai = 0; essai < 3; essai++) {
    if (essai) await new Promise(r => setTimeout(r, 800 * essai))
    try {
      const res = await fetch(q, { headers: { apikey: key, Authorization: `Bearer ${key}`, Prefer: 'count=exact', Range: '0-0' }, cache: 'no-store', signal: AbortSignal.timeout(8000) })
      if (res.status >= 500) continue
      if (!res.ok) return null
      const total = parseInt((res.headers.get('content-range') || '').split('/')[1] || '', 10)
      return Number.isNaN(total) ? null : total
    } catch { /* réseau : nouvel essai */ }
  }
  return null
}
async function placesRestantes(table) {
  const n = await compterFondateurs(table)
  return n == null ? null : Math.max(0, FOUNDER_QUOTA - n)
}
function placesTexte(n) {
  if (n == null) return `${FOUNDER_QUOTA} places par métier, pas une de plus`
  if (n <= 0) return `Les ${FOUNDER_QUOTA} places sont prises`
  return `Il reste ${n} place${n > 1 ? 's' : ''} sur ${FOUNDER_QUOTA}`
}

// Icônes du parcours (écrites en entier pour le découpage des polices) :
// ph-camera ph-video-camera ph-film-strip ph-drone ph-cube ph-moon-stars ph-armchair
// ph-map-pin ph-plus ph-x ph-images ph-upload-simple ph-star ph-arrow-left ph-arrow-right
// ph-tag ph-user ph-phone ph-envelope-simple ph-lock-key ph-eye ph-eye-slash ph-pencil-simple
// ph-check ph-check-circle ph-lightbulb ph-shield-check ph-sparkle ph-users ph-users-three
// ph-user-circle ph-clock ph-calendar-check ph-broom ph-t-shirt ph-package ph-wrench ph-tree
// ph-trash ph-recycle ph-translate ph-identification-card ph-spinner ph-caret-left ph-caret-right
// ph-lightning ph-drop ph-thermometer ph-key ph-toolbox ph-frame-corners ph-washing-machine ph-car ph-siren

const PHOTO = {
  key: 'photographe',
  dir: 'photographes',
  title: 'Inscription photographe ou vidéaste Airbnb : ta fiche',
  desc: 'Crée ta fiche de photographe ou de vidéaste location courte durée : site vitrine sur Google, demandes d’hôtes en direct, statistiques. Sans commission.',
  metier: 'Photographe',
  eye: 'Annuaire · photographes et vidéastes location courte durée',
  h1: 'Tes photos et tes vidéos, vues par <em>les hôtes de ta ville</em>',
  lead: 'Ta fiche sert de site vitrine sur Google : tes photos, ta vidéo, tes formules, ta zone. Les hôtes te contactent directement et les demandes de ta zone arrivent chez toi. En ligne dès que ta fiche est complète, sans validation à attendre.',
  brd: ['/devenir-photographe-lcd', 'Photographes LCD'],
  apiPath: '/api/photographer/signup',
  placesKey: 'photographers',
  villePh: 'Lyon',
  exemple: '/annuaires/photographes/exemple-fiche',
  stats: '/devenir-photographe-lcd#exemple-stats',
  devenir: '/devenir-photographe-lcd',
  benefits: [
    ['ph-globe', 'Un site vitrine sur Google', 'Ta fiche est indexée, avec un lien direct (dofollow) vers ton site ou ton portfolio.'],
    ['ph-map-pin', 'Sur la page de ta ville', 'Les hôtes qui cherchent « photographe Airbnb » + ta ville tombent sur toi.'],
    ['ph-paper-plane-tilt', 'Les demandes viennent à toi', 'Quand un hôte de ta zone décrit son besoin, il arrive chez les 3 pros les plus proches.'],
    ['ph-play-circle', 'Ta vidéo en haut de ta fiche', 'Un lien YouTube ou Vimeo se lit sur ta fiche. Les hôtes filtrent par photographe, vidéaste ou drone.'],
    ['ph-chart-line-up', 'Tes statistiques', 'Visiteurs, clics, demandes et recherches Google, avec un bilan chaque mois.'],
    ['ph-file-text', 'Devis en ligne', 'Envoie un devis propre en 2 minutes, accepté en ligne par l’hôte.'],
  ],
  bioPh: 'Depuis quand tu photographies ou filmes des locations, ce que les hôtes aiment dans ton travail, comment se passe une séance. Quelques lignes suffisent.',
  faq: [
    ['Y a-t-il une validation de mon profil ?', 'Non. Ta fiche est en ligne dès qu’elle est complète (au moins une photo et une présentation), avec tout ce que tu as rempli. Seul ton SIRET est vérifié auprès de l’INSEE, en direct pendant l’inscription.'],
    ['Fondateur ou Gratuit : quelle différence ?', 'Fondateur (39,98 € TTC par an, à vie, 20 places par métier) : toutes les demandes de ta zone, ton téléphone, ton site et le bouton Contacter sur ta fiche. Gratuit : ta fiche dans l’annuaire et ta première demande offerte, coordonnées comprises ; ensuite un aperçu des demandes, à débloquer pour 79,98 € TTC par an.'],
    ['Je suis vidéaste, pas photographe : c’est pour moi ?', 'Oui. Choisis « Vidéaste » ou « Photographe et vidéaste » : les hôtes filtrent l’annuaire selon ce qu’ils cherchent, et ta vidéo se lit en haut de ta fiche.'],
    ['Combien de photos faut-il ?', 'Une au moins pour créer ta fiche, c’est elle qui apparaît dans l’annuaire. Tu en ajoutes d’autres quand tu veux depuis ton espace, dans Ma fiche.'],
    ['Prenez-vous une commission sur mes séances ?', 'Non, jamais. Les hôtes te contactent directement et le devis, la séance et le paiement se règlent entre vous.'],
    ['Comment arrêter ?', 'Ton abonnement est annuel et se résilie à tout moment depuis ton espace, sans frais.'],
  ],
}

const MENAGE = {
  key: 'menage',
  dir: 'menage',
  title: 'Inscription ménage Airbnb : crée ta fiche pro',
  desc: 'Crée la fiche de ton équipe de ménage LCD : site vitrine sur Google, demandes d’hôtes en direct, planning de tes clients. Sans commission.',
  metier: 'Équipe de ménage',
  h1: 'Trouve des hôtes <em>près de chez toi</em>',
  lead: 'Ta fiche sert de site vitrine sur Google : tes prestations, tes prix, ta zone. Les hôtes te contactent directement, les demandes de ta zone arrivent chez toi et tu retrouves le planning de tes clients au même endroit.',
  brd: ['/devenir-prestataire-menage-lcd', 'Ménage LCD'],
  apiPath: '/api/cleaner/signup',
  placesKey: 'cleaners',
  villePh: 'Marseille',
  exemple: '/annuaires/menage/exemple-fiche',
  stats: '/devenir-prestataire-menage-lcd#exemple-stats',
  devenir: '/devenir-prestataire-menage-lcd',
  benefits: [
    ['ph-globe', 'Un site vitrine sur Google', 'Ta fiche est indexée, avec un lien direct (dofollow) vers ton site.'],
    ['ph-map-pin', 'Sur la page de ta ville', 'Les hôtes qui cherchent « ménage Airbnb » + ta ville tombent sur toi.'],
    ['ph-paper-plane-tilt', 'Les demandes viennent à toi', 'Quand un hôte de ta zone décrit son besoin, il arrive chez les 3 équipes les plus proches.'],
    ['ph-calendar-check', 'Le planning de tes clients', 'Les ménages calculés depuis leurs réservations Airbnb et Booking, avec photos de fin de ménage.'],
    ['ph-chart-line-up', 'Tes statistiques', 'Visiteurs, clics, demandes et recherches Google, avec un bilan chaque mois.'],
  ],
  bioPh: 'Depuis quand vous entretenez des locations, comment vous travaillez (linge, check-list, photos de fin de ménage), ce que les hôtes apprécient. Quelques lignes suffisent.',
  faq: [
    ['Y a-t-il une validation de mon profil ?', 'Non. Ta fiche est en ligne dès qu’elle est complète (au moins une photo et une présentation), avec tout ce que tu as rempli. Seul ton SIRET est vérifié auprès de l’INSEE, en direct pendant l’inscription.'],
    ['Fondateur ou Gratuit : quelle différence ?', 'Fondateur (39,98 € TTC par an, à vie, 20 places par métier) : toutes les demandes de ta zone, ton téléphone, ton site et le bouton Contacter sur ta fiche. Gratuit : ta fiche dans l’annuaire et ta première demande offerte, coordonnées comprises ; ensuite un aperçu des demandes, à débloquer pour 79,98 € TTC par an.'],
    ['Comment marche le planning de mes clients ?', 'L’hôte te partage un lien depuis son app : tes ménages s’affichent tout seuls d’après ses réservations, et tu les marques faits avec des photos.'],
    ['Prenez-vous une commission sur mes ménages ?', 'Non, jamais. Les hôtes te contactent directement et le devis, les ménages et le paiement se règlent entre vous.'],
    ['Comment arrêter ?', 'Ton abonnement est annuel et se résilie à tout moment depuis ton espace, sans frais.'],
  ],
}

// Dépannage et maintenance (31/10/2026, docs/claude/projet-maintenance.md) : même
// parcours, questions du métier (spécialités, délai, disponibilités, tarif
// horaire et déplacement). Aucun contrôle SIRET ni assurance (décision de Jason).
const DEPANNAGE = {
  key: 'depannage',
  dir: 'depannage',
  title: 'Inscription dépannage Airbnb : crée ta fiche pro',
  desc: 'Plombier, électricien, serrurier ou multiservice : crée ta fiche location courte durée. Vitrine sur Google, demandes d\'hôtes, devis. Sans commission.',
  metier: 'Dépannage',
  eye: 'Annuaire · dépannage et maintenance location courte durée',
  h1: 'Les hôtes de ta ville <em>ont besoin de toi</em>',
  lead: 'Une fuite un samedi, une serrure bloquée le soir d’une arrivée : les hôtes et les conciergeries cherchent des pros qui interviennent entre deux voyageurs. Ta fiche sert de site vitrine sur Google, et leurs demandes arrivent chez toi.',
  brd: ['/devenir-prestataire-depannage-lcd', 'Dépannage LCD'],
  apiPath: '/api/pro/depannage/signup',
  placesKey: 'depannage',
  villePh: 'Nantes',
  exemple: '/annuaires/depannage/exemple-fiche',
  stats: '/devenir-prestataire-depannage-lcd#exemple-stats',
  devenir: '/devenir-prestataire-depannage-lcd',
  benefits: [
    ['ph-globe', 'Un site vitrine sur Google', 'Ta fiche est indexée, avec un lien direct (dofollow) vers ton site.'],
    ['ph-map-pin', 'Sur la page de ta ville', 'Les hôtes qui cherchent un plombier ou un électricien dans ta ville tombent sur toi.'],
    ['ph-paper-plane-tilt', 'Les demandes viennent à toi', 'Quand un hôte de ta zone décrit sa panne, elle arrive chez les 3 pros les plus proches.'],
    ['ph-file-text', 'Devis en ligne', 'Envoie un devis propre en 2 minutes, accepté en ligne par l’hôte.'],
    ['ph-chart-line-up', 'Tes statistiques', 'Visiteurs, clics, demandes et recherches Google, avec un bilan chaque mois.'],
  ],
  bioPh: 'Ton métier, depuis quand, ce que tu répares le plus souvent, comment tu travailles quand l’hôte n’est pas sur place. Quelques lignes suffisent.',
  faq: [
    ['Y a-t-il une validation de mon profil ?', 'Non. Ta fiche est en ligne dès qu’elle est complète (au moins une photo et une présentation), avec tout ce que tu as rempli. Seul ton SIRET est vérifié auprès de l’INSEE, en direct pendant l’inscription.'],
    ['Fondateur ou Gratuit : quelle différence ?', 'Fondateur (39,98 € TTC par an, à vie, 20 places par métier) : toutes les demandes de ta zone, ton téléphone, ton site et le bouton Contacter sur ta fiche. Gratuit : ta fiche dans l’annuaire et ta première demande offerte, coordonnées comprises ; ensuite un aperçu des demandes, à débloquer pour 79,98 € TTC par an.'],
    ['Je fais plusieurs métiers : comment je m’inscris ?', 'Coche toutes tes spécialités (plomberie, électricité, serrurerie…) : les hôtes filtrent l’annuaire avec, et ta fiche apparaît dans chacune.'],
    ['Prenez-vous une commission sur mes interventions ?', 'Non, jamais. Les hôtes te contactent directement et le devis, l’intervention et le paiement se règlent entre vous.'],
    ['Comment arrêter ?', 'Ton abonnement est annuel et se résilie à tout moment depuis ton espace, sans frais.'],
  ],
}
// Listes du dépannage (mêmes valeurs que scripts/api-pro/depannage/signup.cjs et l'app)
const SPECIALITES_DEP_ICONS = { electricite: 'ph-lightning', plomberie: 'ph-drop', chauffage: 'ph-thermometer', serrurerie: 'ph-key', multiservice: 'ph-toolbox', montage: 'ph-armchair', vitrerie: 'ph-frame-corners', electromenager: 'ph-washing-machine', exterieur: 'ph-tree' }
const SPECIALITES_DEP = SPECIALITES_DEPANNAGE.map(sp => [sp.id, sp.label, SPECIALITES_DEP_ICONS[sp.id] || 'ph-wrench'])
const DISPOS_DEP = [['semaine', 'En semaine'], ['soir', 'Le soir'], ['weekend', 'Le week-end'], ['urgence', 'Urgences']]
const DELAIS_DEP = [['jour_meme', 'Le jour même'], ['24h', 'Sous 24 h'], ['48h', 'Sous 48 h'], ['semaine', 'Dans la semaine']]

// Listes du ménage (mêmes valeurs que api/cleaner/signup.js)
const PRESTATIONS_MENAGE = [['menage_standard', 'Ménage entre deux voyageurs', 'ph-broom'], ['gestion_linge', 'Gestion du linge', 'ph-t-shirt'], ['repassage', 'Repassage', 'ph-t-shirt'], ['reapprovisionnement', 'Réassort des consommables', 'ph-package'], ['etat_des_lieux_photo', 'État des lieux en photos', 'ph-camera'], ['petite_maintenance', 'Petite maintenance', 'ph-wrench'], ['nettoyage_exterieur', 'Extérieurs', 'ph-tree'], ['gestion_dechets', 'Déchets', 'ph-recycle']]
const EQUIPES = [['solo', 'Solo', 'Tu fais les ménages toi-même', 'ph-user'], ['duo', 'Duo', 'Vous êtes deux', 'ph-users'], ['equipe_3_5', '3 à 5 personnes', 'Une petite équipe', 'ph-users-three'], ['equipe_6_plus', '6 personnes ou plus', 'Une entreprise de ménage', 'ph-users-three']]
const DELAIS = [['jour_meme', 'Le jour même'], ['24h', 'Sous 24 h'], ['48h', 'Sous 48 h'], ['72h', 'Sous 72 h']]
const LANGUES = [['fr', 'Français'], ['en', 'English'], ['es', 'Español'], ['it', 'Italiano'], ['de', 'Deutsch'], ['pt', 'Português'], ['ar', 'العربية']]
const SPECIALITES = ['Intérieurs LCD', 'Intérieurs + drone extérieur', 'Intérieurs + vidéo / Reels', 'Vidéo de visite du logement', 'Visite virtuelle Matterport 3D', 'Hôtels et gîtes de charme', 'Architecture + mise en scène']
const METIER_IMG = { photo: '/img/exemple-fiches/photo-salon-2-t.jpg', video: '/img/exemple-fiches/video-camille.jpg', photo_video: '/img/exemple-fiches/photo-maison-2-t.jpg' }
const METIER_D = { photo: 'Les photos de l’annonce, pièce par pièce', video: 'Visites filmées, vidéos courtes pour les réseaux', photo_video: 'Les deux, en une seule séance' }
// Mêmes limites que l'app (jason-app/lib/pros/fiche-vitrine.ts, test de synchro de scripts/lib/pro-signup-extras.cjs)
const PHOTO_LIMITS = { max: 6, fullSide: 1600, thumbSide: 640, fullBytes: 450000, thumbBytes: 120000 }

const CSS = `
:root{--g:#004C3F;--gd:#003329;--y:#FFD56B;--cr:#F7F5F0;--w:#FDFCF9;--td:#0F1A0D;--tm:#3D5038;--tl:#6E7F6B;--bd:rgba(0,76,63,.11);--gs:#EEF4F1;--amb:#FBF1DE;--ambt:#6B4300}
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
html{-webkit-text-size-adjust:100%}
body{font-family:'Outfit','Outfit Fallback',sans-serif;background:var(--cr);color:var(--td);padding-top:64px}
body::before{content:'';position:fixed;top:0;left:0;right:0;height:64px;background:var(--gd);z-index:100}
button{font-family:inherit}
.s-in{max-width:1160px;margin:0 auto;padding:0 clamp(16px,5vw,40px)}
.hero{background:radial-gradient(ellipse 60% 70% at 85% 10%,rgba(255,213,107,.10),transparent 70%),linear-gradient(160deg,#001a11 0%,var(--gd) 55%,#00463a 100%);color:#fff;padding:clamp(40px,6vw,64px) 0 clamp(100px,12vw,128px)}
.hero-grid{display:grid;gap:28px;align-items:end}
@media(min-width:960px){.hero-grid{grid-template-columns:minmax(0,1fr) 340px}}
.brd{font-size:13px;color:rgba(255,255,255,.45);margin-bottom:18px}.brd a{color:rgba(255,255,255,.65);text-decoration:none}
.eye{display:inline-block;font-size:11px;font-weight:600;letter-spacing:1.6px;text-transform:uppercase;color:rgba(255,213,107,.85);margin-bottom:12px}
h1{font-family:'Fraunces','Fraunces Fallback',serif;font-size:clamp(30px,4.6vw,50px);font-weight:400;line-height:1.08;letter-spacing:-.6px;max-width:680px}
h1 em{color:var(--y);font-style:italic;font-weight:300}
.lead{font-size:16px;color:rgba(255,255,255,.75);line-height:1.7;max-width:620px;margin-top:16px}
.ticks{display:flex;flex-wrap:wrap;gap:8px 18px;margin-top:20px;font-size:14px;color:rgba(255,255,255,.85)}
.ticks span{display:inline-flex;align-items:center;gap:7px}.ticks i{color:var(--y)}
.price{background:rgba(255,255,255,.06);border:1px solid rgba(255,213,107,.25);border-radius:18px;padding:22px}
.price-eye{font-size:10.5px;font-weight:600;letter-spacing:1.5px;text-transform:uppercase;color:rgba(255,255,255,.55)}
.price-n{font-family:'Fraunces','Fraunces Fallback',serif;font-size:44px;font-weight:300;line-height:1;margin:10px 0 4px;color:#fff}
.price-n small{font-family:'Outfit','Outfit Fallback',sans-serif;font-size:14px;color:rgba(255,255,255,.6);font-weight:400;margin-left:4px}
.price-sub{font-size:13.5px;color:rgba(255,255,255,.7);line-height:1.55}
.places{display:inline-flex;align-items:center;gap:7px;margin-top:8px;padding:7px 12px;border-radius:999px;background:rgba(255,213,107,.14);color:var(--y);font-size:12.5px;font-weight:600}
.price-foot{margin-top:14px;padding-top:12px;border-top:1px solid rgba(255,255,255,.1);font-size:12px;color:rgba(255,255,255,.5);line-height:1.5}
.offre{padding:12px 0 0;margin-top:12px;border-top:1px solid rgba(255,255,255,.1)}
.offre.first{border-top:none;margin-top:6px;padding-top:4px}
.o-h{display:flex;justify-content:space-between;align-items:baseline;gap:10px}
.o-h b{font-size:15px;color:#fff;font-weight:600}
.o-h span{font-family:'Fraunces','Fraunces Fallback',serif;font-size:28px;font-weight:300;color:#fff;white-space:nowrap}
.o-h small{font-family:'Outfit','Outfit Fallback',sans-serif;font-size:12px;color:rgba(255,255,255,.6);margin-left:4px}
.offre p{font-size:13px;color:rgba(255,255,255,.72);line-height:1.5;margin-top:6px}
.fcards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.fcard{display:flex;flex-direction:column;gap:10px;text-align:left;padding:18px;border:1.5px solid var(--bd);border-radius:18px;background:#fff;cursor:pointer;color:var(--td);font:inherit;min-width:0}
.fcard:hover{border:1.5px solid rgba(0,76,63,.4)}
.fcard.on{border:1.5px solid var(--g);box-shadow:inset 0 0 0 1px var(--g)}
.fcard[disabled]{opacity:.55;cursor:not-allowed}
.fc-eye{font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:var(--tl)}
.fc-n{font-family:'Fraunces','Fraunces Fallback',serif;font-size:32px;font-weight:300;line-height:1}
.fc-n small{font-family:'Outfit','Outfit Fallback',sans-serif;font-size:13px;color:var(--tl);margin-left:4px}
.fc-pl{display:inline-flex;align-items:center;gap:6px;align-self:flex-start;padding:5px 10px;border-radius:999px;background:var(--amb);color:var(--ambt);font-size:12.5px;font-weight:600}
.fcard ul{list-style:none;display:grid;gap:7px;font-size:13.5px;color:var(--tm);line-height:1.45;margin:0;padding:0}
.fcard li{display:flex;gap:8px}.fcard li i{color:var(--g);margin-top:3px;flex-shrink:0}
.fcard li.no i{color:var(--tl)}
.fc-foot{margin-top:auto;padding-top:6px;font-size:12.5px;color:var(--tl)}
.vok{display:none;align-items:center;gap:7px;margin-top:4px;font-size:13px;font-weight:600;color:var(--g)}.vok.show{display:flex}
@media(max-width:640px){.fcards{grid-template-columns:minmax(0,1fr)}}
.wrap{max-width:1160px;margin:-76px auto 40px;padding:0 clamp(16px,5vw,40px);display:grid;gap:20px;position:relative}
@media(min-width:980px){.wrap{grid-template-columns:minmax(0,1fr) 340px;align-items:start}}
/* Parcours (même gabarit que /trouver-un-pro) */
.flow{background:#fff;border:1px solid var(--bd);border-radius:20px;box-shadow:0 18px 50px rgba(0,30,20,.10);display:flex;flex-direction:column;min-height:560px;overflow:clip}
.fh{padding:18px clamp(18px,3vw,30px) 0;display:grid;gap:10px}
.fh[hidden]{display:none}
.fh-top{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:12.5px;color:var(--tl)}
.fh-top b{color:var(--g);font-weight:600;letter-spacing:.3px}
.bar{height:5px;border-radius:5px;background:#EFEBE2;overflow:hidden}
.bar span{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--g),#2F7D52);border-radius:5px;transition:width .3s}
.fb{flex:1;padding:22px clamp(18px,3vw,30px) 8px;display:flex;flex-direction:column;gap:16px;animation:in .22s ease}
@keyframes in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.q{font-family:'Fraunces','Fraunces Fallback',serif;font-size:clamp(24px,3vw,30px);font-weight:400;line-height:1.15;text-wrap:balance}
.q:focus{outline:none}
.sub{font-size:15px;color:var(--tm);line-height:1.6;margin-top:-8px;max-width:62ch}
.opts{display:grid;gap:10px}
@media(min-width:640px){.opts.two{grid-template-columns:1fr 1fr}}
.opt{display:flex;align-items:center;gap:13px;width:100%;min-height:62px;padding:12px 15px;border:1.5px solid var(--bd);border-radius:15px;background:#fff;text-align:left;cursor:pointer;color:var(--td);transition:border-color .15s,background .15s}
.opt:hover{border-color:rgba(0,76,63,.4)}
.opt.on{border-color:var(--g);background:var(--gs);box-shadow:inset 0 0 0 1px var(--g)}
.opt .ic{width:40px;height:40px;border-radius:12px;background:var(--gs);color:var(--g);display:grid;place-items:center;font-size:20px;flex-shrink:0}
.opt.on .ic{background:var(--g);color:var(--y)}
.opt .t{display:block;font-weight:600;font-size:15.5px;line-height:1.3}
.opt .d{display:block;font-size:13px;color:var(--tl);line-height:1.45;margin-top:2px}
.opt .ck{margin-left:auto;width:22px;height:22px;border-radius:50%;border:1.5px solid var(--bd);flex-shrink:0;display:grid;place-items:center;font-size:12px;color:transparent}
.opt.on .ck{background:var(--g);border-color:var(--g);color:#fff}
.big{display:grid;gap:12px}
@media(min-width:640px){.big{grid-template-columns:repeat(3,1fr)}}
.bigc{display:flex;flex-direction:column;border:1.5px solid var(--bd);border-radius:18px;overflow:hidden;background:#fff;cursor:pointer;text-align:left;padding:0;color:var(--td);transition:border-color .15s}
.bigc:hover{border-color:rgba(0,76,63,.4)}
.bigc.on{border-color:var(--g);box-shadow:inset 0 0 0 1px var(--g)}
.bigc .im{aspect-ratio:16/10;background:#EEEAE1 center/cover no-repeat;position:relative}
.bigc .im span{position:absolute;left:10px;bottom:10px;display:inline-flex;align-items:center;gap:6px;background:rgba(0,51,41,.88);color:#fff;font-size:12px;font-weight:600;border-radius:999px;padding:5px 10px}
.bigc .im span i{color:var(--y)}
.bigc .bd{padding:12px 14px 14px;display:grid;gap:4px}
.bigc .t{font-family:'Fraunces','Fraunces Fallback',serif;font-size:19px;line-height:1.2}
.bigc .d{font-size:13px;color:var(--tm);line-height:1.45}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.chip{border:1.5px solid var(--bd);background:#fff;border-radius:999px;padding:9px 14px;font-size:14px;font-weight:500;color:var(--td);cursor:pointer;display:inline-flex;align-items:center;gap:6px}
.chip:hover{border-color:rgba(0,76,63,.4)}
.chip.on{background:var(--g);border-color:var(--g);color:#fff}
.chip i{font-size:15px}
.chip .x{margin-left:2px;opacity:.75}
.sec{display:grid;gap:8px}
.sec>label,.sec>.lab{font-size:13.5px;font-weight:600;color:var(--tm)}
.sec>label small,.sec>.lab small{font-weight:400;color:var(--tl)}
.hint{font-size:12.5px;color:var(--tl);line-height:1.5}
.row2{display:grid;gap:14px}
@media(min-width:640px){.row2{grid-template-columns:1fr 1fr}}
.in{width:100%;min-height:52px;padding:12px 15px;border:1.5px solid var(--bd);border-radius:13px;background:#fff;font-family:inherit;font-size:16px;color:var(--td)}
.in:focus{outline:none;border-color:var(--g);box-shadow:0 0 0 4px rgba(255,213,107,.35)}
textarea.in{min-height:120px;resize:vertical;line-height:1.55}
.ico{position:relative}
.ico>i{position:absolute;left:15px;top:50%;transform:translateY(-50%);color:var(--g);font-size:18px;pointer-events:none}
.ico .in{padding-left:44px}
.addrow{display:flex;gap:8px}
.addrow .in{flex:1}
.addrow button{flex-shrink:0;min-width:52px;border:1.5px solid var(--g);background:var(--gs);color:var(--g);border-radius:13px;font-weight:700;cursor:pointer;font-size:15px;padding:0 14px}
.zonebox{border-radius:14px;background:var(--gs);color:var(--gd);padding:12px 14px;font-size:14px;line-height:1.55;display:flex;gap:10px}
.zonebox i{font-size:18px;color:var(--g);flex-shrink:0;margin-top:1px}
.pw{position:relative}.pw .in{padding-right:50px}
.pw-eye{position:absolute;right:8px;top:50%;transform:translateY(-50%);width:36px;height:36px;border:0;background:transparent;color:var(--tl);cursor:pointer;border-radius:9px;font-size:18px}
.toggle{display:flex;gap:11px;align-items:flex-start;font-size:14.5px;color:var(--td);cursor:pointer;line-height:1.5;padding:12px 14px;border:1.5px solid var(--bd);border-radius:13px;background:#fff}
.toggle input{width:19px;height:19px;accent-color:var(--g);margin-top:2px;flex-shrink:0}
.toggle small{display:block;color:var(--tl);font-size:12.5px}
.tip{display:flex;gap:11px;align-items:flex-start;background:#FBFAF6;border:1px dashed rgba(0,76,63,.18);border-radius:14px;padding:12px 14px;font-size:13.5px;line-height:1.55;color:var(--tm);margin-top:auto}
.tip i{color:#B98900;font-size:19px;flex-shrink:0;margin-top:1px}
.tip a{color:var(--g);font-weight:600}
body.claim .hero .price{display:none}
body.claim .hero .lead{display:block}
.resume{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;background:var(--gs);border-radius:14px;padding:12px 14px;font-size:14px}
.resume .r-b{display:flex;gap:8px}
.resume button{border:none;background:none;color:var(--g);font-weight:700;cursor:pointer;font-size:14px;padding:6px 4px}
/* Photos */
.drop{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center;border:2px dashed rgba(0,76,63,.25);border-radius:16px;padding:22px;background:#FBFAF6;cursor:pointer;color:var(--tm);font-size:14px}
.drop:hover,.drop.over{border-color:var(--g);background:var(--gs)}
.drop i{font-size:30px;color:var(--g)}
.drop b{color:var(--td);font-size:15.5px}
.ph-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px}
.pho{position:relative;border-radius:12px;overflow:hidden;aspect-ratio:4/3;background:#EEEAE1 center/cover no-repeat;border:1px solid var(--bd)}
.pho.main{border:2px solid var(--g)}
.pho .badge{position:absolute;top:6px;left:6px;background:var(--g);color:#fff;font-size:11px;font-weight:700;border-radius:999px;padding:3px 8px}
.pho .tools{position:absolute;bottom:6px;left:6px;right:6px;display:flex;justify-content:space-between}
.pho .tools span{display:flex;gap:4px}
.pho button{width:30px;height:30px;border-radius:9px;border:0;background:rgba(255,255,255,.92);color:var(--td);cursor:pointer;display:grid;place-items:center;font-size:14px}
.pho button:disabled{opacity:.4;cursor:default}
.pho.busy::after{content:'';position:absolute;inset:0;background:rgba(255,255,255,.6)}
/* Formules */
.fm{border:1.5px solid var(--bd);border-radius:15px;padding:12px;display:grid;gap:8px;background:#fff}
.fm-top{display:grid;grid-template-columns:1fr 120px 40px;gap:8px}
.fm-top .in,.fm .in{min-height:46px;font-size:15px}
.fm .del{border:0;background:none;color:var(--tl);cursor:pointer;font-size:18px;border-radius:10px}
.fm .del:hover{color:#a01818;background:rgba(200,38,38,.06)}
.addbtn{display:inline-flex;align-items:center;gap:8px;border:1.5px dashed rgba(0,76,63,.35);background:#fff;color:var(--g);border-radius:13px;padding:12px 16px;font-weight:600;font-size:14.5px;cursor:pointer;width:max-content}
/* Barre du bas */
.ff{position:sticky;bottom:0;background:linear-gradient(180deg,rgba(255,255,255,.85),#fff 30%);padding:12px clamp(18px,3vw,30px) calc(14px + env(safe-area-inset-bottom,0px));display:flex;gap:10px;align-items:center;border-top:1px solid #F1EEE6;z-index:5}
.ff .btn{flex:1}
.ff .skip{border:none;background:none;color:var(--tl);font-size:14px;cursor:pointer;padding:10px 6px;text-decoration:underline;text-underline-offset:3px}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:52px;padding:0 22px;border:none;border-radius:13px;background:var(--y);color:var(--gd);font-weight:700;font-size:16px;cursor:pointer;text-decoration:none}
.btn:hover{background:#ffe08f}.btn:disabled{opacity:.55;cursor:default}
.btn.pay{background:var(--g);color:#fff}.btn.pay:hover{background:#00382e}.btn.pay i{color:var(--y)}
.ghost{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:52px;min-width:52px;padding:0 14px;border:1.5px solid var(--bd);border-radius:13px;background:#fff;color:var(--g);font-weight:600;font-size:15px;cursor:pointer}
.btn:focus-visible,.opt:focus-visible,.chip:focus-visible,.ghost:focus-visible,.bigc:focus-visible,.drop:focus-visible{outline:3px solid rgba(255,213,107,.9);outline-offset:2px}
.err{display:none;padding:12px 14px;background:rgba(200,38,38,.07);border:1px solid rgba(200,38,38,.2);border-radius:12px;color:#a01818;font-size:14px;line-height:1.5}
.err.show{display:block}
.legal{font-size:12.5px;color:var(--tl);line-height:1.6}
.legal a{color:var(--g)}
.secure{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:12.5px;color:var(--tl)}
.secure span{display:inline-flex;align-items:center;gap:5px}
.hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}
/* Récapitulatif : la fiche telle que les hôtes la verront */
.fiche{border:1px solid var(--bd);border-radius:18px;overflow:hidden;background:#fff}
.fiche .cov{aspect-ratio:21/9;background:#EEEAE1 center/cover no-repeat;display:grid;place-items:center;font-family:'Fraunces','Fraunces Fallback',serif;font-size:54px;color:var(--g);font-weight:300;letter-spacing:2px}
.fiche .fb2{padding:16px 18px 18px;display:grid;gap:10px}
.fiche .nm{font-family:'Fraunces','Fraunces Fallback',serif;font-size:24px;line-height:1.15}
.fiche .mt{font-size:14px;color:var(--tm)}
.fiche .tags{display:flex;flex-wrap:wrap;gap:6px}
.fiche .tags span{font-size:12px;font-weight:600;color:var(--g);background:var(--gs);border-radius:999px;padding:4px 10px}
.fiche .bio{font-size:14px;color:var(--tm);line-height:1.6}
.fiche .thumbs{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}
.fiche .thumbs div{aspect-ratio:1;border-radius:8px;background:#EEEAE1 center/cover no-repeat}
.rows{display:grid;gap:7px;font-size:14px}
.rows div{display:flex;justify-content:space-between;gap:12px;border-bottom:1px dashed #EFEBE2;padding-bottom:6px}
.rows div:last-child{border-bottom:0}
.rows span:first-child{color:var(--tl)}
.rows span:last-child{font-weight:600;text-align:right}
.rows .no{color:#C0B9AA;font-weight:400}
.ready{display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:600;color:var(--ambt);background:var(--amb);border-radius:10px;padding:8px 10px}
.ready.ok{color:#1e7a45;background:var(--gs)}
.sending{display:grid;gap:10px;justify-items:center;text-align:center;padding:30px 10px}
.sending i{font-size:34px;color:var(--g);animation:spin 1s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
.sending .q{font-size:24px}
.pbar{width:min(320px,100%);height:6px;border-radius:6px;background:#EFEBE2;overflow:hidden}
.pbar span{display:block;height:100%;background:var(--g);width:0;transition:width .3s}
/* Colonne de droite */
.side{display:flex;flex-direction:column;gap:16px}
@media(min-width:980px){.side{position:sticky;top:84px}}
.box{background:#fff;border:1px solid var(--bd);border-radius:18px;padding:20px}
.box h3{font-family:'Fraunces','Fraunces Fallback',serif;font-size:17px;font-weight:400;margin-bottom:12px}
.box-eye{font-size:10.5px;font-weight:600;letter-spacing:1.5px;text-transform:uppercase;color:var(--tl);margin-bottom:10px}
.pc{border:1px solid var(--bd);border-radius:14px;overflow:hidden;background:#fff}
.pc-media{aspect-ratio:3/2;background:#EEEAE1 center/cover no-repeat;display:flex;align-items:center;justify-content:center;position:relative}
.pc-ini{font-family:'Fraunces','Fraunces Fallback',serif;font-weight:300;font-size:56px;color:var(--g);letter-spacing:2px;line-height:1}
.pc-media small{position:absolute;bottom:12px;left:0;right:0;text-align:center;font-size:10px;letter-spacing:1.6px;text-transform:uppercase;color:rgba(0,76,63,.55);font-weight:500}
.pc-media.has small{color:#fff;text-shadow:0 1px 6px rgba(0,0,0,.4)}
.pc-body{padding:14px 16px;display:flex;flex-direction:column;gap:3px}
.pc-name{font-family:'Fraunces','Fraunces Fallback',serif;font-size:18px;color:var(--td);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pc-meta{font-size:12.5px;color:var(--tm);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pc-extra{font-size:12px;color:var(--tl);min-height:18px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pc-foot{display:flex;justify-content:space-between;align-items:baseline;margin-top:10px;font-size:13px;color:var(--tm)}
.pc-foot strong{color:var(--td)}
.pc-foot em{font-style:normal;color:var(--g);font-weight:500}
.meter{margin-top:12px;display:grid;gap:6px;font-size:12.5px;color:var(--tm)}
.meter .mb{height:6px;border-radius:6px;background:#EFEBE2;overflow:hidden}
.meter .mb span{display:block;height:100%;background:linear-gradient(90deg,#B98900,var(--g));transition:width .3s}
.ben{list-style:none;display:flex;flex-direction:column;gap:14px}
.ben li{display:flex;gap:12px;align-items:flex-start}
.ben i{flex-shrink:0;width:34px;height:34px;border-radius:10px;background:rgba(0,76,63,.06);color:var(--g);display:flex;align-items:center;justify-content:center;font-size:17px}
.ben b{display:block;font-size:14px;font-weight:600;color:var(--td);margin-bottom:2px}
.ben span{font-size:13px;color:var(--tm);line-height:1.5}
.links{display:flex;flex-direction:column;gap:8px;margin-top:4px}
.links a{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:11px 14px;border:1px solid var(--bd);border-radius:12px;color:var(--g);font-size:13.5px;font-weight:600;text-decoration:none}
.links a:hover{border-color:rgba(0,76,63,.3)}
.faq{max-width:var(--pg-max);margin:0 auto 64px;padding:0 var(--pg-px)}
.faq h2{font-family:'Fraunces','Fraunces Fallback',serif;font-size:24px;font-weight:400;margin-bottom:14px}
.faq-grid{display:grid;gap:12px}
@media(min-width:760px){.faq-grid{grid-template-columns:1fr 1fr}}
.faq-item{background:#fff;border:1px solid var(--bd);border-radius:14px;padding:18px 20px}
.faq-item h3{font-size:15px;font-weight:600;color:var(--td);margin-bottom:6px}
.faq-item p{font-size:14px;color:var(--tm);line-height:1.6}
@media(max-width:640px){.hero{padding-top:26px}.hero .lead{display:none}.flow{min-height:auto;border-radius:18px}.fm-top{grid-template-columns:1fr 96px 36px}}
@media(max-width:979px){.wrap .side{display:none}}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
`

function page(cfg, placesN) {
  const url = `https://guidhote.fr/annuaires/${cfg.dir}/inscription`
  const menage = cfg.key === 'menage' || cfg.key === 'depannage'
  const conf = {
    metier: cfg.key, api: cfg.apiPath, places: cfg.placesKey, placesN, quota: FOUNDER_QUOTA, dir: cfg.dir, villePh: cfg.villePh,
    metiers: METIERS_VISUELS.map(m => ({ k: m.key, l: m.label, ic: 'ph-' + m.icon, img: METIER_IMG[m.key], d: METIER_D[m.key] })),
    options: OPTIONS_VISUELLES.map(o => ({ k: o.key, l: o.label, ic: 'ph-' + o.icon })),
    specialites: SPECIALITES,
    prestations: PRESTATIONS_MENAGE, equipes: EQUIPES, delais: DELAIS, langues: LANGUES,
    specialitesDep: SPECIALITES_DEP, disposDep: DISPOS_DEP, delaisDep: DELAIS_DEP,
    bioPh: cfg.bioPh, limits: PHOTO_LIMITS,
    clienteles: CLIENTELES.map(c => ({ k: c.key, l: c.pro, ic: 'ph-' + c.icon })),
  }
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(cfg.title)}</title>
<meta name="description" content="${esc(cfg.desc)}">
<meta name="robots" content="index, follow">
<link rel="canonical" href="${url}">
<meta property="og:title" content="${esc(cfg.title)}">
<meta property="og:description" content="${esc(cfg.desc)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:image" content="https://guidhote.fr/couverture-jason.webp">
<link rel="shortcut icon" href="/favicon.ico">
<link rel="icon" href="/favicon.ico?v=2026-06" sizes="any">
<link rel="icon" type="image/png" sizes="96x96" href="/icon-96.png?v=2026-06">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=2026-06">
<link rel="manifest" href="/manifest.json?v=2026-06">
<meta name="theme-color" content="#004C3F">
<link rel="stylesheet" href="/fonts/site-fonts.css?v=0e0c369807">
<link rel="stylesheet" type="text/css" href="/fonts/phosphor-bold-subset.css?v=29999e9550">
<link rel="stylesheet" type="text/css" href="/fonts/phosphor-regular-subset.css?v=868073a0d4">
<style>${CSS}</style>
<script defer src="/nav.js"></script>
</head>
<body>
<header class="hero">
  <div class="s-in hero-grid">
    <div>
      <div class="brd"><a href="/">Accueil</a> · <a href="${cfg.brd[0]}">${cfg.brd[1]}</a> · <span>Créer ma fiche</span></div>
      <span class="eye">${esc(cfg.eye || `Annuaire · ${cfg.metier.toLowerCase()}s location courte durée`)}</span>
      <h1>${cfg.h1}</h1>
      <p class="lead">${esc(cfg.lead)}</p>
      <div class="ticks">
        <span><i class="ph-bold ph-check"></i>En ligne en quelques minutes</span>
        <span><i class="ph-bold ph-check"></i>Aucune commission</span>
        <span><i class="ph-bold ph-check"></i>Résiliable à tout moment</span>
      </div>
    </div>
    <aside class="price" aria-label="Les deux formules">
      <div class="price-eye">Deux formules, au choix</div>
      <div class="offre first">
        <div class="o-h"><b>Fondateur</b><span>39,98 €<small>TTC / an, à vie</small></span></div>
        <div class="places" id="places"><i class="ph-bold ph-hourglass-medium"></i><span>${esc(placesTexte(placesN))}</span></div>
      </div>
      <div class="offre">
        <div class="o-h"><b>Gratuit</b><span>0 €</span></div>
        <p>Ta fiche dans l’annuaire et ta première demande d’hôte offerte, coordonnées comprises. Ensuite 79,98 € TTC / an pour recevoir les suivantes.</p>
      </div>
      <div class="price-foot">Aucune commission. TVA non applicable, art. 293 B du CGI.</div>
    </aside>
  </div>
</header>

<main class="wrap">
  <div class="flow" id="flow" aria-live="polite">
    <div class="fh" id="fh"><div class="fh-top"><b id="fh-l">Étape 1</b><span id="fh-r"></span></div><div class="bar"><span id="bar"></span></div></div>
    <div class="fb" id="fb"></div>
    <div class="ff" id="ff"></div>
    <div class="hp" aria-hidden="true"><label>Site web (laisser vide)<input type="text" id="website" tabindex="-1" autocomplete="off"></label></div>
  </div>

  <aside class="side">
    <div class="box card-box">
      <div class="box-eye">Ta carte dans l’annuaire</div>
      <div class="pc">
        <div class="pc-media" id="pv-media"><span class="pc-ini" id="pv-ini">${cfg.key === 'depannage' ? 'KB' : menage ? 'BC' : 'MD'}</span><small id="pv-kind">${esc(cfg.metier)}</small></div>
        <div class="pc-body">
          <div class="pc-name" id="pv-name">${menage ? 'Ton entreprise' : 'Ton nom'}</div>
          <div class="pc-meta" id="pv-meta">Ta ville</div>
          <div class="pc-extra" id="pv-extra"></div>
          <div class="pc-foot"><span id="pv-price">Tarifs sur la fiche</span><em>Voir la fiche →</em></div>
        </div>
      </div>
      <div class="meter"><span id="pv-meter-t">Ta fiche est complète à 0 %</span><div class="mb"><span id="pv-meter" style="width:0"></span></div></div>
    </div>
    <div class="box ben-box">
      <h3>Ce que ta fiche t’apporte</h3>
      <ul class="ben">
        ${cfg.benefits.map(([icon, t, d]) => `<li><i class="ph-bold ${icon}"></i><div><b>${esc(t)}</b><span>${esc(d)}</span></div></li>`).join('\n        ')}
      </ul>
    </div>
    <div class="box links-box">
      <h3>Voir avant de t’inscrire</h3>
      <div class="links">
        <a href="${cfg.exemple}">Un exemple de fiche <i class="ph-bold ph-arrow-right"></i></a>
        ${cfg.stats ? `<a href="${cfg.stats}">Un exemple de statistiques <i class="ph-bold ph-arrow-right"></i></a>` : ''}
        <a href="/chiffres">La visibilité réelle du site <i class="ph-bold ph-arrow-right"></i></a>
        <a href="${cfg.devenir}">Tout sur l’annuaire <i class="ph-bold ph-arrow-right"></i></a>
      </div>
    </div>
  </aside>
</main>

<section class="faq" aria-labelledby="faq-t">
  <h2 id="faq-t">Questions fréquentes</h2>
  <div class="faq-grid">
    ${cfg.faq.map(([q, a]) => `<div class="faq-item"><h3>${esc(q)}</h3><p>${esc(a)}</p></div>`).join('\n    ')}
  </div>
</section>

<datalist id="villes">${cities.map(c => `<option value="${esc(c)}">`).join('')}</datalist>

<script>
(function(){
  var C = ${JSON.stringify(conf)};
  var MENAGE = C.metier === 'menage';
  var DEP = C.metier === 'depannage';
  // Entreprise (nom commercial, site, SIRET) : ménage et dépannage
  var BIZ = MENAGE || DEP;
  var KEY = 'jm-inscription-' + C.metier + '-v3';
  var L = C.limits;
  var t0 = Date.now();
  var fb = document.getElementById('fb'), ff = document.getElementById('ff'), bar = document.getElementById('bar');
  var fhL = document.getElementById('fh-l'), fhR = document.getElementById('fh-r'), fh = document.getElementById('fh');
  var verifOk = '';

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]; }); }
  function blank(){ return { metier:'', options:[], clienteles:['lcd'], specialite:'', ville:'', rayon:'', villes:[], tarifMin:'', tarifMax:'', formules:[], bio:'', portfolioUrl:'', videoUrl:'', instagramHandle:'',
    formule:'', prenom:'', nom:'', pseudo:'', telephone:'', telephonePublic:true, email:'', password:'',
    equipeType:'', delaiReservation:'', prestations:[], tarifForfaitMin:'', tarifForfaitMax:'', tarifHeure:'', logementsGeres:'', langues:['fr'], siret:'', assuranceRcPro:false, siteUrl:'',
    specialites:[], disponibilites:[], delaiIntervention:'', deplacementPrix:'', parrain:'' }; }
  var st = blank(), step = 0, photos = [], sending = false, finished = false;

  var STEPS = DEP ? [
    { k:'formule', l:'Ta formule' },
    { k:'specialites', l:'Tes spécialités' },
    { k:'zone', l:'Où tu interviens' },
    { k:'offre', l:'Tes disponibilités et tes prix' },
    { k:'photos', l:'Tes photos' },
    { k:'formules', l:'Tes formules', opt:true },
    { k:'presentation', l:'Toi en quelques mots' },
    { k:'contact', l:'Ton compte' },
    { k:'recap', l:'Vérifier' }
  ] : MENAGE ? [
    { k:'formule', l:'Ta formule' },
    { k:'equipe', l:'Ton équipe' },
    { k:'zone', l:'Où tu travailles' },
    { k:'offre', l:'Tes prestations et tes prix' },
    { k:'photos', l:'Tes photos' },
    { k:'formules', l:'Tes formules', opt:true },
    { k:'presentation', l:'Ton équipe en quelques mots' },
    { k:'contact', l:'Ton compte' },
    { k:'recap', l:'Vérifier' }
  ] : [
    { k:'formule', l:'Ta formule' },
    { k:'metier', l:'Ce que tu proposes' },
    { k:'zone', l:'Où tu travailles' },
    { k:'offre', l:'Tes options et tes prix' },
    { k:'photos', l:'Tes photos' },
    { k:'formules', l:'Tes formules', opt:true },
    { k:'presentation', l:'Toi en quelques mots' },
    { k:'contact', l:'Ton compte' },
    { k:'recap', l:'Vérifier' }
  ];
  // Fiche à revendiquer (28/12/2026) : le pro vient de « C'est vous ? » (?nom=). Il retrouve
  // sa fiche dès la première étape, en formule gratuite ; le choix de la formule vient juste
  // avant le compte. SIRET et e-mail arrivent dans le # (lien reçu par e-mail seulement).
  var CLAIM = '';
  try { CLAIM = (new URLSearchParams(location.search).get('nom') || '').trim().slice(0, 100); } catch (e) {}
  if (CLAIM) {
    KEY += '-fiche';
    var etapeFormule = STEPS.shift();
    STEPS.splice(STEPS.length - 2, 0, etapeFormule);
  }
  function prefill(){
    var q = new URLSearchParams(location.search);
    if (q.get('ville') && !st.ville) st.ville = q.get('ville').slice(0, 80);
    if (!CLAIM) return;
    st.formule = 'gratuit';
    if (BIZ) st.pseudo = CLAIM;
    var f = CLAIM_ID;
    if (/^\\d{14}$/.test(f.siret || '')) st.siret = f.siret;
    if (validEmail(f.email || '')) st.email = f.email.slice(0, 200);
  }
  var CLAIM_ID = {};
  try { if (CLAIM) { var hs = new URLSearchParams(location.hash.slice(1)); CLAIM_ID = { siret: hs.get('siret') || '', email: hs.get('email') || '' }; } } catch (e) {}
  if (CLAIM) {
    document.querySelector('.hero h1').textContent = 'Complète ta fiche';
    document.querySelector('.hero h1').insertAdjacentHTML('beforeend', '<br><em>' + esc(CLAIM) + '</em>');
    document.querySelector('.hero .lead').textContent = 'Il ne manque que toi : une photo, quelques lignes et ta zone. C’est gratuit, sans carte bancaire, et ta première demande d’hôte est offerte.';
    document.body.classList.add('claim');
  }
  var RAYONS = [['', 'Seulement ma ville'], ['10', '10 km autour'], ['20', '20 km'], ['30', '30 km'], ['50', '50 km'], ['100', '100 km']];

  // ── Petites aides ──
  function optHtml(v, sel, ic, t, d){
    return '<button type="button" class="opt' + (sel ? ' on' : '') + '" data-v="' + esc(v) + '" aria-pressed="' + (sel ? 'true' : 'false') + '">' +
      (ic ? '<span class="ic"><i class="ph-bold ' + ic + '"></i></span>' : '') +
      '<span><span class="t">' + esc(t) + '</span>' + (d ? '<span class="d">' + esc(d) + '</span>' : '') + '</span><span class="ck"><i class="ph-bold ph-check"></i></span></button>';
  }
  function chip(attr, v, label, on, ic){ return '<button type="button" class="chip' + (on ? ' on' : '') + '" ' + attr + '="' + esc(v) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + (ic ? '<i class="ph-bold ' + ic + '"></i>' : '') + esc(label) + '</button>'; }
  function tip(ic, text){ return '<div class="tip"><i class="ph-bold ' + ic + '"></i><span>' + text + '</span></div>'; }
  function input(id, label, opts){
    opts = opts || {};
    var lab = '<label for="' + id + '">' + label + (opts.req ? '' : ' <small>(facultatif)</small>') + '</label>';
    var attrs = ' id="' + id + '" class="in"' + (opts.type ? ' type="' + opts.type + '"' : ' type="text"') + (opts.ph ? ' placeholder="' + esc(opts.ph) + '"' : '') + (opts.max ? ' maxlength="' + opts.max + '"' : '') + (opts.attrs || '') + ' value="' + esc(st[id]) + '"';
    var el = opts.icon ? '<div class="ico"><i class="ph-bold ' + opts.icon + '"></i><input' + attrs + '></div>' : '<input' + attrs + '>';
    return '<div class="sec">' + lab + el + (opts.hint ? '<span class="hint">' + opts.hint + '</span>' : '') + '</div>';
  }
  function normUrl(v){
    v = String(v || '').trim().replace(/\\s+/g, '');
    if (!v) return '';
    if (/^@[\\w.]{1,30}$/.test(v)) return 'https://www.instagram.com/' + v.slice(1);
    if (!/^https?:\\/\\//i.test(v)) v = 'https://' + v.replace(/^\\/+/, '');
    return v;
  }
  function urlOk(v){ return /^https?:\\/\\/[^\\s\\/.]+(\\.[^\\s\\/.]+)+/i.test(v); }
  function validEmail(e){ return /^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(String(e).trim()); }
  function initials(s){ return String(s || '').split(/\\s+/).filter(function(w){ return /^[A-Za-zÀ-ÿ]/.test(w); }).map(function(w){ return w[0]; }).slice(0, 2).join('').toUpperCase(); }
  function fullName(){ return (st.prenom.trim() + ' ' + st.nom.trim()).trim(); }
  function displayName(){ return (BIZ && st.pseudo.trim()) || fullName(); }
  function previewName(){ return displayName() || CLAIM; }
  function gratuit(){ return st.formule === 'gratuit'; }
  function placesN(){ return typeof C.placesN === 'number' ? C.placesN : null; }
  function complet(){ return placesN() !== null && placesN() <= 0; }
  function metierLabel(){ var m = C.metiers.filter(function(x){ return x.k === st.metier; })[0]; if (DEP) return st.specialites.length === 1 ? specLabel(st.specialites[0]) : 'Dépannage'; return MENAGE ? 'Équipe de ménage' : (m ? m.l : 'Photographe'); }
  function specLabel(k){ var x = C.specialitesDep.filter(function(y){ return y[0] === k; })[0]; return x ? x[1] : ''; }
  function zoneText(){
    var v = st.ville.trim(); if (!v) return '';
    var t = st.rayon ? v + ' et ' + st.rayon + ' km autour' : v;
    if (st.villes.length) t += ', ' + st.villes.join(', ');
    return t;
  }
  function minPrice(){
    var ps = st.formules.map(function(f){ return parseInt(f.prix, 10); }).filter(function(n){ return n > 0; });
    var base = parseInt(DEP ? st.tarifHeure : MENAGE ? st.tarifForfaitMin : st.tarifMin, 10);
    if (base > 0) ps.push(base);
    return ps.length ? Math.min.apply(null, ps) : 0;
  }
  function completeness(){
    var pts = [
      !!(DEP ? st.specialites.length : MENAGE ? st.equipeType : st.metier), st.ville.trim().length >= 2, photos.length > 0, photos.length >= 3,
      st.formules.length > 0 || minPrice() > 0, st.bio.trim().length >= 60,
      DEP ? !!st.delaiIntervention || st.disponibilites.length > 0 : MENAGE ? st.prestations.length > 0 : st.options.length > 0 || !!st.specialite,
      BIZ ? !!st.siteUrl || !!st.instagramHandle : !!st.portfolioUrl || !!st.videoUrl,
      !!st.prenom.trim() && !!st.nom.trim(), !!st.telephone.trim(), !!st.siret.trim()
    ];
    return Math.round(pts.filter(Boolean).length / pts.length * 100);
  }

  // ── Carte de l'annuaire (colonne de droite) ──
  function paintSide(){
    var name = previewName();
    document.getElementById('pv-name').textContent = name || (BIZ ? 'Ton entreprise' : 'Ton nom');
    document.getElementById('pv-ini').textContent = photos.length ? '' : (initials(name) || (DEP ? 'KB' : MENAGE ? 'BC' : 'MD'));
    var media = document.getElementById('pv-media');
    media.style.backgroundImage = photos.length ? 'url(' + photos[0].thumb + ')' : '';
    media.classList.toggle('has', photos.length > 0);
    document.getElementById('pv-kind').textContent = metierLabel();
    document.getElementById('pv-meta').textContent = zoneText() || 'Ta ville';
    var extra = DEP
      ? st.specialites.map(specLabel).filter(Boolean).slice(0, 2).join(' · ')
      : MENAGE
      ? st.prestations.map(function(k){ var p = C.prestations.filter(function(x){ return x[0] === k; })[0]; return p ? p[1] : ''; }).filter(Boolean).slice(0, 2).join(' · ')
      : st.options.map(function(k){ var o = C.options.filter(function(x){ return x.k === k; })[0]; return o ? o.l : ''; }).filter(Boolean).slice(0, 2).join(' · ') || st.specialite;
    document.getElementById('pv-extra').textContent = extra;
    var p = minPrice();
    document.getElementById('pv-price').innerHTML = p > 0 ? 'dès <strong>' + p + ' €</strong>' : 'Tarifs sur la fiche';
    var c = completeness();
    document.getElementById('pv-meter').style.width = c + '%';
    document.getElementById('pv-meter-t').textContent = 'Ta fiche est complète à ' + c + ' %';
  }

  // ── Brouillon (sans le mot de passe ni les photos) ──
  function save(){ if (finished) return; try { var s = Object.assign({}, st, { password:'' }); localStorage.setItem(KEY, JSON.stringify({ st: s, step: step, at: Date.now() })); } catch (e) {} }
  function readDraft(){ try { var d = JSON.parse(localStorage.getItem(KEY) || 'null'); return d && d.st && Date.now() - d.at < 7 * 864e5 && d.step > 0 ? d : null; } catch (e) { return null; } }
  // Brouillon lu à l'ouverture (07/12/2026) : le premier affichage réenregistre l'étape 0 et l'effaçait,
  // « Reprendre » ne faisait alors plus rien.
  var draft0 = null;
  function clearDraft(){ try { localStorage.removeItem(KEY); } catch (e) {} }

  // ── Photos : compressées ici, aux mêmes tailles que l'app ──
  function toJpeg(bmp, side, maxBytes){
    var scale = Math.min(1, side / Math.max(bmp.width, bmp.height));
    var cv = document.createElement('canvas');
    cv.width = Math.round(bmp.width * scale); cv.height = Math.round(bmp.height * scale);
    cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
    var qs = [0.82, 0.72, 0.62, 0.52];
    return (function tryQ(i){
      return new Promise(function(res){ cv.toBlob(res, 'image/jpeg', qs[i]); }).then(function(b){
        if (b && b.size <= maxBytes) return new Promise(function(res){ var r = new FileReader(); r.onload = function(){ res(r.result); }; r.readAsDataURL(b); });
        if (i + 1 < qs.length) return tryQ(i + 1);
        throw new Error('Une photo reste trop lourde même compressée.');
      });
    })(0);
  }
  function addFiles(files){
    var list = Array.prototype.slice.call(files || []).filter(function(f){ return /^image\\//.test(f.type) || /\\.(jpe?g|png|heic|webp)$/i.test(f.name); }).slice(0, L.max - photos.length);
    if (!list.length) return;
    var errEl = document.getElementById('perr'); if (errEl) errEl.classList.remove('show');
    var pending = list.map(function(){ var o = { full:'', thumb:'', busy:true }; photos.push(o); return o; });
    paintPhotos();
    Promise.all(list.map(function(f, i){
      return createImageBitmap(f).catch(function(){ throw new Error('Format de photo non lu : envoie une photo en JPEG ou PNG.'); })
        .then(function(bmp){ return Promise.all([toJpeg(bmp, L.fullSide, L.fullBytes), toJpeg(bmp, L.thumbSide, L.thumbBytes)]); })
        .then(function(r){ pending[i].full = r[0]; pending[i].thumb = r[1]; pending[i].busy = false; })
        .catch(function(e){ photos.splice(photos.indexOf(pending[i]), 1); throw e; });
    })).catch(function(e){ var el = document.getElementById('perr'); if (el) { el.textContent = e.message; el.classList.add('show'); } })
      .then(function(){ paintPhotos(); paintSide(); refreshNext(); });
  }
  function paintPhotos(){
    var g = document.getElementById('pgrid'); if (!g) return;
    g.innerHTML = photos.map(function(p, i){
      return '<div class="pho' + (i === 0 ? ' main' : '') + (p.busy ? ' busy' : '') + '" style="' + (p.thumb ? 'background-image:url(' + p.thumb + ')' : '') + '">' + (i === 0 && !p.busy ? '<span class="badge">Photo principale</span>' : '') +
        '<div class="tools"><span><button type="button" data-mv="' + i + '" data-d="-1" aria-label="Avancer"' + (i === 0 ? ' disabled' : '') + '><i class="ph-bold ph-caret-left"></i></button><button type="button" data-mv="' + i + '" data-d="1" aria-label="Reculer"' + (i === photos.length - 1 ? ' disabled' : '') + '><i class="ph-bold ph-caret-right"></i></button></span>' +
        '<button type="button" data-rm="' + i + '" aria-label="Retirer"><i class="ph-bold ph-trash"></i></button></div></div>';
    }).join('');
    var dz = document.getElementById('drop'); if (dz) dz.style.display = photos.length >= L.max ? 'none' : '';
    var ct = document.getElementById('pcount'); if (ct) ct.textContent = photos.length + ' / ' + L.max + ' photos';
    [].forEach.call(g.querySelectorAll('[data-rm]'), function(b){ b.onclick = function(){ photos.splice(Number(b.getAttribute('data-rm')), 1); paintPhotos(); paintSide(); refreshNext(); }; });
    [].forEach.call(g.querySelectorAll('[data-mv]'), function(b){ b.onclick = function(){ var i = Number(b.getAttribute('data-mv')), j = i + Number(b.getAttribute('data-d')); if (j < 0 || j >= photos.length) return; var t = photos[i]; photos[i] = photos[j]; photos[j] = t; paintPhotos(); paintSide(); }; });
  }

  // ── Rendu d'une étape ──
  function render(focus){
    var s = STEPS[step], h = '', resume = '';
    if (step === 0) { var draft = readDraft() || draft0; if (draft) draft0 = draft; resume = (draft ? '<div class="resume"><span>Tu avais commencé ta fiche' + (draft.st.ville ? ' (' + esc(draft.st.ville) + ')' : '') + '. On reprend là où tu t’étais arrêté ?</span><span class="r-b"><button type="button" id="resume">Reprendre</button><button type="button" id="fresh" style="color:var(--tl);font-weight:500">Recommencer</button></span></div>' : ''); }
    fh.hidden = false;
    fhL.textContent = 'Étape ' + (step + 1) + ' sur ' + STEPS.length + ' · ' + s.l;
    fhR.textContent = step < STEPS.length - 2 ? 'Environ ' + Math.max(1, STEPS.length - 1 - step) + ' min' : 'Presque fini';
    bar.style.width = Math.round((step + 1) / STEPS.length * 100) + '%';

    if (s.k === 'formule') {
      var pl = placesN();
      h =
        '<h2 class="q">Choisis ta formule</h2><p class="sub">Tu peux commencer gratuitement et passer à une formule payante quand tu veux, depuis ton espace.</p><div class="fcards">' +
        '<button type="button" class="fcard' + (st.formule === 'fondateur' && !complet() ? ' on' : '') + '" data-f="fondateur" aria-pressed="' + (st.formule === 'fondateur' && !complet()) + '"' + (complet() ? ' disabled' : '') + '>' +
          '<span class="fc-eye">Fondateur</span><span class="fc-n">39,98 €<small>TTC / an, à vie</small></span>' +
          '<span class="fc-pl"><i class="ph-bold ph-hourglass-medium"></i>' + (pl === null ? C.quota + ' places par métier' : pl <= 0 ? 'Les ' + C.quota + ' places sont prises' : 'Il reste ' + pl + ' place' + (pl > 1 ? 's' : '') + ' sur ' + C.quota) + '</span>' +
          '<ul><li><i class="ph-bold ph-check"></i>Toutes les demandes des hôtes de ta zone, coordonnées comprises</li><li><i class="ph-bold ph-check"></i>Ton téléphone, ton site et le bouton « Contacter » sur ta fiche</li><li><i class="ph-bold ph-check"></i>Ce prix garanti tant que tu restes abonné</li></ul>' +
          '<span class="fc-foot">Paiement sécurisé à la fin de l’inscription.</span></button>' +
        '<button type="button" class="fcard' + (st.formule === 'gratuit' ? ' on' : '') + '" data-f="gratuit" aria-pressed="' + (st.formule === 'gratuit') + '">' +
          '<span class="fc-eye">Gratuit</span><span class="fc-n">0 €<small>pour commencer</small></span>' +
          '<ul><li><i class="ph-bold ph-check"></i>Ta fiche dans l’annuaire</li><li><i class="ph-bold ph-check"></i>Ta première demande d’hôte offerte, coordonnées comprises</li><li class="no"><i class="ph-bold ph-lock-key"></i>Ensuite, un aperçu des demandes (ville, logement, date) : 79,98 € TTC / an pour les débloquer</li><li class="no"><i class="ph-bold ph-x"></i>Sans ton téléphone, ton site ni le bouton « Contacter » sur ta fiche</li></ul>' +
          '<span class="fc-foot">Sans carte bancaire.</span></button>' +
        '</div>' + tip('ph-identification-card', 'Dans les deux cas, ton SIRET est vérifié auprès de l’INSEE. Un SIRET et un numéro de téléphone ne servent qu’à un seul compte.') +
        '<div class="err" id="err" role="alert"></div>';
    }
    else if (s.k === 'metier' || s.k === 'equipe' || s.k === 'specialites') {
      h = '';
      if (s.k === 'metier') {
        h += '<h2 class="q">Tu proposes quoi aux hôtes ?</h2><p class="sub">Les hôtes filtrent l’annuaire par photographe, vidéaste ou les deux.</p><div class="big">' +
          C.metiers.map(function(m){ return '<button type="button" class="bigc' + (st.metier === m.k ? ' on' : '') + '" data-m="' + m.k + '"><span class="im" style="background-image:url(' + m.img + ')"><span><i class="ph-bold ' + m.ic + '"></i>' + esc(m.l) + '</span></span><span class="bd"><span class="t">' + esc(m.l) + '</span><span class="d">' + esc(m.d) + '</span></span></button>'; }).join('') +
          '</div>' + tip('ph-sparkle', 'Tout se remplit ici en une fois : ta zone, tes photos, tes formules. Ta fiche est en ligne dès qu’elle est complète, sans validation à attendre.');
      } else if (s.k === 'specialites') {
        h += '<h2 class="q">Tu répares quoi ?</h2><p class="sub">Touche tout ce que tu fais : les hôtes filtrent l’annuaire par spécialité.</p><div class="opts two">' +
          C.specialitesDep.map(function(sp){ return '<button type="button" class="opt' + (st.specialites.indexOf(sp[0]) >= 0 ? ' on' : '') + '" data-spc="' + esc(sp[0]) + '" aria-pressed="' + (st.specialites.indexOf(sp[0]) >= 0) + '"><span class="ic"><i class="ph-bold ' + sp[2] + '"></i></span><span><span class="t">' + esc(sp[1]) + '</span></span><span class="ck"><i class="ph-bold ph-check"></i></span></button>'; }).join('') + '</div>' +
          tip('ph-sparkle', 'Tout se remplit ici en une fois : ta zone, tes photos, tes formules. Ta fiche est en ligne dès qu’elle est complète, sans validation à attendre.');
      } else {
        h += '<h2 class="q">Ton équipe, c’est…</h2><p class="sub">Les hôtes voient la taille de ton équipe sur ta fiche.</p><div class="opts two">' +
          C.equipes.map(function(e){ return optHtml(e[0], st.equipeType === e[0], e[3], e[1], e[2]); }).join('') + '</div>' +
          tip('ph-sparkle', 'Tout se remplit ici en une fois : ta zone, tes photos, tes formules. Ta fiche est en ligne dès qu’elle est complète, sans validation à attendre.');
      }
    }
    else if (s.k === 'zone') {
      h = '<h2 class="q">Où tu travailles ?</h2><p class="sub">Une seule question pour toute ta zone : ta ville, un rayon autour, et les autres villes où tu vas souvent.</p>' +
        '<div class="sec"><label for="ville">Ta ville principale</label><div class="ico"><i class="ph-bold ph-map-pin"></i><input class="in" id="ville" list="villes" data-suggest="ville" autocomplete="off" maxlength="80" placeholder="Ex. ' + esc(C.villePh) + '" value="' + esc(st.ville) + '"></div><span class="hint">Ta fiche apparaît sur la page de cette ville quand elle existe. Toute ville est acceptée.</span></div>' +
        '<div class="sec"><span class="lab">Jusqu’où tu te déplaces ?</span><div class="chips">' + RAYONS.map(function(r){ return chip('data-r', r[0], r[1], st.rayon === r[0]); }).join('') + '</div></div>' +
        '<div class="sec"><label for="vadd">D’autres villes que tu couvres <small>(facultatif, 10 au plus)</small></label><div class="addrow"><input class="in" id="vadd" list="villes" data-suggest="ville" autocomplete="off" maxlength="40" placeholder="Ex. une ville voisine"><button type="button" id="vbtn" aria-label="Ajouter la ville"><i class="ph-bold ph-plus"></i></button></div>' +
        '<div class="chips" id="vlist">' + st.villes.map(function(v, i){ return '<button type="button" class="chip on" data-vx="' + i + '">' + esc(v) + '<i class="ph-bold ph-x x"></i></button>'; }).join('') + '</div></div>' +
        '<div class="zonebox" id="zbox"' + (zoneText() ? '' : ' hidden') + '><i class="ph-bold ph-map-pin"></i><span>Sur ta fiche : <b id="ztext">' + esc(zoneText()) + '</b>. Une carte montre ton secteur aux hôtes.</span></div>';
    }
    else if (s.k === 'offre') {
      if (DEP) {
        h = '<h2 class="q">Tes disponibilités et tes prix</h2><p class="sub">Ce que l’hôte veut savoir tout de suite : quand tu peux venir, et combien coûte le déplacement.</p>' +
          '<div class="sec"><span class="lab">Tu peux intervenir</span><div class="chips">' + C.delaisDep.map(function(d){ return chip('data-di', d[0], d[1], st.delaiIntervention === d[0], 'ph-clock'); }).join('') + '</div></div>' +
          '<div class="sec"><span class="lab">Quand tu travailles <small>(plusieurs choix)</small></span><div class="chips">' + C.disposDep.map(function(d){ return chip('data-dp', d[0], d[1], st.disponibilites.indexOf(d[0]) >= 0, d[0] === 'urgence' ? 'ph-siren' : 'ph-calendar-check'); }).join('') + '</div></div>' +
          '<div class="row2">' + input('tarifHeure', 'Tarif horaire (€/h)', { type:'number', ph:'45', attrs:' inputmode="numeric" min="0" max="500"', icon:'ph-tag' }) + input('deplacementPrix', 'Déplacement (€)', { type:'number', ph:'30', attrs:' inputmode="numeric" min="0" max="500"', icon:'ph-car', hint:'0 si le déplacement est offert.' }) + '</div>' +
          '<div class="sec"><span class="lab">Tu travailles pour <small>(hôtels, conciergeries, gîtes : leurs demandes arrivent d’abord chez toi)</small></span><div class="chips">' + C.clienteles.map(function(c){ return chip('data-cl', c.k, c.l, st.clienteles.indexOf(c.k) >= 0, c.ic); }).join('') + '</div></div>';
      } else if (MENAGE) {
        h = '<h2 class="q">Ce que fait ton équipe</h2><p class="sub">Touche tout ce que tu proposes, puis tes prix.</p>' +
          '<div class="chips">' + C.prestations.map(function(p){ return chip('data-pr', p[0], p[1], st.prestations.indexOf(p[0]) >= 0, p[2]); }).join('') + '</div>' +
          '<div class="row2">' + input('tarifForfaitMin', 'Prix d’un ménage, à partir de (€)', { type:'number', ph:'45', attrs:' inputmode="numeric" min="0" max="999"', icon:'ph-tag', hint:'Affiché « dès 45 € » sur ta carte.' }) + input('tarifForfaitMax', 'Jusqu’à (€)', { type:'number', ph:'120', attrs:' inputmode="numeric" min="0" max="999"' }) + '</div>' +
          '<div class="row2">' + input('tarifHeure', 'Tarif horaire (€/h)', { type:'number', ph:'30', attrs:' inputmode="numeric" min="0" max="200"' }) + input('logementsGeres', 'Logements entretenus aujourd’hui', { type:'number', ph:'12', attrs:' inputmode="numeric" min="0" max="999"' }) + '</div>' +
'<div class="sec"><span class="lab">Tu travailles pour <small>(hôtels, conciergeries, gîtes : leurs demandes arrivent d’abord chez toi)</small></span><div class="chips">' + C.clienteles.map(function(c){ return chip('data-cl', c.k, c.l, st.clienteles.indexOf(c.k) >= 0, c.ic); }).join('') + '</div></div>' +
          '<div class="sec"><span class="lab">Délai pour réserver <small>(facultatif)</small></span><div class="chips">' + C.delais.map(function(d){ return chip('data-dl', d[0], d[1], st.delaiReservation === d[0], 'ph-clock'); }).join('') + '</div></div>';
      } else {
        h = '<h2 class="q">Tes options et tes prix</h2><p class="sub">Les hôtes filtrent l’annuaire par options : touche tout ce que tu proposes.</p>' +
          '<div class="chips">' + C.options.map(function(o){ return chip('data-op', o.k, o.l, st.options.indexOf(o.k) >= 0, o.ic); }).join('') + '</div>' +
'<div class="sec"><span class="lab">Tu travailles pour <small>(hôtels, conciergeries, gîtes : leurs demandes arrivent d’abord chez toi)</small></span><div class="chips">' + C.clienteles.map(function(c){ return chip('data-cl', c.k, c.l, st.clienteles.indexOf(c.k) >= 0, c.ic); }).join('') + '</div></div>' +
          '<div class="sec"><span class="lab">Ta spécialité <small>(facultatif)</small></span><div class="chips">' + C.specialites.map(function(v){ return chip('data-sp', v, v, st.specialite === v); }).join('') + '</div></div>' +
          '<div class="row2">' + input('tarifMin', 'Prix de départ d’une séance (€)', { type:'number', ph:'250', attrs:' inputmode="numeric" min="0" max="5000"', icon:'ph-tag', hint:'Affiché « dès 250 € » sur ta carte.' }) + input('tarifMax', 'Prix d’une grosse séance (€)', { type:'number', ph:'600', attrs:' inputmode="numeric" min="0" max="5000"' }) + '</div>' +
          tip('ph-drone', 'Pour les vues au drone, les hôtes te demanderont si tu es en règle avec l’aviation civile (DGAC).');
      }
    }
    else if (s.k === 'photos') {
      h = '<h2 class="q">Tes plus belles photos</h2><p class="sub">C’est ce que les hôtes regardent en premier. Une photo au moins, ' + L.max + ' au plus, la première est la photo principale. <b id="pcount">' + photos.length + ' / ' + L.max + ' photos</b></p>' +
        '<label class="drop" id="drop" tabindex="0"><i class="ph-bold ph-upload-simple"></i><b>Ajouter des photos</b><span>Touche ici ou glisse tes photos (JPEG ou PNG). Elles sont allégées automatiquement.</span><input type="file" id="pfile" accept="image/*" multiple hidden></label>' +
        '<div class="err" id="perr" role="alert"></div><div class="ph-grid" id="pgrid"></div>' +
        tip('ph-lightbulb', DEP ? 'Une installation propre, un avant / après, ton véhicule ou ton atelier : des photos réelles rassurent les hôtes.' : MENAGE ? 'Un logement impeccable après ton passage, un lit bien fait, ton équipe au travail : des photos réelles rassurent les hôtes.' : 'Mets en premier ta photo la plus lumineuse : c’est elle qui apparaît sur ta carte dans l’annuaire.');
    }
    else if (s.k === 'formules') {
      h = '<h2 class="q">Tes formules</h2><p class="sub">' + (DEP ? 'Par exemple « Intervention », « Contrat d’entretien », « Mise en service d’un logement ».' : MENAGE ? 'Par exemple « Studio », « T2 », « Grand ménage ».' : 'Par exemple « Essentiel », « Premium », « Photo + vidéo ».') + ' 3 au plus, avec un prix « à partir de » si tu veux.</p><div id="flist" style="display:grid;gap:10px"></div>' +
        '<button type="button" class="addbtn" id="fadd"><i class="ph-bold ph-plus"></i>Ajouter une formule</button>' +
        tip('ph-tag', 'Les hôtes comparent les prix : une formule claire avec ce qu’elle comprend donne envie de te contacter.');
    }
    else if (s.k === 'presentation') {
      h = '<h2 class="q">' + (MENAGE && !DEP ? 'Ton équipe en quelques mots' : 'Toi en quelques mots') + '</h2><p class="sub">C’est ce que les hôtes lisent en premier sur ta fiche.</p>' +
        '<div class="sec"><label for="bio">Présentation</label><textarea class="in" id="bio" maxlength="600" placeholder="' + esc(C.bioPh) + '">' + esc(st.bio) + '</textarea><span class="hint" id="biocount">' + st.bio.length + ' / 600 (20 au moins)</span></div>' +
        (BIZ
          ? input('siteUrl', 'Ton site', { ph:'monsite.fr', max:300, attrs:' inputmode="url" autocapitalize="off" spellcheck="false"' }) +
            input('instagramHandle', 'Instagram', { ph: DEP ? 'kb.depannage' : 'beeclean.lcd', max:50, hint:'Sans le @.' }) +
            '<div class="sec"><span class="lab">Langues parlées <small>(facultatif)</small></span><div class="chips">' + C.langues.map(function(l){ return chip('data-lg', l[0], l[1], st.langues.indexOf(l[0]) >= 0, 'ph-translate'); }).join('') + '</div></div>' +
            (DEP ? '' : '<label class="toggle"><input type="checkbox" id="assuranceRcPro"' + (st.assuranceRcPro ? ' checked' : '') + '><span>Mon équipe a une assurance responsabilité civile professionnelle</span></label>')
          : input('portfolioUrl', 'Ton site ou ton portfolio', { ph:'monsite.fr ou instagram.com/moncompte', max:300, attrs:' inputmode="url" autocapitalize="off" spellcheck="false"', hint:'Le bouton « Voir le portfolio » de ta fiche y mène.' }) +
            input('videoUrl', 'Lien vers tes vidéos', { ph:'youtube.com/watch?v=… ou ta chaîne, Vimeo, Instagram', max:300, attrs:' inputmode="url" autocapitalize="off" spellcheck="false"', hint:'Une vidéo YouTube ou Vimeo se lit directement en haut de ta fiche.' }) +
            input('instagramHandle', 'Instagram', { ph:'marie.photo', max:50, hint:'Sans le @.' })) +
        '<div class="err" id="err" role="alert"></div>';
    }
    else if (s.k === 'contact') {
      h = '<h2 class="q">Ton compte</h2><p class="sub">Pour gérer ta fiche et recevoir les demandes des hôtes.</p>' +
        '<div class="row2">' + input('prenom', 'Prénom', { req:true, max:60, attrs:' autocomplete="given-name"', icon:'ph-user' }) + input('nom', 'Nom', { req:true, max:80, attrs:' autocomplete="family-name"' }) + '</div>' +
        (BIZ ? input('pseudo', 'Nom de ton entreprise', { max:100, ph: DEP ? 'KB Dépannage' : 'Bee Clean Marseille', hint:'C’est lui que verront les hôtes. Sinon, ton nom.' }) : '') +
        input('telephone', 'Téléphone', { req:true, type:'tel', max:30, ph:'06 12 34 56 78', attrs:' autocomplete="tel"', icon:'ph-phone', hint: gratuit() ? 'Avec la formule gratuite, ton numéro n’est pas affiché sur ta fiche. Un numéro ne sert qu’à un seul compte.' : 'Un numéro ne sert qu’à un seul compte.' }) +
        input('siret', 'SIRET', { req:true, ph:'14 chiffres', max:20, attrs:' inputmode="numeric" autocomplete="off"', icon:'ph-identification-card', hint:'Vérifié auprès de l’INSEE (répertoire Sirene). Si tu es entrepreneur individuel, il doit être à ton nom.' }) +
        '<label class="toggle" id="telvis"' + (st.telephone.trim() && !gratuit() ? '' : ' hidden') + '><input type="checkbox" id="telephonePublic"' + (st.telephonePublic ? ' checked' : '') + '><span>Afficher mon numéro sur ma fiche<small>Les hôtes peuvent t’appeler directement (bouton « Appeler »). Tu peux le retirer quand tu veux depuis ton espace.</small></span></label>' +
        input('email', 'E-mail pro', { req:true, type:'email', max:200, ph: DEP ? 'contact@kb-depannage.fr' : MENAGE ? 'contact@beeclean.fr' : 'marie@studio-photo.fr', attrs:' autocomplete="email" inputmode="email"', icon:'ph-envelope-simple', hint:'Les demandes des hôtes arrivent ici. C’est aussi ton identifiant.' }) +
        '<div class="sec"><label for="password">Mot de passe</label><div class="pw"><input class="in" type="password" id="password" minlength="8" autocomplete="new-password" placeholder="8 caractères minimum" value="' + esc(st.password) + '"><button type="button" class="pw-eye" id="pweye" aria-label="Afficher le mot de passe"><i class="ph-bold ph-eye"></i></button></div><span class="hint">Pour modifier ta fiche quand tu veux sur app.guidhote.fr.</span></div>' +
        '<div class="vok" id="vok"><i class="ph-bold ph-check-circle"></i>SIRET et téléphone vérifiés</div><div class="err" id="err" role="alert"></div>';
    }
    else if (s.k === 'recap') {
      var p = minPrice();
      if (!st.parrain) st.parrain = parrainCode();
      var tags = DEP
        ? st.specialites.map(specLabel)
        : MENAGE
        ? st.prestations.map(function(k){ var x = C.prestations.filter(function(y){ return y[0] === k; })[0]; return x ? x[1] : ''; })
        : st.options.map(function(k){ var o = C.options.filter(function(x){ return x.k === k; })[0]; return o ? o.l : ''; });
      var miss = [];
      if (!photos.length) miss.push('des photos');
      if (!st.formules.length && !p) miss.push('un prix');
      if (st.bio.trim().length < 60) miss.push('une présentation');
      var visible = photos.length > 0 && st.bio.trim().length >= 20;
      h = '<h2 class="q">Ta fiche est prête, ' + esc(st.prenom.trim()) + '</h2><p class="sub">La voici telle que les hôtes la verront. Touche une étape pour la corriger.</p>' +
        '<div class="fiche"><div class="cov" style="' + (photos.length ? 'background-image:url(' + photos[0].full + ')' : '') + '">' + (photos.length ? '' : esc(initials(displayName()))) + '</div><div class="fb2">' +
        '<div class="nm">' + esc(displayName()) + '</div><div class="mt">' + esc(metierLabel()) + ' · ' + esc(zoneText()) + '</div>' +
        (tags.filter(Boolean).length ? '<div class="tags">' + tags.filter(Boolean).map(function(t){ return '<span>' + esc(t) + '</span>'; }).join('') + '</div>' : '') +
        (photos.length > 1 ? '<div class="thumbs">' + photos.slice(1, 6).map(function(x){ return '<div style="background-image:url(' + x.thumb + ')"></div>'; }).join('') + '</div>' : '') +
        (st.bio.trim() ? '<div class="bio">' + esc(st.bio.trim().slice(0, 260)) + (st.bio.trim().length > 260 ? '…' : '') + '</div>' : '') +
        '<div class="rows">' +
          (st.formules.length ? st.formules.map(function(f){ return '<div><span>' + esc(f.nom) + '</span><span>' + (parseInt(f.prix, 10) > 0 ? 'dès ' + parseInt(f.prix, 10) + ' €' : '<span class="no">sur devis</span>') + '</span></div>'; }).join('') : '<div><span>Prix</span><span' + (p ? '' : ' class="no"') + '>' + (p ? 'dès ' + p + ' €' : 'sur devis') + '</span></div>') +
          '<div><span>Téléphone</span><span' + (st.telephonePublic && !gratuit() ? '' : ' class="no"') + '>' + (gratuit() ? 'non affiché (formule gratuite)' : st.telephonePublic ? esc(st.telephone.trim()) + ' (bouton Appeler)' : 'non affiché') + '</span></div>' +
          '<div><span>Formule</span><span>' + (gratuit() ? 'Gratuit, première demande offerte' : 'Fondateur, 39,98 € TTC / an à vie') + '</span></div>' +
          '<div><span>Contact</span><span>' + esc(st.email.trim()) + '</span></div>' +
        '</div>' +
        (!visible ? '<div class="ready"><i class="ph-bold ph-eye-slash"></i>Ta fiche apparaîtra dans l’annuaire et recevra des demandes dès qu’elle aura ' + (!photos.length && st.bio.trim().length < 20 ? 'une photo et une présentation' : !photos.length ? 'une photo' : 'une présentation') + ' (20 caractères au moins). Ajoute-' + (!photos.length && st.bio.trim().length < 20 ? 'les' : 'la') + ' maintenant ou depuis ton espace.</div>' : '') +
        (miss.length ? '<div class="ready"><i class="ph-bold ph-lightbulb"></i>Pour plus de demandes, ajoute ' + miss.join(', ') + '. Tu peux aussi le faire après, depuis ton espace.</div>' : '<div class="ready ok"><i class="ph-bold ph-check-circle"></i>Fiche complète : les hôtes ont tout pour te contacter.</div>') +
        '</div></div>' +
        // Code de parrainage (07/12/2026, Jason) : déjà rempli quand on arrive par le lien d'un pro
        input('parrain', 'Code de parrainage', { max:12, ph:'k7m4xq2p', icon:'ph-gift', attrs:' autocomplete="off" autocapitalize="off" spellcheck="false"', hint:'Un pro de l’annuaire t’a invité ? Son code est à la fin de son lien. Arrivé par son lien, il est déjà rempli. En Standard, tu as 20 % sur ta première année.' }) +
        '<div class="chips">' + STEPS.slice(0, STEPS.length - 1).map(function(x, i){ return '<button type="button" class="chip" data-goto="' + i + '"><i class="ph-bold ph-pencil-simple"></i>' + esc(x.l) + '</button>'; }).join('') + '</div>' +
        (gratuit()
          ? '<div class="secure"><span><i class="ph-bold ph-check"></i>Sans carte bancaire</span><span><i class="ph-bold ph-paper-plane-tilt"></i>Première demande offerte</span><span><i class="ph-bold ph-lock-key"></i>79,98 € / an quand tu veux</span></div>'
          : '<div class="secure"><span><i class="ph-bold ph-shield-check"></i>Paiement sécurisé par Stripe</span><span><i class="ph-bold ph-clock"></i>En ligne dès que ta fiche est complète</span><span><i class="ph-bold ph-check"></i>Résiliable à tout moment</span></div>') +
        '<p class="legal">' + (gratuit() ? 'Une fois ta fiche créée' : 'Après le paiement') + ', tu arrives directement dans ton espace, connecté. En continuant, tu acceptes les <a href="/cgvu">CGV / CGU</a> et la <a href="/politique-de-confidentialite#annuaire">politique de confidentialité</a>.</p>' +
        '<div class="err" id="err" role="alert"></div>';
    }
    fb.className = 'fb';
    fb.innerHTML = resume + h;
    fb.style.animation = 'none'; void fb.offsetWidth; fb.style.animation = '';
    footer(); bind(); paintSide();
    if (s.k === 'zone' && window.jmSuggest) window.jmSuggest.scan(fb);
    if (s.k === 'photos') paintPhotos();
    if (s.k === 'formules') paintFormules();
    if (focus !== false) {
      var q = fb.querySelector('.q'); if (q) { q.setAttribute('tabindex', '-1'); q.focus({ preventScroll: true }); }
      var top = document.getElementById('flow').getBoundingClientRect().top + window.scrollY - 76;
      if (window.scrollY > top) window.scrollTo({ top: top, behavior: 'smooth' });
    }
    save();
  }

  function paintFormules(){
    var box = document.getElementById('flist'); if (!box) return;
    box.innerHTML = st.formules.map(function(f, i){
      return '<div class="fm"><div class="fm-top"><input class="in" data-fn="' + i + '" maxlength="40" placeholder="Nom de la formule" value="' + esc(f.nom) + '" aria-label="Nom de la formule"><input class="in" data-fp="' + i + '" inputmode="numeric" maxlength="6" placeholder="Prix €" value="' + esc(f.prix) + '" aria-label="Prix à partir de"><button type="button" class="del" data-fx="' + i + '" aria-label="Retirer la formule"><i class="ph-bold ph-trash"></i></button></div>' +
        '<input class="in" data-fd="' + i + '" maxlength="120" placeholder="Ce qu’elle comprend (ex. 20 photos retouchées, livraison 48 h)" value="' + esc(f.detail) + '" aria-label="Ce qu’elle comprend"></div>';
    }).join('');
    var add = document.getElementById('fadd'); if (add) add.style.display = st.formules.length >= 3 ? 'none' : '';
    [['data-fn','nom'],['data-fp','prix'],['data-fd','detail']].forEach(function(a){
      [].forEach.call(box.querySelectorAll('[' + a[0] + ']'), function(el){ el.oninput = function(){ var i = Number(el.getAttribute(a[0])); st.formules[i][a[1]] = a[1] === 'prix' ? el.value.replace(/[^\\d]/g, '') : el.value; if (a[1] === 'prix' && el.value !== st.formules[i].prix) el.value = st.formules[i].prix; paintSide(); save(); }; });
    });
    [].forEach.call(box.querySelectorAll('[data-fx]'), function(b){ b.onclick = function(){ st.formules.splice(Number(b.getAttribute('data-fx')), 1); paintFormules(); paintSide(); save(); }; });
  }

  function footer(){
    var s = STEPS[step];
    var last = s.k === 'recap';
    ff.innerHTML = (step > 0 ? '<button type="button" class="ghost" id="back" aria-label="Étape précédente"><i class="ph-bold ph-arrow-left"></i></button>' : '') +
      (s.opt && !filled(s.k) ? '<button type="button" class="skip" id="skip">Plus tard</button>' : '') +
      '<button type="button" class="btn' + (last ? ' pay' : '') + '" id="next">' + (last ? (gratuit() ? '<i class="ph-bold ph-check"></i>Créer ma fiche gratuite' : '<i class="ph-bold ph-lock-key"></i>Payer 39,98 € et créer ma fiche') : 'Continuer<i class="ph-bold ph-arrow-right"></i>') + '</button>';
    var b = document.getElementById('back'); if (b) b.onclick = function(){ go(step - 1); };
    var sk = document.getElementById('skip'); if (sk) sk.onclick = function(){ go(step + 1); };
    document.getElementById('next').onclick = next;
    refreshNext();
  }
  function filled(k){
    if (k === 'photos') return photos.length > 0;
    if (k === 'formules') return st.formules.some(function(f){ return f.nom.trim(); });
    if (k === 'presentation') return !!st.bio.trim();
    return true;
  }
  function canNext(){
    var k = STEPS[step].k;
    if (k === 'formule') return st.formule === 'gratuit' || (st.formule === 'fondateur' && !complet());
    if (k === 'metier') return !!st.metier;
    if (k === 'equipe') return !!st.equipeType;
    if (k === 'specialites') return st.specialites.length > 0;
    if (k === 'zone') return st.ville.trim().length >= 2;
    if (k === 'photos') return photos.length > 0 && !photos.some(function(p){ return p.busy; });
    if (k === 'presentation') return st.bio.trim().length >= 20;
    if (k === 'recap') return !sending;
    return true;
  }
  function refreshNext(){ var n = document.getElementById('next'); if (n) n.disabled = !canNext(); var sk = document.getElementById('skip'); if (sk && filled(STEPS[step].k)) sk.remove(); }
  function showErr(msg, focusId){ var e = document.getElementById('err'); if (e) { e.textContent = msg; e.classList.add('show'); } if (focusId) { var el = document.getElementById(focusId); if (el) el.focus(); } return false; }
  function check(){
    var k = STEPS[step].k;
    if (k === 'presentation' && !BIZ) {
      st.portfolioUrl = normUrl(st.portfolioUrl); st.videoUrl = normUrl(st.videoUrl);
      if (!photos.length && !st.portfolioUrl) return showErr('Ajoute des photos à l’étape précédente, ou le lien de ton site ou de ton portfolio.', 'portfolioUrl');
      if (st.portfolioUrl && !urlOk(st.portfolioUrl)) return showErr('Ton site ou ton portfolio : ce lien ne ressemble pas à une adresse de site (exemple : monsite.fr ou instagram.com/moncompte).', 'portfolioUrl');
      if (st.videoUrl && !urlOk(st.videoUrl)) return showErr('Le lien vers tes vidéos ne ressemble pas à une adresse de site (exemple : youtube.com/@toncompte).', 'videoUrl');
    }
    if (k === 'presentation' && BIZ) {
      st.siteUrl = normUrl(st.siteUrl);
      if (st.siteUrl && !urlOk(st.siteUrl)) return showErr('Ton site : ce lien ne ressemble pas à une adresse de site (exemple : monsite.fr).', 'siteUrl');
    }
    if (k === 'contact') {
      if (!st.prenom.trim()) return showErr('Indique ton prénom.', 'prenom');
      if (!st.nom.trim()) return showErr('Indique ton nom.', 'nom');
      if (st.telephone.replace(/[^\\d]/g, '').length < 9) return showErr('Ce numéro de téléphone n’est pas valable. Exemple : 06 12 34 56 78.', 'telephone');
      if (!/^\\d{14}$/.test(st.siret.replace(/[\\s.]/g, ''))) return showErr('Le SIRET fait 14 chiffres. Tu le trouves sur ton avis de situation INSEE ou sur annuaire-entreprises.data.gouv.fr.', 'siret');
      if (!validEmail(st.email)) return showErr('E-mail pro : cette adresse e-mail semble incomplète (exemple : prenom@domaine.fr).', 'email');
      if (st.password.length < 8) return showErr('Le mot de passe doit faire au moins 8 caractères.', 'password');
    }
    return true;
  }
  function next(){
    if (!canNext() || !check()) return;
    if (STEPS[step].k === 'recap') return send();
    if (STEPS[step].k === 'contact') return verifier(function(){ go(step + 1); });
    go(step + 1);
  }
  function go(i, fromPop){
    step = Math.max(0, Math.min(i, STEPS.length - 1));
    // Le récapitulatif exige les étapes obligatoires
    if (STEPS[step].k === 'recap' && (!st.prenom.trim() || !st.nom.trim() || !st.telephone.trim() || !st.siret.trim() || !validEmail(st.email) || st.password.length < 8)) step = STEPS.map(function(x){ return x.k; }).indexOf('contact');
    if (step > 0 && (!st.formule || (st.formule === 'fondateur' && complet()))) step = Math.min(step, STEPS.map(function(x){ return x.k; }).indexOf('formule'));
    // Photo et présentation obligatoires (09/12/2026) : un brouillon repris n'a plus ses photos
    var ks = STEPS.map(function(x){ return x.k; });
    if (step > ks.indexOf('photos') && !photos.length) step = ks.indexOf('photos');
    else if (step > ks.indexOf('presentation') && st.bio.trim().length < 20) step = ks.indexOf('presentation');
    if (!fromPop) try { history.pushState({ s: step }, '', location.pathname + location.search); } catch (e) {}
    render();
  }
  // Vérification en direct (registre et INSEE), rien n'est créé : avant de quitter « Ton compte »
  function idKey(){ return [st.prenom.trim(), st.nom.trim(), st.telephone.trim(), st.siret.replace(/[\\s.]/g, ''), st.email.trim().toLowerCase()].join('|'); }
  function verifier(then){
    if (verifOk && verifOk === idKey()) return then();
    var n = document.getElementById('next'); if (n) { n.disabled = true; n.innerHTML = '<i class="ph-bold ph-spinner"></i>Vérification de ton SIRET…'; }
    var key = idKey();
    fetch(C.api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'verifier', prenom: st.prenom.trim(), nom: st.nom.trim(), telephone: st.telephone.trim(), siret: st.siret.replace(/[\\s.]/g, ''), email: st.email.trim() }) })
      .then(function(r){ return r.json().catch(function(){ return {}; }).then(function(b){ return { ok: r.ok, b: b }; }); })
      .then(function(x){
        footer();
        if (x.ok) { verifOk = key; var v = document.getElementById('vok'); if (v) v.classList.add('show'); setTimeout(then, 450); return; }
        showErr(x.b.error || 'Vérification impossible pour le moment. Réessaie dans un instant.', x.b.champ && document.getElementById(x.b.champ) ? x.b.champ : null);
      })
      .catch(function(){ footer(); showErr('Vérification impossible pour le moment. Vérifie ta connexion internet et réessaie.'); });
  }

  window.addEventListener('popstate', function(e){ if (finished || sending) return; step = e.state && typeof e.state.s === 'number' ? e.state.s : 0; render(); });

  function toggleIn(list, v){ var i = list.indexOf(v); if (i >= 0) list.splice(i, 1); else list.push(v); return i < 0; }
  function bindChips(attr, fn){ [].forEach.call(fb.querySelectorAll('[' + attr + ']'), function(c){ c.onclick = function(){ fn(c.getAttribute(attr), c); paintSide(); save(); refreshNext(); }; }); }
  function setOn(attr, isOn){ [].forEach.call(fb.querySelectorAll('[' + attr + ']'), function(x){ var on = isOn(x.getAttribute(attr)); x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); }

  function bind(){
    var k = STEPS[step].k;
    var rs = document.getElementById('resume'); if (rs) rs.onclick = function(){ var d = readDraft() || draft0; if (!d) return; draft0 = null; st = Object.assign(blank(), d.st, { password:'' }); go(Math.min(d.step, STEPS.length - 1)); };
    var fr = document.getElementById('fresh'); if (fr) fr.onclick = function(){ clearDraft(); draft0 = null; st = blank(); prefill(); photos = []; render(); };
    [].forEach.call(fb.querySelectorAll('.fcard[data-f]'), function(b){ b.onclick = function(){ if (b.disabled) return; st.formule = b.getAttribute('data-f'); [].forEach.call(fb.querySelectorAll('.fcard'), function(x){ var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); save(); refreshNext(); setTimeout(function(){ go(step + 1); }, 220); }; });
    [].forEach.call(fb.querySelectorAll('.bigc[data-m]'), function(b){ b.onclick = function(){ st.metier = b.getAttribute('data-m'); [].forEach.call(fb.querySelectorAll('.bigc'), function(x){ x.classList.toggle('on', x === b); }); paintSide(); save(); setTimeout(function(){ go(step + 1); }, 220); }; });
    if (k === 'equipe') [].forEach.call(fb.querySelectorAll('.opt[data-v]'), function(b){ b.onclick = function(){ st.equipeType = b.getAttribute('data-v'); [].forEach.call(fb.querySelectorAll('.opt'), function(x){ var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); paintSide(); save(); setTimeout(function(){ go(step + 1); }, 220); }; });
    // Zone
    var pa = document.getElementById('parrain');
    if (pa) pa.addEventListener('input', function(){ var v = pa.value.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12); if (v !== pa.value) pa.value = v; st.parrain = v; save(); });
    var vi = document.getElementById('ville');
    function zone(){ var z = document.getElementById('zbox'), t = document.getElementById('ztext'); if (!z) return; z.hidden = !zoneText(); t.textContent = zoneText(); }
    if (vi) { var up = function(){ st.ville = vi.value.slice(0, 80); zone(); refreshNext(); paintSide(); save(); }; vi.addEventListener('input', up); vi.addEventListener('change', up); }
    bindChips('data-r', function(v){ st.rayon = v; setOn('data-r', function(x){ return x === st.rayon; }); zone(); });
    var vadd = document.getElementById('vadd'), vbtn = document.getElementById('vbtn');
    function addVille(){ var v = (vadd.value || '').trim().slice(0, 40); if (!v) return; var key = function(s){ return s.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, ''); };
      if (key(v) !== key(st.ville.trim()) && !st.villes.some(function(x){ return key(x) === key(v); }) && st.villes.length < 10) st.villes.push(v);
      vadd.value = ''; paintVilles(); zone(); paintSide(); save();
      // Sur téléphone, le champ ouvre la liste des villes en plein écran : pas de focus, sinon elle se rouvre aussitôt
      if (!window.matchMedia('(max-width: 640px)').matches) vadd.focus(); }
    function paintVilles(){ var l = document.getElementById('vlist'); l.innerHTML = st.villes.map(function(v, i){ return '<button type="button" class="chip on" data-vx="' + i + '">' + esc(v) + '<i class="ph-bold ph-x x"></i></button>'; }).join('');
      [].forEach.call(l.querySelectorAll('[data-vx]'), function(c){ c.onclick = function(){ st.villes.splice(Number(c.getAttribute('data-vx')), 1); paintVilles(); zone(); paintSide(); save(); }; }); }
    if (vbtn) { vbtn.onclick = addVille; vadd.addEventListener('keydown', function(e){ if (e.key === 'Enter') { e.preventDefault(); addVille(); } }); vadd.addEventListener('change', function(){ if (vadd.value.trim()) addVille(); }); paintVilles(); }
    // Offre
    bindChips('data-cl', function(v){ toggleIn(st.clienteles, v); setOn('data-cl', function(x){ return st.clienteles.indexOf(x) >= 0; }); });
    bindChips('data-op', function(v){ toggleIn(st.options, v); setOn('data-op', function(x){ return st.options.indexOf(x) >= 0; }); });
    bindChips('data-sp', function(v){ st.specialite = st.specialite === v ? '' : v; setOn('data-sp', function(x){ return x === st.specialite; }); });
    bindChips('data-pr', function(v){ toggleIn(st.prestations, v); setOn('data-pr', function(x){ return st.prestations.indexOf(x) >= 0; }); });
    bindChips('data-dl', function(v){ st.delaiReservation = st.delaiReservation === v ? '' : v; setOn('data-dl', function(x){ return x === st.delaiReservation; }); });
    bindChips('data-spc', function(v){ toggleIn(st.specialites, v); setOn('data-spc', function(x){ return st.specialites.indexOf(x) >= 0; }); });
    bindChips('data-di', function(v){ st.delaiIntervention = st.delaiIntervention === v ? '' : v; setOn('data-di', function(x){ return x === st.delaiIntervention; }); });
    bindChips('data-dp', function(v){ toggleIn(st.disponibilites, v); setOn('data-dp', function(x){ return st.disponibilites.indexOf(x) >= 0; }); });
    bindChips('data-lg', function(v){ toggleIn(st.langues, v); setOn('data-lg', function(x){ return st.langues.indexOf(x) >= 0; }); });
    // Champs texte
    ['tarifMin','tarifMax','tarifForfaitMin','tarifForfaitMax','tarifHeure','deplacementPrix','logementsGeres','portfolioUrl','videoUrl','instagramHandle','siteUrl','siret','prenom','nom','pseudo','telephone','email','password'].forEach(function(id){
      var el = document.getElementById(id); if (!el) return;
      el.oninput = function(){ st[id] = el.value; var e = document.getElementById('err'); if (e) e.classList.remove('show'); if (id === 'telephone') { var tv = document.getElementById('telvis'); if (tv) tv.hidden = !el.value.trim() || gratuit(); } var vk = document.getElementById('vok'); if (vk) vk.classList.toggle('show', !!verifOk && verifOk === idKey()); paintSide(); refreshNext(); save(); };
      if (el.getAttribute('inputmode') === 'url') el.onblur = function(){ el.value = normUrl(el.value); st[id] = el.value; save(); };
      el.onkeydown = function(e){ if (e.key === 'Enter') { e.preventDefault(); next(); } };
    });
    var bio = document.getElementById('bio'); if (bio) bio.oninput = function(){ st.bio = bio.value.slice(0, 600); document.getElementById('biocount').textContent = st.bio.length + ' / 600 (20 au moins)'; paintSide(); refreshNext(); save(); };
    var tp = document.getElementById('telephonePublic'); if (tp) tp.onchange = function(){ st.telephonePublic = tp.checked; save(); };
    var rc = document.getElementById('assuranceRcPro'); if (rc) rc.onchange = function(){ st.assuranceRcPro = rc.checked; save(); };
    var eye = document.getElementById('pweye'); if (eye) eye.onclick = function(){ var i = document.getElementById('password'), show = i.type === 'password'; i.type = show ? 'text' : 'password'; eye.innerHTML = show ? '<i class="ph-bold ph-eye-slash"></i>' : '<i class="ph-bold ph-eye"></i>'; eye.setAttribute('aria-label', show ? 'Masquer le mot de passe' : 'Afficher le mot de passe'); };
    // Photos
    var pf = document.getElementById('pfile'), dz = document.getElementById('drop');
    if (pf) {
      pf.onchange = function(){ addFiles(pf.files); pf.value = ''; };
      dz.onkeydown = function(e){ if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pf.click(); } };
      dz.ondragover = function(e){ e.preventDefault(); dz.classList.add('over'); };
      dz.ondragleave = function(){ dz.classList.remove('over'); };
      dz.ondrop = function(e){ e.preventDefault(); dz.classList.remove('over'); addFiles(e.dataTransfer.files); };
    }
    // Formules
    var fa = document.getElementById('fadd'); if (fa) fa.onclick = function(){ if (st.formules.length >= 3) return; st.formules.push({ nom:'', prix:'', detail:'' }); paintFormules(); refreshNext(); var last = document.querySelector('[data-fn="' + (st.formules.length - 1) + '"]'); if (last) last.focus(); };
    [].forEach.call(fb.querySelectorAll('[data-goto]'), function(c){ c.onclick = function(){ go(Number(c.getAttribute('data-goto'))); }; });
  }

  // ── Envoi : la fiche, puis les photos une par une, puis le paiement ──
  function acq(){ try { return window.__jmAcq || JSON.parse(localStorage.getItem('jm_acq') || sessionStorage.getItem('jm_acq') || 'null'); } catch (e) { return null; } }
  function payload(){
    var zone = st.rayon ? st.ville.trim() + ' + ' + st.rayon + ' km' : '';
    var d = { t: t0, website: document.getElementById('website').value, acq: acq(),
      formule: st.formule, prenom: st.prenom.trim(), nom: st.nom.trim(), fullName: fullName(), siret: st.siret.replace(/[\\s.]/g, ''),
      email: st.email.trim(), password: st.password, telephone: st.telephone.trim(), telephonePublic: !!(st.telephonePublic && st.telephone.trim() && !gratuit()),
      ville: st.ville.trim(), zoneCouverte: zone, villesCouvertes: st.villes, instagramHandle: st.instagramHandle.trim().replace(/^@/, ''), bio: st.bio.trim(),
      formules: st.formules.filter(function(f){ return f.nom.trim(); }).map(function(f){ return { nom: f.nom.trim(), prix: parseInt(f.prix, 10) || null, detail: f.detail.trim() }; }),
      clienteles: st.clienteles, photoCount: photos.length };
    if (DEP) {
      d.pseudo = st.pseudo.trim(); d.specialites = st.specialites; d.disponibilites = st.disponibilites; d.delaiIntervention = st.delaiIntervention; d.langues = st.langues;
      d.tarifHeure = st.tarifHeure; d.deplacementPrix = st.deplacementPrix; d.siteUrl = st.siteUrl;
    } else if (MENAGE) {
      d.pseudo = st.pseudo.trim(); d.equipeType = st.equipeType; d.delaiReservation = st.delaiReservation; d.prestations = st.prestations; d.langues = st.langues;
      d.tarifForfaitMin = st.tarifForfaitMin; d.tarifForfaitMax = st.tarifForfaitMax; d.tarifHeure = st.tarifHeure; d.logementsGeres = st.logementsGeres;
      d.siteUrl = st.siteUrl; d.assuranceRcPro = st.assuranceRcPro;
    } else {
      d.metier = st.metier || 'photo'; d.options = st.options; d.specialite = st.specialite; d.tarifMin = st.tarifMin; d.tarifMax = st.tarifMax;
      d.portfolioUrl = st.portfolioUrl; d.videoUrl = st.videoUrl;
    }
    var pr = String(st.parrain || '').trim().toLowerCase(); if (/^[a-z0-9]{6,12}$/.test(pr)) d.parrain = pr;
    var rv = revendicationJeton(); if (rv) d.revendication = rv;
    return d;
  }
  // Parrainage entre pros (06/12/2026) : ?parrain=<code> gardé 30 jours dans le navigateur
  function parrainCode(){
    try {
      var q = (new URLSearchParams(location.search).get('parrain') || '').toLowerCase();
      if (/^[a-z0-9]{6,12}$/.test(q)) { localStorage.setItem('jm_parrain', JSON.stringify({ c: q, at: Date.now() })); return q; }
      var v = JSON.parse(localStorage.getItem('jm_parrain') || 'null');
      return v && /^[a-z0-9]{6,12}$/.test(v.c) && Date.now() - v.at < 30 * 864e5 ? v.c : '';
    } catch (e) { return ''; }
  }
  parrainCode();
  // Fiche non revendiquée (14/12/2026) : ?revendication=<jeton reçu par e-mail> gardé 30 jours
  function revendicationJeton(){
    var re = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
    try {
      var q = (new URLSearchParams(location.search).get('revendication') || '').toLowerCase();
      if (re.test(q)) { localStorage.setItem('jm_revendication', JSON.stringify({ t: q, at: Date.now() })); return q; }
      var v = JSON.parse(localStorage.getItem('jm_revendication') || 'null');
      return v && re.test(v.t) && Date.now() - v.at < 30 * 864e5 ? v.t : '';
    } catch (e) { return ''; }
  }
  revendicationJeton();
  function sendingScreen(title, sub, pct){
    fh.hidden = true; ff.innerHTML = '';
    fb.innerHTML = '<div class="sending"><i class="ph-bold ph-spinner"></i><h2 class="q">' + title + '</h2><p class="sub" style="margin:0">' + sub + '</p>' + (pct != null ? '<div class="pbar"><span style="width:' + pct + '%"></span></div>' : '') + '</div>';
  }
  // Erreur du serveur : retour à l'étape du champ en cause (formule, identité) ou au récapitulatif
  function backToRecap(msg, champ){
    sending = false;
    var ks = STEPS.map(function(x){ return x.k; });
    if (champ === 'formule') { C.placesN = 0; st.formule = ''; step = ks.indexOf('formule'); }
    else if (['prenom', 'nom', 'telephone', 'siret', 'email'].indexOf(champ) >= 0) { verifOk = ''; step = ks.indexOf('contact'); }
    else if (champ === 'photos') step = ks.indexOf('photos');
    else if (champ === 'bio') step = ks.indexOf('presentation');
    else step = STEPS.length - 1;
    render(false); showErr(msg, champ && champ !== 'formule' ? champ : null);
  }
  function send(){
    sending = true; refreshNext();
    sendingScreen('Création de ta fiche…', 'Quelques secondes.', null);
    var ctrl = new AbortController(), timer = setTimeout(function(){ ctrl.abort(); }, 30000);
    fetch(C.api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload()), signal: ctrl.signal })
      .then(function(r){ clearTimeout(timer); return r.json().catch(function(){ return {}; }).then(function(b){ if (!r.ok) { var e = new Error(b.error || 'Le serveur n’a pas pu enregistrer ta fiche. Réessaie dans un instant.'); e.champ = b.champ || (b.placesEpuisees ? 'formule' : null); throw e; } return b; }); })
      .then(function(b){
        if (!(gratuit() ? b.loginUrl : b.checkoutUrl)) throw new Error(gratuit() ? 'Ta fiche est créée : connecte-toi sur app.guidhote.fr avec ton e-mail et ton mot de passe.' : 'Le paiement n’a pas pu être préparé. Écris-moi à contact@guidhote.fr, je règle ça vite.');
        finished = true; clearDraft();
        if (!b.photoSig || !photos.length) return b;
        // Photos une par une (la dernière prise en compte si une échoue : le reste suit)
        var done = 0, failed = 0;
        return photos.reduce(function(chain, p, i){
          return chain.then(function(){
            sendingScreen('Envoi de tes photos…', 'Photo ' + (i + 1) + ' sur ' + photos.length + '. Ne ferme pas la page.', Math.round(i / photos.length * 100));
            return fetch(C.api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'photo', ficheId: b.ficheId, sig: b.photoSig, full: p.full, thumb: p.thumb }) })
              .then(function(r){ if (r.ok) done++; else failed++; }).catch(function(){ failed++; });
          });
        }, Promise.resolve()).then(function(){ b.photosFailed = failed; return b; });
      })
      .then(function(b){
        var rate = b.photosFailed ? b.photosFailed + ' photo' + (b.photosFailed > 1 ? 's n’ont' : ' n’a') + ' pas pu partir : tu pourras l’ajouter depuis ton espace.' : '';
        sendingScreen(gratuit() ? 'Direction ton espace…' : 'Direction le paiement sécurisé…', rate || (gratuit() ? 'Ta fiche est créée.' : 'Ta fiche est prête, il ne reste que le paiement.'), 100);
        setTimeout(function(){ location.assign(gratuit() ? b.loginUrl : b.checkoutUrl); }, b.photosFailed ? 2200 : 400);
      })
      .catch(function(e){ clearTimeout(timer); if (finished) { fh.hidden = true; ff.innerHTML = ''; fb.innerHTML = '<div class="sending"><h2 class="q">Ta fiche est créée</h2><p class="sub">' + esc(e.message) + '</p><p class="sub"><a href="https://app.guidhote.fr/auth/login">Me connecter</a></p></div>'; return; } backToRecap(e && e.name === 'AbortError' ? 'Le serveur met trop de temps à répondre. Réessaie, ou écris à contact@guidhote.fr.' : (e.message || 'Connexion impossible. Vérifie ta connexion internet et réessaie.'), e && e.champ); });
  }

  // Places Fondateur restantes (rien d'affiché si l'API ne répond pas)
  fetch('/api/annuaire-places').then(function(r){ return r.ok ? r.json() : null; }).then(function(d){
    var n = d && d[C.places];
    if (typeof n !== 'number' || n === C.placesN) return;
    C.placesN = n;
    document.querySelector('#places span').textContent = n <= 0 ? 'Les ' + C.quota + ' places sont prises' : 'Il reste ' + n + ' place' + (n > 1 ? 's' : '') + ' sur ' + C.quota;
    if (STEPS[step].k === 'formule') render(false);
  }).catch(function(){});

  // Départ : ?ville= préremplit (liens des e-mails et pages de ville), ?nom= pour une fiche à revendiquer
  try { prefill(); } catch (e) {}
  try { history.replaceState({ s: 0 }, '', location.pathname + location.search); } catch (e) {}
  render(false);
})();
</script>
<script defer src="/footer.js"></script>
<script src="/cookie-banner.js" defer></script>
<script src="/suggestions.js" defer></script>
</body>
</html>
`
}

const TABLE_PLACES = { photographers: 'photographers', cleaners: 'cleaners', depannage: 'depannage_pros' }
for (const cfg of [PHOTO, MENAGE, DEPANNAGE]) {
  if (cfg.title.length > 60) throw new Error(`Titre trop long (${cfg.title.length}) : ${cfg.title}`)
  const placesN = await placesRestantes(TABLE_PLACES[cfg.placesKey])
  const html = page(cfg, placesN)
  if (html.includes('—')) throw new Error('Tiret cadratin dans la page ' + cfg.key)
  fs.mkdirSync(path.join(ROOT, 'annuaires', cfg.dir, 'inscription'), { recursive: true })
  fs.writeFileSync(path.join(ROOT, 'annuaires', cfg.dir, 'inscription', 'index.html'), html, 'utf8')
  console.log(`[inscription-pros] annuaires/${cfg.dir}/inscription (places : ${placesN == null ? 'non comptées' : placesN})`)
}
