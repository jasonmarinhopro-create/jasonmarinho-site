// Fiches non revendiquées dans l'annuaire (14/12/2026, Jason : « il faut que
// ces pros s'affichent comme les autres : dans l'annuaire, avec leur fiche, et
// sur la page de leur ville »). Remplace le bloc de lignes à part du même jour.
//
// Mêmes composants que les vrais pros : carte « Monogramme » de l'annuaire
// (proCardHtml), carte des pages de ville (injectProsIntoVillePages) et fiche
// v3 (ficheV3Html). Seules les informations publiques sont montrées : nom
// commercial, métier, ville. Rien d'inventé : ni photo, ni prix, ni
// présentation, ni « ce qu'il propose », ni coordonnées. Chaque fiche porte
// l'étiquette « Fiche non revendiquée » et le lien « C'est vous ? »
// (compléter gratuitement ou retirer, app.guidhote.fr/fiche-pro/<id>).
// Fiches en noindex (pages presque vides, mauvaises pour le site aux yeux de
// Google) et hors sitemap ; les pages de ville et l'annuaire, eux, restent
// indexés. Cadre : docs/claude/fiches-non-revendiquees.md.
import fs from 'node:fs'
import path from 'node:path'
import { proCardHtml } from './annuaire-hote.mjs'
import { ficheV3Html, FICHE_V3_CSS } from './fiche-v3.mjs'
import { VITRINE_CSS } from './fiche-vitrine.mjs'

const APP = 'https://app.guidhote.fr'
export const MARQUEUR = 'data-fiche-non-revendiquee'

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
const slugify = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80)
const initiales = name => String(name || '').split(/\s+/).filter(w => /^\p{L}/u.test(w)).map(w => w[0]).slice(0, 2).join('').toUpperCase() || '?'
const aVille = v => /^Les\s/.test(v) ? `aux ${v.slice(4)}` : /^Le\s/.test(v) ? `au ${v.slice(3)}` : `à ${v}`

/**
 * Masque tout de suite les cartes des fiches retirées (annuaires, pages région
 * et département, pages de ville) : le HTML ne les perd qu'à la mise en ligne
 * suivante (16/12/2026, Jason : « je l'ai retirée il y a 2 min, elle est toujours là »).
 * Sans réponse de l'app : rien ne bouge.
 */
export const MASQUAGE_JS = `<script data-nr-masque>(function(){var els=document.querySelectorAll("[${MARQUEUR}]");if(!els.length||!window.fetch)return;fetch("${APP}/api/public/fiches-visibles?tout=1").then(function(r){return r.ok?r.json():null}).then(function(d){if(!d||!d.visibles||!d.visibles.indexOf)return;var n=0;els.forEach(function(e){if(e.tagName==="BODY")return;if(d.visibles.indexOf(e.getAttribute("${MARQUEUR}"))===-1){e.parentNode.removeChild(e);n++}});if(!n)return;var g=document.querySelector(".grid.vp-lim"),b=document.querySelector(".vp-more button");if(g&&b){var reste=g.querySelectorAll(":scope>.card.pc").length-12;if(reste<=0){g.classList.remove("vp-lim");b.parentNode.parentNode.removeChild(b.parentNode)}else b.firstChild.nodeValue="Voir les "+reste+" autres "}}).catch(function(){})})();</script>`
export function avecMasquage(html) {
  return html.includes('data-nr-masque') || !html.includes(MARQUEUR) || !html.includes('</body>') ? html : html.replace('</body>', `${MASQUAGE_JS}\n</body>`)
}

/** Réglages par métier (adresses et libellés des 3 annuaires) */
export const NR_METIERS = {
  photographer: { dir: 'photographes', annuaire: '/annuaires/photographes', annuaireLabel: 'Tous les photographes et vidéastes', crumb: 'Photographes et vidéastes LCD', role: 'Photographe ou vidéaste', demande: 'photographe', icon: 'ph-camera', guide: 'Le guide photo' },
  cleaner: { dir: 'menage', annuaire: '/annuaires/menage', annuaireLabel: 'Toutes les équipes de ménage', crumb: 'Équipes de ménage LCD', role: 'Ménage et entretien', demande: 'menage', icon: 'ph-sparkle', guide: 'Le guide ménage' },
  depannage: { dir: 'depannage', annuaire: '/annuaires/depannage', annuaireLabel: 'Tous les pros du dépannage', crumb: 'Dépannage et maintenance', role: 'Dépannage et maintenance', demande: 'depannage', icon: 'ph-wrench', guide: 'Le guide dépannage' },
}

/**
 * Fiches visibles d'un métier. Sans accès ou en erreur : liste vide (l'annuaire
 * se construit alors sans elles, comme avant ; jamais d'échec du build).
 */
export async function fetchNonRevendiquees({ supabaseUrl, serviceKey, kind }) {
  if (!supabaseUrl || !serviceKey) return []
  try {
    const base = `${supabaseUrl}/rest/v1/pros_non_revendiques?metier=eq.${kind}&statut=eq.visible&select=nom,ville,ville_slug,public_id&order=nom.asc&limit=2000`
    const get = url => fetch(url, { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` }, signal: AbortSignal.timeout(20_000) })
    // Fiches expirées (retrait automatique, migration 217) écartées ; colonne absente : lecture sans ce filtre
    let res = await get(`${base}&or=(expire_le.is.null,expire_le.gt.${encodeURIComponent(new Date().toISOString())})`)
    if (res.status === 400) res = await get(base)
    if (!res.ok) { console.log(`[non-revendiquees] ${kind} : lecture impossible (${res.status})`); return [] }
    const rows = await res.json()
    return Array.isArray(rows) ? rows.filter(r => r.nom && r.ville && /^[0-9a-f]{12}$/.test(r.public_id)) : []
  } catch (e) {
    console.log(`[non-revendiquees] ${kind} : lecture impossible (${e.message})`)
    return []
  }
}

/** Adresse de chaque fiche : « nom-ville », jamais celle d'une vraie fiche ni d'un dossier réservé */
export function attribuerSlugs(rows, prisSlugs) {
  const pris = new Set(prisSlugs)
  return rows.map(r => {
    const base = slugify(`${r.nom}-${r.ville}`) || `pro-${r.public_id}`
    let slug = base, i = 2
    while (pris.has(slug)) slug = `${base}-${i++}`
    pris.add(slug)
    return { ...r, slug }
  })
}

/** Carte de l'annuaire : la carte « Monogramme » des fiches sans photo */
export function carteAnnuaireHtml(r, kind) {
  const m = NR_METIERS[kind]
  return proCardHtml({
    href: `${m.annuaire}/${r.slug}`,
    attrs: `data-search="${esc(slugify(`${r.nom} ${r.ville}`).replace(/-/g, ' '))}" data-fiche="non-revendiquee" ${MARQUEUR}="${esc(r.public_id)}"`,
    name: r.nom, metier: m.role, ville: r.ville, lieu: '', extra: 'Fiche non revendiquée',
    tarif: null, photos: [], logoUrl: null, alt: '',
  })
}

/** Carte des pages de ville (injectProsIntoVillePages) */
export function carteVille(r, kind) {
  const m = NR_METIERS[kind]
  return {
    ville: r.ville, zone: null, villes: [], url: `${m.annuaire}/${r.slug}`,
    name: r.nom, initials: initiales(r.nom), photo: null, logo: null,
    tags: [m.role], prix: null, etiquette: 'Fiche non revendiquée', avis: null, publicId: r.public_id,
  }
}

const BASE_CSS = `:root{--g:#004C3F;--gd:#003329;--y:#FFD56B;--cr:#F7F5F0;--w:#FDFCF9;--td:#0F1A0D;--tm:#3D5038;--tl:#5A6B57;--bd:rgba(0,76,63,.09)}
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
body{font-family:'Outfit','Outfit Fallback',sans-serif;background:var(--cr);color:var(--td);padding-top:64px}
body::before{content:'';position:fixed;top:0;left:0;right:0;height:64px;background:var(--gd);z-index:100}
a{color:inherit}
.disclaimer{max-width:1100px;margin:0 auto;padding:20px clamp(20px,5vw,48px) 50px;font-size:12.5px;color:var(--tl);line-height:1.7}
.disclaimer strong{color:var(--td)}
.nr-claim p{font-size:15px;line-height:1.7;color:var(--tm);margin:0 0 14px}
.nr-claim .nr-acts{display:flex;flex-wrap:wrap;gap:10px}
.nr-claim .nr-acts a{display:inline-flex;align-items:center;gap:8px;padding:12px 18px;border-radius:12px;font-weight:600;font-size:14.5px;text-decoration:none}
.nr-claim .nr-acts a.on{background:var(--g);color:#fff}
.nr-claim .nr-acts a.off{border:1px solid rgba(0,76,63,.18);color:var(--g)}
.nr-claim .nr-src{font-size:12.5px;color:var(--tl);margin:14px 0 0}`

/**
 * Fiche complète, même gabarit que les vrais pros (fiche v3 en mode « fiche
 * gratuite » : bouton « Décrire mon besoin » vers la demande guidée).
 * `guide` : { href, label } de la page de la ville, ou null.
 */
export function ficheNonRevendiqueeHtml(r, kind, { guide = null } = {}) {
  const m = NR_METIERS[kind]
  const canonical = `https://guidhote.fr${m.annuaire}/${r.slug}`
  const lien = `${APP}/fiche-pro/${r.public_id}`
  const title = `${r.nom} · ${m.role} ${r.ville}`.slice(0, 60)
  const desc = `${r.nom}, ${m.role.toLowerCase()} ${aVille(r.ville)}. Fiche non revendiquée : informations publiques seulement.`
  const demande = `/trouver-un-pro?metier=${m.demande}&ville=${encodeURIComponent(r.ville)}`
  let body = ficheV3Html({
    name: r.nom, firstName: r.nom, initials: initiales(r.nom), logoUrl: null,
    role: `${m.role} ${aVille(r.ville)}`,
    sub: `${m.role} · ${r.ville}`,
    crumbs: [{ href: '/', label: 'Accueil' }, { href: m.annuaire, label: m.crumb }, { label: r.nom }],
    badges: [{ icon: 'ph-info', label: 'Fiche non revendiquée' }],
    photos: [], videoHtml: '', facts: [], formules: [], tarifMin: null, tarifMax: null, unite: '',
    bio: null, offerTitle: '', offers: [], avisHtml: '', zoneHtml: '', links: [], linksTitle: '', reseauxHtml: '', reseaux: [],
    telHtml: '', telHref: null, demandeHref: demande, besoins: [], placeholder: '', reco: null,
    guide, annuaire: { href: m.annuaire, label: m.annuaireLabel },
    disclaimer: `Cette fiche n'a pas encore été revendiquée par ${r.nom}. Elle reprend seulement des informations publiques (site de l'entreprise et répertoire SIRENE de l'INSEE). Pour être mis en relation avec des pros de ${r.ville}, décris ton besoin : c'est gratuit et sans commission.`,
  })
  const claim = `<section class="fx-sec nr-claim"><h2>C'est votre entreprise ?</h2>
      <p>Cette fiche n'est pas encore revendiquée : elle ne montre que des informations publiques. Complétez-la gratuitement (photos, présentation, zone, tarifs) pour recevoir les demandes des hôtes en direct, ou retirez-la en un clic.</p>
      <div class="nr-acts"><a class="on" href="${esc(lien)}" rel="nofollow"><i class="ph-bold ph-seal-check"></i>Revendiquer ma fiche</a><a class="off" href="${esc(lien)}?retirer=1" rel="nofollow">Retirer ma fiche</a></div>
      <p class="nr-src">Sources : site de l'entreprise, répertoire SIRENE de l'INSEE. <a href="/politique-de-confidentialite#annuaire-public">Vos droits</a></p>
    </section>
    `
  body = body.replace('<div class="fx-end">', `${claim}<div class="fx-end">`)
  // Aucun prix connu : pas de « Sur devis » dans la carte de droite
  body = body.replace(/<div class="fx-price devis">[^<]*<\/div>/, '')
  // Fiche retirée : masquée tout de suite pour les visiteurs (la page disparaît à la mise en ligne suivante)
  const script = `<script>(function(){if(!window.fetch)return;fetch("${APP}/api/public/fiches-visibles?ville=${encodeURIComponent(r.ville_slug)}").then(function(x){return x.ok?x.json():null}).then(function(d){if(!d||!d.visibles||d.visibles.indexOf("${r.public_id}")!==-1)return;var mn=document.querySelector("main.fx");if(mn)mn.innerHTML='<div class="fx-wrap" style="padding:80px 0"><h1 style="font-family:Fraunces,serif;font-weight:400">Fiche retirée</h1><p style="margin-top:12px"><a href="${m.annuaire}">Voir l\\u2019annuaire</a></p></div>'}).catch(function(){})})();</script>`
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc.slice(0, 160))}">
<link rel="canonical" href="${canonical}">
<meta name="robots" content="noindex, follow">
<meta property="og:title" content="${esc(title)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="https://guidhote.fr/couverture-jason.webp">
<meta property="og:site_name" content="Guidhôte">
<link rel="shortcut icon" href="/favicon.ico">
<link rel="icon" href="/favicon.ico?v=2026-06" sizes="any">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=2026-06">
<link rel="manifest" href="/manifest.json?v=2026-06">
<meta name="theme-color" content="#004C3F">
<link rel="stylesheet" href="/fonts/site-fonts.css?v=0e0c369807">
<link rel="stylesheet" type="text/css" href="/fonts/phosphor-bold-subset.css?v=29999e9550">
<style>
${BASE_CSS}
${VITRINE_CSS}
${FICHE_V3_CSS}
</style>
<script defer src="/nav.js"></script>
</head>
<body ${MARQUEUR}="${esc(r.public_id)}">
${body}
${script}
<script defer src="/footer.js"></script>
<script src="/cookie-banner.js" defer></script>
</body>
</html>
`
}

/**
 * Écrit les fiches d'un métier dans le dossier de l'annuaire (après les vraies
 * fiches et les pages région) et renvoie les fiches avec leur adresse.
 */
export function ecrireFiches({ root, kind, rows, prisSlugs, guideFor }) {
  const m = NR_METIERS[kind]
  const dir = path.join(root, 'annuaires', m.dir)
  const existants = fs.existsSync(dir) ? fs.readdirSync(dir) : []
  const avecSlug = attribuerSlugs(rows, [...prisSlugs, ...existants])
  for (const r of avecSlug) {
    const d = path.join(dir, r.slug)
    fs.mkdirSync(d, { recursive: true })
    fs.writeFileSync(path.join(d, 'index.html'), ficheNonRevendiqueeHtml(r, kind, { guide: guideFor ? guideFor(r) : null }), 'utf8')
  }
  return avecSlug
}
