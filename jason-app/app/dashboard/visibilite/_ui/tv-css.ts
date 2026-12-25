// Trouver des voyageurs (25/12/2026, maquette validée par Jason). Classes `tv-`,
// en plus de MF_CSS et FORM_CSS apportés par <MfPage>.
export const TV_CSS = `
.mf .tv-hero{justify-content:space-between}.mf .tv-hero h1{color:#fff}.mf .tv-hero h1 em{color:#FFD56B;font-style:italic}.mf .tv-hero p{max-width:50ch;margin-top:10px}
.tv-lab{font-size:13.5px;color:var(--text-3);margin-bottom:-8px!important}.tv-hero .tv-lab{color:rgba(255,255,255,.72);margin-bottom:6px!important}
.tv-act{display:flex;flex-wrap:wrap;align-items:center;gap:8px 20px}
.mf .tv-t{display:inline-flex;align-items:center;gap:7px;min-height:44px;padding:0;border:0;background:none;color:var(--text-2);font-size:14.5px;text-align:left;text-decoration:underline;text-underline-offset:3px;align-self:flex-start}.mf .tv-hero .tv-t{color:rgba(255,255,255,.85)}.mf .tv-t:hover{color:var(--accent-text)}.mf .tv-hero .tv-t:hover{color:#fff}
.tv-cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;max-width:640px}.tv-cal span{font-size:12px;text-align:center;color:rgba(255,255,255,.62)}
.mf .tv-cal button{height:38px;padding:0;border:0;border-radius:9px;background:rgba(255,255,255,.07);color:rgba(255,255,255,.5);font-size:13.5px;transition:background .15s}.mf .tv-cal button:disabled{opacity:1;cursor:default}.mf .tv-cal .lib{background:rgba(255,255,255,.17);color:#fff}.mf .tv-cal .lib:hover{background:rgba(255,255,255,.28)}.mf .tv-cal .sel,.mf .tv-cal .sel:hover{background:#FFD56B;color:#3A2C00;font-weight:600}.mf .tv-cal .pas{opacity:.45}
.mf .tv-leg{display:block;margin-top:10px}
.tv-r .mf-x b{display:block;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tv-r.li .mf-x b{white-space:normal}.tv-r.now .mf-ic{background:#FFD56B;color:#3A2C00}.tv-r.ok .mf-x b{color:var(--text-3);text-decoration:line-through}.tv-r.ok .mf-ic{background:var(--mf-btn);color:#FFD56B}
.tv-l{display:flex;flex-direction:column}
.tv-ch{display:grid;gap:8px;margin-top:18px}.mf .tv-ch>:is(button,a){display:flex;gap:13px;align-items:center;width:100%;min-height:62px;padding:12px 16px;border:0;border-radius:15px;background:rgba(255,255,255,.1);color:#fff;font-size:15px;line-height:1.35;text-align:left;transition:background .15s}.mf .tv-ch>:is(button,a):hover{background:rgba(255,255,255,.18)}.tv-ch svg{color:#FFD56B}.tv-ch small{display:block}
.tv-champ{display:flex;align-items:center;gap:10px;padding:4px 6px 4px 15px;border-radius:15px;background:var(--tile-bg);transition:background .15s}.tv-champ:focus-within{background:var(--accent-bg)}.tv-champ svg{color:var(--accent-text)}.mf .tv-champ input{flex:1;height:46px;padding:0;border:0;outline:0;box-shadow:none;background:none;color:var(--text);font-size:16px}.mf .tv-champ input::placeholder{color:var(--text-3)}
.tv-hero .tv-champ,.tv-hero .tv-champ:focus-within{background:rgba(255,255,255,.14);margin-top:12px}.mf .tv-hero .tv-champ input{color:#fff}.mf .tv-hero .tv-champ input::placeholder{color:rgba(255,255,255,.65)}.tv-hero .tv-champ svg{color:#FFD56B}.tv-hero .mf-err{color:#FFD9C9;margin-top:8px}
.tv-msg{white-space:pre-wrap;overflow-wrap:anywhere;background:var(--tile-bg);border-radius:16px;padding:18px;line-height:1.6;color:var(--text)}.tv-msg mark{background:#FFD56B;color:#3A2C00;border-radius:5px;padding:0 4px;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.mf .tv-txt{display:block;width:100%;min-height:270px;margin:0;padding:17px;border:0;outline:0;box-shadow:none;border-radius:17px;background:var(--tile-bg);color:var(--text);font:400 16px/1.55 var(--font-outfit),sans-serif;resize:vertical;transition:background .15s}.mf .tv-txt:focus{background:var(--accent-bg)}
.tv-b{display:grid;grid-template-columns:minmax(96px,150px) minmax(0,1fr) 26px;gap:12px;align-items:center;font-size:14.5px}.tv-b u{display:block;height:12px;border-radius:99px;background:var(--tile-bg);overflow:hidden}.tv-b i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#2E7A66,#004C3F)}.tv-b b{font:400 19px var(--font-fraunces),serif;text-align:right}[data-theme="dark"] .tv-b i,[data-theme="amoled"] .tv-b i{background:#F5CB62}
.tv-q{background:rgba(255,213,107,.26);border-radius:17px;padding:16px 17px;display:grid;gap:12px}[data-theme="dark"] .tv-q,[data-theme="amoled"] .tv-q{background:rgba(227,206,154,.13)}.tv-q .fm-p>button{background:var(--panel-bg)}
.tv-hero .fm-p>button{background:rgba(255,255,255,.13);color:#fff}.tv-hero .fm-p>button:not(.on):hover{background:rgba(255,255,255,.22)}.tv-hero .fm-p>button.on{background:#FFD56B;color:#3A2C00;font-weight:600}
.mf .tv-src a,.mf .tv-src button{color:inherit;text-decoration:underline;text-underline-offset:2px}.mf .tv-w{display:grid;gap:14px}.mf .tv-w .mf-cta{flex:1;min-height:50px}
.tv-plus{display:none}.tv-pt{position:relative}
.mf .tv-g .mf-c>.mf-lk:last-child{margin-top:0}
.tv-large{grid-column:1/-1}
@media (max-width:1100px){.tv-g{grid-template-columns:minmax(0,1fr)}}
@media (max-width:700px){.mf .tv-hero h1{font-size:33px}.mf .tv-hero .mf-cta.y{width:100%;min-height:50px}.tv-act{gap:4px 20px}.mf .tv-w .mf-cta{flex:1 1 100%}
.tv-pli .tv-plus{display:grid;place-items:center;position:absolute;right:-8px;top:50%;width:44px;height:44px;margin-top:-22px;border:0;background:none;color:var(--accent-text)}.tv-pli .tv-plus::after{content:"";position:absolute;inset:0 0 0 -60vw}.tv-pli .tv-pt{padding-right:40px}.tv-pli:not(.ouv)>:not(.tv-lab):not(.tv-pt){display:none}}
`
