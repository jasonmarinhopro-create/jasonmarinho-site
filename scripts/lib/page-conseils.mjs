// Page « Conseils pour ton annonce Airbnb » (/blog/categorie/visibilite, lien « Tous les conseils » du menu).
// Jason, 29/12/2026 : « c'est que des articles, c'est très moche ». Les articles sont rangés par thème, avec
// leur photo, un titre court et un conseil utile. Appelée par rebuild-blog.mjs.
//
// Un nouvel article « Visibilité » se range tout seul (THEMES[].mots, sinon « Être vu ») et passe après la liste.
// Conseils (`conseil`) : aide Airbnb seulement, jamais un chiffre d'algorithme sans source.

// [slug, titre court] : le premier de chaque thème est montré en grand
export const THEMES = [
  { id: 'titre', icone: 'text-aa', court: 'Titre et textes', titre: 'Titre et description,', em: 'des mots utiles',
    conseil: 'Dis la taille, l’ambiance, un lieu connu et le temps à pied. L’essentiel d’abord : sur téléphone, la fin du titre est coupée.', mots: /titre|description|refaire|regles-maison|texte/,
    liste: [
      ['refaire-annonce-airbnb-7-etapes', 'Refaire ton annonce en 7 étapes, dans le bon ordre'],
      ['titre-annonce-airbnb-optimiser-clics-visibilite', 'Écrire un titre qui donne envie de cliquer'],
      ['description-airbnb-500-caracteres-convertit-2026', 'Soigner le début de ta description'],
      ['regles-maison-airbnb-2027-corriger-avant-mars', 'Corriger tes règles de la maison avant mars 2027'],
      ['annonce-airbnb-2027-6-retouches-avant-janvier-demarrer-fort', '6 retouches pour bien démarrer 2027'],
      ['description-logement-convertit-reservation-directe', 'Décrire ton logement sur ton propre site'],
      ['mots-cles-titre-annonce-airbnb-eviter-spam-detection', '9 mots à éviter dans ton titre'],
    ] },
  { id: 'photos', icone: 'camera', court: 'Photos et vidéo', titre: 'Photos et vidéo,', em: 'la première impression',
    conseil: 'Photographie à l’horizontale, en plein jour, une vue large puis un détail. Et mets ta plus belle pièce à vivre en premier.', mots: /photo|video|shooting/,
    liste: [
      ['photographier-logement-location-courte-duree-smartphone', 'Réussir tes photos avec ton téléphone'],
      ['preparer-logement-shooting-photo-lcd-7-etapes', 'Préparer ton logement avant les photos'],
      ['photographe-airbnb-tarifs-comment-choisir', 'Photographe : combien ça coûte, comment choisir'],
      ['photos-nocturne-crepuscule-lcd-airbnb-differenciation', 'Prendre des photos à la tombée du jour'],
      ['video-annonce-airbnb-6-regles-tour-video-conversion-2026', 'Tourner une visite en vidéo'],
      ['commander-video-airbnb-6-points-caler-videaste-devis', 'Commander une vidéo : 6 points avant le devis'],
      ['photographe-hotel-conciergerie-7-points-avant-shooting', 'Hôtel ou conciergerie : préparer la séance'],
      ['photo-couverture-airbnb-7-criteres-algo-computer-vision', 'Choisir ta photo de couverture'],
      ['photos-airbnb-computer-vision-ia-optimiser', 'IA et photos : ce qui est permis ou interdit'],
    ] },
  { id: 'avis', icone: 'star', court: 'Avis et confiance', titre: 'Avis et confiance,', em: 'ce qui rassure',
    conseil: 'Promets seulement ce que le voyageur trouvera. Une annonce fidèle évite les déceptions, donc les mauvaises notes.', mots: /avis|etoile|superhost|favorites|profil/,
    liste: [
      ['passer-4-7-a-4-9-etoiles-airbnb-methode-6-points', 'Passer de 4,7 à 4,9 étoiles'],
      ['superhost-airbnb-criteres-methode-2026', 'Devenir Superhost : les 4 critères'],
      ['airbnb-guest-favorites-2026-criteres-badge-coup-de-coeur', 'Obtenir le badge Coup de cœur'],
      ['repondre-avis-5-etoiles-airbnb-transformer-reservations', 'Répondre à un avis 5 étoiles'],
      ['profil-hote-airbnb-bio-photo-confiance', 'Un profil d’hôte qui donne confiance'],
    ] },
  { id: 'recherche', icone: 'magnifying-glass', court: 'Être vu', titre: 'Être vu sur Airbnb,', em: 'sans recette magique',
    conseil: 'Airbnb regarde surtout la qualité, la popularité, le prix et l’emplacement. Coche tous tes équipements : les voyageurs filtrent avec.', mots: /./,
    liste: [
      ['optimiser-annonce-airbnb', 'Les 8 éléments qui font la différence'],
      ['annonce-airbnb-sans-reservation-7-causes', 'Pas de réservation : 7 causes à vérifier'],
      ['statistiques-annonce-airbnb-4-kpis-essentiels', 'Lire les 4 statistiques utiles'],
      ['reservation-instantanee-airbnb-activer-desactiver-2026', 'Réservation instantanée : l’activer ou non'],
      ['mettre-annonce-lcd-pause-hiver-6-regles-classement-airbnb', 'Mettre ton annonce en pause l’hiver'],
      ['recherches-voyageurs-airbnb-tendances-emergentes-2026', 'Ce que les voyageurs cherchent'],
      ['algorithme-airbnb-2026-criteres-classement', 'Le classement Airbnb, selon Airbnb'],
    ] },
  { id: 'booking', icone: 'bed', court: 'Booking.com', titre: 'Booking.com,', em: 'l’autre vitrine',
    conseil: 'Compare les commissions, le paiement et l’annulation avant de t’inscrire, et relie tes calendriers pour éviter les doublons.', mots: /booking/,
    liste: [
      ['booking-com-hotes-location-courte-duree-guide', 'Booking.com : tout savoir avant de t’inscrire'],
      ['airbnb-vs-booking-com-location-courte-duree', 'Airbnb ou Booking.com : lequel choisir'],
      ['optimiser-annonce-booking-com-2026-classement', 'Améliorer ton annonce Booking.com'],
      ['chatgpt-booking-com-impact-hotes-lcd', 'Booking.com dans ChatGPT : ce qui change'],
    ] },
  { id: 'google', icone: 'map-pin', court: 'Google et réseaux', titre: 'Google et réseaux,', em: 'être trouvé ailleurs',
    conseil: 'Commence par une seule chose et tiens-la dans la durée : une fiche Google complète, ou un réseau que tu aimes vraiment.', mots: /google|gmb|instagram|seo|blog|email|parrainage|tiktok|facebook/,
    liste: [
      ['google-my-business-reservations-directes-hotes-lcd', 'Fiche Google : des réservations sans intermédiaire'],
      ['google-my-business-hotes-lcd', 'Pourquoi créer ta fiche Google'],
      ['seo-local-hote-lcd-google-maps-visibilite', 'Apparaître sur Google Maps'],
      ['instagram-hotes-lcd-attirer-voyageurs-reservations-directes', 'Débuter sur Instagram'],
      ['instagram-reels-tiktok-lcd-attirer-voyageurs', 'Reels et TikTok : 6 formats de vidéo'],
      ['gmb-questions-reponses-hotes-lcd-optimiser', 'Google : où répondre aux questions'],
      ['formation-google-my-business-lcd-contenu', 'La formation Fiche Google, en détail'],
      ['blog-hote-lcd-strategie-trafic-organique', 'Tenir un blog pour ta location'],
      ['email-marketing-newsletter-hote-lcd', 'Une lettre pour faire revenir tes voyageurs'],
      ['programme-parrainage-voyageurs-fidelisation-lcd', 'Récompenser ceux qui te recommandent'],
    ] },
]

// Ces articles n'ont pas de photo dans img/blog (photos de l'annonce fictive)
export const PHOTOS = {
  'refaire-annonce-airbnb-7-etapes': '/img/refonte/chambre.webp',
  'regles-maison-airbnb-2027-corriger-avant-mars': '/img/refonte/cuisine.webp',
  'annonce-airbnb-sans-reservation-7-causes': '/img/refonte/salon.webp',
}
const VISIBLES = 5 // le premier en grand, quatre en lignes, le reste se déplie

/** Range les articles : liste écrite d'abord, puis les nouveaux d'après leur adresse. */
export function ranger(arts, tous) {
  const parSlug = new Map(tous.map(a => [a.slug, a])), pris = new Set()
  const groupes = THEMES.map(t => ({ ...t, articles: t.liste.filter(([s]) => parSlug.has(s)).map(([s, court]) => (pris.add(s), { ...parSlug.get(s), court })) }))
  const defaut = groupes.find(g => g.id === 'recherche')
  for (const a of arts) if (!pris.has(a.slug)) (groupes.find(g => g !== defaut && g.mots.test(a.slug)) || defaut).articles.push({ ...a, court: a.title })
  return groupes.filter(g => g.articles.length)
}

export const TITRE = 'Conseils annonce Airbnb : titre, photos, avis | Guidhôte'
export const DESCRIPTION = 'Titre, photos, description, avis, visibilité : mes conseils pour améliorer ton annonce Airbnb, rangés par sujet, avec par où commencer.'

export const CSS = `
:root{--g:#004C3F;--gd:#003329;--y:#FFD56B;--td:#0F1A0D;--tl:#4A5A47;--bd:#E3E8E0}*{box-sizing:border-box}body{margin:0;font-family:'Outfit','Outfit Fallback',sans-serif;color:var(--td);background:#fff}h1,h2,h3{font-family:'Fraunces','Fraunces Fallback',serif;font-weight:400;margin:0}p{margin:0}em{font-weight:300}
.hero{background:radial-gradient(60% 70% at 85% 20%,#0a5a49,transparent 70%),linear-gradient(165deg,#00261e,#003329 60%,#004C3F);color:#fff}.brd{font-size:13px}.brd a{text-decoration:none}.hero h1 em,.vt h2 em{color:var(--y)}.lead{font-size:18px;line-height:1.6;color:rgba(255,255,255,.82);margin:20px 0 28px;max-width:560px}
.bt{display:inline-flex;align-items:center;justify-content:center;gap:9px;min-height:50px;padding:0 24px;border-radius:12px;font-weight:600;font-size:15.5px;text-decoration:none}.bt.y{background:var(--y);color:var(--gd)}.bt.c{border:1px solid rgba(255,255,255,.4);color:#fff}.bts{display:flex;gap:12px;flex-wrap:wrap}
.saut{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px;border-top:1px solid rgba(255,255,255,.16);padding-top:26px;margin-top:44px}.saut a{display:flex;align-items:center;gap:10px;color:#fff;text-decoration:none;font-size:15px;line-height:1.3;min-height:44px}.saut i{color:var(--y);font-size:22px}.saut a:hover{color:var(--y)}
.eyb{font-size:12px;letter-spacing:.12em;text-transform:uppercase;font-weight:600;color:#556B2F;margin-bottom:10px!important}.vt .eyb{color:var(--y)}.cr{background:#F7F8F4}.vt{background:#003329;color:#fff}.ti2{max-width:660px;margin-bottom:30px}.ti2 p:last-child{font-size:16px;line-height:1.7;color:var(--tl);margin-top:12px}.vt .ti2 p:last-child{color:rgba(255,255,255,.8)}
.c3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}.gc{display:flex;flex-direction:column;background:#fff;border:1px solid var(--bd);border-radius:20px;overflow:hidden;text-decoration:none;color:var(--td);transition:transform .18s,box-shadow .18s}.gc:hover{transform:translateY(-4px);box-shadow:0 22px 46px -30px rgba(0,51,41,.5)}.gc img{display:block;width:100%;height:auto;aspect-ratio:600/315;object-fit:cover}.gc div{padding:20px 22px 22px;display:flex;flex-direction:column;flex:1}.gc h3{font-size:22px;line-height:1.25}.gc p{font-size:15.5px;line-height:1.6;color:var(--tl);margin:8px 0 16px}.gc span{margin-top:auto;font-weight:600;font-size:15px;color:var(--g);display:flex;align-items:center;gap:8px}
.th{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:40px;align-items:start}.sec[id]{scroll-margin-top:84px}
.li{display:block}.li a{display:grid;grid-template-columns:104px minmax(0,1fr) 20px;gap:16px;align-items:center;padding:12px 0;border-top:1px solid var(--bd);text-decoration:none;color:var(--td)}.li>a:first-child{border-top:0;padding-top:0}.li img,.li .ic{display:grid;place-items:center;width:104px;height:70px;object-fit:cover;border-radius:12px;background:#E8F1EC;color:var(--g);font-size:24px}.li b{display:block;font-weight:500;font-size:16.5px;line-height:1.35}.li small{font-size:13.5px;color:var(--tl);display:block;margin-top:3px}.li a>i{color:var(--g)}.li a:hover b{color:var(--g)}
.li summary{list-style:none;cursor:pointer;border-top:1px solid var(--bd);padding:15px 0;font-weight:600;font-size:15px;color:var(--g);display:flex;gap:8px;align-items:center;min-height:44px}.li summary::-webkit-details-marker{display:none}.li details[open] summary i{transform:rotate(180deg)}
.vt .c3 a{border:1px solid rgba(255,255,255,.18);border-radius:20px;padding:24px;text-decoration:none;color:#fff;display:flex;flex-direction:column}.vt .c3 a:hover{border-color:var(--y)}.vt .c3 i.gi{font-size:26px;color:var(--y)}.vt .c3 h3{font-size:22px;margin:14px 0 6px}.vt .c3 p{font-size:15.5px;line-height:1.6;color:rgba(255,255,255,.8);margin-bottom:16px}.vt .c3 span{margin-top:auto;color:var(--y);font-weight:600;font-size:15px}
.oc{display:flex;flex-wrap:wrap;gap:8px}.oc a{font-size:14.5px;padding:10px 16px;border-radius:99px;background:#F1F4EF;color:var(--g);text-decoration:none}
@media(max-width:1100px){.saut{grid-template-columns:repeat(3,minmax(0,1fr))}}@media(max-width:860px){.c3,.th{grid-template-columns:minmax(0,1fr)}.th{gap:22px}}@media(max-width:640px){.saut{grid-template-columns:repeat(2,minmax(0,1fr))}.bts .bt{width:100%}.li a{grid-template-columns:88px minmax(0,1fr) 16px;gap:13px}.li img,.li .ic{width:88px;height:64px}}
`.trim()

export function pageConseils({ url, arts, tous, autres, photo, esc, jsonLd }) {
  const groupes = ranger(arts, tous)
  const img = a => PHOTOS[a.slug] || photo(a.slug)
  const lien = a => `/blog/${a.slug}`
  const grande = (a, h3, p, dernier) => `<a class="gc" href="${lien(a)}">${img(a) ? `<img src="${img(a)}" alt="" loading="lazy" width="600" height="315">` : ''}<div><h3>${h3}</h3><p>${p}</p><span>${dernier} <i class="ph-bold ph-arrow-right"></i></span></div></a>`
  const ligne = (a, t) => `<a href="${lien(a)}">${img(a) ? `<img src="${img(a)}" alt="" loading="lazy" width="104" height="70">` : `<span class="ic"><i class="ph ph-${t.icone}"></i></span>`}<div><b>${a.court}</b><small>${a.readTime} min de lecture</small></div><i class="ph-bold ph-arrow-right"></i></a>`
  const theme = (t, k) => {
    const [un, ...reste] = t.articles, vus = reste.slice(0, VISIBLES - 1), plus = reste.slice(VISIBLES - 1)
    return `<section class="sec${k % 2 ? ' cr' : ''}" id="${t.id}"><div class="s-in"><div class="ti2"><p class="eyb">${t.court}</p><h2>${t.titre} <em>${t.em}</em></h2><p>${t.conseil}</p></div>
<div class="th">${grande(un, un.court, un.description, 'Lire le conseil')}
<div class="li">${vus.map(a => ligne(a, t)).join('\n')}${plus.length ? `\n<details><summary>${plus.length > 1 ? `Voir ${plus.length} autres conseils` : 'Voir 1 autre conseil'} <i class="ph-bold ph-caret-down"></i></summary>${plus.map(a => ligne(a, t)).join('\n')}</details>` : ''}</div></div></div></section>`
  }
  const trouve = s => tous.find(a => a.slug === s)
  const depart = [
    ['titre-annonce-airbnb-optimiser-clics-visibilite', '/img/refonte/salon.webp', 'On te voit, mais on ne clique pas', 'Change la photo de couverture et le titre. Ce sont les deux seules choses qu’on voit dans la liste.', 'Revoir mon titre'],
    ['description-airbnb-500-caracteres-convertit-2026', null, 'On clique, mais on ne réserve pas', 'Relis ton prix, tes photos et le début de ta description. Le voyageur doit comprendre vite pour qui c’est.', 'Revoir ma description'],
    ['annonce-airbnb-sans-reservation-7-causes', '/img/blog/recherches-voyageurs-airbnb-tendances-emergentes-2026-600.webp', 'On ne te voit presque jamais', 'Vérifie ton calendrier, ton séjour minimum et tes équipements : un filtre suffit à te faire disparaître.', 'Vérifier les 7 causes'],
  ].filter(([s]) => trouve(s)).map(([s, im, t, p, l]) => `<a class="gc" href="/blog/${s}"><img src="${im || photo(s)}" alt="" width="600" height="315"><div><h3>${t}</h3><p>${p}</p><span>${l} <i class="ph-bold ph-arrow-right"></i></span></div></a>`).join('\n')

  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${TITRE}</title>
<meta name="description" content="${esc(DESCRIPTION)}">
<link rel="canonical" href="${url}">
<meta property="og:title" content="Conseils pour ton annonce Airbnb">
<meta property="og:description" content="${esc(DESCRIPTION)}">
<meta property="og:url" content="${url}">
<meta property="og:type" content="website">
<meta property="og:image" content="https://guidhote.fr/couverture-jason.webp">
<meta property="og:site_name" content="Guidhôte">
<meta name="robots" content="index, follow">
<link rel="alternate" type="application/rss+xml" title="Blog Guidhôte" href="/rss.xml">
<link rel="shortcut icon" href="/favicon.ico">
<link rel="icon" href="/favicon.ico?v=2026-06" sizes="any">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=2026-06">
<meta name="theme-color" content="#004C3F">
<link rel="stylesheet" href="/fonts/site-fonts.css?v=4e4cb4c62f">
<link rel="stylesheet" type="text/css" href="/fonts/phosphor-bold-subset.css?v=29999e9550">
<link rel="stylesheet" type="text/css" href="/fonts/phosphor-regular-subset.css?v=868073a0d4">
<style>
${CSS}
</style>
<script type="application/ld+json">
${jsonLd}
</script>
</head>
<body>
<script defer src="/nav.js"></script>
<header class="hero"><div class="s-in"><p class="brd" aria-label="Fil d'Ariane"><a href="/">Accueil</a> › <a href="/blog">Blog</a> › Visibilité</p><h1>Améliore ton annonce Airbnb, <em>un conseil à la fois</em></h1><p class="lead">Pas besoin de tout lire. Pars de ce qui bloque chez toi, corrige une chose, puis passe à la suivante.</p>
<div class="bts"><a class="bt y" href="/services/analyse-annonce-airbnb">Analyser mon annonce, gratuit <i class="ph-bold ph-arrow-right"></i></a><a class="bt c" href="#depart">Par où commencer</a></div>
<nav class="saut" aria-label="Sujets">${groupes.map(t => `<a href="#${t.id}"><i class="ph ph-${t.icone}"></i>${t.court}</a>`).join('')}</nav></div></header>
<main>
<section class="sec cr" id="depart"><div class="s-in"><div class="ti2"><p class="eyb">Par où commencer</p><h2>Qu’est-ce qui <em>bloque chez toi ?</em></h2></div><div class="c3">
${depart}
</div></div></section>
${groupes.map(theme).join('\n')}
<section class="sec vt"><div class="s-in"><div class="ti2"><p class="eyb">Pas le temps ?</p><h2>Je peux m’en occuper, <em>à ta place</em></h2></div><div class="c3">
<a href="/services/analyse-annonce-airbnb"><i class="gi ph ph-star"></i><h3>Analyser</h3><p>Colle ton lien : une note sur 100 et ce qu’il faut corriger en premier. Gratuit, sans compte.</p><span>Analyser mon annonce</span></a>
<a href="/services/refonte-annonce-airbnb"><i class="gi ph ph-pencil-simple"></i><h3>Refaire</h3><p>Je refais ton annonce de A à Z. Tu valides, et je la mets en ligne à ta place.</p><span>Refaire mon annonce</span></a>
<a href="/services/creation-annonce-airbnb"><i class="gi ph ph-plus-circle"></i><h3>Créer</h3><p>Tu débutes ? Tu réponds à 5 questions, je m’occupe des mots et des photos.</p><span>Créer mon annonce</span></a>
</div></div></section>
<section class="sec"><div class="s-in"><div class="ti2"><p class="eyb">Le blog</p><h2>D’autres sujets <em>pour les hôtes</em></h2></div><div class="oc">${autres}<a href="/blog">Tous les articles</a></div></div></section>
</main>
<script defer src="/footer.js"></script>
<script src="/cookie-banner.js" defer></script>
</body>
</html>
`
}
