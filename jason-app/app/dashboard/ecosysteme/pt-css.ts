// Ce que la page Partenaires ajoute aux styles « mf- »
export const PT_CSS = `
.pt-nd{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.pt-nd button{display:flex;align-items:center;gap:12px;min-height:64px;padding:12px 16px;border:0;border-radius:14px;background:rgba(0,38,31,.5);color:#fff;font-size:15px;line-height:1.25;text-align:left;transition:background .2s}
.pt-nd svg{color:#FFD56B}.pt-nd button:hover{background:rgba(0,38,31,.85)}
.mf .pt-nd [aria-pressed=true]{background:#FFD56B;color:#3A2C00;font-weight:600}.pt-nd [aria-pressed=true] svg{color:#3A2C00}
.mf .mf-hero h1 em{color:#FFD56B}.mf-hero h1+p{margin-top:10px}
.pt-57{display:grid;gap:10px;grid-template-columns:minmax(0,5fr) minmax(0,7fr)}
.pt-ch{display:flex;flex-direction:column;gap:6px}
.pt-ch button{display:flex;align-items:center;gap:12px;min-height:54px;padding:12px 16px;border:0;border-radius:14px;background:var(--tile-bg);color:var(--text);font-size:15px;line-height:1.3;text-align:left}
.pt-ch span{flex:1}.pt-ch svg{color:var(--text-3)}.pt-ch button:hover{color:var(--accent-text)}
.mf .pt-ch [aria-pressed=true]{background:var(--mf-btn);color:#fff;font-weight:600}.pt-ch [aria-pressed=true] svg{color:#FFD56B}
.pt-as{display:flex;gap:10px;font-size:14px;line-height:1.5;color:var(--text-2)}.pt-as svg{color:var(--accent-text);margin-top:1px}.mf .pt-as a{color:var(--accent-text);font-weight:600;text-decoration:underline}
.pt-in{display:flex;flex-direction:column;flex:1;gap:10px}
.pt-nm{display:flex;align-items:center;gap:14px}.pt-nm h3{font:300 36px/1.05 var(--font-fraunces),serif;letter-spacing:-.02em}
.pt-mo{width:48px;height:48px;flex:none;border-radius:13px;display:grid;place-items:center;color:#fff;font-weight:700;font-size:19px}.pt-mo.p{width:40px;height:40px;font-size:16px}
.pt-of{display:inline-block;margin-top:6px;padding:4px 12px;border-radius:999px;background:var(--mf-ambbg);color:var(--mf-amb);font-size:13px;font-weight:600}
.pt-po{font-size:16.5px;line-height:1.5;max-width:58ch;margin-top:6px!important}.pt-in .mf-p{font-size:14.5px;max-width:62ch}
.pt-ac{display:flex;flex-wrap:wrap;align-items:center;gap:10px 18px;margin-top:auto;padding-top:12px}.mf .pt-ac .mf-lk{align-self:center;min-height:44px}
.pt-cd{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 14px;border:0;border-radius:11px;background:var(--tile-bg);color:var(--accent-text);font-weight:600;font-size:14px;white-space:nowrap}.pt-cd:hover{background:var(--accent-bg)}
.pt-cp{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0 28px}.mf .pt-cp .mf-li{padding:12px 0;border-top:1px solid var(--line-soft)}
@media(max-width:1100px){.pt-nd{grid-template-columns:repeat(3,minmax(0,1fr))}.pt-cp{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:860px){.pt-57{grid-template-columns:minmax(0,1fr)}}
@media(max-width:700px){.pt-nd{grid-template-columns:repeat(2,minmax(0,1fr))}.pt-nd button{min-height:58px;padding:10px 12px;gap:10px;font-size:14px}.pt-cp{grid-template-columns:minmax(0,1fr)}.pt-nm h3{font-size:31px}.pt-ac .mf-cta{width:100%}}
@media(prefers-reduced-motion:no-preference){.pt-in{animation:ptIn .4s both}@keyframes ptIn{from{opacity:0;transform:translateY(8px)}}}
`
