// Styles communs aux pages « Devis », « Trouver des clients » et « Demandes
// reçues » des pros (23/12/2026), en plus de HH_CSS. CSS constant, injecté par
// InlineStyle.
export const PP_CSS = `
.pp{display:grid;gap:10px;width:100%;grid-template-columns:minmax(0,1fr)}
.pp-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.pp .hh-c button,.pp .hh-btn{font-family:inherit}
.pp button.hh-btn,.pp a.hh-btn{border:none;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;gap:5px;white-space:nowrap}
.pp button.hh-btn:hover,.pp a.hh-btn:hover{background:var(--accent-text);color:var(--panel-bg)}
.pp .hh-tabs span{opacity:.65;margin-left:3px}
.pp-hero.hh-hero{min-height:0;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);gap:30px;align-items:center;padding:28px 30px}
.pp-hero.seul.hh-hero{grid-template-columns:minmax(0,1fr)}
.pp-hero>*{position:relative;z-index:1;min-width:0}
.pp-hero .hh-h1{font-size:42px;margin:0}
.pp-hero p{margin:12px 0 0;font-size:14.5px;line-height:1.5;color:rgba(255,255,255,.8);max-width:46ch}
.pp-hero .hh-cta{margin-top:20px}
.pp-gl{background:rgba(255,255,255,.09);border:1px solid rgba(255,255,255,.14);border-radius:16px;padding:18px 20px}
.pp-gl small{font-size:12.5px;color:rgba(255,255,255,.75)}
.pp-n{font-family:var(--font-fraunces),serif;font-weight:300;font-size:46px;line-height:1.1;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.pp-n span{font-size:20px;letter-spacing:0;opacity:.7;margin-left:8px}
.pp-split{display:flex;gap:4px;height:12px;margin:14px 0 10px}
.pp-split i{border-radius:9px;min-width:8px;transform-origin:left;animation:ppGrow .8s cubic-bezier(.2,.8,.2,1) both}
@keyframes ppGrow{from{transform:scaleX(0)}}
.pp-leg{display:flex;gap:6px 18px;flex-wrap:wrap;font-size:13px;color:rgba(255,255,255,.88)}
.pp-leg i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px}
.pp-stats{display:flex;padding:0;overflow:hidden}
.pp-stats>div{flex:1;padding:14px 18px;min-width:0}.pp-stats>div+div{border-left:1px solid rgba(255,255,255,.14)}
.pp-stats .pp-n{font-size:34px}
.pp-find{display:flex;align-items:center;gap:8px;padding:9px 14px;border-radius:999px;background:var(--tile-bg);color:var(--text-3);min-width:0}
.pp-find:focus-within{outline:2px solid var(--accent-text);outline-offset:1px}
.pp-find input{border:none;outline:none;background:transparent;font:inherit;font-size:13.5px;color:var(--text);width:100%;min-width:0}
.pp-bar{display:flex;align-items:center;gap:10px;justify-content:space-between;flex-wrap:wrap}.pp-bar .hh-ct{margin:0}.pp-bar .pp-find{flex:0 1 260px}
.pp-more{background:none;border:none;padding:4px 0;font-size:13px;font-weight:600;color:var(--accent-text);cursor:pointer;text-align:left;display:inline-flex;align-items:center;gap:6px}
.pp-more:hover{text-decoration:underline;text-underline-offset:3px}
.pp-ifo{display:flex;align-items:center;gap:14px}.pp-ifo>div{flex:1;min-width:0}.pp-ifo .hh-ct{margin:0}.pp-ifo .hh-note{margin-top:3px}
.pp-tip{display:flex;gap:12px;align-items:center;padding:14px 18px;border-radius:16px;background:color-mix(in srgb,#FFD56B 20%,var(--panel-bg));color:var(--text);font-size:13.5px;line-height:1.5}
.pp-tip svg{flex-shrink:0;color:var(--accent-text)}.pp-tip .hh-cta svg{color:inherit}.pp-tip>div{flex:1 1 260px;min-width:0}.pp-tip.wrap{flex-wrap:wrap}.pp-tip .hh-cta{margin:0;border:none;cursor:pointer}
/* Devis */
.pp-kb{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:16px}
.pp-col{border-radius:16px;background:var(--tile-bg);padding:14px;display:flex;flex-direction:column;gap:10px;min-width:0}
.pp-colh{display:flex;align-items:center;gap:8px;font-size:13.5px;font-weight:600;color:var(--text)}.pp-colh span{margin-left:auto;font-weight:500;color:var(--text-3)}.pp-colh i{width:9px;height:9px;border-radius:50%}
.pp-doc{position:relative;background:var(--panel-bg);border-radius:12px;clip-path:polygon(0 0,calc(100% - 22px) 0,100% 22px,100% 100%,0 100%);padding:14px 16px;transition:transform .2s;min-width:0}
.pp-doc:hover{transform:translateY(-2px)}
.pp-doc::before{content:"";position:absolute;right:0;top:0;width:22px;height:22px;background:color-mix(in srgb,var(--accent-text) 18%,var(--panel-bg));border-radius:0 0 0 7px}
.pp-doc small{display:block;font-size:12px;color:var(--text-3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding-right:14px}
.pp-doc>a{display:block;font-size:14.5px;font-weight:600;margin-top:3px;color:var(--text);text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pp-doc>a::after{content:"";position:absolute;inset:0}
.pp-doc .m{font-family:var(--font-fraunces),serif;font-size:24px;font-weight:300;margin-top:8px;color:var(--text);font-variant-numeric:tabular-nums}
.pp-docf{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px;font-size:12.5px;color:var(--text-2);min-height:30px}
.pp-docf button{position:relative;z-index:1}
.pp-doc.dr{clip-path:none;background:transparent;border:1.5px dashed var(--border)}.pp-doc.dr::before{display:none}.pp-doc.dr .hh-btn{background:var(--panel-bg)}
.pp-vide{flex:1;min-height:92px;display:flex;align-items:center;justify-content:center;gap:8px;text-align:center;padding:12px;border:1.5px dashed var(--border);border-radius:12px;font-size:13px;color:var(--text-3);text-decoration:none}
a.pp-vide{color:var(--accent-text);font-weight:600;font-size:13.5px}a.pp-vide:hover{background:var(--accent-bg)}
.pp-clos{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:10px}.pp-clos .pp-doc{background:var(--tile-bg)}
.pp-end{margin-top:14px}
.pp-paper{background:#fff;color:#0B1D16;border-radius:10px;padding:22px 24px;transform:rotate(1.6deg);box-shadow:0 26px 50px -22px rgba(0,0,0,.6);width:min(400px,100%);margin:0 auto;font-size:13px;box-sizing:border-box}
.pp-paper h2{font-family:var(--font-fraunces),serif;font-weight:400;font-size:21px;margin:0;color:#0B1D16}
.pp-paper .r{display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-bottom:1px solid #EAEEEB}
.pp-paper .r:first-child,.pp-paper .t{border:none;align-items:center;font-weight:600}.pp-paper .r span{color:#54635B}.pp-paper .r.l span{color:#0B1D16}
.pp-paper .t b{font-family:var(--font-fraunces),serif;font-weight:300;font-size:27px}
.pp-stamp{display:inline-flex;align-items:center;gap:5px;margin-top:6px;padding:6px 12px;border-radius:99px;background:#FFD56B;color:#3A2C00;font-weight:600}
/* Trouver des clients */
.pp-cl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.pp-cl.neuf>.pp-gc{order:-1}
.pp-msg{display:flex;flex-direction:column}.pp-msg .hh-compose{flex:1;display:flex;flex-direction:column}.pp-msg .hh-fb{flex:1;background:transparent;border:none;padding:4px 0;white-space:pre-line;overflow-wrap:anywhere;font-size:14px}.pp-msg .hh-fb span{display:block;-webkit-line-clamp:none}.pp-msg .hh-preview{border:none;background:var(--tile-bg);align-items:center}.pp-msg .hh-preview i{width:92px;min-height:62px;align-self:stretch}.pp-msg .hh-actions{margin-top:14px}
.pp-gc{display:flex;flex-direction:column;gap:12px;height:0;min-height:100%;box-sizing:border-box}
.pp-tags{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin:0 -20px;padding:2px 20px;flex-shrink:0;-webkit-mask-image:linear-gradient(90deg,transparent,#000 20px,#000 calc(100% - 36px),transparent);mask-image:linear-gradient(90deg,transparent,#000 20px,#000 calc(100% - 36px),transparent)}
.pp-tags::-webkit-scrollbar{display:none}
.pp-tags button{flex-shrink:0;font-size:12px;padding:5px 11px;border-radius:999px;border:none;background:var(--tile-bg);color:var(--text-2);cursor:pointer}
.pp-tags button.on{background:var(--accent-bg);color:var(--accent-text);font-weight:600;box-shadow:inset 0 0 0 1px var(--accent-text)}
.pp-gs{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;margin:0 -10px 0 0;padding:0 10px 0 0;list-style:none;scrollbar-width:thin;scrollbar-color:var(--border) transparent}
.pp-g{display:flex;align-items:center;gap:12px;padding:11px 0;border-top:1px solid var(--line-soft);font-size:14px;color:var(--text)}.pp-g:first-child{border-top:none}
.pp-g>div{flex:1;min-width:0}.pp-g b{font-weight:500;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;line-height:1.35}.pp-g small{display:block;font-size:12.5px;color:var(--text-3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pp-g.suite{margin-top:12px;border-top:none;position:relative;padding-top:42px}.pp-g.suite::before{content:"À découvrir";position:absolute;top:0;left:0;right:0;border-top:1px solid var(--line-soft);padding-top:14px;font-size:12.5px;font-weight:500;color:var(--text-3)}
.pp-fb{width:38px;height:38px;border-radius:12px;display:flex;align-items:center;justify-content:center;flex-shrink:0;background:var(--tile-bg);color:var(--accent-text)}.pp-fb.ok{background:#004C3F;color:#FFD56B}
.pp-x{width:30px;height:30px;flex-shrink:0;border-radius:50%;border:none;background:transparent;color:var(--text-3);display:inline-flex;align-items:center;justify-content:center;cursor:pointer}.pp-x:hover{background:var(--tile-bg);color:var(--text)}
.pp button.hh-btn.oui{background:#FFD56B;color:#3A2C00}
.pp-tel{display:none}
/* Carte des autres groupes : --m-* = teintes du plan */
.pp-map.hh-c{--m-fond:#E3ECE5;--m-parc:#D3E2D7;--m-rue:#fff;--m-eau:#B9D4CB;--m-nom:#004C3F;padding:0;overflow:hidden;display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.5fr);min-height:300px}
[data-theme="amoled"] .pp-map.hh-c{--m-fond:#0B1512;--m-parc:#10211B;--m-rue:#1D332B;--m-eau:#14392F;--m-nom:#F4F1E6}
.pp-mt{padding:28px;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;gap:10px}.pp-mt .hh-ct{margin:0;font-size:23px;line-height:1.25;overflow-wrap:anywhere}.pp-mt p{margin:0;font-size:14px;line-height:1.5;color:var(--text-2)}
.pp-mp{position:relative;min-width:0;background:var(--m-fond);overflow:hidden}
.pp-mf{position:absolute;inset:0;width:100%;height:100%}.pp-mf .parc{fill:var(--m-parc)}.pp-mf .eau{fill:none;stroke:var(--m-eau);stroke-width:22}.pp-mf .rue{fill:none;stroke:var(--m-rue);stroke-width:7;stroke-linecap:round}.pp-mf .cercle{fill:none;stroke:var(--m-nom);stroke-opacity:.17;stroke-width:1.5;stroke-dasharray:4 6}
.pp-pin{position:absolute;transform:translate(-50%,-50%);display:flex;align-items:center;gap:9px;background:#fff;color:#17211E;border-radius:99px;padding:7px 14px 7px 7px;font-size:13.5px;font-weight:600;white-space:nowrap;text-decoration:none;box-shadow:0 12px 24px -12px rgba(0,60,45,.55);transition:transform .25s,box-shadow .25s;animation:pp-pose .5s cubic-bezier(.2,.9,.3,1.2) backwards}
.pp-pin i{display:grid;place-items:center;width:32px;height:32px;border-radius:50%;background:#004C3F;color:#FFD56B;flex:none}.pp-pin .fl{opacity:.45;transition:transform .25s,opacity .25s}
.pp-pin:hover,.pp-pin:focus-visible{transform:translate(-50%,calc(-50% - 4px));box-shadow:0 20px 30px -12px rgba(0,60,45,.6)}.pp-pin:hover .fl{opacity:1;transform:translate(2px,-2px)}
.pp-pin.hotes{left:22%;top:22%}.pp-pin.conciergeries{left:78%;top:22%;animation-delay:.08s}.pp-pin.locations{left:22%;top:79%;animation-delay:.16s}.pp-pin.metier{left:77%;top:79%;animation-delay:.24s;background:#FFD56B;color:#3A2C00}.pp-pin.metier i{background:#3A2C00}
@keyframes pp-pose{from{opacity:0;transform:translate(-50%,-90%)}}
.pp-me{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:calc(100% - 32px);display:flex;flex-direction:column;align-items:center;gap:12px;pointer-events:none}.pp-me>*{pointer-events:auto}
.pp-me>b{width:16px;height:16px;border-radius:50%;background:#FFD56B;border:4px solid #004C3F;animation:pp-onde 2.6s ease-out infinite}
@keyframes pp-onde{0%{box-shadow:0 0 0 0 rgba(255,213,107,.75)}70%,100%{box-shadow:0 0 0 22px rgba(255,213,107,0)}}
.pp button.pp-ml{display:inline-flex;align-items:center;gap:8px;max-width:100%;padding:2px 12px;border:none;border-radius:99px;background:none;color:var(--m-nom);font-family:var(--font-fraunces),serif;font-weight:400;font-size:27px;line-height:1.2;cursor:pointer;transition:background .2s}.pp-ml svg{flex:none;opacity:.6}.pp-ml:hover{background:var(--m-rue)}.pp-ml:hover svg{opacity:1}
.pp-mc{display:flex;align-items:center;gap:4px;width:250px;max-width:100%;padding:7px 7px 7px 18px;border:1px solid var(--border);border-radius:99px;background:var(--panel-bg);box-shadow:0 12px 24px -12px rgba(0,60,45,.55);min-height:46px}
/* Demandes reçues */
.pp-inb.hh-c{padding:16px;overflow:visible}
.hh-tabs+.pp-inl{margin-top:12px}
.pp-inl{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.5fr);column-gap:16px;list-style:none;margin:0;padding:0}
.pp-it{grid-column:1;min-width:0;padding-bottom:4px}
.pp-it>button{display:flex;gap:12px;align-items:center;width:100%;padding:11px 12px;border-radius:14px;border:none;background:transparent;text-align:left;font-size:14px;color:var(--text);cursor:pointer}
.pp-it>button:hover,.pp-it.on>button{background:var(--tile-bg)}
.pp-it span.tx{flex:1;min-width:0}.pp-it b,.pp-it small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pp-it b{font-weight:600}.pp-it small{font-size:12.5px;color:var(--text-3)}
.pp-it .d{width:9px;height:9px;border-radius:50%;background:#FFC93C;flex-shrink:0}
.pp-fc{width:40px;height:40px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:600;background:var(--tile-bg);color:var(--accent-text);flex-shrink:0}.on .pp-fc{background:#004C3F;color:#FFD56B}
.pp-it:not(.on)>button:hover .pp-fc{background:var(--panel-bg)}
.pp-dt{grid-column:2;grid-row:1/-1;min-width:0;border-left:1px solid var(--line-soft);padding:6px 8px 8px 24px}
.pp-dt>div{position:sticky;top:calc(var(--header-h,0px) + 16px);display:flex;flex-direction:column;gap:16px;min-height:100%}.pp-dt .hh-area{flex:1 0 auto;max-height:240px}
.pp-dt h2{font-family:var(--font-fraunces),serif;font-weight:400;font-size:25px;margin:0;color:var(--text);overflow-wrap:anywhere}
.pp-head{display:flex;justify-content:space-between;gap:10px 14px;align-items:center;flex-wrap:wrap}.pp-head .hh-chips{margin:0}.pp-head .hh-chip{border:none;text-decoration:none;font-size:12.5px;max-width:100%;overflow-wrap:anywhere;text-align:left}.pp-head button.hh-chip{cursor:pointer}.pp-head .hh-chip:hover{background:var(--accent-bg)}
.pp-lettre{background:var(--tile-bg);border-radius:4px 18px 18px 18px;padding:16px 18px;font-size:14.5px;line-height:1.6;color:var(--text);white-space:pre-wrap;overflow-wrap:anywhere}
/* Demande : une action, l'avancement en une ligne, un post-it */
.pp-une{display:flex;align-items:center;gap:8px;max-width:460px}.pp-une .mn-b{flex:1;width:auto;min-width:0}.pp-une .mn-r{width:54px;height:54px}
.pp-av{display:flex;align-items:center;gap:12px;font-size:14px;color:var(--text-2)}.pp-av span{display:flex;gap:5px}.pp-av i{width:26px;height:6px;border-radius:9px;background:var(--tile-bg)}.pp-av i.ok{background:#F2B92E}
.pp-conf{display:grid;gap:12px;max-width:460px;box-sizing:border-box;padding:16px 18px;border-radius:18px;background:color-mix(in srgb,#FFD56B 24%,var(--panel-bg));font-size:15.5px;color:var(--text)}.pp-conf b{font-weight:600}.pp-conf div{display:grid;grid-template-columns:1fr 1fr;gap:8px}.pp-conf .mn-b{min-height:48px;font-size:15px}.pp-conf .mn-b:not(.g){background:var(--panel-bg);color:var(--text)}
.pp-post{display:block;box-sizing:border-box;width:100%;max-width:460px;padding:15px 18px 11px;border:none;border-radius:4px 16px 16px 16px;background:#FFE9A8;color:#2E2300;font-size:15px;text-align:left;box-shadow:0 14px 22px -18px rgba(90,66,0,.6)}.pp-post textarea{display:block;width:100%;box-sizing:border-box;padding:0;border:none;outline:none;resize:none;background:none;color:inherit;font:inherit;font-size:16px;line-height:1.5;field-sizing:content}.pp-post textarea::placeholder{color:#6B5A1E;opacity:1}.pp-post small{display:block;font-size:13px;color:#6B5A1E}
.pp-post.vide{display:inline-flex;align-items:center;gap:9px;width:auto;min-height:44px;padding:0;background:none;box-shadow:none;color:var(--text-2);cursor:pointer;justify-self:start;align-self:flex-start}.pp-post.vide:hover{color:var(--accent-text)}
.pp-go{flex:1;min-width:0;display:flex;align-items:center;gap:12px;min-height:44px;color:var(--text);text-decoration:none}.pp-go .t{flex:1;min-width:0}.pp-go>svg{flex-shrink:0;color:var(--text-3);transition:transform .2s}.pp-go:hover>svg{transform:translate(2px,-2px);color:var(--accent-text)}.pp-go:hover b{text-decoration:underline;text-underline-offset:3px}
.pp-ifo{position:relative}.pp-va{width:44px;height:44px;flex-shrink:0;display:grid;place-items:center;border:none;background:none;color:var(--text-3);cursor:pointer}.pp-va::after{content:"";position:absolute;inset:0;border-radius:inherit}
.pp-lien{background:none;border:none;padding:0;font-size:12.5px;color:var(--text-3);cursor:pointer;display:inline-flex;align-items:center;gap:5px}.pp-lien:hover{color:var(--text);text-decoration:underline;text-underline-offset:3px}
.pp-flow{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;text-align:center;font-size:12.5px;line-height:1.35;color:rgba(255,255,255,.8)}
.pp-flow i{display:flex;align-items:center;justify-content:center;width:52px;height:52px;margin:0 auto 9px;border-radius:50%;background:rgba(255,255,255,.12);color:#FFD56B}.pp-flow b{display:block;color:#fff;font-weight:600;font-size:13.5px}
.pp-w3{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:10px}
.pp-w3 .hh-c{display:flex;flex-direction:column}.pp-w3 .hh-ic{width:44px;height:44px;border-radius:14px}.pp-w3 .hh-note{margin-bottom:16px}.pp-w3 .hh-cta{margin-top:auto;align-self:flex-start}
@media (max-width:1000px){.pp-kb,.pp-clos{grid-template-columns:minmax(0,1fr)}.pp-vide{min-height:60px}}
@media (max-width:860px){
 .pp-two,.pp-cl,.pp-hero.hh-hero{grid-template-columns:minmax(0,1fr)}.pp-hero.hh-hero{padding:22px;gap:20px}.pp-hero .hh-h1{font-size:34px}
 .pp-gc{height:auto;min-height:0}.pp-gs{overflow:visible;margin:0;padding:0}.pp-gs.court>li:nth-child(n+7){display:none}.pp-tel{display:inline-flex}
 .pp-inl{display:flex;flex-direction:column}.pp-dt{border-left:none;padding:8px 4px 18px}.pp-dt>div{position:static}.pp-dt.replie{display:none}.pp-head h2{display:none}
 .pp-flow{grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
 .pp-find input,.pp .hh-area{font-size:16px}
 .pp .hh-cta,.pp .hh-tabs button,.pp .hh-btn,.pp .pp-more,.pp .pp-lien,.pp button.hh-chip,.pp a.hh-chip{min-height:44px;box-sizing:border-box;font-size:14.5px;align-items:center}
 .pp .hh-tabs button{padding:0 15px}.pp .hh-btn{display:inline-flex;gap:6px;padding:0 16px}.pp button.hh-chip,.pp a.hh-chip{padding:0 14px}
 .pp button.pp-ml{min-height:44px}
 .pp .hh-lab,.pp .hh-note,.pp-it small,.pp-docf{font-size:14px}.pp .pp-x{width:44px;height:44px}
 .pp-map.hh-c{grid-template-columns:minmax(0,1fr)}.pp-mt{padding:22px 22px 18px}.pp-mp{height:340px}
}
@media (max-width:620px){.pp-pin.hotes,.pp-pin.conciergeries,.pp-pin.locations,.pp-pin.metier{left:50%}.pp-pin.hotes{top:11%}.pp-pin.conciergeries{top:27%}.pp-pin.locations{top:74%}.pp-pin.metier{top:90%}.pp button.pp-ml.long{font-size:20px}
}
@media (max-width:520px){.pp-bar .pp-find{flex:1 1 100%}.pp-ifo{flex-wrap:nowrap;gap:10px}.pp-g{gap:8px}.pp-hero .pp-stats{display:none}.pp-paper{padding:18px}.pp-w3 .hh-cta{align-self:stretch;justify-content:center}}
@media (prefers-reduced-motion:reduce){.pp-pin,.pp-me>b{animation:none}.pp-pin{transition:none}.pp-split i{animation:none}.pp-doc,.pp-doc:hover{transition:none;transform:none}}
`
