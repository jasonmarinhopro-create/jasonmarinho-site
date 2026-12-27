#!/usr/bin/env node
// Fiches d'exemple (photographe et équipe de ménage), générées par le MÊME
// gabarit que les vraies fiches (buildFichePage de build-photographers.mjs et
// build-cleaners.mjs), avec des données fictives : elles restent identiques
// aux vraies fiches quand le gabarit change. Ajouts propres à l'exemple :
// bandeau « exemple », étiquettes jaunes sur chaque bloc, formulaire inactif,
// exemple de « Mes statistiques », appel à créer sa fiche, noindex.
// Photos : img/exemple-fiches/ (libres de droits, licence Unsplash, déposées
// par le workflow « Photos des fiches d'exemple »), servies par le site.
// Usage : node scripts/build-exemples-fiches.mjs (aussi lancé au build).

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildFichePage as buildPhotographe } from './build-photographers.mjs'
import { buildFichePage as buildMenage } from './build-cleaners.mjs'
import { buildFichePage as buildDepannage } from './build-depannage.mjs'
import { statsDemoHtml } from './lib/stats-demo.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
// Vidéo libre de droits (Wikimedia Commons, déposée par le workflow « Vidéo de
// la fiche d'exemple ») : lue sur place, avec son crédit (licence CC).
function videoExemple() {
  const dir = path.join(ROOT, 'img', 'exemple-fiches')
  if (!fs.existsSync(path.join(dir, 'video-camille.mp4'))) return {}
  let c = {}
  try { c = JSON.parse(fs.readFileSync(path.join(dir, 'video-camille.json'), 'utf8')) } catch {}
  const e = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
  return {
    video_url: 'https://guidhote.fr/img/exemple-fiches/video-camille.mp4',
    __videoPoster: '/img/exemple-fiches/video-camille.jpg',
    __videoCredit: c.lien ? `Vidéo d’illustration : ${e(c.auteur || c.titre)}, <a href="${e(c.lien)}" target="_blank" rel="noopener">${e(c.licence)}, Wikimedia Commons</a>` : '',
  }
}
const photos = names => names.map(n => ({ full: `/img/exemple-fiches/${n}.jpg`, thumb: `/img/exemple-fiches/${n}-t.jpg` }))

const CAMILLE = {
  id: '00000000-0000-0000-0000-000000000000',
  slug: 'exemple-fiche',
  full_name: 'Camille Sénéchal',
  ville: 'Lyon',
  zone_couverte: 'Lyon + 60 km · Rhône, Beaujolais, vallée du Rhône',
  specialite: 'Intérieurs + drone extérieur',
  metier: 'photo_video',
  options: ['drone', 'reels', 'crepuscule'],
  tarif_min: 350,
  tarif_max: 700,
  portfolio_url: 'https://portfolio.example',
  instagram_handle: 'camille.studio.lyon',
  reseaux: { google: 'https://www.google.com/maps', facebook: 'https://www.facebook.com/', linkedin: 'https://www.linkedin.com/' },
  bio: 'Photographe spécialisée location courte durée depuis 4 ans à Lyon, je shoot exclusivement pour des hôtes Airbnb et des conciergeries du Rhône. Mon truc : les intérieurs lumineux qui font envie dès la première photo, avec parfois un complément drone pour valoriser un jardin ou une vue. Je travaille rapide (la séance type dure 2h) et je livre sous 5 jours, retouches comprises. Chaque shoot est livré en 2 formats : pleine résolution pour ton site / dossier presse, et carré 1:1 optimisé pour le thumbnail Airbnb.',
  formules: [
    { nom: 'Essentielle', prix: 350, detail: 'Studio ou T2 : 20 photos retouchées, livrées sous 5 jours.' },
    { nom: 'Complète', prix: 520, detail: 'Jusqu’au T4 : 35 photos, carré 1:1 pour Airbnb, visite en vidéo courte.' },
    { nom: 'Prestige', prix: 700, detail: 'Maison avec extérieur : 45 photos + vues drone du jardin et du quartier.' },
  ],
  villes_couvertes: ['Villeurbanne', 'Annecy', 'Vienne', 'Villefranche-sur-Saône', 'Bourgoin-Jallieu'],
  deroule: [],
  __photos: photos(['photo-interieur-1', 'photo-salon-5', 'photo-chambre-4', 'photo-cuisine-2', 'photo-sdb-2', 'photo-maison-2']),
  ...videoExemple(),
}

const ECLAT = {
  id: '00000000-0000-0000-0000-000000000000',
  slug: 'exemple-fiche',
  full_name: 'Éclat Ménage Bordeaux',
  ville: 'Bordeaux',
  zone_couverte: 'Bordeaux + Médoc + Bassin d’Arcachon',
  tarif_forfait_min: 70,
  tarif_forfait_max: 130,
  tarif_heure: 25,
  prestations: ['menage_standard', 'gestion_linge', 'repassage', 'reapprovisionnement', 'etat_des_lieux_photo', 'petite_maintenance', 'gestion_dechets'],
  equipe_type: 'equipe_3_5',
  logements_geres: 18,
  delai_reservation: '24h',
  langues: ['fr', 'en', 'es'],
  assurance_rc_pro: true,
  siret: '12345678901234',
  site_url: 'https://site.example',
  instagram_handle: 'eclat.menage.bordeaux',
  reseaux: { google: 'https://www.google.com/maps', facebook: 'https://www.facebook.com/' },
  bio: 'Équipe de ménage spécialisée location courte durée depuis 6 ans à Bordeaux. On gère actuellement 18 logements pour des hôtes Airbnb et Booking sur Bordeaux et le Médoc. Notre marque de fabrique : un turnover livré en moins de 4h avec photo finale envoyée par WhatsApp, gestion complète du linge (stock tournant inclus dans le forfait), et un réappro consommables ajusté à chaque saison. Trois ménagères formées en interne, une équipe stable depuis 2 ans, déclarée et assurée. Notre objectif : que tu ne touches plus à rien entre 2 voyageurs.',
  formules: [
    { nom: 'Studio, T1', prix: 70, detail: 'Ménage complet, lit refait, salle de bain et cuisine, sous 3 h.' },
    { nom: 'T2, T3', prix: 95, detail: 'Linge fourni et lavé, réassort des consommables, photo de fin de ménage.' },
    { nom: 'Maison', prix: 130, detail: 'Jusqu’à 4 chambres, terrasse balayée, poubelles sorties.' },
  ],
  villes_couvertes: ['Mérignac', 'Pessac', 'Talence', 'Arcachon', 'Lacanau'],
  deroule: [],
  __photos: photos(['menage-1', 'photo-chambre-3', 'photo-sdb-1', 'photo-salon-4', 'photo-salon-3', 'photo-salon-2']),
}

// Dépannage et maintenance (31/10/2026) : pro fictif, photos d'intérieurs déjà sur le site
const MARTIN = {
  id: '00000000-0000-0000-0000-000000000002',
  slug: 'exemple-fiche',
  full_name: 'Karim Martin',
  pseudo: 'Atelier Martin',
  ville: 'Nantes',
  zone_couverte: 'Nantes + 25 km',
  tarif_heure: 45,
  deplacement_prix: 30,
  specialites: ['plomberie', 'electricite', 'chauffage', 'multiservice'],
  disponibilites: ['semaine', 'soir', 'urgence'],
  delai_intervention: '24h',
  langues: ['fr', 'en'],
  siret: '12345678901234',
  site_url: 'https://site.example',
  instagram_handle: 'atelier.martin.nantes',
  reseaux: { google: 'https://www.google.com/maps' },
  bio: 'Plombier et électricien depuis 12 ans à Nantes. Je travaille surtout pour des hôtes et des conciergeries : fuite sous un évier, chauffe-eau qui ne chauffe plus, disjoncteur qui saute la veille d’une arrivée. J’interviens avec la boîte à clés quand l’hôte n’est pas là, et j’envoie une photo et la facture après chaque passage. Contrat d’entretien possible pour les hôtes qui ont plusieurs logements.',
  formules: [
    { nom: 'Intervention', prix: 75, detail: 'Déplacement et première heure, photo après intervention.' },
    { nom: 'Mise en service', prix: 150, detail: 'Vérification complète avant la première location : eau, électricité, chauffage.' },
    { nom: 'Contrat d’entretien', prix: null, detail: 'Passages réguliers entre deux voyageurs, sur devis selon le nombre de logements.' },
  ],
  villes_couvertes: ['Rezé', 'Saint-Herblain', 'Vertou', 'Orvault'],
  deroule: [],
  clienteles: ['lcd', 'conciergerie'],
  __photos: photos(['photo-sdb-1', 'photo-cuisine-2', 'photo-sdb-2', 'photo-interieur-1']),
}

const annot = label => `<span class="annot-tag"><i class="ph-bold ph-info" style="font-size:11px"></i>${label}</span>`

const DEMO_CSS = `
.card{position:relative}
.annot-tag{position:absolute;top:-9px;right:14px;background:#FFD56B;color:#003329;font-size:10px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;padding:3px 9px;border-radius:6px;box-shadow:0 4px 10px rgba(255,213,107,.4);display:inline-flex;align-items:center;gap:4px;z-index:2}
.demo-banner{background:linear-gradient(135deg,#FFD56B 0%,#FFB84D 100%);color:#0F1A0D;padding:14px clamp(20px,5vw,48px);text-align:center;font-size:14px;font-weight:600;display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap}
.demo-banner a{color:#003329;text-decoration:underline;font-weight:700}
.cta-bottom{background:linear-gradient(135deg,#001a11,var(--gd));border-radius:20px;padding:48px clamp(20px,4vw,40px);text-align:center;color:#fff;width:calc(100% - 2 * var(--pg-px));max-width:calc(var(--pg-max) - 2 * var(--pg-px));margin:30px auto 70px}
.cta-bottom .lbl{display:inline-block;font-size:11px;font-weight:600;letter-spacing:1.5px;text-transform:uppercase;color:rgba(255,213,107,.7);margin-bottom:14px}
.cta-bottom h2{font-family:'Fraunces','Fraunces Fallback',serif;font-size:clamp(1.5rem,2.8vw,2rem);margin:0 0 12px;font-weight:400;line-height:1.2;color:#fff}
.cta-bottom h2 em{color:var(--y);font-style:italic;font-weight:300}
.cta-bottom p{font-size:15px;color:rgba(255,255,255,.7);margin:0 auto 24px;line-height:1.65;max-width:560px}
.cta-bottom .btn-main{display:inline-flex;align-items:center;gap:8px;background:var(--y);color:var(--gd);font-weight:600;font-size:15px;padding:14px 28px;border-radius:10px;text-decoration:none}
.cta-bottom .btn-main:hover{background:#ffe08f}
.disclaimer{color:var(--tm)}
.fx-sec,.fx-card,.fx-facts,.fx .sct{position:relative}
.fx-gal .annot-tag{top:14px;left:14px;right:auto}
@media(max-width:719px){.fx-gal .annot-tag{top:auto;bottom:118px}}
`

function replaceOnce(html, a, b) {
  const i = html.indexOf(a)
  if (i < 0) throw new Error(`Fiche d'exemple : repère introuvable « ${a.slice(0, 60)} »`)
  return html.slice(0, i) + b + html.slice(i + a.length)
}

function toDemo(html, m) {
  let h = html
  // En-tête : titre, description, noindex, pas de données structurées (personne fictive)
  h = h.replace(/<title>[^<]*<\/title>/, `<title>${m.title}</title>`)
  h = h.replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${m.desc}">`)
  h = h.replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${m.title}">`)
  h = h.replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${m.desc}">`)
  h = h.replace(/<meta property="og:type" content="[^"]*">/, '<meta property="og:type" content="website">')
  h = h.replace('<meta name="robots" content="index, follow">', '<meta name="robots" content="noindex, follow">')
  h = h.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\n/g, '')
  h = replaceOnce(h, '</style>', `${DEMO_CSS}</style>`)
  h = replaceOnce(h, '<body>\n', `<body>\n<div class="demo-banner"><i class="ph-bold ph-eye"></i><span>Ceci est un <strong>exemple</strong> de fiche ${m.metier} (${m.who} n’existe pas). <a href="${m.inscription}">Crée la tienne maintenant →</a></span></div>\n`)
  h = h.replace(/(<nav class="fx-brd"[^>]*>)[\s\S]*?<\/nav>/, `$1<a href="/">Accueil</a> · <a href="${m.devenir}">${m.devenirLabel}</a> · <span>Exemple de fiche</span></nav>`)
  // Étiquettes jaunes : ce que le pro remplit
  for (const [h2, label] of m.annots) h = replaceOnce(h, h2, annot(label) + h2)
  // Liens dans la carte de droite (17/11/2026) : étiquette dans le bloc, pas en haut de la carte
  h = replaceOnce(h, '<div class="fx-online d">', '<div class="fx-online d">' + annot('Tes liens'))
  h = h.replace(/<div class="fx-facts n(\d)">/, m0 => m0 + annot('Calculé depuis ta fiche'))
  // Pas de mesure ni d'envoi réel
  h = replaceOnce(h, 'function jmTrack(ev) {', 'function jmTrack(ev) { return;')
  h = replaceOnce(h, 'var res=await fetch(', 'var res={ok:true};if(0)await fetch(')
  h = h.replace(/(<div class="fx-done" hidden>[\s\S]*?<p>)[^<]*(<\/p>)/, '$1Exemple : sur une vraie fiche, ta demande part directement dans la boîte mail du pro.$2')
  h = h.replace(/<p class="fx-reco">[\s\S]*?<\/p>/, '')
  // Liens fictifs : vers les photos de la page
  h = h.replace(/href="https:\/\/(portfolio|site)\.example" target="_blank" rel="noopener noreferrer"/g, 'href="#photos"')
  h = h.replace(/href="https:\/\/instagram\.com\/[\w.]+" target="_blank" rel="noopener"/g, 'href="#photos"')
  // À propos de la page, exemple de statistiques, appel à créer sa fiche
  h = h.replace(/<p class="disclaimer fx-disc">[\s\S]*?<\/p>/, `<p class="disclaimer fx-disc">
  <strong>À propos de cette page.</strong> Ceci est un aperçu fidèle de la fiche que tu obtiens dans l’annuaire. Le contenu (nom, textes, tarifs, ville${m.metier !== 'photographe' ? ', SIRET' : ''}) est fictif et sert à montrer la mise en page. Photos d’illustration : Unsplash. Lors de ton inscription, tu remplis tes vraies infos et tu ajoutes tes propres photos depuis ton espace pro.
</p>`)
  h = replaceOnce(h, '\n<script>\nconst __slug', `
<!-- STATSDEMO:START -->
<section id="exemple-stats" style="background:#fff;padding:clamp(48px,7vw,80px) 0;scroll-margin-top:72px">
${statsDemoHtml(m.statsMetier)}
</section>
<!-- STATSDEMO:END -->

<div class="cta-bottom">
  <div class="lbl">${m.ctaLbl}</div>
  <h2>${m.ctaH2}</h2>
  <p>Remplis le formulaire, choisis la formule Gratuite ou Fondateur (39,98 € TTC par an pour les 20 premiers), et ta fiche apparaît dès qu’elle est complète.</p>
  <a href="${m.inscription}" class="btn-main"><i class="ph-bold ph-arrow-right"></i> Créer ma fiche maintenant</a>
</div>

<script>
const __slug`)
  return h
}

const pages = [
  {
    file: 'annuaires/photographes/exemple-fiche/index.html',
    html: buildPhotographe(CAMILLE),
    meta: {
      title: 'Exemple de fiche photographe et vidéaste · Aperçu',
      desc: 'Aperçu de la fiche que tu obtiens dans l’annuaire des photographes et vidéastes LCD de Guidhôte : photos, vidéo, formules, villes couvertes, contact direct.',
      metier: 'photographe', who: 'Camille', statsMetier: 'photographe',
      inscription: '/annuaires/photographes/inscription', devenir: '/devenir-photographe-lcd', devenirLabel: 'Photographes et vidéastes LCD',
      ctaLbl: 'Tu veux la même fiche pour toi ?', ctaH2: 'Crée ta fiche photographe ou vidéaste <em>en 2 minutes</em>',
      annots: [
        ['<div class="fx-car"', 'Jusqu’à 6 photos'],
        ['<h2>Présentation</h2>', 'Bio que tu rédiges'],
        ['<h2>Formules</h2>', 'Tes formules'],
        ['<h2>Ce que Camille propose</h2>', 'Tes options'],
        ['<h2>Où j’interviens</h2>', 'Tes villes'],
        ['<div class="fx-card-id">', 'Contact en 2 étapes'],
      ],
    },
  },
  {
    file: 'annuaires/menage/exemple-fiche/index.html',
    html: buildMenage(ECLAT),
    meta: {
      title: 'Exemple de fiche équipe de ménage LCD · Aperçu',
      desc: 'Aperçu de la fiche que tu obtiens dans l’annuaire des équipes de ménage LCD de Guidhôte : photos, formules, prestations, villes couvertes, contact direct.',
      metier: 'équipe de ménage', who: 'Éclat Ménage', statsMetier: 'menage',
      inscription: '/annuaires/menage/inscription', devenir: '/devenir-prestataire-menage-lcd', devenirLabel: 'Équipes ménage LCD',
      ctaLbl: 'Tu veux la même fiche pour ton équipe ?', ctaH2: 'Crée ta fiche équipe ménage <em>en 2 minutes</em>',
      annots: [
        ['<div class="fx-car"', 'Jusqu’à 6 photos'],
        ['<h2>Présentation</h2>', 'Bio que tu rédiges'],
        ['<h2>Formules</h2>', 'Tes formules'],
        ['<h2>Ce que l’équipe propose</h2>', 'Prestations et capacité'],
        ['<h2>Où j’interviens</h2>', 'Tes villes'],
        ['<div class="fx-card-id">', 'Contact en 2 étapes'],
      ],
    },
  },
  {
    file: 'annuaires/depannage/exemple-fiche/index.html',
    html: buildDepannage(MARTIN),
    meta: {
      title: 'Exemple de fiche dépannage LCD · Aperçu',
      desc: 'Aperçu de la fiche que tu obtiens dans l’annuaire dépannage et maintenance LCD de Guidhôte : spécialités, délai d’intervention, formules, villes couvertes, contact direct.',
      metier: 'dépannage', who: 'Atelier Martin', statsMetier: 'depannage',
      inscription: '/annuaires/depannage/inscription', devenir: '/devenir-prestataire-depannage-lcd', devenirLabel: 'Dépannage LCD',
      ctaLbl: 'Tu veux la même fiche pour toi ?', ctaH2: 'Crée ta fiche dépannage <em>en 2 minutes</em>',
      annots: [
        ['<div class="fx-car"', 'Jusqu’à 6 photos'],
        ['<h2>Présentation</h2>', 'Bio que tu rédiges'],
        ['<h2>Formules</h2>', 'Tes formules'],
        ['<h2>Ce que je répare</h2>', 'Spécialités et disponibilités'],
        ['<h2>Où j’interviens</h2>', 'Tes villes'],
        ['<div class="fx-card-id">', 'Contact en 2 étapes'],
      ],
    },
  },
]

for (const pg of pages) {
  fs.mkdirSync(path.dirname(path.join(ROOT, pg.file)), { recursive: true })
  fs.writeFileSync(path.join(ROOT, pg.file), toDemo(pg.html, pg.meta), 'utf8')
  console.log(`[exemples-fiches] ${pg.file}`)
}
