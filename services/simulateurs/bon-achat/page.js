/* « Ce bien est-il un bon achat ? » (29/12/2026) : formulaire et rapport.
   Calculs dans calcul.js, repères lus dans l'app (/api/public/bon-achat).
   Le bien est écrit après le # de l'adresse : jamais envoyé au serveur, et le
   lien rouvre le même rapport. Ordre des champs : lib/investor/bien-lien.ts. */
(function () {
  var C = window.BonAchat, $ = function (id) { return document.getElementById(id) }
  var APP = 'https://app.guidhote.fr', API = (location.hostname === 'localhost' ? 'http://localhost:3000' : APP) + '/api/public/bon-achat'
  var b = null, d = null, demande = 0, rythme = 'moyen', type = 'appartement', commune = null, jeton = 0, droits = []

  var nb = function (x) { return String(Math.abs(Math.round(x))).replace(/\B(?=(\d{3})+$)/g, '\u00A0') }
  var eur = function (x) { return (Math.round(x) < 0 ? '-' : '') + nb(x) + '\u00A0€' }
  var signe = function (x) { return (Math.round(x) > 0 ? '+' : '') + eur(x) }
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';' }) }
  var virg = function (x) { return String(x).replace('.', ',') }
  // Espaces insécables devant la ponctuation double, dans les phrases construites ici
  var fr = function (s) { return s.replace(/ (?=[€%?!;:»])/g, '\u00A0').replace(/« /g, '«\u00A0') }
  var lire = function (v) { var t = String(v).replace(/[\s\u00A0\u202F€]/g, '').replace(',', '.'); return /^\d+(\.\d+)?$/.test(t) ? Number(t) : null }
  var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
  var date = function (s) { var p = s.split('-'); return p[1] ? MOIS[p[1] - 1] + ' ' + p[0] : p[0] }

  function json (q) {
    var c = new AbortController(), t = setTimeout(function () { c.abort() }, 12000)
    return fetch(API + q, { signal: c.signal }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json() }).finally(function () { clearTimeout(t) })
  }

  // ── Ville : recherche de l'accueil (/suggestions.js), lue dans l'app ──
  var DEPS = '01Ain,02Aisne,03Allier,04Alpes-de-Haute-Provence,05Hautes-Alpes,06Alpes-Maritimes,07Ardèche,08Ardennes,09Ariège,10Aube,11Aude,12Aveyron,13Bouches-du-Rhône,14Calvados,15Cantal,16Charente,17Charente-Maritime,18Cher,19Corrèze,2ACorse-du-Sud,2BHaute-Corse,21Côte-d\'Or,22Côtes-d\'Armor,23Creuse,24Dordogne,25Doubs,26Drôme,27Eure,28Eure-et-Loir,29Finistère,30Gard,31Haute-Garonne,32Gers,33Gironde,34Hérault,35Ille-et-Vilaine,36Indre,37Indre-et-Loire,38Isère,39Jura,40Landes,41Loir-et-Cher,42Loire,43Haute-Loire,44Loire-Atlantique,45Loiret,46Lot,47Lot-et-Garonne,48Lozère,49Maine-et-Loire,50Manche,51Marne,52Haute-Marne,53Mayenne,54Meurthe-et-Moselle,55Meuse,56Morbihan,57Moselle,58Nièvre,59Nord,60Oise,61Orne,62Pas-de-Calais,63Puy-de-Dôme,64Pyrénées-Atlantiques,65Hautes-Pyrénées,66Pyrénées-Orientales,67Bas-Rhin,68Haut-Rhin,69Rhône,70Haute-Saône,71Saône-et-Loire,72Sarthe,73Savoie,74Haute-Savoie,75Paris,76Seine-Maritime,77Seine-et-Marne,78Yvelines,79Deux-Sèvres,80Somme,81Tarn,82Tarn-et-Garonne,83Var,84Vaucluse,85Vendée,86Vienne,87Haute-Vienne,88Vosges,89Yonne,90Territoire de Belfort,91Essonne,92Hauts-de-Seine,93Seine-Saint-Denis,94Val-de-Marne,95Val-d\'Oise,971Guadeloupe,972Martinique,973Guyane,974La Réunion,976Mayotte'.split(',')
    .reduce(function (o, x) { var m = /^(\d[\dAB]\d?)(.*)$/.exec(x); o[m[1]] = m[2]; return o }, {})
  var ligne = function (c) { return { value: c.nom + ' (' + c.dep + ')', sub: DEPS[c.dep] || '', commune: { insee: c.insee, nom: c.nom, dep: c.dep } } }
  var champ = $('f-ville')
  function chercher (q) { return json('?q=' + encodeURIComponent(q.replace(/\s*\([\dAB]+\)$/, ''))).then(function (r) { return r.communes }) }
  champ._jmsRemote = function (q) { return chercher(q).then(function (l) { return l.map(ligne) }) }
  champ._jmsCache = { '': [['75056', 'Paris', '75'], ['69123', 'Lyon', '69'], ['13055', 'Marseille', '13'], ['33063', 'Bordeaux', '33'], ['06088', 'Nice', '06'], ['74010', 'Annecy', '74'], ['35288', 'Saint-Malo', '35']].map(function (x) { return ligne({ insee: x[0], nom: x[1], dep: x[2] }) }) }
  function choisir (c) { var l = ligne(c); commune = l.commune; champ._jmsItem = l; champ.value = l.value }
  champ.addEventListener('input', function (e) { commune = null; if (e.isTrusted) champ._jmsItem = null })
  champ.addEventListener('change', function () { var i = champ._jmsItem; if (i && i.value === champ.value) { commune = i.commune; erreur('') } })

  // ── Formulaire ───────────────────────────────────────────────────────
  function poserType (t) { type = t; document.querySelectorAll('[data-type]').forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.type === t) }) }
  document.querySelectorAll('[data-type]').forEach(function (x) { x.onclick = function () { poserType(x.dataset.type) } })
  // Milliers séparés pendant la frappe, sans déplacer le curseur
  function milliers (x) {
    x.addEventListener('input', function () {
      var c = x.value.slice(0, x.selectionStart).replace(/\D/g, '').length, t = x.value.replace(/\D/g, '').replace(/^0+(?=\d)/, ''), v = t ? nb(t) : ''
      if (x.value === v) return
      x.value = v
      for (var i = 0, k = 0; k < c && i < v.length; i++) if (/\d/.test(v[i])) k++
      x.setSelectionRange(i, i)
    })
  }
  ;['f-prix', 'g-charges', 'g-travaux', 'g-apport', 'g-nuit'].forEach(function (i) { milliers($(i)) })
  function auM2 () { var p = lire($('f-prix').value), m = lire($('f-surface').value); $('f-m2').textContent = p >= 1000 && m >= 5 ? eur(p / m) + ' le m²' : '' }
  $('f-prix').addEventListener('input', auM2); $('f-surface').addEventListener('input', auM2)
  var radio = function (n) { return document.querySelector('#f [name=' + n + ']:checked').value }
  var cocher = function (n, v) { document.querySelector('#f [name=' + n + '][value="' + v + '"]').checked = true }
  function erreur (t, id) {
    ['f-ville', 'f-prix', 'f-surface'].forEach(function (i) { $(i).setAttribute('aria-invalid', i === id) })
    $('f-err').textContent = t; $('f-err').hidden = !t; if (id) $(id).focus()
  }
  $('f').addEventListener('submit', function (e) {
    e.preventDefault()
    var prix = lire($('f-prix').value), surface = lire($('f-surface').value), q = champ.value.trim()
    if (!q) return erreur('Écris la ville du bien.', 'f-ville')
    if (!prix || prix < 1000 || prix > 1e8) return erreur('Écris le prix demandé, en euros.', 'f-prix')
    if (!surface || surface < 5 || surface > 5000) return erreur('Écris la surface, en m².', 'f-surface')
    erreur(''); occupe(true)
    // Ville tapée sans choisir dans la liste : prise seulement si une seule commune convient
    ;(commune ? Promise.resolve([commune]) : chercher(q)).then(function (r) {
      if (r.length !== 1) { occupe(false); erreur(r.length ? 'Plusieurs communes portent ce nom : choisis la tienne dans la liste.' : 'Je ne trouve pas cette commune. Vérifie son nom.', 'f-ville'); return }
      if (!commune) choisir(r[0])
      prix = Math.round(prix)
      ouvrir({ insee: commune.insee, ville: commune.nom, prix: prix, surface: Math.round(surface), chambres: Math.min(4, radio('pieces') - 1), type: type, dpe: radio('dpe') || null, charges: null, travaux: 0, prixNuit: null, apport: Math.round(prix * C.REGLES.frais), duree: C.REGLES.duree, taux: C.REGLES.taux }, true)
    }).catch(panne)
  })
  function occupe (o) { $('f-ok').disabled = o; $('f-ok').firstElementChild.textContent = o ? 'Je calcule…' : 'Analyser ce bien' }
  function panne () { occupe(false); if (!d) vue(false); erreur('Je n\'arrive pas à lire les données de la commune. Réessaie dans un instant.') }

  // ── Adresse : bien écrit après le # ──────────────────────────────────
  function texte (x, prix) { return [x.insee, prix, x.surface, x.chambres, x.type === 'maison' ? 'm' : 'a', x.dpe || '', x.charges === null ? '' : x.charges, x.travaux || '', x.prixNuit || '', x.ville].join('_') }
  function relire (h) {
    var p; try { p = decodeURIComponent(h.slice(1)).split('_') } catch (e) { return null }
    var n = function (i, max) { var v = lire(p[i] || ''); return v === null || v > max ? null : v }
    var ent = function (i, max) { var v = n(i, max); return v === null ? null : Math.round(v) }
    if (p.length < 10 || !/^\d[\dAB]\d{3}$/.test(p[0]) || !(ent(1, 1e8) >= 1000) || !(ent(2, 5000) >= 5) || ent(3, 4) === null) return null
    var prix = ent(1, 1e8), duree = ent(11, 30), taux = n(12, 15), apport = ent(10, 1e8)
    return { insee: p[0], ville: p[9], prix: prix, surface: ent(2, 5000), chambres: ent(3, 4), type: p[4] === 'm' ? 'maison' : 'appartement', dpe: /^[A-G]$/.test(p[5]) ? p[5] : null, charges: ent(6, 1e5), travaux: ent(7, 1e8) || 0, prixNuit: ent(8, 1e4) || null, apport: apport === null ? Math.round(prix * C.REGLES.frais) : apport, duree: duree || C.REGLES.duree, taux: taux === null ? C.REGLES.taux : taux }
  }
  function ecrire () { history.replaceState(history.state, '', '#' + encodeURIComponent(texte(b, demande) + '_' + [b.apport, b.duree, b.taux].join('_'))) }
  function vue (rapport) {
    document.documentElement.classList.toggle('ba-r', rapport)
    $('rapport').hidden = $('tableau').hidden = !rapport
  }
  function depuisAdresse () {
    var x = relire(location.hash)
    if (x) ouvrir(x); else { jeton++; d = null; occupe(false); vue(false) }
  }

  function ouvrir (x, nouveau) {
    var moi = ++jeton; occupe(true); erreur('')
    json('?insee=' + x.insee + '&chambres=' + Math.min(3, x.chambres)).then(function (r) {
      if (moi !== jeton) return
      occupe(false); b = x; d = r; demande = x.prix; b.ville = r.marche.nom; rythme = 'moyen'
      commune = { insee: r.marche.insee, nom: r.marche.nom, dep: r.marche.dep }
      choisir(commune); $('f-prix').value = nb(b.prix); $('f-surface').value = b.surface
      cocher('pieces', b.chambres + 1); cocher('dpe', b.dpe || ''); poserType(b.type); auM2()
      $('g-charges').value = b.charges === null ? '' : nb(b.charges); $('g-travaux').value = b.travaux ? nb(b.travaux) : ''
      $('g-apport').value = nb(b.apport); $('g-duree').value = b.duree; $('g-taux').value = virg(b.taux)
      $('g-nuit').value = b.prixNuit || ''; $('g-nuit').placeholder = r.marche.nuit ? r.marche.nuit.prix : 'À remplir'
      $('r-curseur').min = Math.max(1000, Math.floor(demande * 0.6 / 1000) * 1000); $('r-curseur').max = Math.ceil(demande * 1.1 / 1000) * 1000
      // Le retour du navigateur ramène au formulaire
      if (nouveau) history.pushState(null, '', location.pathname + location.search)
      vue(true); fixe(); calculer(true); mesurer(); window.scrollTo(0, 0); $('r-v').focus({ preventScroll: true })
    }).catch(function () { if (moi === jeton) panne() })
  }

  // ── Rapport ──────────────────────────────────────────────────────────
  var SP = '<a href="https://www.service-public.gouv.fr/particuliers/vosdroits/F2043" target="_blank" rel="noopener">Service-public</a>, vérifié le 21 mai 2026'
  function dpe () {
    var c = b.dpe, dom = /^97/.test(d.marche.dep)
    if (!c) return ['À demander', '', 'Il doit figurer dans l\'annonce', 'Le DPE doit figurer dans l\'annonce. Quand la ville exige un changement d\'usage, il faut une classe A à E aujourd\'hui, puis A à D à partir de 2034, en métropole.']
    if (dom) return ['À vérifier', '', 'Règles différentes outre-mer', 'Les règles de classe énergétique ne sont pas les mêmes outre-mer. Demande à la mairie ce qui s\'applique.']
    if (c === 'F' || c === 'G') return ['Ça bloque', 'no', 'Refusé si la ville exige un changement d\'usage', 'Quand la ville exige un changement d\'usage, il faut une classe A à E. Et à l\'année, ' + (c === 'G' ? 'un logement classé G ne peut plus être mis en location depuis 2025.' : 'un logement classé F ne pourra plus être mis en location à partir de 2028.')]
    if (c === 'E') return ['Ça passe jusqu\'en 2033', '', 'En 2034, il faudra A à D', 'Quand la ville exige un changement d\'usage, la classe E suffit aujourd\'hui. À partir de 2034, il faudra A à D. À l\'année aussi, la classe E s\'arrête en 2034 : prévois des travaux.']
    return ['Ça passe', 'ok', 'Aujourd\'hui, et en 2034 aussi', 'Quand la ville exige un changement d\'usage, il faut une classe A à E aujourd\'hui, puis A à D à partir de 2034.']
  }
  var CLASSES = { A: '#5DB075', B: '#8CC46A', C: '#C3D85C', D: '#F3DE5C', E: '#F2BC57', F: '#E99255', G: '#DD6A55' }
  var tete = function (icone, t) { return '<p class="l"><i class="ph ph-' + icone + '"></i>' + t + '</p>' }

  // ── À faire avant une offre : six démarches, chacune avec son raccourci ──
  var faits = [], CLE = ''
  function demarches () {
    var app = b.type === 'appartement', bien = (app ? 'l\'appartement' : 'la maison') + ' de ' + b.surface + ' m² à ' + eur(demande)
    return [
      ['bank', '#E8F1EC', 'Écris à la mairie', 'Demande si un changement d\'usage est exigé, et garde la réponse écrite.', ['copy', 'Copier le message', 'copie', 'Bonjour,\n\nJ\'envisage d\'acheter ' + (app ? 'un appartement' : 'une maison') + ' dans votre commune pour le louer en meublé de tourisme. Ce ne serait pas ma résidence principale.\n\nUne autorisation de changement d\'usage est-elle exigée ? Y a-t-il un quota, une compensation ou un nombre de nuits maximum ?\n\nJe vous remercie de votre réponse par écrit.\n\nCordialement,']],
      ['file-text', '#FFF4D2', app ? 'Lis le règlement' : 'Cherche un règlement', app ? 'Le règlement de copropriété et les trois derniers procès-verbaux d\'assemblée.' : 'Demande si la maison est en copropriété ou en lotissement, et lis le règlement.', ['copy', 'Copier le message', 'copie', 'Bonjour,\n\n' + bien.charAt(0).toUpperCase() + bien.slice(1) + ' m\'intéresse. Avant de faire une offre, pouvez-vous m\'envoyer :\n' + (app ? '- le règlement de copropriété ;\n- les trois derniers procès-verbaux d\'assemblée ;\n- le montant exact des charges ;\n' : '- le règlement de copropriété ou de lotissement, s\'il y en a un ;\n') + '- la dernière taxe foncière ;\n- le DPE complet et l\'état des risques.\n\nMerci d\'avance,']],
      ['moon', '#F5E9DF', 'Relève cinq prix', 'Cinq annonces proches, de la même taille, sur la même semaine.', ['pencil-simple', 'Écrire le prix par nuit', 'ouvre', 'g-nuit']],
      ['receipt', '#EEF1EA', app ? 'Demande les charges' : 'Demande la taxe foncière', app ? 'Le montant exact des charges, et la dernière taxe foncière.' : 'C\'est la dépense que je ne compte pas : garde-la en tête.', app ? ['pencil-simple', 'Écrire les charges', 'ouvre', 'g-charges'] : null],
      ['wrench', '#E8F1EC', 'Fais chiffrer', 'Un devis pour les travaux, une liste pour les meubles.', ['pencil-simple', 'Écrire le montant', 'ouvre', 'g-travaux']],
      ['hand-coins', '#FFF4D2', 'Vérifie le prêt', 'Avec ta banque ou un courtier de ton choix : apport, durée et taux.', ['pencil-simple', 'Mettre mes chiffres', 'ouvre', 'g-apport']]
    ]
  }
  function etapes () {
    $('r-ac').innerHTML = demarches().map(function (x, i) {
      var a = x[4]
      return '<li' + (faits[i] ? ' class="ok"' : '') + '><div class="ac-h" style="background:' + x[1] + '"><b aria-hidden="true">' + (i + 1) + '</b><i class="ph ph-' + x[0] + '"></i></div><div class="ac-t"><h3>' + x[2] + '</h3><p class="d">' + x[3] + '</p></div><div class="ac-b">' +
        (a ? '<button type="button" ' + (a[2] === 'copie' ? 'data-copie="' + i + '"' : 'data-ouvre="d-regl" data-champ="' + a[3] + '"') + '><i class="ph ph-' + a[0] + '"></i><span>' + a[1] + '</span></button>' : '<span></span>') +
        '<button type="button" data-fait="' + i + '" aria-pressed="' + !!faits[i] + '"><span><i class="ph-bold ph-check"></i></span>C\'est fait</button></div></li>'
    }).join('')
    var n = faits.filter(Boolean).length
    $('r-fait').textContent = n === 6 ? 'Tout est fait' : n + ' sur 6'; $('r-fait-b').style.width = n / 6 * 100 + '%'
  }

  // Tout ce qui ne dépend pas du prix ni des réglages
  function fixe () {
    var m = d.marche, r = d.regle, e = dpe(), app = b.type === 'appartement', q = d.risques
    var exemple = texte(b, demande).indexOf('76351_95000_40_1_a_D_90_4000_') === 0
    var ville = m.nom.replace(/ \d+e?r?e? Arrondissement$/, ''), slug = ville.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-')
    $('r-photo').innerHTML = '<img src="' + (exemple ? '/img/exemple-fiches/photo-salon-3.webp' : '/img/villes/' + slug + '.webp') + '" alt="' + (exemple ? 'Salon de l\'exemple' : esc(ville)) + '">' + (exemple ? '<span class="bdg">Exemple : bien fictif, marché réel</span>' : '') +
      '<div class="ph-t"><span class="ph-v">' + (app ? 'Appartement' : 'Maison') + ', ' + esc(m.nom) + ' (' + m.dep + ')</span><b>' + eur(demande) + '</b><span class="chs"><span>' + b.surface + ' m²</span><span>' + (b.chambres === 4 ? '5 pièces et plus' : b.chambres ? b.chambres + 1 + ' pièces' : 'Studio') + '</span><span>' + eur(demande / b.surface) + ' le m²</span></span></div>'
    // Pas de photo de cette ville : le fond vert suffit
    $('r-photo').firstElementChild.onerror = function () { this.remove() }

    var L = droits = [
      ['bank', r ? (r.niveau === 'bloquant' ? 'no' : '') : '', 'La mairie', r ? r.titre : 'À demander par écrit', r ? [r.resume].concat(r.points).join(' ') : 'Je n\'ai pas de règle locale vérifiée pour cette commune. Cela ne veut pas dire qu\'il n\'y en a pas. ' + d.note, r ? '<a href="' + esc(r.source.url) + '" target="_blank" rel="noopener">' + esc(r.source.label) + '</a>, ' + esc(r.verifie) : SP],
      ['buildings', '', 'La copropriété', 'Règlement à lire', (app ? 'Cherche' : 'Si la maison est en copropriété ou en lotissement : cherche') + ' « meublé de tourisme » ou « habitation bourgeoise » dans le règlement. Si la location est permise, le syndic doit être prévenu.', SP],
      ['lightning', e[1], 'Le DPE' + (b.dpe ? ', classe ' + b.dpe : ''), e[0], e[3], SP + (/[EFG]/.test(b.dpe || '') ? ', et <a href="https://www.service-public.gouv.fr/particuliers/vosdroits/F2042" target="_blank" rel="noopener">logement décent</a>' : '')],
      ['waves', '', 'Les risques', q === null ? 'Site officiel sans réponse' : q.length ? q.length + (q.length > 1 ? ' risques recensés' : ' risque recensé') + ' dans la commune' : 'Rien de recensé dans la commune', q === null ? 'Je n\'ai pas pu lire le site officiel des risques. Regarde l\'adresse du bien directement.' : q.length ? 'Recensés dans la commune : ' + q.map(function (x) { return x.charAt(0).toLowerCase() + x.slice(1) }).join(', ') + '. L\'état des risques remis par le vendeur précise l\'adresse.' : 'Lis quand même l\'état des risques remis par le vendeur.', '<a href="https://www.georisques.gouv.fr/" target="_blank" rel="noopener">Géorisques</a>, lu aujourd\'hui, commune entière']]
    $('c-droit').innerHTML = L.map(function (x) { return '<button type="button" data-ouvre="d-droit" class="' + x[1] + '"><i class="ph ph-' + x[0] + '"></i><span><b>' + x[2] + '</b><small>' + esc(x[3]) + '</small></span><i class="ph-bold ph-caret-right"></i></button>' }).join('')
    $('r-regles').innerHTML = fr(L.map(function (x) { return '<div class="bl"><span class="tg ' + x[1] + '">' + esc(x[3]) + '</span><h3>' + x[2] + '</h3><p class="d">' + esc(x[4]) + '</p><p class="sr">' + x[5] + '</p></div>' }).join(''))
    $('c-dpe').innerHTML = tete('lightning', 'DPE') + '<p class="gn' + (e[1] === 'no' ? ' n' : '') + ' f" style="font-size:36px;white-space:normal">' + e[0] + '</p><p class="su">' + e[2] + '</p><div class="dp" aria-hidden="true">' + 'ABCDEFG'.split('').map(function (c) { return '<span style="background:' + CLASSES[c] + '"' + (c === b.dpe ? ' class="on"' : '') + '>' + c + '</span>' }).join('') + '</div><button type="button" class="pied lien" data-ouvre="d-droit">La règle du DPE <i class="ph-bold ph-caret-right"></i></button>'
    CLE = 'bon-achat:' + [b.insee, demande, b.surface].join('_')
    try { faits = JSON.parse(localStorage.getItem(CLE)) || [] } catch (e) { faits = [] }
    etapes()
    var p = m.saison.part, haut = p.map(function (v, i) { return i }).sort(function (x, y) { return p[y] - p[x] }).slice(0, 3), max = p[haut[0]]
    $('c-saison').innerHTML = tete('calendar-dots', 'Quand ça se loue') + '<p class="gn f" style="font-size:36px;white-space:normal">' + Math.round(haut.reduce(function (t, i) { return t + p[i] }, 0)) + '\u00A0% des nuits en trois mois</p><p class="su">' + haut.slice().sort(function (x, y) { return x - y }).map(function (i) { return MOIS[i] }).join(', ').replace(/, ([^,]*)$/, ' et $1').replace(/^./, function (c) { return c.toUpperCase() }) + ' : garde de l\'argent pour les autres mois. Location à la nuit, ' + esc(m.saison.region) + ', Eurostat 2025.</p><div class="sai">' + p.map(function (v, i) { var h = haut.indexOf(i) >= 0; return '<div' + (h ? ' class="h"' : '') + '>' + (h ? '<b>' + Math.round(v) + '\u00A0%</b>' : '') + '<i style="height:' + (v / max * 100).toFixed(0) + '%" title="' + MOIS[i] + ' : ' + virg(v) + ' %"></i><span aria-label="' + MOIS[i] + '">' + MOIS[i].charAt(0).toUpperCase() + '</span></div>' }).join('') + '</div>'
  }

  // Une ligne et sa barre, à l'échelle de la plus grosse somme de la carte
  function lignes (L) {
    var max = Math.max.apply(null, L.map(function (x) { return Math.abs(x[1] || 0) })) || 1
    return '<div class="li">' + L.map(function (x, i) { return '<div class="lg' + (i ? '' : ' p') + '"><div><span>' + x[0] + '</span><b>' + (x[1] === null ? 'non comptées' : eur(x[1])) + '</b></div><span class="bb"><i style="width:' + (Math.abs(x[1] || 0) / max * 100).toFixed(1) + '%"></i></span></div>' }).join('') + '</div>'
  }
  function points (n, s) {
    var plein = s === null || s > 365 ? 365 : s, h = ''
    for (var i = 1; i <= 365; i++) h += '<i style="--k:' + i + '"' + (i <= n && i <= plein ? ' class="v"' : i <= plein ? ' class="j"' : i <= n ? ' class="w"' : '') + '></i>'
    return h
  }
  var src = function (a, t) { return '<div class="so"><b>' + a + '</b><span>' + t + '</span></div>' }
  var poche = function (v) { return Math.round(v) < 0 ? 'à sortir de ta poche chaque mois' : 'dans ta poche chaque mois' }
  var gros = function (v) { return '<p class="gn f' + (Math.round(v) < 0 ? ' n' : '') + '">' + signe(v) + '</p>' }

  // Titre et phrase du verdict, pour un prix donné
  function phrase (b) {
    var m = d.marche, an = C.financer(b, m).resteAn, v = C.verdict(b, m, d.regle && d.regle.niveau), p = C.prixPlanB(b, m)
    var proposer = p !== null && p > 0 && p < demande && p >= demande * 0.7, sansCh = b.charges === null && b.type === 'appartement'
    var anOk = an !== null && Math.round(an) >= 0, passoire = !/^97/.test(m.dep) && (b.dpe === 'F' || b.dpe === 'G')
    var VERS = proposer && b.prix > p ? ' Vers ' + eur(p) + ', il tiendrait au moins en location à l\'année.' : ''
    var T = {
      ville: ['Très difficile à louer <em>à la nuit</em> ici', esc((d.regle || {}).resume || '') + (an === null ? '' : anOk ? ' En revanche, loué à l\'année, le bien se paie seul.' : ' Et loué à l\'année, il manque de l\'argent chaque mois.') + (passoire ? ' La classe ' + b.dpe + ' pose aussi problème.' : '')],
      dpe: ['Le DPE peut <em>tout bloquer</em>', 'Avec une classe ' + b.dpe + ', une ville qui exige un changement d\'usage refusera ton dossier. Demande le coût des travaux d\'énergie avant de parler du prix.'],
      sansprix: ['Il me manque <em>le prix à la nuit</em>', 'Je n\'ai pas de prix relevé dans cette commune. Regarde cinq annonces proches et <button type="button" data-ouvre="d-regl" data-champ="g-nuit">écris leur prix moyen</button>.' + (an === null ? '' : anOk ? ' À l\'année, le bien se paie seul.' : ' À l\'année, il manque ' + eur(-an) + ' par mois.')],
      moyen: ['Sur le papier, <em>ça tient</em>', 'Au rythme moyen, la nuit paie les charges et le crédit.' + (an === null ? '' : anOk ? ' Et si tu ne peux pas louer à la nuit, l\'année les couvre aussi.' : ' Mais à l\'année, il manque de l\'argent : tu n\'as pas de solution de secours.') + ' Reste à avoir l\'accord de la mairie et de la copropriété.'],
      bon: ['Possible, si tu le <em>remplis bien</em>', 'Avec un bon rythme, la nuit paie tout. Au rythme moyen, il manque encore de l\'argent.'],
      bonsansplan: ['Possible, mais <em>sans filet</em>', 'La nuit ne paie tout qu\'avec un bon rythme. Et si tu dois louer à l\'année, il manque de l\'argent chaque mois.' + VERS],
      annee: ['Tient à l\'année, <em>pas à la nuit</em>', 'Loué à l\'année, le bien se paie seul. À la nuit, il manque encore de l\'argent, même avec un bon rythme.'],
      non: ['Pas <em>à ce prix</em>', (an === null ? 'Le bien ne se paie pas seul à la nuit, même avec un bon rythme.' : 'Le bien ne se paie pas seul, ni à la nuit même avec un bon rythme, ni à l\'année.') + VERS]
    }[v]
    // Sans les charges, un verdict favorable est trop beau : le surtitre le dit
    return { avant: sansCh && /^(moyen|bon|bonsansplan|annee)$/.test(v), titre: T[0], texte: fr(T[1] + (sansCh ? ' Les charges de copropriété ne sont pas comptées : <button type="button" data-ouvre="d-regl" data-champ="g-charges">ajoute-les</button>.' : '')) }
  }
  /* La place du plus long verdict est gardée : quand le prix change, rien ne
     bouge sous le texte (Jason, 29/12/2026 : « un espèce de zoom qui est pas voulu »). */
  function mesurer () {
    if (!d) return
    var cur = $('r-curseur'), a = Number(cur.min), z = Number(cur.max), L = [demande, C.prixPlanB(b, d.marche) || demande], maxi = [0, 0]
    for (var k = 0; k <= 24; k++) L.push(Math.round((a + (z - a) * k / 24) / 1000) * 1000)
    var essai = ['r-v', 'r-p'].map(function (id) {
      var x = $(id).cloneNode(false); x.removeAttribute('id'); x.style.cssText = 'position:absolute;visibility:hidden;left:0;right:0;top:0;min-height:0'
      $(id).parentNode.appendChild(x); return x
    })
    L.forEach(function (prix) {
      var t = phrase(Object.assign({}, b, { prix: prix })); essai[0].innerHTML = t.titre; essai[1].innerHTML = t.texte
      essai.forEach(function (x, i) { maxi[i] = Math.max(maxi[i], x.offsetHeight) })
    })
    essai.forEach(function (x) { x.remove() })
    $('r-v').style.minHeight = maxi[0] + 'px'; $('r-p').style.minHeight = maxi[1] + 'px'
  }

  function calculer (debut) {
    var m = d.marche, f = C.financer(b, m), n = C.nuit(b, m, rythme), ec = C.ecart(b, m), an = f.resteAn, nu = m.nuit
    var p = C.prixPlanB(b, m), proposer = p !== null && p > 0 && p < demande && p >= demande * 0.7, app = b.type === 'appartement', sansCh = b.charges === null && app
    var anOk = an !== null && Math.round(an) >= 0, passoire = !/^97/.test(m.dep) && (b.dpe === 'F' || b.dpe === 'G')
    var ph = phrase(b)
    $('r-e').textContent = ph.avant ? 'Verdict, avant les charges' : 'Verdict'
    if ($('r-v').innerHTML !== ph.titre) $('r-v').innerHTML = ph.titre
    $('r-p').innerHTML = ph.texte

    var cur = $('r-curseur'); cur.value = b.prix; cur.style.setProperty('--p', ((cur.value - cur.min) / (cur.max - cur.min) * 100).toFixed(1) + '%'); cur.setAttribute('aria-valuetext', eur(b.prix))
    $('r-prix').textContent = eur(b.prix)
    $('r-dem').textContent = fr('Demandé : ') + eur(demande); $('r-dem').className = b.prix === demande ? 'on' : ''
    $('r-prop').hidden = !proposer; if (proposer) { $('r-prop').textContent = fr('À proposer : ') + eur(p); $('r-prop').className = b.prix === p ? 'on' : '' }

    $('r-ry').innerHTML = [['prudent', 'Prudent', 'Un logement sur deux fait moins'], ['moyen', 'Moyen', 'La moyenne des logements'], ['bon', 'Bon', 'Un logement sur quatre fait mieux']].map(function (x, i) {
      var z = C.nuit(b, m, x[0])
      return '<button type="button" data-ry="' + x[0] + '" aria-pressed="' + (x[0] === rythme) + '"><span class="ro" style="--n:' + (m.nuits[i] / 3.65).toFixed(1) + '%"><b>' + m.nuits[i] + '<small>nuits</small></b></span><span class="ry-t"><b>' + x[1] + '</b><small>' + x[2] + '</small></span>' + (z ? '<span class="ry-m' + (z.reste < 0 ? ' n' : '') + '">' + signe(z.reste) + '<small>par mois</small></span>' : '<span></span>') + '</button>'
    }).join('')
    $('r-ry-d').textContent = (m.nuitsRelevees ? 'Relevé dans la ville' : 'Repère d\'autres villes françaises') + ', pour un logement de cette taille, sur un an.'
    var seg = [['Prix du bien', b.prix, '#004C3F'], ['Frais d\'achat, 8\u00A0%', b.prix * C.REGLES.frais, '#7FA898']].concat(b.travaux ? [['Travaux et meubles', b.travaux, '#FFD56B']] : [])
    $('c-cout').innerHTML = tete('wallet', 'Ce que coûte le projet') + '<p class="gn f">' + eur(f.total) + '</p><div class="emp" aria-hidden="true">' + seg.map(function (x) { return '<i style="flex:' + Math.round(x[1]) + ';background:' + x[2] + '"></i>' }).join('') + '</div><div class="pj">' + seg.map(function (x) { return '<div><span><i style="background:' + x[2] + '"></i>' + x[0] + '</span><b>' + eur(x[1]) + '</b></div>' }).join('') + '<div><span>Ton apport</span><b>' + eur(-f.apport) + '</b></div><div class="t"><span>À emprunter sur ' + b.duree + ' ans</span><b>' + eur(f.pret) + '</b></div></div>'
    var ch = b.charges === null ? (app ? null : 0) : -b.charges
    $('c-nuit').innerHTML = tete('moon', 'Loué à la nuit') + (n ? gros(n.reste) + '<p class="su">' + poche(n.reste) + ', avec ' + n.nuits + ' nuits à ' + eur(n.prix) + '</p>' + lignes([['Loyers encaissés', n.loyers], ['Crédit et assurance', -f.mensualite], ['Ménage', -n.menage], ['Plateforme', -n.commission], ['Charges', ch]])
      : '<p class="gn f" style="white-space:normal;font-size:36px">Prix à la nuit inconnu</p><p class="su" style="margin-bottom:20px">Regarde cinq annonces proches, sur la même semaine, et écris leur prix moyen.</p><button type="button" class="bt y" style="margin-top:auto" data-ouvre="d-regl" data-champ="g-nuit">Écrire mon prix par nuit</button>')
    $('c-an').innerHTML = tete('calendar-check', 'Loué à l\'année') + (an === null ? '<p class="gn f" style="font-size:36px">Inconnu</p><p class="su">Je n\'ai pas de loyer repère pour ce type de bien dans cette commune.</p>' : gros(an) + '<p class="su">' + poche(an) + '</p>' + lignes([['Loyer, charges comprises', f.loyer], ['Crédit et assurance', -f.mensualite], ['Charges', ch]]) + '<p class="pied">' + (n ? (Math.round(an) === n.reste ? 'Autant que la nuit' : eur(Math.abs(Math.round(an) - n.reste)) + (an > n.reste ? ' de mieux' : ' de moins') + ' que la nuit') + ', à ce rythme. ' : '') + 'C\'est ta solution de secours si la nuit est refusée.</p>')
    var x = ec ? Math.max(14, Math.min(86, 50 + ec.pct)) : 0
    $('c-m2').innerHTML = tete('scales', 'Face au marché') + (ec ? '<p class="gn f' + (ec.pct > 0 ? ' n' : '') + '">' + (ec.pct > 0 ? '+' : '') + ec.pct + '\u00A0%</p><p class="su">' + (ec.pct > 0 ? 'plus cher que' : ec.pct < 0 ? 'moins cher que' : 'au niveau de') + ' la moyenne de la commune</p><div class="jg"><span class="a" style="left:50%">La commune<b>' + eur(ec.marche) + '</b></span><span class="z" style="left:' + x + '%"><b>' + eur(ec.auM2) + '</b>Ce bien</span></div><p class="pied">Prix moyen au m² des appartements. Le quartier et l\'état du bien ne sont pas pris en compte.</p>'
      : '<p class="gn f" style="font-size:36px">Inconnu</p><p class="su">' + (app ? 'Pas de prix de vente publié pour cette commune.' : 'Je n\'ai pas encore de prix au m² fiable pour les maisons.') + '</p>')

    $('c-seuil').hidden = !n
    if (n) {
      var s = n.seuil, trop = s === null || s > 365, manque = (trop ? 365 : s) - n.nuits
      var ou = m.nuitsRelevees ? 'Dans cette ville' : 'Là où les nuits sont relevées'
      $('c-seuil').innerHTML = tete('target', 'Pour que la nuit paie tout') + '<p class="gn f">' + (trop ? 'Plus de 365 nuits' : s + ' nuit' + (s > 1 ? 's' : '') + ' par an') + '</p><p class="su">' + (trop ? 'Même loué toute l\'année, ça ne suffit pas.' : ou + ', ' + (s <= m.nuits[0] ? 'plus d\'un logement de cette taille sur deux y arrive.' : s <= m.nuits[2] ? 'entre un logement de cette taille sur quatre et un sur deux y arrive.' : 'moins d\'un logement de cette taille sur quatre y arrive.')) +
        (n.egalite === null || trop ? '' : n.egalite > 365 ? ' À ce prix par nuit, louer à l\'année rapporte toujours plus.' : ' À partir de ' + n.egalite + ' nuits, la nuit rapporte plus que l\'année.') + '</p><div class="pt' + (debut ? ' an' : '') + '" aria-hidden="true">' + points(n.nuits, s) + '</div><p class="leg"><span><i style="background:#004C3F"></i>' + Math.min(n.nuits, trop ? 365 : s) + ' nuits au rythme choisi</span>' + (manque > 0 ? '<span><i style="background:#FFD56B"></i>' + manque + ' nuits à trouver en plus</span>' : manque < 0 ? '<span><i style="background:#A9C4B8"></i>' + -manque + ' nuits de marge</span>' : '') + '</p>'
    }

    var ecD = C.ecart(Object.assign({}, b, { prix: demande }), m), li = []
    if (ecD && ecD.pct > 0) li.push('Affiché à ' + eur(ecD.auM2) + ' le m², contre ' + eur(ecD.marche) + ' en moyenne.')
    if (b.travaux) li.push(eur(b.travaux) + ' de travaux et de meubles à prévoir.')
    if (b.dpe && b.dpe > 'D') li.push('Classe ' + b.dpe + ' : des travaux d\'énergie à venir.')
    li.push('Compare aux <a href="https://app.dvf.etalab.gouv.fr/" target="_blank" rel="noopener" style="color:inherit">ventes de la rue</a>, site officiel.')
    $('c-offre').hidden = p === null
    $('c-offre').style.gridColumn = n ? '' : '1/-1'
    if (p !== null) $('c-offre').innerHTML = tete('tag', p >= demande ? 'Le prix demandé' : proposer ? 'Le prix à proposer' : 'Trop loin pour négocier') + '<p class="gn f">' + (p >= demande ? 'Il se tient' : (sansCh ? '<small style="font-size:.5em">au plus </small>' : '') + (p > 0 ? eur(p) : 'Très bas')) + '</p><p class="su">' + fr(p >= demande ? 'Un loyer à l\'année couvre déjà ' + (sansCh ? 'le crédit, avant les charges.' : 'les charges et le crédit.') : proposer ? 'Soit ' + eur(demande - p) + ' de moins. ' + (passoire ? 'Mais avec une classe ' + b.dpe + ', louer à l\'année demande des travaux d\'énergie.' : 'À ce prix, un loyer à l\'année couvre ' + (sansCh ? 'le crédit, avant les charges.' : 'tout.')) : 'C\'est ce qu\'il faudrait pour que l\'année couvre tout. Change l\'apport ou la durée, ou regarde un autre bien.') + '</p><ul>' + li.map(function (t) { return '<li>' + fr(t) + '</li>' }).join('') + '</ul>' +
      (proposer && b.prix !== p ? '<button type="button" class="bt v" data-essai>Essayer ce prix</button>' : !proposer && p < demande ? '<button type="button" class="bt v" data-ouvre="d-regl" data-champ="g-apport">Changer l\'apport</button>' : '')

    $('lv-n').textContent = n ? signe(n.reste) : 'Inconnu'; $('lv-a').textContent = an === null ? 'Inconnu' : signe(an)
    $('g-note').textContent = fr(b.prixNuit ? '' : !nu ? 'Sans prix par nuit, je ne peux pas calculer la location à la nuit.' : nu.releve ? 'Prix par nuit relevé dans la commune : ' + eur(nu.prix) + '. Écris le tien pour le remplacer.' : 'Le prix par nuit de ' + eur(nu.prix) + ' est un repère de ' + date(nu.date) + ' : compare-le à cinq annonces proches.')

    var auM2 = !app ? m.loyerM2.maison : b.chambres <= 1 ? m.loyerM2.petit : m.loyerM2.grand
    $('r-src').innerHTML = fr(
      src('Prix à la nuit : ' + (n ? eur(n.prix) : 'inconnu'), b.prixNuit ? 'Le prix que tu as écrit.' : !nu ? 'Pas de relevé dans cette commune.' : esc(nu.source) + ', ' + date(nu.date) + '.' + (nu.bas ? ' La moitié des logements de cette taille est entre ' + nu.bas + ' et ' + eur(nu.haut) + '.' : ' Repère plus ancien, à vérifier.')) +
      src('Nuits louées : ' + m.nuits.join(', '), 'Un logement sur deux loue moins de ' + m.nuits[0] + ' nuits, la moyenne est de ' + m.nuits[1] + ', un sur quatre dépasse ' + m.nuits[2] + '. ' + (m.nuitsRelevees ? esc(nu.source) + ', ' + date(nu.date) + ', logements de cette taille dans toute la ville.' : 'Pas de relevé dans cette commune : repère calculé sur Lyon, Bordeaux et le Pays basque, Inside Airbnb, septembre 2026.')) +
      src('Loyer à l\'année : ' + (f.loyer === null ? 'inconnu' : eur(f.loyer)), auM2 ? 'Carte des loyers 2025, ministère du Logement et ANIL : ' + virg(auM2.toFixed(2)) + ' € le m², charges comprises.' : 'Pas de donnée pour ce type de bien.') +
      src('Prix au m² : ' + (m.prixM2 && app ? eur(m.prixM2) : 'inconnu'), !app ? 'Je n\'ai pas encore de prix fiable pour les maisons.' : m.prixM2 ? 'Appartements, commune entière, Pillr d\'après les ventes DVF de 2022 à 2026.' : 'Trop peu de ventes, ou ventes non publiées (Alsace, Moselle et Mayotte).') +
      src('Ménage : ' + eur(m.menage) + ' par séjour', 'Repère Guidhôte pour cette taille, avec ' + virg(m.saison.sejour) + ' nuits par séjour en moyenne (Eurostat, 2025, ' + esc(m.saison.region) + ').') +
      src('Plateforme : 18,6 %', 'Commission Airbnb, TVA comprise, depuis le 13 octobre 2026.') +
      src('Crédit : ' + eur(f.mensualite) + ' par mois', 'Hypothèses à changer : ' + eur(b.apport) + ' d\'apport, ' + b.duree + ' ans, ' + virg(b.taux) + ' %, assurance 0,3 %, frais d\'achat 8 %. La banque décide.'))

    var t = encodeURIComponent(texte(b, demande))
    $('r-compte').href = APP + '/auth/register?role=investisseur&bien=' + t; $('r-connexion').href = APP + '/dashboard/investir?bien=' + t
    ecrire()
  }

  // ── Actions ──────────────────────────────────────────────────────────
  function essayer (prix) { b.prix = prix; calculer() }
  $('r-curseur').addEventListener('input', function (e) { essayer(Number(e.target.value)) })
  $('r-dem').onclick = function () { essayer(demande) }
  $('r-prop').onclick = function () { essayer(C.prixPlanB(b, d.marche)) }
  $('r-autre').onclick = function () { history.pushState(null, '', location.pathname + location.search); depuisAdresse(); window.scrollTo(0, 0); if (matchMedia('(min-width:641px)').matches) { champ.focus({ preventScroll: true }); champ.select() } }
  $('r-lien').onclick = function () {
    var t = this.querySelector('span')
    navigator.clipboard.writeText(location.href).then(function () { t.textContent = 'Lien copié' }, function () { t.textContent = 'Copie l\'adresse de la page' }).then(function () { setTimeout(function () { t.textContent = 'Copier le lien' }, 2500) })
  }
  $('r-ry').addEventListener('click', function (e) { var x = e.target.closest('[data-ry]'); if (!x) return; rythme = x.dataset.ry; calculer(); document.querySelector('[data-ry="' + rythme + '"]').focus() })
  document.querySelector('main').addEventListener('click', function (e) {
    var o = e.target.closest('[data-ouvre]')
    if (o) { $(o.dataset.ouvre).showModal(); if (o.dataset.champ) $(o.dataset.champ).focus(); return }
    if (e.target.closest('[data-essai]')) { essayer(C.prixPlanB(b, d.marche)); $('r-v').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }); return }
    var x = e.target.closest('[data-copie]')
    if (x) {
      var t = x.querySelector('span'); navigator.clipboard.writeText(demarches()[x.dataset.copie][4][3].replace(/\u00A0/g, ' ')).then(function () { t.textContent = 'Message copié' }, function () { t.textContent = 'Copie impossible ici' }).then(function () { setTimeout(function () { t.textContent = 'Copier le message' }, 2500) }); return
    }
    x = e.target.closest('[data-fait]')
    if (x) { var i = x.dataset.fait; faits[i] = !faits[i]; try { localStorage.setItem(CLE, JSON.stringify(faits)) } catch (err) {} etapes(); document.querySelector('[data-fait="' + i + '"]').focus(); return }
    x = e.target.closest('[data-pdf]'); if (x) return pdf(x)
    x = e.target.closest('[data-exemple]'); if (x) { e.preventDefault(); return exemple() }
    var dg = e.target.closest('dialog')
    // Clic à côté du panneau : la cible est le <dialog> lui-même
    if (dg && (e.target === dg || e.target.closest('[data-ferme]'))) dg.close()
  })
  /* Panneau : la page derrière ne défile pas, sans toucher à la barre de défilement
     (la masquer décalait toute la page, Jason, 29/12/2026). */
  document.querySelectorAll('dialog').forEach(function (x) {
    ;['wheel', 'touchmove'].forEach(function (t) { x.addEventListener(t, function (e) { if (e.cancelable && (e.target === x || x.scrollHeight <= x.clientHeight)) e.preventDefault() }, { passive: false }) })
    x.addEventListener('close', mesurer)
  })

  // PDF : créé ici, sur l'appareil. L'outil (jsPDF) et ses polices ne se chargent qu'au clic.
  function charger (u) { return new Promise(function (ok, ko) { var x = document.createElement('script'); x.src = u; x.onload = ok; x.onerror = function () { x.remove(); ko() }; document.head.appendChild(x) }) }
  var DOS = '/services/simulateurs/bon-achat/pdf/'
  function pdf (x) {
    var t = x.querySelector('span'); x.disabled = true; t.textContent = 'Je prépare le PDF…'
    ;(window.jspdf ? Promise.resolve() : charger(DOS + 'jspdf.js?v=4.2.1')).then(function () { return window.BonAchatPdf || charger(DOS + 'rapport.js?v=1') })
      .then(function () { return window.BonAchatPdf({ bien: b, donnees: d, demande: demande, rythme: rythme, phrase: phrase(b), dpe: dpe(), demarches: demarches(), droits: droits, photo: $('r-photo').querySelector('img'), lien: location.href, dossier: DOS }) })
      .then(function () { t.textContent = 'PDF téléchargé' }, function () { t.textContent = 'Échec, réessaie' })
      .then(function () { x.disabled = false; setTimeout(function () { t.textContent = 'Télécharger le PDF' }, 3000) })
  }
  // Réglages : une valeur illisible ou hors bornes est ignorée et signalée
  ;[['charges', null, 0, 1e5], ['travaux', 0, 0, 1e8], ['apport', 0, 0, 1e8], ['duree', C.REGLES.duree, 1, 30], ['taux', C.REGLES.taux, 0, 15], ['nuit', null, 1, 1e4]].forEach(function (g) {
    $('g-' + g[0]).addEventListener('input', function (e) {
      var t = e.target.value.trim(), v = t ? lire(t) : g[1], ok = !t || (v !== null && v >= g[2] && v <= g[3])
      e.target.setAttribute('aria-invalid', !ok); if (!ok) return
      b[g[0] === 'nuit' ? 'prixNuit' : g[0]] = v === null || g[0] === 'taux' ? v : Math.round(v); calculer()
    })
  })
  window.addEventListener('popstate', depuisAdresse)
  function exemple () { ouvrir(relire(document.querySelector('.ex').getAttribute('href')), true) }
  document.querySelector('.ex').addEventListener('click', function (e) { e.preventDefault(); exemple() })
  $('haut').onclick = function () { window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); if (matchMedia('(min-width:641px)').matches) champ.focus({ preventScroll: true }) }
  var largeur = innerWidth
  window.addEventListener('resize', function () { if (innerWidth !== largeur) { largeur = innerWidth; mesurer() } })
  if (document.fonts) document.fonts.ready.then(mesurer)
  // Apparition au défilement
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.documentElement.classList.add('rvjs')
    var oeil = new IntersectionObserver(function (l) { l.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('vu'); oeil.unobserve(x.target) } }) }, { rootMargin: '0px 0px -8% 0px' })
    document.querySelectorAll('.rv').forEach(function (x) { oeil.observe(x) })
  }
  depuisAdresse()
})()
