/* Rapport PDF de « Ce bien est-il un bon achat ? » (30/12/2026) : trois pages A4
   aux couleurs de la page, texte sélectionnable, polices du site. Créé sur
   l'appareil : rien n'est envoyé. Chargé au clic, après jsPDF (jspdf.js, licence MIT). */
(function () {
  var C = window.BonAchat
  var VERT = '#004C3F', NUIT = '#003329', JAUNE = '#FFD56B', ENCRE = '#0F1A0D', GRIS = '#4A5A47', TRAIT = '#E3E8E0', CREME = '#F7F8F4', ROUGE = '#9A3412', BLANC = '#FFFFFF', PALE = '#E8F1EC', CLAIR = '#D5E2DC'
  var DPE = { A: '#5DB075', B: '#8CC46A', C: '#C3D85C', D: '#F3DE5C', E: '#F2BC57', F: '#E99255', G: '#DD6A55' }
  var POLICES = [['fraunces', 'Fraunces', 'normal'], ['fraunces-italique', 'Fraunces', 'italic'], ['outfit', 'Outfit', 'normal'], ['outfit-gras', 'Outfit', 'bold']], lues = null
  var nb = function (x) { return String(Math.abs(Math.round(x))).replace(/\B(?=(\d{3})+$)/g, ' ') }
  var eur = function (x) { return (Math.round(x) < 0 ? '-' : '') + nb(x) + ' €' }
  var signe = function (x) { return (Math.round(x) > 0 ? '+' : '') + eur(x) }
  var net = function (h) { var d = new DOMParser().parseFromString(String(h), 'text/html'); return d.body.textContent.replace(/[\u00A0\u202F]/g, ' ').replace(/\s+/g, ' ').trim() }

  function polices () {
    return lues || (lues = Promise.all(POLICES.map(function (p) {
      return fetch(window.BonAchatPdf.dossier + p[0] + '.ttf').then(function (r) { if (!r.ok) throw new Error(p[0]); return r.arrayBuffer() }).then(function (a) {
        var o = new Uint8Array(a), t = ''; for (var i = 0; i < o.length; i += 8192) t += String.fromCharCode.apply(null, o.subarray(i, i + 8192))
        return btoa(t)
      })
    })).catch(function (e) { lues = null; throw e }))
  }
  // Photo recadrée, coins arrondis sur le fond vert
  function photo (img, l, h) {
    var k = 8, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = l * k; c.height = h * k
    x.fillStyle = NUIT; x.fillRect(0, 0, c.width, c.height); x.beginPath(); x.roundRect(0, 0, c.width, c.height, 5 * k); x.clip()
    var g = x.createLinearGradient(0, 0, c.width, c.height); g.addColorStop(0, '#0A5A49'); g.addColorStop(1, VERT); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height)
    if (img && img.complete && img.naturalWidth) {
      var e = Math.max(c.width / img.naturalWidth, c.height / img.naturalHeight), w = img.naturalWidth * e, z = img.naturalHeight * e
      x.drawImage(img, (c.width - w) / 2, (c.height - z) / 2, w, z)
      g = x.createLinearGradient(0, c.height * 0.35, 0, c.height); g.addColorStop(0, 'rgba(0,38,30,0)'); g.addColorStop(1, 'rgba(0,38,30,.88)'); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height)
    }
    return c.toDataURL('image/jpeg', 0.86)
  }

  // Logo du site, dessiné en image nette (le SVG ne passe pas dans jsPDF)
  function logo () {
    return new Promise(function (ok) {
      var i = new Image(); i.onerror = function () { ok(null) }
      i.onload = function () { var c = document.createElement('canvas'); c.height = 200; c.width = Math.round(200 * i.naturalWidth / i.naturalHeight); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); ok({ png: c.toDataURL('image/png'), r: c.width / c.height }) }
      i.src = '/marque/guidhote-logo-blanc.svg'
    })
  }

  window.BonAchatPdf = function (o) {
    window.BonAchatPdf.dossier = o.dossier
    return Promise.all([polices(), logo()]).then(function (R) {
      var P = R[0], LOGO = R[1]
      var b = o.bien, m = o.donnees.marche, app = b.type === 'appartement'
      var f = C.financer(b, m), n = C.nuit(b, m, o.rythme), ec = C.ecart(b, m), p = C.prixPlanB(b, m), an = f.resteAn, sansCh = b.charges === null && app
      var doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true }), M = 14, D = 196, L = 182, y
      POLICES.forEach(function (x, i) { doc.addFileToVFS(x[0] + '.ttf', P[i]); doc.addFont(x[0] + '.ttf', x[1], x[2]) })
      doc.setProperties({ title: 'Ce bien est-il un bon achat ? ' + m.nom + ', ' + eur(o.demande), author: 'Guidhôte', subject: 'guidhote.fr' }); doc.setLanguage('fr')
      var st = function (fam, style, t, c) { doc.setFont(fam, style); doc.setFontSize(t); doc.setTextColor(c) }
      var o1 = function (t, c) { st('Outfit', 'normal', t, c || GRIS) }, og = function (t, c) { st('Outfit', 'bold', t, c || ENCRE) }, fr = function (t, c) { st('Fraunces', 'normal', t, c || VERT) }, fi = function (t, c) { st('Fraunces', 'italic', t, c || VERT) }
      var ec1 = function (t, x, yy, a) { doc.text(net(t), x, yy, a ? { align: a } : undefined) }
      var gros = function (t, x, yy, l) { while (doc.getTextWidth(t) > l && doc.getFontSize() > 12) doc.setFontSize(doc.getFontSize() - 1); ec1(t, x, yy) }
      var para = function (t, x, yy, l, h, max) { var q = doc.splitTextToSize(net(t), l); if (max) q = q.slice(0, max); doc.text(q, x, yy, { lineHeightFactor: h / (doc.getFontSize() * 0.3528) }); return yy + q.length * h }
      var carte = function (x, yy, l, h, fond, bord) { doc.setFillColor(fond || BLANC); if (bord === false) doc.roundedRect(x, yy, l, h, 4, 4, 'F'); else { doc.setDrawColor(TRAIT); doc.setLineWidth(0.25); doc.roundedRect(x, yy, l, h, 4, 4, 'FD') } }
      var barre = function (x, yy, l, part, fond, plein) { doc.setFillColor(fond); doc.roundedRect(x, yy, l, 1.4, 0.7, 0.7, 'F'); if (part > 0.012) { doc.setFillColor(plein); doc.roundedRect(x, yy, Math.max(1.4, l * part), 1.4, 0.7, 0.7, 'F') } }
      var fond = function () { doc.setFillColor(CREME); doc.rect(0, 0, 210, 297, 'F') }
      var pied = function (i) { o1(8); ec1('Guidhôte, rapport du ' + new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' }) + '. Estimation avant impôt, pas un conseil en investissement.', M, 289); ec1(i + ' / 3', D, 289, 'right') }
      var marque = function (yy) { if (LOGO) doc.addImage(LOGO.png, 'PNG', M, yy - 7.2, 10 * LOGO.r, 10, 'logo'); else { og(12.5, BLANC); ec1('Guidhôte', M, yy) } o1(9, CLAIR); ec1('Ce bien est-il un bon achat pour louer à la nuit ?', D, yy, 'right') }
      var titre = function (a, i, yy) { fr(20, ENCRE); ec1(a, M, yy); var w = doc.getTextWidth(a + ' '); fi(20, VERT); ec1(i, M + w, yy) }

      // ── Page 1 : verdict et montants
      fond(); doc.setFillColor(NUIT); doc.rect(0, 0, 210, 104, 'F'); marque(14)
      doc.addImage(photo(o.photo, 78, 72), 'JPEG', M, 22, 78, 72)
      o1(9.5, BLANC); ec1((app ? 'Appartement' : 'Maison') + ', ' + m.nom + ' (' + m.dep + ')', M + 5, 79, undefined)
      fr(24, BLANC); ec1(eur(b.prix), M + 5, 89)
      var X = 102, t = document.createElement('div'); t.innerHTML = o.phrase.titre
      var it = t.querySelector('em'), ital = it.textContent, avant = t.firstChild === it ? '' : t.firstChild.textContent, apres = it.nextSibling ? it.nextSibling.textContent : ''
      og(8.5, JAUNE); doc.setCharSpace(0.5); ec1(o.phrase.avant ? 'VERDICT, AVANT LES CHARGES' : 'VERDICT', X, 29); doc.setCharSpace(0)
      fr(26, BLANC); y = para(avant, X, 40, D - X, 10.4, 2); fi(26, JAUNE); y = para(ital + apres, X, y, D - X, 10.4, 2)
      o1(10.5, CLAIR); y = para(o.phrase.texte.replace(/ Les charges de copropri[\s\S]*$/, ' Les charges de copropriété ne sont pas comptées.'), X, y + 1, D - X, 5.1, 6)
      o1(9.5, CLAIR); ec1([b.surface + ' m²', b.chambres === 4 ? '5 pièces et plus' : b.chambres ? b.chambres + 1 + ' pièces' : 'Studio', b.dpe ? 'DPE ' + b.dpe : 'DPE à demander', eur(b.prix / b.surface) + ' le m²'].join('   ·   '), X, 93)

      function montants (x, tit, val, sous, lignes, sombre) {
        var l = (L - 8) / 3; carte(x, 111, l, 76, sombre ? VERT : BLANC, sombre ? false : undefined)
        o1(9.5, sombre ? CLAIR : GRIS); ec1(tit, x + 6, 120)
        fr(val === null ? 17 : 25, sombre ? JAUNE : val !== null && Math.round(val) < 0 ? ROUGE : VERT); gros(val === null ? 'Inconnu' : signe(val), x + 6, 131, l - 12)
        o1(8.5, sombre ? CLAIR : GRIS); para(sous, x + 6, 136.5, l - 12, 3.8, 2)
        var max = Math.max.apply(null, lignes.map(function (q) { return Math.abs(q[1] || 0) })) || 1
        lignes.forEach(function (q, i) { var yy = 147.5 + i * 7.9; o1(8.5, sombre ? BLANC : ENCRE); ec1(q[0], x + 6, yy); og(8.5, sombre ? BLANC : ENCRE); ec1(q[1] === null ? 'non comptées' : eur(q[1]), x + l - 6, yy, 'right'); barre(x + 6, yy + 1.8, l - 12, Math.abs(q[1] || 0) / max, sombre ? '#1F6052' : '#EEF1EA', i ? (sombre ? '#8DB2A6' : '#A9C4B8') : sombre ? JAUNE : VERT) })
      }
      var ch = b.charges === null ? (app ? null : 0) : -b.charges, pas = (L - 8) / 3 + 4
      montants(M, 'Loué à la nuit, par mois', n ? n.reste : null, n ? n.nuits + ' nuits par an à ' + eur(n.prix) : 'Prix à la nuit à relever sur cinq annonces proches', n ? [['Loyers encaissés', n.loyers], ['Crédit et assurance', -f.mensualite], ['Ménage', -n.menage], ['Plateforme', -n.commission], ['Charges', ch]] : [['Crédit et assurance', -f.mensualite], ['Charges', ch]], true)
      montants(M + pas, 'Loué à l\'année, par mois', an, an === null ? 'Pas de loyer repère ici' : 'Ta solution de secours si la nuit est refusée', (an === null ? [] : [['Loyer, charges comprises', f.loyer]]).concat([['Crédit et assurance', -f.mensualite], ['Charges', ch]]))
      var tot = b.prix * (1 + C.REGLES.frais) + b.travaux, x3 = M + 2 * pas, l3 = (L - 8) / 3
      carte(x3, 111, l3, 76); o1(9.5); ec1('Ce que coûte le projet', x3 + 6, 120); fr(25); gros(eur(tot), x3 + 6, 131, l3 - 12)
      ;[['Prix du bien', b.prix], ['Frais d\'achat, 8 %', b.prix * C.REGLES.frais], ['Travaux et meubles', b.travaux], ['Ton apport', -f.apport], ['À emprunter', f.pret]].forEach(function (q, i) { var yy = 142 + i * 9, g = i === 4; if (i) { doc.setDrawColor(TRAIT); doc.line(x3 + 6, yy - 5.6, x3 + l3 - 6, yy - 5.6) } (g ? og : o1)(8.8, ENCRE); ec1(q[0], x3 + 6, yy); og(8.8, ENCRE); ec1(eur(q[1]), x3 + l3 - 6, yy, 'right') })

      // Nuits à louer et prix à proposer
      var yl = 191, hl = 90, lg = L - l3 - 4
      carte(M, yl, lg, hl); o1(9.5); ec1('Pour que la nuit paie tout', M + 6, yl + 9)
      if (n) {
        var s = n.seuil, trop = s === null || s > 365, plein = trop ? 365 : s
        fr(25); ec1(trop ? 'Plus de 365 nuits' : s + ' nuits par an', M + 6, yl + 20)
        o1(8.8); para(trop ? 'Même loué toute l\'année, ça ne suffit pas.' : 'Un logement de cette taille loue ' + m.nuits[1] + ' nuits par an en moyenne, et un sur quatre dépasse ' + m.nuits[2] + '.', M + 6, yl + 26, lg - 12, 4)
        var cot = (lg - 12) / 37
        for (var i = 1; i <= 365; i++) { doc.setFillColor(i <= n.nuits && i <= plein ? VERT : i <= plein ? JAUNE : i <= n.nuits ? '#A9C4B8' : '#E9EDE6'); doc.roundedRect(M + 6 + Math.floor((i - 1) / 10) * cot, yl + 37 + (i - 1) % 10 * cot, cot * 0.78, cot * 0.78, 0.6, 0.6, 'F') }
        var lx = M + 6, ly = yl + hl - 9; [[VERT, Math.min(n.nuits, plein) + ' nuits au rythme choisi']].concat(plein > n.nuits ? [[JAUNE, plein - n.nuits + ' nuits à trouver en plus']] : plein < n.nuits ? [['#A9C4B8', n.nuits - plein + ' nuits de marge']] : []).forEach(function (q) { doc.setFillColor(q[0]); doc.roundedRect(lx, ly - 2.4, 2.8, 2.8, 0.6, 0.6, 'F'); o1(8.5); ec1(q[1], lx + 4.4, ly); lx += doc.getTextWidth(q[1]) + 12 })
      } else { fr(20); ec1('Prix à la nuit à relever', M + 6, yl + 20); o1(9.5); para('Regarde cinq annonces proches, de la même taille et sur la même semaine. Écris leur prix moyen dans le rapport en ligne, puis télécharge-le à nouveau.', M + 6, yl + 28, lg - 12, 4.8) }
      carte(x3, yl, l3, hl, JAUNE, false)
      var tient = p !== null && p >= o.demande, loin = p !== null && p < o.demande * 0.7
      o1(9.5, NUIT); ec1(p === null ? 'Le prix à proposer' : tient ? 'Le prix demandé' : loin ? 'Trop loin pour négocier' : 'Le prix à proposer', x3 + 6, yl + 9)
      fr(p === null || tient ? 21 : 25, NUIT); gros(p === null ? 'À comparer' : tient ? 'Il se tient' : p > 0 ? eur(p) : 'Très bas', x3 + 6, yl + 20, l3 - 12)
      o1(9, NUIT); y = para(p === null ? 'Sans loyer repère, compare avec les ventes de la rue.' : tient ? 'Un loyer à l\'année couvre déjà ' + (sansCh ? 'le crédit, avant les charges.' : 'les charges et le crédit.') : loin ? 'C\'est ce qu\'il faudrait pour que l\'année couvre tout.' : 'Soit ' + eur(o.demande - p) + ' de moins que le prix demandé. À ce prix, un loyer à l\'année couvre ' + (sansCh ? 'le crédit, avant les charges.' : 'les charges et le crédit.'), x3 + 6, yl + 27, l3 - 12, 4.3) + 3
      var A = []; if (ec) A.push(eur(ec.auM2) + ' le m², contre ' + eur(ec.marche) + ' en moyenne dans la commune.'); if (b.travaux) A.push(eur(b.travaux) + ' de travaux et de meubles à prévoir.'); if (b.dpe > 'D') A.push('Classe ' + b.dpe + ' : des travaux d\'énergie à venir.')
      A.forEach(function (q) { doc.setDrawColor('#E0B94F'); doc.setLineWidth(0.25); doc.line(x3 + 6, y - 3.4, x3 + l3 - 6, y - 3.4); o1(9, NUIT); y = para(q, x3 + 6, y + 1.4, l3 - 12, 4.3) + 3 })
      pied(1)

      // ── Page 2 : droit, DPE, rythmes, saison
      doc.addPage(); fond(); doc.setFillColor(NUIT); doc.rect(0, 0, 210, 22, 'F'); marque(14)
      titre('As-tu', 'le droit ?', 36); y = 42
      o.droits.forEach(function (q) {
        o1(9); var corps = doc.splitTextToSize(net(q[4]), L - 64), src = doc.splitTextToSize('Source : ' + net(q[5]).replace('lu aujourd\'hui', 'lu le ' + new Date().toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris' })), L - 64); corps = corps.slice(0, 7)
        var h = Math.max(19, 9 + corps.length * 4.2 + src.length * 3.6), c = q[1] === 'no' ? ['#F8E4DA', ROUGE] : q[1] === 'ok' ? [PALE, VERT] : ['#FFF4D2', '#6B5200']
        carte(M, y, L, h); doc.setFillColor(c[0]); doc.roundedRect(M, y, 50, h, 4, 4, 'F')
        og(10.5, ENCRE); ec1(q[2], M + 5, y + 8); o1(8.8, c[1]); para(q[3], M + 5, y + 13, 42, 3.9, 3)
        o1(9, ENCRE); doc.text(corps, M + 56, y + 7.4, { lineHeightFactor: 4.2 / (9 * 0.3528) }); o1(7.6); doc.text(src, M + 56, y + 7.4 + corps.length * 4.2 + 0.8, { lineHeightFactor: 3.6 / (7.6 * 0.3528) })
        y += h + 3
      })
      var r = y + 1, l2 = (L - 4) / 2, h2 = 44
      carte(M, r, l2, h2); o1(9.5); ec1('DPE', M + 6, r + 9); fr(18, o.dpe[1] === 'no' ? ROUGE : VERT); ec1(o.dpe[0], M + 6, r + 18)
      'ABCDEFG'.split('').forEach(function (c, i) { var w = (l2 - 12) / 7, on = c === b.dpe, hh = on ? 16 : 10; doc.setGState(new doc.GState({ opacity: on ? 1 : 0.4 })); doc.setFillColor(DPE[c]); doc.roundedRect(M + 6 + i * w, r + h2 - 6 - hh, w - 1.2, hh, 1.6, 1.6, 'F'); og(on ? 16 : 9, ENCRE); ec1(c, M + 6 + i * w + (w - 1.2) / 2, r + h2 - 6 - hh / 2 + (on ? 2 : 1.2), 'center'); doc.setGState(new doc.GState({ opacity: 1 })) })
      var xr = M + l2 + 4; carte(xr, r, l2, h2); o1(9.5); ec1('Selon ton rythme, par mois à la nuit', xr + 6, r + 9)
      ;[['prudent', 'Prudent'], ['moyen', 'Moyen'], ['bon', 'Bon']].forEach(function (q, i) { var z = C.nuit(b, m, q[0]), yy = r + 18.5 + i * 9.5; if (i) { doc.setDrawColor(TRAIT); doc.line(xr + 6, yy - 6, xr + l2 - 6, yy - 6) } og(10, ENCRE); ec1(q[1], xr + 6, yy); o1(9); ec1(m.nuits[i] + ' nuits par an', xr + 28, yy); fr(14, z && z.reste < 0 ? ROUGE : VERT); ec1(z ? signe(z.reste) : 'Inconnu', xr + l2 - 6, yy, 'right') })
      r += h2 + 4; var hs = Math.min(66, 280 - r), pa = m.saison.part, mx = Math.max.apply(null, pa)
      carte(M, r, L, hs); o1(9.5); ec1('Quand ça se loue à la nuit, ' + m.saison.region + ' (Eurostat, 2025)', M + 6, r + 9)
      pa.forEach(function (v, i) { var w = (L - 12) / 12, hb = (hs - 29) * v / mx, haut = pa.filter(function (z) { return z > v }).length < 3, bx = M + 6 + i * w; doc.setFillColor(haut ? VERT : '#CFE0D7'); doc.roundedRect(bx + 1, r + hs - 10 - hb, w - 2, hb, 1.4, 1.4, 'F'); (haut ? og : o1)(8, haut ? ENCRE : GRIS); ec1(String(v).replace('.', ',') + ' %', bx + w / 2, r + hs - 12 - hb, 'center'); o1(8); ec1(['Janv.', 'Févr.', 'Mars', 'Avr.', 'Mai', 'Juin', 'Juil.', 'Août', 'Sept.', 'Oct.', 'Nov.', 'Déc.'][i], bx + w / 2, r + hs - 4.5, 'center') })
      pied(2)

      // ── Page 3 : démarches et sources
      doc.addPage(); fond(); doc.setFillColor(NUIT); doc.rect(0, 0, 210, 22, 'F'); marque(14)
      titre('À faire', 'avant une offre', 36)
      o.demarches.forEach(function (q, i) {
        var w = (L - 8) / 3, x = M + i % 3 * (w + 4), yy = 41 + Math.floor(i / 3) * 44
        carte(x, yy, w, 40.5); doc.setFillColor(q[1]); doc.roundedRect(x, yy, w, 14, 4, 4, 'F'); doc.rect(x, yy + 8, w, 6, 'F')
        fr(22, VERT); ec1(String(i + 1), x + 6, yy + 10.4); doc.setDrawColor(VERT); doc.setLineWidth(0.35); doc.setFillColor(BLANC); doc.roundedRect(x + w - 11, yy + 4.2, 5.6, 5.6, 1.2, 1.2, 'FD')
        fr(13, ENCRE); ec1(q[2], x + 6, yy + 21.5); o1(9); para(q[3], x + 6, yy + 27, w - 12, 4.2, 4)
      })
      titre('D\'où viennent', 'les chiffres', 141); y = 145.5
      var S = [].slice.call(document.querySelectorAll('#r-src .so')).map(function (q) { return [q.querySelector('b').textContent, q.querySelector('span').textContent] })
      S.forEach(function (q) { og(9.2, ENCRE); ec1(q[0], M, y + 4); o1(8.6); var fin = para(q[1], M + 66, y + 4, L - 66, 3.9); y = fin + 1.6; doc.setDrawColor(TRAIT); doc.setLineWidth(0.25); doc.line(M, y - 2, D, y - 2); y += 0.6 })
      o1(8.6); y = para('Ne sont pas comptés : taxe foncière, électricité, internet, linge, assurance du logement et mois sans locataire. La banque décide du prêt, la mairie et la copropriété du droit de louer.', M, y + 4, L, 4)
      carte(M, 258, L, 23, VERT, false); fr(15, BLANC); ec1('Rouvre ce rapport et change les chiffres', M + 7, 268); o1(9.5, CLAIR); ec1('Le lien contient ton bien : garde-le ou envoie-le à ton banquier.', M + 7, 274.5)
      doc.setFillColor(JAUNE); doc.roundedRect(D - 47, 263.5, 40, 12, 3, 3, 'F'); og(10, NUIT); ec1('Ouvrir le rapport', D - 27, 271, 'center'); doc.link(D - 47, 263.5, 40, 12, { url: o.lien.replace(/^http:\/\/localhost:\d+/, 'https://guidhote.fr') })
      pied(3)

      var nom = 'bon-achat-' + m.nom.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Math.round(b.prix) + '.pdf'
      return doc.save(nom, { returnPromise: true })
    })
  }
})()
