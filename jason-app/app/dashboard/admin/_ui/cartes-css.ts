// Styles communs au QG, à Résultats et avis, à État de santé et à Ventes
// (26/12/2026, maquette validée par Jason), en plus de HH_CSS (style
// « accueil en cartes », docs/claude/design-app.md). CSS constant.
export const CARTES_CSS = `
.ac{--ac-path:#004C3F;--ac-go:#E0A800;--ac-yb:rgba(255,213,107,.38);--ac-yt:#6B4E00;--ac-rb:rgba(220,38,38,.09);font-size:14px;line-height:1.45;color:var(--text)}
:is([data-theme="dark"],[data-theme="amoled"]) .ac{--ac-path:#7FB3A3;--ac-go:#F5CB62;--ac-yb:rgba(245,203,98,.16);--ac-yt:#F5CB62;--ac-rb:rgba(248,113,113,.12)}
:where(.ac) *{box-sizing:border-box;min-width:0}
:where(.ac) :where(h1,h2,h3,p){margin:0;text-wrap:pretty}
.ac button{font-family:inherit;cursor:pointer}.ac button:disabled{opacity:.6;cursor:default}
.ac :is(button,a,summary,input,textarea):focus-visible{outline:2px solid var(--accent-text);outline-offset:2px}.ac .hh-hero :is(button,a):focus-visible{outline-color:#FFD56B}
.ac-page{padding:20px var(--dash-page-px) 48px;width:100%}
.ac-g{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.ac-g>*{grid-column:span 4}.ac-g>.s1{grid-column:span 1}.ac-g>.s2{grid-column:span 2}
.ac-g>.hh-c{display:flex;flex-direction:column}
.ac .hh-hero.lo{min-height:0;gap:16px;padding:26px 30px}.ac .hh-hero.lo .hh-lead{max-width:680px}
.ac .hh-hstats>div{background:rgba(0,38,31,.55);padding:14px 16px;color:#fff}
.ac .hh-cta{border:0;min-height:44px;margin-top:0;font-size:14px}.ac .hh-hero .hh-cta{margin-top:18px}
.ac-t{font-family:var(--font-fraunces),serif;font-weight:400;font-size:19px;line-height:1.25;color:var(--text)}
.ac-h{display:flex;align-items:baseline;gap:4px 10px;flex-wrap:wrap}.ac-h small{font-size:13px;color:var(--text-3)}
.ac-n{font-size:13px;line-height:1.5;color:var(--text-2)}.ac .push{margin-top:auto;padding-top:14px}
.ac-b{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:40px;border:0;border-radius:999px;padding:9px 15px;font-size:13.5px;font-weight:600;white-space:nowrap;text-decoration:none;background:var(--tile-bg);color:var(--accent-text);transition:background .2s,color .2s}
.ac-b:hover:not(:disabled),.ac-b.p{background:var(--tab-pill);color:var(--tab-on)}
.ac-ic{width:34px;height:34px;border-radius:11px;flex:none;display:grid;place-items:center;background:var(--tile-bg);color:var(--accent-text)}
.ac-ic.y{background:var(--ac-yb);color:var(--ac-yt)}.ac-ic.r{background:var(--ac-rb);color:var(--danger-text)}
.ac-tag{font-size:12px;font-weight:600;padding:5px 10px;border-radius:999px;background:var(--tile-bg);color:var(--text-2);white-space:nowrap}.ac-tag.y{background:var(--ac-yb);color:var(--ac-yt)}
.ac-r{display:flex;align-items:center;gap:12px;padding:11px 0;border-top:1px solid var(--line-soft);width:100%}.ac-r:first-child{border-top:0}
.ac-r>div,.ac-r>span.x{flex:1}.ac-r b{display:block;font-weight:600;overflow-wrap:anywhere}.ac-r small{display:block;font-size:12.5px;color:var(--text-3)}
.ac-post{background:var(--ac-yb);border-radius:14px;padding:12px 14px;font-size:14px;line-height:1.5;color:var(--text);width:100%}
.ac-ch{display:flex;gap:8px;align-items:center;color:var(--text-3);border:1px solid var(--line-soft);border-radius:999px;padding:0 16px;width:260px;max-width:100%;min-height:42px}
.ac-ch input{flex:1;border:0;outline:0;background:none;color:var(--text);font:inherit;font-size:14px;padding:9px 0}.ac-ch:focus-within{border-color:var(--accent-text)}.ac .ac-ch input:focus-visible{outline:0}

.ac-f{background:var(--panel-bg);border:1px solid var(--panel-border);border-radius:20px}
.ac-f>summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:4px 10px;padding:16px 20px;min-height:44px;font-weight:600;color:var(--text)}
.ac summary::-webkit-details-marker{display:none}
.ac-f>summary small{flex:1;font-weight:400;font-size:13px;color:var(--text-3)}
.ac summary svg.car{transition:transform .2s;color:var(--text-3);flex:none}.ac details[open]>summary svg.car{transform:rotate(180deg)}
.ac-f>div{padding:0 20px 18px}

.ac-dl{display:grid;grid-template-columns:34px minmax(0,1.1fr) minmax(0,1.7fr) minmax(0,1.2fr);gap:16px;align-items:center;width:100%;padding:14px 0;border:0;border-top:1px solid var(--line-soft);background:none;color:var(--text);text-align:left;font-size:14px}
.ac-dl.a{grid-template-columns:34px minmax(0,1fr) minmax(0,1.8fr) minmax(0,1.1fr) 126px}
.ac-dl:first-of-type{border-top:0}.ac-dl b{display:block;font-weight:600;overflow-wrap:anywhere}.ac-dl small{display:block;font-size:12.5px;color:var(--text-3)}
button.ac-dl:hover b{color:var(--accent-text)}button.ac-dl:hover .ac-b{background:var(--tab-pill);color:var(--tab-on)}
.ac-dl .q{font-size:13px;color:var(--text-2)}.ac-dl .q.w{grid-column:3/5}.ac-dl .e{display:flex;justify-content:flex-end}
.ac-et{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));font-size:12px;color:var(--text-3);text-align:center}
.ac-et span{position:relative;padding-top:20px}
.ac-et span::before{content:"";position:absolute;top:7px;left:-50%;width:100%;height:2px;background:var(--line-soft)}.ac-et span:first-child::before{display:none}
.ac-et span::after{content:"";position:absolute;top:2px;left:calc(50% - 6px);width:12px;height:12px;border-radius:50%;background:var(--panel-bg);border:2px solid var(--line-soft)}
.ac-et .f::before{background:var(--ac-path)}.ac-et .f::after{background:var(--ac-path);border-color:var(--ac-path)}.ac-et .f{color:var(--text-2)}.ac-et .m{font-weight:600;color:var(--text)}
.ac-et .bl::after{background:var(--ac-go);border-color:var(--ac-go);box-shadow:0 0 0 4px var(--ac-yb)}
.ac-mi{display:none}
.ac-pl{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-top:12px;border-top:1px solid var(--line-soft);font-size:13px;color:var(--text-3)}
.ac-jr{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;font-size:13px;line-height:1.5;color:var(--text-2)}.ac-jr b{display:block;font-family:var(--font-fraunces),serif;font-weight:400;font-size:17px;color:var(--text);margin-bottom:4px}
.ac-err{font-size:13.5px;line-height:1.5;color:var(--danger-text)}

.ac-dr{position:fixed;inset:0;z-index:990;background:rgba(0,20,16,.5);display:flex;justify-content:flex-end;animation:acF .2s ease both}
.ac-dr>div{width:470px;max-width:100%;background:var(--panel-bg);padding:22px 24px calc(28px + env(safe-area-inset-bottom));overflow-y:auto;overscroll-behavior:contain;border-radius:22px 0 0 22px;animation:acS .28s cubic-bezier(.2,.8,.2,1) both}
@keyframes acF{from{opacity:0}to{opacity:1}}@keyframes acS{from{transform:translateX(40px)}to{transform:none}}
.ac-x{width:44px;height:44px;border:0;border-radius:50%;background:var(--tile-bg);color:var(--accent-text);display:grid;place-items:center}
.ac-dr h2{font-family:var(--font-fraunces),serif;font-weight:400;font-size:25px;line-height:1.15;margin:12px 0 8px;color:var(--text)}
.ac-dr h3{font-family:var(--font-outfit),sans-serif;font-size:13px;font-weight:600;margin:24px 0 6px;color:var(--text-3)}
.ac-dr textarea{border:0;resize:vertical;font:inherit;font-size:16px;line-height:1.5;min-height:92px;display:block}
.ac-dr .ac-ch{width:100%;margin-top:8px}.ac-dr .ac-ch input{font-size:16px}
.ac-tl>div{position:relative;padding:0 0 14px 26px}.ac-tl>div::before{content:"";position:absolute;left:5px;top:6px;bottom:-6px;width:2px;background:var(--line-soft)}.ac-tl>div:last-child::before{display:none}
.ac-tl>div::after{content:"";position:absolute;left:0;top:5px;width:12px;height:12px;border-radius:50%;background:var(--ac-path)}.ac-tl .w::after{background:var(--panel-bg);border:2px solid var(--ac-go)}
.ac-tl small{display:block;font-size:12.5px;color:var(--text-3)}
.ac-w{display:flex;flex-wrap:wrap;gap:8px}
.ac-dr button.ac-r{border:0;border-top:1px solid var(--line-soft);background:none;color:var(--text);text-align:left;font-size:14px;min-height:44px}

.ac-fu{display:flex;flex-direction:column;gap:11px;margin-top:14px}
.ac-fu>div{display:grid;grid-template-columns:118px minmax(0,1fr) 30px 126px;gap:12px;align-items:center;font-size:13.5px}
.ac-fu .ba{height:22px;border-radius:7px;background:var(--tile-bg);overflow:hidden}.ac-fu .ba i{display:block;height:100%;border-radius:7px;background:linear-gradient(90deg,#004C3F,#2E7A66)}
:is([data-theme="dark"],[data-theme="amoled"]) .ac-fu .ba i{background:linear-gradient(90deg,#2E7A66,#7FB3A3)}
.ac-fu b{text-align:right;font-weight:600}.ac-fu .p{font-size:12.5px;color:var(--text-3)}.ac-fu .lk .p{justify-self:start;color:var(--ac-yt);font-weight:600;background:var(--ac-yb);border-radius:999px;padding:4px 10px}

.ac-q details{border-top:1px solid var(--line-soft)}.ac-q details:first-of-type{border-top:0}
.ac-q summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:12px;padding:12px 0;min-height:44px}.ac-q summary .x{flex:1}.ac-q summary b{display:block;font-weight:600}.ac-q summary small{display:block;font-size:12.5px;color:var(--text-3)}
.ac-q .de{padding:0 0 12px 34px;font-size:13px;color:var(--text-2)}.ac-q .de p{display:flex;justify-content:space-between;gap:12px;padding:5px 0}.ac-q .de span:last-child{text-align:right;overflow-wrap:anywhere}
.ac-ja{margin-top:14px}.ac-ja p{display:flex;justify-content:space-between;font-size:13px}.ac-ja b{font-weight:600}
.ac-ja>span{display:block;height:10px;border-radius:9px;background:var(--tile-bg);overflow:hidden;margin-top:6px}.ac-ja i{display:block;height:100%;border-radius:9px;background:var(--ac-path)}.ac-ja i.w{background:var(--ac-go)}.ac-ja i.a{background:var(--danger-text)}
.ac-nu{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;margin-top:16px;text-align:center;font-size:11.5px;color:var(--text-3)}
.ac-nu i{display:grid;place-items:center;height:38px;border-radius:10px;background:var(--accent-bg);color:var(--accent-text);margin-bottom:4px}.ac-nu .k i{background:var(--ac-rb);color:var(--danger-text)}.ac-nu .v i{background:var(--tile-bg);color:var(--text-3)}
.ac-te{columns:2;column-gap:36px;font-size:13px;color:var(--text-2)}.ac-te>div{break-inside:avoid;padding:8px 0 12px}.ac-te b{display:flex;gap:7px;align-items:center;font-weight:600;color:var(--text)}.ac-te p{margin-top:3px;overflow-wrap:anywhere}.ac-te p.i{display:flex;justify-content:space-between;gap:12px;color:var(--text-3)}.ac-te p.i span:last-child{text-align:right}.ac-te a{color:var(--accent-text);font-weight:600}
.ac-do{width:9px;height:9px;border-radius:50%;background:var(--ac-path);flex:none}.ac-do.warn{background:var(--ac-go)}.ac-do.alert{background:var(--danger-text)}.ac-do.unknown{background:var(--text-3)}
.ac-ok{color:var(--ac-path);flex:none}.ac-ok.warn{color:var(--ac-go)}.ac-ok.alert{color:var(--danger-text)}.ac-ok.unknown{color:var(--text-3)}

.ac-ca{margin-top:8px}.ac-ca>*{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 12px;align-items:center;width:100%;padding:10px 0;border:0;border-top:1px solid var(--line-soft);background:none;color:var(--text);text-align:left;font-size:14px;min-height:44px}.ac-ca>*:first-child{border-top:0}
.ac-ca b{font-weight:600;text-align:right;white-space:nowrap}.ac-ca small{grid-column:1/-1;font-size:12.5px;color:var(--text-3)}.ac-ca button:hover span:first-child{color:var(--accent-text)}
.ac-table{width:100%;border-collapse:collapse;font-size:13px;color:var(--text-2)}.ac-table td{padding:8px 0;border-top:1px solid var(--line-soft)}.ac-table tr:first-child td{border-top:0}.ac-table td:last-child{text-align:right}

@media (max-width:1100px){.ac-g>.s1{grid-column:span 2}.ac-g>.s2{grid-column:span 4}.ac-et{font-size:11px}.ac-dl{gap:12px}.ac-dl.a{grid-template-columns:34px minmax(0,1fr) minmax(0,1.5fr) minmax(0,1fr) 138px}.ac-jr{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:700px){
.ac-g{grid-template-columns:minmax(0,1fr)}.ac-g>*,.ac-g>.s1,.ac-g>.s2{grid-column:1/-1}
.ac .hh-hero.lo{padding:22px}
.ac-dl{grid-template-columns:34px minmax(0,1fr);gap:7px 12px;padding:13px 0}.ac-dl.a{grid-template-columns:34px minmax(0,1fr) auto}
.ac-et{display:none}.ac-mi{display:flex;gap:4px;margin-top:7px;width:120px}.ac-mi i{flex:1;height:5px;border-radius:9px;background:var(--line-soft)}.ac-mi .f{background:var(--ac-path)}.ac-mi .bl{background:var(--ac-go)}
.ac-dl .q,.ac-dl .q.w{grid-column:2/-1;grid-row:2}.ac-dl .e{grid-column:3;grid-row:1}
.ac-ch{width:100%}.ac-jr{grid-template-columns:minmax(0,1fr)}
.ac-f>summary{flex-wrap:wrap;padding:14px 16px}.ac-f>summary>span{flex:1}.ac-f>summary small{order:3;flex:1 0 100%}.ac-f>div{padding:0 16px 16px}
.ac-dr>div{width:100%;border-radius:0;padding:16px 18px calc(28px + env(safe-area-inset-bottom))}
.ac-fu>div{grid-template-columns:minmax(0,1fr) auto auto;gap:5px 10px}.ac-fu .ba{grid-column:1/-1;grid-row:2;height:12px}
.ac-te{columns:1}.ac-q .de{padding-left:0}
}
@media (max-width:360px){.ac-dl.a{grid-template-columns:34px minmax(0,1fr)}.ac-dl.a .e{grid-column:2;grid-row:3;justify-content:flex-start}}
@media (prefers-reduced-motion:reduce){.ac-dr,.ac-dr>div{animation:none}}
`
