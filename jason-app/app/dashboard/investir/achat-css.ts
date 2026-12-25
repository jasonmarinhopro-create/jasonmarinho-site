// Styles de « Mon achat » (espace investisseur), en plus de HH_CSS et FORM_CSS.
export const ACHAT_CSS = `
.iv-g{display:grid;gap:10px;grid-template-columns:repeat(4,minmax(0,1fr))}
.iv-g .s2{grid-column:span 2}.iv-g .s4{grid-column:1/-1}.iv-g .r2{grid-row:span 2}
.iv-g button.hh-c{width:100%;text-align:left;font:inherit;color:var(--text);cursor:pointer;display:flex;flex-direction:column}
.iv-g button.hh-c>.hh-lab{width:100%}
.iv-g .hh-link:hover .hh-go{background:var(--accent-text);color:var(--panel-bg)}
.iv-g .hh-hero{min-height:320px}.iv-g .hh-hero .hh-cta{align-self:flex-start;position:relative;z-index:1;border:0;cursor:pointer;font-family:inherit;min-height:44px;padding:0 20px}
.iv-hs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1px;background:rgba(255,255,255,.12);border-radius:14px;overflow:hidden;position:relative;z-index:1}
.iv-hs div{background:rgba(0,38,31,.55);padding:12px 14px;min-width:0}.iv-hs small{display:block;font-size:12.5px;color:rgba(255,255,255,.72)}
.iv-hs b{display:block;margin-top:2px;font:300 25px/1.2 var(--font-fraunces),serif;white-space:nowrap}
.mf .iv-g .hh-lead{margin-top:12px}
.mf .iv-t{font:400 22px/1.25 var(--font-fraunces),serif;margin:12px 0 0;color:var(--text)}
.mf .iv-b{font:300 36px/1.05 var(--font-fraunces),serif;margin-top:14px;letter-spacing:-.02em;white-space:nowrap;color:var(--text)}
.mf .iv-n{font-size:14px;line-height:1.5;color:var(--text-2);margin:9px 0 0}.mf .iv-p{font-size:13px;line-height:1.45;color:var(--text-3);margin:10px 0 0}
.iv-r{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:11px 0;border-top:1px solid var(--line-soft);font-size:15px;color:var(--text)}
.iv-r:first-child,.hh-lab+.iv-r{border-top:0}.hh-lab+.iv-r{margin-top:8px}.iv-r>span:first-child{min-width:0}.iv-r b.m{flex:none;font:400 19px var(--font-fraunces),serif;white-space:nowrap}.iv-r.t b.m{font-size:27px}
.iv-r small{display:block;font-size:13px;line-height:1.4;color:var(--text-3)}
.iv-tag{flex:none;font-size:13px;font-weight:500;padding:5px 11px;border-radius:99px;background:var(--tile-bg);color:var(--text-2);white-space:nowrap}
.iv-tag.y{background:rgba(255,213,107,.4);color:#5E4600}.iv-tag.v{background:var(--accent-bg);color:var(--accent-text)}
[data-theme="dark"] .iv-tag.y,[data-theme="amoled"] .iv-tag.y{background:rgba(227,206,154,.16);color:#E3CE9A}
.iv-bi{display:block;width:100%;text-align:left;padding:14px 16px;border:0;border-radius:16px;background:none;color:var(--text);font:inherit;cursor:pointer}
.iv-bi:hover,.iv-bi.on{background:var(--tile-bg)}.iv-bi .l{display:flex;justify-content:space-between;gap:12px;align-items:baseline}
.iv-bi .l b{font-weight:600;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}.iv-bi .l i{font:400 19px var(--font-fraunces),serif;white-space:nowrap}
.iv-bi .l span{font-size:13.5px;color:var(--text-3);min-width:0}.iv-bi .l span:last-child{white-space:nowrap}
.iv-j{display:block;position:relative;height:7px;border-radius:9px;background:var(--line-soft);margin-top:11px}.iv-j i{display:block;height:100%;border-radius:9px;background:#2E7A66}.iv-j i.y{background:#D9A100}
.iv-j.r::after{content:"";position:absolute;left:70%;top:-4px;width:2px;height:15px;background:var(--text)}
.iv-j.m::after{content:"";position:absolute;left:50%;top:-4px;width:2px;height:15px;background:var(--text)}
[data-theme="dark"] .iv-j i,[data-theme="amoled"] .iv-j i{background:#6FC3A9}[data-theme="dark"] .iv-j i.y,[data-theme="amoled"] .iv-j i.y{background:#FFD56B}
.iv-v{padding:10px 0}.iv-v>div{display:flex;justify-content:space-between;gap:12px;align-items:baseline;font-size:15px}.iv-v b{font-weight:500}.iv-v.on b{font-weight:700}.iv-v i.m{font:400 19px var(--font-fraunces),serif;white-space:nowrap}
.iv-v small{font-size:13px;color:var(--text-3)}.iv-v:not(.on) .iv-j i{opacity:.45}
.iv-m{display:flex;gap:6px;align-items:flex-end;position:relative;z-index:1}.iv-m span{flex:1;min-width:0;text-align:center;font-size:12px;color:rgba(255,255,255,.75)}
.iv-m i{display:block;border-radius:6px;background:rgba(255,255,255,.28);margin-bottom:5px}.iv-m i.h{background:#FFD56B}
.iv-s{padding:14px 16px;border-radius:16px;background:var(--tile-bg);margin-top:10px}.iv-s>span{display:block;font-size:14px;color:var(--text)}.iv-s>b{display:block;font:300 25px/1.3 var(--font-fraunces),serif;color:var(--text)}.iv-s>small{display:block;font-size:13px;line-height:1.45;color:var(--text-3)}
.iv-oui{display:flex;gap:6px;flex:none}.iv-oui button{min-height:36px;padding:0 13px;border:0;border-radius:99px;background:var(--tile-bg);color:var(--text-2);font:500 13.5px var(--font-outfit),sans-serif;cursor:pointer}.iv-oui button.on{background:#004C3F;color:#fff}.iv-oui button.on.n{background:#FFD56B;color:#3A2C00}
.iv-pt{display:flex;height:12px;gap:3px;margin-top:16px}.iv-pt i{border-radius:4px;min-width:0}
.iv-lg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 18px;margin-top:14px;font-size:13.5px;color:var(--text-2)}.iv-lg i{display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:7px}.iv-lg b{display:block;font-weight:600;color:var(--text);padding-left:16px}
.iv-src{display:flex;flex-wrap:wrap;gap:4px 18px;align-items:center;padding:2px 4px}
.iv-c button{display:flex;width:100%;justify-content:space-between;gap:10px;align-items:center;min-height:44px;padding:0 14px;border:0;border-radius:12px;background:none;color:var(--text);font:500 15px var(--font-outfit),sans-serif;text-align:left;cursor:pointer}.iv-c button:hover{background:var(--tile-bg)}.iv-c small{color:var(--text-3);font-size:13px;font-weight:400}
@media (max-width:1100px){.iv-g{grid-template-columns:repeat(2,minmax(0,1fr))}.iv-g .s2{grid-column:1/-1}}
@media (max-width:700px){.iv-m{gap:4px}.iv-hs b{font-size:20px}.iv-hs div{padding:11px 11px}.iv-g .hh-hero{padding:22px;min-height:300px}.iv-g .hh-hero .hh-h1{font-size:34px}.mf .iv-b{font-size:32px}.iv-g .hh-c:not(.hh-hero){padding:18px}}
@media (max-width:480px){.iv-g{grid-template-columns:minmax(0,1fr)}.iv-r.q{flex-wrap:wrap}}
`
