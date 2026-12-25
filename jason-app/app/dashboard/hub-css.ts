// Styles des accueils en grille (hôte et pros). CSS constant, injecté par InlineStyle.
export const HH_CSS = `
.hh-grid{display:grid;gap:10px;grid-template-columns:repeat(4,minmax(0,1fr));
 grid-template-areas:"hero hero learn learn" "hero hero learn learn" "week week week week" "rev rev news news" "voy voy pro pro" "fin fin fin fin"}
.hh-grid.has-todo{grid-template-areas:"hero hero todo todo" "hero hero learn learn" "week week week week" "rev rev news news" "voy voy pro pro" "fin fin fin fin"}
.hh-grid.is-new{grid-template-areas:"hero hero learn learn" "hero hero learn learn" "week week week week" "voy voy pro pro" "news news fin fin"}
.hh-a-hero{grid-area:hero}.hh-a-todo{grid-area:todo}.hh-a-learn{grid-area:learn}.hh-a-week{grid-area:week}.hh-a-rev{grid-area:rev}
.hh-a-news{grid-area:news}.hh-a-voy{grid-area:voy}.hh-a-pro{grid-area:pro}.hh-a-fin{grid-area:fin}
@media (max-width:1100px){
 .hh-grid,.hh-grid.has-todo{grid-template-columns:repeat(2,minmax(0,1fr));grid-template-areas:"hero hero" "todo todo" "learn learn" "week week" "rev rev" "news news" "voy voy" "pro pro" "fin fin"}
 .hh-grid:not(.has-todo){grid-template-areas:"hero hero" "learn learn" "week week" "rev rev" "news news" "voy voy" "pro pro" "fin fin"}
 .hh-grid.is-new{grid-template-areas:"hero hero" "learn learn" "week week" "voy voy" "pro news" "fin fin"}
}
@media (max-width:700px){
 .hh-grid,.hh-grid.has-todo,.hh-grid:not(.has-todo),.hh-grid.is-new{grid-template-columns:minmax(0,1fr);grid-template-areas:none}
 .hh-grid .hh-c{grid-area:auto}
}
.hh-c{display:block;background:var(--panel-bg);border:1px solid var(--panel-border);border-radius:20px;padding:20px;min-width:0;position:relative;overflow:hidden;
 color:var(--text);text-decoration:none;box-shadow:0 1px 2px rgba(0,0,0,.04),0 8px 24px rgba(0,0,0,.05);
 animation:hhUp .7s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--i,0) * 70ms);
 transition:transform .35s cubic-bezier(.2,.8,.2,1),box-shadow .35s,border-color .35s}
a.hh-c:hover,.hh-link:hover{transform:translateY(-3px);box-shadow:0 18px 40px -22px rgba(0,60,45,.45);border-color:color-mix(in srgb,var(--accent-text) 30%,transparent)}
a.hh-c:focus-visible,.hh-cover:focus-visible,.hh-c a:focus-visible,.hh-c button:focus-visible{outline:2px solid var(--accent-text);outline-offset:2px}
@keyframes hhUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
.hh-cover{position:absolute;inset:0;z-index:1;border-radius:inherit}
.hh-int{position:relative;z-index:2}
.hh-c.hh-a-week{overflow:visible;z-index:3}
.hh-lab{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12.5px;font-weight:500;color:var(--text-3)}
.hh-go{width:26px;height:26px;flex-shrink:0;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--tile-bg);color:var(--accent-text);transition:background .25s,color .25s,transform .25s}
a.hh-c:hover .hh-go,.hh-link:hover .hh-go{background:var(--accent-text);color:var(--panel-bg);transform:rotate(-45deg)}
.hh-note{display:block;font-size:13px;color:var(--text-2);margin:10px 0 0;line-height:1.5;text-decoration:none}
.hh-small{display:block;font-size:12px;color:var(--text-3);margin:4px 0 0}
.hh-ct{font-family:var(--font-fraunces),serif;font-weight:400;font-size:19px;line-height:1.25;margin-top:12px;color:var(--text)}
.hh-big{font-family:var(--font-fraunces),serif;font-weight:300;font-size:44px;line-height:1;margin-top:14px;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.hh-big small{font-family:var(--font-outfit),sans-serif;font-size:13px;color:var(--text-3);margin-left:6px;letter-spacing:0}

.hh-hero{color:#fff;padding:30px;display:flex;flex-direction:column;justify-content:space-between;gap:24px;min-height:360px;border:none;
 background:radial-gradient(120% 90% at 100% 0%,rgba(255,213,107,.26),transparent 55%),linear-gradient(155deg,#0A5A4A 0%,#004C3F 45%,#00261F 100%)}
.hh-hero::after{content:"";position:absolute;width:420px;height:420px;right:-140px;bottom:-200px;border-radius:50%;border:1px solid rgba(255,255,255,.08);
 box-shadow:0 0 0 60px rgba(255,255,255,.025),0 0 0 120px rgba(255,255,255,.02);pointer-events:none}
.hh-hero-top,.hh-hero-bottom{position:relative;z-index:1}
.hh-date{font-size:13px;color:rgba(255,255,255,.62)}
.hh-h1{font-family:var(--font-fraunces),serif;font-weight:300;font-size:44px;margin:8px 0 0;line-height:1.05;letter-spacing:-.02em;color:#fff}
.hh-h1 em{font-style:italic;color:#FFD56B}
.hh-lead{margin:14px 0 0;font-size:15px;line-height:1.5;color:rgba(255,255,255,.8);max-width:460px}
.hh-live{display:inline-flex;align-items:center;gap:10px;margin-top:20px;padding:9px 16px 9px 13px;border-radius:999px;background:rgba(255,255,255,.1);font-size:13.5px;max-width:100%}
.hh-live b{font-weight:600}.hh-live em{font-style:normal;color:#FFD56B;font-weight:500}
.hh-pulse{width:9px;height:9px;flex-shrink:0;border-radius:50%;background:#7CE0B5;position:relative}
.hh-pulse::after{content:"";position:absolute;inset:-5px;border-radius:50%;border:2px solid #7CE0B5;animation:hhPing 1.8s ease-out infinite}
@keyframes hhPing{from{opacity:.8;transform:scale(.6)}to{opacity:0;transform:scale(1.8)}}
.hh-pill{transition:background .2s}.hh-pill:hover{background:rgba(255,255,255,.2) !important}
.hh-hstats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1px;background:rgba(255,255,255,.12);border-radius:14px;overflow:hidden}
.hh-hstats a{display:block;background:rgba(0,38,31,.55);padding:14px 16px;color:#fff;text-decoration:none;transition:background .25s;min-width:0}
.hh-hstats a:hover{background:rgba(0,38,31,.35)}
.hh-hstats small{display:block;font-size:12px;color:rgba(255,255,255,.58)}
.hh-hstats b{font-family:var(--font-fraunces),serif;font-weight:300;font-size:30px;display:block;margin-top:2px;font-variant-numeric:tabular-nums;white-space:nowrap}
.hh-hstats i{font-style:normal;font-size:12px;color:rgba(255,255,255,.72);display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hh-goal{display:block;margin-top:16px;font-size:13px;color:rgba(255,255,255,.75);text-decoration:none}
.hh-goal-set{display:inline-flex;align-items:center;gap:6px;margin-top:14px;font-size:13px;color:rgba(255,255,255,.75);text-decoration:none}
.hh-goal-set:hover,.hh-goal:hover{color:#fff}
.hh-bar{display:block;height:6px;border-radius:9px;background:rgba(255,255,255,.14);margin-top:8px;overflow:hidden}
.hh-bar i,.hh-tr i{display:block;height:100%;border-radius:9px;background:#FFD56B;transform-origin:left;animation:hhGrow 1.1s .7s cubic-bezier(.2,.8,.2,1) both}
@keyframes hhGrow{from{transform:scaleX(0)}to{transform:none}}
.hh-step-k{font-size:12.5px;color:rgba(255,255,255,.7)}
.hh-hprog{display:flex;gap:6px;margin-top:10px}.hh-hprog i{flex:1;height:6px;border-radius:9px;background:rgba(255,255,255,.16)}.hh-hprog i.on{background:#FFD56B}
.hh-steps{list-style:none;padding:0;margin:16px 0 18px;display:flex;flex-direction:column;gap:6px;font-size:14px}
.hh-steps li{color:rgba(255,255,255,.55)}.hh-steps li a{color:inherit;text-decoration:none}
.hh-steps li.cur{color:#fff}.hh-steps li.cur a{font-weight:600}.hh-steps li.cur span{color:rgba(255,255,255,.6)}
.hh-steps li.done{text-decoration:line-through}

.hh-cta{display:inline-flex;align-items:center;gap:8px;font-weight:600;font-size:13.5px;padding:10px 16px;border-radius:999px;margin-top:12px;text-decoration:none;white-space:nowrap;transition:filter .2s,transform .2s}
.hh-cta:hover{filter:brightness(1.05);transform:translateY(-1px)}
.hh-cta.y{background:#FFD56B;color:#3A2C00;box-shadow:0 8px 20px -10px rgba(255,213,107,.8);margin-top:0}
.hh-cta.g{background:#004C3F;color:#fff}
.hh-cta.l{background:var(--accent-bg);color:var(--accent-text)}
.hh-list{display:flex;flex-direction:column;margin-top:8px}
.hh-row{display:flex;align-items:center;gap:12px;padding:11px 0;border-top:1px solid var(--line-soft);color:var(--text);text-decoration:none;font-size:14px}
.hh-row:first-child{border-top:none}
.hh-row:hover .hh-btn{background:var(--accent-text);color:var(--panel-bg)}
.hh-ic{width:32px;height:32px;border-radius:10px;flex-shrink:0;display:flex;align-items:center;justify-content:center;background:var(--tile-bg);color:var(--accent-text);font-size:13px;font-weight:700}
.hh-ic.y{background:rgba(255,213,107,.35);color:#7A5A00}
.hh-tx{flex:1;min-width:0}.hh-tx small{display:block;font-size:12.5px;color:var(--text-3);margin-top:1px}
.hh-btn{flex-shrink:0;font-size:12.5px;font-weight:600;color:var(--accent-text);background:var(--tile-bg);padding:7px 12px;border-radius:999px;transition:background .2s,color .2s}
.hh-chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:12px}
.hh-chip{display:inline-flex;align-items:center;gap:6px;font-size:12px;padding:5px 10px;border-radius:999px;background:var(--tile-bg);color:var(--text-2);margin-top:10px}
.hh-chips .hh-chip{margin-top:0}
.hh-course{display:flex;gap:16px;align-items:center;margin-top:14px}
.hh-thumb{width:120px;height:84px;border-radius:14px;flex-shrink:0;position:relative;display:block;
 background:radial-gradient(80% 80% at 80% 10%,rgba(255,213,107,.45),transparent 60%),linear-gradient(150deg,#0A5A4A,#00261F)}
.hh-thumb::after{content:"";position:absolute;left:50%;top:50%;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;background:rgba(255,255,255,.92);transition:transform .25s}
.hh-thumb::before{content:"";position:absolute;left:calc(50% - 4px);top:calc(50% - 7px);border-left:12px solid #004C3F;border-top:7px solid transparent;border-bottom:7px solid transparent;z-index:1}
.hh-thumb:hover::after{transform:scale(1.12)}
.hh-tr{display:block;height:6px;border-radius:9px;background:var(--tile-bg);margin-top:10px;overflow:hidden;max-width:260px}
.hh-tr i{background:var(--accent-text)}
.hh-lvl{margin-top:14px}.hh-lvl:hover{color:var(--accent-text)}
.hh-une{display:flex;flex-direction:column;gap:8px;margin-top:12px;padding:16px;border-radius:16px;text-decoration:none;color:#fff;
 background:radial-gradient(120% 100% at 100% 0%,rgba(255,213,107,.34),transparent 60%),linear-gradient(150deg,#0A5A4A,#00332A);transition:transform .25s}
.hh-une:hover{transform:translateY(-2px)}
.hh-une-top{display:flex;align-items:center;gap:8px;font-size:12px;color:rgba(255,255,255,.75);flex-wrap:wrap}
.hh-une-top b{color:#3A2C00;background:#FFD56B;padding:1px 7px;border-radius:6px;font-weight:600}
.hh-une-ic{width:28px;height:28px;border-radius:9px;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.14);color:#FFD56B}
.hh-une strong{font-family:var(--font-fraunces),serif;font-weight:400;font-size:18px;line-height:1.3}
.hh-une-go{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:600;color:#FFD56B}
.hh-news{display:flex;flex-direction:column;margin-top:6px}
.hh-news a{display:flex;align-items:center;gap:12px;padding:10px 0;border-top:1px solid var(--line-soft);color:var(--text);text-decoration:none;font-size:14px;line-height:1.35}
.hh-news a:first-child{border-top:none}.hh-news a:hover{color:var(--accent-text)}
.hh-date-t{width:44px;flex-shrink:0;border-radius:11px;background:var(--tile-bg);color:var(--accent-text);text-align:center;font-size:10.5px;padding:5px 0;text-transform:lowercase}
.hh-date-t strong{display:block;font-family:var(--font-fraunces),serif;font-weight:400;font-size:18px;line-height:1.1}
.hh-trades{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:14px}
.hh-trades a{display:flex;flex-direction:column;align-items:flex-start;gap:16px;padding:14px;min-height:150px;justify-content:space-between;position:relative;border-radius:14px;background:var(--tile-bg);color:var(--text);text-decoration:none;font-size:14px;transition:transform .25s,background .25s,color .25s}
.hh-trades a:hover{transform:translateY(-3px);background:#004C3F;color:#fff}
.hh-trades a:hover small{color:rgba(255,255,255,.72)}
.hh-trades a:hover .hh-trade-ic{background:#FFD56B;color:#3A2C00}
.hh-trade-ic{width:36px;height:36px;border-radius:11px;flex-shrink:0;display:flex;align-items:center;justify-content:center;background:var(--panel-bg);color:var(--accent-text);transition:background .25s,color .25s}
.hh-trade-go{flex-shrink:0;opacity:.6}
.hh-post{display:flex;flex-direction:column;gap:10px;min-width:0;margin-top:12px}
.hh-tabs{display:flex;gap:6px;flex-wrap:wrap}
.hh-tabs button{font:inherit;font-size:13.5px;line-height:1.2;padding:8px 14px;border-radius:999px;border:0;background:var(--tile-bg);color:var(--text-2);cursor:pointer;transition:background .2s,color .2s}
.hh-tabs button:hover{color:var(--text)}
.hh-tabs button.on{background:var(--tab-pill);color:var(--tab-on);font-weight:600}
.hh-area{width:100%;box-sizing:border-box;resize:vertical;font:inherit;font-size:13.5px;line-height:1.55;padding:12px 14px;border-radius:14px;border:1px solid var(--border);background:var(--bg);color:var(--text)}
.hh-area:focus{outline:2px solid var(--accent-text);outline-offset:1px}
.hh-free,.hh-groups{display:flex;gap:6px;flex-wrap:wrap;align-items:center;font-size:12.5px;color:var(--text-3)}
.hh-free a{text-decoration:none}.hh-small a{color:var(--accent-text);font-weight:600}
.hh-free button,.hh-free a{display:inline-flex;align-items:center;gap:5px;font:inherit;font-size:12.5px;padding:5px 10px;border-radius:999px;border:1px dashed color-mix(in srgb,var(--accent-text) 45%,transparent);background:transparent;color:var(--accent-text);cursor:pointer}
.hh-free button:hover{background:var(--accent-bg)}
.hh-actions{display:flex;gap:8px;flex-wrap:wrap}
.hh-actions .hh-cta{margin-top:0;border:none;font-family:inherit;cursor:pointer}
.hh-groups a{display:inline-flex;align-items:center;gap:5px;max-width:100%;padding:5px 10px;border-radius:999px;background:var(--tile-bg);color:var(--accent-text);font-weight:600;text-decoration:none;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.hh-day{position:absolute;top:0;bottom:0;display:flex;align-items:center;justify-content:center;border:none;background:transparent;color:transparent;cursor:pointer;padding:0;border-radius:8px}
.hh-day:hover,.hh-day.on,.hh-day:focus-visible{background:color-mix(in srgb,var(--accent-text) 10%,transparent);color:var(--accent-text)}
.hh-menu{position:absolute;bottom:calc(100% + 4px);z-index:8;display:flex;flex-direction:column;gap:2px;padding:8px;border-radius:14px;background:var(--panel-bg);border:1px solid var(--panel-border);box-shadow:0 18px 40px -16px rgba(0,40,30,.45);white-space:nowrap}
.hh-menu strong{font-size:12px;color:var(--text-3);padding:2px 8px 6px;font-weight:600}
.hh-menu button,.hh-menu a{display:flex;align-items:center;gap:8px;font:inherit;font-size:13px;padding:8px;border:none;border-radius:9px;background:transparent;color:var(--text);text-decoration:none;cursor:pointer;text-align:left}
.hh-menu button:hover,.hh-menu a:hover{background:var(--accent-bg);color:var(--accent-text)}
@media (max-width:700px){
 .hh-menu{left:auto !important;right:0 !important}
}
.hh-faces{display:flex;margin:12px 0 6px}.hh-faces span{width:30px;height:30px;border-radius:50%;border:2px solid var(--panel-bg);margin-left:-8px;background:var(--accent-bg);color:var(--accent-text);font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center}.hh-faces span:first-child{margin-left:0}
.hh-empty{display:flex;flex-direction:column;align-items:flex-start;gap:6px;margin-top:12px}
.hh-et{font-family:var(--font-fraunces),serif;font-weight:400;font-size:19px;line-height:1.25}
.hh-empty p{margin:0;font-size:13px;color:var(--text-2);line-height:1.5;max-width:620px}
.hh-empty .hh-small{color:var(--text-3)}

.hh-gantt{margin-top:14px;display:grid;grid-template-columns:130px repeat(7,minmax(0,1fr));row-gap:8px;font-size:12px}
.hh-gh{text-align:center;color:var(--text-3);padding-bottom:4px;text-transform:lowercase}.hh-gh b{display:block;font-family:var(--font-fraunces),serif;font-weight:400;font-size:16px;color:var(--text)}
.hh-gh.on{color:var(--accent-text);font-weight:600}.hh-gh.on b{color:var(--accent-text)}
.hh-glog{align-self:center;font-weight:600;font-size:12.5px;padding-right:8px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hh-lane{grid-column:2 / span 7;position:relative;height:38px;border-radius:10px;
 background:repeating-linear-gradient(90deg,var(--tile-bg) 0 calc(100% / 7 - 4px),transparent calc(100% / 7 - 4px) calc(100% / 7))}
.hh-todayline{position:absolute;top:-4px;height:calc(100% + 8px);width:2px;background:#FFD56B;border-radius:2px;z-index:1}
.hh-stay{position:absolute;top:5px;bottom:5px;border-radius:9px;color:#fff;font-size:12px;display:flex;align-items:center;padding:0 10px;overflow:hidden;white-space:nowrap;text-decoration:none;
 transform-origin:left;animation:hhGrow .9s cubic-bezier(.2,.8,.2,1) both;transition:filter .2s;z-index:2}
.hh-stay:hover,.hh-stay:focus-visible{filter:brightness(1.15)}
.hh-stay.os{border-top-left-radius:0;border-bottom-left-radius:0}.hh-stay.oe{border-top-right-radius:0;border-bottom-right-radius:0}
.hh-stay-t{overflow:hidden;text-overflow:ellipsis}
.hh-stay.c-direct{background:#004C3F}.hh-stay.c-airbnb{background:#2E7A66}.hh-stay.c-booking{background:#7FB3A3;color:#00261F}.hh-stay.c-autre{background:#9DB3AB;color:#00261F}
.hh-clean{position:absolute;top:50%;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;background:var(--panel-bg);border:2px solid #E0A800;z-index:3;font-size:9.5px;display:flex;align-items:center;justify-content:center;color:#7A5A00;font-weight:700;text-decoration:none;transition:transform .2s}
.hh-clean:hover{transform:scale(1.15)}.hh-clean.done{background:#E0A800;color:#fff}
.hh-tip{position:absolute;bottom:calc(100% + 8px);transform:translateX(-50%);z-index:5;background:#00261F;color:#fff;border-radius:10px;padding:8px 11px;font-size:12px;line-height:1.45;white-space:nowrap;box-shadow:0 10px 24px -10px rgba(0,0,0,.45);pointer-events:none;display:flex;flex-direction:column;animation:hhTip .15s ease both}
.hh-tip.r{transform:translateX(50%)}
.hh-tip b{font-weight:600}.hh-tip span{color:rgba(255,255,255,.75)}
@keyframes hhTip{from{opacity:0}to{opacity:1}}
.hh-legend{display:flex;flex-wrap:wrap;align-items:center;gap:4px 14px;margin-top:14px;font-size:12px;color:var(--text-2)}
.hh-legend span::before{content:"";display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:5px;background:var(--c)}
.hh-legend span.plain::before{display:none}
.hh-more{margin-left:auto;display:inline-flex;align-items:center;gap:5px;color:var(--accent-text);font-weight:600;text-decoration:none}
.hh-ghost{opacity:.45;filter:grayscale(1);pointer-events:none}
.hh-ghost-foot{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-top:14px}
.hh-ghost-foot p{margin:0;font-size:13px;color:var(--text-2);max-width:520px;line-height:1.5}
.hh-ghost-foot .hh-cta{margin-top:0}

.hh-finw{display:grid;grid-template-columns:minmax(0,.7fr) minmax(0,1.3fr);gap:28px;align-items:end}
.hh-cols{display:flex;align-items:flex-end;gap:8px;height:150px}
.hh-col{all:unset;flex:1;min-width:0;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:6px;cursor:pointer;position:relative}
.hh-col > b{display:block;width:100%;border-radius:7px 7px 3px 3px;background:linear-gradient(180deg,#2E7A66,#004C3F);transform-origin:bottom;animation:hhRise .9s cubic-bezier(.2,.8,.2,1) both;transition:filter .2s}
.hh-col > b.cur{background:#FFD56B}.hh-col > b.fut{background:var(--tile-bg)}
.hh-col.on > b,.hh-col:hover > b{filter:brightness(1.18)}
.hh-col > span{font-size:11px;color:var(--text-3)}
@keyframes hhRise{from{transform:scaleY(0)}to{transform:none}}
.hh-ctip{position:absolute;bottom:calc(100% - 18px);left:calc(100% + 4px);z-index:5;background:#00261F;color:#fff;border-radius:10px;padding:8px 11px;font-size:12px;line-height:1.45;white-space:nowrap;display:flex;flex-direction:column;pointer-events:none;animation:hhTip .15s ease both}
.hh-ctip.r{left:auto;right:calc(100% + 4px)}
.hh-ctip strong{font-weight:600;color:#fff;font-size:12px}.hh-ctip span{color:rgba(255,255,255,.78);font-size:12px}

@media (max-width:700px){
 .hh-hero{padding:22px;min-height:0}.hh-h1{font-size:34px}
 .hh-hstats b{font-size:22px}.hh-hstats a{padding:12px 10px}.hh-hstats small,.hh-hstats i{font-size:11px}
 .hh-gantt{grid-template-columns:repeat(7,minmax(0,1fr));row-gap:4px}.hh-gantt>div:first-child{display:none}
 .hh-glog{grid-column:1 / -1;font-size:13px;padding:8px 0 0}.hh-lane{grid-column:1 / -1}.hh-stay-t{display:none}
 .hh-finw{grid-template-columns:minmax(0,1fr)}.hh-cols{gap:4px;height:120px}.hh-col > span{font-size:9.5px}
 .hh-course{flex-direction:column;align-items:flex-start}.hh-thumb{width:100%;height:110px}
 .hh-more{margin-left:0}
}
@media (prefers-reduced-motion:reduce){
 .hh-c,.hh-stay,.hh-col b,.hh-bar i,.hh-tr i,.hh-tip,.hh-ctip{animation:none !important}
 .hh-pulse::after{display:none}
 .hh-c,.hh-cta{transition:none}
}
.hh-ic.ok{background:var(--accent-bg);color:var(--accent-text)}
.hh-done .hh-tx{color:var(--text-3);text-decoration:line-through}
.hh-ring{display:flex;align-items:center;gap:14px;margin-top:14px}
.hh-ring strong{display:block;font-family:var(--font-fraunces),serif;font-weight:300;font-size:30px;line-height:1}
.hh-ring span{font-size:12.5px;color:var(--text-3)}
.hh-stars{color:#C99A1E;letter-spacing:1px;margin-right:4px}
.hh-quote{font-family:var(--font-fraunces),serif;font-style:italic;font-size:15px;line-height:1.45;margin:12px 0 0;color:var(--text-2)}
.hh-url{display:flex;align-items:center;gap:8px;margin-top:12px;padding:6px 6px 6px 12px;border-radius:12px;border:1px dashed color-mix(in srgb,var(--accent-text) 40%,transparent);font-size:12.5px;color:var(--text-2)}
.hh-url span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hh-url button{flex:none;display:inline-flex;align-items:center;gap:5px;font:inherit;font-weight:600;font-size:12.5px;padding:7px 12px;border:none;border-radius:9px;background:#004C3F;color:#fff;cursor:pointer}
.hh-int .hh-chips .hh-cta{margin-top:0;padding:8px 13px}
.hh-tl{display:flex;flex-direction:column;margin-top:12px;border-left:2px solid var(--line-soft);margin-left:5px}
.hh-tl a{position:relative;display:block;padding:8px 0 8px 18px;font-size:14px;color:var(--text);text-decoration:none}
.hh-tl a::before{content:"";position:absolute;left:-6px;top:13px;width:10px;height:10px;border-radius:50%;background:var(--panel-bg);border:2px solid var(--accent-text);box-sizing:border-box}
.hh-tl a.done{color:var(--text-3)}.hh-tl a.done::before{background:var(--accent-text)}
.hh-tl a.now::before{background:#FFD56B;border:2px solid #E0A800}
.hh-tl small{display:block;font-size:12.5px;color:var(--text-3);margin-top:1px}
.hh-trade-go{position:absolute;top:14px;right:14px}
.hh-fb{display:block;width:100%;text-align:left;font:inherit;font-size:13.5px;line-height:1.55;padding:12px 14px;border-radius:14px;border:1px solid var(--panel-border);background:var(--tile-bg);color:var(--text);cursor:text}
.hh-fb span{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.hh-fb.ghost{cursor:default}.hh-fb i{display:block;height:8px;border-radius:5px;background:var(--line-soft);margin:6px 0}.hh-fb i:nth-child(2){width:82%}.hh-fb i:nth-child(3){width:55%}
.hh-who{display:flex;gap:10px;align-items:center;font-size:13.5px}.hh-who small{display:block;font-size:11.5px;color:var(--text-3)}
.hh-av{width:34px;height:34px;flex-shrink:0;border-radius:50%;background:#004C3F;color:#FFD56B;display:flex;align-items:center;justify-content:center;font-weight:600}
.hh-compose{border:1px solid var(--panel-border);border-radius:16px;padding:14px;margin-top:12px;box-shadow:0 10px 24px -18px rgba(0,60,45,.4)}
.hh-compose .hh-fb{margin-top:10px}
.hh-autre{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 4px;border:none;background:none;color:var(--accent-text);font:inherit;font-size:13.5px;font-weight:600;cursor:pointer;white-space:nowrap}.hh-autre:hover{text-decoration:underline;text-underline-offset:3px}
.hh-crayon{width:44px;height:44px;flex-shrink:0;display:grid;place-items:center;border:none;border-radius:50%;background:var(--tile-bg);color:var(--accent-text);cursor:pointer}.hh-crayon:hover{background:#004C3F;color:#FFD56B}
.hh-preview{display:flex;margin-top:10px;border:1px solid var(--panel-border);border-radius:12px;overflow:hidden;text-decoration:none;color:var(--text);font-size:12px}
.hh-preview i{width:72px;flex-shrink:0;position:relative;background:linear-gradient(135deg,#7FB3A3,#004C3F)}.hh-preview img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.hh-preview span{padding:8px 12px;min-width:0}.hh-preview b{display:block;font-size:13px}
.hh-compose .hh-tabs{margin-top:10px}
.pa-clients .hh-actions,.pa-clients .hh-groups{margin-top:10px}
.pa-hero.hh-hero{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr) minmax(0,1fr);gap:18px;align-items:stretch;min-height:0;padding:18px}
.pa-hero .hh-hero-top{display:flex;flex-direction:column;justify-content:center;align-items:flex-start;gap:16px;padding:6px 10px}
.pa-hero .hh-date{font-size:14px}.pa-hero .hh-h1{font-size:44px;margin:0}.pa-hero .hh-live{margin:0}
.pa-hero .hh-hstats a{display:flex;flex-direction:column;justify-content:center;gap:8px}
.pa-hero .hh-hstats small{font-size:13px}.pa-hero .hh-hstats b{font-size:40px;line-height:1;margin:0}
.pa-hero .hh-hstats i{white-space:normal}.pa-hero .hh-hstats b.mot{font-size:clamp(18px,1.8vw,30px);line-height:1.25;white-space:normal}
.pa-hero .pa-link{display:flex;flex-direction:column;justify-content:center}
.pa-link{position:relative;z-index:1;background:rgba(255,255,255,.09);border:1px solid rgba(255,255,255,.14);border-radius:14px;padding:13px;min-width:0}
.pa-link-top{display:flex;justify-content:space-between;gap:8px;font-size:12px;color:rgba(255,255,255,.7)}
.pa-link-top a{color:#fff;text-decoration:none;display:inline-flex;align-items:center;gap:4px}
.pa-url{display:flex;gap:8px;align-items:center;background:#fff;color:#47524D;border-radius:10px;padding:5px 5px 5px 11px;margin-top:8px;font-size:12.5px}
.pa-url span{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.pa-url button{flex:none;display:inline-flex;align-items:center;gap:5px;font:inherit;font-weight:600;border:none;border-radius:8px;padding:7px 12px;background:#FFD56B;color:#3A2C00;cursor:pointer}
.pa-minis{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.pa-minis a,.pa-minis button{display:inline-flex;align-items:center;gap:5px;font:inherit;font-size:12px;padding:6px 10px;border-radius:999px;border:none;background:rgba(255,255,255,.13);color:#fff;text-decoration:none;cursor:pointer}
.pa-minis a:hover,.pa-minis button:hover{background:rgba(255,255,255,.24)}
.pa-money{display:flex;align-items:baseline;gap:10px;margin-top:12px;flex-wrap:wrap}
.pa-money b{font-family:var(--font-fraunces),serif;font-weight:300;font-size:38px;line-height:1}.pa-money span{font-size:13px;color:var(--text-3)}
.pa-split{display:flex;gap:3px;height:10px;margin:14px 0 8px;border-radius:99px;overflow:hidden;background:var(--tile-bg)}.pa-split i{display:block;height:100%}
.pa-leg{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:var(--text-2)}.pa-leg span::before{content:"";display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--c);margin-right:5px}
.pa-st{flex:none;font-size:11.5px;font-weight:600;padding:3px 9px;border-radius:999px;background:var(--accent-bg);color:var(--accent-text)}.pa-st.w{background:rgba(255,213,107,.35);color:var(--text)}
.pa-sheet{width:150px;margin:14px auto 0;background:#fff;border:1px solid #E9ECEA;border-radius:8px;padding:12px;transform:rotate(-3deg);box-shadow:0 10px 22px -12px rgba(0,60,45,.4)}
.pa-sheet i{display:block;height:6px;border-radius:4px;background:#E9ECEA;margin-bottom:7px}.pa-sheet i:first-child{width:55%;background:#004C3F}.pa-sheet i:last-child{width:40%;margin:0 0 0 auto;background:#FFD56B}
.pa-center{text-align:center}.pa-center .hh-cta{margin-top:12px}
.hh-grid.pa-grid{grid-template-areas:none;grid-auto-flow:row dense}
.pa-hero,.pa-s4{grid-column:1/-1}.pa-s2{grid-column:span 2}.pa-s1{grid-column:span 1}
.pa-views{display:flex;flex-wrap:wrap;gap:28px}.pa-views>div:first-child{flex:2 1 380px;min-width:0}.pa-views>div:last-child{flex:1 1 220px;min-width:0}
.pa-sub{font-size:12.5px;color:var(--text-3);margin-top:14px}
.pa-src{list-style:none;margin:10px 0 0;padding:0;display:flex;flex-direction:column;gap:9px;font-size:13.5px}
.pa-src li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 10px}.pa-src b{font-variant-numeric:tabular-nums}
.pa-src i{grid-column:1/-1;height:6px;border-radius:9px;background:var(--tile-bg);overflow:hidden}.pa-src u{display:block;height:100%;border-radius:9px;background:var(--accent-text)}
@media (max-width:1100px){
 .pa-hero.hh-hero{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.pa-hero .hh-hstats{grid-column:1/-1;order:3}
 .hh-grid.pa-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media (max-width:700px){
 .hh-grid.pa-grid.pa-grid.pa-grid{grid-template-columns:minmax(0,1fr)}
 .hh-grid.pa-grid>*{grid-column:auto}
 .pa-hero.hh-hero{grid-template-columns:minmax(0,1fr)}.pa-hero .hh-hstats{order:0}
 .hh-trades{grid-template-columns:minmax(0,1fr)}.hh-trades a{min-height:0;flex-direction:row;align-items:center;justify-content:flex-start;gap:11px}
}
.pa-card-center{display:flex;flex-direction:column}
.pa-done{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:12px;padding-top:12px}
.pa-done .hh-ct,.pa-done .hh-small,.pa-done .hh-cta{margin:0}
.pa-dial{position:relative;width:112px;height:112px}.pa-dial svg{width:100%;height:100%}
.pa-dial strong{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:var(--font-fraunces),serif;font-weight:300;font-size:27px}
.hh-modal{position:fixed;inset:0;z-index:200;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(0,26,17,.45)}
.hh-modal>div{width:min(560px,100%);max-height:100%;overflow:auto;box-sizing:border-box;background:var(--floating-surface,#fff);color:var(--text);border-radius:20px;padding:20px;display:flex;flex-direction:column;gap:12px;box-shadow:0 30px 70px -20px rgba(0,26,17,.45)}
.hh-modal h3{margin:0;font-family:var(--font-fraunces),serif;font-weight:400;font-size:21px}
.hh-a-pro{display:flex;flex-direction:column}
.hh-a-pro .hh-trades{flex:1;grid-template-columns:minmax(0,1fr);grid-auto-rows:1fr}
.hh-a-pro .hh-trades a{min-height:64px;flex-direction:row;align-items:center;justify-content:flex-start;gap:14px}
.hh-a-pro .hh-trade-go{position:static;margin-left:auto}
.pa-hero .hh-hstats{background:rgba(255,255,255,.14)}
.pa-hero .hh-hstats a{background:#00493c}.pa-hero .hh-hstats a:hover{background:#005545}
.pa-rows{grid-column:1/-1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;min-width:0}
.pa-rows>.hh-c{grid-column:auto}
.pa-rows>.hh-c:last-child:nth-child(odd){grid-column:1/-1}
.pa-rows>.hh-c,.pa-newsc{display:flex;flex-direction:column}
.pa-rows .hh-cta,.pa-rows .hh-note.hh-int{align-self:flex-start}.pa-rows .pa-done .hh-cta,.pa-rows .pa-center .hh-cta{align-self:center}
.pa-rows .pa-foot{margin-top:auto;padding-top:14px}
.pa-rows .pa-dem .hh-list{flex:1;display:flex;flex-direction:column}.pa-rows .pa-dem .hh-row{flex:1}
.pa-rows .pa-avis .hh-cta,.pa-rows .pa-devis>.hh-cta{margin-top:auto}
.pa-rows .pa-center{flex:1;justify-content:center}
.pa-rows .pa-clients .hh-compose{flex:1}
.pa-newsc .hh-une{flex:1;display:flex;flex-direction:column;justify-content:flex-end}
@media (max-width:800px){.pa-rows{grid-template-columns:minmax(0,1fr)}}
.pa-hero.hh-hero.is-new{grid-template-columns:minmax(0,1fr) minmax(0,420px)}
.pa-soon{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:26px;align-items:center;margin-top:12px}
.pa-soon .hh-ct{margin-top:0}
.pa-soon-bars{display:flex;align-items:flex-end;gap:8px;height:130px}
.pa-soon-bars i{flex:1;border-radius:7px 7px 3px 3px;border:1px dashed color-mix(in srgb,var(--accent-text) 30%,transparent);background:color-mix(in srgb,var(--accent-text) 6%,transparent)}
.pa-days{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:8px;margin-top:14px}
.pa-day{display:flex;flex-direction:column;gap:10px;min-width:0;padding:12px 10px;border-radius:16px;background:var(--tile-bg)}
.pa-day.on{background:#004C3F;color:#fff}
.pa-dh span{display:block;font-size:11.5px;color:var(--text-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pa-dh b{font-family:var(--font-fraunces),serif;font-weight:300;font-size:26px;line-height:1.1}
.pa-day.on .pa-dh span{color:#FFD56B}
.pa-day.free .pa-dh b{opacity:.45}.pa-day.on.free .pa-dh b{opacity:1}
.pa-jobs{display:flex;flex-direction:column;gap:6px;min-width:0}
.pa-job{display:block;min-width:0;padding:7px 9px;border-radius:10px;background:var(--panel-bg);border-left:3px solid var(--accent-text);color:var(--text);text-decoration:none;font-size:12px;transition:transform .2s}
.pa-job:hover{transform:translateY(-2px)}
.pa-job b{display:block;font-size:13px}.pa-job span{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:var(--text-2)}
.pa-job.done{border-left:3px solid #7FB3A3;opacity:.6}.pa-job.tight{border-left:3px solid #E0A800;background:#FFF3D1;color:#3A2C00}.pa-job.tight span{color:#5C4400}
.pa-libre{font-size:12px;color:var(--text-3)}.pa-day.on .pa-libre{color:rgba(255,255,255,.7)}
.pa-more{font-size:11.5px;color:inherit}
@media (max-width:800px){.pa-soon{grid-template-columns:minmax(0,1fr)}.pa-days{grid-template-columns:minmax(0,1fr);gap:6px}.pa-day{flex-direction:row;align-items:center;padding:9px 12px}.pa-dh{width:82px;flex-shrink:0}.pa-dh b{font-size:20px}.pa-jobs{flex:1}}
@media (max-width:700px){.pa-hero.hh-hero.is-new{grid-template-columns:minmax(0,1fr)}}
.pa-hero.hh-hero,.pa-hero.hh-hero.is-new{grid-template-columns:minmax(0,1fr) minmax(0,600px)}
.pa-hero .hh-hstats{grid-column:1/-1;order:3}
.pa-hero .hh-hstats a{flex-direction:row;align-items:baseline;justify-content:flex-start;gap:12px;padding:12px 18px;flex-wrap:wrap}
.pa-hero .hh-hstats small{order:2}.pa-hero .hh-hstats b{order:1;font-size:32px}.pa-hero .hh-hstats i{order:3}
.pa-minis{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:8px}
.pa-minis a,.pa-minis button{flex-direction:column;justify-content:center;gap:6px;min-height:62px;padding:9px 6px;border-radius:12px;text-align:center;transition:transform .2s,background .2s,color .2s}
.pa-minis a:hover,.pa-minis button:hover{transform:translateY(-2px);background:#FFD56B;color:#3A2C00}
@media (max-width:900px){.pa-hero.hh-hero,.pa-hero.hh-hero.is-new{grid-template-columns:minmax(0,1fr)}.pa-hero .hh-hstats a{flex-direction:column;align-items:flex-start;gap:4px}}
@media (max-width:700px){.pa-minis{grid-auto-flow:row;grid-template-columns:repeat(2,minmax(0,1fr))}}
.hh-modal>.pa-bdg{width:min(860px,100%);padding:0;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:0;position:relative;animation:paIn .35s cubic-bezier(.2,.8,.2,1) both}
.pa-bdg-x{position:absolute;top:14px;right:14px;z-index:2;width:34px;height:34px;border-radius:50%;border:none;display:flex;align-items:center;justify-content:center;background:var(--tile-bg);color:var(--text-2);cursor:pointer}
.pa-bdg-vue{display:flex;flex-direction:column;justify-content:center;align-items:center;gap:18px;padding:30px 26px;background:radial-gradient(120% 90% at 90% 0%,rgba(255,213,107,.28),transparent 55%),linear-gradient(160deg,#005B4B,#003329)}
.pa-site{width:100%;max-width:320px;border-radius:16px;overflow:hidden;background:#fff;color:#17241F;box-shadow:0 24px 50px -20px rgba(0,0,0,.55);transition:background .35s,color .35s}
.pa-site-bar{display:flex;align-items:center;gap:5px;padding:10px 12px;background:rgba(0,51,41,.06)}
.pa-site-bar i{width:7px;height:7px;border-radius:50%;background:rgba(0,51,41,.18)}
.pa-site-bar span{flex:1;min-width:0;margin-left:8px;padding:3px 10px;border-radius:999px;background:rgba(0,51,41,.06);font-size:11px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.pa-site-page{padding:20px 20px 24px}
.pa-site-page>i{display:block;height:7px;border-radius:5px;background:rgba(0,51,41,.09);margin-top:9px}.pa-site-page>i:nth-of-type(2){width:88%}.pa-site-page>i:nth-of-type(3){width:62%}
.pa-site-qui{display:flex;align-items:center;gap:11px;margin-bottom:16px}.pa-site-qui small{display:block;font-size:11px;opacity:.6}.pa-site-qui b{font-family:var(--font-fraunces),serif;font-weight:400;font-size:18px}
.pa-site-badge,.pa-site-lien{display:flex;align-items:center;height:44px;margin-top:20px}.pa-site-lien{gap:7px;font-size:12.5px;font-weight:600;color:#004C3F;animation:paPop .5s cubic-bezier(.2,1.5,.4,1) both}.pa-site-lien svg{flex-shrink:0}.pa-site-lien em{font-style:normal;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.pa-site-page img{display:block;animation:paPop .5s cubic-bezier(.2,1.5,.4,1) both}
.pa-site.nuit{background:#14201C;color:#fff}.pa-site.nuit .pa-site-bar,.pa-site.nuit .pa-site-bar span{background:rgba(255,255,255,.07)}.pa-site.nuit .pa-site-bar i{background:rgba(255,255,255,.22)}.pa-site.nuit .pa-site-page>i{background:rgba(255,255,255,.12)}
@keyframes paIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes paPop{from{opacity:0;transform:scale(.82) translateY(6px)}to{opacity:1;transform:none}}
.pa-seg{display:flex;gap:4px;padding:4px;border-radius:999px;background:rgba(255,255,255,.13)}
.pa-seg button{font:inherit;font-size:12.5px;font-weight:600;padding:7px 16px;border:none;border-radius:999px;background:transparent;color:#fff;cursor:pointer;transition:background .2s,color .2s}
.pa-seg button.on{background:#FFD56B;color:#3A2C00}
.pa-bdg-how{display:flex;flex-direction:column;gap:14px;padding:30px 28px 26px;min-width:0}
.pa-bdg-how h3{padding-right:36px;font-size:24px}.pa-bdg-how .hh-note{margin:0}.pa-bdg-how .hh-actions{margin-top:auto;padding-top:4px}.pa-bdg-how .pa-sub{margin:4px 0 -6px}
.pa-steps{list-style:none;counter-reset:pas;margin:0;padding:0;display:flex;flex-direction:column;gap:12px;min-height:118px;animation:paIn .35s cubic-bezier(.2,.8,.2,1) both}
.pa-steps li{counter-increment:pas;display:flex;gap:11px;align-items:center;font-size:14px;line-height:1.4}
.pa-steps li::before{content:counter(pas);width:28px;height:28px;flex-shrink:0;border-radius:9px;display:flex;align-items:center;justify-content:center;font-size:12.5px;font-weight:700;background:var(--tile-bg);color:var(--accent-text)}
.pa-bdg-bio{min-height:118px;box-sizing:border-box;padding:14px;border-radius:14px;background:var(--tile-bg);font-size:13.5px;line-height:1.5;overflow-wrap:anywhere}.pa-bdg-bio small{display:block;margin-bottom:6px;font-size:12px;color:var(--text-3)}
.hh-modal>.pa-bdg:focus{outline:none}
.pa-bdg-how textarea.hh-area{resize:none}.pa-objet{padding:9px 14px;font-weight:600}
.pa-tel{width:100%;max-width:300px;border-radius:22px;overflow:hidden;background:#EFEAE2;color:#17241F;box-shadow:0 24px 50px -20px rgba(0,0,0,.55)}
.pa-tel-top{display:flex;align-items:center;gap:10px;padding:11px 14px;background:#F7F5F1}.pa-tel-top b,.pa-mail-de b{display:block;font-size:13.5px;font-weight:600}.pa-tel-top small,.pa-mail-de small{font-size:11px;color:#6B7A73}
.pa-tel-top .hh-av,.pa-mail-de .hh-av{width:32px;height:32px;font-size:13px}
.pa-tel-fil{display:flex;flex-direction:column;justify-content:flex-end;min-height:292px;box-sizing:border-box;padding:14px 12px}
.pa-bulle{align-self:flex-end;max-width:94%;padding:5px;border-radius:14px 14px 4px 14px;background:#D9FDD3;box-shadow:0 1px 1px rgba(0,0,0,.1);animation:paPop .45s cubic-bezier(.2,1.4,.4,1) both;transform-origin:100% 100%}
.pa-bulle p,.pa-mail-corps p{margin:0;font-size:12px;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere;max-height:230px;overflow:hidden}.pa-bulle p{padding:6px 7px 5px}.pa-bdg-vue p u,.pa-sign u{color:#00705B;text-decoration-thickness:1px;text-underline-offset:2px}
.pa-carte{display:flex;align-items:center;gap:9px;padding:7px;border-radius:10px;background:rgba(0,51,41,.07)}.pa-carte img{width:44px;height:44px;border-radius:7px;object-fit:cover;flex-shrink:0}.pa-carte .hh-av{border-radius:7px;width:44px;height:44px;flex-shrink:0}
.pa-carte>span:last-child{min-width:0}.pa-carte b{display:block;font-size:12.5px;font-weight:600}.pa-carte small{display:block;font-size:10.5px;line-height:1.4;color:#5C6B64}
.pa-mail{max-width:330px}.pa-mail-corps{min-height:300px;box-sizing:border-box;padding:18px 18px 20px;animation:paIn .35s cubic-bezier(.2,.8,.2,1) both}.pa-mail-corps>i{display:block;height:7px;border-radius:5px;margin-top:9px;background:rgba(0,51,41,.09)}.pa-mail-corps>i:nth-of-type(2){width:88%}.pa-mail-corps>i:nth-of-type(3){width:62%}
.pa-mail-de{display:flex;align-items:center;gap:10px;margin-bottom:12px}.pa-mail-corps p{max-height:260px}
.pa-sign{display:flex;align-items:center;gap:12px;margin-top:34px;animation:paPop .5s cubic-bezier(.2,1.5,.4,1) both}.pa-sign img{padding-right:12px;border-right:3px solid #F2BE3D;box-sizing:content-box;flex-shrink:0}.pa-sign span{min-width:0;font-size:12px;line-height:1.5}.pa-sign b{display:block;font-size:14px}.pa-sign small{display:block;font-size:12px;color:#5C6B64}
.pa-print{display:flex;align-items:center;justify-content:center;width:100%;height:290px}
.pa-print canvas{display:block;max-width:100%;max-height:100%;border-radius:10px;box-shadow:0 24px 50px -20px rgba(0,0,0,.6),0 0 0 1px rgba(255,255,255,.14);opacity:0}.pa-print canvas.ok{animation:paPop .5s cubic-bezier(.2,1.4,.4,1) both}
@media (max-width:760px){.pa-tel-fil{min-height:0;padding:10px}.pa-bulle p,.pa-mail-corps p{-webkit-mask-image:linear-gradient(#000 60%,transparent);mask-image:linear-gradient(#000 60%,transparent)}.pa-bulle p{max-height:86px}.pa-mail-corps{min-height:0;padding:14px}.pa-mail-corps p{max-height:104px}.pa-sign{margin-top:20px}.pa-bdg-how textarea.hh-area{height:128px;font-size:16px}.pa-objet{font-size:16px}.pa-print{height:220px}.hh-modal>.pa-bdg{grid-template-columns:minmax(0,1fr)}.pa-bdg-vue{padding:58px 18px 18px;gap:14px}.pa-site-page{padding:16px}.pa-bdg-how .hh-actions .hh-cta{flex:1 1 100%;justify-content:center}.pa-bdg-how{padding:20px 18px}.pa-bdg-x{background:rgba(255,255,255,.16);color:#fff}.pa-bdg-how h3{padding-right:0}}
@media (prefers-reduced-motion:reduce){.pa-print canvas.ok{opacity:1}.pa-bulle,.pa-mail-corps,.pa-sign,.pa-print canvas.ok,.pa-site-page img,.pa-site-lien,.pa-steps,.hh-modal>.pa-bdg{animation:none}}
`
