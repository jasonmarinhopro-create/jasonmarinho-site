// Styles communs des pages Hôtes, Pros et Investisseurs (27/12/2026, maquette
// validée par Jason), en plus de HH_CSS. CSS constant, injecté par InlineStyle.
export const PEOPLE_CSS = `
.pe{display:flex;flex-direction:column;gap:10px;padding:20px var(--dash-page-px) 48px;width:100%;font-family:var(--font-outfit),sans-serif;color:var(--text);--pe-ok:var(--accent-text);--pe-am:var(--ton-ambre);--pe-ro:var(--danger)}
:where(.pe) *{box-sizing:border-box;min-width:0}
.pe button,.pe select,.pe input,.pe textarea{font-family:inherit}.pe button{cursor:pointer}.pe button:disabled{opacity:.55;cursor:default}
.pe :is(button,a,select):focus-visible{outline:2px solid var(--accent-text);outline-offset:2px}.pe .hh-hero :is(button,a):focus-visible{outline-color:#FFD56B}
.pe-top{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.pe-top.seul{grid-template-columns:minmax(0,1fr)}
.pe .hh-hero{min-height:300px}.pe-top.seul .hh-hero{min-height:220px}
.pe-ph{margin:10px 0 0;font-size:15.5px;color:rgba(255,255,255,.88)}
.pe .hh-cta{border:0;min-height:44px;margin-top:18px}
.pe-st{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:1px;background:rgba(255,255,255,.12);border-radius:14px;overflow:hidden}
.pe-st div{background:rgba(0,38,31,.55);padding:13px 15px;font-size:12.5px;line-height:1.35;color:rgba(255,255,255,.78)}
.pe-st b{display:block;font-family:var(--font-fraunces),serif;font-weight:300;font-size:30px;line-height:1.15;color:#fff;font-variant-numeric:tabular-nums}
.pe-voir{display:flex;flex-direction:column}.pe-voir ul{list-style:none;margin:0;padding:0;flex:1;display:flex;flex-direction:column;justify-content:space-evenly}
.pe-voir li{display:flex;align-items:center;gap:12px;padding:12px 0;border-top:1px solid var(--line-soft)}.pe-voir li:first-child{border-top:0}
.pe-lig{flex:1;display:block;border:0;background:none;padding:0;text-align:left;color:var(--text);font-size:14px}
.pe-lig>span{display:flex;align-items:center;gap:8px}.pe-lig small{display:block;font-size:13px;line-height:1.4;color:var(--text-2);margin-top:2px}
.pe-nm{font-weight:600;font-size:15.5px;line-height:1.3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pe-rest{display:flex;align-items:center;justify-content:space-between;min-height:44px;border:0;border-top:1px solid var(--line-soft);background:none;color:var(--accent-text);font-size:13.5px;font-weight:600;padding:0}
.pe-av{width:42px;height:42px;flex:none;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:14px;font-weight:600;color:var(--accent-text);background:var(--accent-bg) center/cover no-repeat}.pe-av.sq{border-radius:13px}
.pe-tag{display:inline-flex;align-items:center;gap:5px;flex:none;padding:3px 9px;border-radius:99px;font-size:12px;font-weight:600;line-height:1.35;white-space:nowrap;color:var(--c,var(--pe-ok));background:color-mix(in srgb,var(--c,var(--accent-text)) 13%,transparent)}
.pe-tag i{width:7px;height:7px;border-radius:50%;background:currentColor;flex:none}.pe-tag.am{--c:var(--pe-am)}.pe-tag.ro{--c:var(--pe-ro)}.pe-tag.gr{--c:var(--text-3)}
.pe-b{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:44px;padding:0 15px;border:0;border-radius:99px;background:var(--accent-bg);color:var(--accent-text);font-size:13.5px;font-weight:600;white-space:nowrap;text-decoration:none;transition:filter .2s}
.pe-b:hover{filter:brightness(1.06)}.pe-b.y{background:#FFD56B;color:#3A2C00}.pe-b.on{background:var(--tab-pill);color:var(--tab-on)}.pe-b.n{background:none;color:var(--text-2)}.pe-b.r{width:44px;padding:0;flex:none}.pe-b.ro{background:none;color:var(--pe-ro)}
.pe-seg{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:6px;margin-top:12px}
.pe-seg button{text-align:left;border:0;border-radius:15px;background:var(--tile-bg);color:var(--text-2);padding:10px 14px;font-size:13px;line-height:1.35;transition:background .2s}
.pe-seg b{display:block;font-family:var(--font-fraunces),serif;font-weight:400;font-size:24px;line-height:1.2;color:var(--text)}
.pe-seg button.on{background:var(--tab-pill);color:var(--tab-on)}.pe-seg button.on b{color:var(--tab-on)}
.pe-ask{display:flex;align-items:center;justify-content:space-between;gap:14px;margin-top:10px;padding:14px 16px;border-radius:16px;font-size:14px;line-height:1.5;background:color-mix(in srgb,#FFD56B 24%,var(--panel-bg));color:var(--text)}
.pe-out{display:flex;gap:8px;margin-top:10px;position:relative}
.pe-find{flex:1;display:flex;align-items:center;gap:10px;min-height:44px;padding:0 15px;border-radius:99px;background:var(--tile-bg);color:var(--text-3)}.pe-find input{flex:1;border:0;outline:0;background:none;color:var(--text);font-size:16px;height:44px}
.pe-sel{min-height:44px;border:0;border-radius:99px;background:var(--accent-bg);color:var(--accent-text);font-size:13.5px;font-weight:600;padding:0 12px;max-width:230px}.pe-sel option{background:var(--panel-bg);color:var(--text)}
.pe-men{position:absolute;right:0;top:50px;z-index:20;min-width:240px;padding:6px;border-radius:16px;background:var(--panel-bg);border:1px solid var(--panel-border);box-shadow:var(--shadow-md);display:flex;flex-direction:column}
.pe-men button{display:flex;align-items:center;gap:10px;min-height:44px;padding:0 12px;border:0;border-radius:11px;background:none;color:var(--text);font-size:14px;text-align:left}.pe-men button:hover{background:var(--tile-bg)}.pe-men button.ro{color:var(--pe-ro)}
.pe-pf{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-top:14px;font-size:13px;color:var(--text-2)}.pe-pf b{color:var(--text);font-weight:600}
.pe-pf i,.pe-spl{display:block;height:6px;border-radius:9px;margin-top:6px;background:var(--tile-bg);overflow:hidden}.pe-pf u{display:block;height:100%;border-radius:9px;background:#2E7A66}
.pe-no{margin:8px 0 0;font-size:12.5px;line-height:1.5;color:var(--text-3)}
.pe-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,244px),1fr));gap:10px}
.pe-k{display:flex;flex-direction:column;background:var(--panel-bg);border:1px solid var(--panel-border);border-radius:20px;overflow:hidden;box-shadow:0 1px 2px rgba(0,0,0,.04),0 8px 24px rgba(0,0,0,.05);transition:transform .25s,box-shadow .25s}
.pe-k:hover{transform:translateY(-3px);box-shadow:var(--shadow-md)}.pe-k.on{outline:2px solid var(--accent-text);outline-offset:2px}
.pe-km{flex:1;display:flex;flex-direction:column;align-items:stretch;border:0;background:none;padding:0;text-align:left;color:var(--text);font-size:13px}
.pe-kb{flex:1;display:flex;flex-direction:column;gap:7px;padding:14px 15px}
.pe-id{display:flex;align-items:center;gap:11px}.pe-id>span:last-child{flex:1;display:flex;flex-direction:column}
.pe-s{font-size:12.5px;line-height:1.4;color:var(--text-2)}.pe-s.d{color:var(--text-3)}.pe-el{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pe-bs{display:flex;flex-wrap:wrap;gap:5px}
.pe-bar{display:flex;gap:3px;margin-top:2px}.pe-bar i{flex:1;height:6px;border-radius:9px;background:color-mix(in srgb,var(--text) 11%,transparent)}.pe-bar .fait{background:#2E7A66}.pe-bar .en_cours{background:#E0A800}.pe-bar .probleme{background:var(--pe-ro)}
[data-theme="light"] .pe-bar .fait{background:#004C3F}
.pe-nb{display:flex;flex-wrap:wrap;gap:3px 12px;margin-top:auto;padding-top:9px;border-top:1px solid var(--line-soft);font-size:12.5px;color:var(--text-2)}.pe-nb b{font-weight:600;color:var(--text)}
.pe-act{display:flex;border-top:1px solid var(--line-soft)}.pe-act>*{flex:1;display:flex;align-items:center;justify-content:center;gap:6px;min-height:44px;padding:0 4px;border:0;background:none;font-size:13px;font-weight:600;color:var(--accent-text);text-decoration:none;white-space:nowrap}.pe-act>*+*{border-left:1px solid var(--line-soft)}.pe-act>span{color:var(--text-3);font-weight:500}
.pe-act>:is(a,button):hover{background:var(--tile-bg)}
.pe-cv{position:relative;display:block;height:132px;background:linear-gradient(135deg,var(--accent-bg),var(--tile-bg));background-position:center;background-size:cover;color:var(--accent-text)}
.pe-cv .pe-av{position:absolute;left:12px;bottom:10px;background:var(--panel-bg)}.pe-cv>svg{position:absolute;right:14px;bottom:10px;opacity:.26}
.pe-cv .pe-tag{position:absolute;top:9px;left:9px;background:var(--panel-bg)}.pe-cv .pe-tag.fo{left:auto;right:9px;background:#FFD56B;color:#3A2C00}
.pe-met{display:inline-flex;align-items:center;gap:5px;font-size:12.5px;font-weight:600;color:var(--accent-text)}
.pe-prj{display:flex;flex-direction:column;gap:2px;padding:10px 12px;border-radius:12px;background:var(--tile-bg);font-size:12.5px;line-height:1.4;color:var(--text-2);overflow-wrap:anywhere}.pe-prj b{font-size:14px;font-weight:600;color:var(--text)}
.pe-vide{padding:34px 20px;text-align:center;font-size:14px;color:var(--text-2)}.pe-plus{display:flex;justify-content:center;margin-top:4px}
.pe-fond{position:fixed;inset:0;background:rgba(0,20,16,.42);z-index:97}
.pe-pan{position:fixed;top:0;right:0;bottom:0;z-index:98;width:min(500px,100%);overflow-y:auto;overscroll-behavior:contain;background:var(--panel-bg);box-shadow:var(--shadow-md);animation:peIn .24s ease}
@keyframes peIn{from{transform:translateX(24px);opacity:0}to{transform:none;opacity:1}}
.pe-ph0{padding:18px 22px 22px;color:#fff;background:radial-gradient(120% 120% at 100% 0%,rgba(255,213,107,.24),transparent 55%),linear-gradient(155deg,#0A5A4A,#004C3F 45%,#00261F)}
.pe-ph0 .pe-nav{display:flex;align-items:center;gap:8px;font-size:13.5px}.pe-ph0 .pe-b{background:rgba(255,255,255,.13);color:#fff}.pe-ph0 .pe-b:focus-visible{outline-color:#FFD56B}
.pe-ph0 .pe-id{margin-top:16px;gap:14px}.pe-ph0 .pe-av{width:58px;height:58px;font-size:18px;background-color:#FFD56B;color:#3A2C00}
.pe-ph0 h2{margin:0;font-family:var(--font-fraunces),serif;font-weight:300;font-size:27px;line-height:1.15;overflow-wrap:anywhere}.pe-ph0 p{margin:3px 0 0;font-size:13.5px;color:rgba(255,255,255,.8);overflow-wrap:anywhere}
.pe-nom{width:100%;border:0;outline:0;border-radius:10px;padding:6px 10px;background:rgba(255,255,255,.14);color:#fff;font-size:18px}
.pe-pb{padding:20px 22px 32px;display:flex;flex-direction:column;gap:20px}
.pe-co{padding:16px;border-radius:18px;background:color-mix(in srgb,#FFD56B 24%,var(--panel-bg))}.pe-co h3{margin:0;font-family:var(--font-fraunces),serif;font-weight:400;font-size:19px;line-height:1.3}
.pe-co textarea,.pe-co input{width:100%;border:0;outline:0;border-radius:14px;background:var(--panel-bg);color:var(--text);font-size:16px;line-height:1.5;padding:12px 14px;margin-top:10px;display:block}.pe-co input{height:44px;padding:0 14px;font-weight:600}.pe-co textarea{min-height:190px;resize:vertical;field-sizing:content}
.pe-rg{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:12px}
.pe-til{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:8px}.pe-til div{padding:10px 14px;border-radius:14px;background:var(--tile-bg);font-size:12.5px;color:var(--text-2)}.pe-til b{display:block;font-family:var(--font-fraunces),serif;font-weight:400;font-size:25px;line-height:1.2;color:var(--text)}
.pe-li{display:flex;align-items:baseline;justify-content:space-between;gap:14px;padding:10px 0;border-top:1px solid var(--line-soft);font-size:14px;color:var(--text-2)}.pe-li>span:last-child{text-align:right;color:var(--text);font-weight:500;overflow-wrap:anywhere}.pe-li small{display:block;font-size:12.5px;font-weight:400;color:var(--text-3)}
.pe-pas{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;margin-top:12px;text-align:center;font-size:11.5px;color:var(--text-2)}.pe-pas i{display:flex;align-items:center;justify-content:center;width:28px;height:28px;margin:0 auto 5px;border-radius:50%;border:1px dashed var(--text-3);color:#FFD56B}.pe-pas .fait i{border:0;background:#004C3F}.pe-pas .en_cours i{border:0;background:#FFD56B}.pe-pas .probleme i{border:0;background:var(--pe-ro)}
.pe-spl{display:flex;gap:3px;height:8px;margin:9px 0 7px;background:none}.pe-spl i{border-radius:9px;min-width:4px}
.pe-h{display:none}
@media (max-width:1100px){.pe-seg{grid-auto-flow:row;grid-template-columns:repeat(3,minmax(0,1fr))}}
@media (max-width:900px){.pe-top{grid-template-columns:minmax(0,1fr)}.pe .hh-hero{min-height:0}}
@media (max-width:700px){
 .pe .hh-hero{padding:22px}.pe .hh-c:not(.hh-hero){padding:16px}
 .pe-voir li .pe-b span{display:none}.pe-voir li .pe-b{width:44px;padding:0;border-radius:50%;flex:none}
 .pe-seg{display:flex;flex-wrap:wrap}.pe-seg button{display:flex;align-items:center;gap:7px;min-height:44px;padding:0 13px}.pe-seg b{font-size:19px}
 .pe-ask{flex-wrap:wrap}.pe-out{flex-wrap:wrap}.pe-find{flex:1 0 calc(100% - 52px);order:-2}.pe-out.nu .pe-find{flex-basis:100%}.pe-men-b{order:-1}.pe-sel{flex:1;max-width:none}
 .pe-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.pe-kb{padding:12px 11px}.pe-id{gap:8px}.pe-k .pe-id .pe-av{width:34px;height:34px;font-size:12px}
 .pe-cv{height:104px}.pe-k .pe-lg{display:none}.pe-cv .pe-tag.fo{padding:4px 6px}.pe-k .pe-act svg{display:none}.pe-pf{gap:10px;font-size:12.5px}.pe-h{display:inline}.pe-k .pe-mail{display:none}
 .pe-pas{font-size:0;gap:2px}
}
@media (max-width:350px){.pe-grid{grid-template-columns:minmax(0,1fr)}}
@media (prefers-reduced-motion:reduce){.pe-k,.pe-pan{transition:none;animation:none}}
`
