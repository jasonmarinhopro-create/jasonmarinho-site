// Page /blog et pages de sujet /blog/categorie/<sujet> (29/12/2026), même style que « Tous les conseils »
// (page-conseils.mjs). Appelées par rebuild-blog.mjs : ne jamais modifier le HTML à la main.
//
// Les articles restent TOUS dans le HTML (grille « Tous les articles ») : Google les lit, seul l'affichage est limité.
import { CSS as BASE, PHOTOS } from './page-conseils.mjs'

export const TITRE = 'Blog location courte durée : conseils pour hôtes | Guidhôte'
export const DESCRIPTION = 'Prix, annonce, avis, impôts, règles, ménage : des conseils clairs pour gérer ta location courte durée, rangés par sujet. Par Jason Marinho.'

const DRIING = 'driing-plateforme-vacances-sans-commissions'

// Par où commencer : [photo, titre, phrase, [[slug, titre court]…], [lien, texte]]
const DEPART = [
  ['checklist-preparation-logement-avant-1ere-reservation', 'Je me lance', 'Les bases, avant ta première réservation.', [
    ['erreurs-debutant-location-courte-duree-premier-logement', 'Les 10 erreurs du premier logement'],
    ['checklist-preparation-logement-avant-1ere-reservation', 'Préparer ton logement, point par point'],
    ['declarer-activite-location-courte-duree-france-demarches', 'Déclarer ton activité'],
  ]],
  ['refaire-annonce-airbnb-7-etapes', 'Je veux plus de réservations', 'Ton annonce, tes prix et ton calendrier.', [
    ['annonce-airbnb-sans-reservation-7-causes', 'Pourquoi personne ne réserve'],
    ['refaire-annonce-airbnb-7-etapes', 'Refaire ton annonce en 7 étapes'],
    ['fixer-prix-minimum-airbnb-lcd', 'Fixer ton prix minimum'],
  ]],
  ['regime-reel-vs-micro-bic-decision-2026', 'Je veux être en règle', 'Mairie, impôts, assurance : sans jargon.', [
    ['numero-enregistrement-lcd-obtenir-etapes-pratiques', 'Obtenir ton numéro d’enregistrement'],
    ['regime-reel-vs-micro-bic-decision-2026', 'Micro-BIC ou régime réel'],
    ['regles-maison-airbnb-2027-corriger-avant-mars', 'Tes règles de la maison en 2027'],
  ]],
  ['devenir-prestataire-menage-airbnb-se-lancer', 'Je travaille pour des hôtes', 'Ménage, photo, dépannage, conciergerie.', [
    ['devenir-prestataire-menage-airbnb-se-lancer', 'Te lancer dans le ménage'],
    ['artisan-depannage-trouver-clients-hotes-airbnb', 'Trouver des clients hôtes'],
    ['prospection-conciergerie-trouver-premier-mandat', 'Décrocher ton premier mandat'],
  ]],
]

// Un bloc par sujet : [catégorie, icône, titre, phrase, articles choisis]
export const SUJETS = [
  ['visibilite', 'eye', 'Ton annonce', 'Titre, photos, description, avis.', [
    ['titre-annonce-airbnb-optimiser-clics-visibilite', 'Écrire un titre qui donne envie de cliquer'],
    ['photo-couverture-airbnb-7-criteres-algo-computer-vision', 'Choisir ta photo de couverture'],
    ['algorithme-airbnb-2026-criteres-classement', 'Le classement Airbnb, selon Airbnb']]],
  ['revenus', 'trend-up', 'Tes revenus', 'Prix, saisons, réservations en direct.', [
    ['frais-menage-airbnb-combien-facturer-2026', 'Combien facturer pour le ménage'],
    ['basse-saison-location-courte-duree-strategies-reservations', 'Remplir la basse saison'],
    ['location-directe-pourquoi-saffranchir-plateformes', 'Louer en direct, sans plateforme']]],
  ['experience', 'star', 'Tes voyageurs', 'Accueil, équipements, imprévus.', [
    ['obtenir-avis-5-etoiles-airbnb', 'Obtenir plus d’avis 5 étoiles'],
    ['livret-accueil-digital-creer-location-courte-duree', 'Créer ton livret d’accueil'],
    ['arnaques-airbnb-2026-classement-types-arnaques-hotes', 'Reconnaître les arnaques']]],
  ['fiscalite', 'receipt', 'Tes impôts', 'Déclarer sans te tromper.', [
    ['location-courte-duree-impots-france', 'Ce que tout hôte doit savoir'],
    ['lmnp-2027-meuble-tourisme-5-changements-amortissement-reel', 'Ce qui change en 2027'],
    ['taxe-sejour-lcd-comment-collecter', 'Collecter la taxe de séjour']]],
  ['reglementation', 'scales', 'Les règles', 'Mairie, voisins, assurance, sécurité.', [
    ['reglementation-lcd-france-2026', 'L’essentiel de la réglementation'],
    ['caution-lcd-5-regles-juridiques-2026-prelever-sans-risque', 'Prendre une caution sans risque'],
    ['droits-voisins-lcd-copropriete-litiges', 'Éviter les conflits de copropriété']]],
  ['automatisation', 'lightning', 'Gagner du temps', 'Messages, arrivées, calendriers.', [
    ['messages-airbnb-automatiser', 'Les 5 messages à automatiser'],
    ['serrure-connectee-igloohome-nuki-comparatif-2026', 'Comparer les serrures connectées'],
    ['gerer-lcd-distance-7-piliers-hote-absent', 'Gérer ton logement à distance']]],
  ['conciergerie', 'key', 'Conciergerie', 'La choisir, ou créer la tienne.', [
    ['conciergerie-airbnb-faire-appel-choisir', 'Bien choisir une conciergerie'],
    ['creer-conciergerie-airbnb-2025', 'Créer ta conciergerie'],
    ['contrat-mandat-conciergerie-lcd-modele-clauses', 'Les clauses du contrat']]],
  ['ressources', 'books', 'Outils et métiers', 'Checklists, modèles, conseils aux pros.', [
    ['outils-gratuits-indispensables-demarrer-lcd-2026', 'Les outils gratuits pour démarrer'],
    ['inventaire-logement-airbnb-modele-photos', 'Un modèle d’inventaire'],
    ['securiser-compte-airbnb-phishing-piratage-2026', 'Protéger ton compte Airbnb']]],
]

const CSS = BASE + `
.rech{display:flex;align-items:center;gap:12px;background:#fff;border-radius:14px;padding:0 8px 0 18px;max-width:560px;min-height:58px;color:var(--g)}.rech>i{font-size:20px}.rech input{flex:1;min-width:0;border:0;outline:0;background:none;font:400 16.5px 'Outfit','Outfit Fallback',sans-serif;color:var(--td);height:56px}.rech:focus-within{box-shadow:0 0 0 3px var(--y)}.rech button{border:0;background:var(--y);color:var(--gd);font:600 15px 'Outfit','Outfit Fallback',sans-serif;border-radius:10px;min-height:44px;padding:0 18px;cursor:pointer}
.saut.s8{grid-template-columns:repeat(4,minmax(0,1fr))}.saut small{display:block;font-size:13px;color:rgba(255,255,255,.66)}
.c4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px}.dp{background:#fff;border:1px solid var(--bd);border-radius:20px;overflow:hidden}.dp img{display:block;width:100%;height:auto;aspect-ratio:600/315;object-fit:cover}.dp>div{padding:20px 20px 10px}.dp h3{font-size:22px;line-height:1.25}.dp p{font-size:15px;line-height:1.5;color:var(--tl);margin:6px 0 12px}
.lk a{display:flex;justify-content:space-between;align-items:center;gap:12px;border-top:1px solid var(--bd);padding:12px 0;min-height:44px;text-decoration:none;color:var(--td);font-size:15.5px;line-height:1.35}.lk a:hover{color:var(--g)}.lk i{color:var(--g);flex:none}
.su{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}.sj{background:#fff;border:1px solid var(--bd);border-radius:20px;padding:26px 28px 14px;display:flex;flex-direction:column}.sj header{display:flex;gap:14px;align-items:center;margin-bottom:16px}.sj header>i{display:grid;place-items:center;width:50px;height:50px;border-radius:14px;background:#E8F1EC;color:var(--g);font-size:24px;flex:none}.sj h3{font-size:23px;line-height:1.2}.sj header p{font-size:15px;color:var(--tl);margin-top:3px}.sj .to{margin-top:auto;font-weight:600;color:var(--g)}
.dr{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:48px;align-items:center}.dr img{display:block;width:100%;height:auto;aspect-ratio:600/380;object-fit:cover;object-position:40% 75%;border-radius:20px}.dr h2 em{color:var(--y)}.dr p.tx{font-size:16px;line-height:1.7;color:rgba(255,255,255,.82);margin:14px 0 24px;max-width:520px}
.fi{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:26px}.fi a{font-size:14.5px;padding:10px 16px;min-height:44px;display:inline-flex;align-items:center;border-radius:99px;background:#F1F4EF;color:var(--g);text-decoration:none}.fi a.on{background:var(--g);color:#fff}
.gr{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:26px 18px}.ar{text-decoration:none;color:var(--td);display:block}.ar[hidden]{display:none}.ar img{display:block;width:100%;height:auto;aspect-ratio:600/315;object-fit:cover;border-radius:14px;background:#E8F1EC}.ar small{display:block;font-size:13.5px;color:var(--tl);margin:12px 0 4px}.ar h3{font:500 16.5px/1.4 'Outfit','Outfit Fallback',sans-serif}.ar p{display:none}.ar:hover h3{color:var(--g)}
.pl{text-align:center;margin-top:34px}.pl button{border:1px solid var(--g);background:#fff;color:var(--g);font:600 15.5px 'Outfit','Outfit Fallback',sans-serif;border-radius:12px;min-height:50px;padding:0 26px;cursor:pointer}.pl[hidden],.vide[hidden]{display:none}.vide{font-size:16px;color:var(--tl)}
.nl{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,460px);gap:40px;align-items:center}.nl .ti2{margin:0}.nl .rech{max-width:none}.nl #brevo-msg{font-size:14px;color:var(--y);margin-top:10px}.nl .pt{font-size:13.5px;color:rgba(255,255,255,.7);margin-top:10px}
.aut{display:block;background:#fff;border:1px solid var(--bd);border-radius:18px;padding:20px;text-decoration:none;color:var(--td)}.aut:hover{border-color:var(--g)}.aut i{font-size:24px;color:var(--g)}.aut b{display:block;font-weight:500;font-size:17px;margin:10px 0 3px}.aut small{font-size:14.5px;line-height:1.45;color:var(--tl)}
body.cherche main>section:not(#tous){display:none}
@media(max-width:1100px){.c4{grid-template-columns:repeat(2,minmax(0,1fr))}.gr{grid-template-columns:repeat(3,minmax(0,1fr))}}@media(max-width:860px){.su,.dr,.nl{grid-template-columns:minmax(0,1fr)}.dr{gap:26px}.gr{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:640px){.c4{grid-template-columns:minmax(0,1fr)}.saut.s8{grid-template-columns:repeat(2,minmax(0,1fr))}.sj{padding:22px 20px 10px}.gr{grid-template-columns:minmax(0,1fr);gap:0}.ar{display:grid;grid-template-columns:104px minmax(0,1fr);column-gap:14px;border-top:1px solid var(--bd);padding:14px 0}.ar img{grid-row:1/3;height:70px;aspect-ratio:auto}.ar small{margin:0 0 3px}.fi{flex-wrap:nowrap;overflow-x:auto;padding-bottom:4px}.fi a{flex:none}}`

const JS = `
(function(){
  var PAGE=16,limite=PAGE,cat='all',q='';
  var cartes=[].slice.call(document.querySelectorAll('#grille .ar')),champ=document.getElementById('blog-search-input');
  function net(s){return s.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g,'')}
  var textes=cartes.map(function(c){return net(c.textContent)});
  function voir(){
    var mots=net(q).split(/\\s+/).filter(Boolean),n=0;
    cartes.forEach(function(c,i){
      var ok=(cat==='all'||c.dataset.cat===cat)&&mots.every(function(m){return textes[i].indexOf(m)>=0});
      if(ok)n++;
      c.hidden=!ok||n>limite;
    });
    document.getElementById('compte').textContent=q?(n+(n>1?' articles trouvés':' article trouvé')):(n+(n>1?' articles':' article'));
    document.getElementById('plus').hidden=n<=limite;
    document.getElementById('vide').hidden=n>0;
    document.body.classList.toggle('cherche',!!q);
    document.querySelectorAll('.fi a').forEach(function(a){a.classList.toggle('on',a.dataset.filter===cat)});
  }
  champ.addEventListener('input',function(){q=champ.value.trim();cat='all';limite=PAGE;voir()});
  document.getElementById('rech').addEventListener('submit',function(e){e.preventDefault();q=champ.value.trim();voir();document.getElementById('tous').scrollIntoView({behavior:'smooth'})});
  document.querySelector('.fi').addEventListener('click',function(e){var a=e.target.closest('a');if(!a)return;e.preventDefault();cat=a.dataset.filter;limite=PAGE;history.replaceState(null,'',cat==='all'?'/blog':'/blog#'+cat);voir()});
  document.querySelector('#plus button').addEventListener('click',function(){limite+=PAGE;voir()});
  var h=location.hash.slice(1),f=h&&document.querySelector('.fi a[data-filter="'+h.replace(/[^a-z]/g,'')+'"]');
  if(f){cat=f.dataset.filter;document.getElementById('tous').scrollIntoView()}
  voir();
  var form=document.getElementById('brevo-form');
  form.addEventListener('submit',function(e){
    e.preventDefault();
    var mail=document.getElementById('brevo-email'),msg=document.getElementById('brevo-msg'),b=form.querySelector('button');
    b.disabled=true;b.textContent='Envoi...';
    fetch('/api/newsletter/subscribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:mail.value})})
      .then(function(r){if(r.ok){msg.textContent='Bienvenue ! Vérifie ta boîte mail.';mail.value=''}else msg.textContent='Déjà inscrit ou erreur, réessaie.'})
      .catch(function(){msg.textContent='Erreur réseau, réessaie.'})
      .then(function(){b.disabled=false;b.textContent='Je m\\u2019inscris'});
  });
})();`

const SITE = 'https://guidhote.fr'
const ld = o => `<script type="application/ld+json">\n${JSON.stringify(o)}\n</script>`
const fil = l => ({ '@type': 'BreadcrumbList', itemListElement: l.map(([name, u], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + u })) })
const EDITEUR = { '@type': 'Organization', '@id': `${SITE}/#organization`, name: 'Guidhôte', url: SITE }
const AUTEUR = { '@type': 'Person', name: 'Jason Marinho', url: `${SITE}/qui-suis-je` }

function tete({ titre, description, url, image, donnees, esc }) {
  return `<title>${titre}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="${url}">
<meta property="og:title" content="${esc(titre)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:site_name" content="Guidhôte">
<meta property="og:locale" content="fr_FR">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${image}">
<link rel="alternate" type="application/rss+xml" title="Blog Guidhôte" href="/rss.xml">
<link rel="icon" href="/favicon.ico?v=2026-06" sizes="any">
<link rel="icon" type="image/png" sizes="96x96" href="/icon-96.png?v=2026-06">
<link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png?v=2026-06">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=2026-06">
<link rel="manifest" href="/manifest.json?v=2026-06">
<meta name="theme-color" content="#004C3F">
<link rel="stylesheet" href="/fonts/site-fonts.css?v=0e0c369807">
<link rel="stylesheet" type="text/css" href="/fonts/phosphor-bold-subset.css?v=29999e9550">
<link rel="stylesheet" type="text/css" href="/fonts/phosphor-regular-subset.css?v=868073a0d4">
${ld(donnees)}`
}

export function pageBlog({ articles, categories, photo, esc }) {
  const par = new Map(articles.map(a => [a.slug, a]))
  const tri = [...articles].sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug))
  const nb = c => articles.filter(a => a.categorySlug === c).length
  const img = s => PHOTOS[s] || photo(s)
  const img600 = (s, plus = 'loading="lazy"') => img(s) ? `<img src="${img(s)}" alt="" ${plus} width="600" height="315">` : ''
  const liens = l => l.filter(([s]) => par.has(s)).map(([s, t]) => `<a href="/blog/${s}">${t} <i class="ph-bold ph-arrow-right"></i></a>`).join('')
  const [un, ...suite] = tri.filter(a => a.slug !== DRIING)
  const nom = a => categories[a.categorySlug].label
  const donnees = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'Blog', '@id': `${SITE}/blog`, name: 'Blog Guidhôte', url: `${SITE}/blog`, description: DESCRIPTION, inLanguage: 'fr-FR', publisher: EDITEUR, author: AUTEUR,
      blogPost: tri.slice(0, 10).map(a => ({ '@type': 'BlogPosting', headline: a.title, url: `${SITE}/blog/${a.slug}`, datePublished: a.date, author: AUTEUR })) },
    fil([['Accueil', '/'], ['Blog', '/blog']]) ] }

  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
${tete({ titre: TITRE, description: DESCRIPTION, url: `${SITE}/blog`, image: `${SITE}/img/partage/blog.jpg`, esc, donnees })}
<style>
${CSS}
</style>
</head>
<body>
<script defer src="/nav.js"></script>
<header class="hero"><div class="s-in"><nav class="brd" aria-label="Fil d'Ariane"><a href="/">Accueil</a> › Blog</nav><h1>Le blog des hôtes, <em>sans blabla</em></h1><p class="lead">Des réponses claires pour louer ton logement, soigner tes voyageurs et rester en règle.</p>
<form class="rech" id="rech" role="search"><i class="ph ph-magnifying-glass"></i><input type="search" id="blog-search-input" placeholder="Ménage, caution, taxe de séjour..." aria-label="Chercher un article" autocomplete="off"><button>Chercher</button></form>
<nav class="saut s8" aria-label="Sujets">${SUJETS.map(([c, i, t]) => `<a href="/blog/categorie/${c}"><i class="ph ph-${i}"></i><span>${t}<small>${nb(c)} articles</small></span></a>`).join('')}</nav></div></header>
<main>
<section class="sec cr" id="depart"><div class="s-in"><div class="ti2"><p class="eyb">Par où commencer</p><h2>Où en es-tu <em>aujourd’hui ?</em></h2></div><div class="c4">
${DEPART.map(([ph, t, p, l]) => `<div class="dp">${img600(ph)}<div><h3>${t}</h3><p>${p}</p><div class="lk">${liens(l)}</div></div></div>`).join('\n')}
</div></div></section>
<section class="sec" id="nouveaux"><div class="s-in"><div class="ti2"><p class="eyb">Nouveau</p><h2>Les derniers <em>articles</em></h2></div><div class="th"><a class="gc" href="/blog/${un.slug}">${img600(un.slug)}<div><h3>${un.title}</h3><p>${un.description}</p><span>Lire l’article <i class="ph-bold ph-arrow-right"></i></span></div></a>
<div class="li">${suite.slice(0, 5).map(a => `<a href="/blog/${a.slug}">${img(a.slug) ? `<img src="${img(a.slug)}" alt="" loading="lazy" width="104" height="70">` : '<span class="ic"><i class="ph ph-article"></i></span>'}<div><b>${a.title}</b><small>${nom(a)} · ${a.readTime} min</small></div><i class="ph-bold ph-arrow-right"></i></a>`).join('\n')}</div></div></div></section>
<section class="sec cr" id="sujets"><div class="s-in"><div class="ti2"><p class="eyb">Par sujet</p><h2>Va droit <em>à ce qui t’intéresse</em></h2></div><div class="su">
${SUJETS.map(([c, i, t, p, l]) => `<div class="sj"><header><i class="ph ph-${i}"></i><div><h3>${t}</h3><p>${p}</p></div></header><div class="lk">${liens(l)}<a class="to" href="/blog/categorie/${c}">Voir les ${nb(c)} articles <i class="ph-bold ph-arrow-right"></i></a></div></div>`).join('\n')}
</div></div></section>
<section class="sec vt" id="driing"><div class="s-in dr"><img src="/img/blog/${DRIING}.webp" alt="Maison de vacances avec piscine, photo de la page d’accueil de Driing" loading="lazy" width="1200" height="760"><div><p class="eyb">Louer en direct</p><h2>Driing, <em>sans commission</em></h2><p class="tx">Une plateforme où le voyageur réserve directement avec toi. Je suis co-fondateur : je te dis donc comment elle marche, et à qui elle convient.</p><div class="bts"><a class="bt y" href="/blog/${DRIING}">Découvrir Driing <i class="ph-bold ph-arrow-right"></i></a><a class="bt c" href="/blog/location-directe-pourquoi-saffranchir-plateformes">Pourquoi louer en direct</a></div></div></div></section>
<section class="sec" id="tous"><div class="s-in"><div class="ti2"><p class="eyb" id="compte">${articles.length} articles</p><h2>Tous les <em>articles</em></h2></div>
<nav class="fi" aria-label="Filtrer les articles"><a class="on" href="/blog" data-filter="all">Tous</a>${Object.entries(categories).filter(([c]) => nb(c)).map(([c, x]) => `<a href="/blog/categorie/${c}" data-filter="${c}">${x.label}</a>`).join('')}</nav>
<div class="gr" id="grille">
<!-- BLOG:CARDS:START -->
${tri.map(a => `<a class="ar" data-cat="${a.categorySlug}" href="/blog/${a.slug}">${img600(a.slug)}<small>${nom(a)} · ${a.readTime} min</small><h3>${a.title}</h3><p>${a.description}</p></a>`).join('\n')}
<!-- BLOG:CARDS:END -->
</div>
<p class="vide" id="vide" hidden>Rien trouvé. Essaie un mot plus court, par exemple « ménage » ou « prix ».</p>
<div class="pl" id="plus"><button type="button">Voir plus d’articles</button></div></div></section>
<section class="sec vt" id="contact"><div class="s-in nl"><div class="ti2"><p class="eyb">Le Check-in</p><h2>Les conseils utiles, <em>dans ta boîte mail</em></h2><p>Ma lettre pour les hôtes. Gratuite, et tu te désinscris en un clic.</p></div><div><form class="rech" id="brevo-form"><i class="ph ph-envelope"></i><input type="email" id="brevo-email" required placeholder="ton@email.com" aria-label="Ton e-mail" autocomplete="email"><button>Je m’inscris</button></form><p id="brevo-msg" role="status"></p></div></div></section>
</main>
<script defer src="/footer.js"></script>
<script>${JS}</script>
<script src="/cookie-banner.js" defer></script>
</body>
</html>
`
}

// Pages de sujet : [titre Google, titre de page, partie en italique, phrase, description Google]
const PAGES = {
  revenus: ['Revenus Airbnb : prix, saisons et réservation directe', 'Gagner plus,', 'sans brader', 'Fixer tes prix, remplir les périodes creuses et louer en direct, sans dépendre d’une seule plateforme.', 'Fixer ses prix, remplir la basse saison, facturer le ménage, louer en direct : mes articles pour mieux gagner avec ta location courte durée.'],
  experience: ['Accueillir ses voyageurs Airbnb : avis, équipement, imprévus', 'Des voyageurs contents,', 'de l’arrivée au départ', 'Bien équiper, bien accueillir, et savoir quoi faire quand quelque chose se passe mal.', 'Avis 5 étoiles, équipement, ménage, pannes, arnaques : mes articles pour bien accueillir tes voyageurs et gérer les imprévus.'],
  ressources: ['Outils et modèles pour hôtes Airbnb et pros du ménage', 'Outils et métiers,', 'le concret', 'Des checklists, des modèles, et des conseils pour les pros qui travaillent avec des hôtes.', 'Checklists, modèles, outils gratuits et conseils aux photographes, équipes de ménage et artisans qui travaillent avec des hôtes.'],
  automatisation: ['Automatiser sa location Airbnb : messages, clés, calendrier', 'Gagner du temps,', 'sans perdre l’humain', 'Les messages, les arrivées et les calendriers qui tournent sans toi.', 'Messages automatiques, serrures connectées, boîte à clés, calendriers synchronisés : mes articles pour gagner du temps en location courte durée.'],
  reglementation: ['Réglementation Airbnb : mairie, voisins, assurance', 'Louer en règle,', 'l’esprit tranquille', 'Ce que demandent la mairie, la copropriété et l’assurance, expliqué simplement.', 'Numéro d’enregistrement, copropriété, caution, assurance, sécurité : les règles de la location courte durée, expliquées simplement.'],
  conciergerie: ['Conciergerie Airbnb : la choisir ou créer la tienne', 'Conciergerie,', 'des deux côtés', 'Pour l’hôte qui veut déléguer, et pour celui qui veut en faire son métier.', 'Choisir une conciergerie Airbnb, ou créer la tienne : tarifs, contrat, premiers mandats, équipe de ménage et logiciels.'],
  fiscalite: ['Impôts Airbnb : LMNP, micro-BIC, TVA, taxe de séjour', 'Tes impôts,', 'sans mal de tête', 'Choisir ton régime, déclarer, collecter la taxe de séjour : les règles, avec leurs sources.', 'LMNP, micro-BIC ou réel, TVA, taxe de séjour, attestations des plateformes : mes articles pour déclarer ta location courte durée.'],
  driing: ['Driing : louer ses vacances en direct, sans commission', 'Driing,', 'la réservation en direct', 'Je suis co-fondateur de cette plateforme : le voyageur y réserve directement avec l’hôte.', 'Driing, la plateforme de réservation en direct dont je suis co-fondateur : comment elle marche et à qui elle convient.'],
}
export const DESCRIPTIONS = Object.fromEntries(Object.entries(PAGES).map(([k, v]) => [k, v[4]]))

/** Page d'un sujet : fil d'Ariane, trois articles pour commencer, puis tous les articles avec photo. */
export function pageSujet({ slug, categories, articles, photo, esc }) {
  const [titre, h1, em, phrase, description] = PAGES[slug], url = `/blog/categorie/${slug}`, nom = categories[slug].label
  const arts = articles.filter(a => a.categorySlug === slug).sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug))
  const sujet = SUJETS.find(s => s[0] === slug), par = new Map(arts.map(a => [a.slug, a]))
  const img = s => PHOTOS[s] || photo(s)
  const im = s => img(s) ? `<img src="${img(s)}" alt="" loading="lazy" width="600" height="315">` : ''
  const debut = (sujet?.[4] || []).filter(([s]) => par.has(s))
  const donnees = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'CollectionPage', name: titre, url: SITE + url, description, inLanguage: 'fr-FR', isPartOf: { '@type': 'Blog', '@id': `${SITE}/blog`, name: 'Blog Guidhôte', url: `${SITE}/blog` }, publisher: EDITEUR,
      mainEntity: { '@type': 'ItemList', numberOfItems: arts.length, itemListElement: arts.map((a, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}/blog/${a.slug}`, name: a.title })) } },
    fil([['Accueil', '/'], ['Blog', '/blog'], [nom, url]]) ] }
  const autres = SUJETS.filter(s => s[0] !== slug)
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
${tete({ titre, description, url: SITE + url, image: `${SITE}/couverture-jason.webp`, esc, donnees })}
<style>
${CSS}
</style>
</head>
<body>
<script defer src="/nav.js"></script>
<header class="hero"><div class="s-in"><nav class="brd" aria-label="Fil d'Ariane"><a href="/">Accueil</a> › <a href="/blog">Blog</a> › ${nom}</nav><h1>${h1} <em>${em}</em></h1><p class="lead">${phrase}</p></div></header>
<main>
${debut.length ? `<section class="sec cr" id="depart"><div class="s-in"><div class="ti2"><p class="eyb">Par où commencer</p><h2>À lire <em>en premier</em></h2></div><div class="c3">
${debut.map(([s, t]) => `<a class="gc" href="/blog/${s}">${im(s)}<div><h3>${t}</h3><p>${par.get(s).description}</p><span>Lire l’article <i class="ph-bold ph-arrow-right"></i></span></div></a>`).join('\n')}
</div></div></section>` : ''}
<section class="sec" id="tous"><div class="s-in"><div class="ti2"><p class="eyb">${arts.length} article${arts.length > 1 ? 's' : ''}</p><h2>Tout sur <em>ce sujet</em></h2></div>
<div class="gr">
${arts.map(a => `<a class="ar" href="/blog/${a.slug}">${im(a.slug)}<small>${a.readTime} min de lecture</small><h3>${a.title}</h3></a>`).join('\n')}
</div></div></section>
<section class="sec cr" id="autres"><div class="s-in"><div class="ti2"><p class="eyb">Le blog</p><h2>Les autres <em>sujets</em></h2></div><div class="c4">
${autres.map(([c, i, t, p]) => `<a class="aut" href="/blog/categorie/${c}"><i class="ph ph-${i}"></i><b>${t}</b><small>${p}</small></a>`).join('\n')}
<a class="aut" href="/blog"><i class="ph ph-article"></i><b>Tout le blog</b><small>Chercher parmi tous les articles.</small></a>
</div></div></section>
</main>
<script defer src="/footer.js"></script>
<script src="/cookie-banner.js" defer></script>
</body>
</html>
`
}
