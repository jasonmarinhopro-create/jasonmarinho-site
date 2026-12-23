// Boutons, champs et fenêtre (feuille qui monte du bas sur téléphone) des pages
// pros : Mes ménages et Mes clients (23/12/2026). Injecté par InlineStyle.
export const FEUILLE_CSS = `
.mn-b{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 18px;border:none;border-radius:999px;font-size:14px;font-weight:600;cursor:pointer;text-decoration:none;white-space:nowrap;box-sizing:border-box;transition:filter .2s,transform .2s;font-family:inherit}
.mn-b:hover{filter:brightness(1.05);transform:translateY(-1px)}.mn-b:disabled{opacity:.6;cursor:default;transform:none}
.mn-b.y{background:#FFD56B;color:#2E2300}.mn-b.g{background:#004C3F;color:#fff}.mn-b.l{background:var(--accent-bg);color:var(--accent-text)}.mn-b.v{background:rgba(255,255,255,.14);color:#fff}
.mn-b svg{flex-shrink:0}
.mn-acts{display:flex;gap:8px;flex-wrap:wrap}
.mn-lien{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0;border:none;background:none;color:var(--text-3);font-size:13.5px;text-decoration:underline;text-underline-offset:3px;cursor:pointer}.mn-lien:hover{color:var(--text)}
.mn-err{margin:0;padding:12px 14px;border-radius:14px;background:var(--danger-bg);color:var(--danger-text);font-size:14px;line-height:1.45}
.mn-bulle{margin:14px 0 16px;white-space:pre-line;overflow-wrap:anywhere;padding:16px 18px;border-radius:4px 18px 18px 18px;background:#DDF3E1;color:#0B2B1E;font-size:15px;line-height:1.55}
[data-theme="amoled"] .mn-bulle,:root:not([data-theme="light"]) .mn-bulle{background:#12382B;color:#E8F4EC}
.mn-f{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.mn-f .w{grid-column:1/-1}
.mn-f label,.mn-f .lb{display:grid;gap:5px;font-size:13.5px;font-weight:600;color:var(--text-2);min-width:0}
.mn-in{width:100%;box-sizing:border-box;min-height:48px;padding:11px 15px;border-radius:14px;border:1px solid var(--border);background:var(--bg);color:var(--text);font:inherit;font-weight:400;font-size:16px}.mn-in:focus{outline:2px solid var(--accent-text);outline-offset:1px}
.mn-sw{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:48px;padding:8px 14px;border:none;border-radius:14px;background:var(--tile-bg);color:var(--text);font-size:14.5px;text-align:left;cursor:pointer}
.mn-sw i{width:44px;height:26px;border-radius:99px;background:var(--border);position:relative;flex-shrink:0;transition:background .2s}.mn-sw i::after{content:"";position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:left .2s}.mn-sw[aria-checked="true"] i{background:#004C3F}.mn-sw[aria-checked="true"] i::after{left:21px;background:#FFD56B}
.mn-voile{position:fixed;inset:0;z-index:200;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(0,26,17,.5);animation:mnVoile .2s}
.mn-feuille{width:min(520px,100%);max-height:100%;overflow-y:auto;box-sizing:border-box;padding:24px;border-radius:24px;background:var(--floating-surface,var(--panel-bg));color:var(--text);display:grid;gap:16px;box-shadow:0 30px 70px -20px rgba(0,26,17,.5);animation:mnUp .3s cubic-bezier(.2,.8,.2,1);font-family:var(--font-outfit),sans-serif}.mn-feuille:focus{outline:none}
.mn-feuille h3{margin:0;font-family:var(--font-fraunces),serif;font-weight:400;font-size:24px;line-height:1.2;overflow-wrap:anywhere}
.mn-tete{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}.mn-tete button{flex-shrink:0;width:44px;height:44px;margin:-6px -6px 0 0;padding:0;display:grid;place-items:center;border:none;border-radius:50%;background:var(--tile-bg);color:var(--text);cursor:pointer}
.mn-feuille p{margin:0;font-size:14.5px;line-height:1.5;color:var(--text-2)}
.mn-r{width:48px;height:48px;flex-shrink:0;box-sizing:border-box;padding:0;display:inline-grid;place-items:center;border:none;border-radius:50%;background:var(--accent-bg);color:var(--accent-text);cursor:pointer;text-decoration:none;transition:background .2s,color .2s,transform .2s}.mn-r:hover{background:#004C3F;color:#FFD56B;transform:translateY(-1px)}.mn-r.v{background:rgba(255,255,255,.14);color:#fff}.mn-r.v:hover{background:rgba(255,255,255,.26)}.mn-r.p{background:none;color:var(--text-3)}.mn-r.p:hover{background:var(--tile-bg);color:var(--text)}.mn-r:disabled{opacity:.5;cursor:default}
/* Icônes rondes avec leur mot dessous (feuille de partage) */
.mn-ronds{display:flex;justify-content:space-evenly;gap:6px}.mn-ronds>*{flex:1;max-width:104px;min-width:0;display:grid;justify-items:center;gap:7px;padding:0;border:none;background:none;color:var(--text-2);font:inherit;font-size:13.5px;text-decoration:none;cursor:pointer}
.mn-ronds i{width:56px;height:56px;display:grid;place-items:center;border-radius:50%;background:var(--accent-bg);color:var(--accent-text);transition:transform .2s cubic-bezier(.2,.8,.2,1)}.mn-ronds>:hover i{transform:translateY(-3px)}.mn-ronds .un i{background:#004C3F;color:#FFD56B}
/* Message prêt, montré comme une conversation */
.mn-conv{padding:16px;border-radius:20px;background:radial-gradient(120% 90% at 100% 0,color-mix(in srgb,#FFD56B 26%,transparent),transparent 60%),var(--tile-bg)}
.mn-conv textarea{display:block;width:100%;box-sizing:border-box;margin:0;padding:16px 18px;border:none;outline:none;resize:none;overflow:hidden;border-radius:20px 20px 5px 20px;background:#DDF3E1;color:#0B2B1E;font:inherit;font-size:16px;line-height:1.5;box-shadow:0 14px 26px -20px rgba(0,40,28,.55)}.mn-conv textarea:focus{box-shadow:0 0 0 2px #2E7A66}
.mn-conv small{display:flex;align-items:center;justify-content:flex-end;gap:6px;margin-top:9px;font-size:13px;color:var(--text-2)}
[data-theme="amoled"] .mn-conv textarea,:root:not([data-theme="light"]) .mn-conv textarea{background:#12382B;color:#E8F4EC}
/* Menu « Plus » et champs groupés : une ligne, une icône */
.mn-men{list-style:none;margin:0;padding:0;border-radius:18px;background:var(--tile-bg);overflow:hidden}.mn-men li+li{border-top:1px solid var(--line-soft)}
.mn-men li>button,.mn-men li>a,.mn-men li>label,.mn-men li>.l{display:flex;align-items:center;gap:14px;width:100%;box-sizing:border-box;min-height:54px;padding:6px 16px;border:none;background:none;color:var(--text);font:inherit;font-size:16px;text-align:left;text-decoration:none;cursor:pointer}.mn-men li>button:hover,.mn-men li>a:hover{background:var(--accent-bg)}
.mn-men svg{flex-shrink:0;color:var(--accent-text)}.mn-men .x,.mn-men .x svg{color:var(--danger-text)}
.mn-men input{flex:1;min-width:0;min-height:42px;padding:0;border:none;outline:none;background:none;font:inherit;font-size:16px;color:var(--text)}.mn-men input::placeholder{color:var(--text-3);opacity:1}.mn-men label:focus-within{box-shadow:inset 0 0 0 2px var(--accent-text);border-radius:18px}
.mn-men .l>span{flex:1}.mn-men .mn-sw{padding:6px 16px;min-height:54px;border-radius:0;font-size:16px;background:none}.mn-men .mn-sw span{flex:1}
.mn-lab{margin:0 0 -8px;font-size:13.5px;font-weight:600;color:var(--text-2)}
.mn-choix{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.mn-choix button{display:grid;justify-items:center;align-content:center;gap:1px;min-height:62px;padding:4px;border:none;border-radius:16px;background:var(--tile-bg);color:var(--text);font:inherit;font-size:13px;cursor:pointer}.mn-choix button b{font-family:var(--font-fraunces),serif;font-weight:400;font-size:21px;line-height:1.15}.mn-choix button:hover{background:var(--accent-bg)}.mn-choix button.on{background:#004C3F;color:#fff}.mn-choix button.on b,.mn-choix button.on svg{color:#FFD56B}
.mn-choix.deux{grid-template-columns:repeat(2,minmax(0,1fr))}.mn-choix.deux button{min-height:48px;font-size:15px}
.mn-b.gd{width:100%;min-height:54px;font-size:16px}
@keyframes mnVoile{from{opacity:0}}@keyframes mnUp{from{opacity:0;transform:translateY(40px)}}
@media (max-width:860px){.mn-feuille .mn-acts .mn-b{flex:1 1 auto;min-height:50px;font-size:15px}}
@media (max-width:620px){.mn-voile{align-items:flex-end;padding:0}.mn-feuille{width:100%;max-height:92vh;border-radius:26px 26px 0 0;padding:22px 20px calc(22px + env(safe-area-inset-bottom,0px))}.mn-f{grid-template-columns:minmax(0,1fr)}}
@media (prefers-reduced-motion:reduce){.mn-voile,.mn-feuille{animation:none}.mn-b,.mn-b:hover{transition:none;transform:none}}
`
