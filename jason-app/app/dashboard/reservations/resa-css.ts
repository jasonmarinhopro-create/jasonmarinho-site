// Styles de Mes réservations (23/12/2026, maquette validée par Jason).
export const RESA_CSS = `
.jr{padding:20px var(--dash-page-px) 48px;display:flex;flex-direction:column;gap:10px;color:var(--text);font-size:14px;line-height:1.5}
.jr-top{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.jr-c{background:var(--panel-bg);border:1px solid var(--panel-border);border-radius:20px;padding:20px;min-width:0;box-shadow:0 1px 2px rgba(0,0,0,.04),0 8px 24px rgba(0,0,0,.05)}
.jr-hero{position:relative;overflow:hidden;overflow:clip;color:#fff;border:none;padding:28px;display:flex;flex-direction:column;justify-content:space-between;gap:18px;background:radial-gradient(120% 90% at 100% 0,rgba(255,213,107,.26),transparent 55%),linear-gradient(155deg,#0A5A4A,#004C3F 45%,#00261F)}
.jr-hero::after{content:"";position:absolute;width:420px;height:420px;right:-140px;bottom:-200px;border-radius:50%;border:1px solid rgba(255,255,255,.08);box-shadow:0 0 0 60px rgba(255,255,255,.025),0 0 0 120px rgba(255,255,255,.02);pointer-events:none}
.jr-hero>*{position:relative;z-index:1}.jr-hero .k{font-size:13px;color:rgba(255,255,255,.7)}
.jr-hero h1{font:300 clamp(30px,2.8vw,40px)/1.1 var(--font-fraunces),serif;letter-spacing:-.02em;margin:4px 0 0;color:#fff;overflow-wrap:anywhere}.jr-hero h1 em{color:#FFD56B}
.jr-hero p{margin:0;color:rgba(255,255,255,.82)}
.jr-live{display:inline-flex;align-items:center;gap:9px;margin-top:14px;padding:8px 14px;border-radius:999px;background:rgba(255,255,255,.1);font-size:13.5px;border:none;color:#fff;cursor:pointer;max-width:100%;text-align:left}.jr-live:hover{background:rgba(255,255,255,.18)}
.jr-hs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:1px;border-radius:14px;overflow:hidden;background:rgba(255,255,255,.12)}
.jr-hs div{background:rgba(0,38,31,.6);padding:12px 14px;font-size:12.5px;color:rgba(255,255,255,.72);line-height:1.35}.jr-hs b{display:block;font:300 27px/1.2 var(--font-fraunces),serif;color:#fff}
.jr .jr-hero .jc-cta.gl{background:rgba(255,255,255,.12);color:#fff}
.jr-c .jc-ic,.jr-c .jc-b{background:var(--tile-bg)}.jr-c .jc-ic.w{background:var(--jc-ambbg)}.jr-c .jc-b:hover{background:var(--accent-text)}
.jr-tb{position:relative;display:flex;align-items:center;gap:8px 12px;flex-wrap:wrap}
.jr-pls{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;flex:1 1 auto;min-width:0}.jr-pls::-webkit-scrollbar{display:none}
.jr-pls button{border:none;background:transparent;cursor:pointer;padding:8px 13px;border-radius:999px;font-size:13.5px;color:var(--text-2);white-space:nowrap;flex:none}.jr-pls button:hover{color:var(--accent-text)}
.jr-pls button.on{background:#004C3F;color:#fff;font-weight:600}[data-theme="dark"] .jr-pls button.on,[data-theme="amoled"] .jr-pls button.on{background:#F5CB62;color:#3A2C00}
.jr-tools{display:flex;gap:2px;align-items:center}.jr-sts{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:14px}
.jr-sts div{background:var(--tile-bg);border-radius:14px;padding:12px 16px;font-size:12.5px;color:var(--text-3);line-height:1.35}.jr-sts b{display:block;font:300 28px/1.15 var(--font-fraunces),serif;color:var(--text)}
.jr-mh,.jr-r{display:grid;grid-template-columns:52px minmax(0,1.15fr) minmax(0,1.5fr) 92px 172px;gap:14px}
.jr-mh{align-items:end;margin-top:22px;padding-bottom:8px}.jr-mh h3{grid-column:1/3;font:400 21px/1.15 var(--font-fraunces),serif;margin:0}.jr-mh h3 small{font:13px var(--font-outfit),sans-serif;color:var(--text-3);margin-left:8px}
.jr-sc{position:relative;height:16px;font-size:11.5px;color:var(--text-3)}.jr-sc span{position:absolute;transform:translateX(-50%)}
.jr-r{align-items:center;width:100%;padding:9px 0;border:none;border-top:1px solid var(--line-soft);background:none;color:inherit;font-size:14px;text-align:left;cursor:pointer}
.jr-r:hover .jr-nm{color:var(--accent-text)}.jr-nm{font-weight:600;line-height:1.3;min-width:0;overflow-wrap:anywhere}.jr-nm small{display:block;font-weight:400;font-size:12.5px;color:var(--text-3)}.jr-nm small i{display:none;font-style:normal}
.jr-tk{position:relative;height:30px;border-radius:9px;background:linear-gradient(90deg,var(--line-soft) 1px,transparent 1px) 0 0/calc(100%/31*7) 100%,var(--tile-bg);overflow:hidden}
.jr-tk .b{position:absolute;top:4px;height:22px;border-radius:7px}.jr-tk .b.oe{border-top-right-radius:0;border-bottom-right-radius:0}
.jr-tk em{position:absolute;top:0;line-height:30px;font-style:normal;font-size:12.5px;color:var(--text-2);white-space:nowrap}.jr-tk .n{position:absolute;top:0;bottom:0;width:2px;background:#E0A800}
.jr-mt{text-align:right;font-variant-numeric:tabular-nums;font-weight:600}.jr-mt small{font-weight:400;color:var(--text-3);font-size:12.5px}
.jr-en{display:flex;justify-content:flex-end;font-size:12.5px;color:var(--text-2)}
.jr-ghost{opacity:.38;pointer-events:none}.jr-ex{color:var(--text-2);margin:14px 0 0}
.jr-tbl{overflow-x:auto;margin-top:14px}.jr-tbl table{width:100%;border-collapse:collapse;font-size:13.5px}
.jr-tbl th{text-align:left;font-weight:500;color:var(--text-3);font-size:12.5px;padding:8px 10px;white-space:nowrap}.jr-tbl td{padding:11px 10px;border-top:1px solid var(--line-soft);cursor:pointer}
.jr-tbl tr:hover td{background:var(--accent-bg)}.jr-tbl .r{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}.jr-tbl i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:7px}
.jr-tbl td button{border:none;background:none;padding:0;color:inherit;font:inherit;font-weight:600;text-align:left;cursor:pointer}
.jr-veil{position:fixed;inset:0;z-index:98;background:rgba(0,20,15,.5)}
.jr-sheet{position:fixed;top:10px;right:10px;bottom:10px;width:min(430px,calc(100vw - 20px));z-index:99;overflow-y:auto;background:var(--panel-bg);border:1px solid var(--panel-border);border-radius:20px;box-shadow:0 24px 60px -18px rgba(0,30,20,.5);animation:jrIn .22s ease}
.jr-sheet .jc-pt{position:sticky;top:0;background:var(--panel-bg);z-index:2}
@keyframes jrIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.jr-sheet{animation:none}}
@media (max-width:1100px){.jr-top{grid-template-columns:minmax(0,1fr)}.jr-mh,.jr-r{grid-template-columns:52px minmax(0,1.2fr) minmax(0,1fr) 84px 160px}}
@media (max-width:768px){
 .jr-c{padding:16px}.jr-hero{padding:22px}.jr-hs{grid-template-columns:repeat(2,minmax(0,1fr))}.jr-sts{grid-template-columns:repeat(2,minmax(0,1fr))}.jr-sts b{font-size:24px}
 .jr-pls{flex:1 1 100%}.jr-tools{width:100%}.jr-tools .jc-seg{margin-right:auto}
 .jr-mh{display:block}.jr-sc{display:none}
 .jr-r{grid-template-columns:50px minmax(0,1fr) auto;gap:4px 12px}.jr-r .jc-dt{grid-row:1/3}.jr-tk{display:none}.jr-mt{align-self:start}.jr-en{grid-column:2/4;justify-content:flex-start}.jr-nm small i{display:inline}
 .jr-hide{display:none}
 .jr-sheet{top:auto;left:0;right:0;bottom:0;width:auto;max-height:88svh;border-radius:26px 26px 0 0;padding-bottom:env(safe-area-inset-bottom,0px)}
}
`
