/* « Ce bien est-il un bon achat ? » (29/12/2026) : mêmes calculs que « Mon achat »
   dans l'app (jason-app/lib/investor/calcul.ts). Toute différence fait échouer le test
   jason-app/lib/investor/bon-achat-site.test.ts : modifier les deux ensemble. */
(function (racine) {
  var R = { taux: 3.7, assurance: 0.3, frais: 0.08, commission: 0.186, duree: 25 }
  var RYTHMES = ['prudent', 'moyen', 'bon']

  function mensualite (capital, taux, annees) {
    if (capital <= 0 || annees <= 0) return 0
    var n = annees * 12, r = taux / 1200
    return (r === 0 ? capital / n : capital * r / (1 - Math.pow(1 + r, -n))) + capital * R.assurance / 1200
  }
  function loyer (b, m) {
    var auM2 = b.type === 'maison' ? m.loyerM2.maison : b.chambres <= 1 ? m.loyerM2.petit : m.loyerM2.grand
    return auM2 && b.surface ? Math.round(auM2 * b.surface / 10) * 10 : null
  }
  function ecart (b, m) {
    if (!m.prixM2 || !b.surface || b.type !== 'appartement') return null
    var auM2 = b.prix / b.surface
    return { auM2: Math.round(auM2), marche: m.prixM2, pct: Math.round((auM2 / m.prixM2 - 1) * 100) }
  }
  function financer (b, m) {
    var total = b.prix * (1 + R.frais) + b.travaux, apport = Math.min(total, b.apport)
    var mens = mensualite(total - apport, b.taux, b.duree), l = loyer(b, m)
    return { total: total, apport: apport, pret: total - apport, mensualite: mens, loyer: l, resteAn: l === null ? null : l - mens - (b.charges || 0) }
  }
  function nuit (b, m, rythme) {
    var prix = b.prixNuit || (m.nuit && m.nuit.prix)
    if (!prix) return null
    var nuits = m.nuits[RYTHMES.indexOf(rythme)], menage = m.menage / m.saison.sejour, f = financer(b, m), mois = prix * nuits / 12
    var l = { prix: prix, nuits: nuits, loyers: Math.round(mois), commission: Math.round(mois * R.commission), menage: Math.round(nuits / 12 * menage), charges: Math.round(b.charges || 0), mensualite: Math.round(f.mensualite) }
    l.reste = l.loyers - l.commission - l.menage - l.charges - l.mensualite
    var parNuit = prix * (1 - R.commission) - menage
    l.seuil = parNuit > 0 ? Math.ceil((f.mensualite + (b.charges || 0)) * 12 / parNuit) : null
    // Nuits à partir desquelles la nuit laisse autant que l'année
    l.egalite = parNuit > 0 && f.loyer !== null ? Math.ceil(f.loyer * 12 / parNuit) : null
    return l
  }
  /* Prix auquel le loyer à l'année couvre les charges et le crédit, au millier inférieur.
     Charges inconnues : c'est alors un prix maximum, la page le dit. */
  function prixPlanB (b, m) {
    var l = loyer(b, m)
    if (l === null) return null
    var pret = Math.max(0, l - (b.charges || 0)) / mensualite(1, b.taux, b.duree)
    return Math.max(0, Math.floor((pret + b.apport - b.travaux) / (1 + R.frais) / 1000) * 1000)
  }
  function verdict (b, m, niveau) {
    var dom = /^97/.test(m.dep)
    if (niveau === 'bloquant') return 'ville'
    if (!dom && (b.dpe === 'F' || b.dpe === 'G')) return 'dpe'
    var bon = nuit(b, m, 'bon'), an = financer(b, m).resteAn
    if (!bon) return 'sansprix'
    if (nuit(b, m, 'moyen').reste >= 0) return 'moyen'
    if (bon.reste >= 0) return an !== null && an < 0 ? 'bonsansplan' : 'bon'
    return an !== null && an >= 0 ? 'annee' : 'non'
  }
  var api = { REGLES: R, RYTHMES: RYTHMES, mensualite: mensualite, loyer: loyer, ecart: ecart, financer: financer, nuit: nuit, prixPlanB: prixPlanB, verdict: verdict }
  if (typeof module === 'object' && module.exports) module.exports = api
  else racine.BonAchat = api
})(this)
