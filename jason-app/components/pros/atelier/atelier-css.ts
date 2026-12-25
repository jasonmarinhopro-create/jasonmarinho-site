// Styles de « Ma fiche » des pros (23/12/2026) : la fiche en vrai, avec un
// bouton « Modifier » sur chaque partie. En plus de HH_CSS. CSS constant,
// injecté par InlineStyle. Téléphone d'abord : jamais rien à faire glisser sur
// le côté, des mots sur les boutons, 44 px au moins (Jason, 23/12/2026).
export const AT_CSS = `
.at{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;padding:20px var(--dash-page-px) 48px;width:100%;box-sizing:border-box;font-family:var(--font-outfit),sans-serif}
.at button{font-family:inherit}
.at h1,.at h2,.at h3{font-family:var(--font-fraunces),serif;font-weight:400;margin:0;color:var(--text)}
.at-b{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 18px;border:none;border-radius:999px;font-size:14px;font-weight:600;cursor:pointer;text-decoration:none;white-space:nowrap;box-sizing:border-box;transition:filter .2s,transform .2s}
.at-b:hover{filter:brightness(1.05);transform:translateY(-1px)}
.at-b.y{background:#FFD56B;color:#2E2300}.at-b.g{background:#004C3F;color:#fff}.at-b.l{background:var(--accent-bg);color:var(--accent-text)}
.at-b.v{background:rgba(255,255,255,.13);color:#fff}
.at-b svg{flex-shrink:0}
/* Barre de mise en ligne */
.at-bar{display:flex;align-items:center;gap:12px;min-height:64px;padding:9px 10px 9px 20px;border-radius:20px;font-size:14px;line-height:1.4;box-sizing:border-box}
.at-bar>.t{flex:1;min-width:0}.at-bar strong{font-weight:600}.at-bar .w{display:block;color:#FFD56B;font-size:13px;margin-top:2px}
.at-bar.dark{background:#00382E;color:#fff;box-shadow:0 16px 34px -20px rgba(0,40,30,.7)}.at-bar.dark .s{color:rgba(255,255,255,.72)}
.at-bar.calm{background:var(--panel-bg);border:1px solid var(--panel-border);color:var(--text-2)}.at-bar.calm strong{color:var(--text)}
.at-pt{width:9px;height:9px;border-radius:50%;flex-shrink:0;background:#1F8A5B}.at-pt.y{background:#FFD56B;box-shadow:0 0 0 5px rgba(255,213,107,.2)}
.at-ha{display:flex;gap:10px;flex-wrap:wrap}.at-ha:empty{display:none}
.at-ban>*{margin-bottom:0!important}.at-ban{display:grid;gap:10px}.at-ban:empty{display:none}
/* Parties (ordinateur) */
.at-parts{display:flex;gap:5px;flex-wrap:wrap;background:var(--panel-bg);border:1px solid var(--panel-border);border-radius:20px;padding:11px 12px}
.at-parts button{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 10px;border-radius:999px;border:1px solid var(--border);background:transparent;color:var(--text);font-size:13px;font-weight:500;cursor:pointer;transition:background .15s}
.at-parts button:hover{background:var(--tile-bg)}
.at-parts button.on{background:#004C3F;border:1px solid #004C3F;color:#fff}
.at-parts svg{color:var(--accent-text)}.at-parts .on svg{color:#FFD56B}
.at-parts i{width:8px;height:8px;border-radius:50%;background:#F2B92E}
/* Prochaine étape */
.at-next{display:flex;align-items:center;gap:14px;padding:13px 14px 13px 20px;border-radius:20px;background:color-mix(in srgb,#FFD56B 22%,var(--panel-bg));color:var(--text)}
.at-next>svg{flex-shrink:0;color:var(--accent-text)}.at-next>div{flex:1;min-width:0}.at-next b{display:block;font-weight:600;font-size:15px}.at-next span{display:block;font-size:13.5px;line-height:1.45;color:var(--text-2);margin-top:1px}
/* Deux colonnes */
.at-cols{display:grid;grid-template-columns:minmax(0,1.12fr) minmax(0,1fr);gap:10px;align-items:start}
.at-left{display:grid;gap:10px;min-width:0}
.at-pan{max-height:calc(100vh - var(--header-h) - 104px);min-height:min(560px,calc(100vh - var(--header-h) - 104px));display:flex;flex-direction:column;background:var(--panel-bg);border:1px solid var(--panel-border);border-radius:20px;overflow:hidden;box-sizing:border-box}
.at-pan-h{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:20px 22px 0}
.at-pan-h h2{font-size:24px;line-height:1.2}
.at-pan-c{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:8px 22px 22px;scrollbar-width:thin}
.at-pan-f{display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px;padding:12px 14px;border-top:1px solid var(--line-soft)}.at-pan-f.un{grid-template-columns:minmax(0,1fr)}
.at-pan-f .at-b,.at-pied .at-b{overflow:hidden}.at-pan-f .at-b span,.at-pied .at-b span{overflow:hidden;text-overflow:ellipsis}
.at-dit{margin:0 0 18px;font-size:14.5px;line-height:1.55;color:var(--text-2)}
.at-corps{display:flex;flex-direction:column;gap:20px}
.at-err{margin:0 0 16px;padding:12px 14px;border-radius:14px;background:var(--danger-bg);color:var(--danger-text);font-size:14px;line-height:1.45}
/* Barre et panneau qui suivent la page (ordinateur). La zone .dash-main est en
   overflow hidden : elle bloque tout élément collant et poussait la barre 54 px
   trop bas, par-dessus les parties (25/12/2026). clip coupe pareil sans bloquer. */
@supports (overflow:clip) and selector(:has(a)){.dash-main:has(.at){overflow:clip visible!important}.at-bar{position:sticky;top:calc(var(--header-h) + 10px);z-index:30}.at-pan{position:sticky;top:calc(var(--header-h) + 84px)}.at-bar::before{content:"";position:absolute;left:0;right:0;top:-11px;height:10px;background:var(--frame-bg)}}
/* La fiche */
.at-fiche{background:var(--panel-bg);border:1px solid var(--panel-border);border-radius:20px;overflow:hidden}
.at-cov{position:relative;min-height:230px;display:flex;flex-direction:column;justify-content:flex-end;padding:62px 22px 22px;box-sizing:border-box;background:linear-gradient(135deg,#E3ECE5,#BFD5C9);background-size:cover;background-position:center;color:#fff}
.at-cov.ph::before{content:"";position:absolute;inset:0;background:linear-gradient(transparent 25%,rgba(0,30,22,.82))}
.at-cov>*{position:relative}.at-stat{pointer-events:none}
.at-cov.no{color:#0B1D16}
.at .at-cov h1{font-size:32px;font-weight:300;line-height:1.12;color:inherit;overflow-wrap:anywhere}
.at-cov p{margin:5px 0 0;font-size:14.5px;opacity:.92;line-height:1.4}
.at-id{display:flex;align-items:center;gap:13px}.at-id>div{min-width:0;flex:1}
.at-logo{width:54px;height:54px;border-radius:16px;flex-shrink:0;display:grid;place-items:center;background:#004C3F;color:#FFD56B;font-family:var(--font-fraunces),serif;font-size:20px;background-size:cover;background-position:center;border:2px solid rgba(255,255,255,.75);box-sizing:border-box}
.at-stat{position:absolute;left:18px;top:18px;display:inline-flex;align-items:center;gap:7px;padding:6px 12px;border-radius:999px;background:#fff;color:#0B1D16;font-size:13px;font-weight:600}
.at-stat .at-pt.w{background:#B7791F}
.at-mini{display:flex;gap:7px;min-width:0}.at-mini i{width:58px;height:46px;border-radius:11px;background-size:cover;background-position:center;background-color:var(--tile-bg);flex-shrink:0}.at-mini span{display:grid;place-items:center;width:58px;height:46px;border-radius:11px;background:var(--tile-bg);font-size:14px;font-weight:600;color:var(--accent-text)}
.at-bl{position:relative;padding:18px 22px 20px;border-top:1px solid var(--line-soft);scroll-margin-top:calc(var(--header-h) + 90px)}
.at-bl.top{border-top:none}
.at-bl-h{display:flex;align-items:center;gap:12px;min-height:44px}
.at-bl-h h3{font-size:20px;line-height:1.25;flex:1;min-width:0}
.at-new{display:inline-block;vertical-align:middle;margin-left:9px;padding:3px 9px;border-radius:999px;background:rgba(255,213,107,.4);color:var(--text);font-family:var(--font-outfit),sans-serif;font-size:12px;font-weight:600}
.at-bl-b{margin-top:10px;font-size:14.5px;line-height:1.6;color:var(--text-2)}.at-bl-b p{margin:0;white-space:pre-wrap;overflow-wrap:anywhere}
.at-bl.vide .in{border:2px dashed color-mix(in srgb,var(--accent-text) 34%,transparent);border-radius:18px;padding:14px 16px}.at-bl.vide{padding:14px 16px}
.at-bl.vide .at-bl-b{margin-top:4px}
.at-bl.on{background:color-mix(in srgb,#FFD56B 13%,var(--panel-bg))}.at-bl.on::after{content:"";position:absolute;inset:4px;border:2px solid #FFD56B;border-radius:16px;pointer-events:none}
/* Tout le bloc se clique : la zone du bouton couvre la partie. Pas de transform
   ni de filter sur ce bouton, ils ramèneraient la zone à sa taille. */
.at-bl .at-b,.at-bl .at-b:hover{filter:none;transform:none}.at-bl .at-b::before{content:"";position:absolute;inset:0;cursor:pointer}
.at-bl{transition:background .15s}.at-bl:active:not(.on){background:var(--tile-bg)}
@media (hover:hover){.at-bl:hover:not(.on){background:var(--tile-bg)}.at-bl:hover:not(.on) .at-tags span{background:var(--panel-bg)}.at-bl:hover .at-b.l{background:#004C3F;color:#fff}.at-id:hover{background:rgba(0,30,22,.18);box-shadow:0 0 0 8px rgba(0,30,22,.18);border-radius:10px}}
.at-tout{position:absolute!important;inset:0;width:100%;height:100%;border:none;background:none;padding:0;cursor:pointer}.at-id .at-tout{z-index:1}
.at-fms{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:9px}
.at-fm{border:1px solid var(--border);border-radius:15px;padding:13px 15px;min-width:0;font-size:13px;line-height:1.45;color:var(--text-3)}.at-fm.top{border:2px solid var(--accent-text);padding:12px 14px}
.at-fm b{display:block;font-weight:600;font-size:14.5px;color:var(--text);overflow-wrap:anywhere}.at-fm .p{font-family:var(--font-fraunces),serif;font-size:24px;line-height:1.25;color:var(--text);margin:2px 0 3px;white-space:nowrap}
.at-fm em{display:inline-block;font-style:normal;font-size:11.5px;font-weight:600;background:#FFD56B;color:#2E2300;border-radius:999px;padding:2px 9px;margin-bottom:5px}
.at-tags{display:flex;gap:7px;flex-wrap:wrap}.at-tags span{padding:6px 12px;border-radius:999px;background:var(--tile-bg);color:var(--text);font-size:13.5px}
.at-et{list-style:none;margin:0;padding:0;display:grid;gap:11px}.at-et li{display:flex;gap:12px;font-size:14px;line-height:1.45}.at-et b{display:block;font-weight:600;color:var(--text)}.at-et i{width:26px;height:26px;border-radius:50%;flex-shrink:0;display:grid;place-items:center;background:var(--accent-bg);color:var(--accent-text);font-style:normal;font-size:13px;font-weight:600}
/* Ce que voit un hôte */
.at-vue{background:var(--panel-bg);border:1px solid var(--panel-border);border-radius:20px;padding:20px 22px 22px}
.at-vue h3{font-size:20px}.at-vue>p{margin:4px 0 0;font-size:14px;line-height:1.5;color:var(--text-2)}
.at-duo{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:14px}.at-duo.seul{grid-template-columns:minmax(0,1fr)}
.at-duo small{display:block;font-size:13px;margin-bottom:7px;color:var(--text-3)}.at-duo small.ok{color:var(--accent-text);font-weight:600}
.at-carte{border-radius:18px;overflow:hidden;background:var(--bg);border:1px solid var(--border)}.at-carte.ok{box-shadow:0 0 0 3px #FFD56B}
.at-carte .im{height:118px;position:relative;overflow:hidden;background:linear-gradient(135deg,#DFE7E1,#C9D6CE);background-size:cover;background-position:center;display:grid;place-items:center;font-size:13px;color:#54635B}
.at-duo.seul .im{height:170px}
.at-carte .im svg{position:absolute;inset:0;width:100%;height:100%}
.at-carte .tx{padding:12px 15px 14px}.at-carte b{display:block;font-weight:600;font-size:15px;color:var(--text);overflow-wrap:anywhere}.at-carte .m{font-size:13px;color:var(--text-3);line-height:1.4}.at-carte .p{font-family:var(--font-fraunces),serif;font-size:19px;color:var(--text);margin-top:5px}.at-carte .p.no{font-family:inherit;font-size:13.5px;color:var(--text-3);line-height:27px}
/* Quatre questions */
.at-q{display:grid;gap:14px}.at-q fieldset{border:none;margin:0;padding:0;min-width:0;display:grid;gap:9px}
.at-q-top{display:flex;align-items:center;justify-content:space-between;font-size:14px;color:var(--text-3)}
.at-q legend{font-family:var(--font-fraunces),serif;font-weight:300;font-size:25px;line-height:1.2;color:var(--text);margin-bottom:14px;padding:0}
.at-back{display:inline-flex;align-items:center;gap:7px;min-height:44px;padding:0 8px 0 0;border:none;background:none;color:var(--accent-text);font-size:15px;font-weight:600;cursor:pointer}
.at-op{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:56px;padding:8px 18px;border-radius:17px;border:1.5px solid var(--border);background:var(--panel-bg);color:var(--text);font-size:16px;text-align:left;cursor:pointer;transition:background .15s}
.at-op:hover{background:var(--accent-bg)}.at-op.on{border:2px solid var(--accent-text);background:var(--accent-bg);font-weight:600}
.at-lien{justify-self:start;min-height:44px;border:none;background:none;padding:0;color:var(--text-3);font-size:14px;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.at-texte{border-left:3px solid #FFD56B;padding:2px 0 2px 16px}.at-texte small{font-size:13px;color:var(--text-3)}.at-texte p{margin:5px 0 0;font-size:16.5px;line-height:1.55;color:var(--text);animation:atIn .35s both}
@keyframes atIn{from{opacity:.35}}
.at-acts{display:flex;gap:8px;flex-wrap:wrap}
.at-aide{display:flex;align-items:center;gap:14px;padding:16px;border-radius:18px;background:color-mix(in srgb,#FFD56B 22%,var(--panel-bg))}.at-aide>div{flex:1;min-width:0}.at-aide b{display:block;font-weight:600;font-size:15px;color:var(--text)}.at-aide span{font-size:13.5px;color:var(--text-2)}
.at-pied,.at-ph-hero,.at-ph-top{display:none}
/* Téléphone et tablette : la fiche se descend, une partie s'ouvre en plein écran */
.at.tel{padding-bottom:110px}
.at.tel .at-bar{position:fixed;left:14px;right:14px;top:auto;bottom:calc(14px + var(--jm-tabbar-h,0px) + env(safe-area-inset-bottom,0px));z-index:60;border-radius:20px;box-shadow:0 16px 36px -12px rgba(0,40,30,.6);padding-left:18px}
html.jm-tabbar-on .at.tel .at-bar{bottom:calc(var(--jm-tabbar-h) + 24px)}
.at.tel .at-bl-h h3{font-size:21px}.at.tel .at-bl-b{font-size:15.5px}
.at.tel .at-bl .at-b{border-radius:14px;padding:0 16px;font-size:15px}
.at.tel .at-ph-top{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:44px}
.at.tel .at-ph-hero{display:block;border-radius:20px;padding:18px 20px 20px;color:#fff;background:radial-gradient(120% 120% at 100% 0,rgba(255,213,107,.2),transparent 55%),linear-gradient(150deg,#00594A,#00332A)}
.at-ph-hero small{font-size:14px;color:rgba(255,255,255,.8)}.at .at-ph-hero h2{color:#fff;font-weight:300;font-size:30px;line-height:1.12;margin-top:3px}.at-ph-hero h2 em{color:#FFD56B!important}
.at-prog{display:flex;gap:5px;margin-top:15px}.at-prog i{flex:1;height:6px;border-radius:9px;background:rgba(255,255,255,.2)}.at-prog i.on{background:#FFD56B}
.at.tel .at-edit{background:var(--panel-bg);border:1px solid var(--panel-border);border-radius:20px;padding:20px 18px}
.at.tel .at-edit input:not([type=checkbox]):not([type=radio]):not([type=range]),.at.tel .at-edit textarea,.at.tel .at-edit select{font-size:16px!important}
.at.tel .at-edit button:not([role=switch]):not(.at-op){min-height:44px;min-width:44px}
.at.tel .at-edit:has(.at-q) .at-dit{display:none}
.at.tel .at-dit{font-size:15.5px}
.at.tel .at-pied{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.6fr);gap:8px;position:fixed;left:0;right:0;bottom:0;padding:12px 14px calc(14px + env(safe-area-inset-bottom,0px));z-index:60;background:linear-gradient(transparent,var(--bg) 26%)}
.at-pied .at-b{min-height:56px;border-radius:18px;font-size:15.5px;padding:0 12px}.at-pied .at-b.l{background:var(--panel-bg);border:1px solid var(--border)}
.at.seul .at-pied{grid-template-columns:minmax(0,1fr)}
html.at-plein .jm-tb{display:none!important}
@media (max-width:600px){
.at-cov{min-height:210px;padding:62px 18px 18px}.at-bl{padding:15px 18px 18px}.at-bl.vide{padding:12px}
.at-fms{grid-template-columns:minmax(0,1fr);gap:0}.at-fm,.at-fm.top{border:none;border-top:1px solid var(--line-soft);border-radius:0;padding:11px 0;display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:12px;align-items:baseline;font-size:14px}.at-fm:first-child{border-top:none}.at-fm b{font-size:15.5px}.at-fm .p{font-size:21px;margin:0}.at-fm em{grid-column:1/-1;justify-self:start}.at-fm .d{grid-column:1/-1}
.at-next{flex-wrap:wrap;padding:16px}.at-next .at-b{width:100%;border-radius:14px;min-height:50px;font-size:15px}.at-next b{font-size:16px}.at-next span{font-size:14.5px}
.at-duo{grid-template-columns:minmax(0,1fr)}.at-vue{padding:18px}
.at-aide{flex-wrap:wrap}.at-aide .at-b{width:100%}
}
@media (prefers-reduced-motion:reduce){.at *{transition:none!important;animation:none!important}}
`
