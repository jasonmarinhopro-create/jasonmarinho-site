// Styles du Calendrier et de l'onglet Ménage (23/12/2026, maquette validée par
// Jason). Classes jc-, CSS constant injecté par InlineStyle. Les couleurs des
// canaux (jc-vars) servent aussi à Mes réservations.
export const CANAL_CSS = `
.jc-vars{--c-direct:#004C3F;--c-airbnb:#2E7A66;--c-booking:#A9D0C3;--c-driing:#7A5A00;--c-vrbo:#7D6455;--c-autre:#5F7068;
 --jc-amb:#7A5A00;--jc-ambbg:rgba(255,213,107,.38);--jc-seg:var(--panel-bg)}
[data-theme="dark"] .jc-vars,[data-theme="amoled"] .jc-vars{--c-direct:#0F7D66;--c-airbnb:#3C6B5D;--jc-amb:#F5CB62;--jc-ambbg:rgba(245,203,98,.16);--jc-seg:#2B5247}
.jc-vars .c-direct{background:var(--c-direct);color:#fff}.jc-vars .c-airbnb{background:var(--c-airbnb);color:#fff}
.jc-vars .c-booking{background:var(--c-booking);color:#00261F}.jc-vars .c-driing{background:var(--c-driing);color:#fff}
.jc-vars .c-vrbo{background:var(--c-vrbo);color:#fff}.jc-vars .c-autre{background:var(--c-autre);color:#fff}
.jc-vars .c-rdv,.jc-vars .c-menage{background:color-mix(in srgb,#FFD56B 38%,var(--panel-bg));color:var(--jc-amb)}
[data-theme="dark"] .jc-vars .c-rdv,[data-theme="amoled"] .jc-vars .c-rdv,[data-theme="dark"] .jc-vars .c-menage,[data-theme="amoled"] .jc-vars .c-menage{background:color-mix(in srgb,#F5CB62 22%,var(--panel-bg))}
.jc-vars .c-tache{background:color-mix(in srgb,var(--text) 12%,var(--panel-bg));color:var(--text)}
.jc-vars button{font-family:inherit}
.jc-vars button:focus-visible,.jc-vars a:focus-visible{outline:2px solid var(--accent-text);outline-offset:2px}
.jc-cta{display:inline-flex;align-items:center;justify-content:center;gap:8px;font-weight:600;font-size:13.5px;line-height:1.3;padding:11px 17px;border-radius:999px;border:none;cursor:pointer;text-decoration:none;white-space:nowrap;transition:filter .2s}
.jc-cta:hover{filter:brightness(1.07)}.jc-cta:disabled{opacity:.5;cursor:default}
.jc-cta.g{background:#004C3F;color:#fff}.jc-cta.y{background:#FFD56B;color:#3A2C00}.jc-cta.l{background:var(--accent-bg);color:var(--accent-text)}
[data-theme="dark"] .jc-cta.g,[data-theme="amoled"] .jc-cta.g{background:#F5CB62;color:#3A2C00}
.jc-rb{position:relative;width:36px;height:36px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;flex:none;border:none;background:transparent;color:var(--text-2);cursor:pointer;text-decoration:none;transition:background .15s,color .15s}
.jc-rb:hover,.jc-rb.on{background:var(--accent-bg);color:var(--accent-text)}
.jc-seg{display:flex;flex:none;background:var(--tile-bg);border-radius:999px;padding:3px}
.jc-seg button{border:none;background:transparent;cursor:pointer;padding:6px 12px;border-radius:999px;font-size:13px;color:var(--text-2);white-space:nowrap}
.jc-seg button.on{background:var(--jc-seg);color:var(--accent-text);font-weight:600;box-shadow:0 1px 3px rgba(0,0,0,.14)}
.jc-chip{display:inline-flex;align-items:center;gap:7px;border:none;cursor:pointer;font-size:13px;padding:7px 12px;border-radius:999px;background:var(--tile-bg);color:var(--text-2);white-space:nowrap}
.jc-chip:hover{color:var(--accent-text)}
.jc-chip.on{background:#004C3F;color:#fff;font-weight:600}[data-theme="dark"] .jc-chip.on,[data-theme="amoled"] .jc-chip.on{background:#F5CB62;color:#3A2C00}
.jc-dt{width:50px;flex:none;text-align:center;border-radius:12px;background:var(--tile-bg);color:var(--accent-text);font-size:11.5px;padding:6px 0;line-height:1.2;align-self:start}
.jc-dt b{display:block;font:400 20px/1.1 var(--font-fraunces),serif}.jc-dt.now{background:#FFD56B;color:#3A2C00}
.jc-tag{display:inline-flex;gap:6px;align-items:center;font-size:12.5px;font-weight:600;background:var(--jc-ambbg);color:var(--jc-amb);padding:5px 10px;border-radius:999px;white-space:nowrap}
.jc-lab{font-size:12.5px;font-weight:500;color:var(--text-3)}
.jc-pop{position:absolute;right:0;top:calc(100% + 6px);z-index:30;width:300px;max-width:calc(100vw - 44px);background:var(--panel-bg);border:1px solid var(--panel-border);border-radius:16px;padding:14px;box-shadow:0 24px 50px -18px rgba(0,30,20,.5);display:flex;flex-direction:column;gap:6px;color:var(--text);font-size:14px;text-align:left}
.jc-pop h3{margin:0 0 2px;font:600 14px/1.4 var(--font-outfit),sans-serif}.jc-pop small{display:block;color:var(--text-3);font-size:12.5px;line-height:1.4}
.jc-mi{display:flex;gap:11px;align-items:center;width:100%;padding:9px 8px;border-radius:10px;border:none;background:transparent;color:var(--text);font-size:14px;line-height:1.35;text-align:left;text-decoration:none;cursor:pointer}
.jc-mi:hover{background:var(--accent-bg)}.jc-mi svg{color:var(--accent-text);flex:none}
.jc-wrap{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px}
.jc-in{width:100%;box-sizing:border-box;padding:11px 14px;border:1px solid var(--border);border-radius:12px;background:var(--bg);color:var(--text);font:inherit;font-size:16px}
.jc-row{display:flex;align-items:center;gap:11px;padding:10px 0;border-top:1px solid var(--line-soft);line-height:1.35;font-size:14px}
.jc-row:first-child,.jc-lab+.jc-row{border-top:none}.jc-x{flex:1;min-width:0;overflow-wrap:anywhere}.jc-x small{display:block;font-size:12.5px;color:var(--text-3);margin-top:1px}
.jc-ic{width:32px;height:32px;border-radius:10px;flex:none;display:flex;align-items:center;justify-content:center;background:var(--panel-bg);color:var(--accent-text)}.jc-ic.w{background:var(--jc-ambbg);color:var(--jc-amb)}
.jc-ok{width:34px;height:34px;border-radius:50%;flex:none;display:inline-flex;align-items:center;justify-content:center;border:none;background:var(--panel-bg);color:var(--accent-text);cursor:pointer;text-decoration:none}
.jc-ok:hover{background:var(--accent-text);color:var(--panel-bg)}.jc-ok.on{background:#FFD56B;color:#3A2C00}
.jc-b{flex:none;border:none;cursor:pointer;font-size:12.5px;font-weight:600;color:var(--accent-text);background:var(--panel-bg);padding:8px 12px;border-radius:999px;text-decoration:none;white-space:nowrap}.jc-b:hover{background:var(--accent-text);color:var(--panel-bg)}
.jc-pt{display:flex;align-items:center;gap:8px;padding:14px 14px 12px 20px;border-bottom:1px solid var(--line-soft)}
.jc-pt h3{font:600 16px/1.3 var(--font-outfit),sans-serif;margin:0;overflow-wrap:anywhere}.jc-pt .jc-cta{padding:9px 14px}
.jc-close{display:none}
.jc-pb{padding:16px 20px 22px;display:flex;flex-direction:column;gap:14px}
.jc-ev{background:var(--tile-bg);border-radius:14px;padding:4px 14px}
.jc-stay{display:grid;grid-template-columns:auto minmax(30px,1fr) auto;gap:12px;align-items:center}.jc-stay b{display:block;font:400 18px/1.25 var(--font-fraunces),serif}.jc-stay small{color:var(--text-3);font-size:12.5px}
.jc-pr{height:7px;border-radius:9px;background:var(--tile-bg);overflow:hidden;margin-top:5px}.jc-pr i{display:block;height:100%;background:var(--accent-text)}
.jc-two .jc-f button svg:first-child{display:none}
.jc-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.jc-tl{background:var(--tile-bg);border-radius:14px;padding:12px 14px}.jc-tl b{display:block;font:400 20px/1.3 var(--font-fraunces),serif}.jc-tl small{font-size:12.5px;color:var(--text-3)}
.jc-warn{background:var(--jc-ambbg);color:var(--jc-amb);border-radius:14px;padding:12px 14px;font-size:13.5px;line-height:1.45}
.jc-err{color:var(--danger);font-size:13px;line-height:1.45;margin:0}
.jc-acts{display:flex;gap:8px;flex-wrap:wrap}
.jc-lnk{display:inline-flex;gap:6px;align-items:center;border:none;background:none;padding:6px 0;cursor:pointer;color:var(--accent-text);font-weight:600;font-size:13.5px;text-decoration:none}.jc-lnk.del{color:var(--danger)}
.jc-f{display:flex;flex-direction:column;gap:5px;font-size:13px;color:var(--text-3);min-width:0}
.jc-ck{width:20px;height:20px;border-radius:6px;border:1.5px solid var(--border-2);display:inline-flex;align-items:center;justify-content:center;flex:none;color:transparent}.jc-ck.on{background:var(--accent-text);border:1.5px solid var(--accent-text);color:var(--panel-bg)}
`

export const CAL_CSS = `
.jc-root{padding:20px var(--dash-page-px) 10px;color:var(--text);font-size:14px;line-height:1.5;--bt:36px;--lh:27px;--bh:24px;--cg:5px}
.jc-card{display:flex;background:var(--panel-bg);border:1px solid var(--panel-border);border-radius:20px;box-shadow:0 1px 2px rgba(0,0,0,.04),0 8px 24px rgba(0,0,0,.05)}
.jc-main{flex:1;min-width:0;display:flex;flex-direction:column;padding:12px 14px 14px}
.jc-tb{position:relative;display:flex;flex-wrap:wrap;align-items:center;gap:5px;z-index:20}
.jc-lg:not(:has(.lg-chip)){display:none}
.jc-tb h2{font:400 21px/1 var(--font-fraunces),serif;margin:0 2px;white-space:nowrap}
.jc-tb h2 button{border:none;background:none;padding:0;color:inherit;font:inherit;cursor:pointer}
.jc-sp{flex:1}.jc-dot{width:8px;height:8px;border-radius:50%;flex:none}
.jc-badge{position:absolute;right:1px;top:1px;min-width:16px;height:16px;border-radius:9px;background:#FFD56B;color:#3A2C00;font-size:10.5px;font-weight:700;display:flex;align-items:center;justify-content:center}
.jc-line{display:flex;align-items:center;gap:8px;margin-top:10px}
.jc-line .jc-in{flex:1;min-width:0}
.jc-months{flex:1 0 auto;display:grid;grid-template-columns:minmax(0,1fr);gap:22px;margin-top:10px}
.jc-mo{display:flex;flex-direction:column;min-width:0;min-height:0}
.jc-mo h3{font:400 18px/1.2 var(--font-fraunces),serif;margin:0 0 6px;display:none}
.jc-dow{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:var(--cg);font-size:12px;color:var(--text-3);text-align:center;margin-bottom:6px}
.jc-wk{position:relative;flex:1;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:var(--cg);margin-bottom:var(--cg)}
.jc-wk:last-child{margin-bottom:0}
.jc-grid{user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
.jc-cell{border:1px solid transparent;background:var(--tile-bg);border-radius:14px;padding:8px 10px;display:flex;justify-content:space-between;align-items:flex-start;font-size:13px;line-height:1.4;color:var(--text);cursor:pointer;min-width:0;transition:background .15s}
.jc-cell:hover{background:color-mix(in srgb,var(--accent-text) 9%,var(--panel-bg))}
.jc-cell b{font-weight:500}.jc-cell.past{background:color-mix(in srgb,var(--tile-bg) 55%,var(--panel-bg));color:var(--text-3)}
.jc-cell.off{background:transparent;border:1px solid var(--line-soft);color:var(--text-3)}
.jc-cell.shut{background:repeating-linear-gradient(45deg,transparent 0 6px,var(--line-soft) 6px 8px),var(--tile-bg)}
.jc-cell.now b{flex:none;background:#FFD56B;color:#3A2C00;border-radius:50%;width:24px;height:24px;display:flex;align-items:center;justify-content:center;font-weight:600;margin:-2px 0 0 -4px;font-size:12.5px}
.jc-cell.sel{border:2px solid var(--accent-text);padding:7px 9px}
.jc-cell.rng,.jc-cell.rng:hover{background:color-mix(in srgb,var(--accent-text) 16%,var(--panel-bg));border:1px solid color-mix(in srgb,var(--accent-text) 45%,transparent)}
.jc-men{color:var(--jc-amb);display:flex;margin-top:2px}.jc-men.ok{color:var(--accent-text);opacity:.75}
.jc-bar{position:absolute;height:var(--bh);line-height:var(--bh);border:none;border-radius:8px;font-size:12px;padding:0 8px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;text-align:left;z-index:2;cursor:pointer;display:block}
.jc-bar b{font-weight:600}.jc-bar small{opacity:.82;font-size:.92em;margin-left:5px}.jc-bar:hover{filter:brightness(1.1)}
.jc-bar.os{border-top-left-radius:0;border-bottom-left-radius:0}.jc-bar.oe{border-top-right-radius:0;border-bottom-right-radius:0}
.jc-bar.past.c-direct{background:color-mix(in srgb,var(--c-direct) 62%,var(--panel-bg))}.jc-bar.past.c-airbnb{background:color-mix(in srgb,var(--c-airbnb) 72%,var(--panel-bg))}
.jc-bar.past.c-booking{background:color-mix(in srgb,var(--c-booking) 55%,var(--panel-bg));color:var(--text)}
.jc-bar.todo{padding-right:18px}.jc-bar.todo::after{content:"";position:absolute;right:6px;top:calc(50% - 3px);width:6px;height:6px;border-radius:50%;background:#FFD56B;box-shadow:0 0 0 2px rgba(0,38,31,.35)}
.jc-ghost .jc-bar{opacity:.3;pointer-events:none;color:var(--text)}
.jc-more,.jc-dow-s,.jc-tel,.jc-pick{display:none}
/* panneau du jour */
.jc-pn{flex:none;border-left:1px solid var(--line-soft);display:flex;flex-direction:column;min-width:0}
.jc-hdr{display:flex;gap:10px;align-items:center;width:100%;padding:10px 0;border:none;background:none;color:inherit;text-align:left;font-size:14px;line-height:1.35;cursor:pointer}
.jc-hdr i{width:5px;align-self:stretch;border-radius:4px;flex:none}.jc-hdr .jc-x{font-weight:600}.jc-hdr small{font-weight:400}.jc-hdr:hover .jc-x{color:var(--accent-text)}
.jc-nr{display:flex;gap:12px;align-items:center;width:100%;padding:9px 0;border:none;border-top:1px solid var(--line-soft);background:none;color:inherit;text-align:left;font-size:14px;line-height:1.35;cursor:pointer}
.jc-lab+.jc-nr{border-top:none}.jc-nr:hover .jc-x{color:var(--accent-text)}.jc-nr .jc-dt{width:42px;padding:4px 0;font-size:11px;align-self:center}.jc-nr .jc-dt b{font-size:17px}
.jc-quick4{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.jc-go{position:relative;text-align:center;display:flex;flex-direction:column;align-items:center;gap:6px;padding:18px 6px}
.jc-go h4{font:400 21px/1.25 var(--font-fraunces),serif;margin:12px 0 0}.jc-go p{margin:0 0 12px;color:var(--text-2);font-size:14px;max-width:290px}
.jc-go .txt{border:none;background:none;cursor:pointer;color:var(--text-2);font-size:13.5px;padding:8px;text-decoration:underline;text-underline-offset:3px}
.jc-go .cl{position:absolute;right:-8px;top:-8px}
.jc-bub{display:flex;align-items:center}.jc-bub span{width:50px;height:50px;border-radius:16px;background:var(--tile-bg);color:var(--accent-text);display:flex;align-items:center;justify-content:center}.jc-bub span:last-child{background:#004C3F;color:#FFD56B}.jc-bub em{width:34px;border-top:2px dotted var(--text-3)}
.jc-go-ph,.jc-veil{display:none}
/* liste */
.jc-ag{margin-top:10px}
.jc-ad{display:grid;grid-template-columns:50px minmax(0,1fr);gap:14px;padding:12px 0;border-top:1px solid var(--line-soft)}
.jc-ag h3{font:400 18px/1.2 var(--font-fraunces),serif;margin:18px 0 8px}.jc-ag h3+.jc-ad,.jc-ad:first-child{border-top:none}.jc-ad.past{opacity:.75}
.jc-ai{display:flex;gap:10px;align-items:center;width:100%;padding:6px 0;border:none;background:none;color:inherit;text-align:left;font-size:14px;line-height:1.4;cursor:pointer}
.jc-ai svg{color:var(--accent-text);flex:none}.jc-ai small{color:var(--text-3);font-size:12.5px}.jc-ai:hover .jc-x{color:var(--accent-text)}
.jc-ad .jc-x small{display:inline;margin-left:4px}
@media (min-width:901px){
 .jc-card{height:calc(100svh - var(--header-h) - 22px);min-height:560px;overflow:hidden}
 .jc-pn{width:350px;overflow-y:auto}
 .jc-scroll{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column}
 .jc-months.n1 .jc-mo:nth-of-type(n+2),.jc-months.n2 .jc-mo:nth-of-type(n+3){display:none}
 .jc-months.n2{grid-template-columns:repeat(2,minmax(0,1fr))}.jc-months.n2 h3{display:block}
 .n2 .jc-cell{justify-content:center;padding:7px 0 0;position:relative}.n2 .jc-cell.sel{padding:6px 0 0}.n2 .jc-cell.now b{flex:none;margin:-3px 0 0}
 .n2 .jc-men{position:absolute;top:26px;margin:0;width:5px;height:5px;border-radius:50%;background:#E0A800}.n2 .jc-men.ok{background:var(--accent-text)}.n2 .jc-men svg{display:none}
 .n2 .jc-bar{font-size:11px;padding:0 5px}.n2 .jc-bar small{display:none}
 .n2.jc-multi .jc-bar.hs b{display:none}.n2.jc-multi .jc-bar.hs small{display:inline;margin:0;font-size:1em;opacity:1}
}
@media (min-width:901px) and (max-width:1220px){.jc-pn{width:310px}}
@media (min-width:1600px){
 .jc-root{--bt:42px;--lh:36px;--bh:31px}.jc-pn{width:400px}.jc-bar{font-size:13.5px}.n2 .jc-bar{font-size:12px}
}
@media (max-width:1599px){.jc-year{display:none}}
@media (min-width:901px) and (max-width:1400px){.jc-lg{display:none}.jc-tb{gap:2px}.jc-tb h2{font-size:19px}.jc-tb .jc-seg button{padding:6px 10px}}
@media (max-width:900px){
 .jc-root{--bt:26px;--lh:19px;--bh:16px;--cg:3px}
 .jc-main{padding:12px 10px 16px}
 .jc-nav,.jc-n12,.jc-pc,.jc-tb .jc-sp{display:none !important}
 .jc-tb{flex-wrap:nowrap}.jc-lg{flex:1 1 0;min-width:0;display:flex}.jc-lg .lg-l{display:none}.jc-tb .jc-seg{margin-left:auto}.jc-tb .jc-seg button{padding:8px 10px}
 .jc-tb .jc-rb{width:40px;height:40px;margin-right:-6px}.jc-tel{display:block}.jc-badge.jc-tel{display:flex}
 .jc-pick{display:flex;align-items:center;gap:10px;position:fixed;z-index:97;left:50%;transform:translateX(-50%);bottom:calc(var(--jm-tabbar-h,0px) + 34px);width:max-content;max-width:calc(100vw - 32px);box-sizing:border-box;padding:10px 20px;border-radius:22px;background:#00261F;color:rgba(255,255,255,.85);font-size:13.5px;line-height:1.35;text-align:center;box-shadow:0 12px 30px -8px rgba(0,30,20,.55);pointer-events:none}
 .jc-pick b{display:block;font:400 18px/1.25 var(--font-fraunces),serif;color:#FFD56B}.jc-pick button{pointer-events:auto;width:40px;height:40px;margin-right:-10px;border:none;border-radius:50%;background:rgba(255,255,255,.12);color:#fff;display:grid;place-items:center;flex:none;cursor:pointer}
 .jc-months{gap:20px;margin-top:0}.jc-mo h3{display:block}.jc-mo .jc-dow{display:none}
 .jc-wk{min-height:88px}
 .jc-cell{padding:5px;border-radius:10px;font-size:12.5px}.jc-cell.sel{padding:4px}.jc-cell.now b{flex:none;width:22px;height:22px;margin:-2px 0 0 -3px}
 .jc-bar{font-size:10.5px;padding:0 5px;border-radius:5px}.jc-bar small{display:none}.jc-multi .jc-bar.hs b{display:none}.jc-multi .jc-bar.hs small{display:inline;margin:0;font-size:1em;opacity:1}.jc-bar.todo{padding-right:12px}.jc-bar.todo::after{right:4px;width:5px;height:5px;top:calc(50% - 2.5px);box-shadow:none}
 .jc-men svg{width:12px;height:12px}
 .jc-more{display:block;justify-self:center;padding:8px 14px;border-radius:999px;border:none;background:var(--tile-bg);color:var(--accent-text);font-size:13px;font-weight:600;cursor:pointer}
 .jc-dow-s{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px;position:sticky;top:var(--header-h);z-index:10;margin:8px -10px 8px;padding:6px 10px;background:var(--panel-bg);border-bottom:1px solid var(--line-soft);box-shadow:0 -8px 0 0 var(--panel-bg);font-size:12px;color:var(--text-3);text-align:center}
 .jc-go-ph{display:block;background:var(--tile-bg);border-radius:18px;margin:10px 0 0;padding:6px 14px}.jc-go-ph .jc-bub span:first-child{background:var(--panel-bg)}
 .jc-go-ph .cl{right:-6px;top:2px}
 .jc-pn .jc-go{display:none}
 .jc-pn{display:none;position:fixed;left:0;right:0;bottom:0;z-index:99;max-height:86svh;overflow-y:auto;background:var(--panel-bg);border:1px solid var(--panel-border);border-radius:26px 26px 0 0;padding-bottom:env(safe-area-inset-bottom,0px);animation:jcUp .25s cubic-bezier(.2,.8,.2,1)}
 .jc-pn.open{display:flex}.jc-pt{padding-top:18px;position:sticky;top:0;background:var(--panel-bg);z-index:2}
 .jc-close{display:inline-flex}
 .jc-veil.open{display:block;position:fixed;inset:0;z-index:98;background:rgba(0,20,15,.5)}
}
@media (max-width:374px){.jc-tb{gap:3px}.jc-lg .lg-chip{padding:7px 10px}.jc-lg .lg-chip svg:first-of-type{display:none}.jc-tb .jc-seg button{padding:8px 7px}}
@keyframes jcUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
@keyframes jcSpin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.jc-pn{animation:none !important}.jc-cell{transition:none}}
`

/* Formulaire d'ajout (25/12/2026) */
export const FORM_CSS = `
.jf{display:flex;flex-direction:column;min-width:0}
.jf-h{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 14px 6px 20px}
.jf-h h3,.jf-k{margin:0;font:400 22px/1.2 var(--font-fraunces),serif;color:var(--text)}
.jc-vars .jf-k{display:flex;align-items:center;gap:8px;min-height:44px;border:none;background:none;padding:0;cursor:pointer;font-family:var(--font-fraunces),serif}
.jf-k svg,.jf-r>svg:last-child{transition:transform .2s}.jf-k[aria-expanded="true"] svg,.jf-r[aria-expanded="true"]>svg:last-child{transform:rotate(180deg)}
.jf-b{padding:4px 20px 6px}
.jf-ks{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;padding-bottom:12px}
.jf-ks button{display:flex;flex-direction:column;align-items:center;gap:6px;border:none;background:none;color:var(--text);font-size:12.5px;padding:6px 0;cursor:pointer}
.jf-ks span{width:44px;height:44px;border-radius:50%;background:var(--tile-bg);color:var(--accent-text);display:flex;align-items:center;justify-content:center}
.jf-ks [aria-pressed="true"]{font-weight:600}.jf-ks [aria-pressed="true"] span,.jf-go{background:#004C3F;color:#fff}
.jf-dt{position:relative;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;background:var(--tile-bg);border-radius:20px;padding:6px;margin-bottom:4px}
.jf-dt.un{grid-template-columns:minmax(0,1fr)}
.jf-dt:not(.un)::before{content:"";position:absolute;left:50%;top:14px;bottom:14px;width:1px;background:var(--border)}
.jf-dt button{border:none;background:none;color:var(--text);text-align:left;padding:9px 14px;border-radius:15px;cursor:pointer;min-width:0}
.jf-dt em~button{padding-left:42px}.jf-dt button.on{background:var(--panel-bg);box-shadow:0 1px 5px rgba(0,0,0,.12)}
.jf-dt small,.jf-r small{display:block;font-size:12.5px;line-height:1.4;color:var(--text-3)}
.jf-dt b{display:block;font:400 21px/1.25 var(--font-fraunces),serif;white-space:nowrap}.jf-dt.un b::first-letter{text-transform:uppercase}
.jf-dt em{position:absolute;z-index:1;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;align-items:center;gap:5px;font-style:normal;font-size:12.5px;font-weight:600;line-height:1.4;color:var(--accent-text);background:var(--panel-bg);border:1px solid var(--border);border-radius:99px;padding:4px 10px;white-space:nowrap;pointer-events:none}
.jf-m{padding:8px 0 4px}.jf-m p{display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:32px;margin:6px 0 0;font-size:13.5px;color:var(--text-2)}
.jf-mh{display:flex;align-items:center;justify-content:space-between;font-weight:600;font-size:14px}
.jf-g{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));row-gap:2px}
.jf-g i{font-style:normal;font-size:12px;color:var(--text-3);text-align:center;padding:4px 0}
.jf-d{height:40px;border:none;background:none;color:var(--text);font-size:15px;padding:0;cursor:pointer;border-radius:12px}
.jf-d:hover{background:var(--tile-bg)}.jf-d.off{color:var(--text-3);text-decoration:line-through}
.jf-d.in,.jf-d.in:hover{background:var(--accent-bg);border-radius:0}
.jf-d.a,.jf-d.z,.jf-d.a:hover,.jf-d.z:hover{background:#004C3F;color:#fff;font-weight:600;text-decoration:none}
.jf-d.a:not(.z){border-radius:12px 0 0 12px}.jf-d.z:not(.a){border-radius:0 12px 12px 0}
.jf-w{margin:8px 0 4px;background:var(--jc-ambbg);color:var(--jc-amb);border-radius:12px;padding:9px 12px;font-size:13.5px;line-height:1.4}
.jf-r{display:flex;align-items:center;gap:13px;width:100%;min-height:60px;padding:7px 0;border:none;border-bottom:1px solid var(--line-soft);background:none;color:var(--text);text-align:left;font-size:15px;line-height:1.35}
button.jf-r{cursor:pointer}.jf-b>.jf-r:last-child{border-bottom:none}
.jf-r>svg{flex:none;color:var(--text-3)}.jf-r>span{flex:1;min-width:0}
.jf-v{display:block;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.jf-v.no{font-weight:400;color:var(--text-3)}
.jf-r input,.jf-r textarea{flex:1;min-width:0;border:none;background:none;outline:none;color:var(--text);font:500 16px/1.4 var(--font-outfit),sans-serif;padding:8px 0;resize:none}
.jf-r input::placeholder,.jf-r textarea::placeholder{color:var(--text-3);font-weight:400;opacity:1}
.jf-r:has(input:focus,textarea:focus){border-bottom-color:var(--accent-text)}
.jf-r input.jf-e{flex:none;width:96px;text-align:right;font:400 21px/1.2 var(--font-fraunces),serif}.jf-r>b{font:400 21px/1.2 var(--font-fraunces),serif;margin-left:-8px}.jf-r>b.no{color:var(--text-3)}
.jf-t button{flex:1;width:auto !important;min-width:0}.jf-t button svg{display:none}.jf-r>span.jf-a{flex:none;color:var(--text-3)}
.jf-o{padding:6px 0 8px 33px;border-bottom:1px solid var(--line-soft)}
.jf-o>input{width:100%;box-sizing:border-box;height:44px;border:none;border-radius:13px;background:var(--tile-bg);color:var(--text);padding:0 14px;font:400 16px var(--font-outfit),sans-serif}
.jf-o>input:focus{outline:2px solid var(--accent-text);outline-offset:-2px}
.jf-l{max-height:236px;overflow-y:auto}.jf-l p{margin:10px 0;font-size:13.5px;color:var(--text-3)}
.jf-l button{display:flex;align-items:center;gap:10px;width:100%;min-height:44px;border:none;background:none;color:var(--text);font-size:15px;text-align:left;padding:0;cursor:pointer}
.jf-l button span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.jf-l button:hover,.jf-l .add,.jf-l button svg{color:var(--accent-text)}
.jf-l .add{font-weight:600}.jf-l small{flex:none;font-size:12.5px;color:var(--text-3)}.jf-l .off{color:var(--text-3)}.jf-l .off small{color:var(--jc-amb)}
.jf-f{padding:10px 20px 20px;background:var(--panel-bg);position:sticky;bottom:0;z-index:3}.jf-f .jc-err{margin-bottom:8px}
.jf-go{width:100%;min-height:52px;border:none;border-radius:999px;font-size:15px;font-weight:600;cursor:pointer;transition:filter .2s}
.jf-go:hover{filter:brightness(1.07)}.jf-go:disabled{opacity:.6;cursor:default}
.jf-go.wait{background:var(--accent-bg) !important;color:var(--accent-text) !important}
[data-theme="dark"] :is(.jf-ks [aria-pressed="true"] span,.jf-go,.jf-d.a,.jf-d.z),[data-theme="amoled"] :is(.jf-ks [aria-pressed="true"] span,.jf-go,.jf-d.a,.jf-d.z){background:#F5CB62;color:#3A2C00}
.jf-done{align-items:center;text-align:center;padding:26px 20px 20px}.jf-done h3{margin:14px 0 6px;font:400 22px/1.25 var(--font-fraunces),serif}.jf-done p{margin:0 0 18px;color:var(--text-2);overflow-wrap:anywhere}
.jf-ok{width:60px;height:60px;border-radius:50%;background:#FFD56B;color:#3A2C00;display:flex;align-items:center;justify-content:center}
.jf-done .jc-lnk{min-height:44px}.jf-done .jf-go+.jc-lnk{margin-top:8px}.jf-done .non{color:var(--text-3);font-weight:400}
@media (max-width:900px){.jf-h{position:sticky;top:0;z-index:3;background:var(--panel-bg)}.jf-d{height:44px}}
@media (prefers-reduced-motion:reduce){.jf-k svg,.jf-r>svg{transition:none !important}}
`
