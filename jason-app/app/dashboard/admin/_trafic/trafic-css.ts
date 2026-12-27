// Styles de la page Trafic & SEO de l'admin (classes « tf- », 26/12/2026),
// dans le style « accueil en cartes » (docs/claude/design-app.md).
export const TF_CSS = `
.tf{padding:20px var(--dash-page-px) 48px;display:grid;grid-template-columns:276px minmax(0,1fr);gap:10px;align-items:start;color:var(--text)}
.tf *{box-sizing:border-box}
.tf button{font-family:inherit}
.tf a:focus-visible,.tf button:focus-visible,.tf summary:focus-visible,.tf input:focus-visible,.tf select:focus-visible{outline:2px solid var(--accent-text);outline-offset:2px}
.tf-c{background:var(--panel-bg);border:1px solid var(--panel-border);border-radius:20px;padding:20px;min-width:0;display:block;color:var(--text);text-decoration:none}
.tf-main{display:grid;gap:10px;grid-template-columns:repeat(12,minmax(0,1fr));min-width:0}
.tf-12{grid-column:1 / -1}.tf-6{grid-column:span 6}.tf-4{grid-column:span 4}.tf-8{grid-column:span 8}.tf-5{grid-column:span 5}.tf-7{grid-column:span 7}
.tf-attend{opacity:.5;transition:opacity .2s;pointer-events:none}

.tf-c.tf-menu{padding:10px}
@media (min-width:1101px){.tf-c.tf-menu{position:sticky;top:calc(var(--header-h) + 10px);max-height:calc(100vh - var(--header-h) - 68px);overflow-y:auto;scrollbar-width:thin;scrollbar-color:var(--panel-border) transparent}}
.tf-os{min-height:260px;opacity:0;animation:tf-os .3s ease .15s forwards}
@keyframes tf-os{to{opacity:.6}}
#detail{scroll-margin-top:calc(var(--header-h) + 20px)}
.tf-pick{display:none}
.tf-gt{font-family:var(--font-fraunces),serif;font-weight:400;font-size:17px;line-height:1.2;color:var(--text);margin:0;padding:18px 10px 7px}
.tf-sep{height:1px;background:var(--panel-border);margin:10px 10px 0}
.tf-it{display:flex;align-items:center;gap:11px;padding:7px 9px;border-radius:14px;color:var(--text);text-decoration:none;min-height:50px;transition:background .2s}
.tf-it:hover{background:var(--tile-bg)}
.tf-ic{width:36px;height:36px;border-radius:11px;flex-shrink:0;display:flex;align-items:center;justify-content:center;background:var(--tile-bg);color:var(--accent-text)}
.tf-it:hover .tf-ic{background:var(--panel-bg)}
.tf-nm{flex:1;min-width:0;font-size:15px;font-weight:500;line-height:1.25}
.tf-nm small{display:block;font-size:12.5px;font-weight:400;color:var(--text-3);margin-top:1px}
.tf-fl{display:inline-flex;align-items:center;gap:3px;padding:4px 8px;border-radius:99px;font-size:12.5px;font-weight:600;line-height:1.2;white-space:nowrap;font-variant-numeric:tabular-nums}
.tf-fl.u{background:color-mix(in srgb,#1F9D6B 15%,transparent);color:var(--tf-up)}
.tf-fl.b{background:color-mix(in srgb,#D9632F 15%,transparent);color:var(--tf-down)}
.tf{--tf-up:#0c6446;--tf-down:#9a3a11}
[data-theme="dark"] .tf{--tf-up:#9be3c4;--tf-down:#ffb797}
.tf-it.on,.tf-it.on:hover{background:var(--tab-pill);color:var(--tab-on)}
.tf-it.on .tf-nm small{color:inherit;opacity:.8}
.tf-it.on .tf-ic,.tf-it.on:hover .tf-ic{background:color-mix(in srgb,var(--tab-on) 14%,transparent);color:var(--tab-ic)}
.tf-it.on .tf-fl{background:color-mix(in srgb,var(--tab-on) 16%,transparent);color:inherit}

.tf-bar{display:flex;align-items:center;gap:8px 14px;flex-wrap:wrap;font-size:14px;color:var(--text-2);min-height:38px;padding:0 4px}
.tf-bar p{margin:0;flex:1 1 260px;line-height:1.45}
.tf-du{display:flex;gap:4px}
.tf-ch{display:inline-flex;align-items:center;gap:5px;padding:8px 14px;border-radius:99px;border:1px solid var(--panel-border);background:var(--panel-bg);color:var(--text-2);font-size:13.5px;font-weight:500;text-decoration:none;cursor:pointer;min-height:38px;white-space:nowrap}
.tf-ch.on{background:var(--tab-pill);border:1px solid var(--tab-pill);color:var(--tab-on)}

.tf-4k{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.tf-k{padding:16px 18px;transition:transform .3s,border-color .3s}
.tf-k:hover{transform:translateY(-3px)}
.tf-k span{display:block;white-space:nowrap;font-size:14.5px;font-weight:500}
.tf-k b{display:block;font-family:var(--font-fraunces),serif;font-weight:300;font-size:46px;line-height:1;letter-spacing:-.03em;margin:8px 0;font-variant-numeric:tabular-nums}
.tf-k small{font-size:13px;color:var(--text-3)}
.tf-k .rien{font-family:inherit;font-weight:400;font-size:17px;letter-spacing:0;line-height:1.35;color:var(--text-2);min-height:46px;display:flex;align-items:center}
.tf-hero{border:0;color:#fff;background:radial-gradient(120% 100% at 100% 0%,rgba(255,213,107,.24),transparent 55%),linear-gradient(155deg,#0A5A4A 0%,#004C3F 45%,#00261F 100%)}
.tf-hero b{color:#FFD56B}.tf-hero small{color:rgba(255,255,255,.8)}.tf-hero .rien{color:#fff}

.tf-h{display:flex;align-items:center;gap:10px;font-family:var(--font-fraunces),serif;font-weight:400;font-size:21px;line-height:1.2;margin:0 0 6px}
.tf-h i{width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.tf-h i.u{background:color-mix(in srgb,#1F9D6B 18%,transparent);color:var(--tf-up)}.tf-h i.b{background:color-mix(in srgb,#D9632F 18%,transparent);color:var(--tf-down)}
.tf-h a{margin-left:auto;font-family:var(--font-outfit),sans-serif;font-size:14px;font-weight:500;color:var(--accent-text);text-decoration:none}
.tf-l{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 16px;align-items:center;width:100%;padding:11px 0;border:0;border-top:1px solid var(--panel-border);background:none;color:var(--text);text-align:left;text-decoration:none}
button.tf-l{cursor:pointer}
.tf-l b{font-weight:500;font-size:15px;overflow-wrap:anywhere;line-height:1.35}
.tf-l small{grid-column:1;font-size:13px;color:var(--text-3);line-height:1.4;overflow-wrap:anywhere}
.tf-n{grid-column:2;grid-row:1 / 3;text-align:right;font-family:var(--font-fraunces),serif;font-weight:300;font-size:25px;line-height:1;font-variant-numeric:tabular-nums;white-space:nowrap}
.tf-n em{display:block;margin-top:5px;font-family:var(--font-outfit),sans-serif;font-style:normal;font-weight:400;font-size:12.5px;line-height:1;color:var(--text-3)}
.tf-n em.u{color:var(--tf-up)}.tf-n em.b{color:var(--tf-down)}
.tf-txt{margin:0;font-size:14.5px;color:var(--text-2);line-height:1.55}

.tf-t{font-family:var(--font-fraunces),serif;font-weight:400;font-size:27px;line-height:1.15;letter-spacing:-.01em;margin:0}
.tf-t + .tf-txt{margin-top:7px}
.tf-ad{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:10px}
.tf-ad.deux{grid-template-columns:repeat(2,minmax(0,1fr))}.tf-ad.un{grid-template-columns:minmax(0,1fr)}
.tf-co{background:var(--tile-bg);border-radius:16px;padding:16px;display:flex;flex-direction:column;align-items:flex-start;min-width:0}
.tf-co b{font-weight:600;font-size:15.5px;line-height:1.35;overflow-wrap:anywhere}
.tf-co p{margin:6px 0 14px;font-size:14px;line-height:1.5;color:var(--text-2);overflow-wrap:anywhere}
.tf-co .tf-cta{margin-top:auto}
.tf-co.un{background:#FFD56B;color:#2b2200}.tf-co.un p{color:#5a4705}
.tf-cta{display:inline-flex;align-items:center;gap:6px;padding:9px 17px;border:0;border-radius:99px;background:var(--tab-pill);color:var(--tab-on);font-size:13.5px;font-weight:600;text-decoration:none;cursor:pointer;min-height:38px}
.tf-co.un .tf-cta{background:#004C3F;color:#fff}
.tf-lc{display:flex;align-items:center;gap:12px 18px;flex-wrap:wrap;margin-top:16px;padding:14px 16px;border-radius:15px;background:color-mix(in srgb,#FFD56B 26%,var(--panel-bg))}
.tf-lc div{flex:1 1 260px;min-width:0;font-size:14px;line-height:1.5;color:var(--text-2);overflow-wrap:anywhere}.tf-lc b{display:block;font-size:15px;font-weight:600;color:var(--text)}

.tf-fi{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:18px 0 10px}
.tf-in{height:38px;border-radius:99px;border:1px solid var(--panel-border);background:var(--panel-bg);color:var(--text);font-size:14px;padding:0 14px;font-family:inherit;min-width:0}
.tf-in.q{margin-left:auto;flex:1 1 150px;max-width:260px}
select.tf-in{max-width:100%;cursor:pointer}
.tf-l[aria-expanded="true"]{padding-bottom:9px}
.tf-d{background:var(--tile-bg);border-radius:14px;padding:14px 16px;margin:0 0 12px;font-size:14.5px;line-height:1.6;color:var(--text-2);overflow-wrap:anywhere}
.tf-d b{color:var(--text);font-weight:600}.tf-d p{margin:0}
.tf-q{list-style:none;margin:10px 0 0;padding:0}.tf-q li{display:flex;justify-content:space-between;gap:14px;padding:7px 0;border-top:1px solid var(--panel-border);font-size:14px}
.tf-q li span:first-child{color:var(--text);min-width:0}.tf-q li span:last-child{text-align:right;flex-shrink:0;max-width:55%}
.tf-lk{display:flex;flex-wrap:wrap;gap:4px 16px;margin-top:10px}.tf-lk a{color:var(--accent-text);font-weight:600;text-decoration:none;padding:4px 0}
.tf-more{width:100%;padding:14px 0 2px;border:0;border-top:1px solid var(--panel-border);background:none;color:var(--accent-text);font-size:14.5px;font-weight:600;cursor:pointer;text-align:left}
.tf-fa{display:flex;flex-wrap:wrap;gap:6px 24px;margin-top:14px;padding-top:14px;border-top:1px solid var(--panel-border);font-size:14px;color:var(--text-2)}.tf-fa b{color:var(--text);font-weight:600}

.tf-tete{display:flex;flex-direction:column;align-items:flex-start;padding:22px 24px}
.tf-tete h1{font-family:var(--font-outfit),sans-serif;font-size:15.5px;font-weight:500;margin:0;line-height:1.3}
.tf-tete b{font-family:var(--font-fraunces),serif;font-weight:300;font-size:60px;line-height:1;letter-spacing:-.03em;margin:10px 0 4px;color:#FFD56B;font-variant-numeric:tabular-nums}
.tf-tete p{margin:0;font-size:15px;line-height:1.45;color:rgba(255,255,255,.9)}.tf-tete p.rien{margin-top:10px;font-size:17px}
.tf-tete.large{flex-direction:row;flex-wrap:wrap;align-items:center;gap:4px 20px}.tf-tete.large h1{flex:1 1 100%}.tf-tete.large b{margin:4px 0}.tf-tete.large .tf-ev{margin:0 0 0 auto}
.tf-ev{display:inline-flex;align-items:center;gap:6px;margin-top:14px;padding:7px 13px;border-radius:99px;background:rgba(255,255,255,.14);font-size:13.5px;font-weight:500}
.tf-tc{background:#FFD56B;border:0;color:#2b2200;display:flex;flex-direction:column;align-items:flex-start;padding:22px 24px}
.tf-tc h2{font-family:var(--font-fraunces),serif;font-weight:400;font-size:23px;line-height:1.22;margin:0;overflow-wrap:anywhere}
.tf-tc p{margin:8px 0 16px;font-size:15px;line-height:1.5;color:#5a4705}
.tf-tc .tf-cta{margin-top:auto;background:#004C3F;color:#fff}
.tf-ba{display:flex;gap:3px;height:26px;border-radius:9px;overflow:hidden;margin:8px 0 14px}.tf-ba i{min-width:5px;flex-basis:0}
.tf-tu{display:grid;grid-template-columns:repeat(var(--tf-col,3),minmax(0,1fr));gap:10px;margin-top:8px}
.tf-ti{display:flex;flex-direction:column;align-items:flex-start;text-align:left;min-width:0;padding:15px 16px;border:0;border-radius:16px;background:var(--tile-bg);color:var(--text);cursor:pointer;transition:transform .25s}
.tf-ti:hover{transform:translateY(-2px)}
.tf-ti .nm{display:flex;align-items:center;gap:8px;font-size:14.5px;font-weight:500;line-height:1.3;overflow-wrap:anywhere}.tf-ti .nm i{width:11px;height:11px;border-radius:4px;flex-shrink:0}
.tf-ti .ch{display:flex;align-items:center;gap:10px;margin:8px 0 6px}.tf-ti .ch b{font-family:var(--font-fraunces),serif;font-weight:300;font-size:36px;line-height:1;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.tf-ti small{font-size:13px;line-height:1.45;color:var(--text-3);overflow-wrap:anywhere}
.tf-me{display:flex;flex-wrap:wrap;gap:5px}.tf-me span{display:inline-flex;align-items:center;gap:4px;padding:4px 9px;border-radius:99px;font-size:12px;color:var(--text-3);border:1px dashed color-mix(in srgb,var(--text-3) 55%,transparent)}
.tf-me span.oui{border:1px solid transparent;background:color-mix(in srgb,#1F9D6B 16%,transparent);color:var(--tf-up);font-weight:600}
.tf-pu{display:flex;flex-wrap:wrap;gap:7px}.tf-pu b{font-family:var(--font-fraunces),serif;font-weight:400;font-size:16px;color:var(--text)}
.tf-fx{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.tf-fx .tf-c:last-child:nth-child(odd){grid-column:1 / -1}.tf-fx .tf-c{padding:16px 18px}
.tf-fx b{display:block;font-family:var(--font-fraunces),serif;font-weight:300;font-size:29px;line-height:1.1}.tf-fx span{display:block;margin-top:5px;font-size:13px;line-height:1.45;color:var(--text-3)}
.tf-et .tf-h b{margin-left:auto;font-weight:300;font-size:32px;line-height:1}.tf-et .tf-txt{margin-bottom:8px;font-size:13.5px}
.tf-re{display:flex;gap:11px;align-items:flex-start;width:100%;padding:10px 0;border:0;border-top:1px solid var(--panel-border);background:none;color:var(--text);text-align:left;cursor:pointer}
.tf-re i{flex:0 0 42px;padding:5px 0;border-radius:9px;background:var(--tile-bg);font-style:normal;font-size:13px;font-weight:600;text-align:center;color:var(--accent-text)}
.tf-re span{min-width:0;font-size:14.5px;line-height:1.35;overflow-wrap:anywhere}.tf-re small{display:block;font-size:12.5px;color:var(--text-3);margin-top:2px}
.tf-tb{width:100%;border-collapse:separate;border-spacing:5px;table-layout:fixed;margin:0 -5px}
.tf-tb thead th{font-size:13px;font-weight:500;color:var(--text-3);padding:2px 4px;text-align:center}.tf-tb thead th:first-child,.tf-tb tbody th{text-align:left}
.tf-tb tbody th{font-size:15px;font-weight:500;overflow-wrap:anywhere;line-height:1.25;padding-right:6px}
.tf-tb td button,.tf-tb td>span{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;height:46px;border:0;border-radius:12px;background:var(--tile-bg);color:var(--text);font-family:var(--font-fraunces),serif;font-size:19px;cursor:pointer}
.tf-tb td>span{background:none;border:1px dashed var(--panel-border);cursor:default}
.tf-2c{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 28px}.tf-2c>:only-child{grid-column:1 / -1}
.tf-ck{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.tf-ck .tf-h{margin:0;flex:1 1 170px}.tf-ck select{flex:0 1 150px}.tf-ck input{flex:0 1 150px}.tf-ck + *{margin-top:12px}
.tf-pg{display:flex;align-items:center;justify-content:center;gap:14px;padding-top:14px;border-top:1px solid var(--panel-border);font-size:14px;color:var(--text-2)}.tf-ch:disabled{opacity:.4;cursor:default}
.tf-ja{padding:11px 0}.tf-ja span{display:flex;justify-content:space-between;gap:12px;font-size:14.5px}.tf-ja b{font-weight:500;color:var(--text-2);white-space:nowrap}
.tf-ja i{display:block;height:9px;margin-top:8px;border-radius:99px;background:var(--tile-bg);overflow:hidden;box-shadow:inset 0 0 0 1px var(--panel-border)}.tf-ja u{display:block;height:100%;border-radius:99px;background:#2E9B74}
.tf-w{margin:auto;width:min(580px,calc(100vw - 28px));max-height:min(86vh,760px);padding:0;border:0;border-radius:24px;background:var(--panel-bg);color:var(--text);box-shadow:0 24px 80px rgba(0,20,15,.35)}
.tf-w::backdrop{background:rgba(0,25,20,.5)}
.tf-wi{padding:26px}.tf-wi .tf-t{padding-right:46px;overflow-wrap:anywhere}
.tf-wx{position:absolute;top:18px;right:18px;width:40px;height:40px;border:0;border-radius:50%;background:var(--tile-bg);color:var(--text);display:flex;align-items:center;justify-content:center;cursor:pointer}
.tf-wn{display:flex;gap:10px;margin:18px 0 6px}.tf-wn div{flex:1;min-width:0;padding:15px 17px;border-radius:16px;background:#004C3F;color:#fff}.tf-wn b{display:block;font-family:var(--font-fraunces),serif;font-weight:300;font-size:40px;line-height:1;color:#FFD56B}.tf-wn span{display:block;margin-top:6px;font-size:13px}
.tf-wn .av{background:var(--tile-bg);color:var(--text-2)}.tf-wn .av b{color:var(--text)}
.tf-wf{list-style:none;margin:14px 0 0;padding:0;font-size:14.5px;line-height:1.5;color:var(--text-2)}.tf-wf li{padding:7px 0}.tf-wf b{color:var(--text);font-weight:600}
.tf-wh{font-family:var(--font-fraunces),serif;font-weight:400;font-size:18px;margin:16px 0 0}
.tf-w .tf-lk{gap:7px;margin-top:18px}.tf-w .tf-lk a{padding:8px 14px}
.tf-w *{box-sizing:border-box}

.tf-pli{padding:0 20px}
.tf-pli>summary{list-style:none;cursor:pointer;padding:17px 0;display:flex;align-items:center;gap:10px;font-size:15.5px;font-weight:500}
.tf-pli>summary::-webkit-details-marker{display:none}
.tf-pli>summary::after{content:"+";margin-left:auto;font-family:var(--font-fraunces),serif;font-weight:300;font-size:26px;line-height:1;color:var(--accent-text)}
.tf-pli[open]>summary::after{content:"–"}
.tf-pli>div{padding-bottom:20px;display:flex;flex-direction:column;gap:10px;min-width:0}
.tf-al{display:flex;gap:10px;align-items:flex-start;padding:14px 16px;border-radius:16px;background:color-mix(in srgb,#FFD56B 26%,var(--panel-bg));font-size:14px;line-height:1.5;color:var(--text)}
.tf-al a{color:var(--accent-text);font-weight:600}
[data-theme="dark"] .tf-lc,[data-theme="dark"] .tf-al{background:var(--tile-bg);box-shadow:inset 0 0 0 1px rgba(255,213,107,.45)}
.tf-outil{grid-column:1 / -1;min-width:0;display:flex;flex-direction:column;gap:10px}
.tf-li{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;padding:12px 0;border-top:1px solid var(--panel-border)}
.tf-li>div:first-child{flex:1 1 260px;min-width:0}.tf-li b{display:block;font-weight:500;font-size:15px;overflow-wrap:anywhere}.tf-li small{display:block;font-size:13px;color:var(--text-3);line-height:1.5;overflow-wrap:anywhere}
.tf-li .act{display:flex;gap:6px;flex-wrap:wrap}

.tf-attente-menu{min-height:760px}
@media (max-width:1100px){
 .tf-attente-menu{min-height:58px}
 .tf{grid-template-columns:minmax(0,1fr)}
 .tf-c.tf-menu{padding:0;overflow:hidden}
 .tf-pick{display:flex;align-items:center;gap:12px;width:100%;padding:11px 14px;border:0;background:var(--tab-pill);color:var(--tab-on);text-align:left;cursor:pointer}
 .tf-pick .tf-ic{background:color-mix(in srgb,var(--tab-on) 14%,transparent);color:var(--tab-ic)}
 .tf-pick .tf-nm small{color:inherit;opacity:.8}
 .tf-items{display:none;padding:8px 10px 12px}.tf-menu.ouvert .tf-items{display:block}
}
@media (min-width:640px) and (max-width:1100px){.tf-menu.ouvert .tf-items{column-count:2;column-gap:14px}.tf-gr{break-inside:avoid}}
@media (max-width:760px){
 .tf{padding-top:12px}
 .tf-c{border-radius:18px;padding:17px}
 .tf-6,.tf-4,.tf-8,.tf-5,.tf-7{grid-column:1 / -1}
 .tf-4k{grid-template-columns:repeat(2,minmax(0,1fr))}.tf-k{padding:14px 15px}.tf-k b{font-size:38px}.tf-k .rien{font-size:15px;min-height:38px}
 .tf-2c{grid-template-columns:minmax(0,1fr)}.tf-tu{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.tf-ti:last-child:nth-child(odd){grid-column:1 / -1}.tf-ti{padding:13px}.tf-ti .ch b{font-size:31px}.tf-tete b{font-size:52px}.tf-fx{grid-template-columns:repeat(2,minmax(0,1fr))}.tf-ck input{flex:1 1 130px}.tf-tb tbody th{font-size:14px}
 .tf-w{margin:auto 0 0;width:100vw;max-width:100vw;border-radius:24px 24px 0 0}.tf-wi{padding:22px 20px 28px}
 .tf-ad,.tf-ad.deux{grid-template-columns:minmax(0,1fr)}
 .tf-court .tf-l:nth-of-type(n+4),.tf-court .tf-co:nth-child(n+3){display:none}
 .tf-in.q{flex:1 1 100%;margin-left:0;max-width:none}
 .tf-t{font-size:24px}.tf-pli{padding:0 17px}
 .tf-q li{flex-direction:column;gap:0}.tf-q li span:last-child{text-align:left;max-width:none}
}
@media (max-width:359px){.tf-tu{grid-template-columns:minmax(0,1fr)}}
@media (prefers-reduced-motion:reduce){.tf-ti,.tf-k,.tf-it{transition:none}.tf-k:hover{transform:none}}
`
