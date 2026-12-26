// Exemple de « Mes statistiques » des pros sur le site public (12/10/2026,
// Jason : « qu'ils se rendent compte du travail et de ce que je peux leur
// apporter »). Refait le 26/12/2026 sur le modèle du « chemin » de l'app
// (components/pros/stats/ProStatsView.tsx) : quatre étapes, on touche une étape
// et son détail s'ouvre. Sans JavaScript (boutons radio). Chiffres fictifs,
// annoncés comme tels, et cohérents entre eux (testés au chargement).
// Utilisé par inject-stats-demo.mjs (pages « Devenir »), build-exemples-fiches.mjs
// et build-pour-qui-pros.mjs. Si l'écran de l'app change, mettre à jour ici.

const DATA = {
  photographe: {
    ville: 'Lyon', page: 'Photographe à Lyon', mot: 'portfolio', icone: 'ph-images', qui: 'photographe',
    google: 410, visiteurs: 64, plus: 18, lecture: '1 min 05', demandesPlus: 2,
    semaines: [12, 15, 17, 20], demandes: [0, 1, 1, 1],
    sources: [['g', 28], ['a', 17], ['i', 10], ['d', 6], ['r', 3]],
    lieux: [['Lyon', 33], ['Villeurbanne', 8], ['Annecy', 5], ['Paris', 4], ['Caluire-et-Cuire', 3]],
    ecrans: [['Téléphone', 42], ['Ordinateur', 22]],
    recherches: [['photographe airbnb lyon', 6, 128, '2 places gagnées'], ['photographe location saisonnière lyon', 9, 96, ''], ['photographe immobilier lyon', 14, 74, 'Nouvelle'], ['camille sénéchal photographe', 1, 18, '']],
    ville3: [312, 17, 2140],
    clics: [['ph-images', 'Ton portfolio', 12], ['ph-instagram-logo', 'Ton Instagram', 5], ['ph-globe', 'Ton site internet', 2]],
    conseil: 'Un hôte qui ouvre ton portfolio hésite encore. Montre-lui d’abord des logements comme le sien, et tes prix.',
  },
  menage: {
    ville: 'Bordeaux', page: 'Ménage à Bordeaux', mot: 'site', icone: 'ph-globe', qui: 'équipe de ménage',
    google: 380, visiteurs: 71, plus: 16, lecture: '54 s', demandesPlus: 3,
    semaines: [14, 16, 19, 22], demandes: [0, 1, 1, 2],
    sources: [['g', 29], ['a', 22], ['d', 9], ['i', 7], ['r', 4]],
    lieux: [['Bordeaux', 33], ['Mérignac', 9], ['Arcachon', 7], ['Pessac', 5], ['Paris', 4]],
    ecrans: [['Téléphone', 47], ['Ordinateur', 24]],
    recherches: [['ménage airbnb bordeaux', 7, 112, '3 places gagnées'], ['femme de ménage location saisonnière bordeaux', 9, 84, ''], ['conciergerie ménage bordeaux', 12, 61, 'Nouvelle'], ['éclat ménage bordeaux', 1, 15, '']],
    ville3: [268, 22, 1870],
    clics: [['ph-globe', 'Ton site internet', 9], ['ph-instagram-logo', 'Ton Instagram', 5]],
    conseil: 'Un hôte qui va voir ton site hésite encore. Montre-lui des photos avant et après, et tes prix.',
  },
  depannage: {
    ville: 'Nantes', page: 'Dépannage à Nantes', mot: 'site', icone: 'ph-globe', qui: 'pro du dépannage',
    google: 340, visiteurs: 58, plus: 14, lecture: '48 s', demandesPlus: 3,
    semaines: [11, 13, 16, 18], demandes: [1, 1, 1, 2],
    sources: [['g', 24], ['a', 19], ['d', 8], ['i', 4], ['r', 3]],
    lieux: [['Nantes', 28], ['Rezé', 7], ['Saint-Herblain', 5], ['Paris', 3], ['Vertou', 3]],
    ecrans: [['Téléphone', 41], ['Ordinateur', 17]],
    recherches: [['plombier airbnb nantes', 6, 104, '2 places gagnées'], ['dépannage location saisonnière nantes', 8, 88, ''], ['électricien conciergerie nantes', 11, 57, 'Nouvelle'], ['atelier martin nantes', 1, 14, '']],
    ville3: [241, 19, 1640],
    clics: [['ph-globe', 'Ton site internet', 7], ['ph-instagram-logo', 'Ton Instagram', 4]],
    conseil: 'Un hôte qui va voir ton site hésite encore. Montre-lui des chantiers terminés, tes délais et tes prix.',
  },
}

const SOURCES = {
  g: ['ph-magnifying-glass', 'Google', 'Ils ont fait une recherche'],
  a: ['ph-storefront', 'Annuaire Guidhôte', 'Ils cherchaient un pro sur le site'],
  i: ['ph-instagram-logo', 'Instagram', 'Ils ont vu ton profil'],
  d: ['ph-link-simple', 'Lien direct', 'Le lien que tu as envoyé'],
  r: ['ph-robot', 'Assistant IA', 'ChatGPT ou un autre a donné ton lien'],
}

const somme = l => l.reduce((a, b) => a + b, 0)
// Des chiffres fictifs, mais qui tombent juste : le lecteur peut additionner
for (const [k, d] of Object.entries(DATA)) {
  const ok = somme(d.semaines) === d.visiteurs && somme(d.sources.map(s => s[1])) === d.visiteurs && somme(d.ecrans.map(s => s[1])) === d.visiteurs
    && somme(d.lieux.map(s => s[1])) <= d.visiteurs && d.ville3[1] <= d.sources.find(s => s[0] === 'a')[1] && somme(d.recherches.map(r => r[2])) <= d.google
  if (!ok) throw new Error(`stats-demo : les chiffres de « ${k} » ne tombent pas juste`)
}

const nf = n => String(n).replace(/\B(?=(\d{3})+$)/g, '\u202f')
const pl = (n, mot) => `${nf(n)} ${mot}${n > 1 ? 's' : ''}`
const DATES = ['Il y a 3 semaines', 'Il y a 2 semaines', 'La semaine dernière', 'Cette semaine']

const semaines = (l, mot) => `<div class="sd-wk" role="img" aria-label="${l.map((n, i) => `${DATES[i]} : ${pl(n, mot)}`).join(', ')}">${l.map((n, i) => `<div><b>${n}</b><i style="height:${n ? Math.round(n / Math.max(...l) * 60) : 0}%"></i><span>${DATES[i]}</span></div>`).join('')}</div>`
const barres = l => `<ul class="sd-b">${l.map(([t, n]) => `<li><span>${t}</span><strong>${n}</strong><i><u style="width:${Math.round(n / l[0][1] * 100)}%"></u></i></li>`).join('')}</ul>`
const rangs = l => `<ul class="sd-r">${l.map(([ic, t, s, v]) => `<li><span class="sd-i"><i class="ph ${ic}"></i></span><span>${t}${s ? `<small>${s}</small>` : ''}</span><strong>${v}</strong></li>`).join('')}</ul>`

export const STATS_DEMO_CSS = `.sd{max-width:1240px;margin:0 auto;padding:0 clamp(16px,5vw,40px);font-family:'Outfit','Outfit Fallback',system-ui,sans-serif;color:#0F1A0D;box-sizing:border-box}
.sd-head{text-align:center;max-width:760px;margin:0 auto 32px}
.sd-lbl{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:600;padding:6px 14px;border-radius:999px;background:#FFF4D2;color:#6B4E00;margin-bottom:14px}
.sd-head .sd-h2{font-family:'Fraunces','Fraunces Fallback',serif;font-size:clamp(1.6rem,3.2vw,2.3rem);font-weight:400;line-height:1.2;margin:0 0 12px;color:#0F1A0D;text-wrap:balance}
.sd-h2 em{font-style:italic;color:#004C3F}
.sd-head .sd-sub{font-size:16px;color:#3D5038;line-height:1.7;margin:0;text-wrap:pretty}
.sd-app{text-align:left;color:#0F1A0D;font-size:15px;line-height:1.4;border-radius:22px;overflow:hidden;background:radial-gradient(90% 420px at 100% 0,rgba(255,213,107,.2),transparent 60%),linear-gradient(155deg,#0A5A4A,#004C3F 45%,#00332A);box-shadow:0 22px 60px rgba(0,30,20,.14)}
.sd-app *{box-sizing:border-box}
.sd-top{padding:28px 28px 0}
.sd-app .sd-t1{font-family:'Fraunces','Fraunces Fallback',serif;font-weight:400;font-size:29px;line-height:1.2;letter-spacing:-.01em;color:#fff;margin:0;text-wrap:balance}
.sd-app .sd-su{color:rgba(255,255,255,.82);font-size:15px;line-height:1.5;margin:6px 0 0;max-width:none}
.sd-ch{position:relative;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));column-gap:12px;margin-top:24px;padding:0 28px}
.sd-ch input{position:absolute;opacity:0;width:1px;height:1px;margin:0;pointer-events:none}
.sd-e{grid-row:1;position:relative;cursor:pointer;text-align:center;padding:20px 10px 24px;margin:0;border-radius:20px 20px 0 0;font-size:15px;font-weight:400;line-height:1.3;color:rgba(255,255,255,.88);display:flex;flex-direction:column;align-items:center;transition:background .15s}
.sd-e:nth-of-type(1){grid-column:1}.sd-e:nth-of-type(2){grid-column:2}.sd-e:nth-of-type(3){grid-column:3}.sd-e:nth-of-type(4){grid-column:4}
.sd-e:hover{background:rgba(255,255,255,.07)}
.sd-ro{width:46px;height:46px;border-radius:50%;margin-bottom:12px;display:grid;place-items:center;background:rgba(0,38,31,.5);color:#FFD56B;font-size:21px;position:relative;z-index:1}
.sd-e:not(:nth-of-type(1))::before{content:"";position:absolute;top:43px;left:calc(-50% + 24px);width:calc(100% - 60px);border-top:2px dotted rgba(255,255,255,.45)}
.sd-n{display:block;font-family:'Fraunces','Fraunces Fallback',serif;font-weight:300;font-size:46px;line-height:1.1;letter-spacing:-.02em;color:#fff;margin-top:auto;padding-top:6px;white-space:nowrap}
.sd-app .sd-n small{display:block;font-family:'Outfit','Outfit Fallback',sans-serif;font-weight:400;font-size:13.5px;line-height:1.35;letter-spacing:0;color:rgba(255,255,255,.78)}
.sd-ca{display:none}
.sd-ch input:checked+.sd-e{background:#fff;color:#0F1A0D;font-weight:600;cursor:default}
.sd-ch input:checked+.sd-e .sd-ro{background:#004C3F}.sd-ch input:checked+.sd-e .sd-n{color:#004C3F}.sd-app .sd-ch input:checked+.sd-e .sd-n small{color:#5A6B57}
.sd-ch input:checked+.sd-e::before{width:calc(50% - 6px)}
.sd-ch input:checked+.sd-e+.sd-pan+input+.sd-e::before{left:-6px;width:calc(50% - 30px)}
.sd-ch input:focus-visible+.sd-e{outline:2px solid #FFD56B;outline-offset:-4px}
.sd-pan{display:none;grid-row:2;grid-column:1/-1;margin:0 -28px;background:#fff;padding:30px 28px;min-width:0;grid-template-columns:repeat(2,minmax(0,1fr));gap:34px 48px}
.sd-ch input:checked+.sd-e+.sd-pan{display:grid}
.sd-pan>div{min-width:0}
.sd-app .sd-h{font-family:'Fraunces','Fraunces Fallback',serif;font-weight:400;font-size:20px;line-height:1.25;margin:0;color:#0F1A0D}
.sd-app .sd-p{margin:8px 0 0;font-size:15px;line-height:1.55;color:#3D5038;max-width:none;text-wrap:pretty}
.sd-app ul{list-style:none;margin:8px 0 0;padding:0}.sd-app li{margin:0}
.sd-app small{display:block;font-size:13px;color:#5A6B57}
.sd-wk{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;height:210px;margin-top:10px}
.sd-wk>div{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;min-width:0}
.sd-wk b{font-family:'Fraunces','Fraunces Fallback',serif;font-weight:400;font-size:21px;line-height:1.3}
.sd-wk i{display:block;width:100%;max-width:46px;background:#2E7A66;border-radius:6px 6px 0 0}.sd-wk>div:not(:last-child) i{opacity:.55}
.sd-wk span{width:calc(100% + 14px);border-top:1px solid #DDE5DE;padding:8px 4px 0;height:46px;flex-shrink:0;text-align:center;font-size:13px;line-height:1.3;color:#5A6B57;text-wrap:balance}
.sd-r li,.sd-g li{display:grid;grid-template-columns:40px minmax(0,1fr) auto;gap:14px;align-items:center;padding:10px 0;font-size:15.5px;line-height:1.3}
.sd-r li+li,.sd-g li+li{border-top:1px solid #E9EEE8}
.sd-r strong,.sd-b strong{font-weight:600;white-space:nowrap}
.sd-i{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:#F1F4EF;color:#004C3F;font-size:18px}
.sd-b li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:5px 12px;padding:9px 0}
.sd-b i{grid-column:1/-1;height:8px;border-radius:4px;background:#F1F4EF;overflow:hidden}.sd-b u{display:block;height:100%;border-radius:4px;background:#2E7A66}
.sd-g li{grid-template-columns:52px minmax(0,1fr) auto;font-size:15px;overflow-wrap:anywhere}
.sd-g em{font-style:normal;font-size:13px;color:#5A6B57;white-space:nowrap}
.sd-pl{height:36px;border-radius:12px;display:grid;place-items:center;font-family:'Fraunces','Fraunces Fallback',serif;font-size:17px;background:#F1F4EF;color:#3D5038}.sd-pl.t{background:#004C3F;color:#fff}
.sd-3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:16px}
.sd-3 div{background:#F4F7F3;border-radius:16px;padding:13px 14px;font-size:13.5px;line-height:1.35;color:#3D5038}
.sd-3 b{display:block;font-family:'Fraunces','Fraunces Fallback',serif;font-weight:300;font-size:29px;line-height:1.15;color:#0F1A0D;white-space:nowrap}
.sd-foot{display:flex;flex-wrap:wrap;gap:10px 22px;align-items:center;justify-content:center;margin-top:22px;font-size:14.5px;color:#3D5038;text-align:center}
.sd-foot span{display:inline-flex;align-items:center;gap:7px}.sd-foot i{color:#2E7A66;font-size:16px}
.sd-cta{text-align:center;margin-top:24px}
.sd-cta a{display:inline-flex;align-items:center;gap:8px;background:#004C3F;color:#fff;font-weight:600;font-size:15.5px;min-height:50px;padding:0 24px;border-radius:12px;text-decoration:none}
@media (max-width:860px){.sd-top{padding:22px 18px 0}.sd-app .sd-t1{font-size:25px}
.sd-ch{display:flex;flex-direction:column;gap:8px;margin-top:18px;padding:0 12px 14px}
.sd-e{display:grid;grid-template-columns:42px minmax(0,1fr) auto 14px;gap:12px;text-align:left;background:rgba(0,38,31,.42);border-radius:18px;padding:12px 14px;min-height:68px}.sd-e:hover{background:rgba(0,38,31,.6)}
.sd-ch input:checked+.sd-e{border-radius:18px 18px 0 0}.sd-ch .sd-e::before{display:none!important}
.sd-ro{width:42px;height:42px;margin:0}.sd-n{font-size:28px;line-height:1.05;margin:0;padding:0;text-align:right}.sd-app .sd-n small{font-size:12.5px}
.sd-ca{display:block;font-size:14px}.sd-ch input:checked+.sd-e .sd-ca{transform:rotate(180deg);color:#5A6B57}
.sd-pan{margin:-8px 0 0;padding:8px 16px 22px;border-radius:0 0 18px 18px;grid-template-columns:minmax(0,1fr);gap:30px}
.sd-wk{height:192px;gap:10px}.sd-wk span{width:calc(100% + 10px);font-size:12.5px}
.sd-3{gap:6px}.sd-3 div{padding:12px 10px}.sd-3 b{font-size:23px}.sd-foot{flex-direction:column;align-items:flex-start;width:fit-content;margin-left:auto;margin-right:auto;text-align:left}}
@media (max-width:380px){.sd-e{gap:9px;padding:12px 10px}.sd-n{font-size:25px}.sd-r li{grid-template-columns:minmax(0,1fr) auto}.sd-r .sd-i{display:none}.sd-g li{grid-template-columns:44px minmax(0,1fr) auto;gap:10px}.sd-3 b{font-size:20px}.sd-3 div{font-size:12.5px;padding:10px 8px}}
@media (prefers-reduced-motion:reduce){.sd-e{transition:none}}`

/** L'écran seul, cliquable (à mettre dans un conteneur de la page). */
export function statsDemoEcran(metier) {
  const d = DATA[metier]
  const etapes = [
    ['ph-magnifying-glass', 'Un hôte te voit sur\u00a0Google', nf(d.google), 'fois', `<div><p class="sd-h">Ta place selon ce qu’il écrit</p><ul class="sd-g">${d.recherches.map(([q, p, vu, note]) => `<li><span class="sd-pl${p <= 10 ? ' t' : ''}">${p === 1 ? '1er' : p + 'e'}</span><span>${q}${note ? `<small>${note}</small>` : ''}</span><em>vu ${vu} fois</em></li>`).join('')}</ul></div>
          <div><p class="sd-h">La page ${d.page}</p><p class="sd-p">Ta fiche y est présentée. Plus cette page monte sur Google, plus on te voit.</p><div class="sd-3"><div><b>${nf(d.ville3[0])}</b>personnes sur la page</div><div><b>${d.ville3[1]}</b>ont ouvert ta fiche</div><div><b>${nf(d.ville3[2])}</b>fois vue sur Google</div></div></div>`],
    ['ph-identification-card', 'Il ouvre ta\u00a0fiche', d.visiteurs, 'personnes', `<div><p class="sd-h">Combien, semaine après semaine</p>${semaines(d.semaines, 'personne')}<p class="sd-p">Soit ${d.plus} de plus qu’avant. Chacun te lit ${d.lecture.replace(/ /g, '\u00a0')} en moyenne.</p></div>
          <div><p class="sd-h">Comment ils t’ont trouvé</p>${rangs(d.sources.map(([k, n]) => [...SOURCES[k], pl(n, 'personne')]))}</div>
          <div><p class="sd-h">Où ils se trouvent</p>${barres(d.lieux)}</div>
          <div><p class="sd-h">Sur quel écran</p>${barres(d.ecrans)}</div>`],
    [d.icone, `Il va sur ton ${d.mot} ou\u00a0Instagram`, somme(d.clics.map(c => c[2])), 'clics', `<div><p class="sd-h">Où ils ont cliqué</p>${rangs(d.clics.map(([ic, t, n]) => [ic, t, '', pl(n, 'clic')]))}</div>
          <div><p class="sd-h">À quoi ça sert</p><p class="sd-p">${d.conseil}</p></div>`],
    ['ph-chat-text', 'Il t’écrit', somme(d.demandes), 'demandes', `<div><p class="sd-h">Tes demandes, semaine après semaine</p>${semaines(d.demandes, 'demande')}<p class="sd-p">Soit ${d.demandesPlus} de plus qu’avant.</p></div>
          <div><p class="sd-h">Ce qui fait la différence</p><p class="sd-p">Un hôte écrit souvent à plusieurs pros. Réponds dans la journée, même pour dire que tu rappelles demain.</p></div>`],
  ]
  return `<div class="sd-app" role="group" aria-label="Exemple de l’écran Mes statistiques, chiffres fictifs">
      <div class="sd-top"><p class="sd-t1">Comment un hôte arrive jusqu’à toi</p><p class="sd-su">Ces 4 dernières semaines. Touche une étape pour en savoir plus.</p></div>
      <div class="sd-ch">${etapes.map(([ic, t, n, u, det], k) => `
        <input type="radio" name="sd-etape" id="sd-etape-${k}"${k === 1 ? ' checked' : ''}><label class="sd-e" for="sd-etape-${k}"><span class="sd-ro"><i class="ph ${ic}"></i></span><span>${t}</span><span class="sd-n">${n}<small>${u}</small></span><span class="sd-ca"><i class="ph-bold ph-caret-down"></i></span></label><div class="sd-pan">
          ${det}
        </div>`).join('')}
      </div>
    </div>`
}

const PIED = `<div class="sd-foot">
    <span><i class="ph-bold ph-envelope-simple"></i>Un bilan par e-mail chaque mois</span>
    <span><i class="ph-bold ph-calendar-blank"></i>Sur 4 semaines, 3 mois ou 12 mois</span>
    <span><i class="ph-bold ph-file-pdf"></i>À enregistrer en PDF</span>
  </div>`

/** Bloc HTML (CSS inclus) de l'exemple de statistiques. metier : 'photographe' | 'menage' | 'depannage' */
export function statsDemoHtml(metier, { cta = null } = {}) {
  const d = DATA[metier]
  return `<style>${STATS_DEMO_CSS}</style>
<div class="sd">
  <div class="sd-head">
    <span class="sd-lbl"><i class="ph-bold ph-eye"></i>Exemple, chiffres fictifs</span>
    <h2 class="sd-h2">Tes statistiques, <em>comme dans ton espace</em></h2>
    <p class="sd-sub">Tu suis le chemin de l’hôte, de Google jusqu’à son message. Exemple pour ${d.qui === 'équipe de ménage' ? 'une' : 'un'} ${d.qui} à ${d.ville}. Les vrais chiffres du site sont publics : <a href="/chiffres" style="color:#004C3F;font-weight:600">la visibilité en chiffres</a>.</p>
  </div>
  ${statsDemoEcran(metier)}
  ${PIED}${cta ? `
  <div class="sd-cta"><a href="${cta.href}"><i class="ph-bold ph-arrow-right"></i>${cta.label}</a></div>` : ''}
</div>`
}

/** Pour une page qui a déjà son titre de section : l'écran et son pied. */
export const statsDemoBloc = metier => `<style>${STATS_DEMO_CSS}</style>
    ${statsDemoEcran(metier)}
    ${PIED}`
