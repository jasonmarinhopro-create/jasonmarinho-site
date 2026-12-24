// Styles du journal de l'hôte, de sa page d'abonnement et du Guide (24/12/2026,
// maquettes validées par Jason). Boutons et cartes : CANAL_CSS et RESA_CSS.
// `.jo-ann` : les petites annonces prennent la place laissée libre par la
// colonne la plus courte, avec plus ou moins de lignes selon la hauteur.
export const JOURNAL_CSS = `
[data-theme="dark"] .jo,[data-theme="amoled"] .jo{--jo-btn:#0F7D66;--accent-text:#A9D0C3;--accent-bg:rgba(169,208,195,.1)}
[data-theme="dark"] .jo .jc-cta.g,[data-theme="amoled"] .jo .jc-cta.g{background:#0F7D66;color:#fff}
.jo a{text-decoration:none;color:inherit}
.jo{--reg:color-mix(in srgb,var(--accent-text) 24%,transparent);scroll-margin-top:90px}
.jo-p{padding:30px 34px}
.jo-t{text-align:center;padding-bottom:16px;border-bottom:3px double var(--reg)}
.jo-t h1{font:400 clamp(33px,4vw,52px)/1 var(--font-fraunces),serif;letter-spacing:-.02em;margin:0 0 14px}
.jo-t>div{display:flex;flex-wrap:wrap;gap:8px 18px;justify-content:space-between;align-items:center;font-size:13.5px;color:var(--text-2)}
.jo-o{display:flex;gap:16px;align-items:center;flex-wrap:wrap}
.jo-s{display:flex;align-items:center;gap:9px;background:var(--tile-bg);border-radius:999px;padding:0 14px;color:var(--text-3)}.jo-s input{border:none;background:none;outline:none;font:inherit;font-size:16px;color:var(--text);width:150px;min-width:0;height:40px}.jo-s:focus-within{box-shadow:0 0 0 2px var(--accent-text)}
.jo .jo-l{display:inline-flex;align-items:center;gap:7px;border:none;background:none;padding:6px 0;color:var(--accent-text);font:600 13.5px/1.4 var(--font-outfit),sans-serif;cursor:pointer;text-align:left}.jo .jo-l:hover{text-decoration:underline}
.jo-1{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(0,1fr);padding:26px 0}
.jo-g,.jo-d{display:flex;flex-direction:column;min-width:0}.jo-g{padding-right:32px;container:jog/inline-size}.jo-d{padding-left:32px;border-left:1px solid var(--line-soft)}
.jo-q{font-size:13px;font-weight:600;color:var(--accent-text);display:flex;gap:9px;align-items:center;flex-wrap:wrap}.jo-q span{color:var(--text-3);font-weight:400}.jo-q b{font-weight:600;font-size:12px;background:var(--accent-bg);padding:3px 10px;border-radius:999px}
.jo h2,.jo-a h1{font:400 clamp(29px,3vw,40px)/1.12 var(--font-fraunces),serif;letter-spacing:-.015em;margin:10px 0 14px;text-wrap:balance;overflow-wrap:anywhere;color:var(--text)}
.jo h2 a:hover,.jo h3 a:hover{color:var(--accent-text)}
.jo h3{font:400 23px/1.22 var(--font-fraunces),serif;margin:7px 0 8px;overflow-wrap:anywhere;color:var(--text)}
.jo h4{font:400 20px/1.2 var(--font-fraunces),serif;margin:0 0 12px;color:var(--text)}
.jo-x{font-size:16px;line-height:1.65;color:var(--text-2);margin:0 0 16px}
.jo-f{background:var(--accent-bg);border-radius:14px;padding:13px 16px;margin:0 0 14px;font-size:15px;line-height:1.55;color:var(--text)}.jo-f b{display:block;color:var(--accent-text);font-weight:600;font-size:13px;margin-bottom:2px}
.jo-2+.jo-2{border-top:1px solid var(--line-soft);margin-top:16px;padding-top:20px}.jo-2 .jo-x{font-size:15px;line-height:1.58;margin-bottom:12px}.jo-2 .jo-f{padding:11px 14px;font-size:14px;margin-bottom:8px}
.jo-c2{display:block}@container jog (min-width:780px){.jo-c2.h{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:0 34px}}
.jo-h{margin:6px 0 16px}.jo-h ul{display:grid;margin:0;padding:0;list-style:none}
.jo-h li{display:grid;grid-template-columns:62px 14px minmax(0,1fr);gap:10px;font-size:14px;line-height:1.45;color:var(--text-2);padding-bottom:10px}.jo-h li>span:first-child{color:var(--text-3);text-align:right;white-space:nowrap}
.jo-h i{position:relative}.jo-h i::before{content:"";position:absolute;top:6px;left:2px;width:9px;height:9px;border-radius:50%;background:var(--reg)}.jo-h i::after{content:"";position:absolute;top:18px;bottom:-13px;left:6px;width:1px;background:var(--line-soft)}.jo-h li:last-child i::after{display:none}.jo-h li:first-child i::before{background:var(--accent-text)}
.jo-b{position:relative;display:flex;align-items:center;gap:8px;flex-wrap:wrap}.jo-b .jc-pop{right:auto;left:0;width:230px;padding:8px}
.jo-b .jc-rb{background:var(--tile-bg)}
.jo-ann{flex:1;min-height:192px;container:joa/size;margin-top:20px}
.jo-ann>div{height:100%;display:flex;flex-direction:column;border-top:3px double var(--reg);padding-top:10px;box-sizing:border-box}
.jo-ann small{font-size:12.5px;color:var(--text-3)}
.jo-ann ul{flex:1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:minmax(0,1fr);gap:8px;margin:8px 0 0;padding:0;list-style:none}
.jo-ann li{display:none}.jo-ann li:nth-child(-n+2){display:block}
.jo-ann li a{height:100%;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;gap:3px;border:1px solid var(--reg);border-radius:4px;padding:10px 14px;font-size:13.5px;line-height:1.4;color:var(--text-2)}
.jo-ann li a:hover{background:var(--accent-bg)}.jo-ann li b{font:400 17.5px/1.2 var(--font-fraunces),serif;color:var(--text)}.jo-ann li em{font-style:normal;font-weight:600;font-size:13px;color:var(--accent-text)}
@container jog (min-width:780px){.jo-ann{min-height:162px}}
@container joa (min-height:290px){.jo-ann li:nth-child(-n+4){display:block}}
@container joa (min-height:430px){.jo-ann li:nth-child(-n+6){display:block}}
@container joa (min-width:780px){.jo-ann ul{grid-template-columns:repeat(3,minmax(0,1fr))}.jo-ann li:nth-child(-n+3){display:block}}
@container joa (min-width:780px) and (max-height:289px){.jo-ann li:nth-child(n+4){display:none}}
@container joa (min-width:780px) and (min-height:290px){.jo-ann li:nth-child(-n+6){display:block}}
.jo-ann.r{min-height:0;margin-top:0;overflow:hidden}.jo-ann.r>div{display:none;margin-top:20px;height:calc(100% - 20px)}.jo-ann.r ul{grid-template-columns:minmax(0,1fr)}
.jo-ann.r li:nth-child(n+2){display:none}
@container joa (min-height:112px){.jo-ann.r>div{display:flex;margin-top:14px;padding-top:0;border:none;height:calc(100% - 14px)}.jo-ann.r small{display:none}.jo-ann.r ul{margin:0}}
@container joa (min-height:170px){.jo-ann.r>div{margin-top:20px;padding-top:10px;border-top:3px double var(--reg);height:calc(100% - 20px)}.jo-ann.r small{display:block}.jo-ann.r ul{margin-top:8px}}
@container joa (min-height:290px){.jo-ann.r li:nth-child(2){display:block}}
@container joa (min-height:430px){.jo-ann.r li:nth-child(3){display:block}}
.jo-e{border-top:3px double var(--reg);padding:20px 0 22px}.jo-e ul{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px 20px;margin:0;padding:0;list-style:none}
.jo-e li a{display:grid;grid-template-columns:54px minmax(0,1fr);gap:12px;align-items:start;font-size:14.5px;line-height:1.3}.jo-e li a:hover b{color:var(--accent-text)}
.jo-e b{font-weight:600}.jo-e small{display:block;color:var(--text-3);font-size:12.5px;line-height:1.35;margin-top:3px}
.jo-j{background:var(--tile-bg);border-radius:12px;text-align:center;font-size:12px;color:var(--text-2);padding:8px 0;line-height:1.2}.jo-j i{display:block;font:400 22px/1.1 var(--font-fraunces),serif;color:var(--accent-text)}
.jo-r{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border-top:3px double var(--reg);padding-top:22px}.jo-r section{padding:0 20px;border-left:1px solid var(--line-soft)}.jo-r section:first-child{padding-left:0;border:none}.jo-r section:last-child{padding-right:0}
.jo-r h4{font-size:22px;margin:0 0 6px;color:var(--accent-text)}
.jo .jo-n{display:block;padding:11px 0;font-size:15px;line-height:1.38;color:var(--text);overflow-wrap:anywhere}.jo-n+.jo-n{border-top:1px solid var(--line-soft)}.jo .jo-n:hover{color:var(--accent-text)}.jo .jo-n.lu{color:var(--text-3)}.jo-n small{display:block;color:var(--text-3);font-size:12.5px;margin-top:3px}
.jo-m{border-top:1px solid var(--line-soft);margin-top:22px;padding-top:16px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;color:var(--text-2)}.jo-m .jc-chip{min-height:38px;padding:0 14px}
.jo-k{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin:20px 0 6px}.jo-k h3{margin:0}
.jo-li{columns:2;column-gap:44px}.jo-li .jo-n{break-inside:avoid;border-top:1px solid var(--line-soft)}
.jo-fl{opacity:.5;-webkit-mask:linear-gradient(#000 25%,transparent 96%);mask:linear-gradient(#000 25%,transparent 96%);max-height:330px;overflow:hidden}.jo-fl+.jo-w{margin-top:-96px}
.jo-w.jr-hero{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:20px 40px;align-items:center;padding:30px 34px;border-radius:20px}.jo-w.jr-hero h2{color:#fff;font-size:clamp(26px,2.6vw,33px);margin:0 0 10px}.jo-w p{font-size:15.5px;line-height:1.55}
.jo-w .pr,.jo-y .pr{font:400 38px/1 var(--font-fraunces),serif}.jo-w .pr small,.jo-y .pr small{font:400 15px var(--font-outfit),sans-serif;opacity:.75}.jo-w .px{display:flex;flex-direction:column;gap:14px;align-items:flex-start}.jo-w .jc-cta{min-height:50px;font-size:15.5px}
.jo-a{padding:34px;display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,1fr);gap:0 44px;align-items:start}.jo-a aside{border-left:1px solid var(--line-soft);padding-left:30px;align-self:stretch}.jo-a aside .jo-l{margin-top:10px}.jo-a aside .jo-e2{margin-top:22px}.jo .jo-e2{border:1px solid var(--reg);border-radius:4px;padding:12px 16px;display:grid;gap:3px;font-size:13.5px;color:var(--text-2)}.jo-e2 b{font:400 17.5px/1.2 var(--font-fraunces),serif;color:var(--text)}.jo-e2 em{font-style:normal;font-weight:600;color:var(--accent-text)}
.jo-a .jo-x{max-width:68ch;font-size:17px}.jo-cut{-webkit-mask:linear-gradient(#000,transparent);mask:linear-gradient(#000,transparent)}.jo-a .jo-w{grid-template-columns:minmax(0,1fr)}
.jo-pay{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:10px}.jo-pay .jr-hero{justify-content:center;gap:30px;padding:38px;border-radius:20px}.jo-pay .jr-hero h1{font-size:clamp(32px,3.6vw,46px)}.jo-ck{display:grid;gap:13px;font-size:16px;margin:0;padding:0;list-style:none;line-height:1.45}.jo-ck li{display:grid;grid-template-columns:20px minmax(0,1fr);gap:12px}.jo-ck svg{margin-top:3px;color:#FFD56B}
.jo-y{padding:34px;display:flex;flex-direction:column;gap:16px}.jo-y .pr{font-size:60px;font-weight:300;margin-top:14px}.jo-y p{margin:0;color:var(--text-2)}.jo-y .jo-ck{font-size:14.5px;gap:9px;color:var(--text-2)}.jo-y .jo-ck svg{color:var(--accent-text);margin-top:2px}.jo-y hr{border:none;border-top:1px solid var(--line-soft);margin:0;width:100%}
.jo-hg.jr-hero{align-items:center;text-align:center;padding:38px 24px;border-radius:20px;gap:18px}.jo-hg .jo-s{background:var(--panel-bg);width:min(520px,100%);box-sizing:border-box}.jo-hg .jo-s input{flex:1;height:52px}.jo-hg .jc-wrap{justify-content:center;margin:0}.jo-hg .jc-wrap a{background:rgba(255,255,255,.12);color:#fff;padding:10px 16px;border-radius:999px;font-size:13.5px}.jo-hg .jc-wrap a:hover{background:rgba(255,255,255,.2)}
.jo-so{columns:3;column-gap:40px}.jo-so section{break-inside:avoid;margin-bottom:26px}.jo-so h2{font-size:21px;margin:0 0 6px;line-height:1.2}.jo-so h2 button{display:none}.jo .jo-fe{display:flex;gap:10px;align-items:center;padding:10px 0;border-top:1px solid var(--line-soft);font-size:14.5px;line-height:1.35}.jo-fe>span:first-child{flex:1;min-width:0}.jo .jo-fe:hover{color:var(--accent-text)}.jo-fe em{font-style:normal;font-size:12px;background:var(--accent-bg);color:var(--accent-text);border-radius:999px;padding:2px 9px;white-space:nowrap}.jo-fe small{display:block;color:var(--text-3);font-size:12.5px}.jo-fe svg{flex:none;color:var(--text-3)}
.jo-so2{break-inside:avoid;display:grid;gap:10px}.jo-e2:hover{background:var(--accent-bg)}
.jo-4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:14px}.jo-4 a{background:var(--tile-bg);border-radius:18px;padding:16px;display:flex;gap:13px;align-items:center;line-height:1.35}.jo-4 a:hover{background:var(--accent-bg)}.jo-4 svg{color:var(--accent-text);flex:none}.jo-4 b{font-weight:600;display:block}.jo-4 small{color:var(--text-3);font-size:12.5px}
.jo-fi{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,1fr);gap:10px;align-items:start}.jo-fi>.jr-c{padding:30px}.jo-fi h1{font:300 clamp(28px,2.8vw,37px)/1.15 var(--font-fraunces),serif;letter-spacing:-.01em;margin:8px 0 18px}.jo-fi>div{display:grid;gap:10px}.jo-fi .jc-lab+.jo-fe{border:none}
.jo-rg{display:grid;grid-template-columns:34px minmax(0,1fr);gap:14px;padding:16px 0;border-top:1px solid var(--line-soft);font-size:16px;line-height:1.6;overflow-wrap:anywhere}.jo-rg strong{font-weight:600}.jo-src{font-size:12.5px;color:var(--text-3);margin:14px 0 0}.jo-src a{text-decoration:underline;color:var(--text-2)}
.jo-dl{columns:2;column-gap:40px;margin:14px 0 0}.jo-dl div{break-inside:avoid;padding:11px 0;border-top:1px solid var(--line-soft)}.jo-dl dt{font-weight:600}.jo-dl dd{margin:2px 0 0;color:var(--text-2);line-height:1.5}
@media(max-width:1100px){.jo-r{grid-template-columns:repeat(2,minmax(0,1fr));row-gap:22px}.jo-r section:nth-child(odd){padding-left:0;border:none}.jo-r section:nth-child(even){padding-right:0}.jo-so{columns:2}.jo-4{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:860px){.jo-p,.jo-a{padding:20px 16px}.jo-1{display:flex;flex-direction:column;padding:20px 0}.jo-g,.jo-d{display:contents}.jo-2{border-top:1px solid var(--line-soft);margin-top:18px;padding-top:20px}.jo-2+.jo-2{margin-top:14px}
.jo-ann{order:3;container-type:normal;min-height:0;flex:none}.jo-ann.r{display:none}.jo-ann ul{grid-template-columns:minmax(0,1fr)}
.jo-r,.jo-a,.jo-pay,.jo-fi,.jo-w.jr-hero{grid-template-columns:minmax(0,1fr)}.jo-r section{padding:0!important;border:none}.jo-a aside{border-left:none;border-top:1px solid var(--line-soft);padding:18px 0 0;margin-top:22px}.jo-li,.jo-so,.jo-dl{columns:1}.jo-so{display:flex;flex-direction:column}.jo-so2{order:9;margin-top:14px}.jo-fl{max-height:300px}.jo-w.jr-hero{padding:24px 20px}.jo-w .jc-cta,.jo-w .px{width:100%;box-sizing:border-box}
.jo-pay .jr-hero,.jo-hg.jr-hero{padding:24px 18px}.jo-y,.jo-fi>.jr-c{padding:20px 18px}.jo-o{width:100%}.jo-o .jo-s{flex:1;min-width:0}.jo-e ul{grid-template-columns:minmax(0,1fr)}
.jo-so section{margin:0;border-top:1px solid var(--line-soft)}.jo-so section:first-child{border:none}.jo-so h2{margin:0}.jo-so h2 span{display:none}.jo-so h2 button{display:flex;width:100%;min-height:48px;align-items:center;justify-content:space-between;border:none;background:none;padding:0;color:inherit;font:inherit;text-align:left;cursor:pointer}.jo-so section:not(.on) .jo-fe{display:none}}
@media(max-width:860px){.jo-cmp table{min-width:0!important}.jo-cmp thead{display:none}.jo-cmp tr,.jo-cmp td{display:block;width:auto!important}.jo-cmp td{border:none!important;padding:4px 0!important;font-size:14px}.jo-cmp td:first-child{border-top:1px solid var(--line-soft)!important;padding:16px 0 4px!important;font:400 19px/1.25 var(--font-fraunces),serif!important;color:var(--text)!important}.jo-cmp td[data-l]{display:grid;grid-template-columns:118px minmax(0,1fr);gap:10px}.jo-cmp td[data-l]::before{content:attr(data-l);color:var(--text-3);font-size:13px}.jo-cmp tr td:last-child{padding-bottom:14px!important}}
@media(max-width:480px){.jo-4{grid-template-columns:minmax(0,1fr)}}
`
