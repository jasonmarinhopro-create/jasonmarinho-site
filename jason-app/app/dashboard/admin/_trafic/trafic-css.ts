// Styles de la page Trafic & SEO de l'admin (classes « tf- », 26/12/2026),
// dans le style « accueil en cartes » (docs/claude/design-app.md).
export const TF_CSS = `
.tf{padding:20px var(--dash-page-px) 48px;color:var(--text)}
.tf *{box-sizing:border-box}
.tf button{font-family:inherit}
.tf a:focus-visible,.tf button:focus-visible,.tf summary:focus-visible,.tf input:focus-visible,.tf select:focus-visible{outline:2px solid var(--accent-text);outline-offset:2px}
.tf-c{background:var(--panel-bg);border:1px solid var(--panel-border);border-radius:20px;padding:20px;min-width:0;display:block;color:var(--text);text-decoration:none}
.tf-main{display:grid;gap:10px;grid-template-columns:repeat(12,minmax(0,1fr));min-width:0}
.tf-3{grid-column:span 3}.tf-12{grid-column:1 / -1}.tf-6{grid-column:span 6}.tf-4{grid-column:span 4}.tf-8{grid-column:span 8}.tf-5{grid-column:span 5}.tf-7{grid-column:span 7}
.tf-attend{opacity:.5;transition:opacity .2s;pointer-events:none}

.tf-os{min-height:260px;opacity:0;animation:tf-os .3s ease .15s forwards}
@keyframes tf-os{to{opacity:.6}}
#detail{scroll-margin-top:calc(var(--header-h) + 20px)}
.tf-fl{display:inline-flex;align-items:center;gap:3px;padding:4px 8px;border-radius:99px;font-size:12.5px;font-weight:600;line-height:1.2;white-space:nowrap;font-variant-numeric:tabular-nums}
.tf-fl.u{background:color-mix(in srgb,#1F9D6B 15%,transparent);color:var(--tf-up)}
.tf-fl.b{background:color-mix(in srgb,#D9632F 15%,transparent);color:var(--tf-down)}
.tf{--tf-up:#0c6446;--tf-down:#9a3a11}
[data-theme="dark"] .tf{--tf-up:#9be3c4;--tf-down:#ffb797}

.tf-du{display:flex;gap:4px}
.tf-ch{display:inline-flex;align-items:center;gap:5px;padding:8px 14px;border-radius:99px;border:1px solid var(--panel-border);background:var(--panel-bg);color:var(--text-2);font-size:13.5px;font-weight:500;text-decoration:none;cursor:pointer;min-height:38px;white-space:nowrap}
.tf-ch.on{background:var(--tab-pill);border:1px solid var(--tab-pill);color:var(--tab-on)}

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

.tf-barre{display:flex;flex-wrap:wrap;gap:6px}.tf-barre .tf-ch,.tf-se .tf-ch{min-height:42px}.tf-ret{color:var(--accent-text);font-weight:600;margin-right:6px}
.tf-vo{display:flex;flex-wrap:wrap;gap:6px}.tf-barre .tf-du{margin-left:auto}.tf-vs{display:none}
.tf-tete h1 small{display:block;font-size:13.5px;font-weight:400;color:rgba(255,255,255,.78);margin-top:2px}

.tf-ho{padding:26px 28px;display:flex;flex-direction:column;justify-content:space-between;gap:20px}
.tf-hh{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;justify-content:space-between;font-size:14.5px;color:rgba(255,255,255,.85)}
.tf-ho .tf-ch{background:rgba(255,255,255,.1);border:1px solid transparent;color:#fff}.tf-ho .tf-ch.on{background:#FFD56B;color:#2b2200}
.tf-ho h1{margin:0;font-family:var(--font-fraunces),serif;font-weight:300;font-size:clamp(36px,3.4vw,50px);line-height:1.08;letter-spacing:-.02em}.tf-ho h1 em{color:#FFD56B;font-variant-numeric:lining-nums tabular-nums}.tf-ho h1 span{display:block;margin-top:8px;font-size:.5em;letter-spacing:-.01em;line-height:1.25;color:rgba(255,255,255,.9)}
.tf-hs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.tf-hs a{display:flex;flex-direction:column;justify-content:flex-end;padding:14px 15px;border-radius:16px;background:rgba(255,255,255,.1);color:#fff;text-decoration:none;font-size:14px;line-height:1.3;transition:background .2s}.tf-hs a:hover{background:rgba(255,255,255,.17)}
.tf-hs b{font-family:var(--font-fraunces),serif;font-weight:300;font-size:34px;line-height:1;margin-bottom:7px;color:#fff}.tf-hs small{font-size:13px}
.tf-dir{display:inline-flex;align-items:center;gap:9px;min-height:40px;margin:8px 0 -10px;color:#fff;text-decoration:none;font-size:14.5px}.tf-dir i{width:9px;height:9px;border-radius:50%;background:#7fe0b4}.tf-dir:hover{text-decoration:underline}
.tf-hero a:focus-visible,.tf-hero button:focus-visible{outline:2px solid #FFD56B}
.tf-ca{display:flex;flex-direction:column;transition:transform .25s}.tf-ca:hover{transform:translateY(-3px)}
.tf-lb{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 12px;font-family:var(--font-outfit),sans-serif;font-size:15px;font-weight:500;line-height:1.3;color:var(--text-2)}.tf-lb i{width:28px;height:28px;border-radius:50%;flex-shrink:0;display:flex;align-items:center;justify-content:center;background:var(--tile-bg);color:var(--accent-text)}
.tf-fa1{display:flex;flex-direction:column;background:#FFD56B;border:0;color:#2b2200}.tf-fa1 .tf-lb{color:#5a4705}.tf-fa1 .tf-lb a{color:#004C3F;font-size:14px;font-weight:600;padding:6px 0;margin:-6px 0;text-decoration:none}
.tf-fa1 p{margin:0;font-size:14.5px;line-height:1.5;color:#5a4705;overflow-wrap:anywhere}.tf-fa1 .tf-ft{font-family:var(--font-fraunces),serif;font-size:22px;line-height:1.2;color:#2b2200;margin-bottom:8px}
.tf-fa1 .act{display:flex;flex-wrap:wrap;gap:6px;margin-top:auto;padding-top:16px}.tf-fa1 .tf-cta{background:#004C3F;color:#fff;min-height:42px}.tf-au{min-height:42px;padding:0 15px;border:0;border-radius:99px;background:rgba(43,34,0,.08);color:#2b2200;font-size:13.5px;font-weight:600;cursor:pointer}
.tf-ca .tf-ba{height:16px;border-radius:6px;margin:2px 0 10px}
.tf-le,.tf-tp{list-style:none;margin:0;padding:0;font-size:14.5px}.tf-le li{display:flex;align-items:center;gap:9px;padding:5px 0;line-height:1.3}.tf-le i{width:10px;height:10px;border-radius:3px;flex-shrink:0}.tf-le span,.tf-tp span:nth-child(2){flex:1;min-width:0;overflow-wrap:anywhere}.tf-le b{font-weight:600;font-variant-numeric:tabular-nums}
[data-theme="dark"] .tf i[style*="rgb(0, 76, 63)"]{box-shadow:inset 0 0 0 1px rgba(255,255,255,.4)}
.tf-mv{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:26px}
.tf-tp li{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid var(--panel-border);line-height:1.3;font-weight:500}.tf-tp li:first-child{border-top:0}
.tf-tp i{width:24px;height:24px;border-radius:8px;flex-shrink:0;display:flex;align-items:center;justify-content:center;background:var(--tile-bg);font-style:normal;font-size:13px;color:var(--text-2)}.tf-tp li:first-child i{background:#FFD56B;color:#2b2200}
.tf-tp span:nth-child(2){display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.tf-tp b{font-family:var(--font-fraunces),serif;font-weight:400;font-size:20px;line-height:1;min-width:22px;text-align:right;font-variant-numeric:tabular-nums}
.tf-gn{display:inline-flex;align-items:center;gap:2px;font-size:13px;font-weight:600;white-space:nowrap}.tf-gn.u{color:var(--tf-up)}.tf-gn.b{color:var(--tf-down)}
.tf-gd{font-family:var(--font-fraunces),serif;font-weight:300;font-size:44px;line-height:1;letter-spacing:-.02em;margin-bottom:14px}.tf-gd small{margin-left:9px;font-family:var(--font-outfit),sans-serif;font-size:14px;font-weight:400;letter-spacing:0;color:var(--text-3)}
.tf-tr{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:auto}.tf-tr span{padding:11px 10px;border-radius:14px;background:var(--tile-bg);font-size:13px;line-height:1.25;color:var(--text-3)}.tf-tr b{display:block;margin-bottom:5px;font-family:var(--font-fraunces),serif;font-weight:300;font-size:27px;line-height:1;color:var(--text)}
.tf-jg{height:10px;border-radius:99px;margin:auto 0 9px;background:var(--tile-bg);box-shadow:inset 0 0 0 1px var(--panel-border);overflow:hidden}.tf-jg u{display:block;height:100%;border-radius:99px;background:#2E9B74}
.tf-mt{display:grid;grid-template-columns:1.2fr repeat(3,minmax(0,1fr));gap:5px;align-items:center;font-size:14.5px;font-weight:500}.tf-mt em{font-style:normal;font-weight:400;font-size:13px;text-align:center;color:var(--text-3)}.tf-mt span{overflow-wrap:anywhere;line-height:1.2}.tf-mt u{height:32px;border-radius:9px;display:flex;align-items:center;justify-content:center;text-decoration:none;font-family:var(--font-fraunces),serif;font-weight:400;font-size:16px}
.tf-pt{display:flex;flex-direction:column}.tf-ps{flex:1;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.tf-ps a{display:flex;flex-direction:column;justify-content:space-between;gap:14px;padding:14px;border-radius:16px;background:var(--tile-bg);color:var(--text);text-decoration:none;font-size:14.5px;font-weight:500;line-height:1.25;transition:transform .25s}.tf-ps a:hover{transform:translateY(-2px)}
.tf-ps b{display:block;font-family:var(--font-fraunces),serif;font-weight:300;font-size:32px;line-height:1;margin-bottom:5px}.tf-ps small{display:flex;flex-wrap:wrap;gap:0 7px;font-size:13px;font-weight:400;color:var(--text-3)}

.tf-bc{display:flex;flex-wrap:wrap;gap:6px;margin-top:auto}.tf-co .tf-bc{align-self:stretch}.tf-co:not(.un) .tf-au{background:var(--panel-bg);color:var(--text)}.tf-co .tf-au,.tf-co .tf-cta{min-height:42px}
.tf-fa1.tf-bien{background:#004C3F;color:#fff}.tf-fa1.tf-bien .tf-lb,.tf-fa1.tf-bien p{color:rgba(255,255,255,.88)}.tf-fa1.tf-bien .tf-ft{color:#fff}.tf-fa1.tf-bien .tf-lb a{color:#FFD56B}
.tf-bien .mi{margin:auto 0}.tf-ok{display:flex;align-items:center;justify-content:center;width:48px;height:48px;border-radius:50%;background:#FFD56B;color:#2b2200;margin-bottom:14px}
.tf-fait{display:flex;align-items:center;gap:12px;padding:10px 0;border-top:1px solid var(--panel-border);font-size:15px;line-height:1.35}.tf-fait span{flex:1;min-width:0;overflow-wrap:anywhere}.tf-fait svg{flex-shrink:0;color:var(--tf-up)}
.tf-se{display:flex;gap:4px}
.tf-cl{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:repeat(var(--tf-r),auto);grid-auto-flow:column;gap:0 34px}.tf-cl.un{display:block}.tf-ck + .tf-cl{margin-top:12px}
.tf-cl button{display:grid;grid-template-columns:34px minmax(0,1fr) auto;gap:3px 12px;align-items:center;align-content:center;width:100%;height:100%;padding:12px 0;border:0;border-top:1px solid var(--panel-border);background:none;color:var(--text);text-align:left;cursor:pointer}
.tf-cl i{width:34px;height:34px;border-radius:11px;display:flex;align-items:center;justify-content:center;background:var(--tile-bg);color:var(--text-2);font-style:normal;font-size:14px;font-weight:600}.tf-cl i.p{background:#FFD56B;color:#2b2200}
.tf-cl .nm{font-size:15.5px;font-weight:500;line-height:1.3;overflow-wrap:anywhere}.tf-cl .nm small{display:block;margin-top:2px;font-size:13px;font-weight:400;line-height:1.4;color:var(--text-3)}.tf-cl .tf-me{margin-top:6px}.tf-cl .tf-n{grid-column:3;grid-row:1}
.tf-cl u{grid-column:2 / -1;height:5px;min-width:3px;margin-top:4px;border-radius:99px;background:#2E9B74}
.tf-cl button:hover .nm{color:var(--accent-text)}

@media (max-width:1400px){.tf-barre,.tf-vo{gap:4px}.tf-barre .tf-ch{padding:8px 11px;font-size:13px}.tf-ret{margin-right:2px}}
@media (max-width:1180px){.tf-3{grid-column:span 6}.tf-ho,.tf-mv,.tf-ca.tf-6,.tf-pt{grid-column:1 / -1}}
@media (max-width:760px){
 .tf{padding-top:12px}
 .tf-c{border-radius:18px;padding:17px}
 .tf-6,.tf-4,.tf-3,.tf-8,.tf-5,.tf-7{grid-column:1 / -1}
 .tf-k{padding:14px 15px}.tf-k b{font-size:38px}.tf-k .rien{font-size:15px;min-height:38px}
 .tf-2c{grid-template-columns:minmax(0,1fr)}.tf-tu{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.tf-ti:last-child:nth-child(odd){grid-column:1 / -1}.tf-ti{padding:13px}.tf-ti .ch b{font-size:31px}.tf-tete b{font-size:52px}.tf-fx{grid-template-columns:repeat(2,minmax(0,1fr))}.tf-ck input{flex:1 1 130px}.tf-tb tbody th{font-size:14px}
 .tf-w{margin:auto 0 0;width:100vw;max-width:100vw;border-radius:24px 24px 0 0}.tf-wi{padding:22px 20px 28px}
 .tf-ad,.tf-ad.deux{grid-template-columns:minmax(0,1fr)}
  .tf-in.q{flex:1 1 100%;margin-left:0;max-width:none}
 .tf-vo{display:none}.tf-barre .tf-ret{margin:0}
 .tf-vs{position:relative;display:flex;flex:1 1 150px;min-width:0}.tf-vs select{appearance:none;width:100%;min-height:42px;padding:0 36px 0 16px;border:0;border-radius:99px;background:var(--tab-pill);color:var(--tab-on);font-family:inherit;font-size:15px;font-weight:500}.tf-vs svg{position:absolute;right:15px;top:14px;color:var(--tab-on);pointer-events:none}
 .tf-barre .tf-du{margin:0;flex:1 1 100%}.tf-barre .tf-du .tf-ch,.tf-se .tf-ch{flex:1;justify-content:center;padding:8px}
 .tf-ck .tf-h,.tf-se{flex:1 1 100%}.tf-ck .tf-in{flex:1 1 130px;font-size:16px}
 .tf-ho{padding:22px 20px}.tf-hs{gap:6px}.tf-hs a{padding:12px 10px;font-size:13px}.tf-mv{grid-template-columns:minmax(0,1fr);gap:20px}.tf-cl{display:block}.tf-ps{grid-template-columns:repeat(2,minmax(0,1fr))}
 .tf-t{font-size:24px}.tf-pli{padding:0 17px}
 .tf-q li{flex-direction:column;gap:0}.tf-q li span:last-child{text-align:left;max-width:none}
}
@media (max-width:359px){.tf-mt{font-size:13.5px}.tf-mt{gap:4px;grid-template-columns:.8fr 1fr 1fr 1.2fr}.tf-mt em{font-size:12px}.tf-hs{grid-template-columns:1fr 1fr 1.25fr;gap:4px}.tf-hs a{padding:11px 7px;font-size:12px}.tf-hs small{font-size:12px}.tf-tu{grid-template-columns:minmax(0,1fr)}}
@media (prefers-reduced-motion:reduce){.tf-ti,.tf-k,.tf-ca,.tf-ps a{transition:none}.tf-k:hover,.tf-ca:hover,.tf-ps a:hover{transform:none}}
`
