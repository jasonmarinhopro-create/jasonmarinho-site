#!/usr/bin/env node
// Page /trouver-un-pro : la demande inversée (12/10/2026, idée de Jason),
// refaite le 18/10/2026 (choix de Jason : parcours pas à pas « A » + billet « B »,
// noms et photos des pros avant l'envoi, suivi de la demande).
// - Une question par étape, réponses à toucher, retour possible (bouton du téléphone compris)
// - Dès la ville : les pros qui recevront la demande (GET app /api/demandes/apercu,
//   même règle que l'envoi), ou la vérité s'il n'y en a pas encore
// - Sur ordinateur, à droite : la demande telle que le pro la lira (billet) + destinataires
// - Fin : à qui c'est parti, ce qui se passe ensuite, « Suivre ma demande » (page /ma-demande)
// - Brouillon gardé dans le navigateur (jm-demande-v2), rien n'est envoyé avant le bouton
// Envoi : POST https://app.guidhote.fr/api/demandes (lib/demandes/*), champs inchangés.
// Écrit aussi /ma-demande (suivi, noindex, GET/POST /api/demandes/suivi).
// Usage : node scripts/build-trouver-un-pro.mjs (aussi lancé au build du site).

import { CLIENTELES } from './lib/pro-clienteles.mjs'
import fs from 'node:fs'
import { SPECIALITES_DEPANNAGE } from './lib/metiers.mjs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function loadCities() {
  const src = fs.readFileSync(path.join(ROOT, 'footer.js'), 'utf8')
  const start = src.indexOf('var CITIES = [')
  if (start === -1) return []
  const open = src.indexOf('[', start)
  const end = src.indexOf('];', open)
  try { return new Function('return ' + src.slice(open, end + 1))() } catch { return [] }
}

// Mêmes valeurs que jason-app/lib/demandes/rules.ts (LOGEMENTS, QUAND, FREQUENCES, PRESTATIONS_PHOTO) : test de synchro
const LOGEMENTS = ['Studio ou T1', 'T2 ou T3', 'T4 et plus', 'Maison', 'Plusieurs logements']
// Hôtels, conciergeries, gîtes (24/10/2026) : taille selon le type d'hébergement (mêmes listes que lib/demandes/rules.ts, test)
const TAILLES_HOTEL = ['Moins de 15 chambres', '15 à 50 chambres', 'Plus de 50 chambres']
const TAILLES_CONCIERGERIE = ['2 à 5 logements', '6 à 20 logements', 'Plus de 20 logements']
const QUAND = ['Au plus vite', 'Dans le mois', 'Dans 1 à 3 mois', 'Je me renseigne']
const FREQUENCES = ['Des ménages réguliers entre deux voyageurs', 'Un ménage ponctuel (remise en état, fin de saison)']
const PRESTATIONS_PHOTO = ['Des photos', 'Une vidéo', 'Des photos et une vidéo', 'Des photos avec vues au drone', 'Une vidéo avec vues au drone']
// Dépannage (31/10/2026) : spécialités du registre et délai (BESOINS_DEPANNAGE, QUAND_DEPANNAGE de rules.ts)
const BESOINS_DEPANNAGE = SPECIALITES_DEPANNAGE.map(s => s.label)
const QUAND_DEPANNAGE = ['En urgence', 'Dans la semaine', 'Dans le mois', 'Je me renseigne']

const cities = loadCities().map(c => c.name).filter(Boolean).sort((a, b) => a.localeCompare(b, 'fr'))
const POPULAIRES = ['Paris', 'Lyon', 'Bordeaux', 'Nice', 'Marseille', 'Annecy'].filter(c => cities.includes(c))

const HEAD = (title, desc, canonical, robots) => `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="${robots}">
${canonical ? `<link rel="canonical" href="${canonical}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="https://guidhote.fr/couverture-jason.webp">` : ''}
<link rel="shortcut icon" href="/favicon.ico">
<link rel="icon" href="/favicon.ico?v=2026-06" sizes="any">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=2026-06">
<link rel="manifest" href="/manifest.json?v=2026-06">
<meta name="theme-color" content="#004C3F">
<link rel="stylesheet" href="/fonts/site-fonts.css?v=0e0c369807">
<link rel="stylesheet" type="text/css" href="/fonts/phosphor-bold-subset.css?v=29999e9550">`

// Styles communs aux deux pages (demande et suivi)
const BASE_CSS = `:root{--g:#004C3F;--gd:#003329;--y:#FFD56B;--cr:#F7F5F0;--w:#FDFCF9;--td:#0F1A0D;--tm:#3D5038;--tl:#6E7F6B;--bd:rgba(0,76,63,.11);--gs:#EEF4F1;--amb:#FBF1DE;--ambt:#6B4300}
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
html{-webkit-text-size-adjust:100%}
body{font-family:'Outfit','Outfit Fallback',sans-serif;background:var(--cr);color:var(--td);padding-top:64px}
body::before{content:'';position:fixed;top:0;left:0;right:0;height:64px;background:var(--gd);z-index:100}
button{font-family:inherit}
.hero{background:linear-gradient(160deg,#001a11 0%,var(--gd) 55%,#00463a 100%);color:#fff;padding:clamp(28px,5vw,56px) 0 clamp(84px,10vw,110px)}
.s-in{max-width:1160px;margin:0 auto;padding:0 clamp(16px,5vw,40px)}
.brd{font-size:13px;color:rgba(255,255,255,.45);margin-bottom:14px}.brd a{color:rgba(255,255,255,.6);text-decoration:none}
.lbl{display:inline-block;font-size:11px;font-weight:600;letter-spacing:1.5px;text-transform:uppercase;color:rgba(255,213,107,.85);margin-bottom:10px}
h1{font-family:'Fraunces','Fraunces Fallback',serif;font-size:clamp(28px,4.2vw,46px);font-weight:400;line-height:1.1;letter-spacing:-.5px;max-width:780px;text-wrap:balance}
h1 em{color:var(--y);font-style:italic;font-weight:300}
.lead{font-size:16px;color:rgba(255,255,255,.75);line-height:1.65;max-width:620px;margin-top:12px}
.promises{display:flex;flex-wrap:wrap;gap:8px;margin-top:20px}
.promises span{display:inline-flex;align-items:center;gap:7px;font-size:13.5px;color:rgba(255,255,255,.88);background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.13);border-radius:999px;padding:7px 13px}
.promises i{color:var(--y)}
.pc{display:flex;gap:11px;align-items:center;background:#fff;border:1px solid var(--bd);border-radius:14px;padding:9px 11px;text-decoration:none;color:inherit;min-width:0}
.pc:hover{border-color:rgba(0,76,63,.35)}
.pc .av{width:46px;height:46px;border-radius:12px;flex-shrink:0;background:#EEEAE1 center/cover no-repeat;display:grid;place-items:center;font-family:'Fraunces','Fraunces Fallback',serif;font-size:17px;color:var(--g)}
.pc .tx{min-width:0;flex:1}
.pc b{display:block;font-size:14.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pc small{display:block;font-size:12.5px;color:var(--tl);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pc .fit{flex-shrink:0;font-size:11px;font-weight:700;border-radius:999px;padding:3px 8px;background:var(--gs);color:var(--g)}
.pc .fit.part{background:var(--amb);color:var(--ambt)}
.pc .go{flex-shrink:0;color:var(--g);font-size:15px}
.note{border-radius:14px;padding:13px 15px;font-size:14px;line-height:1.55}
.note.ok{background:var(--gs);color:var(--gd)}
.note.wait{background:var(--amb);color:var(--ambt)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:50px;padding:0 22px;border:none;border-radius:13px;background:var(--y);color:var(--gd);font-weight:700;font-size:16px;cursor:pointer;text-decoration:none}
.btn:hover{background:#ffe08f}.btn:disabled{opacity:.55;cursor:default}
.btn:focus-visible,.opt:focus-visible,.chip:focus-visible,.ghost:focus-visible{outline:3px solid rgba(255,213,107,.9);outline-offset:2px}
.ghost{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:50px;padding:0 16px;border:1.5px solid var(--bd);border-radius:13px;background:#fff;color:var(--g);font-weight:600;font-size:15px;cursor:pointer;text-decoration:none}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}`

const html = `${HEAD('Trouver un photographe, vidéaste ou ménage Airbnb', 'Décris ton besoin en 1 minute et vois les photographes, équipes de ménage ou pros du dépannage de ta zone. Gratuit, sans commission, contact jamais vendu.', 'https://guidhote.fr/trouver-un-pro', 'index, follow')}
<style>
${BASE_CSS}
.wrap{max-width:1160px;margin:-70px auto 60px;padding:0 clamp(16px,5vw,40px);display:grid;gap:20px;position:relative}
@media(min-width:980px){.wrap{grid-template-columns:minmax(0,1fr) 360px;align-items:start}}
.flow{background:#fff;border:1px solid var(--bd);border-radius:20px;box-shadow:0 18px 50px rgba(0,30,20,.10);display:flex;flex-direction:column;min-height:560px;overflow:clip}
.fh[hidden]{display:none}
.fh{padding:18px clamp(18px,3vw,30px) 0;display:grid;gap:10px}
.fh-top{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:12.5px;color:var(--tl)}
.fh-top b{color:var(--g);font-weight:600;letter-spacing:.3px}
.bar{height:5px;border-radius:5px;background:#EFEBE2;overflow:hidden}
.bar span{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--g),#2F7D52);border-radius:5px;transition:width .3s}
.fb{flex:1;padding:22px clamp(18px,3vw,30px) 8px;display:flex;flex-direction:column;gap:16px;animation:in .22s ease}
@keyframes in{from{opacity:.0;transform:translateY(6px)}to{opacity:1;transform:none}}
.q{font-family:'Fraunces','Fraunces Fallback',serif;font-size:clamp(24px,3vw,30px);font-weight:400;line-height:1.15;text-wrap:balance}
.sub{font-size:15px;color:var(--tm);line-height:1.6;margin-top:-8px;max-width:60ch}
.opts{display:grid;gap:10px}
@media(min-width:640px){.opts.two{grid-template-columns:1fr 1fr}}
.opt{display:flex;align-items:center;gap:13px;width:100%;min-height:62px;padding:12px 15px;border:1.5px solid var(--bd);border-radius:15px;background:#fff;text-align:left;cursor:pointer;color:var(--td);transition:border-color .15s,background .15s,transform .1s}
.opt:hover{border-color:rgba(0,76,63,.4)}
.opt:active{transform:scale(.99)}
.opt.on{border-color:var(--g);background:var(--gs);box-shadow:inset 0 0 0 1px var(--g)}
.opt .ic{width:40px;height:40px;border-radius:12px;background:var(--gs);color:var(--g);display:grid;place-items:center;font-size:20px;flex-shrink:0}
.opt.on .ic{background:var(--g);color:var(--y)}
.opt .t{display:block;font-weight:600;font-size:15.5px;line-height:1.3}
.opt .d{display:block;font-size:13px;color:var(--tl);line-height:1.45;margin-top:2px}
.opt .ck{margin-left:auto;width:22px;height:22px;border-radius:50%;border:1.5px solid var(--bd);flex-shrink:0;display:grid;place-items:center;font-size:12px;color:transparent}
.opt.on .ck{background:var(--g);border-color:var(--g);color:#fff}
.big{display:grid;gap:12px}
@media(min-width:640px){.big{grid-template-columns:repeat(3,1fr)}}
.bigc{display:flex;flex-direction:column;border:1.5px solid var(--bd);border-radius:18px;overflow:hidden;background:#fff;cursor:pointer;text-align:left;padding:0;color:var(--td);transition:border-color .15s,transform .1s}
.bigc:hover{border-color:rgba(0,76,63,.4)}
.bigc.on{border-color:var(--g);box-shadow:inset 0 0 0 1px var(--g)}
.bigc .im{aspect-ratio:16/9;background:#EEEAE1 center/cover no-repeat;position:relative}
.bigc .im span{position:absolute;left:12px;bottom:12px;display:inline-flex;align-items:center;gap:6px;background:rgba(0,51,41,.88);color:#fff;font-size:12px;font-weight:600;border-radius:999px;padding:5px 10px}
.bigc .im span i{color:var(--y)}
.bigc .bd{padding:14px 16px 16px;display:grid;gap:6px}
.bigc .t{font-family:'Fraunces','Fraunces Fallback',serif;font-size:21px;line-height:1.2}
.bigc ul{list-style:none;display:grid;gap:4px;font-size:13.5px;color:var(--tm)}
.bigc li{display:flex;gap:7px}.bigc li i{color:#2F7D52;margin-top:2px}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.chip{border:1.5px solid var(--bd);background:#fff;border-radius:999px;padding:9px 14px;font-size:14px;font-weight:500;color:var(--td);cursor:pointer;display:inline-flex;align-items:center;gap:6px}
.chip:hover{border-color:rgba(0,76,63,.4)}
.chip.on{background:var(--g);border-color:var(--g);color:#fff}
.chip i{font-size:15px}
.sec{display:grid;gap:9px}
.sec>label,.sec>.lab{font-size:13.5px;font-weight:600;color:var(--tm)}
.sec>label small,.sec>.lab small{font-weight:400;color:var(--tl)}
.in{width:100%;min-height:52px;padding:12px 15px;border:1.5px solid var(--bd);border-radius:13px;background:#fff;font-family:inherit;font-size:16px;color:var(--td)}
.in:focus{outline:none;border-color:var(--g);box-shadow:0 0 0 4px rgba(255,213,107,.35)}
textarea.in{min-height:96px;resize:vertical;line-height:1.5}
.cityin{position:relative}
.cityin i{position:absolute;left:15px;top:50%;transform:translateY(-50%);color:var(--g);font-size:18px;pointer-events:none}
.cityin .in{padding-left:44px;font-size:17px}
.zone{display:grid;gap:10px}
.zone h3{font-size:13px;font-weight:600;letter-spacing:.4px;text-transform:uppercase;color:var(--tl)}
.pros{display:grid;gap:8px}
@media(min-width:640px){.pros.wide{grid-template-columns:1fr 1fr}}
.skel{height:66px;border-radius:14px;background:linear-gradient(90deg,#F2EFE8,#F8F6F1,#F2EFE8);background-size:200% 100%;animation:sk 1.2s infinite}
@keyframes sk{to{background-position:-200% 0}}
/* Autres villes, même demande (29/10/2026) : lien discret, puis encadré */
.mv-link{display:inline-flex;align-items:center;gap:6px;align-self:flex-start;background:none;border:0;padding:4px 0;font:inherit;font-size:14px;font-weight:500;color:var(--g);cursor:pointer;text-decoration:underline;text-decoration-color:rgba(0,76,63,.3);text-underline-offset:4px}
.mv-link:hover{text-decoration-color:var(--g)}
.mv-box{border:1.5px solid var(--bd);border-radius:16px;padding:14px 16px;background:#FBFAF6;display:flex;flex-direction:column;gap:10px;min-width:0}
.mv-h{display:flex;justify-content:space-between;align-items:baseline;gap:10px;font-size:13px;font-weight:600;color:var(--tm)}
.mv-h span{font-weight:500;color:var(--tl);font-variant-numeric:tabular-nums}
.mv-row{display:flex;gap:8px;min-width:0}
.mv-row .in{flex:1;min-width:0;width:0}
.mv-add{border:0;border-radius:12px;padding:0 16px;font:inherit;font-weight:600;font-size:14px;background:var(--g);color:#fff;cursor:pointer}
.mv-add:disabled{opacity:.45;cursor:default}
.mv-chips{display:flex;flex-wrap:wrap;gap:8px}
.mv-chip{display:inline-flex;align-items:center;gap:7px;background:#fff;border:1.5px solid var(--g);color:var(--g);border-radius:999px;padding:6px 7px 6px 12px;font-size:14px;font-weight:600}
.mv-chip button{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;border:0;background:rgba(0,76,63,.08);color:var(--g);cursor:pointer;font-size:12px}
.mv-note{font-size:12.5px;line-height:1.5;color:var(--tl)}
.mv-msg{font-size:12.5px;color:#9A3412}
.mv-res{display:flex;flex-direction:column;gap:8px}
.mv-res a,.mv-res div{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 14px;border-radius:12px;background:rgba(0,76,63,.06);color:var(--td);font-size:14.5px;text-decoration:none}
.mv-res b{font-weight:600}
.mv-pill{font-size:12px;font-weight:600;border-radius:999px;padding:3px 10px;white-space:nowrap;background:var(--g);color:#fff}
.mv-pill.wait{background:#FFF4D6;color:#8A5A00}
.tip{display:flex;gap:11px;align-items:flex-start;background:#FBFAF6;border:1px dashed rgba(0,76,63,.18);border-radius:14px;padding:12px 14px;font-size:13.5px;line-height:1.55;color:var(--tm);margin-top:auto}
.tip i{color:#B98900;font-size:19px;flex-shrink:0;margin-top:1px}
.tip a{color:var(--g);font-weight:600}
.resume{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;background:var(--gs);border-radius:14px;padding:12px 14px;font-size:14px}
.resume .r-b{display:flex;gap:8px}
.resume button{border:none;background:none;color:var(--g);font-weight:700;cursor:pointer;font-size:14px;padding:6px 4px}
.ff{position:sticky;bottom:0;background:linear-gradient(180deg,rgba(255,255,255,.85),#fff 30%);padding:12px clamp(18px,3vw,30px) calc(14px + env(safe-area-inset-bottom,0px));display:flex;gap:10px;align-items:center;border-top:1px solid #F1EEE6;z-index:5}
.ff .btn{flex:1}
.ff .skip{border:none;background:none;color:var(--tl);font-size:14px;cursor:pointer;padding:10px 6px;text-decoration:underline;text-underline-offset:3px}
.err{display:none;padding:12px 14px;background:rgba(200,38,38,.07);border:1px solid rgba(200,38,38,.2);border-radius:12px;color:#a01818;font-size:14px}
.err.show{display:block}
.consent{display:flex;gap:11px;align-items:flex-start;font-size:14px;color:var(--tm);line-height:1.55;cursor:pointer}
.consent input{margin-top:3px;width:19px;height:19px;flex-shrink:0;accent-color:var(--g)}
details.more{font-size:13px;color:var(--tl);line-height:1.6}
details.more summary{cursor:pointer;color:var(--g);font-weight:600;width:max-content}
details.more a{color:var(--g)}
.hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}
/* Billet : la demande telle que le pro la lira */
.side{display:grid;gap:16px}
@media(min-width:980px){.side{position:sticky;top:84px}}
.ticket{background:#fff;border:1px solid var(--bd);border-radius:18px;overflow:hidden;box-shadow:0 10px 30px rgba(0,30,20,.06)}
.ticket .th{background:var(--gd);color:#fff;padding:12px 16px;display:flex;justify-content:space-between;align-items:center;font-size:12.5px;gap:10px}
.ticket .th b{font-weight:600;letter-spacing:.3px}
.ticket .th span{color:var(--y);font-size:12px}
.ticket .tb{padding:14px 16px 16px;display:grid;gap:10px}
.ticket .tt{font-family:'Fraunces','Fraunces Fallback',serif;font-size:21px;line-height:1.2}
.ticket .tt.empty{color:#B9B2A2}
.rows{display:grid;gap:7px;font-size:14px}
.rows div{display:flex;justify-content:space-between;gap:12px;border-bottom:1px dashed #EFEBE2;padding-bottom:6px}
.rows div:last-child{border-bottom:0}
.rows span:first-child{color:var(--tl)}
.rows span:last-child{font-weight:600;text-align:right}
.rows .no{color:#C0B9AA;font-weight:400}
.ready{display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:600;color:var(--ambt);background:var(--amb);border-radius:10px;padding:8px 10px}
.ready.ok{color:#1e7a45;background:var(--gs)}
.side-card{background:#fff;border:1px solid var(--bd);border-radius:18px;padding:16px;display:grid;gap:10px}
.side-card h3{font-family:'Fraunces','Fraunces Fallback',serif;font-weight:400;font-size:18px}
.side-card ul{list-style:none;display:grid;gap:9px}
.side-card li{display:flex;gap:9px;font-size:13.5px;color:var(--tm);line-height:1.5}
.side-card li i{color:#2F7D52;font-size:17px;flex-shrink:0;margin-top:1px}
.side .muted{font-size:13.5px;color:var(--tl);line-height:1.55}
@media(max-width:979px){.side{display:none}}
/* Fin */
.done{display:grid;gap:18px;padding:26px clamp(18px,3vw,30px) 30px;animation:in .3s ease}
.done .mark{width:62px;height:62px;border-radius:50%;background:var(--g);color:var(--y);display:grid;place-items:center;font-size:30px;animation:pop .45s cubic-bezier(.2,1.4,.4,1)}
@keyframes pop{from{transform:scale(.4);opacity:0}to{transform:scale(1);opacity:1}}
.nopro{border:1px solid var(--bd);border-radius:18px;background:linear-gradient(180deg,#FBF7EC,#fff 70%);padding:18px;display:grid;gap:14px}
.np-top{display:flex;gap:13px;align-items:center}
.np-ic{width:46px;height:46px;border-radius:14px;background:#FFF1C9;color:#8A5A12;display:grid;place-items:center;font-size:22px;flex-shrink:0}
.np-k{font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#8A5A12}
.np-t{font-family:'Fraunces','Fraunces Fallback',serif;font-size:21px;line-height:1.2;color:var(--td)}
.np-rows{display:grid;gap:10px}
.np-rows div{display:flex;gap:10px;font-size:14px;color:var(--tm);line-height:1.5}
.np-rows i{color:var(--g);font-size:17px;flex-shrink:0;margin-top:2px}
.np-share{font-size:13.5px;color:var(--tm);border-top:1px solid var(--bd);padding-top:12px;line-height:1.5}
.np-share a{color:var(--g);font-weight:600}
.tl{display:grid;gap:0}
.tl div{display:grid;grid-template-columns:28px 1fr;gap:12px;position:relative;padding-bottom:16px}
.tl div:not(:last-child)::before{content:'';position:absolute;left:13px;top:28px;bottom:0;width:2px;background:#E7E2D6}
.tl .dot{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;font-size:14px;background:#fff;border:2px solid var(--g);color:var(--g)}
.tl .dot.on{background:var(--g);color:var(--y)}
.tl b{display:block;font-size:15px}
.tl span{font-size:14px;color:var(--tm);line-height:1.5}
.check{display:grid;gap:8px}
.check label{display:flex;gap:10px;align-items:flex-start;font-size:14.5px;color:var(--tm);cursor:pointer;line-height:1.45}
.check input{width:19px;height:19px;accent-color:var(--g);flex-shrink:0;margin-top:1px}
.acts{display:flex;flex-wrap:wrap;gap:10px}
.h2{font-family:'Fraunces','Fraunces Fallback',serif;font-weight:400;font-size:20px}
@media(min-width:980px){body[data-step=recap] .side .ticket{display:none}}
@media(max-width:640px){.hero{padding-top:22px}.hero .lead{display:none}.promises{margin-top:12px;gap:6px}.promises span{font-size:12.5px;padding:5px 10px}.flow{min-height:auto;border-radius:18px}.wrap{margin-top:-74px}}
</style>
<script defer src="/nav.js"></script>
</head>
<body>
<header class="hero">
  <div class="s-in">
    <div class="brd"><a href="/">Accueil</a> · <span>Trouver un pro</span></div>
    <span class="lbl">Gratuit · sans commission</span>
    <h1>Décris ton besoin, <em>les pros viennent à toi</em></h1>
    <p class="lead">Pour ton logement Airbnb, ton hôtel, ta conciergerie ou ton gîte : un photographe ou un vidéaste, une équipe de ménage, un pro du dépannage. Réponds à quelques questions, tu vois tout de suite qui recevra ta demande.</p>
    <div class="promises"><span><i class="ph-bold ph-users-three"></i>3 pros au plus</span><span><i class="ph-bold ph-lock-simple"></i>Ton contact n’est jamais vendu</span><span><i class="ph-bold ph-arrows-clockwise"></i>Relais au bout de 48 h</span></div>
  </div>
</header>

<main class="wrap">
  <div class="flow" id="flow" aria-live="polite">
    <div class="fh" id="fh"><div class="fh-top"><b id="fh-l">Étape 1</b><span id="fh-r">Environ 1 minute</span></div><div class="bar"><span id="bar"></span></div></div>
    <div class="fb" id="fb"></div>
    <div class="ff" id="ff"></div>
  </div>
  <aside class="side" aria-label="Ta demande">
    <div class="ticket">
      <div class="th"><b>Ce que les pros vont lire</b><span>Nouvelle demande</span></div>
      <div class="tb" id="tk"></div>
    </div>
    <div class="side-card" id="sd"></div>
  </aside>
  <form id="hpf" class="hp" aria-hidden="true"><label>Site<input name="website" id="website" tabindex="-1" autocomplete="off"></label></form>
</main>
<datalist id="villes">${cities.map(c => `<option value="${esc(c)}">`).join('')}</datalist>

<script>
(function(){
  var APP = 'https://app.guidhote.fr';
  var KEY = 'jm-demande-v3';
  var LOGEMENTS = ${JSON.stringify(LOGEMENTS)};
  var TAILLES = { hotel: ${JSON.stringify(TAILLES_HOTEL)}, conciergerie: ${JSON.stringify(TAILLES_CONCIERGERIE)} };
  var ETABS = ${JSON.stringify(CLIENTELES.map(c => ({ k: c.key, l: c.demande, ic: 'ph-' + c.icon })))};
  var QUAND = ${JSON.stringify(QUAND)};
  var FREQUENCES = ${JSON.stringify(FREQUENCES)};
  var PRESTATIONS = ${JSON.stringify(PRESTATIONS_PHOTO)};
  var BESOINS_DEP = ${JSON.stringify(BESOINS_DEPANNAGE)};
  var QUAND_DEP = ${JSON.stringify(QUAND_DEPANNAGE)};
  var POPULAIRES = ${JSON.stringify(POPULAIRES)};
  var t0 = Date.now();
  var fb = document.getElementById('fb'), ff = document.getElementById('ff'), bar = document.getElementById('bar');
  var fhL = document.getElementById('fh-l'), fhR = document.getElementById('fh-r'), fh = document.getElementById('fh');
  var tk = document.getElementById('tk'), sd = document.getElementById('sd');

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]; }); }
  function blank(){ return { metier:'', etablissement:'', ville:'', logement:'', besoin:'', rythme:'', linge:'', quand:'', date:'', budget:'', details:[], message:'', nom:'', email:'', telephone:'', pref:'', consent:false, villes:[], mvOpen:false }; }
  var st = blank(), step = 0, apercu = null, apercuFor = '', apercuSeq = 0, sending = false, done = null;
  function menage(){ return st.metier === 'menage'; }
  function dep(){ return st.metier === 'depannage'; }
  // Dossier de l'annuaire du métier choisi
  function annu(){ return menage() ? 'menage' : dep() ? 'depannage' : 'photographes'; }
  function who(n){ return menage() ? (n > 1 ? 'équipes' : 'équipe') : (n > 1 ? 'pros' : 'pro'); }

  // ── Contenu des étapes ──
  var LOG_IC = { 'Studio ou T1':'ph-door', 'T2 ou T3':'ph-armchair', 'T4 et plus':'ph-bed', 'Maison':'ph-house-line', 'Plusieurs logements':'ph-buildings' };
  var ETAB_D = { lcd:'Un ou plusieurs logements loués à la nuit', hotel:'Chambres, suites, espaces communs', conciergerie:'Les logements que tu gères pour des propriétaires', gite:'Un hébergement de charme, en ville ou à la campagne' };
  var TAILLE_IC = { 'Moins de 15 chambres':'ph-door', '15 à 50 chambres':'ph-buildings', 'Plus de 50 chambres':'ph-buildings', '2 à 5 logements':'ph-key', '6 à 20 logements':'ph-key', 'Plus de 20 logements':'ph-buildings' };
  function tailles(){ return TAILLES[st.etablissement] || LOGEMENTS; }
  function grand(){ return st.etablissement === 'hotel' || st.etablissement === 'conciergerie'; }
  // ── Autres villes, même demande (29/10/2026, conciergerie multi-secteurs) : 5 villes en tout ──
  var VILLES_MAX = 5;
  function vkey(v){ return String(v || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function autres(){ var k = vkey(st.ville); return (st.villes || []).filter(function(v){ return vkey(v) && vkey(v) !== k; }); }
  function villesTxt(){ var a = autres(); return st.ville.trim() + (a.length ? ', ' + a.join(', ') : ''); }
  function mvHtml(){
    if (st.ville.trim().length < 2) return '';
    var a = autres();
    if (!st.mvOpen && !a.length) return '<button type="button" class="mv-link" id="mv-open"><i class="ph-bold ph-plus-circle"></i>' + (grand() ? 'Tu gères des logements dans d’autres villes ? Ajoute-les' : 'Une autre ville ?') + '</button>';
    var full = a.length + 1 >= VILLES_MAX;
    return '<div class="mv-box" id="mv-box"><div class="mv-h">Autres villes, même demande <span>' + (a.length + 1) + ' / ' + VILLES_MAX + ' villes</span></div>' +
      (full ? '<div class="mv-note">Tu as atteint ' + VILLES_MAX + ' villes. Pour plus de villes, écris à contact@guidhote.fr.</div>' :
        '<div class="mv-row"><input class="in" id="mv-in" list="villes" data-suggest="ville" autocomplete="off" enterkeyhint="done" maxlength="80" placeholder="Ajouter une ville" aria-label="Autre ville"><button type="button" class="mv-add" id="mv-add" disabled>Ajouter</button></div><div class="mv-msg" id="mv-msg" hidden></div>') +
      (a.length ? '<div class="mv-chips">' + a.map(function(v, i){ return '<span class="mv-chip"><i class="ph-bold ph-map-pin"></i>' + esc(v) + '<button type="button" data-mv-rm="' + i + '" aria-label="Retirer ' + esc(v) + '"><i class="ph-bold ph-x"></i></button></span>'; }).join('') + '</div>' : '') +
      '<div class="mv-note">Une demande par ville : chacune part ' + (menage() ? 'aux équipes de ménage' : dep() ? 'aux pros du dépannage' : 'aux photographes et vidéastes') + ' de sa zone, 3 au plus. Tu suis les réponses ville par ville.</div></div>';
  }
  function paintMv(){ var w = document.getElementById('mv'); if (!w) return; w.innerHTML = mvHtml(); bindMv(); if (window.jmSuggest) window.jmSuggest.scan(w); }
  function addVille(v){
    v = String(v || '').trim().slice(0, 80);
    var msg = document.getElementById('mv-msg');
    var k = vkey(v);
    if (v.length < 2 || !k) return false;
    if (k === vkey(st.ville) || autres().some(function(x){ return vkey(x) === k; })) { var ci = document.getElementById('mv-in'); if (ci) ci.value = ''; var ab = document.getElementById('mv-add'); if (ab) ab.disabled = true; if (msg) { msg.textContent = v + ' est déjà dans ta demande.'; msg.hidden = false; } return false; }
    if (autres().length + 1 >= VILLES_MAX) return false;
    st.villes = autres().concat([v]); st.mvOpen = true;
    paintMv(); paintSide(); save();
    // Au téléphone, le focus rouvrirait la liste plein écran : on laisse l'hôte toucher le champ
    var ni = document.getElementById('mv-in'); if (ni && !window.matchMedia('(max-width: 640px)').matches) ni.focus();
    return true;
  }
  function bindMv(){
    var op = document.getElementById('mv-open'); if (op) op.onclick = function(){ st.mvOpen = true; paintMv(); var ni = document.getElementById('mv-in'); if (ni && !window.matchMedia('(max-width: 640px)').matches) ni.focus(); };
    var inp = document.getElementById('mv-in'), add = document.getElementById('mv-add');
    if (inp && add) {
      inp.addEventListener('input', function(){ add.disabled = inp.value.trim().length < 2; var m = document.getElementById('mv-msg'); if (m) m.hidden = true; });
      // Choix d'une ligne de suggestion (/suggestions.js envoie un change de script, pas celui
      // de la sortie du champ) : la ville choisie s'ajoute tout de suite
      inp.addEventListener('change', function(e){ if (!e.isTrusted && inp.value.trim().length >= 2) addVille(inp.value); });
      // Entrée : si la liste est ouverte, c'est elle qui choisit la ligne
      inp.addEventListener('keydown', function(e){ if (e.key === 'Enter' && !e.defaultPrevented && inp.getAttribute('aria-expanded') !== 'true') { e.preventDefault(); addVille(inp.value); } });
      add.onclick = function(){ addVille(inp.value); };
    }
    [].forEach.call(document.querySelectorAll('[data-mv-rm]'), function(b){ b.onclick = function(){ var a = autres(); a.splice(Number(b.getAttribute('data-mv-rm')), 1); st.villes = a; paintMv(); paintSide(); save(); }; });
  }
  var LOG_D = { 'Studio ou T1':'Une pièce principale', 'T2 ou T3':'Une ou deux chambres', 'T4 et plus':'Trois chambres ou plus', 'Maison':'Avec ou sans extérieur', 'Plusieurs logements':'Un même pro pour tous' };
  var PRESTA = {
    'Des photos': ['ph-images', 'Les photos de ton annonce, pièce par pièce'],
    'Une vidéo': ['ph-film-strip', 'Une visite filmée, pour l’annonce ou les réseaux'],
    'Des photos et une vidéo': ['ph-video-camera', 'Les deux en une seule séance'],
    'Des photos avec vues au drone': ['ph-drone', 'Le logement et ses alentours vus du ciel'],
    'Une vidéo avec vues au drone': ['ph-drone', 'Une vidéo avec des plans aériens']
  };
  var FREQ = {
    'Des ménages réguliers entre deux voyageurs': ['ph-arrows-clockwise', 'Après chaque départ, linge et réassort compris si tu veux'],
    'Un ménage ponctuel (remise en état, fin de saison)': ['ph-paint-roller', 'Grand ménage, remise en état, fin de saison']
  };
  var DEP_IC = { 'Électricité':'ph-lightning', 'Plomberie':'ph-drop', 'Chauffage et climatisation':'ph-thermometer', 'Serrurerie':'ph-key', 'Multiservice et petits travaux':'ph-toolbox', 'Montage de meubles':'ph-armchair', 'Vitrerie':'ph-frame-corners', 'Électroménager':'ph-washing-machine', 'Entretien extérieur (jardin, piscine)':'ph-tree' };
  var QUAND_DEP_IC = { 'En urgence':'ph-siren', 'Dans la semaine':'ph-calendar-check', 'Dans le mois':'ph-calendar-blank', 'Je me renseigne':'ph-binoculars' };
  var QUAND_DEP_D = { 'En urgence':'Aujourd’hui ou demain, entre deux voyageurs', 'Dans la semaine':'Avant les prochaines arrivées', 'Dans le mois':'Des travaux à prévoir', 'Je me renseigne':'Pas d’urgence, juste un devis' };
  var QUAND_IC = { 'Au plus vite':'ph-lightning', 'Dans le mois':'ph-calendar-check', 'Dans 1 à 3 mois':'ph-calendar-blank', 'Je me renseigne':'ph-binoculars' };
  var QUAND_D = { 'Au plus vite':'Dans les jours qui viennent', 'Dans le mois':'Les prochaines semaines', 'Dans 1 à 3 mois':'Pour préparer la saison', 'Je me renseigne':'Pas d’urgence, juste un devis' };
  var BUDGET = {
    photographe: ['Moins de 200 €', '200 à 400 €', 'Plus de 400 €', 'Je ne sais pas, conseille-moi'],
    menage: ['Moins de 50 € par ménage', '50 à 90 € par ménage', 'Plus de 90 € par ménage', 'Je ne sais pas, conseille-moi'],
    depannage: ['Moins de 100 €', '100 à 300 €', 'Plus de 300 €', 'Je ne sais pas, conseille-moi']
  };
  var DETAILS = {
    photographe: [['ph-tree','Extérieur ou jardin'],['ph-swimming-pool','Piscine'],['ph-mountains','Belle vue'],['ph-bed','3 chambres ou plus'],['ph-paint-roller','Tout juste rénové'],['ph-star','Logement atypique']],
    menage: [['ph-bathtub','Plusieurs salles de bain'],['ph-tree','Extérieur à entretenir'],['ph-paw-print','Animaux acceptés'],['ph-clock','Arrivée le jour même du départ'],['ph-key','Accès par boîte à clés'],['ph-swimming-pool','Piscine']],
    depannage: [['ph-users','Un voyageur est sur place'],['ph-key','Accès par boîte à clés'],['ph-camera','J’ai des photos de la panne'],['ph-calendar-check','Prochaine arrivée bientôt'],['ph-file-text','Il me faut un devis écrit'],['ph-arrows-clockwise','Plusieurs logements à suivre']]
  };
  var RYTHME = ['Moins de 4 départs par mois', '4 à 10 départs par mois', 'Plus de 10 départs par mois', 'Je ne sais pas encore'];
  var LINGE = ['Je fournis le linge', 'L’équipe gère le linge', 'À voir ensemble'];
  var PREF = [['ph-envelope-simple','Par e-mail'],['ph-phone','Par téléphone'],['ph-chat-circle-dots','Les deux']];

  var STEPS = [
    { k:'metier', l:'Ce que tu cherches' },
    { k:'etablissement', l:'Ton hébergement' },
    { k:'ville', l:'Ta ville' },
    { k:'logement', l:'Sa taille', opt:true },
    { k:'besoin', l:'Ce qu’il te faut', opt:true },
    { k:'quand', l:'Pour quand', opt:true },
    { k:'budget', l:'Ton budget', opt:true },
    { k:'details', l:'Les détails', opt:true },
    { k:'contact', l:'Où te répondre' },
    { k:'recap', l:'Vérifier et envoyer' }
  ];

  function optHtml(v, sel, ic, d, multi){
    return '<button type="button" class="opt' + (sel ? ' on' : '') + '" data-v="' + esc(v) + '" aria-pressed="' + (sel ? 'true' : 'false') + '">' +
      (ic ? '<span class="ic"><i class="ph-bold ' + ic + '"></i></span>' : '') +
      '<span><span class="t">' + esc(v) + '</span>' + (d ? '<span class="d">' + esc(d) + '</span>' : '') + '</span><span class="ck"><i class="ph-bold ph-check"></i></span></button>';
  }
  function chipsHtml(list, cur, attr){
    return '<div class="chips">' + list.map(function(v){ var on = Array.isArray(cur) ? cur.indexOf(v) >= 0 : cur === v; return '<button type="button" class="chip' + (on ? ' on' : '') + '" ' + attr + '="' + esc(v) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(v) + '</button>'; }).join('') + '</div>';
  }
  function tip(ic, text){ return '<div class="tip"><i class="ph-bold ' + ic + '"></i><span>' + text + '</span></div>'; }

  function proCard(p){
    var photo = p.photo && /^https:\\/\\//.test(p.photo) ? ' style="background-image:url(\\'' + esc(p.photo) + '\\')"' : '';
    var fit = !menage() && p.adequation === 1 ? '<span class="fit part">En partie</span>' : '';
    return '<a class="pc" href="' + esc(p.href) + '" target="_blank" rel="noopener"><span class="av"' + photo + '>' + (photo ? '' : esc(p.initiales)) + '</span><span class="tx"><b>' + esc(p.nom) + '</b><small>' + esc(p.metier) + (p.ville ? ' · ' + esc(p.ville) : '') + '</small></span>' + fit + '<i class="ph-bold ph-arrow-up-right go" aria-hidden="true"></i></a>';
  }
  function zoneHtml(wide){
    if (!st.ville || st.ville.trim().length < 2) return '';
    if (!apercu || apercuFor !== apercuKey()) return '<div class="zone"><h3>Qui recevra ta demande</h3><div class="pros' + (wide ? ' wide' : '') + '"><div class="skel"></div><div class="skel"></div></div></div>';
    if (apercu.error) return '<div class="note wait">Impossible de vérifier les pros de ta zone pour l’instant. Tu peux continuer : ta demande partira aux plus proches.</div>';
    var n = apercu.pros.length;
    return '<div class="zone"><h3>Qui recevra ta demande</h3>' + (n ? '<div class="pros' + (wide ? ' wide' : '') + '">' + apercu.pros.map(proCard).join('') + '</div>' : '') +
      '<div class="note ' + (n ? 'ok' : 'wait') + '">' + esc(apercu.phrase) + (n ? ' Touche une fiche pour voir ses photos et ses formules.' : '') + '</div></div>';
  }
  function apercuKey(){ return st.metier + '|' + st.etablissement + '|' + st.ville.trim().toLowerCase() + '|' + (menage() ? '' : st.besoin); }
  var apercuTimer = null;
  function loadApercu(){
    clearTimeout(apercuTimer);
    if (!st.metier || st.ville.trim().length < 2) return;
    var key = apercuKey();
    if (apercu && apercuFor === key) return;
    apercuTimer = setTimeout(function(){
      var seq = ++apercuSeq;
      fetch(APP + '/api/demandes/apercu?metier=' + encodeURIComponent(st.metier) + '&ville=' + encodeURIComponent(st.ville.trim()) + (st.besoin && !menage() ? '&besoin=' + encodeURIComponent(st.besoin) : '') + (st.etablissement ? '&etablissement=' + encodeURIComponent(st.etablissement) : ''))
        .then(function(r){ return r.ok ? r.json() : Promise.reject(); })
        .then(function(d){ if (seq !== apercuSeq) return; apercu = { pros: Array.isArray(d.pros) ? d.pros : [], phrase: d.phrase || '' }; apercuFor = key; paintZone(); })
        .catch(function(){ if (seq !== apercuSeq) return; apercu = { error: true, pros: [] }; apercuFor = key; paintZone(); });
    }, 350);
  }
  function paintZone(){ var z = document.getElementById('zone'); if (z) z.innerHTML = zoneHtml(z.getAttribute('data-wide') === '1'); paintSide(); }

  // ── Billet (ordinateur) et récapitulatif ──
  function rows(){
    var r = [
      ['Pour', st.metier ? (menage() ? 'Une équipe de ménage' : dep() ? 'Un pro du dépannage' : 'Un photographe ou vidéaste') : ''],
      ['Type', st.etablissement ? (ETABS.filter(function(e){ return e.k === st.etablissement; })[0] || {}).l : ''],
      [autres().length ? 'Villes' : 'Ville', villesTxt()],
      [grand() ? 'Taille' : 'Logement', st.logement],
      [menage() || dep() ? 'Besoin' : 'Prestation', st.besoin],
      ['Quand', st.quand + (st.date ? ' (' + fmtDate(st.date) + ')' : '')],
      ['Budget', st.budget]
    ];
    if (menage() && st.rythme) r.push(['Rythme', st.rythme]);
    if (menage() && st.linge) r.push(['Linge', st.linge]);
    if (st.details.length) r.push(['Détails', st.details.join(', ')]);
    return r;
  }
  function fmtDate(iso){ try { return new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { day:'numeric', month:'long' }); } catch (e) { return iso; } }
  function missing(){ var m = []; if (!st.logement) m.push(grand() ? 'la taille' : 'le logement'); if (!st.besoin) m.push(menage() || dep() ? 'le besoin' : 'la prestation'); if (!st.quand) m.push('le délai'); if (!st.budget) m.push('le budget'); return m; }
  function titleLine(){
    if (!st.metier) return '<div class="tt empty">Ta demande se construit ici</div>';
    var w = menage() ? 'Équipe de ménage' : dep() ? (st.besoin || 'Dépannage') : (st.besoin || 'Photographe ou vidéaste');
    var n = autres().length;
    return '<div class="tt">' + esc(w) + (st.ville.trim() ? ' à ' + esc(st.ville.trim()) + (n ? ' + ' + n + ' ville' + (n > 1 ? 's' : '') : '') : '') + '</div>';
  }
  function ticketHtml(){
    var m = missing();
    return titleLine() + '<div class="rows">' + rows().map(function(r){ return '<div><span>' + r[0] + '</span><span' + (r[1] ? '' : ' class="no"') + '>' + esc(r[1] || 'à préciser') + '</span></div>'; }).join('') + '</div>' +
      (st.message.trim() ? '<div style="font-size:13.5px;color:var(--tm);font-style:italic;line-height:1.5">« ' + esc(st.message.trim().slice(0, 220)) + (st.message.trim().length > 220 ? '…' : '') + ' »</div>' : '') +
      (st.metier ? (m.length ? '<div class="ready"><i class="ph-bold ph-lightbulb"></i>Pour un devis juste, précise ' + m.join(', ') + '.</div>' : '<div class="ready ok"><i class="ph-bold ph-check-circle"></i>Prête à chiffrer : le pro a tout pour te répondre.</div>') : '');
  }
  function paintSide(){
    tk.innerHTML = ticketHtml();
    // À l'étape de la ville et au récapitulatif, les destinataires sont déjà au centre : pas de doublon
    var k = STEPS[step] && STEPS[step].k;
    if (st.metier && st.ville.trim().length >= 2 && k !== 'ville' && k !== 'recap') { sd.innerHTML = '<h3>Elle partira à</h3><div id="szone">' + zoneHtml(false).replace('<h3>Qui recevra ta demande</h3>', '') + '</div>'; }
    else sd.innerHTML = '<h3>Pourquoi passer par ici</h3><ul><li><i class="ph-bold ph-check-circle"></i><span>Des pros qui connaissent la location courte durée</span></li><li><i class="ph-bold ph-check-circle"></i><span>Tu vois qui reçoit ta demande avant de l’envoyer</span></li><li><i class="ph-bold ph-check-circle"></i><span>Gratuit, sans commission : devis et paiement se règlent avec le pro</span></li><li><i class="ph-bold ph-check-circle"></i><span>3 pros au plus : des réponses utiles, pas une avalanche d’appels</span></li></ul><p class="muted">Tu préfères choisir toi-même ? <a href="/annuaires/photographes" style="color:var(--g);font-weight:600">Photographes</a> · <a href="/annuaires/menage" style="color:var(--g);font-weight:600">Équipes de ménage</a> · <a href="/annuaires/depannage" style="color:var(--g);font-weight:600">Dépannage</a></p>';
  }

  // ── Brouillon ──
  // Rien à garder tant qu'aucun métier n'est choisi : sinon l'écran d'accueil écrasait le brouillon (bouton « Reprendre » sans effet)
  function save(){ if (!st.metier || done) return; try { localStorage.setItem(KEY, JSON.stringify({ st: Object.assign({}, st, { consent:false }), step: step, at: Date.now() })); } catch (e) {} }
  function readDraft(){ try { var d = JSON.parse(localStorage.getItem(KEY) || 'null'); return d && d.st && d.st.metier && Date.now() - d.at < 7 * 864e5 && d.step > 0 ? d : null; } catch (e) { return null; } }
  function clearDraft(){ try { localStorage.removeItem(KEY); } catch (e) {} }

  // ── Rendu d'une étape ──
  function render(focus){
    var s = STEPS[step], h = '';
    fh.hidden = false;
    document.body.setAttribute('data-step', s.k);
    fhL.textContent = 'Étape ' + (step + 1) + ' sur ' + STEPS.length + ' · ' + s.l;
    fhR.textContent = step < STEPS.length - 2 ? 'Environ ' + Math.max(1, Math.round((STEPS.length - step) * 6 / 10) * 10) + ' s' : 'Presque fini';
    bar.style.width = Math.round((step + 1) / STEPS.length * 100) + '%';
    if (s.k === 'metier') {
      var draft = readDraft();
      h = (draft ? '<div class="resume"><span>Tu avais commencé une demande : <b>' + (draft.st.metier === 'menage' ? 'équipe de ménage' : draft.st.metier === 'depannage' ? 'pro du dépannage' : 'photographe ou vidéaste') + (draft.st.ville ? ' à ' + esc(draft.st.ville) : '') + '</b>. On reprend là où tu t’étais arrêté ?</span><span class="r-b"><button type="button" id="resume">Reprendre</button><button type="button" id="fresh" style="color:var(--tl);font-weight:500">Recommencer</button></span></div>' : '') +
        '<h2 class="q">Tu cherches qui pour ton logement ?</h2>' +
        '<div class="big">' +
        '<button type="button" class="bigc' + (st.metier === 'photographe' ? ' on' : '') + '" data-m="photographe"><span class="im" style="background-image:url(/img/exemple-fiches/photo-salon-2-t.jpg)"><span><i class="ph-bold ph-camera"></i>Photo · vidéo · drone</span></span><span class="bd"><span class="t">Un photographe ou vidéaste</span><ul><li><i class="ph-bold ph-check"></i>Des photos qui donnent envie de réserver</li><li><i class="ph-bold ph-check"></i>Vidéo et vues au drone si tu veux</li></ul></span></button>' +
        '<button type="button" class="bigc' + (st.metier === 'menage' ? ' on' : '') + '" data-m="menage"><span class="im" style="background-image:url(/img/exemple-fiches/menage-1-t.jpg)"><span><i class="ph-bold ph-sparkle"></i>Entre deux voyageurs</span></span><span class="bd"><span class="t">Une équipe de ménage</span><ul><li><i class="ph-bold ph-check"></i>Ménages réguliers ou remise en état</li><li><i class="ph-bold ph-check"></i>Linge, réassort, arrivée le jour même</li></ul></span></button>' +
        '<button type="button" class="bigc' + (st.metier === 'depannage' ? ' on' : '') + '" data-m="depannage"><span class="im" style="background-image:url(/img/exemple-fiches/photo-sdb-1-t.jpg)"><span><i class="ph-bold ph-wrench"></i>Panne ou petits travaux</span></span><span class="bd"><span class="t">Un pro du dépannage</span><ul><li><i class="ph-bold ph-check"></i>Plomberie, électricité, serrurerie…</li><li><i class="ph-bold ph-check"></i>En urgence, entre deux voyageurs</li></ul></span></button>' +
        '</div>' + tip('ph-handshake', 'Gratuit pour toi et sans commission : le devis et le paiement se règlent directement avec le pro. Ton contact ne va qu’aux pros qui reçoivent ta demande, il n’est jamais vendu.');
    }
    else if (s.k === 'etablissement') {
      h = '<h2 class="q">Pour quel hébergement ?</h2><p class="sub">On envoie ta demande d’abord aux ' + (menage() ? 'équipes' : 'pros') + ' qui travaillent déjà pour ce type d’hébergement.</p>' +
        '<div class="opts two">' + ETABS.map(function(e){ return optHtml(e.l, st.etablissement === e.k, e.ic, ETAB_D[e.k]).replace('data-v="' + esc(e.l) + '"', 'data-v="' + esc(e.l) + '" data-et="' + e.k + '"'); }).join('') + '</div>' +
        tip('ph-handshake', 'Hôtels, conciergeries, gîtes ou logements Airbnb : même principe, gratuit et sans commission. Le devis et le paiement se règlent directement avec le pro.');
    }
    else if (s.k === 'ville') {
      h = '<h2 class="q">Où est ton logement ?</h2><p class="sub">On cherche les ' + (menage() ? 'équipes' : 'pros') + ' qui travaillent dans ta ville ou qui la couvrent.</p>' +
        '<div class="cityin"><i class="ph-bold ph-map-pin"></i><input class="in" id="ville" list="villes" data-suggest="ville" autocomplete="off" enterkeyhint="next" placeholder="Ex. Lyon, Annecy, Biarritz" value="' + esc(st.ville) + '" aria-label="Ville du logement"></div>' +
        (POPULAIRES.length ? '<div class="chips">' + POPULAIRES.map(function(c){ return '<button type="button" class="chip' + (st.ville === c ? ' on' : '') + '" data-city="' + esc(c) + '"><i class="ph-bold ph-map-pin"></i>' + esc(c) + '</button>'; }).join('') + '</div>' : '') +
        '<div id="mv">' + mvHtml() + '</div>' +
        '<div id="zone" data-wide="1">' + zoneHtml(true) + '</div>' +
        tip('ph-map-pin', 'Toute ville est acceptée, même sans page sur le site : les pros qui indiquent couvrir ta zone la reçoivent aussi.');
    }
    else if (s.k === 'logement') {
      h = '<h2 class="q">' + (st.etablissement === 'hotel' ? 'Ton établissement compte combien de chambres ?' : st.etablissement === 'conciergerie' ? 'Combien de logements à ' + (menage() ? 'entretenir' : dep() ? 'suivre' : 'photographier') + ' ?' : 'Ton logement, c’est plutôt…') + '</h2><p class="sub">La taille aide ' + (menage() ? 'l’équipe à estimer le temps de travail.' : dep() ? 'le pro à préparer son intervention.' : 'le pro à estimer la durée de la séance.') + '</p>' +
        '<div class="opts two">' + tailles().map(function(v){ return optHtml(v, st.logement === v, LOG_IC[v] || TAILLE_IC[v], LOG_D[v] || ''); }).join('') + '</div>';
    }
    else if (s.k === 'besoin') {
      if (dep()) {
        h = '<h2 class="q">Qu’est-ce qui ne va pas ?</h2><p class="sub">On envoie d’abord ta demande aux pros qui indiquent cette spécialité sur leur fiche.</p><div class="opts two">' + BESOINS_DEP.map(function(v){ return optHtml(v, st.besoin === v, DEP_IC[v] || 'ph-wrench', ''); }).join('') + '</div>' +
          tip('ph-lightbulb', 'Une fuite ? Fais couper l’arrivée d’eau en attendant le pro. Un disjoncteur qui saute ? Débranche les appareils de la pièce.');
      } else if (menage()) {
        h = '<h2 class="q">De quel ménage as-tu besoin ?</h2><div class="opts">' + FREQUENCES.map(function(v){ return optHtml(v, st.besoin === v, FREQ[v][0], FREQ[v][1]); }).join('') + '</div>' +
          '<div class="sec"><span class="lab">Combien de départs par mois, à peu près ? <small>(facultatif)</small></span>' + chipsHtml(RYTHME, st.rythme, 'data-ry') + '</div>' +
          '<div class="sec"><span class="lab">Et le linge ? <small>(facultatif)</small></span>' + chipsHtml(LINGE, st.linge, 'data-li') + '</div>';
      } else {
        h = '<h2 class="q">Qu’est-ce qu’il te faut ?</h2><p class="sub">On envoie d’abord ta demande aux pros qui proposent exactement ça sur leur fiche.</p><div class="opts">' + PRESTATIONS.map(function(v){ return optHtml(v, st.besoin === v, PRESTA[v][0], PRESTA[v][1]); }).join('') + '</div>' +
          tip('ph-drone', 'Pour les vues au drone, demande au pro s’il est en règle avec l’aviation civile (DGAC).');
      }
    }
    else if (s.k === 'quand') {
      h = '<h2 class="q">Pour quand ?</h2><div class="opts two">' + (dep() ? QUAND_DEP.map(function(v){ return optHtml(v, st.quand === v, QUAND_DEP_IC[v], QUAND_DEP_D[v]); }) : QUAND.map(function(v){ return optHtml(v, st.quand === v, QUAND_IC[v], QUAND_D[v]); })).join('') + '</div>' +
        '<div class="sec"><label for="date">Une date précise en tête ? <small>(facultatif)</small></label><input type="hidden" data-date id="date" min="' + new Date().toISOString().slice(0, 10) + '" placeholder="Choisir une date" aria-label="Date souhaitée" value="' + esc(st.date) + '" style="max-width:300px"></div>' +
        tip('ph-calendar-check', dep() ? 'Indique la date de la prochaine arrivée : le pro saura s’il doit passer avant.' : menage() ? 'Si tu as déjà des réservations, indique la date du premier départ : l’équipe saura si elle peut la prendre.' : 'Avant la haute saison, les bons pros se réservent vite : un peu d’avance aide.');
    }
    else if (s.k === 'budget') {
      h = '<h2 class="q">Tu as une idée du budget ?</h2><p class="sub">Ce n’est pas un engagement : le pro t’envoie un devis. Ça l’aide juste à te proposer la bonne formule.</p>' +
        '<div class="opts two">' + BUDGET[st.metier || 'photographe'].map(function(v){ return optHtml(v, st.budget === v, v.indexOf('conseille') >= 0 ? 'ph-lightbulb' : 'ph-wallet', ''); }).join('') + '</div>' +
        tip('ph-eye', 'Les tarifs de chaque pro sont sur sa fiche : <a href="/annuaires/' + annu() + '" target="_blank" rel="noopener">voir l’annuaire</a>.');
    }
    else if (s.k === 'details') {
      h = '<h2 class="q">Ce qui aide ' + (menage() ? 'l’équipe' : 'le pro') + ' à te répondre juste</h2><p class="sub">Touche ce qui correspond, puis ajoute un mot si tu veux.</p>' +
        '<div class="chips">' + DETAILS[st.metier || 'photographe'].map(function(d){ var on = st.details.indexOf(d[1]) >= 0; return '<button type="button" class="chip' + (on ? ' on' : '') + '" data-d="' + esc(d[1]) + '" aria-pressed="' + on + '"><i class="ph-bold ' + d[0] + '"></i>' + esc(d[1]) + '</button>'; }).join('') + '</div>' +
        '<div class="sec"><label for="message">Ton message <small>(facultatif)</small></label><textarea class="in" id="message" maxlength="1000" placeholder="' + (menage() ? 'Ex. 2 chambres, check-out 11 h, check-in 16 h, produits fournis…' : dep() ? 'Ex. la panne, depuis quand, la marque de l’appareil, l’accès au logement…' : 'Ex. surface, nombre de chambres, ce qui fait le charme du logement…') + '">' + esc(st.message) + '</textarea></div>' +
        tip('ph-lightbulb', 'Plus ta demande est précise, plus le devis est juste et rapide. Inutile d’écrire tes coordonnées ici, elles viennent à l’étape suivante.');
    }
    else if (s.k === 'contact') {
      h = '<h2 class="q">Où ' + (menage() ? 'l’équipe peut' : 'les pros peuvent') + ' te répondre ?</h2>' +
        '<div class="sec"><label for="nom">Prénom et nom</label><input class="in" id="nom" autocomplete="name" maxlength="80" value="' + esc(st.nom) + '" enterkeyhint="next"></div>' +
        '<div class="sec"><label for="email">E-mail</label><input class="in" id="email" type="email" inputmode="email" autocomplete="email" maxlength="160" value="' + esc(st.email) + '" enterkeyhint="next"></div>' +
        '<div class="sec"><label for="telephone">Téléphone <small>(facultatif)</small></label><input class="in" id="telephone" type="tel" autocomplete="tel" maxlength="30" value="' + esc(st.telephone) + '" enterkeyhint="done"></div>' +
        '<div class="sec"><span class="lab">Tu préfères être contacté…</span><div class="chips">' + PREF.map(function(p){ var on = st.pref === p[1]; return '<button type="button" class="chip' + (on ? ' on' : '') + '" data-p="' + esc(p[1]) + '" aria-pressed="' + on + '"><i class="ph-bold ' + p[0] + '"></i>' + esc(p[1]) + '</button>'; }).join('') + '</div></div>' +
        tip('ph-lock-simple', 'Tes coordonnées ne vont qu’aux ' + (menage() ? 'équipes' : 'pros') + ' qui reçoivent ta demande (3 au plus, puis d’autres s’ils ne répondent pas). Jamais vendues, jamais affichées sur le site.');
    }
    else if (s.k === 'recap') {
      h = '<h2 class="q">Tout est bon ?</h2><p class="sub">Voici ta demande telle que ' + (menage() ? 'les équipes la liront' : 'les pros la liront') + '. Touche une étape pour la corriger.</p>' +
        '<div class="ticket"><div class="th"><b>Ce que les pros vont lire</b><span>Nouvelle demande</span></div><div class="tb">' + ticketHtml() + '<div class="rows"><div><span>Contact</span><span>' + esc(st.nom) + '<br><small style="font-weight:400;color:var(--tl)">' + esc(st.email) + (st.telephone ? ' · ' + esc(st.telephone) : '') + '</small></span></div></div></div></div>' +
        '<div class="chips">' + STEPS.slice(1, STEPS.length - 1).map(function(x, i){ return '<button type="button" class="chip" data-goto="' + (i + 1) + '"><i class="ph-bold ph-pencil-simple"></i>' + esc(x.l) + '</button>'; }).join('') + '</div>' +
        '<div id="zone">' + zoneHtml(true) + '</div>' +
        '<label class="consent"><input type="checkbox" id="consent"' + (st.consent ? ' checked' : '') + '><span>J’accepte que ma demande et mes coordonnées soient transmises aux pros de l’annuaire qui la reçoivent.</span></label>' +
        '<details class="more"><summary>En savoir plus</summary>3 professionnels au plus de ta zone la reçoivent, puis d’autres pros de l’annuaire si aucun ne la prend en main sous 48 h. Ton besoin (sans tes coordonnées) peut être présenté à d’autres pros. Demande gardée 12 mois. <a href="/politique-de-confidentialite#demandes" target="_blank" rel="noopener">Confidentialité</a></details>' +
        '<div class="err" id="err" role="alert"></div>';
    }
    fb.innerHTML = h;
    fb.style.animation = 'none'; void fb.offsetWidth; fb.style.animation = '';
    footer();
    bind();
    paintSide();
    if (s.k === 'ville') { bindMv(); if (window.jmSuggest) window.jmSuggest.scan(fb); loadApercu(); }
    if (s.k === 'quand' && window.jmCalendar) window.jmCalendar.scan(fb);
    if (s.k === 'recap' || s.k === 'besoin') loadApercu();
    if (focus !== false) {
      var first = fb.querySelector('.q'); if (first) { first.setAttribute('tabindex', '-1'); first.focus({ preventScroll: true }); }
      var top = document.getElementById('flow').getBoundingClientRect().top + window.scrollY - 76;
      if (window.scrollY > top) window.scrollTo({ top: top, behavior: 'smooth' });
    }
    save();
  }

  function footer(){
    var s = STEPS[step];
    var nextLabel = s.k === 'recap' ? '<i class="ph-bold ph-paper-plane-tilt"></i>Envoyer ma demande' : 'Continuer<i class="ph-bold ph-arrow-right"></i>';
    ff.innerHTML = (step > 0 ? '<button type="button" class="ghost" id="back" aria-label="Étape précédente"><i class="ph-bold ph-arrow-left"></i></button>' : '') +
      (s.opt && !filled(s.k) ? '<button type="button" class="skip" id="skip">Passer</button>' : '') +
      '<button type="button" class="btn" id="next">' + nextLabel + '</button>';
    document.getElementById('next').disabled = !canNext();
    var b = document.getElementById('back'); if (b) b.onclick = function(){ go(step - 1); };
    var sk = document.getElementById('skip'); if (sk) sk.onclick = function(){ go(step + 1); };
    document.getElementById('next').onclick = next;
  }
  function filled(k){ return k === 'details' ? (st.details.length || st.message.trim()) : !!st[k]; }
  function validEmail(e){ return /^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(e.trim()); }
  function canNext(){
    var k = STEPS[step].k;
    if (k === 'metier') return !!st.metier;
    if (k === 'etablissement') return !!st.etablissement;
    if (k === 'ville') return st.ville.trim().length >= 2;
    if (k === 'contact') return st.nom.trim().length >= 2 && validEmail(st.email);
    if (k === 'recap') return st.consent && !sending;
    return true;
  }
  function refreshNext(){ var n = document.getElementById('next'); if (n) n.disabled = !canNext(); var sk = document.getElementById('skip'); if (sk && filled(STEPS[step].k)) sk.remove(); }
  function next(){
    if (!canNext()) return;
    if (STEPS[step].k === 'recap') return send();
    go(step + 1);
  }
  function go(i, fromPop){
    step = Math.max(0, Math.min(i, STEPS.length - 1));
    if (!fromPop) try { history.pushState({ s: step }, '', location.pathname + location.search); } catch (e) {}
    render();
  }
  window.addEventListener('popstate', function(e){ if (done) return; var s = e.state && typeof e.state.s === 'number' ? e.state.s : 0; step = s; render(); });

  function single(k, v, auto){
    st[k] = v;
    [].forEach.call(fb.querySelectorAll('.opt[data-v]'), function(b){ var on = b.getAttribute('data-v') === v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    paintSide(); refreshNext(); save();
    if (auto) setTimeout(function(){ if (STEPS[step].k === k) go(step + 1); }, 220);
  }

  function bind(){
    var k = STEPS[step].k;
    [].forEach.call(fb.querySelectorAll('.bigc[data-m]'), function(b){ b.onclick = function(){
      if (st.metier !== b.getAttribute('data-m')) { st.metier = b.getAttribute('data-m'); st.besoin = ''; st.budget = ''; st.details = []; st.rythme = ''; st.linge = ''; apercu = null; }
      [].forEach.call(fb.querySelectorAll('.bigc'), function(x){ x.classList.toggle('on', x === b); });
      paintSide(); save(); setTimeout(function(){ go(1); }, 220);
    }; });
    var rs = document.getElementById('resume'); if (rs) rs.onclick = function(){ var d = readDraft(); if (!d) return; st = Object.assign(blank(), d.st); go(Math.min(d.step, STEPS.length - 1)); };
    var fr = document.getElementById('fresh'); if (fr) fr.onclick = function(){ clearDraft(); st = blank(); render(); };
    var vi = document.getElementById('ville');
    if (vi) {
      var hadMv = st.ville.trim().length >= 2;
      var upd = function(){ st.ville = vi.value.slice(0, 80); [].forEach.call(fb.querySelectorAll('[data-city]'), function(c){ c.classList.toggle('on', c.getAttribute('data-city') === st.ville); }); var hasMv = st.ville.trim().length >= 2; if (hasMv !== hadMv || !hasMv) { hadMv = hasMv; paintMv(); } refreshNext(); paintZone(); loadApercu(); save(); };
      vi.addEventListener('input', upd); vi.addEventListener('change', upd);
      vi.addEventListener('keydown', function(e){ if (e.key === 'Enter' && !e.defaultPrevented && canNext()) { e.preventDefault(); next(); } });
    }
    [].forEach.call(fb.querySelectorAll('[data-city]'), function(c){ c.onclick = function(){ vi.value = c.getAttribute('data-city'); vi.dispatchEvent(new Event('input')); }; });
    if (k === 'etablissement') [].forEach.call(fb.querySelectorAll('.opt[data-et]'), function(b){ b.onclick = function(){ var et = b.getAttribute('data-et'); if (st.etablissement !== et) { st.etablissement = et; if (tailles().indexOf(st.logement) < 0) st.logement = ''; apercu = null; } single('etablissement', b.getAttribute('data-v'), true); st.etablissement = et; save(); }; });
    if (k === 'logement' || k === 'quand' || k === 'budget') [].forEach.call(fb.querySelectorAll('.opt[data-v]'), function(b){ b.onclick = function(){ single(k, b.getAttribute('data-v'), true); }; });
    if (k === 'besoin') [].forEach.call(fb.querySelectorAll('.opt[data-v]'), function(b){ b.onclick = function(){ single('besoin', b.getAttribute('data-v'), !menage()); if (!menage()) { apercu = null; loadApercu(); } }; });
    [['data-ry','rythme'],['data-li','linge'],['data-p','pref']].forEach(function(a){
      [].forEach.call(fb.querySelectorAll('[' + a[0] + ']'), function(c){ c.onclick = function(){ var v = c.getAttribute(a[0]); st[a[1]] = st[a[1]] === v ? '' : v; [].forEach.call(fb.querySelectorAll('[' + a[0] + ']'), function(x){ var on = x.getAttribute(a[0]) === st[a[1]]; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); paintSide(); save(); }; });
    });
    [].forEach.call(fb.querySelectorAll('[data-d]'), function(c){ c.onclick = function(){ var v = c.getAttribute('data-d'), i = st.details.indexOf(v); if (i >= 0) st.details.splice(i, 1); else st.details.push(v); c.classList.toggle('on', i < 0); c.setAttribute('aria-pressed', i < 0); paintSide(); refreshNext(); save(); }; });
    [].forEach.call(fb.querySelectorAll('[data-goto]'), function(c){ c.onclick = function(){ go(Number(c.getAttribute('data-goto'))); }; });
    var dt = document.getElementById('date'); if (dt) dt.oninput = function(){ st.date = dt.value; paintSide(); save(); };
    var ms = document.getElementById('message'); if (ms) ms.oninput = function(){ st.message = ms.value.slice(0, 1000); paintSide(); refreshNext(); save(); };
    ['nom','email','telephone'].forEach(function(id){ var el = document.getElementById(id); if (!el) return; el.oninput = function(){ st[id] = el.value; refreshNext(); save(); }; el.onkeydown = function(e){ if (e.key === 'Enter') { e.preventDefault(); var nx = { nom:'email', email:'telephone' }[id]; if (nx) document.getElementById(nx).focus(); else next(); } }; });
    var cs = document.getElementById('consent'); if (cs) cs.onchange = function(){ st.consent = cs.checked; refreshNext(); };
  }

  // ── Envoi ──
  function acq(){ try { return JSON.parse(localStorage.getItem('jm_acq') || sessionStorage.getItem('jm_acq') || 'null'); } catch (e) { return null; } }
  function message(){
    var lines = [];
    if (st.details.length) lines.push('Détails : ' + st.details.join(', '));
    if (menage() && st.rythme) lines.push('Rythme : ' + st.rythme);
    if (menage() && st.linge) lines.push('Linge : ' + st.linge);
    if (st.date) lines.push('Date souhaitée : ' + fmtDate(st.date));
    if (st.pref) lines.push('Contact préféré : ' + st.pref.toLowerCase());
    if (st.message.trim()) lines.push((lines.length ? '\\n' : '') + st.message.trim());
    return lines.join('\\n').slice(0, 1500);
  }
  function send(){
    var err = document.getElementById('err');
    sending = true; refreshNext();
    var nb = document.getElementById('next'); nb.innerHTML = 'Envoi en cours…';
    var data = { metier: st.metier, etablissement: st.etablissement, ville: st.ville.trim(), logement: st.logement, quand: st.quand, frequence: st.besoin, budget: st.budget, message: message(), nom: st.nom.trim(), email: st.email.trim(), telephone: st.telephone.trim(), villes: autres(), consent: true, website: document.getElementById('website').value, t: t0, source: document.referrer ? document.referrer.slice(0, 200) : location.href, acq: acq() };
    fetch(APP + '/api/demandes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      .then(function(r){ return r.json().catch(function(){ return {}; }).then(function(b){ if (!r.ok) throw new Error(b.error || 'Envoi impossible pour le moment. Réessaie dans quelques minutes.'); return b; }); })
      .then(function(b){ done = b; clearDraft(); finish(b); })
      .catch(function(x){ sending = false; err.textContent = x.message; err.classList.add('show'); nb.innerHTML = '<i class="ph-bold ph-paper-plane-tilt"></i>Réessayer'; refreshNext(); });
  }

  // Demande en plusieurs villes : une ligne par ville, chacune avec son lien de suivi
  function villesRes(b){
    if (!Array.isArray(b.villes) || b.villes.length < 2) return '';
    return '<div class="mv-res">' + b.villes.map(function(v){
      var inner = '<b>' + esc(v.ville) + '</b><span class="mv-pill' + (v.envoyes ? '' : ' wait') + '">' + (v.envoyes ? 'Envoyée à ' + v.envoyes + ' ' + who(v.envoyes) : 'En file d’attente') + '</span>';
      return v.suivi ? '<a href="/ma-demande?t=' + encodeURIComponent(v.suivi) + '">' + inner + '</a>' : '<div>' + inner + '</div>';
    }).join('') + '</div>';
  }
  function finish(b){
    if (Array.isArray(b.villes) && b.villes.length > 1) return finishMulti(b);
    var pros = Array.isArray(b.pros) ? b.pros : [], n = b.envoyes || pros.length;
    fh.hidden = true; ff.innerHTML = ''; ff.style.display = 'none';
    document.body.setAttribute('data-step', 'done');
    var first = st.nom.trim().split(' ')[0];
    var list = dep()
      ? ['Noter où sont le compteur, le disjoncteur et l’arrivée d’eau', 'Préparer l’accès : boîte à clés, code, parking', 'Prendre en photo la panne et la marque de l’appareil', 'Prévenir ton voyageur s’il est sur place']
      : menage()
      ? ['Lister ce que l’équipe doit faire à chaque départ (lits, linge, réassort)', 'Prévoir où ranger le linge et les produits', 'Noter l’accès : boîte à clés, code, parking', 'Préparer tes horaires d’arrivée et de départ']
      : ['Faire le ménage à fond et ranger ce qui traîne', 'Mettre des draps et serviettes propres, lits faits', 'Changer les ampoules grillées, ouvrir rideaux et volets', 'Prévoir 2 ou 3 détails déco (fleurs, plaid, livres)'];
    fb.className = 'done';
    fb.innerHTML = '<div class="mark"><i class="ph-bold ph-check"></i></div>' +
      '<h2 class="q">' + (n ? 'C’est parti, ' + esc(first) + ' !' : 'Ta demande est enregistrée, ' + esc(first)) + '</h2>' +
      '<p class="sub" style="margin-top:-6px">' + (b.deja ? 'Tu nous avais déjà envoyé cette demande : pas besoin de la refaire. ' + (n ? 'Elle est déjà chez ' + (n > 1 ? 'ces ' + n + ' ' + who(n) : 'ce ' + who(1)) + '.' : 'Elle attend le premier pro qui s’inscrit près de ' + esc(st.ville.trim()) + '.') + ' Le lien de suivi est dans l’e-mail de confirmation déjà reçu.' : n ? 'Ta demande vient de partir chez ' + (n > 1 ? 'ces ' + n + ' ' + who(n) : 'ce ' + who(1)) + '. Un e-mail de confirmation t’attend (pense aux indésirables).' : 'Pas encore de pro inscrit près de ' + esc(st.ville.trim()) + ', mais on ne la laisse pas dormir. Un e-mail de confirmation t’attend (pense aux indésirables).') + '</p>' +
      (pros.length ? '<div class="pros wide">' + pros.map(proCard).join('') + '</div>' :
        '<div class="nopro"><div class="np-top"><span class="np-ic"><i class="ph-bold ph-hourglass-medium"></i></span><div><div class="np-k">En file d’attente</div><div class="np-t">Place libre à ' + esc(st.ville.trim()) + '</div></div></div>' +
        '<div class="np-rows"><div><i class="ph-bold ph-user-plus"></i><span>' + (menage() ? 'La première équipe de ménage' : 'Le premier pro') + ' qui s’inscrit près de chez toi la reçoit automatiquement.</span></div>' +
        '<div><i class="ph-bold ph-hand-heart"></i><span>Jason la regarde lui-même et cherche quelqu’un de son côté.</span></div>' +
        '<div><i class="ph-bold ph-envelope-simple"></i><span>Tu reçois un e-mail dès qu’un pro l’a entre les mains.</span></div></div>' +
        '<div class="np-share">Tu connais ' + (menage() ? 'une équipe' : 'un pro') + ' dans ton coin ? <a href="/annuaires/' + annu() + '/inscription" target="_blank" rel="noopener">Envoie-lui ce lien</a> : sa fiche la recevra.</div></div>') +
      '<div><div class="h2" style="margin-bottom:12px">Et maintenant ?</div><div class="tl">' +
      '<div><span class="dot on"><i class="ph-bold ph-check"></i></span><span><b>Maintenant</b>' + (n ? 'Les ' + who(2) + ' reçoivent ta demande par e-mail, avec tes coordonnées.' : 'Ta demande est gardée et Jason est prévenu.') + '</span></div>' +
      '<div><span class="dot"><i class="ph-bold ph-chat-circle-dots"></i></span><span><b>' + (n ? 'Sous 48 h' : 'Dans les 30 jours') + '</b>' + (n ? 'Ils te répondent directement, par e-mail ou par téléphone.' : 'Un pro de ta zone la reçoit (inscription ou transmission par Jason) et te répond directement.') + '</span></div>' +
      '<div><span class="dot"><i class="ph-bold ph-arrows-clockwise"></i></span><span><b>Sinon</b>' + (n ? 'D’autres pros de ta zone prennent le relais, sans rien à refaire.' : 'Au bout de 30 jours sans pro, ton lien de suivi te l’indique et tu peux refaire une demande.') + '</span></div>' +
      '</div></div>' +
      '<div class="acts">' + (b.suivi ? '<a class="btn" href="/ma-demande?t=' + encodeURIComponent(b.suivi) + '"><i class="ph-bold ph-eye"></i>Suivre ma demande</a>' : '') + '<a class="ghost" href="/annuaires/' + annu() + '">Voir l’annuaire</a></div>' +
      (b.suivi ? '<p class="sub" style="margin-top:-6px;font-size:13.5px">Le lien de suivi est aussi dans ton e-mail. Tu y vois qui a pris ta demande en main.</p>' : '') +
      '<div class="side-card" style="background:#FBFAF6"><div class="h2">En attendant, prépare ' + (menage() ? 'le premier passage' : dep() ? 'l’intervention' : 'la séance') + '</div><div class="check">' + list.map(function(t, i){ return '<label><input type="checkbox" id="prep' + i + '">' + esc(t) + '</label>'; }).join('') + '</div></div>';
    tk.innerHTML = ticketHtml(); sd.innerHTML = '<h3>Envoyée</h3><p class="muted">Garde le lien de suivi : il montre à qui ta demande est partie et qui l’a prise en main.</p>';
    var top = document.getElementById('flow').getBoundingClientRect().top + window.scrollY - 76;
    window.scrollTo({ top: top, behavior: 'smooth' });
  }

  function finishMulti(b){
    var n = b.envoyes || 0, nv = b.villes.length;
    fh.hidden = true; ff.innerHTML = ''; ff.style.display = 'none';
    document.body.setAttribute('data-step', 'done');
    var first = st.nom.trim().split(' ')[0];
    fb.className = 'done';
    fb.innerHTML = '<div class="mark"><i class="ph-bold ph-check"></i></div>' +
      '<h2 class="q">C’est parti, ' + esc(first) + ' !</h2>' +
      '<p class="sub" style="margin-top:-6px">Ta demande part dans ' + nv + ' villes, une demande par ville. ' + (n ? n + ' ' + who(n) + ' l’ont déjà reçue. ' : '') + 'Tu reçois un e-mail de confirmation par ville (pense aux indésirables).</p>' +
      villesRes(b) +
      '<p class="sub" style="font-size:13.5px">Touche une ville pour suivre sa demande. Dans une ville sans pro inscrit, le premier qui s’inscrit la reçoit, et Jason la regarde lui-même.</p>' +
      '<div class="acts"><a class="ghost" href="/annuaires/' + annu() + '">Voir l’annuaire</a></div>';
    tk.innerHTML = ticketHtml(); sd.innerHTML = '<h3>Envoyée</h3><p class="muted">Chaque ville a son lien de suivi, aussi dans son e-mail de confirmation.</p>';
    var top = document.getElementById('flow').getBoundingClientRect().top + window.scrollY - 76;
    window.scrollTo({ top: top, behavior: 'smooth' });
  }

  // ── Départ : préremplissage depuis les pages de ville et les annuaires ──
  try {
    var q = new URLSearchParams(location.search);
    var m = q.get('metier');
    if (m === 'menage' || m === 'photographe' || m === 'depannage') st.metier = m;
    if (q.get('ville')) st.ville = q.get('ville').slice(0, 80);
    var ty = q.get('type');
    if (ty && ETABS.some(function(e){ return e.k === ty; })) st.etablissement = ty;
    if (st.metier) step = !st.etablissement ? 1 : st.ville ? 3 : 2;
  } catch (e) {}
  try { history.replaceState({ s: step }, '', location.pathname + location.search); } catch (e) {}
  render(false);
})();
</script>
<script defer src="/footer.js"></script>
<script src="/cookie-banner.js" defer></script>
<script src="/suggestions.js" defer></script>
<script src="/calendrier.js" defer></script>
</body>
</html>
`

// ── Page de suivi /ma-demande ─────────────────────────────────────────
const suivi = `${HEAD('Suivre ma demande', 'Où en est ta demande de photographe, vidéaste, équipe de ménage ou pro du dépannage.', '', 'noindex, nofollow')}
<style>
${BASE_CSS}
.wrap{max-width:860px;margin:-70px auto 60px;padding:0 clamp(16px,5vw,40px);display:grid;gap:16px;position:relative}
.card{background:#fff;border:1px solid var(--bd);border-radius:20px;padding:clamp(18px,3vw,28px);display:grid;gap:14px}
.card.main{box-shadow:0 18px 50px rgba(0,30,20,.10)}
.st{display:flex;gap:14px;align-items:flex-start}
.st .ic{width:52px;height:52px;border-radius:16px;display:grid;place-items:center;font-size:26px;flex-shrink:0;background:var(--gs);color:var(--g)}
.st .ic.wait{background:var(--amb);color:var(--ambt)}
.st h2{font-family:'Fraunces','Fraunces Fallback',serif;font-weight:400;font-size:clamp(23px,3vw,28px);line-height:1.15}
.st p{font-size:15px;color:var(--tm);line-height:1.6;margin-top:4px}
.relais{display:flex;gap:10px;align-items:center;font-size:14px;background:#FBFAF6;border:1px dashed rgba(0,76,63,.18);border-radius:13px;padding:11px 13px;color:var(--tm)}
.relais i{color:#B98900;font-size:18px}
h3{font-family:'Fraunces','Fraunces Fallback',serif;font-weight:400;font-size:19px}
.plist{display:grid;gap:8px}
@media(min-width:640px){.plist{grid-template-columns:1fr 1fr}}
.pc .state{flex-shrink:0;font-size:11.5px;font-weight:700;border-radius:999px;padding:3px 9px;background:#F2EFE8;color:var(--tm)}
.pc .state.on{background:var(--gs);color:#1e7a45}
.rows{display:grid;gap:8px;font-size:14.5px}
.rows div{display:flex;justify-content:space-between;gap:14px;border-bottom:1px dashed #EFEBE2;padding-bottom:7px}
.rows div:last-child{border-bottom:0}
.rows span:first-child{color:var(--tl)}
.rows span:last-child{font-weight:600;text-align:right}
.acts{display:flex;flex-wrap:wrap;gap:10px}
.confirm{display:grid;gap:10px;background:var(--amb);border-radius:14px;padding:14px}
.confirm p{font-size:14.5px;color:var(--ambt)}
.sk{height:120px;border-radius:20px;background:linear-gradient(90deg,#F2EFE8,#F8F6F1,#F2EFE8);background-size:200% 100%;animation:sk 1.2s infinite}
@keyframes sk{to{background-position:-200% 0}}
.small{font-size:13.5px;color:var(--tl);line-height:1.6}
.small a{color:var(--g);font-weight:600}
</style>
<script defer src="/nav.js"></script>
</head>
<body>
<header class="hero">
  <div class="s-in">
    <div class="brd"><a href="/">Accueil</a> · <a href="/trouver-un-pro">Trouver un pro</a> · <span>Ma demande</span></div>
    <span class="lbl">Suivi de ta demande</span>
    <h1 id="h1">Où en est <em>ta demande</em></h1>
  </div>
</header>
<main class="wrap" id="app"><div class="sk"></div><div class="sk" style="height:200px"></div></main>
<script>
(function(){
  var APP = 'https://app.guidhote.fr';
  var app = document.getElementById('app');
  var t = ''; try { t = new URLSearchParams(location.search).get('t') || ''; } catch (e) {}
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]; }); }
  function day(iso){ try { return new Date(iso).toLocaleDateString('fr-FR', { weekday:'long', day:'numeric', month:'long', hour:'2-digit', minute:'2-digit', timeZone:'Europe/Paris' }); } catch (e) { return ''; } }
  function short(iso){ try { return new Date(iso).toLocaleDateString('fr-FR', { day:'numeric', month:'long', timeZone:'Europe/Paris' }); } catch (e) { return ''; } }
  function fail(msg){
    app.innerHTML = '<div class="card main"><div class="st"><span class="ic wait"><i class="ph-bold ph-link"></i></span><div><h2>Lien introuvable</h2><p>' + esc(msg) + '</p></div></div><div class="acts"><a class="btn" href="/trouver-un-pro">Faire une demande</a><a class="ghost" href="/contact">Écrire à Jason</a></div></div>';
  }
  if (!/^[a-f0-9]{32}$/.test(t)) return fail('Ce lien de suivi est incomplet. Ouvre-le depuis l’e-mail de confirmation de ta demande.');
  function render(v){
    var men = v.metier === 'menage';
    var annuV = men ? 'menage' : v.metier === 'depannage' ? 'depannage' : 'photographes';
    document.getElementById('h1').innerHTML = esc(v.prenom) + ', voici où en est <em>ta demande</em>';
    var ic = { envoyee:'ph-paper-plane-tilt', prise_en_main:'ph-handshake', sans_pro:'ph-hourglass-medium', fermee:'ph-check-circle', terminee:'ph-hourglass-medium' }[v.etat] || 'ph-paper-plane-tilt';
    var wait = v.etat === 'sans_pro' || v.etat === 'terminee';
    var h = '<div class="card main"><div class="st"><span class="ic' + (wait ? ' wait' : '') + '"><i class="ph-bold ' + ic + '"></i></span><div><h2>' + esc(v.titre) + '</h2><p>' + esc(v.texte) + '</p></div></div>' +
      (v.relais ? '<div class="relais"><i class="ph-bold ph-clock"></i><span>Relais prévu à partir du ' + esc(day(v.relais)) + ', si personne ne l’a prise en main.</span></div>' : '') + '</div>';
    if (v.pros.length) {
      h += '<div class="card"><h3>' + (v.pros.length > 1 ? 'Les ' + v.pros.length + ' ' + (men ? 'équipes' : 'pros') + ' qui l’ont reçue' : (men ? 'L’équipe qui l’a reçue' : 'Le pro qui l’a reçue')) + '</h3><div class="plist">' +
        v.pros.map(function(p){
          var photo = p.photo && /^https:\\/\\//.test(p.photo) ? ' style="background-image:url(\\'' + esc(p.photo) + '\\')"' : '';
          return '<a class="pc" href="' + esc(p.href) + '" target="_blank" rel="noopener"><span class="av"' + photo + '>' + (photo ? '' : esc(p.initiales)) + '</span><span class="tx"><b>' + esc(p.nom) + '</b><small>' + esc(p.metier) + (p.recue ? ' · reçue le ' + esc(short(p.recue)) : '') + '</small></span><span class="state' + (p.priseEnMain ? ' on' : '') + '">' + (p.priseEnMain ? 'Prise en main' : 'Reçue') + '</span></a>';
        }).join('') + '</div><p class="small">« Prise en main » : le pro a ouvert ta demande dans son espace. Sa réponse arrive directement dans ta boîte e-mail.</p></div>';
    }
    h += '<div class="card"><h3>Ta demande</h3><div class="rows">' + v.besoin.map(function(r){ return '<div><span>' + esc(r[0]) + '</span><span>' + esc(r[1]) + '</span></div>'; }).join('') + '<div><span>Envoyée le</span><span>' + esc(short(v.creee)) + '</span></div></div></div>';
    if (v.etat !== 'fermee') {
      h += '<div class="card" id="close"><h3>Tu as trouvé ton ' + (men ? 'équipe' : 'pro') + ' ?</h3><p class="small">Dis-le ici : ta demande ne partira plus chez d’autres pros.</p><div class="acts"><button type="button" class="btn" id="found"><i class="ph-bold ph-check-circle"></i>J’ai trouvé mon ' + (men ? 'équipe' : 'pro') + '</button><a class="ghost" href="/annuaires/' + annuV + '">Voir l’annuaire</a></div></div>';
    }
    h += '<p class="small">Garde ce lien, il est aussi dans ton e-mail de confirmation. Une question ? <a href="/contact">Écris à Jason</a>.</p>';
    app.innerHTML = h;
    var f = document.getElementById('found');
    if (f) f.onclick = function(){
      var box = document.getElementById('close');
      box.innerHTML = '<div class="confirm"><p>Ta demande sera fermée : plus aucun autre pro ne la recevra. Ceux qui l’ont déjà peuvent encore te répondre.</p><div class="acts"><button type="button" class="btn" id="yes">Oui, fermer ma demande</button><button type="button" class="ghost" id="no">Annuler</button></div><p class="small" id="cerr" style="color:#a01818"></p></div>';
      document.getElementById('no').onclick = function(){ render(v); };
      document.getElementById('yes').onclick = function(){
        this.disabled = true;
        fetch(APP + '/api/demandes/suivi', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ t: t, action: 'trouve' }) })
          .then(function(r){ return r.json().then(function(b){ if (!r.ok) throw new Error(b.error || 'Impossible pour le moment.'); return b; }); })
          .then(function(nv){ if (nv && nv.etat) render(nv); })
          .catch(function(x){ document.getElementById('cerr').textContent = x.message; });
      };
    };
  }
  fetch(APP + '/api/demandes/suivi?t=' + t)
    .then(function(r){ return r.json().then(function(b){ if (!r.ok) throw new Error(b.error || 'Suivi indisponible pour le moment.'); return b; }); })
    .then(render)
    .catch(function(x){ fail(x.message); });
})();
</script>
<script defer src="/footer.js"></script>
<script src="/cookie-banner.js" defer></script>
</body>
</html>
`

fs.mkdirSync(path.join(ROOT, 'trouver-un-pro'), { recursive: true })
fs.writeFileSync(path.join(ROOT, 'trouver-un-pro', 'index.html'), html, 'utf8')
// Accueil (31/10/2026) : même liste de villes pour le champ « Dans quelle ville ? » de la carte « Qu'est-ce qui t'amène ? »
{
  const idx = path.join(ROOT, 'index.html')
  const home = fs.readFileSync(idx, 'utf8')
  const dl = `<datalist id="villes">${cities.map(c => `<option value="${esc(c)}">`).join('')}</datalist>`
  if (/<datalist id="villes">[\s\S]*?<\/datalist>/.test(home)) fs.writeFileSync(idx, home.replace(/<datalist id="villes">[\s\S]*?<\/datalist>/, dl), 'utf8')
}
fs.mkdirSync(path.join(ROOT, 'ma-demande'), { recursive: true })
fs.writeFileSync(path.join(ROOT, 'ma-demande', 'index.html'), suivi, 'utf8')
console.log(`[trouver-un-pro] pages écrites (${cities.length} villes proposées) : /trouver-un-pro, /ma-demande`)
