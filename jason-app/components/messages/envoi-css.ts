// Un seul bouton d'envoi, le reste derrière « … » (24/12/2026, Jason :
// « trop de boutons »). Partagé par Mes messages et la fiche voyageur.
export const ENVOI_CSS = `
.me-one{display:flex;gap:8px;align-items:center;position:relative;max-width:420px}
.me-one>.jc-cta{flex:1;min-height:50px;font-size:15px;white-space:normal;text-align:center}
.me-mo{width:50px;height:50px;border-radius:50%;border:none;background:var(--tile-bg);color:var(--text);display:grid;place-items:center;flex:none;cursor:pointer}.me-mo:hover{background:var(--accent-bg);color:var(--accent-text)}
.jf-pz .me-mo,.me-pa .me-mo{background:var(--panel-bg)}
.me-pop{position:absolute;right:0;bottom:calc(100% + 8px);z-index:30;width:270px;max-width:100%;max-height:340px;overflow-y:auto;background:var(--panel-bg);border:1px solid var(--panel-border);border-radius:18px;padding:7px;box-shadow:0 24px 50px -18px rgba(0,30,20,.5)}
.me-pop button{display:flex;gap:11px;align-items:center;width:100%;min-height:44px;padding:9px 12px;border:none;border-radius:12px;background:transparent;color:var(--text);font-size:14.5px;line-height:1.3;text-align:left;cursor:pointer}.me-pop button:hover{background:var(--accent-bg)}.me-pop svg{color:var(--accent-text);flex:none}.me-pop .del,.me-pop .del svg{color:var(--danger)}
`
