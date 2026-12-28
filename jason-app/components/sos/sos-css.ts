// Styles de SOS Hôte (fenêtre et page). CSS constant, injecté par InlineStyle.
export const SOS_CSS = `
.so-g{display:grid;gap:10px;grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}
.so-w{grid-column:1 / -1}
.so-c{background:var(--panel-bg);border:1px solid var(--panel-border);border-radius:20px;padding:20px;min-width:0;color:var(--text);box-shadow:0 1px 2px rgba(0,0,0,.04)}
.so-lab{font-family:var(--font-outfit),sans-serif;letter-spacing:0;font-size:12.5px;font-weight:500;color:var(--text-3);margin:0}
.so-h{color:#fff;border:none;border-radius:20px;padding:26px;min-width:0;position:relative;overflow:hidden;
 background:radial-gradient(120% 90% at 100% 0%,rgba(255,213,107,.26),transparent 55%),linear-gradient(155deg,#0A5A4A 0%,#004C3F 45%,#00261F 100%)}
.so-h h1,.so-h h2{font-family:var(--font-fraunces),serif;font-weight:300;font-size:34px;line-height:1.1;letter-spacing:-.02em;margin:0;color:#fff;overflow-wrap:anywhere}
.so-h em{font-style:italic;color:#FFD56B}
.so-h p{margin:10px 0 0;font-size:15px;line-height:1.5;color:rgba(255,255,255,.82);max-width:620px}
.so-f{display:flex;gap:8px;margin-top:18px;max-width:620px}
.so-f input{flex:1;min-width:0;height:48px;padding:0 16px;font:inherit;font-size:16px;border-radius:999px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.1);color:#fff}
.so-f input::placeholder{color:rgba(255,255,255,.62)}
.so-b{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:48px;padding:0 20px;font:inherit;font-size:14.5px;font-weight:600;border:0;border-radius:999px;cursor:pointer;text-decoration:none;white-space:nowrap;background:rgba(255,255,255,.12);color:#fff;transition:background .2s}
.so-b:hover{background:rgba(255,255,255,.2)}
.so-b.y{background:#FFD56B;color:#3A2C00}.so-b.y:hover{background:#FFDF8E}
.so-b:disabled{opacity:.65;cursor:default}
.so-h a:focus-visible,.so-h button:focus-visible,.so-h input:focus-visible,.so-h textarea:focus-visible{outline:2px solid #FFD56B;outline-offset:2px}
.so-c a:focus-visible,.so-c button:focus-visible,.so-c summary:focus-visible{outline:2px solid var(--accent-text);outline-offset:2px}
.so-res{margin-top:14px;padding:14px 16px;border-radius:14px;background:rgba(255,255,255,.1);font-size:14px;line-height:1.5;max-width:620px}
.so-res b{display:block;font-weight:600}.so-res a{color:#FFD56B;font-weight:600}
.so-ln{display:flex;flex-wrap:wrap;gap:6px 18px;margin-top:14px;font-size:13.5px}
.so-ln a{color:rgba(255,255,255,.85);text-underline-offset:3px}
.so-r{display:flex;align-items:center;gap:12px;width:100%;min-height:56px;padding:9px 0;border:0;border-top:1px solid var(--line-soft);background:none;font:inherit;font-size:14.5px;line-height:1.3;text-align:left;text-decoration:none;color:var(--text);cursor:pointer}
.so-l{margin-top:6px}.so-l .so-r:first-child{border-top:none}
.so-r:hover{color:var(--accent-text)}
.so-ic{width:36px;height:36px;border-radius:11px;flex-shrink:0;display:flex;align-items:center;justify-content:center;background:var(--tile-bg);color:var(--accent-text)}
.so-tx{flex:1;min-width:0}.so-tx small{display:block;font-size:12.5px;color:var(--text-3);margin-top:1px}
.so-go{flex-shrink:0;color:var(--text-3)}
.so-u{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;margin-top:12px}
.so-u a{display:flex;flex-direction:column;align-items:center;gap:2px;padding:12px 4px;border-radius:14px;background:var(--tile-bg);color:var(--text-2);text-decoration:none;font-size:12.5px;text-align:center}
.so-u b{font-family:var(--font-fraunces),serif;font-weight:400;font-size:24px;line-height:1.1;color:var(--text)}
.so-u a:hover b{color:var(--accent-text)}
.so-n{font-size:12.5px;line-height:1.5;color:var(--text-3);margin:10px 0 0}.so-n a{color:var(--accent-text)}
.so-back{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:0;border:0;background:none;font:inherit;font-size:14px;color:var(--text-2);cursor:pointer;text-decoration:none}
.so-dots{display:flex;gap:6px;max-width:320px}.so-dots i{flex:1;height:6px;border-radius:9px;background:rgba(255,255,255,.18)}.so-dots i.o{background:#FFD56B}
.so-k{font-size:12.5px;color:rgba(255,255,255,.7);margin:10px 0 18px !important}
.so-m{display:block;width:100%;max-width:720px;box-sizing:border-box;margin-top:16px;padding:14px 16px;border-radius:14px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.1);color:#fff;font:inherit;font-size:16px;line-height:1.5;resize:vertical;field-sizing:content}
.so-a{display:flex;flex-wrap:wrap;gap:8px;margin-top:20px}
.so-chips{display:flex;flex-wrap:wrap;gap:6px}
.so-chip{min-height:36px;padding:0 14px;border:0;border-radius:999px;font:inherit;font-size:13px;background:var(--panel-bg);box-shadow:inset 0 0 0 1px var(--panel-border);color:var(--text-2);cursor:pointer}
.so-chip[aria-pressed=true]{background:#004C3F;box-shadow:none;color:#fff;font-weight:600}
:root:not([data-theme=light]) .so-chip[aria-pressed=true]{background:#FFD56B;color:#3A2C00}
.so-d{border-top:1px solid var(--line-soft)}.so-d:first-child{border-top:none}
.so-d summary{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:48px;font-size:14.5px;font-weight:600;cursor:pointer;list-style:none}
.so-d summary::-webkit-details-marker{display:none}
.so-d summary svg{flex-shrink:0;transition:transform .2s;color:var(--text-3)}.so-d[open] summary svg{transform:rotate(180deg)}
.so-d ul{margin:0;padding:0 0 14px 18px;font-size:14px;line-height:1.55;color:var(--text-2)}.so-d li{margin-top:4px}
ul.so-no{margin:8px 0 0;padding:0 0 0 18px;font-size:14px;line-height:1.55;color:var(--text-2)}.so-no li{margin-top:4px}
.so-t{white-space:pre-wrap;overflow-wrap:anywhere;padding:14px;border-radius:14px;background:var(--tile-bg);font-size:14px;line-height:1.55;max-height:300px;overflow-y:auto}
.so-t2{display:inline-flex;align-items:center;gap:6px;min-height:40px;margin:10px 0 14px;padding:0 16px;border:0;border-radius:999px;font:inherit;font-size:13.5px;font-weight:600;background:var(--tile-bg);color:var(--accent-text);cursor:pointer}
.so-o{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:16px;animation:soIn .18s ease}
.so-p{background:var(--bg);border-radius:26px;width:100%;max-width:880px;max-height:calc(100dvh - 32px);overflow-y:auto;overscroll-behavior:contain;padding:14px;outline:none}
.so-top{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 4px 10px 8px;font-size:15px;font-weight:600;color:var(--text)}
.so-x{width:44px;height:44px;border-radius:50%;border:0;background:var(--panel-bg);color:var(--text);display:flex;align-items:center;justify-content:center;cursor:pointer}
@keyframes soIn{from{opacity:0}to{opacity:1}}
@media (max-width:720px){
 .so-g{grid-template-columns:minmax(0,1fr)}
 .so-o{padding:0}.so-p{max-height:none;height:100dvh;border-radius:0;padding:10px 12px calc(20px + env(safe-area-inset-bottom));padding-top:max(10px,env(safe-area-inset-top))}
 .so-h{padding:22px 20px}.so-h h1,.so-h h2{font-size:28px}
 .so-a .so-b{flex:1 1 auto}
}
@media (prefers-reduced-motion:reduce){.so-o{animation:none}}
`
