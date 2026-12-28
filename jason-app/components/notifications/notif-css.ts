// Lignes « À faire » (cloche, page Notifications, accueil). CSS constant.
export const NT_CSS = `
.nt-l{display:flex;flex-direction:column}
.nt-w{border-top:1px solid var(--line-soft)}
.nt-w:first-child{border-top:none}
.nt-r{display:flex;align-items:center;gap:12px;padding:11px 0;font-size:14px;line-height:1.35;color:var(--text);text-decoration:none;min-width:0}
.nt-ic{width:34px;height:34px;border-radius:10px;flex-shrink:0;display:flex;align-items:center;justify-content:center;background:var(--tile-bg);color:var(--accent-text)}
.nt-ic.y{background:rgba(255,213,107,.35);color:#7A5A00}
:root:not([data-theme=light]) .nt-ic.y{background:rgba(255,213,107,.16);color:#FFD56B}
.nt-ic.x{background:var(--danger-bg);color:var(--danger)}
.nt-ic.ok{background:var(--accent-text);color:var(--panel-bg)}
.nt-tx{flex:1;min-width:0;font:inherit;text-align:left;border:0;background:none;padding:0;color:var(--text);text-decoration:none;overflow-wrap:anywhere}
button.nt-tx,a.nt-tx{cursor:pointer}
button.nt-tx:hover,a.nt-tx:hover,a.nt-r:hover .nt-tx{color:var(--accent-text)}
.nt-tx small{display:block;font-size:12.5px;color:var(--text-3);margin-top:1px}
.nt-tx small.err{color:var(--danger)}
.nt-b{flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:36px;padding:0 14px;font:inherit;font-size:13px;font-weight:600;border:0;border-radius:999px;cursor:pointer;text-decoration:none;white-space:nowrap;color:var(--accent-text);background:var(--tile-bg);transition:background .2s,color .2s}
.nt-b:hover,a.nt-r:hover .nt-b{background:var(--accent-text);color:var(--panel-bg)}
.nt-b.v{background:#004C3F;color:#fff}.nt-b.v:hover{background:#0A5A4A;color:#fff}
:root:not([data-theme=light]) .nt-b.v{background:#FFD56B;color:#3A2C00}
.nt-b:disabled{opacity:.6;cursor:default}
.nt-r :focus-visible,.nt-d :focus-visible,a.nt-r:focus-visible{outline:2px solid var(--accent-text);outline-offset:2px}
.nt-d{padding:0 0 14px 46px;font-size:13.5px;line-height:1.5;color:var(--text-2)}
.nt-d p{margin:0}
.nt-msg{white-space:pre-wrap;overflow-wrap:anywhere;padding:12px 14px;border-radius:14px;background:var(--tile-bg);color:var(--text);max-height:260px;overflow-y:auto}
.nt-src{font-size:12.5px;color:var(--text-3);margin-top:8px !important}
.nt-acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
.nt-dest{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid var(--line-soft);color:var(--text)}
.nt-dest:first-child{border-top:none;padding-top:0}
.nt-when{flex-shrink:0;font-size:12px;color:var(--text-3);white-space:nowrap}
.nt-dot{width:7px;height:7px;border-radius:50%;background:#FFD56B;flex-shrink:0;box-shadow:0 0 0 1px rgba(122,90,0,.35)}
.nt-zero{display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px;padding:26px 16px;color:var(--text-2);font-size:13.5px;line-height:1.5}
.nt-zero b{font-family:var(--font-fraunces),serif;font-weight:400;font-size:20px;color:var(--text)}
.nt-hero .nt-d{padding:0;color:rgba(255,255,255,.85);margin-top:16px}
.nt-hero .nt-msg{background:rgba(255,255,255,.1);color:#fff}
.nt-hero .nt-src{color:rgba(255,255,255,.65)}
.nt-hero .nt-dest{border-color:rgba(255,255,255,.14);color:#fff}
.nt-hero .nt-b{min-height:42px;padding:0 18px;font-size:14px;background:rgba(255,255,255,.12);color:#fff}
.nt-hero .nt-b:hover{background:rgba(255,255,255,.2);color:#fff}
.nt-hero .nt-b.v{background:#FFD56B;color:#3A2C00}.nt-hero .nt-b.v:hover{background:#FFDF8E;color:#3A2C00}
.nt-hero .nt-when{color:rgba(255,255,255,.65)}
.nt-sw{position:relative;width:46px;height:28px;flex-shrink:0;border:0;border-radius:999px;background:var(--border-2);cursor:pointer;transition:background .2s}
.nt-sw::after{content:"";position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3);transition:transform .2s}
.nt-sw[aria-checked=true]{background:#004C3F}:root:not([data-theme=light]) .nt-sw[aria-checked=true]{background:#2E9A7B}
.nt-sw[aria-checked=true]::after{transform:translateX(18px)}
.nt-g{display:grid;gap:10px;grid-template-columns:repeat(2,minmax(0,1fr));align-items:stretch}
.nt-g .w{grid-column:1/-1}
@media (max-width:900px){.nt-g{grid-template-columns:minmax(0,1fr)}}
@media (max-width:640px){.nt-d{padding-left:0}.nt-b{min-height:40px}}
@media (prefers-reduced-motion:reduce){.nt-sw,.nt-sw::after,.nt-b{transition:none}}
`

/** Cadre de la cloche */
export const NP_CSS = `
@keyframes notifIn{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
.np{position:fixed;top:calc(var(--header-h,60px) + 8px);right:16px;width:min(440px,calc(100vw - 32px));max-height:min(680px,calc(100vh - var(--header-h,60px) - 24px));background:var(--panel-bg);border:1px solid var(--panel-border);border-radius:22px;box-shadow:0 18px 48px rgba(0,25,18,.18);z-index:160;display:flex;flex-direction:column;overflow:hidden;animation:notifIn .18s cubic-bezier(.16,1,.3,1)}
.np-h{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:16px 16px 6px 20px}
.np-h b{font-family:var(--font-fraunces),serif;font-weight:400;font-size:21px;color:var(--text)}
.np-x{width:34px;height:34px;border-radius:50%;border:0;background:var(--tile-bg);color:var(--text-2);display:flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0}
.np-b{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:0 20px 8px}
.np-q{margin-top:8px;padding-top:14px;border-top:1px solid var(--line-soft)}
.np-lab{font-size:13px;color:var(--text-3);margin-bottom:2px}
.np-f{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:12px 20px;border-top:1px solid var(--line-soft);font-size:13.5px;font-weight:600}
.np-f a{display:inline-flex;align-items:center;gap:6px;color:var(--accent-text);text-decoration:none;min-height:28px}
.np-p{display:flex;gap:10px;align-items:center;margin:6px 0 4px;padding:10px 12px;border-radius:14px;background:var(--tile-bg);font-size:13px;line-height:1.4;color:var(--text-2)}
.np-p a{color:var(--accent-text);font-weight:600}
.np-sk{height:44px;border-radius:12px;background:var(--tile-bg);margin-top:10px}
@media (max-width:640px){.np{top:calc(var(--header-h,60px) + 6px);left:16px;width:auto;max-height:calc(100dvh - var(--header-h,60px) - 6px - var(--jm-tabbar-h,0px) - 12px)}}
@media (prefers-reduced-motion:reduce){.np{animation:none}}
`
