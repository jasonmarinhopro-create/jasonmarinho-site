// Sections propres aux études enrichies (scripts/data/etudes-villes.mjs), 29/12/2026.
import { R } from './rentabilite-ville.mjs'
import fs from 'node:fs'
const PHOTOS = JSON.parse(fs.readFileSync(new URL('../../data/photos-etudes.json', import.meta.url), 'utf8'))
/** Photo décorative (Pexels) : légère sur téléphone, chargée à l'approche */
const photo = (k, alt = '') => {
  if (!PHOTOS[k]) throw new Error('photo manquante : ' + k)
  return `<img src="/img/etudes/${k}.webp" srcset="/img/etudes/${k}-480.webp 480w, /img/etudes/${k}.webp 960w" sizes="(max-width:860px) 92vw, 600px" alt="${alt}" width="960" height="640" loading="lazy" decoding="async">`
}
const MOIS = 'JFMAMJJASOND'
const annee = l => `<span class="an" aria-hidden="true">${[...MOIS].map((m, i) => `<i${l.includes(i + 1) ? ' class="on"' : ''}>${m}</i>`).join('')}</span>`
const credits = l => `<p class="src">Photos : ${[...new Map(l.map(k => [PHOTOS[k].auteur, PHOTOS[k].page]))].map(([a, u]) => `<a href="${u}" target="_blank" rel="noopener nofollow">${a}</a>`).join(', ')} (Pexels). Certaines scènes sont des images d'ambiance.</p>`
const lien = s => `<a href="${s.u}" target="_blank" rel="noopener">${s.t}</a>`
const src = l => `<p class="src">Source${l.length > 1 ? 's' : ''} : ${l.map(lien).join(', ')}.</p>`
const sec = (tag, h, corps, id = '') => `<section class="sec"${id ? ` id="${id}"` : ''}>\n  <div class="wrap">\n    <div class="tag">${tag}</div>\n    <h2>${h}</h2>\n${corps}\n  </div>\n</section>`
const ORD = n => n === 1 ? '1er' : `${n}e`

export const ETUDE_CSS = `
    .rt{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;list-style:none;padding:0;margin:0}.rt li{background:#fff;border:1px solid var(--bd);border-radius:18px;padding:20px;font-size:15.5px;line-height:1.6;color:var(--tm)}.rt li b{color:var(--g);font-weight:600}
    .duel{display:grid;grid-template-columns:1.35fr 1fr;gap:12px;margin:22px 0 0}.duel>div{border-radius:22px;padding:clamp(20px,3vw,30px);background:#fff;border:1px solid var(--bd)}.duel>.a{background:var(--g);color:#fff;border-color:var(--g)}
    .duel .k{font-size:14px;opacity:.85}.duel .v{font-family:'Fraunces','Fraunces Fallback',serif;font-weight:300;font-size:clamp(34px,4.6vw,54px);line-height:1.1;letter-spacing:-.03em;margin:6px 0 4px}.duel .a .v{color:var(--y)}
    .duel dl{margin:18px 0 0;font-size:15px}.duel dl div{display:flex;justify-content:space-between;gap:14px;padding:9px 0;border-top:1px solid rgba(255,255,255,.18)}.duel .b dl div{border-color:var(--bd)}.duel dt,.duel dd{margin:0}.duel dd{white-space:nowrap;font-weight:500}
    .jauge{position:relative;height:16px;border-radius:99px;background:rgba(0,76,63,.1);margin:30px 0 8px}.jauge i{position:absolute;inset:0 auto 0 0;border-radius:99px;background:var(--g)}.jauge b{position:absolute;top:-6px;width:4px;height:28px;border-radius:4px;background:#C98A00;box-shadow:0 0 0 3px var(--w)}
    .leg{display:flex;flex-wrap:wrap;gap:6px 22px;font-size:14px;color:var(--tm);margin:0 0 18px}.leg span{display:inline-flex;align-items:center;gap:7px}.leg i{width:12px;height:12px;border-radius:4px;background:var(--g)}.leg i.s{background:#C98A00}
    .chif{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:12px;margin:18px 0}.chif div{border-left:3px solid var(--y);padding:2px 0 2px 16px;font-size:14.5px;color:var(--tm);line-height:1.5}.chif b{display:block;font-family:'Fraunces','Fraunces Fallback',serif;font-weight:300;font-size:30px;line-height:1.2;color:var(--g)}
    .duo .card a{color:var(--g);text-underline-offset:3px}
    .duo{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-top:6px}.duo .card b,.trio .card b{display:block;font-weight:600;font-size:16px;margin-bottom:4px}.duo .card span,.trio .card span{display:block;font-size:15px;line-height:1.6;color:var(--tm)}.trio{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
    .sec details.plus{margin:0}.sec details.plus summary{font-family:inherit;font-size:15px}
    .mos{display:grid;grid-template-columns:repeat(6,1fr);gap:12px;margin-top:18px}.mos figure{position:relative;margin:0;grid-column:span 2;min-height:300px;border-radius:22px;overflow:hidden;color:#fff;background:var(--g);isolation:isolate;display:flex;align-items:flex-end}
    .mos.n4 figure{grid-column:span 3}.mos.n5 figure:nth-child(-n+2){grid-column:span 3}.mos.n8{grid-template-columns:repeat(4,1fr)}.mos.n8 figure{grid-column:span 1;min-height:270px}
    .mos img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-2;transition:transform .7s cubic-bezier(.2,.7,.2,1)}.mos figure:hover img{transform:scale(1.05)}.mos figure:after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(180deg,rgba(0,26,17,0) 0%,rgba(0,26,17,.3) 30%,rgba(0,26,17,.78) 58%,rgba(0,26,17,.95) 100%)}
    .mos+*{margin-top:18px}.mos figcaption{text-shadow:0 1px 10px rgba(0,26,17,.6);padding:20px 20px 18px;width:100%}.mos small{display:block;font-size:13px;font-weight:600;color:var(--y);margin-bottom:4px}.mos strong{display:block;font-family:'Fraunces','Fraunces Fallback',serif;font-weight:400;font-size:clamp(21px,2vw,26px);line-height:1.15;letter-spacing:-.01em}.mos p{color:rgba(255,255,255,.92);font-size:14.5px;line-height:1.5;margin:6px 0 0;max-width:46ch}
    .mos .prix{display:flex;align-items:baseline;gap:7px;margin-top:6px;font-size:13.5px;color:rgba(255,255,255,.9)}.mos .prix b{font-family:'Fraunces','Fraunces Fallback',serif;font-weight:300;font-size:32px;line-height:1.1;color:var(--y)}
    .an{display:flex;gap:3px;margin-top:14px}.an i{flex:1;max-width:26px;text-align:center;font-style:normal;font-size:11px;line-height:20px;border-radius:6px;background:rgba(255,255,255,.16);color:rgba(255,255,255,.75)}.an .on{background:var(--y);color:#0F1A0D;font-weight:700}
    @media(prefers-reduced-motion:reduce){.mos img{transition:none}}
    @media(max-width:860px){.rt,.duel,.duo,.trio{grid-template-columns:1fr}.mos,.mos.n8{grid-template-columns:1fr 1fr;gap:10px}.mos figure,.mos.n4 figure,.mos.n5 figure:nth-child(-n+2){grid-column:1/-1;min-height:250px}.mos.n8 figure,.mos.q.n4 figure{grid-column:span 1;min-height:280px}.mos.n8 figcaption,.mos.q.n4 figcaption{padding:14px}.mos.n8 p,.mos.q.n4 p{font-size:13.5px}.mos.n8 .prix,.mos.q.n4 .prix{flex-wrap:wrap;gap:0 6px}.mos.n8 .prix b,.mos.q.n4 .prix b{font-size:27px}}`

export function sectionsEtude(ville, E, c, e) {
  const lignes = [...E.ou.lignes ?? []]
  const parts = c.parts.map(p => ({ ...p, n: Number(p.code.slice(p.code.startsWith('6938') ? -1 : -2)) }))
  if (E.ou.nuits) parts.sort((a, b) => E.ou.nuits[b.n - 1] / b.prixM2 - E.ou.nuits[a.n - 1] / a.prixM2).forEach(p => lignes.push([ORD(p.n), e(E.ou.nuits[p.n - 1]), e(p.prixM2), e(Math.round(p.prixM2 * R.surface / 1000) * 1000)]))
  if (E.ou.insee) parts.forEach(p => lignes.push([ORD(p.n), e(p.prixM2), e(Math.round(p.prixM2 * R.surface / 1000) * 1000), e(Math.round(p.loyerM2 * R.surface / 10) * 10)]))
  const table = l => `<div class="tbl-wrap"><table class="et"><thead><tr>${E.ou.tete.map(t => `<th>${t}</th>`).join('')}</tr></thead><tbody>${l.map(x => `<tr>${x.map(y => `<td>${y}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
  const DVF = E.prix?.source ?? { t: 'prix de vente DVF 2022 à 2026', u: 'https://www.data.gouv.fr/datasets/demandes-de-valeurs-foncieres' }, ANIL = { t: 'Carte des loyers 2025 (ANIL)', u: 'https://www.data.gouv.fr/datasets/carte-des-loyers-indicateurs-de-loyers-dannonce-par-commune-en-2025' }
  const v = E.voyageurs && { sejour: (E.voyageurs.nuits / E.voyageurs.sejours).toFixed(1).replace('.0', '').replace('.', ','), plus: `${Math.round((E.voyageurs.nuits / E.voyageurs.avant - 1) * 100)} %` }
  const evo = E.voyageurs && (E.voyageurs.nuits / E.voyageurs.avant - 1) * 100
  const fr = !!E.insee, an = Math.max(200, c.n, c.seuil ?? 0) * 1.12
  const cartes = l => l.map(([t, x]) => `<div class="card"><b>${t}</b><span>${x}</span></div>`).join('')
  const mosaique = (l, q) => `<div class="mos n${l.length}${q ? ' q' : ''}">${l.join('')}</div>`
  const quartier = x => {
    const p = x.arr && parts.find(y => y.n === x.arr)
    const val = x.valeur ? [x.valeur, x.unite] : p ? (E.ou.nuits ? [e(E.ou.nuits[x.arr - 1]), 'la nuit'] : [e(p.prixM2), 'le m²']) : null
    return `<figure>${photo(x.img)}<figcaption>${x.arr ? `<small>${ORD(x.arr)} arrondissement</small>` : ''}<strong>${x.nom}</strong>${val ? `<span class="prix"><b>${val[0]}</b>${val[1]}</span>` : ''}<p>${x.texte}</p></figcaption></figure>`
  }
  const solde = Math.round((c.solde ?? 0) / 10) * 10
  const reste = () => sec('Ce qu\'il reste', `De la recette <em>à ta poche</em>`, `    <p>${E.versus(c, e)}</p>
    <div class="duel">
      <div class="a"><div class="k">Un T2 sur Airbnb, par an</div><div class="v">${e(c.reste)}</div><div class="k">après la plateforme et le ménage, avant impôts</div>
        <dl><div><dt>Recettes pour ${c.n} nuits</dt><dd>${e(c.revenu)}</dd></div><div><dt>Commission Airbnb</dt><dd>- ${e(c.plateforme)}</dd></div><div><dt>Ménage, un par séjour</dt><dd>- ${e(c.menage)}</dd></div></dl></div>
      <div class="b"><div class="k">${E.limite.titre}</div><div class="v">${E.limite.valeur(c, e)}</div><div class="k">${E.limite.texte}</div></div>
    </div>
    <details class="plus"><summary>Comment je calcule</summary><p>Commission de 18,6 %, TVA comprise. Ménage à ${c.menageSejour} € par séjour de ${c.sejour.toFixed(1).replace('.', ',')} nuits, un repère français. Les impôts dépendent du pays et de ta résidence fiscale : ils ne sont pas comptés, ni les charges du logement.</p></details>`, 'rentabilite')
  return {
    retenir: sec('L\'essentiel', `Ce qu'il faut savoir <em>avant de te lancer</em>`, `    <ul class="rt">${E.retenir(c, e).map(x => `<li>${x}</li>`).join('')}</ul>`),
    milieu: [
      !fr ? reste() : sec('Rentabilité', `Airbnb ou <em>loyer classique</em> ?`, `    <p>${E.versus(c, e)}</p>
    <div class="duel">
      <div class="a"><div class="k">Un T2 sur Airbnb, par an</div><div class="v">${e(c.reste)}</div><div class="k">après la plateforme et le ménage</div>
        <dl><div><dt>Recettes pour ${c.n} nuits</dt><dd>${e(c.revenu)}</dd></div><div><dt>Commission Airbnb</dt><dd>- ${e(c.plateforme)}</dd></div><div><dt>Ménage, un par séjour</dt><dd>- ${e(c.menage)}</dd></div><div><dt>Impôts possibles</dt><dd>- ${e(c.impot)}</dd></div></dl></div>
      <div class="b"><div class="k">Le même T2 loué à l'année</div><div class="v">${e(c.loyerAn)}</div><div class="k">de loyers, charges comprises</div>
        <dl><div><dt>Loyer par mois</dt><dd>${e(c.loyer)}</dd></div><div><dt>Loyer au m²</dt><dd>${c.loyerM2.toFixed(1).replace('.', ',')} €</dd></div></dl></div>
    </div>
    <div class="jauge" role="img" aria-label="${c.n} nuits louées en moyenne, ${c.seuil} nuits pour dépasser un loyer"><i style="width:${(c.n / an * 100).toFixed(1)}%"></i><b style="left:${(c.seuil / an * 100).toFixed(1)}%"></b></div>
    <p class="leg"><span><i></i>${c.n} nuits louées en moyenne</span><span><i class="s"></i>${c.seuil} nuits pour dépasser un loyer</span></p>
    <details class="plus"><summary>Comment je calcule</summary><p>T2 de ${R.surface} m². Commission de 18,6 %, TVA comprise. Ménage à ${c.menageSejour} € par séjour de ${c.sejour.toFixed(1).replace('.', ',')} nuits. Impôts : meublé classé au micro-BIC, tranche à 30 %, prélèvements sociaux de 18,6 %. Eau, électricité, internet, assurance et taxe foncière ne sont pas comptés. ${lien(ANIL)}.</p></details>`, 'rentabilite'),
      !fr ? '' : sec('Acheter', `Et si tu achètes <em>pour louer</em> ?`, `    <p>${E.achat(c, e)}</p>
    <div class="chif"><div><b>${e(c.achat)}</b>pour un T2 de ${R.surface} m²</div><div><b>${e(c.mens)}</b>de crédit par mois</div><div><b>${solde < 0 ? '- ' : ''}${e(Math.abs(solde))}</b>${solde < 0 ? 'à ajouter chaque mois' : 'de marge par mois'}, avant charges et impôts</div></div>
    <p class="src">Frais de notaire de 8 %, apport de 20 %, 25 ans à 3,7 % plus assurance. Sources : ${lien(DVF)}. Refais le calcul avec ton budget dans <a href="https://app.guidhote.fr/dashboard/investir">Mon achat</a>.</p>`),
      sec(E.ou.tag, E.ou.titre, `    <p>${E.ou.texte}</p>
    ${mosaique(E.ou.photos.map(quartier), true)}${lignes.length ? `\n    <details class="plus"><summary>Comparer les ${lignes.length} arrondissements</summary>${table(lignes)}</details>` : ''}
${E.ou.apres ? `    <p>${E.ou.apres}</p>\n` : ''}${E.ou.source ? '    ' + src(E.ou.nuits ? [E.ou.source, DVF] : [E.ou.source]) : E.ou.insee ? '    ' + src([DVF, ANIL]) : ''}\n    ${credits(E.ou.photos.map(x => x.img))}`),
      v ? sec('Voyageurs', `Qui réserve <em>à ${ville}</em>`, `    <div class="chif"><div><b>${E.voyageurs.nuits.toLocaleString('fr-FR').replace(/\s/g, ' ')}</b>nuits louées en 2025 dans l'agglomération</div><div><b>${Math.round(evo) ? `${evo > 0 ? '+' : '-'} ${Math.abs(evo).toFixed(0)}` : '0'} %</b>par rapport à 2024</div><div><b>${Math.round(E.voyageurs.etrangers / E.voyageurs.nuitees * 100)} %</b>de nuitées de voyageurs étrangers</div><div><b>${v.sejour} nuits</b>par séjour</div></div>
    <p>${E.voyageursTexte(v)}</p>`) : '',
      sec('Calendrier', `L'année <em>à ${ville}</em>, saison par saison`, `    ${mosaique(E.temps.map(x => `<figure>${photo(x.img)}<figcaption><small>${x.quand}</small><strong>${x.titre}</strong><p>${x.texte}</p>${annee(x.mois)}</figcaption></figure>`))}\n    ${src(E.tempsSource)}\n    ${credits(E.temps.map(x => x.img))}`),
      sec('Réglementation', `Les règles <em>à ${ville}</em>`, `    <div class="duo">${cartes(E.regles)}</div>\n    <p class="src" style="margin-top:14px">Vérifié le 29 décembre 2026. ${lien(E.reglesSource)}. ${fr ? 'Le téléservice national d\'enregistrement a pris du retard : en attendant, ta déclaration passe par ta mairie.' : 'Les règles changent vite : relis-les auprès de la ville avant de te lancer.'}</p>`, 'regles'),
      sec('Conseils', `Trois idées <em>pour ${ville}</em>`, `    <div class="trio">${cartes(E.idees)}</div>`),
    ].filter(Boolean).join('\n\n'),
    faq: E.faq(c, e).map(([q, a]) => ({ q, a })),
    source: `${E.annonces} annonces suivies. Chiffres du marché : ${E.sources.map(lien).join(', ')}, convertis en euros.`,
  }
}
