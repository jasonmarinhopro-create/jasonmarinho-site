// Styles de « Mes clients » (23/12/2026), en plus de HH_CSS, PP_CSS et
// FEUILLE_CSS. CSS constant, injecté par InlineStyle.
export const CC_CSS = `
.cc button{font-family:inherit}
.cc-hero .mn-b{margin-top:20px}
.cc-hero .pp-stats .pp-n{font-size:32px;white-space:nowrap}
.cc-hero .tel{display:none}.cc-hero .pp-stats.seul{justify-self:end;width:auto;min-width:220px}
.cc-ex{justify-self:center;width:min(400px,100%);box-sizing:border-box;padding:22px 24px;border-radius:20px;background:#fff;color:#0B1D16;transform:rotate(1.6deg);box-shadow:0 24px 44px -18px rgba(0,0,0,.5);animation:ccPose .7s cubic-bezier(.2,.8,.2,1) both}
@keyframes ccPose{from{opacity:0;transform:rotate(6deg) translateY(26px)}}
.cc-ex .t{display:flex;align-items:center;gap:13px}.cc-ex .t b{display:block;font-family:var(--font-fraunces),serif;font-weight:400;font-size:21px}.cc-ex .t small{display:block;font-size:13px;color:#54635B}.cc-ex .t>small{margin-left:auto;align-self:flex-start}
.cc-ex .p{display:flex;flex-wrap:wrap;gap:6px;margin-top:16px}.cc-ex .p span{display:inline-flex;align-items:center;gap:6px;padding:6px 11px;border-radius:99px;background:#F0F5F1;font-size:13px}.cc-ex .p span:first-child{background:#FFD56B}
.cc-av{width:42px;height:42px;border-radius:50%;flex-shrink:0;display:grid;place-items:center;background:var(--tile-bg);color:var(--accent-text);font-weight:600;font-size:15px}
.cc-av.v{background:#004C3F;color:#FFD56B}
/* À recontacter */
.cc-rec{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:14px}
.cc-rec>div{display:flex;align-items:center;gap:12px;padding:12px 12px 12px 14px;border-radius:16px;background:color-mix(in srgb,#FFD56B 20%,var(--panel-bg));min-width:0}
.cc-rec .o{flex:1;min-width:0;min-height:44px;padding:0;border:none;background:none;text-align:left;cursor:pointer;color:var(--text)}
.cc-rec b,.cc-rec small{display:block}.cc-rec b{font-weight:600;font-size:14.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cc-rec small{font-size:13px;line-height:1.35;color:var(--text-2)}
.cc-rec .mn-b{padding:0 16px;background:var(--panel-bg);color:var(--accent-text)}
.cc-rec.un{grid-template-columns:minmax(0,1fr)}.cc-rec.deux{grid-template-columns:repeat(2,minmax(0,1fr))}
/* Liste et client ouvert */
.cc-two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.45fr);gap:10px}
.cc-two>.hh-c{display:flex;flex-direction:column}
.cc-find{display:flex;align-items:center;gap:10px;min-height:46px;padding:0 16px;border-radius:99px;background:var(--tile-bg);color:var(--text-3)}.cc-find:focus-within{box-shadow:0 0 0 2px var(--accent-text)}
.cc-find input{flex:1;min-width:0;border:none;outline:none;background:none;font:inherit;font-size:16px;color:var(--text)}
.cc-tabs{margin-top:10px}.cc-tabs button{min-height:36px}.cc-tabs button span{margin-left:4px;opacity:.7}
.cc-li{list-style:none;margin:10px 0 0;padding:0;display:grid;grid-template-columns:minmax(0,1fr);gap:2px}
.cc-li button{display:flex;align-items:center;gap:13px;width:100%;min-height:62px;padding:9px 12px;border:none;border-radius:16px;background:none;color:var(--text);text-align:left;cursor:pointer;transition:background .2s}
.cc-li li{display:flex;align-items:center;min-width:0}.cc-li .fl,.cc-li li>.mn-b{display:none}
.cc-li button:hover,.cc-li button.on{background:var(--tile-bg)}.cc-li button:hover .cc-av:not(.v){background:var(--panel-bg)}.cc-li button.on .cc-av{background:#004C3F;color:#FFD56B}
.cc-li .x{flex:1;min-width:0}.cc-li b{display:flex;align-items:center;gap:7px;font-weight:600;font-size:15px}.cc-li b span,.cc-li small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cc-li b svg{color:#D69A00;flex-shrink:0}.cc-li small{display:block;font-size:13px;color:var(--text-3)}
.cc-li em{font-family:var(--font-fraunces),serif;font-style:normal;font-size:17px;white-space:nowrap;color:var(--text)!important}
.cc-plus small{display:block;font-weight:400;font-size:13.5px;color:var(--text-2)}.cc-plus.grand{flex-direction:column;text-align:center;padding:22px}
.cc-plus{flex:1;display:flex;align-items:center;justify-content:center;gap:10px;min-height:60px;margin-top:10px;border:2px dashed var(--border);border-radius:16px;background:none;color:var(--accent-text);font-size:14.5px;font-weight:600;cursor:pointer;transition:background .2s}.cc-plus:hover{background:var(--tile-bg)}
.cc-back{display:none;align-items:center;gap:7px;min-height:44px;padding:0 10px 0 2px;border:none;background:none;color:var(--accent-text);font-size:16px;font-weight:600;cursor:pointer;justify-self:start}
.cc-top{display:flex;align-items:flex-start;justify-content:space-between;gap:12px 20px;flex-wrap:wrap}
.cc-top h2{margin:0;font-family:var(--font-fraunces),serif;font-weight:400;font-size:28px;line-height:1.2;letter-spacing:-.01em;color:var(--text);overflow-wrap:anywhere;flex:1 1 200px;min-width:0}
.cc-top .hh-tabs button{min-height:36px}
.cc-det .mn-acts{margin-top:14px}
.cc-inf{display:flex;align-items:center;gap:15px;margin-top:14px;padding:13px 14px 13px 17px;border-radius:16px;background:var(--tile-bg)}.cc-inf>svg{color:var(--accent-text);flex-shrink:0}
.cc-inf>div{flex:1;min-width:0;font-size:15px;line-height:1.45;color:var(--text);overflow-wrap:anywhere}.cc-inf small{display:block;font-size:13.5px;color:var(--text-2)}
.cc-inf .mn-b{padding:0 15px;background:var(--panel-bg);color:var(--accent-text)}
.cc-hist{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin-top:22px}.cc-hist .hh-ct{margin:0}.cc-hist em{font-family:var(--font-fraunces),serif;font-style:normal;font-size:19px;color:var(--text)!important;white-space:nowrap}
.cc-fil{list-style:none;margin:14px 0 0;padding:0}
.cc-fil li{display:grid;grid-template-columns:26px minmax(0,1fr);gap:14px;padding-bottom:18px;position:relative}.cc-fil li:not(:last-child)::before{content:"";position:absolute;left:12px;top:26px;bottom:0;width:2px;background:var(--line-soft)}
.cc-fil i{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:var(--tile-bg);color:var(--accent-text)}.cc-fil .devis i{background:#004C3F;color:#FFD56B}.cc-fil .avis i,.cc-fil .attente i{background:#FFD56B;color:#2E2300}
.cc-fil div{font-size:14.5px;line-height:1.45;color:var(--text-2);overflow-wrap:anywhere;padding-top:2px}.cc-fil b{display:block;font-weight:600;font-size:15px;color:var(--text)}.cc-fil a{color:inherit;text-decoration:none}.cc-fil a:hover b{text-decoration:underline;text-underline-offset:3px}.cc-fil small{display:block;font-size:13px;color:var(--text-3)}
.cc-note{flex:1;display:flex;flex-direction:column;gap:6px;margin-top:6px;font-size:13.5px;font-weight:600;color:var(--text-2)}.cc-note textarea{flex:1;min-height:92px;resize:vertical;line-height:1.5}.cc-note span{display:flex;justify-content:space-between;gap:10px}.cc-note em{font-style:normal;color:var(--accent-text)!important}
.cc-sup{align-self:flex-start;margin-top:8px}
.cc-rien{padding:26px 10px;text-align:center;font-size:14.5px;color:var(--text-2)}
/* Compte tout neuf */
.cc-neuf{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr) minmax(0,1fr);gap:10px}.cc-neuf>.hh-c{display:flex;flex-direction:column}.cc-neuf .mn-b{align-self:flex-start;margin-top:auto}.cc-neuf .hh-note{font-size:14px;margin-bottom:16px}
.cc-colle{flex:1;min-height:92px;margin:14px 0;resize:none;border:2px dashed var(--border);line-height:1.6}
.cc-mini{flex:1;display:grid;align-content:center;gap:8px;list-style:none;margin:0 0 16px;padding:0}.cc-mini li{display:flex;align-items:center;gap:11px;padding:10px 13px;border-radius:14px;background:var(--tile-bg);font-size:13.5px;color:var(--text)}.cc-mini li.y{background:color-mix(in srgb,#FFD56B 24%,var(--panel-bg))}.cc-mini svg{color:var(--accent-text);flex-shrink:0}
/* Fenêtres */
.cc-lus{list-style:none;margin:0;padding:0;display:grid;gap:6px;max-height:230px;overflow-y:auto}.cc-lus li{display:flex;align-items:center;gap:11px;padding:9px 13px;border-radius:14px;background:var(--tile-bg);font-size:14px;color:var(--text)}.cc-lus div{min-width:0;flex:1;overflow-wrap:anywhere}.cc-lus small{display:block;font-size:13px;color:var(--text-3)}.cc-lus li.dbl{background:none;color:var(--text-3)}.cc-lus li.dbl svg{visibility:hidden}.cc-lus svg{color:var(--accent-text);flex-shrink:0}
.cc-choix{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.cc-choix button{min-height:46px;border:1px solid var(--border);border-radius:14px;background:none;color:var(--text);font:inherit;font-size:14.5px;cursor:pointer}.cc-choix button.on{background:#004C3F;border:1px solid #004C3F;color:#fff;font-weight:600}
@media (max-width:1000px){.cc-neuf{grid-template-columns:minmax(0,1fr)}.cc-rec{grid-template-columns:minmax(0,1fr)!important}}
@media (max-width:860px){
.cc-two{grid-template-columns:minmax(0,1fr)}.cc-two>.cc-det{display:none}
.cc.ouvert>.cc-hero.plein.hh-hero,.cc.ouvert>.cc-card,.cc.ouvert .cc-liste{display:none}.cc.ouvert .cc-det{display:flex}.cc.ouvert .cc-back{display:inline-flex}
.cc-hero.plein.hh-hero{display:flex;flex-direction:row;align-items:center;justify-content:space-between;gap:14px;padding:22px}.cc-hero.plein .mn-b{margin:0;flex-shrink:0;min-height:50px;border-radius:17px}.cc-hero.plein .pp-stats,.cc-hero.plein .ordi{display:none}.cc-hero.plein .tel{display:block}.cc-hero.plein .hh-h1{font-size:32px}.cc-hero.plein p{margin-top:5px}.cc-hero .hh-h1{overflow-wrap:normal}
.cc-tabs button,.cc-top .hh-tabs button{min-height:44px;font-size:14px;padding:0 15px}
.cc-top h2{flex:1 1 100%;font-size:30px}.cc-top .hh-tabs{width:100%}.cc-top .hh-tabs button{flex:1;padding:0 8px}
.cc-det .cc-tri{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}.cc-tri .mn-b{padding:0 8px;min-height:50px;border-radius:16px;font-size:15px}
.cc-li li{border-top:1px solid var(--line-soft)}.cc-li li:first-child{border-top:none}.cc-li button{flex:1;min-width:0;min-height:68px;padding:10px 4px;border-radius:0}.cc-li .fl{display:block;color:var(--text-3);flex-shrink:0}.cc-li li>.mn-b{display:inline-flex;padding:0 14px;background:var(--tile-bg);color:var(--accent-text)}.cc-li li:has(>.mn-b) .fl,.cc-li li:has(>.mn-b) em{display:none}.cc-li button.on{background:none}.cc-li button.on .cc-av:not(.v){background:var(--tile-bg);color:var(--accent-text)}
.cc-li b{font-size:16px;line-height:1.3}.cc-li b span,.cc-li small,.cc-rec b{white-space:normal;overflow-wrap:anywhere}.cc-li small,.cc-rec small{font-size:14px}.cc-rec b{font-size:15.5px}
.cc-rec .cc-av{display:none}
.cc .pp-more{min-height:44px;font-size:15px;justify-content:center;width:100%}
.cc-neuf .mn-b{width:100%;min-height:50px;font-size:15px}
.cc-ex{transform:none;animation:none;padding:20px}.cc-ex .p{gap:5px}.cc-ex .p span{font-size:12.5px;padding:6px 9px;gap:4px}
}
@media (max-width:360px){.cc-tri .mn-b svg{display:none}}
@media (prefers-reduced-motion:reduce){.cc-ex{animation:none}}
`
