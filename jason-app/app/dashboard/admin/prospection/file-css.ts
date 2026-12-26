// Styles de la vue d'ensemble et de la file « Une personne à la fois » (26/12/2026),
// en plus de HH_CSS (style « accueil en cartes », docs/claude/design-app.md).
export const FILE_CSS = `
:where(.pf) *{box-sizing:border-box;min-width:0}
.pf button{font-family:inherit;cursor:pointer}.pf button:disabled{opacity:.6;cursor:default}
:where(.pf) :where(h1,h2,p){margin:0;text-wrap:pretty}
.pf :is(button,a,summary):focus-visible{outline:2px solid var(--accent-text);outline-offset:2px}.pf .hh-hero button:focus-visible{outline-color:#FFD56B}
.pf-g{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.pf-g .hh-hero{grid-column:span 2;grid-row:span 2;min-height:300px}.pf-g .w{grid-column:span 2}.pf-g .full{grid-column:1/-1}
.pf button.hh-c{text-align:left;font-size:inherit;width:100%;display:flex;flex-direction:column}
.pf-ct{font-family:var(--font-fraunces),serif;font-weight:400;font-size:19px;line-height:1.25;color:var(--text)}
.pf .hh-cta{border:0;min-height:44px;margin-top:0}
.pf-bar{display:block;height:8px;border-radius:9px;background:var(--tile-bg);overflow:hidden}.pf-bar i{display:block;height:100%;border-radius:9px;background:#2E7A66;transition:width .35s}
.pf-m{border-top:1px solid var(--line-soft)}.pf-m:first-of-type{border-top:0}
.pf-m summary{list-style:none;cursor:pointer;display:grid;grid-template-columns:104px minmax(0,1fr) 116px 14px;gap:12px;align-items:center;min-height:44px;font-size:14px;color:var(--text)}
.pf-m summary::-webkit-details-marker,.pf-d summary::-webkit-details-marker{display:none}
.pf-m summary svg,.pf-d summary svg{transition:transform .2s;color:var(--text-3)}.pf-m[open]>summary svg,.pf-d[open]>summary svg{transform:rotate(180deg)}
.pf-m summary span:nth-child(3){text-align:right;color:var(--text-2);font-size:13px;white-space:nowrap}
.pf-m p{font-size:13px;color:var(--text-2);line-height:1.55;padding:0 0 12px}
.pf-d{background:var(--panel-bg);border:1px solid var(--panel-border);border-radius:20px}
.pf-d>summary{list-style:none;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 20px;min-height:44px}
.pf-d>summary small{font-size:12.5px;color:var(--text-3);margin-left:8px}.pf-d>div{padding:0 20px 20px;display:flex;flex-direction:column;gap:14px}
.pf-top{display:flex;align-items:center;gap:14px;padding:12px 16px}.pf-top .pf-bar{flex:1}.pf-top span{font-size:13.5px;color:var(--text-2);white-space:nowrap}
.pf-q{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.45fr);gap:10px;align-items:start}
.pf-q .hh-c{animation-delay:0ms}
.pf-n{font-family:var(--font-fraunces),serif;font-weight:400;font-size:24px;line-height:1.2;color:var(--text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;outline:0}
.pf-b{background:var(--tile-bg);border-radius:16px;padding:14px 16px;margin-top:12px;font-size:14.5px;line-height:1.55;color:var(--text);white-space:pre-wrap;overflow-wrap:anywhere}
.pf-b small,.pf-e summary{display:block;font-size:12.5px;color:var(--text-3);margin-bottom:4px}
.pf-e{background:var(--tile-bg);border-radius:16px;padding:12px 16px;margin-top:8px;font-size:13.5px;line-height:1.55;color:var(--text-2)}.pf-e summary{cursor:pointer;margin:0}.pf-e div{margin-top:8px;white-space:pre-wrap;overflow-wrap:anywhere}
.pf-t{width:100%;min-height:320px;border:0;outline:0;border-radius:16px;background:var(--tile-bg);color:var(--text);font:inherit;font-size:16px;line-height:1.6;padding:16px;margin-top:12px;resize:vertical;transition:background .2s;field-sizing:content}
.pf-t:focus{background:color-mix(in srgb,var(--accent-text) 9%,var(--tile-bg))}
.pf-s{display:flex;align-items:center;gap:12px;width:100%;border:0;background:var(--tile-bg);border-radius:16px;padding:12px 16px;margin-top:8px;text-align:left;color:var(--text);font-size:14px}
.pf-s small{display:block;font-size:12.5px;color:var(--text-3);line-height:1.45}.pf-s>span{flex:1}
.pf-s i{flex:none;width:42px;height:24px;border-radius:99px;background:color-mix(in srgb,var(--text-3) 45%,transparent);position:relative;transition:background .2s}.pf-s i::after{content:"";position:absolute;left:3px;top:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:transform .2s}
.pf-s[aria-checked=true] i{background:#0F7D66}.pf-s[aria-checked=true] i::after{transform:translateX(18px)}
.pf-a{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:14px}.pf-a .y{margin-left:auto}
.pf-l{border:0;background:var(--tile-bg);color:var(--text-2);border-radius:999px;font-size:13.5px;padding:10px 15px;min-height:44px;display:inline-flex;align-items:center;gap:6px;text-decoration:none}.pf-l:hover{color:var(--text)}
.pf-err{margin-top:12px;font-size:13.5px;line-height:1.5;color:var(--danger)}
@media (max-width:1000px){.pf-g{grid-template-columns:repeat(2,minmax(0,1fr))}.pf-q{grid-template-columns:minmax(0,1fr)}}
@media (max-width:640px){.pf-g .hh-hero{min-height:0}.pf-g .hh-c:not(.w):not(.hh-hero){padding:16px}.pf .hh-big{font-size:34px}
.pf-m summary{grid-template-columns:92px minmax(0,1fr) 96px 12px;gap:8px}.pf-a .y{order:-1;width:100%;margin:0;justify-content:center}.pf-t{min-height:260px}}
@media (prefers-reduced-motion:reduce){.pf *{transition:none !important}}
`
