// Avis vérifiés des pros sur le site statique (06/12/2026, Jason).
// Lus dans public_avis_view (clé service, lecture seule) à chaque build :
// les nouveaux avis paraissent à la reconstruction horaire du site.
// Un avis n'existe que pour une mise en relation confirmée par l'hôte
// (relance de 48 h de l'app), un par demande, pour le pro choisi.
//
// Données structurées : seulement sur les fiches des pros (LocalBusiness avec
// aggregateRating et review), d'après les règles de Google Search Central :
// - https://developers.google.com/search/docs/appearance/structured-data/review-snippet
//   (LocalBusiness noté : « only for sites that capture reviews about other
//   local businesses » ; les avis balisés doivent être visibles sur la page)
// - https://developers.google.com/search/blog/2019/09/making-review-rich-results-more-helpful
//   (pas d'avis « auto-déclarés » : ici, avis sur des pros tiers, publiés par jasonmarinho.com)
// Rien dans les cartes des pages villes ni dans l'annuaire (pas de balisage de liste).

export const MENTION_AVIS = 'Avis vérifié : mission obtenue via jasonmarinho.com'
const APP = 'https://app.jasonmarinho.com'
const RECENTS = 6

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
export const noteFr = n => n.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const dateFr = iso => new Date(iso).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', month: 'long', year: 'numeric' })

/**
 * Avis publiés (et signalés en attente de relecture) d'un métier, regroupés par pro.
 * Vue absente (migration pas encore appliquée) : aucun avis. Autre erreur après
 * 4 essais : le build s'arrête, pour ne pas publier des fiches sans leurs avis.
 */
export async function fetchAvis({ supabaseUrl, serviceKey, kind, tag = 'avis' }) {
  const map = new Map()
  if (!supabaseUrl || !serviceKey) return map
  const url = `${supabaseUrl}/rest/v1/public_avis_view?pro_kind=eq.${encodeURIComponent(kind)}&select=id,pro_id,note,commentaire,auteur,ville,created_at,reponse,reponse_at&order=created_at.desc&limit=5000`
  let rows = null, err = ''
  for (let i = 1; i <= 4; i++) {
    try {
      const res = await fetch(url, { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, Accept: 'application/json' }, signal: AbortSignal.timeout(30000) })
      if (res.ok) { rows = await res.json(); break }
      const txt = await res.text()
      if (res.status === 404 || /PGRST205|42P01|public_avis_view/.test(txt)) { console.log(`[${tag}] vue des avis absente : aucun avis publié`); return map }
      err = `HTTP ${res.status}`
    } catch (e) { err = e.message }
    if (i < 4) await new Promise(r => setTimeout(r, [5000, 15000, 30000][i - 1]))
  }
  if (!rows) {
    console.error(`[${tag}] avis illisibles (${err}) : build arrêté pour ne pas publier des fiches sans leurs avis`)
    process.exit(1)
  }
  for (const r of rows) {
    if (!Number.isInteger(r.note) || r.note < 1 || r.note > 5) continue
    const e = map.get(r.pro_id) ?? { somme: 0, nombre: 0, avis: [] }
    e.somme += r.note; e.nombre++; e.avis.push(r)
    map.set(r.pro_id, e)
  }
  for (const e of map.values()) e.moyenne = Math.round(e.somme / e.nombre * 10) / 10
  console.log(`[${tag}] ${rows.length} avis pour ${map.size} pro(s)`)
  return map
}

const etoiles = (n, cls = 'av-st') => `<span class="${cls}" aria-hidden="true">${'★'.repeat(Math.round(n))}<span>${'★'.repeat(5 - Math.round(n))}</span></span>`

/** Badge de la fiche (à côté des autres badges) */
export const badgeAvis = r => r ? { icon: 'ph-star', label: `${noteFr(r.moyenne)} / 5 · ${r.nombre} avis vérifié${r.nombre > 1 ? 's' : ''}`, tone: 'reco' } : null

/** Section visible « Avis vérifiés » de la fiche (même contenu que le balisage) */
export function avisSectionHtml(r, prenom) {
  if (!r) return ''
  const items = r.avis.slice(0, RECENTS).map(a => `<article class="av-it">
  <div class="av-hd">${etoiles(a.note)}<b>${esc(a.auteur)}</b><span>${esc(dateFr(a.created_at))}</span></div>
  ${a.commentaire ? `<p class="av-tx">${esc(a.commentaire)}</p>` : ''}
  <p class="av-ok"><i class="ph-bold ph-seal-check"></i>${esc(MENTION_AVIS)}</p>
  ${a.reponse ? `<div class="av-rep"><b>Réponse de ${esc(prenom)}</b><p>${esc(a.reponse)}</p></div>` : ''}
  <a class="av-sig" href="${APP}/avis/signaler/${esc(a.id)}"><i class="ph-bold ph-flag"></i>Signaler</a>
</article>`).join('')
  return `<section class="fx-sec" id="avis"><h2>Avis vérifiés</h2>
<div class="av-sum"><b>${noteFr(r.moyenne)}</b>${etoiles(r.moyenne)}<span>${r.nombre} avis d’hôtes, tous après une mission obtenue via jasonmarinho.com</span></div>
<div class="av-list">${items}</div>
${r.nombre > RECENTS ? `<p class="fx-note">Les ${RECENTS} avis les plus récents sur ${r.nombre}.</p>` : ''}
</section>`
}

/**
 * Données structurées de la fiche quand le pro a des avis : LocalBusiness noté.
 * `base` : le bloc de la fiche (Person pour les photographes, sans jobTitle ni knowsAbout).
 * Seuls les avis visibles dans la section sont balisés.
 */
export function avisJsonLd(base, r) {
  // Fiche photographe (bloc Person) : devient LocalBusiness ; ménage (LocalBusiness)
  // et dépannage (HomeAndConstructionBusiness, sous-type de LocalBusiness) gardent leur type
  const { jobTitle, knowsAbout, ...reste } = base
  return {
    ...(base['@type'] === 'Person' ? { ...reste, '@type': 'LocalBusiness' } : base),
    aggregateRating: { '@type': 'AggregateRating', ratingValue: r.moyenne, reviewCount: r.nombre, bestRating: 5, worstRating: 1 },
    review: r.avis.slice(0, RECENTS).map(a => ({
      '@type': 'Review',
      author: { '@type': 'Person', name: a.auteur },
      datePublished: String(a.created_at).slice(0, 10),
      reviewRating: { '@type': 'Rating', ratingValue: a.note, bestRating: 5, worstRating: 1 },
      ...(a.commentaire ? { reviewBody: a.commentaire } : {}),
    })),
  }
}

/** JSON-LD sûr dans un <script> : « < » échappé (un avis ne peut pas fermer la balise) */
export const jsonLd = o => JSON.stringify(o).replace(/</g, '\\u003c')

/** Ligne des cartes des pages villes : note, nombre et extrait du dernier avis */
export function avisCarte(r) {
  if (!r) return null
  const dernier = r.avis.find(a => a.commentaire)
  return { note: noteFr(r.moyenne), nombre: r.nombre, extrait: dernier ? `${dernier.commentaire.slice(0, 110)}${dernier.commentaire.length > 110 ? '…' : ''}` : null, auteur: dernier?.auteur ?? null }
}

export const AVIS_CSS = `
.av-st{color:#C99A1E;letter-spacing:1px;font-size:14px;white-space:nowrap}.av-st span{color:#d9d4c7}
.av-sum{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;margin:-4px 0 14px}
.av-sum b{font-family:'Fraunces','Fraunces Fallback',serif;font-weight:400;font-size:32px;line-height:1;color:var(--td)}
.av-sum .av-st{font-size:18px}
.av-sum>span:last-child{font-size:13px;color:var(--tl);flex-basis:100%}
.av-list{display:grid;gap:12px}
.av-it{border:1px solid var(--bd);border-radius:14px;padding:14px 16px;min-width:0}
.av-hd{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px}
.av-hd b{font-size:14px;color:var(--td)}.av-hd>span:last-child{font-size:12.5px;color:var(--tl)}
.av-tx{margin:8px 0 0;font-size:14.5px;line-height:1.65;color:var(--tm);white-space:pre-wrap;overflow-wrap:anywhere}
.av-ok{display:flex;align-items:center;gap:6px;margin:8px 0 0;font-size:12px;font-weight:600;color:#1d6b3f}
.av-rep{margin-top:10px;padding:10px 12px;background:var(--cr);border-radius:10px}
.av-rep b{font-size:12.5px;color:var(--g)}.av-rep p{margin:4px 0 0;font-size:14px;line-height:1.6;color:var(--tm);white-space:pre-wrap;overflow-wrap:anywhere}
.av-sig{display:inline-flex;align-items:center;gap:5px;margin-top:8px;font-size:12px;color:var(--tl);text-decoration:none}
.av-sig:hover{color:var(--td);text-decoration:underline}
`
