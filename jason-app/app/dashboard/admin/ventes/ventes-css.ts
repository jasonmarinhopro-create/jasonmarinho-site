// Styles propres à Ventes, en plus de HH_CSS et CARTES_CSS. CSS constant.
export const VENTES_CSS = `
.ve-ba{height:12px;border-radius:9px;background:rgba(255,255,255,.18);overflow:hidden;margin-top:18px;max-width:470px}.ve-ba i{display:block;height:100%;background:#FFD56B;border-radius:9px}
.ac .ve-un{margin:0 0 8px;font-size:13.5px;color:rgba(255,255,255,.85)}
.ve-ca>*{min-height:0;padding:9px 0}.ve-ca>div>span:first-letter{text-transform:uppercase}
.ac-ca>.z{border-top:2px solid var(--accent-text)}.ac-ca>.z span{font-weight:600}.ac-ca>.z b{font-family:var(--font-fraunces),serif;font-weight:400;font-size:23px}
.ve-ac>div{display:flex;align-items:center;gap:12px;padding:11px 0;border-top:1px solid var(--line-soft)}.ve-ac>div:first-child{border-top:0}
.ve-ac .x{flex:1}.ve-ac .x b{display:block;font-weight:600}.ve-ac .x small{display:block;font-size:12.5px;color:var(--text-3)}
.ve-ac .g{font-family:var(--font-fraunces),serif;font-weight:400;font-size:21px;white-space:nowrap;color:var(--accent-text)}.ve-ac .ac-b{width:138px}
.ve-mo{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:6px;align-items:end;margin:14px 0 4px;font-size:11.5px;color:var(--text-3);text-align:center}
.ve-mo b{display:block;font-weight:600;color:var(--text);white-space:nowrap}.ve-mo i{display:block;border-radius:6px 6px 0 0;background:var(--ac-path);margin:4px 0 6px}
.ac .ve-av{display:flex;gap:9px;align-items:center;font-family:var(--font-fraunces),serif;font-size:25px;line-height:1.15;margin-top:12px;color:var(--accent-text)}.ac .ve-av.w{color:var(--ac-yt)}.ve-av svg{flex:none}
.ve-st{display:grid;gap:8px;margin-top:10px;font-size:13.5px;line-height:1.5;color:var(--text-2)}.ve-st b{font-weight:600;color:var(--text)}
.ve-rl{display:flex;align-items:center;gap:12px;margin:12px 0 4px;padding:12px 14px;border-radius:16px;background:var(--tile-bg);font-size:13.5px;color:var(--text-2)}.ac .ve-rl p{flex:1;margin:0;line-height:1.45}.ve-rl .ac-b{background:var(--panel-bg)}.ve-rl b{font-weight:600;color:var(--text)}
.ve-dz{position:relative;display:flex;align-items:center;gap:14px;padding:14px 16px;border:2px dashed var(--line-soft);border-radius:16px;background:var(--tile-bg);cursor:pointer;transition:border-color .2s,background .2s}
.ve-dz:hover,.ve-dz.on,.ve-dz:focus-within{border-color:var(--accent-text)}.ve-dz.on{background:var(--ac-yb)}
.ve-dz svg{color:var(--accent-text)}.ve-dz b{display:block;font-weight:600;font-size:15px;color:var(--text)}.ve-dz small{font-size:13px;color:var(--text-3)}.ve-dz svg{flex:none}
.ve-dz input{position:absolute;inset:0;opacity:0;width:100%;height:100%;cursor:pointer}
.ve-tr>*{display:flex;align-items:center;gap:12px;width:100%;min-height:52px;padding:8px 0;border:0;border-top:1px solid var(--line-soft);background:none;color:var(--text);text-align:left;font-size:14px}.ve-tr>:first-child{border-top:0}
.ve-tr .x{flex:1}.ve-tr .x b{display:block;font-weight:600;overflow-wrap:anywhere}.ve-tr button:hover .x b{color:var(--accent-text)}.ve-tr small{display:block;font-size:12.5px;color:var(--text-3)}.ve-tr .m{font-weight:600;white-space:nowrap}
@media (max-width:700px){.ve-ac>div{flex-wrap:wrap}.ve-ac .x{flex:1 0 calc(100% - 50px)}.ve-ac .g{margin-left:46px;flex:1}.ve-ac .ac-b{width:auto}.ve-rl{flex-wrap:wrap}.ac .ve-rl p{flex:1 0 100%}.ve-mo{gap:3px;font-size:10.5px}}
`
