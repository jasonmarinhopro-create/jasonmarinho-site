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
.mn-tete{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}.mn-tete button{flex-shrink:0;min-height:44px;margin:-8px -8px 0 0;padding:0 12px;border:none;border-radius:99px;background:var(--tile-bg);color:var(--text);font:inherit;font-size:14px;font-weight:600;cursor:pointer}
.mn-feuille p{margin:0;font-size:14.5px;line-height:1.5;color:var(--text-2)}
@keyframes mnVoile{from{opacity:0}}@keyframes mnUp{from{opacity:0;transform:translateY(40px)}}
@media (max-width:860px){.mn-feuille .mn-acts .mn-b{flex:1 1 auto;min-height:50px;font-size:15px}}
@media (max-width:620px){.mn-voile{align-items:flex-end;padding:0}.mn-feuille{width:100%;max-height:92vh;border-radius:26px 26px 0 0;padding:22px 20px calc(22px + env(safe-area-inset-bottom,0px))}.mn-f{grid-template-columns:minmax(0,1fr)}}
@media (prefers-reduced-motion:reduce){.mn-voile,.mn-feuille{animation:none}.mn-b,.mn-b:hover{transition:none;transform:none}}
`
