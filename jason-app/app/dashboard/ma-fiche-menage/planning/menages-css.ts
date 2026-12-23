// Styles de « Mes ménages » (23/12/2026), en plus de HH_CSS et PP_CSS. CSS
// constant, injecté par InlineStyle. Rien à faire glisser sur le côté, boutons
// de 44 px au moins (règle de Jason pour toutes les pages sur téléphone).
export const MN_CSS = `
.mn button{font-family:inherit}
.mn-b{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 18px;border:none;border-radius:999px;font-size:14px;font-weight:600;cursor:pointer;text-decoration:none;white-space:nowrap;box-sizing:border-box;transition:filter .2s,transform .2s;font-family:inherit}
.mn-b:hover{filter:brightness(1.05);transform:translateY(-1px)}.mn-b:disabled{opacity:.6;cursor:default;transform:none}
.mn-b.y{background:#FFD56B;color:#2E2300}.mn-b.g{background:#004C3F;color:#fff}.mn-b.l{background:var(--accent-bg);color:var(--accent-text)}.mn-b.v{background:rgba(255,255,255,.14);color:#fff}
.mn-b svg{flex-shrink:0}
.mn-acts{display:flex;gap:8px;flex-wrap:wrap}
.mn-lien{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0;border:none;background:none;color:var(--text-3);font-size:13.5px;text-decoration:underline;text-underline-offset:3px;cursor:pointer}.mn-lien:hover{color:var(--text)}
.mn-err{margin:0;padding:12px 14px;border-radius:14px;background:var(--danger-bg);color:var(--danger-text);font-size:14px;line-height:1.45}
/* Haut de page */
.mn-hero small{display:block;font-size:14.5px;color:rgba(255,255,255,.82)}
.mn-hero .hh-h1{margin-top:4px;overflow-wrap:anywhere}
.mn-hero .mn-acts{margin-top:20px}
.mn-rush{display:inline-flex;align-items:center;gap:7px;margin-top:8px;color:#FFD56B;font-size:15px;font-weight:600}
.mn-fil{display:grid;gap:8px;list-style:none;margin:0;padding:0}
.mn-fil li{display:grid;grid-template-columns:78px minmax(0,1fr) auto;align-items:center;gap:12px;padding:13px 16px;border-radius:16px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.08);animation:mnIn .5s cubic-bezier(.2,.8,.2,1) backwards;animation-delay:calc(var(--n)*90ms)}
.mn-fil li.on{background:#FFD56B;border:1px solid #FFD56B;color:#2E2300}.mn-fil li.ok{opacity:.62}
.mn-fil .h{font-family:var(--font-fraunces),serif;font-weight:300;font-size:22px;line-height:1.1;white-space:nowrap}.mn-fil .h i{display:block;font-family:var(--font-outfit),sans-serif;font-style:normal;font-weight:400;font-size:12.5px;opacity:.85;margin-bottom:2px}
.mn-fil b,.mn-fil span.s{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mn-fil b{font-weight:600;font-size:14.5px}.mn-fil span.s{font-size:13px;opacity:.8}
@keyframes mnIn{from{opacity:0;transform:translateX(18px)}}
.mn-colle{display:flex;align-items:center;gap:8px;margin-top:20px;padding:6px 6px 6px 18px;border-radius:999px;background:#fff;color:#0B1D16;max-width:470px}.mn-colle:focus-within{box-shadow:0 0 0 3px #FFD56B}
.mn-colle input{flex:1;min-width:0;border:none;outline:none;background:none;font:inherit;font-size:16px;color:#0B1D16}.mn-colle svg{flex-shrink:0;color:#54635B}.mn-colle .mn-b svg{color:inherit}
.mn-hero .mn-err{margin-top:12px;max-width:470px;box-sizing:border-box}
/* Semaine */
.mn-days{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:8px;margin-top:16px}
.mn-day{display:flex;flex-direction:column;align-items:stretch;gap:5px;min-height:142px;padding:13px 11px 11px;border:none;border-radius:16px;background:var(--tile-bg);color:var(--text);text-align:left;cursor:pointer;min-width:0;transition:background .2s,box-shadow .2s}
.mn-day:hover{background:var(--accent-bg)}
.mn-day.auj{box-shadow:inset 0 0 0 2px var(--accent-text)}
.mn-day.on{background:#004C3F;color:#fff}
.mn-day .j{font-size:13px;opacity:.75}.mn-day .j i{display:none}.mn-day .n{font-family:var(--font-fraunces),serif;font-size:26px;line-height:1.1}.mn-day.on .n{color:#FFD56B}
.mn-day .m{margin-top:auto;display:grid;gap:5px}
.mn-day .m span{display:block;padding:5px 9px;border-radius:9px;background:var(--panel-bg);font-size:12.5px;line-height:1.35;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mn-day .m span.r{background:#FFD56B;color:#2E2300;font-weight:600}.mn-day .m span.ok{opacity:.6}.mn-day.on .m span{background:rgba(255,255,255,.15)}.mn-day.on .m span.r{background:#FFD56B}
.mn-day .m em{font-style:normal;color:inherit!important;font-size:12.5px;opacity:.7}
.mn-day .p{display:none}
/* Jour et plannings */
.mn-two{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);gap:10px}
.mn-two>.hh-c{display:flex;flex-direction:column}
.mn-li{list-style:none;margin:8px 0 0;padding:0}
.mn-li>li{display:grid;grid-template-columns:86px minmax(0,1fr) auto;gap:6px 16px;align-items:center;padding:16px 0;border-top:1px solid var(--line-soft)}.mn-li>li:first-child{border-top:none}
.mn-li .h{font-family:var(--font-fraunces),serif;font-size:22px;line-height:1.2;color:var(--accent-text);white-space:nowrap}.mn-li .h small{display:block;font-family:var(--font-outfit),sans-serif;font-size:13px;color:var(--text-3)}
.mn-li b{display:block;font-weight:600;font-size:15.5px;color:var(--text);overflow-wrap:anywhere}.mn-li .a{display:block;font-size:13.5px;line-height:1.45;color:var(--text-2);overflow-wrap:anywhere}
.mn-li a.a{color:var(--accent-text);text-decoration:underline;text-underline-offset:3px;padding:3px 0;width:fit-content}
.mn-li .no{display:inline-block;margin-top:7px;padding:7px 12px;border-radius:11px;background:color-mix(in srgb,#FFD56B 26%,var(--panel-bg));color:var(--text);font-size:13.5px;line-height:1.45}
.mn-li .rj{display:flex;align-items:center;gap:5px;margin-top:5px;font-size:13px;font-weight:600;color:var(--ton-ambre-fonce)}
.mn-li .fin{display:flex;flex-direction:column;align-items:flex-end}
.mn-ok{display:inline-flex;align-items:center;gap:6px;font-size:14px;font-weight:600;color:var(--accent-text);white-space:nowrap}
.mn-ph{display:flex;gap:7px;flex-wrap:wrap;margin-top:9px}.mn-ph a,.mn-ph img{display:block;width:62px;height:50px;border-radius:11px}.mn-ph img{object-fit:cover}
.mn-rien{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center;padding:26px 10px;font-size:14.5px;line-height:1.5;color:var(--text-2)}
.mn-seul{display:none}
.mn-cl{list-style:none;margin:8px 0 0;padding:0}.mn-cl li{display:flex;align-items:center;gap:13px;padding:10px 0}
.mn-cl .r{width:42px;height:42px;border-radius:50%;flex-shrink:0;display:grid;place-items:center;background:var(--tile-bg);color:var(--accent-text);font-weight:600}.mn-cl .r.x{background:#FFD56B;color:#2E2300}
.mn-cl div{flex:1;min-width:0}.mn-cl b{display:block;font-weight:600;font-size:14.5px;color:var(--text);overflow-wrap:anywhere}.mn-cl small{display:block;font-size:13px;line-height:1.4;color:var(--text-3)}
.mn-pied{flex:1;display:grid;gap:8px;padding-top:14px}
.mn-pied button,.mn-plus{display:grid;grid-template-columns:auto minmax(0,1fr);gap:0 16px;align-items:center;align-content:center;min-height:68px;padding:13px 18px;border:none;border-radius:18px;background:var(--tile-bg);color:var(--text);text-align:left;cursor:pointer;transition:background .2s}.mn-pied button:hover,.mn-plus:hover{background:var(--accent-bg)}
.mn-pied svg,.mn-plus svg{grid-row:1/3;color:var(--accent-text)}.mn-pied b,.mn-plus b{align-self:end;font-weight:600;font-size:15px}.mn-pied small,.mn-plus small{align-self:start;font-size:13px;line-height:1.4;color:var(--text-2)}
.mn-plus{flex:1;width:100%;box-sizing:border-box;grid-template-columns:auto auto;justify-content:center;margin-top:10px;background:none;border:2px dashed var(--border)}
.mn-hero .mn-mot{display:block;width:fit-content;margin-top:12px;padding:9px 14px;border-radius:12px;background:rgba(255,255,255,.12);font-size:14px;line-height:1.45;color:#fff}
/* Compte tout neuf */
.mn-bulle{margin:14px 0 16px;white-space:pre-line;overflow-wrap:anywhere;padding:16px 18px;border-radius:4px 18px 18px 18px;background:#DDF3E1;color:#0B2B1E;font-size:15px;line-height:1.55}
[data-theme="amoled"] .mn-bulle,:root:not([data-theme="light"]) .mn-bulle{background:#12382B;color:#E8F4EC}
/* Formulaire et fenêtres */
.mn-f{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.mn-f .w{grid-column:1/-1}
.mn-f label,.mn-f .lb{display:grid;gap:5px;font-size:13.5px;font-weight:600;color:var(--text-2);min-width:0}
.mn-in{width:100%;box-sizing:border-box;min-height:48px;padding:11px 15px;border-radius:14px;border:1px solid var(--border);background:var(--bg);color:var(--text);font:inherit;font-weight:400;font-size:16px}.mn-in:focus{outline:2px solid var(--accent-text);outline-offset:1px}
.mn-sw{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:48px;padding:8px 14px;border:none;border-radius:14px;background:var(--tile-bg);color:var(--text);font-size:14.5px;text-align:left;cursor:pointer}
.mn-sw i{width:44px;height:26px;border-radius:99px;background:var(--border);position:relative;flex-shrink:0;transition:background .2s}.mn-sw i::after{content:"";position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:left .2s}.mn-sw[aria-checked="true"] i{background:#004C3F}.mn-sw[aria-checked="true"] i::after{left:21px;background:#FFD56B}
.mn-voile{position:fixed;inset:0;z-index:200;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(0,26,17,.5);animation:mnVoile .2s}
.mn-feuille{width:min(520px,100%);max-height:100%;overflow-y:auto;box-sizing:border-box;padding:24px;border-radius:24px;background:var(--floating-surface,var(--panel-bg));color:var(--text);display:grid;gap:16px;box-shadow:0 30px 70px -20px rgba(0,26,17,.5);animation:mnUp .3s cubic-bezier(.2,.8,.2,1);font-family:var(--font-outfit),sans-serif}.mn-feuille:focus{outline:none}
.mn-feuille h3{margin:0;font-family:var(--font-fraunces),serif;font-weight:400;font-size:24px;line-height:1.2;overflow-wrap:anywhere}
.mn-tete{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}.mn-tete button{flex-shrink:0;min-height:44px;margin:-8px -8px 0 0;padding:0 12px;border:none;border-radius:99px;background:var(--tile-bg);color:var(--text);font:inherit;font-size:14px;font-weight:600;cursor:pointer}
.mn-feuille p{margin:0;font-size:14.5px;line-height:1.5;color:var(--text-2)}
.mn-photos{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.mn-photos>*{position:relative;aspect-ratio:1;border-radius:16px;overflow:hidden}.mn-photos img{width:100%;height:100%;object-fit:cover;display:block}
.mn-photos button{position:absolute;inset:auto 0 0;min-height:30px;border:none;background:rgba(0,30,22,.72);color:#fff;font:inherit;font-size:12.5px;font-weight:600;cursor:pointer}
.mn-photos label{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;border:2px dashed #F2B92E;background:color-mix(in srgb,#FFD56B 14%,transparent);cursor:pointer;font-size:13.5px;font-weight:600;text-align:center;box-sizing:border-box}.mn-photos.zero label{grid-column:1/-1;aspect-ratio:auto;min-height:120px;font-size:15.5px}
.mn-etapes{margin:0;padding:0;list-style:none;display:grid;gap:12px;align-content:center;flex:1;margin-bottom:18px;font-size:14.5px;line-height:1.45;color:var(--text-2)}.mn-etapes li{display:flex;gap:11px}.mn-etapes i{width:26px;height:26px;border-radius:50%;flex-shrink:0;display:grid;place-items:center;background:var(--accent-bg);color:var(--accent-text);font-style:normal;font-size:13px;font-weight:600}
@keyframes mnVoile{from{opacity:0}}@keyframes mnUp{from{opacity:0;transform:translateY(40px)}}
@media (max-width:1000px){.mn-two{grid-template-columns:minmax(0,1fr)}}
@media (max-width:860px){
.mn-hero.plein .mn-fil{display:none}.mn-hero .mn-acts .mn-b{flex:1 1 auto;min-height:52px;font-size:15.5px;border-radius:17px}.mn-hero .mn-acts .mn-b.y{flex-grow:2}
.mn-bar .hh-tabs button{min-height:44px;font-size:14px;padding:0 16px}
.mn-li>li.haut{display:none}.mn-seul{display:block}
.mn-days{gap:2px}.mn-day{align-items:center;gap:3px;min-height:82px;padding:10px 0 8px;background:none;text-align:center}.mn-day .j b,.mn-day .m{display:none}.mn-day .j i{display:inline;font-style:normal}.mn-day .n{font-size:23px}
.mn-day .p{display:flex;gap:3px;height:8px;margin-top:3px}.mn-day .p i{width:7px;height:7px;border-radius:50%;background:#7FB3A3}.mn-day .p i.r{background:#F2B92E}
.mn-feuille .mn-acts .mn-b,.mn-neuf .mn-acts .mn-b{flex:1 1 auto;min-height:50px;font-size:15px}
}
@media (max-width:620px){
.mn-bar{align-items:stretch}.mn-bar .hh-tabs{width:100%}.mn-bar .hh-tabs button{flex:1;min-height:44px;font-size:14px}
.mn-li>li{grid-template-columns:66px minmax(0,1fr);gap:6px 12px}.mn-li .h{font-size:20px}.mn-li .fin{grid-column:1/-1;align-items:stretch}.mn-li .fin .mn-ok{min-height:32px;padding-left:78px}.mn-li .fin .mn-lien{padding-left:78px}.mn-li .fin .mn-b{min-height:50px;font-size:15.5px;border-radius:16px}.mn-li a.a{padding:12px 0}
.mn-li b{font-size:16.5px}.mn-li .a{font-size:14.5px}
.mn-f{grid-template-columns:minmax(0,1fr)}
.mn-colle{border-radius:20px;flex-wrap:wrap;padding:12px 14px}.mn-colle .mn-b{width:100%;border-radius:14px;min-height:50px;font-size:15.5px}
.mn-voile{align-items:flex-end;padding:0}.mn-feuille{width:100%;max-height:92vh;border-radius:26px 26px 0 0;padding:22px 20px calc(22px + env(safe-area-inset-bottom,0px))}
.mn-tip.pp-tip{flex-wrap:wrap}.mn-tip .mn-b{width:100%}
}
@media (max-width:380px){.mn-photos{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media (prefers-reduced-motion:reduce){.mn-fil li,.mn-voile,.mn-feuille{animation:none}.mn-b,.mn-b:hover{transition:none;transform:none}}
`
