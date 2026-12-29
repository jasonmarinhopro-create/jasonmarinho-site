/* « Ce bien est-il un bon achat ? » (29/12/2026) : formulaire et rapport.
   Calculs dans calcul.js, repères lus dans l'app (/api/public/bon-achat).
   Le bien est écrit après le # de l'adresse : jamais envoyé au serveur, et le
   lien rouvre le même rapport. Ordre des champs : lib/investor/bien-lien.ts. */
(function () {
  var C = window.BonAchat, $ = function (id) { return document.getElementById(id) }
  var APP = 'https://app.guidhote.fr', API = (location.hostname === 'localhost' ? 'http://localhost:3000' : APP) + '/api/public/bon-achat'
  var b = null, d = null, demande = 0, rythme = 'moyen', type = 'appartement', commune = null, jeton = 0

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
  var CH = ['studio', 'une chambre', 'deux chambres', 'trois chambres', 'quatre chambres ou plus']

  function json (q) {
    var c = new AbortController(), t = setTimeout(function () { c.abort() }, 12000)
    return fetch(API + q, { signal: c.signal }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json() }).finally(function () { clearTimeout(t) })
  }

  // ── Ville ────────────────────────────────────────────────────────────
  var champ = $('f-ville'), liste = $('f-liste'), trouve = [], sel = -1, attente
  function fermer () { liste.hidden = true; champ.setAttribute('aria-expanded', 'false'); champ.removeAttribute('aria-activedescendant'); sel = -1 }
  function choisir (c) { commune = c; champ.value = c.nom + ' (' + c.dep + ')'; trouve = []; fermer(); erreur('') }
  function montrer () {
    liste.innerHTML = trouve.length ? trouve.map(function (c, i) { return '<li role="option" id="fv-' + i + '" data-i="' + i + '" aria-selected="' + (i === sel) + '">' + esc(c.nom) + '<small>' + esc(c.dep) + '</small></li>' }).join('') : '<li class="no">Aucune commune trouvée</li>'
    liste.hidden = false; champ.setAttribute('aria-expanded', 'true')
    if (sel >= 0) { champ.setAttribute('aria-activedescendant', 'fv-' + sel); $('fv-' + sel).scrollIntoView({ block: 'nearest' }) }
  }
  function chercher (q) { return json('?q=' + encodeURIComponent(q.replace(/\s*\([\dAB]+\)$/, ''))).then(function (r) { return r.communes }) }
  champ.addEventListener('input', function () {
    var q = champ.value.trim(); commune = null; clearTimeout(attente)
    if (q.length < 2) { trouve = []; return fermer() }
    attente = setTimeout(function () { chercher(q).then(function (r) { if (champ.value.trim() !== q || commune) return; trouve = r; sel = -1; montrer() }).catch(fermer) }, 180)
  })
  champ.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') return fermer()
    if (liste.hidden || !trouve.length) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + trouve.length) % trouve.length; montrer() }
    if (e.key === 'Enter') { e.preventDefault(); choisir(trouve[Math.max(0, sel)]) }
  })
  champ.addEventListener('blur', function () { setTimeout(fermer, 150) })
  liste.addEventListener('mousedown', function (e) { var li = e.target.closest('[data-i]'); e.preventDefault(); if (li) choisir(trouve[li.dataset.i]) })
  // Le champ est dans un <label> : sans ceci, le clic sur une ligne rouvre le champ
  liste.addEventListener('click', function (e) { e.preventDefault() })

  // ── Formulaire ───────────────────────────────────────────────────────
  function poserType (t) { type = t; document.querySelectorAll('[data-type]').forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.type === t) }) }
  document.querySelectorAll('[data-type]').forEach(function (x) { x.onclick = function () { poserType(x.dataset.type) } })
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
      if (r.length !== 1) { occupe(false); erreur(r.length ? 'Plusieurs communes portent ce nom : choisis la tienne dans la liste.' : 'Je ne trouve pas cette commune. Vérifie son nom.', 'f-ville'); trouve = r; if (r.length) montrer(); return }
      if (!commune) choisir(r[0])
      prix = Math.round(prix)
      ouvrir({ insee: commune.insee, ville: commune.nom, prix: prix, surface: Math.round(surface), chambres: Math.min(4, $('f-pieces').value - 1), type: type, dpe: $('f-dpe').value || null, charges: null, travaux: 0, prixNuit: null, apport: Math.round(prix * C.REGLES.frais), duree: C.REGLES.duree, taux: C.REGLES.taux })
    }).catch(panne)
  })
  function occupe (o) { $('f-ok').disabled = o; $('f-ok').textContent = o ? 'Je lis les données de la commune…' : 'Voir si c\'est un bon achat' }
  function panne () { occupe(false); erreur('Je n\'arrive pas à lire les données de la commune. Réessaie dans un instant.') }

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
  function depuisAdresse () { var x = relire(location.hash); if (x) ouvrir(x) }

  function ouvrir (x) {
    var moi = ++jeton; occupe(true); erreur('')
    json('?insee=' + x.insee + '&chambres=' + Math.min(3, x.chambres)).then(function (r) {
      if (moi !== jeton) return
      occupe(false); b = x; d = r; demande = x.prix; b.ville = r.marche.nom; rythme = 'moyen'
      commune = { insee: r.marche.insee, nom: r.marche.nom, dep: r.marche.dep }
      champ.value = commune.nom + ' (' + commune.dep + ')'; $('f-prix').value = nb(b.prix); $('f-surface').value = b.surface
      $('f-pieces').value = b.chambres + 1; $('f-dpe').value = b.dpe || ''; poserType(b.type)
      $('g-charges').value = b.charges === null ? '' : nb(b.charges); $('g-travaux').value = b.travaux ? nb(b.travaux) : ''
      $('g-apport').value = nb(b.apport); $('g-duree').value = b.duree; $('g-taux').value = virg(b.taux)
      $('g-nuit').value = b.prixNuit || ''; $('g-nuit').placeholder = r.marche.nuit ? r.marche.nuit.prix : 'À remplir'
      $('r-curseur').min = Math.max(1000, Math.floor(demande * 0.6 / 1000) * 1000); $('r-curseur').max = Math.ceil(demande * 1.1 / 1000) * 1000
      document.querySelectorAll('.avant').forEach(function (e) { e.hidden = true })
      $('rapport').hidden = false; fixe(); calculer()
      $('verdict').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
      $('r-v').focus({ preventScroll: true })
    }).catch(function () { if (moi === jeton) panne() })
  }

  // ── Rapport ──────────────────────────────────────────────────────────
  function carte (titre, tag, ton, p, src) { return '<div class="cd"><span class="tg' + ton + '">' + tag + '</span><h3>' + titre + '</h3><p>' + p + '</p><p class="sr">' + src + '</p></div>' }
  var SP = '<a href="https://www.service-public.gouv.fr/particuliers/vosdroits/F2043" target="_blank" rel="noopener">Service-public</a>, vérifié le 21 mai 2026'
  function dpe () {
    var c = b.dpe, dom = /^97/.test(d.marche.dep)
    if (!c) return ['Classe à demander', '', 'Le DPE doit figurer dans l\'annonce. Quand la ville exige un changement d\'usage, il faut une classe A à E aujourd\'hui, puis A à D à partir de 2034, en métropole.']
    if (dom) return ['Classe ' + c + ' : à vérifier', '', 'Les règles de classe énergétique ne sont pas les mêmes outre-mer. Demande à la mairie ce qui s\'applique.']
    if (c === 'F' || c === 'G') return ['Classe ' + c + ' : ça bloque', ' no', 'Quand la ville exige un changement d\'usage, il faut une classe A à E. Et à l\'année, ' + (c === 'G' ? 'un logement classé G ne peut plus être mis en location depuis 2025.' : 'un logement classé F ne pourra plus être mis en location à partir de 2028.')]
    if (c === 'E') return ['Classe E : ça passe jusqu\'en 2033', '', 'Quand la ville exige un changement d\'usage, la classe E suffit aujourd\'hui. À partir de 2034, il faudra A à D. À l\'année aussi, la classe E s\'arrête en 2034 : prévois des travaux.']
    return ['Classe ' + c + ' : ça passe', ' ok', 'Quand la ville exige un changement d\'usage, il faut une classe A à E aujourd\'hui, puis A à D à partir de 2034.']
  }
  function fixe () {
    var m = d.marche, r = d.regle, e = dpe(), nom = esc(m.nom), app = b.type === 'appartement'
    $('r-fait').innerHTML = '<span>' + (app ? 'Appartement' : 'Maison') + ', ' + CH[b.chambres] + ', ' + b.surface + ' m²</span><span>' + nom + ' (' + m.dep + ')</span><span>DPE ' + (b.dpe || 'inconnu') + '</span>' + (texte(b, demande).indexOf('76351_95000_40_1_a_D_90_4000_') === 0 ? '<span style="color:#FFD56B">Exemple : bien fictif, chiffres de marché réels</span>' : '') + '<a href="#f" id="r-autre">Tester un autre bien</a>'
    $('r-autre').onclick = function (ev) { ev.preventDefault(); $('f').scrollIntoView({ behavior: 'smooth', block: 'center' }); champ.focus({ preventScroll: true }); champ.select() }
    var q = d.risques
    $('r-regles').innerHTML = fr(
      (r ? carte('La mairie', esc(r.titre), r.niveau === 'bloquant' ? ' no' : '', esc([r.resume].concat(r.points).join(' ')), '<a href="' + esc(r.source.url) + '" target="_blank" rel="noopener">' + esc(r.source.label) + '</a>, ' + esc(r.verifie))
        : carte('La mairie', 'À demander', '', 'Je n\'ai pas de règle locale vérifiée pour cette commune. Cela ne veut pas dire qu\'il n\'y en a pas. ' + esc(d.note), SP)) +
      carte('La copropriété', 'À lire', '', (app ? '' : 'Si la maison est en copropriété ou en lotissement : ') + (app ? 'Cherche' : 'cherche') + ' « meublé de tourisme » ou « habitation bourgeoise » dans le règlement. Si la location est permise, le syndic doit être prévenu.', SP) +
      carte('Le DPE', e[0], e[1], e[2], SP + (b.dpe === 'F' || b.dpe === 'G' || b.dpe === 'E' ? ', et <a href="https://www.service-public.gouv.fr/particuliers/vosdroits/F2042" target="_blank" rel="noopener">logement décent</a>' : '')) +
      carte('Les risques', q === null ? 'Pas de réponse' : q.length ? 'À lire' : 'Rien de recensé', '', (q === null ? 'Je n\'ai pas pu lire le site officiel des risques. Regarde l\'adresse du bien directement.' : q.length ? 'Recensés dans la commune : ' + esc(q.map(function (x) { return x.charAt(0).toLowerCase() + x.slice(1) }).join(', ')) + '. L\'état des risques remis par le vendeur précise l\'adresse.' : 'Aucun risque recensé à l\'échelle de la commune. Lis quand même l\'état des risques remis par le vendeur.'), '<a href="https://www.georisques.gouv.fr/" target="_blank" rel="noopener">Géorisques</a>, lu aujourd\'hui, commune entière'))
  }
  var ligne = function (t, v) { return '<div class="rw"><span>' + t + '</span><span>' + v + '</span></div>' }
  var total = function (v) { return '<div class="tt"><span>Reste par mois</span><b' + (Math.round(v) < 0 ? ' class="n"' : '') + '>' + signe(v) + '</b></div>' }
  var src = function (a, t) { return '<div class="so"><span>' + a + '</span><span>' + t + '</span></div>' }

  function calculer () {
    var m = d.marche, f = C.financer(b, m), n = C.nuit(b, m, rythme), ec = C.ecart(b, m), an = f.resteAn, v = C.verdict(b, m, d.regle && d.regle.niveau)
    var p = C.prixPlanB(b, m), proposer = p !== null && p > 0 && p < demande && p >= demande * 0.7, sansCh = b.charges === null && b.type === 'appartement'
    var bon = C.nuit(b, m, 'bon'), moyen = C.nuit(b, m, 'moyen'), anOk = an !== null && Math.round(an) >= 0
    var passoire = !/^97/.test(m.dep) && (b.dpe === 'F' || b.dpe === 'G')
    var VERS = proposer && b.prix > p ? ' Vers ' + eur(p) + ', il tiendrait au moins en location à l\'année.' : ''
    var T = {
      ville: ['Très difficile à louer <em>à la nuit</em> ici', esc((d.regle || {}).resume || '') + (an === null ? '' : anOk ? ' En revanche, loué à l\'année, le bien se paie seul.' : ' Et loué à l\'année, il manque de l\'argent chaque mois.')],
      dpe: ['Le DPE peut <em>tout bloquer</em>', 'Avec une classe ' + b.dpe + ', une ville qui exige un changement d\'usage refusera ton dossier. Demande le coût des travaux d\'énergie avant de parler du prix.'],
      sansprix: ['Il me manque <em>le prix à la nuit</em>', 'Je n\'ai pas de prix relevé dans cette commune. Relève celui de cinq annonces proches et écris la moyenne dans « Prix par nuit », juste en dessous.' + (an === null ? '' : anOk ? ' À l\'année, le bien se paie seul.' : ' À l\'année, il manque ' + eur(-an) + ' par mois.')],
      moyen: ['Sur le papier, <em>ça tient</em>', 'Au rythme moyen, la nuit paie les charges et le crédit.' + (an === null ? '' : anOk ? ' Et si tu ne peux pas louer à la nuit, l\'année les couvre aussi.' : ' Mais à l\'année, il manque de l\'argent : ne compte pas dessus comme solution de secours.') + ' Reste à avoir l\'accord de la mairie et de la copropriété.'],
      bon: ['Possible, si tu le <em>remplis bien</em>', 'Avec un bon rythme, la nuit paie tout. Au rythme moyen, il manque encore de l\'argent. Et il faut l\'accord de la mairie et de la copropriété.'],
      bonsansplan: ['Possible, mais <em>sans filet</em>', 'La nuit ne paie tout qu\'avec un bon rythme. Et si tu dois louer à l\'année, il manque de l\'argent chaque mois.' + VERS],
      annee: ['Tient à l\'année, <em>pas à la nuit</em>', 'Loué à l\'année, le bien se paie seul. À la nuit, il manque encore de l\'argent, même avec un bon rythme.'],
      non: ['Pas <em>à ce prix</em>', (an === null ? 'Le bien ne se paie pas seul à la nuit, même avec un bon rythme.' : 'Le bien ne se paie pas seul, ni à la nuit même avec un bon rythme, ni à l\'année.') + VERS]
    }[v]
    // Sans les charges, un verdict favorable est trop beau : le titre le dit
    var avant = sansCh && /^(moyen|bon|bonsansplan|annee)$/.test(v)
    $('r-v').innerHTML = avant ? 'Avant les charges\u00A0: ' + T[0].charAt(0).toLowerCase() + T[0].slice(1) : T[0]
    $('r-p').innerHTML = fr(T[1] + (v === 'ville' && passoire ? ' La classe ' + b.dpe + ' pose aussi problème.' : '') + (sansCh ? ' <a href="#g-charges" id="r-ch" style="color:#FFD56B">Ajoute les charges de copropriété</a>, elles ne sont pas encore comptées.' : ''))
    $('r-prix').textContent = eur(b.prix); $('r-curseur').value = b.prix; $('r-curseur').setAttribute('aria-valuetext', eur(b.prix))
    $('r-dem').textContent = fr('Demandé : ') + eur(demande); $('r-prop').hidden = !proposer
    $('r-dem').parentNode.style.gridTemplateColumns = proposer ? '' : 'minmax(0,1fr)'
    if (proposer) $('r-prop').textContent = fr('À proposer : ') + eur(p)
    $('h-nuit').textContent = n ? signe(n.reste) : 'À compléter'; $('h-nuit-l').textContent = n ? 'par mois, loué à la nuit, ' + n.nuits + ' nuits par an' : 'prix à la nuit inconnu ici'
    $('h-an').textContent = an === null ? 'Inconnu' : signe(an); $('h-an-l').textContent = an === null ? 'pas de loyer repère dans cette commune' : 'par mois, loué à l\'année'
    $('h-ec').textContent = ec ? (ec.pct > 0 ? '+' : '') + ec.pct + '\u00A0%' : 'Inconnu'
    $('h-ec-l').textContent = ec ? 'par rapport au prix au m² de la commune' : b.type === 'maison' ? 'pas de prix au m² fiable pour les maisons' : 'pas de prix de vente publié pour cette commune'

    var nu = m.nuit
    $('g-note').innerHTML = fr((sansCh ? '<strong style="font-weight:600;color:#0F1A0D">Les charges ne sont pas comptées</strong> : cherche le montant dans l\'annonce. ' : '') + (b.prixNuit ? '' : !nu ? 'Sans prix par nuit, je ne peux pas calculer la location à la nuit.' : nu.releve ? 'Prix par nuit relevé dans la commune : ' + eur(nu.prix) + '. Écris le tien pour le remplacer.' : 'Le prix par nuit de ' + eur(nu.prix) + ' est un repère de ' + date(nu.date) + ' : compare-le à cinq annonces proches.'))

    $('r-ry').innerHTML = [['prudent', 'Prudent'], ['moyen', 'Moyen'], ['bon', 'Bon']].map(function (x, i) { return '<button type="button" data-ry="' + x[0] + '" aria-pressed="' + (x[0] === rythme) + '">' + x[1] + '<br>' + m.nuits[i] + ' nuits</button>' }).join('')
    var ch = b.charges === null ? (b.type === 'maison' ? eur(0) : 'non comptées') : eur(-b.charges), cr = eur(-f.mensualite)
    $('r-nuit').innerHTML = n ? ligne('Loyers encaissés', eur(n.loyers)) + ligne('Plateforme', eur(-n.commission)) + ligne('Ménage', eur(-n.menage)) + ligne('Charges de copropriété', ch) + ligne('Crédit et assurance', cr) + total(n.reste) : '<p>Écris un prix par nuit dans « Mets tes chiffres » pour voir ce calcul.</p>'
    $('r-an').innerHTML = an === null ? '<p>Je n\'ai pas de loyer repère pour ce type de bien dans cette commune.</p>' : ligne('Loyer, charges comprises', eur(f.loyer)) + ligne('Charges de copropriété', ch) + ligne('Crédit et assurance', cr) + total(an)

    $('r-seuil').hidden = !n
    if (n) {
      var s = n.seuil, trop = s === null || s > 365
      $('s-t').innerHTML = trop ? 'Même loué toute l\'année, <em>ça ne suffit pas</em>' : s === 0 ? 'Rien à couvrir : <em>ni crédit ni charges</em>' : 'Il faut louer <em>' + s + ' nuit' + (s > 1 ? 's' : '') + '</em> par an pour tout payer'
      var ou = m.nuitsRelevees ? 'Dans cette ville' : 'Dans les villes où les nuits sont relevées'
      $('s-p').textContent = (trop ? '' : ou + ', ' + (s <= m.nuits[0] ? 'plus d\'un logement de cette taille sur deux y arrive.' : s <= m.nuits[2] ? 'entre un logement de cette taille sur quatre et un sur deux y arrive.' : 'moins d\'un logement de cette taille sur quatre y arrive.')) +
        (n.egalite === null ? '' : n.egalite > 365 ? ' À ce prix par nuit, louer à l\'année rapporte toujours plus.' : ' À partir de ' + n.egalite + ' nuits, louer à la nuit rapporte plus que louer à l\'année.')
      var max = Math.max(m.nuits[2], trop ? 365 : s) * 1.15
      $('s-b').innerHTML = [['Un logement sur deux loue moins de', m.nuits[0]], ['La moyenne', m.nuits[1]], ['Un logement sur quatre loue plus de', m.nuits[2]], ['Ce qu\'il te faut pour tout payer', trop ? null : s, 1]].map(function (x) { return '<div><div class="nt"><span>' + x[0] + '</span><strong style="font-weight:600;white-space:nowrap">' + (x[1] === null ? 'plus de 365 nuits' : x[1] + ' nuit' + (x[1] > 1 ? 's' : '')) + '</strong></div><div class="br"><i' + (x[2] ? ' class="x"' : '') + ' style="width:' + Math.min(100, (x[1] === null ? 100 : x[1] / max * 100)).toFixed(1) + '%"></i></div></div>' }).join('')
    }

    $('r-offre').hidden = p === null
    if (p !== null) {
      $('o-t').innerHTML = p >= demande ? (sansCh ? 'Avant les charges, le prix <em>se tient</em>' : 'Le prix demandé <em>se tient</em>') : proposer ? (sansCh ? 'Le prix à proposer : au plus <em>' : 'Le prix à proposer : <em>') + eur(p) + '</em>' : 'Trop loin <em>pour négocier</em>'
      $('o-p').textContent = fr(p >= demande ? 'À ' + eur(demande) + ', un loyer à l\'année couvre déjà les charges et le crédit. Une négociation t\'ajoute de la marge.' :
        proposer ? 'À ce prix, le loyer à l\'année couvre les charges et le crédit. ' + (passoire ? 'Mais avec une classe ' + b.dpe + ', la location à l\'année demande des travaux d\'énergie : fais-les chiffrer et ajoute-les plus haut.' : 'Si la mairie ou la copropriété refuse la location à la nuit, tu n\'es pas coincé.') :
          'Avec cet apport, il faudrait descendre ' + (p > 0 ? 'à ' + eur(p) : 'très bas') + ' pour que l\'année couvre tout. Ce n\'est pas une négociation : change l\'apport ou la durée, ou regarde un autre bien.') + (sansCh ? ' Ce calcul ne compte pas les charges : le vrai prix est plus bas.' : '')
      var ecD = C.ecart(Object.assign({}, b, { prix: demande }), m), li = []
      if (ecD) li.push('Le bien est affiché à ' + eur(ecD.auM2) + ' le m², la moyenne de la commune est à ' + eur(ecD.marche) + '.' + (ecD.pct < 0 ? ' Il est donc déjà sous la moyenne : demande pourquoi.' : ''))
      if (b.travaux) li.push('Il y a ' + eur(b.travaux) + ' de travaux et de meubles à prévoir.')
      if (b.dpe && b.dpe > 'D') li.push('Le DPE est en classe ' + b.dpe + ' : les travaux d\'énergie à venir pèsent sur le prix.')
      li.push('Compare avec les ventes de la rue, sur le <a href="https://app.dvf.etalab.gouv.fr/" target="_blank" rel="noopener" style="color:#FFD56B">site officiel des ventes</a> : une moyenne de commune ne suffit pas.')
      $('o-l').innerHTML = li.map(function (t) { return '<p class="li">' + t + '</p>' }).join('')
    }

    $('r-ac').innerHTML = ['Demander à la mairie, par écrit, si un changement d\'usage est exigé.', b.type === 'appartement' ? 'Lire le règlement de copropriété et les trois derniers procès-verbaux d\'assemblée.' : 'Demander s\'il y a un règlement de copropriété ou de lotissement.', 'Relever le prix de cinq annonces proches, sur la même semaine.', 'Demander la taxe foncière' + (b.type === 'appartement' ? ' et le montant exact des charges.' : '.'), 'Faire chiffrer les travaux et les meubles.', 'Vérifier le prêt avec ta banque ou un courtier de ton choix.'].map(function (t) { return '<li>' + t + '</li>' }).join('')

    var auM2 = b.type === 'maison' ? m.loyerM2.maison : b.chambres <= 1 ? m.loyerM2.petit : m.loyerM2.grand
    $('r-src').innerHTML = fr(
      src('Prix à la nuit : ' + (n ? eur(n.prix) : 'inconnu'), b.prixNuit ? 'Le prix que tu as écrit.' : !nu ? 'Pas de relevé dans cette commune.' : esc(nu.source) + ', ' + date(nu.date) + '.' + (nu.bas ? ' La moitié des logements de cette taille est entre ' + nu.bas + ' et ' + eur(nu.haut) + '.' : ' Repère plus ancien, à vérifier.')) +
      src('Nuits louées : ' + m.nuits.join(', '), m.nuitsRelevees ? esc(nu.source) + ', ' + date(nu.date) + ', logements de cette taille dans toute la ville.' : 'Pas de relevé dans cette commune. Repère calculé sur Lyon, Bordeaux et le Pays basque, Inside Airbnb, septembre 2026.') +
      src('Loyer à l\'année : ' + (f.loyer === null ? 'inconnu' : eur(f.loyer)), auM2 ? 'Carte des loyers 2025, ministère du Logement et ANIL : ' + virg(auM2.toFixed(2)) + ' € le m², charges comprises.' : 'Pas de donnée pour ce type de bien.') +
      src('Prix au m² : ' + (m.prixM2 && b.type === 'appartement' ? eur(m.prixM2) : 'inconnu'), b.type === 'maison' ? 'Je n\'ai pas encore de prix fiable pour les maisons.' : m.prixM2 ? 'Appartements, commune entière, Pillr d\'après les ventes DVF de 2022 à 2026. Le quartier et l\'état ne sont pas pris en compte.' : 'Trop peu de ventes, ou ventes non publiées (Alsace, Moselle et Mayotte).') +
      src('Ménage : ' + eur(m.menage) + ' par séjour', 'Repère Guidhôte pour cette taille, avec ' + virg(m.saison.sejour) + ' nuits par séjour en moyenne (Eurostat, 2025, ' + esc(m.saison.region) + ').') +
      src('Plateforme : 18,6 %', 'Commission Airbnb, TVA comprise, depuis le 13 octobre 2026.') +
      src('Crédit : ' + eur(f.mensualite) + ' par mois', 'Hypothèses à changer : ' + eur(b.apport) + ' d\'apport, ' + b.duree + ' ans, ' + virg(b.taux) + ' %, assurance 0,3 %, frais d\'achat 8 %. La banque décide.'))

    var t = encodeURIComponent(texte(b, demande))
    $('r-compte').href = APP + '/auth/register?role=investisseur&bien=' + t; $('r-connexion').href = APP + '/dashboard/investir?bien=' + t
    ecrire()
  }

  $('r-p').addEventListener('click', function (e) { if (e.target.id === 'r-ch') { e.preventDefault(); $('g-charges').scrollIntoView({ block: 'center' }); $('g-charges').focus({ preventScroll: true }) } })
  $('r-curseur').addEventListener('input', function (e) { b.prix = Number(e.target.value); calculer() })
  $('r-dem').onclick = function () { b.prix = demande; calculer() }
  $('r-prop').onclick = function () { b.prix = C.prixPlanB(b, d.marche); calculer() }
  $('r-ry').addEventListener('click', function (e) { var x = e.target.closest('[data-ry]'); if (!x) return; rythme = x.dataset.ry; calculer(); document.querySelector('[data-ry="' + rythme + '"]').focus() })
  // Réglages : une valeur illisible ou hors bornes est ignorée et signalée
  ;[['charges', null, 0, 1e5], ['travaux', 0, 0, 1e8], ['apport', 0, 0, 1e8], ['duree', C.REGLES.duree, 1, 30], ['taux', C.REGLES.taux, 0, 15], ['nuit', null, 1, 1e4]].forEach(function (g) {
    $('g-' + g[0]).addEventListener('input', function (e) {
      var t = e.target.value.trim(), v = t ? lire(t) : g[1], ok = !t || (v !== null && v >= g[2] && v <= g[3])
      e.target.setAttribute('aria-invalid', !ok); if (!ok) return
      b[g[0] === 'nuit' ? 'prixNuit' : g[0]] = v === null || g[0] === 'taux' ? v : Math.round(v); calculer()
    })
  })
  window.addEventListener('hashchange', depuisAdresse)
  document.querySelectorAll('.ex').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); ouvrir(relire(a.getAttribute('href'))) }) })
  depuisAdresse()
})()
