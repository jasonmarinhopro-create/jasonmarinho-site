// Styles de la fiche complète d'un voyageur (23/12/2026, maquette validée par
// Jason). Le cadre et les boutons viennent de CANAL_CSS, RESA_CSS et VOY_CSS.
// Jaune volontairement rare, surtout en thème sombre (Jason : « trop puissant »).
export const FICHE_CSS = `
[data-theme="dark"] .jf,[data-theme="amoled"] .jf{--accent-text:#A9D0C3;--accent-bg:rgba(169,208,195,.1);--jc-amb:#E3CE9A;--jc-ambbg:rgba(227,206,154,.1)}
[data-theme="dark"] .jf .jc-cta.g,[data-theme="amoled"] .jf .jc-cta.g{background:#0F7D66;color:#fff}
.jf button:disabled{opacity:.55;cursor:default}
.jf-bk{display:flex;align-items:center;gap:8px;font-size:13.5px;color:var(--text-3);min-height:34px}.jf-bk>a{display:inline-flex;gap:7px;align-items:center;color:var(--text-2);text-decoration:none;font-weight:500;padding:6px 0}.jf-bk>a:hover{color:var(--accent-text)}
.jf-bk .n{margin-left:auto;display:flex;align-items:center;gap:2px}
.jr-c.jf-h{overflow:visible;padding:30px;gap:22px}.jr-c.jf-h::after{display:none}
.jf-h .in{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:24px;align-items:center}
.jf-big{width:100px;height:100px;border-radius:34px;background:#FFD56B;color:#3A2C00;display:grid;place-items:center;font:300 38px/1 var(--font-fraunces),serif;transform:rotate(-3deg)}
[data-theme="dark"] .jf-big,[data-theme="amoled"] .jf-big{background:rgba(255,255,255,.12);color:#fff}
.jr-hero.jf-h h1{font-size:clamp(30px,3.6vw,46px);margin:0 0 10px}
.jf-tags{display:flex;flex-wrap:wrap;gap:6px}.jf-t{display:inline-flex;gap:5px;align-items:center;font-size:12.5px;font-weight:600;line-height:1.4;padding:4px 11px;border-radius:999px;background:rgba(255,255,255,.14);color:#fff}.jf-t.y{background:rgba(255,213,107,.2);color:#FFE7A6}.jf-t.r{background:#B3261E;color:#fff}
.jf-co1{display:flex;flex-wrap:wrap;gap:2px 16px;margin-top:10px;font-size:14px;color:rgba(255,255,255,.82);user-select:text}.jf-co1 span{overflow-wrap:anywhere;min-width:0}
.jf-cd{text-align:center;border-radius:24px;background:rgba(0,38,31,.5);padding:16px 26px;font-size:13px;color:rgba(255,255,255,.8);max-width:220px}.jf-cd b{display:block;font:300 52px/1.05 var(--font-fraunces),serif;color:#FFD56B;white-space:nowrap}.jf-cd b.t{font-size:34px}
[data-theme="dark"] .jf-cd b,[data-theme="amoled"] .jf-cd b{color:#fff}
.jf-sen{display:flex;align-items:center;gap:10px 18px;flex-wrap:wrap;background:rgba(0,38,31,.55);border-radius:18px;padding:14px 20px;font-size:15px}.jf-sen span{display:flex;gap:9px;align-items:center;min-width:0;overflow-wrap:anywhere}.jf-sen svg{color:#A9D0C3;flex:none}.jf-sen b{margin-left:auto;font:300 26px/1 var(--font-fraunces),serif}.jf-sen a{color:inherit;text-decoration:none}.jf-sen a:hover{text-decoration:underline}
.jf-ct{position:relative;display:flex;gap:8px;flex-wrap:wrap}.jf-ct .sp{flex:1}
[data-theme="dark"] .jf-ct .jc-cta.y,[data-theme="amoled"] .jf-ct .jc-cta.y{background:#A9D0C3;color:#00261F}
.jf .jc-pop hr{border:0;border-top:1px solid var(--line-soft);margin:4px 8px;width:auto}.jf .jc-mi.del,.jf .jc-mi.del svg{color:var(--danger)}
.jf-hh{display:flex;justify-content:space-between;align-items:center;gap:6px 18px;flex-wrap:wrap}.jf-hh h2,.jf h2.jf-t2{font:400 22px/1.2 var(--font-fraunces),serif;margin:0}.jf-hh>div{display:flex;flex-wrap:wrap;gap:2px 16px}
.jf-pa{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);align-items:start;margin:20px 0 18px;position:relative}
.jf-pa button{position:relative;isolation:isolate;border:none;background:none;padding:0 4px;cursor:pointer;text-align:center;font-size:13px;color:var(--text-2);line-height:1.3}
.jf-pa button::before{content:"";position:absolute;z-index:-1;top:22px;left:calc(-50% + 28px);width:calc(100% - 56px);border-top:3px solid var(--line-soft)}.jf-pa button:first-child::before{display:none}.jf-pa .ok::before,.jf-pa .now::before{border-top-color:var(--c-airbnb)}
.jf-pa i{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;margin:0 auto 8px;background:var(--tile-bg);color:var(--text-3);box-shadow:0 0 0 5px var(--panel-bg);transition:box-shadow .15s}
.jf-pa .ok i{background:var(--c-airbnb);color:#fff}.jf-pa .now i{background:var(--jc-ambbg);color:var(--jc-amb)}.jf-pa .bad i{background:var(--danger);color:#fff}.jf-pa .sel{color:var(--text);font-weight:600}.jf-pa .sel i{box-shadow:0 0 0 3px var(--panel-bg),0 0 0 5px var(--accent-text)}
.jf-pa small{display:block;font-weight:400;font-size:12px;color:var(--text-3)}
.jf-pz .me-ed{background:var(--panel-bg)}.jf-pz .me-bu{margin:0;max-width:none}
.jf-pz{background:var(--tile-bg);border-radius:18px;padding:20px;display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:26px;align-items:center}.jf-pz.solo{grid-template-columns:minmax(0,1fr)}
.jf-pz h3{font:400 21px/1.25 var(--font-fraunces),serif;margin:0 0 6px}.jf-pz p{margin:0 0 14px;color:var(--text-2);max-width:620px}.jf-pz .jc-cta.l{background:var(--panel-bg)}.jf-pz .jc-lab{margin-bottom:8px}
.jf-w{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.jf-gp{display:grid;grid-template-columns:repeat(auto-fill,minmax(98px,1fr));gap:8px}.jf-gp>div{background:var(--panel-bg);border-radius:14px;padding:12px 6px;text-align:center;font-size:12.5px;line-height:1.35;overflow-wrap:anywhere}.jf-gp i{width:36px;height:36px;border-radius:50%;margin:0 auto 6px;display:grid;place-items:center;background:var(--c-airbnb);color:#fff;font-style:normal;font-weight:600}.jf-gp small{display:block;color:var(--text-3);font-size:12px}.jf-gp small.w{color:var(--jc-amb)}
.jf-gp .no{background:none;border:1.5px dashed var(--border);color:var(--text-3)}.jf-gp .no i{background:var(--panel-bg);color:var(--text-3)}.jf-gp .xt{box-shadow:inset 0 0 0 2px var(--danger)}.jf-gp .xt i{background:var(--danger)}
.jf-bu{background:#004C3F;color:#fff;border-radius:20px 20px 5px 20px;padding:14px 17px;font-size:13.5px;line-height:1.55;white-space:pre-line;overflow-wrap:anywhere;max-height:330px;overflow-y:auto}.jf-bu mark{background:rgba(169,208,195,.22);color:#D9F0E7;border-radius:5px;padding:0 4px}.jf-bu mark.t{background:rgba(255,213,107,.28);color:#FFE7A6}[data-theme="dark"] .jf-bu,[data-theme="amoled"] .jf-bu{background:#0F5B4B}
.jf-ta{width:100%;box-sizing:border-box;border:1px solid var(--border);border-radius:16px;background:var(--panel-bg);color:var(--text);padding:14px 16px;font:inherit;font-size:16px;line-height:1.5;resize:vertical;min-height:200px}
.jf-url{width:100%;box-sizing:border-box;border:1px solid var(--border);border-radius:12px;background:var(--panel-bg);color:var(--text-3);padding:9px 12px;font:inherit;font-size:13px;margin-top:10px}
.jf-num{width:62px;box-sizing:border-box;border:1px solid var(--border);border-radius:10px;background:var(--panel-bg);color:var(--text);padding:6px 8px;font:inherit;font-size:16px}
.jf-al{border-radius:14px;padding:11px 14px;font-size:13.5px;line-height:1.45;margin-bottom:12px;background:color-mix(in srgb,var(--danger) 10%,transparent)}.jf-al b{color:var(--danger)}
.jf-nt{display:flex;gap:9px;background:var(--panel-bg);border-radius:14px;padding:14px;white-space:pre-line;overflow-wrap:anywhere}.jf-nt svg{flex:none;margin-top:2px;color:var(--accent-text)}
.jf-mo{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:12px}.jf-mo button{display:flex;flex-direction:column;align-items:center;gap:7px;border-radius:18px;background:var(--panel-bg);border:2px solid transparent;padding:15px 6px;font-size:14px;font-weight:600;line-height:1.25;color:var(--text);cursor:pointer}.jf-mo svg{color:var(--accent-text)}.jf-mo .on{border:2px solid var(--accent-text);background:var(--accent-bg)}
.jf-pz .jc-chip{background:var(--panel-bg)}.jf-pz .jc-chip.on,.jf-re .jc-chip.on{background:#004C3F;color:#fff}[data-theme="dark"] .jf .jc-chip.on,[data-theme="amoled"] .jf .jc-chip.on{background:#0F7D66;color:#fff}
.jf-ex{margin-top:12px}
.jf-ri{display:flex;align-items:center;gap:12px 16px;flex-wrap:wrap}.jf-ri .x{flex:1 1 280px;color:var(--text-2)}.jf-ri .x b{display:block;font:400 20px/1.25 var(--font-fraunces),serif;color:var(--text)}
.jf-re{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:30px;align-items:center;background:linear-gradient(120deg,color-mix(in srgb,#A9D0C3 20%,var(--panel-bg)),var(--panel-bg) 62%)}
.jr-c.jf-re{padding:28px}[data-theme="dark"] .jf-re,[data-theme="amoled"] .jf-re{background:linear-gradient(120deg,color-mix(in srgb,#A9D0C3 9%,var(--panel-bg)),var(--panel-bg) 62%)}
.jf-re h2{font:300 32px/1.12 var(--font-fraunces),serif;letter-spacing:-.015em;margin:0 0 8px}.jf-re p{margin:0 0 16px;color:var(--text-2)}.jf-re .jc-lab{margin:0 0 7px}.jf-re .op{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:16px}.jf-re .jc-chip{background:var(--panel-bg);border:1px solid var(--line-soft)}
.jf-vo{display:flex;align-items:center;gap:12px;margin-bottom:18px;color:var(--text-3);font-size:13px}.jf-vo .jc-dt{background:var(--panel-bg);align-self:auto}.jf-vo .hr{flex:0 1 74px;border-top:2px dashed var(--c-airbnb);opacity:.6}
.jf-ab{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:14px}.jf-ab div{background:var(--tile-bg);border-radius:16px;padding:16px;font-size:13.5px;color:var(--text-2)}.jf-ab svg{color:var(--accent-text);display:block;margin-bottom:8px}.jf-ab b{display:block;font-size:14px;font-weight:600;color:var(--text)}
.jf-co{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(0,1fr);gap:10px;align-items:start}.jf-co>div{display:grid;gap:10px;min-width:0}.jf-co.nw{grid-template-columns:minmax(0,1fr)}.jf-co.nw>div{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}
.jf-sj{border-top:1px solid var(--line-soft);padding:14px 0}.jf-sj.off{opacity:.7}.jf-sj .l{display:grid;grid-template-columns:52px minmax(0,1fr) auto auto;gap:4px 14px;align-items:start}.jf-sj .m{font:400 19px/1.3 var(--font-fraunces),serif;white-space:nowrap}.jf-sj .l small{display:block;font-size:12.5px;color:var(--text-3)}.jf-sj .a{display:flex;flex-wrap:wrap;gap:0 16px;margin-top:2px;align-items:center}
.jf-pi{border:none;background:#FFF6DC;color:#3A2C00;transform:rotate(-.5deg)}.jf-pi .jc-lab{display:flex;justify-content:space-between;align-items:center;gap:8px;color:#6B5200}.jf-pi .jc-lab span{display:flex;gap:6px;align-items:center}.jf-pi .jc-lnk{color:#3A2C00;padding:0;text-decoration:underline}.jf-pi p{font:400 18px/1.4 var(--font-fraunces),serif;margin:10px 0 12px;white-space:pre-line;overflow-wrap:anywhere}.jf-pi .sm{font-size:12.5px;color:#6B5200}
.jf-pi .et{display:flex;flex-wrap:wrap;gap:6px;align-items:center;border-top:1px solid rgba(58,44,0,.14);margin-top:12px;padding-top:10px;font-size:12.5px;color:#6B5200}.jf-pi .et span{display:inline-flex;gap:4px;align-items:center;background:rgba(255,255,255,.65);border-radius:999px;padding:3px 5px 3px 10px}.jf-pi .et span button{border:none;background:none;padding:2px;display:flex;color:inherit;cursor:pointer}.jf-pi .et input{border:1px solid rgba(58,44,0,.25);border-radius:999px;background:rgba(255,255,255,.7);color:#3A2C00;padding:4px 11px;font:inherit;font-size:16px;width:150px;min-width:0}
[data-theme="dark"] .jf-pi,[data-theme="amoled"] .jf-pi{background:color-mix(in srgb,#E3CE9A 9%,var(--panel-bg));color:var(--text)}[data-theme="dark"] .jf-pi .jc-lab,[data-theme="amoled"] .jf-pi .jc-lab,[data-theme="dark"] .jf-pi .sm,[data-theme="amoled"] .jf-pi .sm,[data-theme="dark"] .jf-pi .et,[data-theme="amoled"] .jf-pi .et{color:var(--text-3)}[data-theme="dark"] .jf-pi .jc-lnk,[data-theme="amoled"] .jf-pi .jc-lnk{color:var(--text)}[data-theme="dark"] .jf-pi .et,[data-theme="amoled"] .jf-pi .et{border-top:1px solid var(--line-soft)}[data-theme="dark"] .jf-pi .et span,[data-theme="amoled"] .jf-pi .et span,[data-theme="dark"] .jf-pi .et input,[data-theme="amoled"] .jf-pi .et input{background:rgba(255,255,255,.1);color:var(--text)}
.jf-vi{display:flex;gap:10px;align-items:center;padding:9px 0;line-height:1.35;border-top:1px solid var(--line-soft)}.jc-lab+.jf-vi{border-top:none}.jf-vi>svg{flex:none;color:var(--accent-text)}.jf-vi.no{color:var(--text-2)}.jf-vi.no>svg{color:var(--text-3)}.jf-vi.ko>svg{color:var(--danger)}.jf-vi select{max-width:170px;border:1px solid var(--border);border-radius:999px;background:var(--tile-bg);color:var(--text);padding:7px 12px;font:inherit;font-size:16px}
.jf-st{display:flex;gap:1px}.jf-st button{border:none;background:none;padding:3px;display:flex;color:var(--text-3);cursor:pointer}.jf-st .on{color:#C99A2E}
.jf-hi{display:flex;gap:12px;align-items:center;padding:9px 0;border-top:1px solid var(--line-soft);line-height:1.35}.jf-hi:first-child{border-top:none}.jf-hi small{display:block;color:var(--text-3);font-size:12.5px}
.jf-ck{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:14px 22px}.jf-ck button{display:flex;gap:9px;align-items:center;width:100%;border:none;background:none;color:var(--text-2);padding:6px 0;font-size:14px;line-height:1.3;text-align:left;cursor:pointer}.jf-ck button.on{color:var(--text-3)}.jf-ck svg{flex:none;color:var(--accent-text)}
.jf-end{display:flex;justify-content:center;gap:22px;flex-wrap:wrap}
@media (max-width:1000px){.jf-co,.jf-co.nw>div,.jf-re,.jf-pz{grid-template-columns:minmax(0,1fr)}}
@media (max-width:768px){
 .jr-c.jf-h{padding:22px 18px;gap:18px}.jf-h .in{grid-template-columns:auto minmax(0,1fr);gap:16px}.jf-big{width:68px;height:68px;border-radius:24px;font-size:26px}
 .jf-cd{grid-column:1/3;display:flex;gap:12px;align-items:center;justify-content:center;padding:9px;max-width:none}.jf-cd b,.jf-cd b.t{font-size:30px}
 .jf-sen{padding:14px 16px;font-size:14px}.jf-sen b{margin-left:0;width:100%}
 .jf-ct .jc-cta{padding:11px 13px}.jf-ct .jc-cta.gl span,.jf-ct .sp,.jf-ct .gm{display:none}.jf-ct .ac{margin-left:auto}
 .jf-pa{grid-auto-columns:92px;overflow-x:auto;scrollbar-width:none;margin:14px -16px;padding:6px 8px}.jf-pa::-webkit-scrollbar{display:none}
 .jf-pz{padding:16px;gap:18px}.jr-c.jf-re{padding:20px 16px;gap:20px}.jf-re h2{font-size:27px}.jf-ab{grid-template-columns:minmax(0,1fr)}
 .jf-mo button{font-size:13px;padding:13px 4px}.jf-sj .l{grid-template-columns:50px minmax(0,1fr) auto}.jf-sj .l .m{grid-column:2;grid-row:2}.jf-sj .l .jc-rb{grid-column:3;grid-row:1/3}
}
@media (max-width:360px){.jf-pz .jc-cta{white-space:normal}}
`
