// Le chemin dessiné d'une commande, dans l'admin et dans l'espace du client.
import { Check, CreditCard, GlobeSimple, Images, MagicWand, PaperPlaneTilt, ThumbsUp } from '@phosphor-icons/react/dist/ssr'
import { etapes } from '@/lib/refonte/regles'

const ICONES = [CreditCard, Images, MagicWand, PaperPlaneTilt, ThumbsUp, GlobeSimple]
const court = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' })

export const CHEMIN_CSS = `
.rk-ch{position:relative;height:118px;z-index:1;margin:0 4px}.rk-ch svg.l{position:absolute;inset:0;width:100%;height:100%;overflow:visible}.rk-ch .l path{fill:none;stroke-linecap:round;vector-effect:non-scaling-stroke}.rk-ch .l .f{stroke:rgba(255,255,255,.2);stroke-width:3;stroke-dasharray:1 10}.rk-ch .l .p{stroke:#FFD56B;stroke-width:3.5}
.rk-st{font-family:var(--font-outfit),sans-serif!important;position:absolute;transform:translate(-50%,-22px);display:grid;justify-items:center;gap:7px;width:104px;text-align:center;font-size:12.5px;line-height:1.25;color:rgba(255,255,255,.66)}.rk-st i{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:#0B4B3E;border:1.5px dashed rgba(255,255,255,.34);color:rgba(255,255,255,.6);box-sizing:border-box}
.rk-st.f{color:rgba(255,255,255,.9)}.rk-st.f i{background:#FFD56B;border:1.5px solid #FFD56B;color:#3A2C00}.rk-st.e{color:#fff;font-weight:600}.rk-st.e i{background:#fff;border:1.5px solid #fff;color:#004C3F;box-shadow:0 0 0 7px rgba(255,255,255,.16)}.rk-st small{display:block;font-weight:400;font-size:12px;color:rgba(255,255,255,.66)}
@media(max-width:700px){.rk-ch{height:88px;margin:6px 0 4px}.rk-st{width:auto}.rk-st i{width:38px;height:38px}.rk-st span{display:none}.rk-st.e span{display:block;position:absolute;top:60px;width:120px}.rk-st:first-of-type.e span{left:0;text-align:left}.rk-st:last-of-type.e span{right:0;text-align:right}}
@media(prefers-reduced-motion:no-preference){.rk-ch .l .p{animation:rkP 1s .2s cubic-bezier(.4,0,.2,1) backwards}@keyframes rkP{from{clip-path:inset(-20px 100% -20px 0)}to{clip-path:inset(-20px 0 -20px 0)}}.rk-st.e i{animation:rkE 2.4s ease-in-out infinite}@keyframes rkE{50%{box-shadow:0 0 0 11px rgba(255,255,255,.07)}}}
`

/** `promis` : date affichée sous « Envoyée » tant que l'annonce n'est pas partie */
export default function Chemin({ d, noms, promis }: { d: Parameters<typeof etapes>[0]; noms?: string[]; promis?: string | null }) {
  const pas = etapes(d), ici = pas.findIndex(p => !p.fait), n = ici < 0 ? pas.length : ici
  const X = pas.map((_, i) => 5 + i * 18), Y = pas.map((_, i) => (i % 2 ? 26 : 50))
  const trait = X.map((x, i) => (i ? `C${X[i - 1] + 9} ${Y[i - 1]} ${x - 9} ${Y[i]} ${x} ${Y[i]}` : `M${x} ${Y[0]}`))
  return <div className="rk-ch" role="list" aria-label="Le chemin de la commande">
    <svg className="l" viewBox="0 0 100 118" preserveAspectRatio="none" aria-hidden><path className="f" d={trait.join('')} />{n > 1 && <path className="p" d={trait.slice(0, n).join('')} />}</svg>
    {pas.map((p, i) => { const I = ICONES[i], le = p.le ? court(p.le) : i === 3 && promis ? promis : null; return <div role="listitem" key={p.nom} className={`rk-st${p.fait ? ' f' : i === ici ? ' e' : ''}`} style={{ left: `${X[i]}%`, top: `${(Y[i] / 118) * 100}%` }}><i>{p.fait ? <Check size={19} weight="bold" /> : <I size={20} />}</i><span>{noms?.[i] ?? p.nom}{le && <small>{le}</small>}</span></div> })}
  </div>
}
