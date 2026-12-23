// Styles de Mes voyageurs (23/12/2026, maquette validée par Jason). Le cadre,
// la carte verte, le tableau et le volet viennent de RESA_CSS et CANAL_CSS.
export const VOY_CSS = `
.jv-fav{display:flex;flex-direction:column;gap:2px;margin:0 -10px}
.jv-fav a{text-decoration:none;box-sizing:border-box;display:flex;align-items:center;gap:12px;width:100%;padding:8px 10px;border:none;border-radius:14px;background:none;color:#fff;font-size:14.5px;text-align:left;cursor:pointer}.jv-fav a:hover{background:rgba(255,255,255,.09)}
.jv-fav .n{font-size:13px;color:rgba(255,255,255,.75);width:62px;flex:none;text-align:right}
.jv-pips{display:inline-flex;gap:4px;align-items:center;flex:none}.jv-pips i{width:9px;height:9px;border-radius:50%;background:var(--c-airbnb)}
[data-theme="dark"] .jv-pips i,[data-theme="amoled"] .jv-pips i{background:var(--c-booking)}.jr .jr-hero .jv-pips i{background:#FFD56B}
.jv-av{width:42px;height:42px;border-radius:50%;flex:none;display:inline-flex;align-items:center;justify-content:center;font-size:13.5px;font-weight:600;background:var(--c-direct);color:#fff}
.jv-av.b1{background:var(--c-airbnb)}.jv-av.b2{background:var(--c-booking);color:#00261F}.jv-fav .jv-av{width:36px;height:36px;font-size:12.5px}.jv-fav .jv-av.b0{background:#FFD56B;color:#3A2C00}
.jv-st{display:inline-flex;gap:5px;align-items:center;font-size:12px;font-weight:600;line-height:1.4;padding:2px 9px;border-radius:999px;white-space:nowrap;background:var(--accent-bg);color:var(--accent-text)}
.jv-st.fidele{background:var(--jc-ambbg);color:var(--jc-amb)}.jv-st.signale{background:color-mix(in srgb,var(--danger) 12%,transparent);color:var(--danger)}.jv-st.bloque{background:var(--tile-bg);color:var(--text-2)}
.jr-c .jc-ic.r{background:color-mix(in srgb,var(--danger) 12%,transparent);color:var(--danger)}
.jv-nat input{width:128px;box-sizing:border-box;border:1px solid transparent;border-radius:999px;background:var(--tile-bg);color:var(--accent-text);font:600 13px var(--font-outfit),sans-serif;padding:8px 13px;cursor:pointer}
.jv-nat input::placeholder{color:var(--accent-text);opacity:1}.jv-nat input:focus{outline:2px solid var(--accent-text);outline-offset:1px;cursor:text}.jc-ev .jv-nat input{background:var(--panel-bg)}
.jv-do{display:flex;flex-wrap:wrap;gap:2px 14px;margin-top:3px}.jv-do button{display:inline-flex;align-items:center;gap:4px;border:none;background:none;padding:3px 0;font-size:12.5px;font-weight:600;color:var(--accent-text);cursor:pointer;text-align:left}.jv-do button:hover{text-decoration:underline}
.jv-note{font-size:13px;color:var(--text-2);margin-top:3px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.jv-note svg{vertical-align:-2px;margin-right:5px;color:var(--accent-text)}
.jv-srch{display:flex;align-items:center;gap:9px;flex:1 1 260px;min-width:0;background:var(--tile-bg);border-radius:999px;padding:0 6px 0 16px;color:var(--text-3)}
.jv-srch input{flex:1;min-width:0;border:none;background:none;outline:none;box-shadow:none;padding:11px 0;font:inherit;font-size:16px;color:var(--text)}.jv-srch:focus-within{box-shadow:0 0 0 2px var(--accent-text)}
.jv-chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:12px}.jv-chips b{font-weight:500;opacity:.72}
.jv-gh{font:400 21px/1.15 var(--font-fraunces),serif;margin:24px 0 10px}.jv-gh small{font:13px var(--font-outfit),sans-serif;color:var(--text-3);margin-left:8px}
.jv-r{display:grid;grid-template-columns:42px minmax(0,1.5fr) minmax(0,1.35fr) 96px 92px 78px;gap:14px;align-items:center;padding:10px 0;border-top:1px solid var(--line-soft);cursor:pointer}
.jv-r:hover .jv-nm a,.jv-k:hover .jv-nm a{color:var(--accent-text)}.jv-off{opacity:.65}.jr-tbl td>a{color:inherit;font-weight:600;text-decoration:none}
.jv-nm{min-width:0;line-height:1.35}.jv-nm>a,.jv-nm>b{text-decoration:none;margin-right:8px;color:var(--text);font-size:14px;font-weight:600;text-align:left;cursor:pointer;overflow-wrap:anywhere}
.jv-nm small,.jv-wh small{display:block;font-size:12.5px;color:var(--text-3);overflow-wrap:anywhere}.jv-nm small em{font-style:normal;color:var(--jc-amb)}.jv-wh{line-height:1.35;min-width:0}
.jv-sj{font-size:12.5px;color:var(--text-3);line-height:1.3}.jv-sj .jv-pips{display:flex;margin-bottom:4px}
.jv-q{display:flex;gap:6px;justify-content:flex-end}.jv-q .jc-ok{background:var(--tile-bg)}.jv-q .jc-ok:hover{background:var(--accent-text)}
.jv-ks{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,270px),1fr));gap:10px;margin-top:14px}.jv-gh+.jv-ks{margin-top:0}
.jv-k{display:flex;flex-direction:column;gap:12px;padding:16px;border-radius:18px;background:var(--tile-bg);cursor:pointer;min-width:0;transition:transform .2s,box-shadow .2s}.jv-k:hover{transform:translateY(-3px);box-shadow:0 12px 26px -16px rgba(0,30,20,.45)}
.jv-k .hd{display:flex;gap:12px;align-items:center}.jv-k .jv-nm{flex:1}.jv-k .jv-q .jc-ok{background:var(--panel-bg)}.jv-k .jv-q .jc-ok:hover{background:var(--accent-text)}
.jv-k .bg{display:flex;flex-wrap:wrap;gap:5px}.jv-k .jv-st{background:var(--panel-bg)}.jv-k .jv-st.fidele{background:var(--jc-ambbg)}.jv-k .jv-st.signale{background:color-mix(in srgb,var(--danger) 12%,transparent)}
.jv-k .ft{display:flex;align-items:flex-end;justify-content:space-between;gap:10px;margin-top:auto;padding-top:12px;border-top:1px solid var(--line-soft);font-size:12.5px;color:var(--text-3)}.jv-k .ft b{display:block;font:400 19px/1.25 var(--font-fraunces),serif;color:var(--text)}
.jv-more{display:flex;justify-content:center;margin-top:14px}
.jv-lb{display:flex;gap:10px;align-items:flex-start;padding:6px 4px;cursor:pointer;line-height:1.35}.jv-lb input{accent-color:var(--accent-text);width:16px;height:16px;margin:2px 0 0;flex:none}
.jv-nl{position:relative;display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:10px 24px;align-items:center}.jv-nl .big{font:300 58px/1 var(--font-fraunces),serif;color:var(--accent-text)}
.jv-nl h2{font:400 20px/1.25 var(--font-fraunces),serif;margin:0 0 4px}.jv-nl p{margin:0;color:var(--text-2);max-width:640px}
.jv-nl .ac{display:flex;flex-direction:column;gap:8px;padding-right:40px}.jv-nl .ac small{font-size:12.5px;color:var(--text-3);text-align:center}.jv-nl .x{position:absolute;right:10px;top:10px}
.jv-nl details{grid-column:2/4;font-size:13px;color:var(--text-2)}.jv-nl summary{cursor:pointer;color:var(--accent-text);font-weight:600}.jv-nl ul{margin:8px 0;padding-left:18px}.jv-nl li{margin:3px 0}
.jv-al{border-radius:14px;padding:12px 14px;font-size:13.5px;line-height:1.5;background:color-mix(in srgb,var(--danger) 10%,transparent);color:var(--text)}.jv-al b{color:var(--danger)}
.jv-tb .jr-tools{position:relative}
@media (max-width:1100px){.jv-r{grid-template-columns:42px minmax(0,1.4fr) minmax(0,1.2fr) 84px 78px}.jv-r .jr-mt{display:none}}
@media (max-width:768px){
 .jv-do button{padding:7px 0}
 .jv-nat input{width:104px}.jr-hero .jc-acts .jc-cta{padding-left:14px;padding-right:14px}.jv-cn{display:none}
 .jv-tb .jr-tools{width:100%}.jv-chips{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin-right:-16px;padding-right:16px}.jv-chips::-webkit-scrollbar{display:none}.jv-chips button{flex:none}
 .jv-r{grid-template-columns:42px minmax(0,1fr) auto;gap:1px 12px;padding:9px 0}.jv-r .jv-av{grid-row:1/3}.jv-r .jv-q{grid-row:1/3;grid-column:3}.jv-r .jv-wh{grid-column:2;font-size:13px;color:var(--text-2)}.jv-r .jv-wh small,.jv-r .jv-sj{display:none}
 .jv-nl{grid-template-columns:auto minmax(0,1fr)}.jv-nl .big{font-size:46px}.jv-nl h2{padding-right:34px;margin:0}.jv-nl .tx{display:contents}.jv-nl p,.jv-nl .ac,.jv-nl details{grid-column:1/3}.jv-nl .ac{padding:0}
}
@media (max-width:360px){.jv-tb .jr-tools{flex-wrap:wrap}.jv-fav a{gap:9px}.jv-fav .jv-pips{display:none}}
`
