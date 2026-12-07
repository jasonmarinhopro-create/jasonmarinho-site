'use client'
// Contenu de la page « Parrainage » (06/12/2026, refait le soir d'après une
// capture de Driing envoyée par Jason). Règle des blocs (docs/claude/conventions.md,
// « Trois blocs et sections à plat ») : blocs blancs .jm-block espacés de 10 px,
// titres de bloc en 15 px gras, Fraunces pour le titre de page et les chiffres.
// En haut, l'échelle des 5 filleuls : 20 % de plus à chaque pro qui paie.
import { useState, useTransition } from 'react'
import { Copy, Check, EnvelopeSimple, WhatsappLogo, ChatText, LockSimple, ArrowRight, Gift } from '@phosphor-icons/react/dist/ssr'
import type { EtatParrainage } from '@/lib/parrainage/serveur'
import type { ProKind } from '@/lib/pros/metiers'
import { FILLEULS_MAX, ETAPES, PCT_PAR_FILLEUL, euros, pctParrain } from '@/lib/parrainage/affichage'
import { debloquerDemandes } from '@/lib/pros/debloquer-action'
import { useToast } from '@/components/ui/Toast'
import { cardTitle, cardHead } from '@/lib/ui/surface'
import InlineStyle from '@/components/ui/InlineStyle'

const CONDITIONS = 'https://jasonmarinho.com/cgvu#parrainage'
const dateFr = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' })
const dateCourte = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Paris' })

export const messageInvitation = (lien: string) =>
  `Salut ! J’ai ma fiche sur l’annuaire des pros de la location courte durée de Jason Marinho : les hôtes y trouvent leur photographe, leur équipe de ménage ou leur artisan, sans commission. Inscris-toi avec mon lien, tu as 20 % de réduction sur ta première année Standard : ${lien} (mon code, si on te le demande : ${lien.split('/').pop()})`

export default function ParrainageVue({ etat, kind, apercu }: { etat: EtatParrainage; kind: ProKind; apercu: boolean }) {
  return (
    <div style={st.page}>
      <InlineStyle css={CSS} />
      <Echelle etat={etat} />
      <div className="jm-cols2">
        <div style={st.col}>
          {etat.payant && etat.lien ? <Lien lien={etat.lien} /> : <PasserStandard kind={kind} apercu={apercu} />}
        </div>
        <div style={st.col}>
          <Filleuls etat={etat} />
          <CommentCaMarche />
        </div>
      </div>
    </div>
  )
}

/** Bloc du haut : titre, réduction en cours, échelle des 5 filleuls, prochain renouvellement */
function Echelle({ etat }: { etat: EtatParrainage }) {
  const n = Math.min(etat.nPeriode, FILLEULS_MAX)
  const reste = FILLEULS_MAX - n
  const p = etat.prochain
  return (
    <section className="jm-block" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <header style={st.hello}>
        <div style={{ minWidth: 0, flex: '1 1 320px' }}>
          <h1 style={st.h1}>Parrainage</h1>
          <p style={st.sub}>Pour chaque pro qui s’abonne avec ton lien : <b style={{ color: 'var(--text)' }}>20 % de réduction</b> sur ton renouvellement. Lui profite de 20 % sur sa première année.</p>
        </div>
        <div className="parr-stat" style={st.stat}>
          <span style={st.statNum}>{n ? `-${pctParrain(n)} %` : `${PCT_PAR_FILLEUL} %`}</span>
          <span style={st.statLbl}>{n ? 'sur ton prochain renouvellement' : 'par filleul qui paie'}</span>
        </div>
      </header>

      <ol className="parr-ladder" aria-label={`${n} filleul${n > 1 ? 's' : ''} sur ${FILLEULS_MAX}`}>
        {Array.from({ length: FILLEULS_MAX }, (_, i) => {
          const etatCase = i < n ? 'on' : i === n ? 'next' : 'off'
          const offert = i === FILLEULS_MAX - 1
          return (
            <li key={i} className={`parr-step parr-${etatCase}${offert ? ' parr-gift' : ''}`} style={{ animationDelay: `${i * 70}ms` }}>
              <span className="parr-k">{etatCase === 'next' ? 'Prochain' : `${i + 1} filleul${i ? 's' : ''}`}</span>
              <span className="parr-v">{offert ? <><Gift size={18} weight="fill" /><span className="parr-txt">Offert</span></> : `-${(i + 1) * PCT_PAR_FILLEUL} %`}</span>
            </li>
          )
        })}
      </ol>

      <div style={st.pied}>
        <span style={{ fontSize: 14, color: 'var(--text-2)', lineHeight: 1.5 }}>
          <b style={{ color: 'var(--text)' }}>{n} sur {FILLEULS_MAX} filleuls</b>
          {reste > 0 ? <> · encore <b style={{ color: 'var(--accent-text)' }}>{reste} filleul{reste > 1 ? 's' : ''}</b> et ton renouvellement est offert.</> : <> · ton prochain renouvellement est offert.</>}
          <span style={{ display: 'block', fontSize: 12.5, color: 'var(--text-3)' }}>Le compteur repart à zéro à chaque renouvellement. Seuls les filleuls qui paient comptent.</span>
        </span>
        {p && (
          <span style={st.prix}>
            <span style={{ fontSize: 12.5, color: 'var(--text-3)' }}>Renouvellement du {dateFr(p.date)}</span>
            <span style={{ display: 'flex', alignItems: 'baseline', gap: 10, justifyContent: 'flex-end' }}>
              {p.montant !== p.normal && <s style={{ color: 'var(--text-3)', fontSize: 14 }}>{euros(p.normal)}{' '}€</s>}
              <b style={st.prixNum}>{euros(p.montant)}{' '}€</b>
            </span>
          </span>
        )}
      </div>
    </section>
  )
}

function Lien({ lien }: { lien: string }) {
  const [copie, setCopie] = useState<'lien' | 'message' | 'code' | null>(null)
  const copier = async (texte: string, quoi: 'lien' | 'message' | 'code') => {
    try { await navigator.clipboard.writeText(texte); setCopie(quoi); setTimeout(() => setCopie(null), 2000) } catch { /* presse-papiers refusé : le lien reste sélectionnable */ }
  }
  const msg = messageInvitation(lien)
  const code = lien.split('/').pop() ?? ''
  const mail = `mailto:?subject=${encodeURIComponent('Rejoins l’annuaire des pros de Jason Marinho : -20 % la première année')}&body=${encodeURIComponent(msg)}`
  const wa = `https://wa.me/?text=${encodeURIComponent(msg)}`
  return (
    <section className="jm-block" style={st.bloc}>
      <h2 style={cardTitle}>Ton lien</h2>
      <div style={{ display: 'flex', gap: 8, minWidth: 0 }}>
        <input readOnly value={lien} aria-label="Ton lien de parrainage" onFocus={e => e.currentTarget.select()} style={st.input} />
        <button type="button" onClick={() => copier(lien, 'lien')} style={st.btnPlein}>
          {copie === 'lien' ? <><Check size={16} weight="bold" />Copié</> : <><Copy size={16} />Copier</>}
        </button>
      </div>
      <p style={st.aide}>
        Ton filleul crée sa fiche en passant par ce lien. S’il s’inscrit plus tard ou sur un autre appareil, il saisit ton code :{' '}
        <button type="button" onClick={() => copier(code, 'code')} title="Copier le code" style={st.code}>{code}{copie === 'code' ? <Check size={13} weight="bold" /> : <Copy size={13} />}</button>
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>Inviter par</span>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <a href={mail} className="parr-btn" style={st.btnContour}><EnvelopeSimple size={16} />E-mail</a>
          <a href={wa} target="_blank" rel="noopener noreferrer" className="parr-btn" style={st.btnContour}><WhatsappLogo size={16} />WhatsApp</a>
          <button type="button" onClick={() => copier(msg, 'message')} className="parr-btn" style={st.btnContour}>
            {copie === 'message' ? <><Check size={16} weight="bold" />Message copié</> : <><ChatText size={16} />Copier le message</>}
          </button>
        </div>
      </div>
    </section>
  )
}

function PasserStandard({ kind, apercu }: { kind: ProKind; apercu: boolean }) {
  const [pending, start] = useTransition()
  const toast = useToast()
  const go = () => start(async () => {
    const r = await debloquerDemandes(kind)
    if (r.checkoutUrl) { window.location.href = r.checkoutUrl; return }
    if (r.info) toast.success(r.info); else toast.error(r.error ?? 'Paiement indisponible pour le moment.')
  })
  return (
    <section className="jm-block" style={st.bloc}>
      <h2 style={cardTitle}>Ton lien</h2>
      <div style={{ ...st.input, display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-3)' }}>
        <LockSimple size={16} weight="bold" color="var(--accent-text)" />
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>app.jasonmarinho.com/parrainage/••••••••</span>
      </div>
      <p style={{ margin: 0, fontSize: 15, fontWeight: 600, color: 'var(--text)', lineHeight: 1.4 }}>Passe en Standard pour obtenir ton lien de parrainage</p>
      <p style={st.aide}>Le parrainage est réservé aux fiches Standard et Fondateur. En Standard (79,98 € par an), tu reçois aussi toutes tes demandes en entier, avec les coordonnées des hôtes.</p>
      <div><button type="button" onClick={go} disabled={pending || apercu} style={{ ...st.btnPlein, padding: '11px 18px', opacity: pending || apercu ? 0.6 : 1 }}>Passer en Standard <ArrowRight size={16} weight="bold" /></button></div>
    </section>
  )
}

function Filleuls({ etat }: { etat: EtatParrainage }) {
  const nb = etat.filleuls.length
  return (
    <section className="jm-block" style={st.bloc}>
      <div style={cardHead}>
        <h2 style={cardTitle}>Tes filleuls</h2>
        {nb > 0 && <span style={{ fontSize: 13, color: 'var(--text-3)' }}>{nb} pro{nb > 1 ? 's' : ''} parrainé{nb > 1 ? 's' : ''}</span>}
      </div>
      {nb === 0 ? <p style={st.aide}>Personne pour l’instant.{etat.payant ? ' Ton lien est prêt à être partagé.' : ''}</p> : (
        <div>
          {etat.filleuls.map((f, i) => {
            const k = ETAPES.findIndex(x => x.cle === f.etape)
            return (
              <div key={i} style={{ ...st.ligne, borderTop: i ? '1px solid var(--line-soft)' : '1px solid transparent', paddingTop: i ? 12 : 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'baseline', minWidth: 0 }}>
                  <span style={{ fontSize: 14.5, fontWeight: 600, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.nom}</span>
                  <span style={{ fontSize: 12.5, color: 'var(--text-3)', whiteSpace: 'nowrap' }}>{dateCourte(f.depuis)}</span>
                </div>
                <span style={{ fontSize: 12.5, color: 'var(--text-3)' }}>{f.metier}</span>
                {f.etape === 'refuse' ? <span style={{ fontSize: 12.5, color: 'var(--text-3)' }}>Ne compte pas (même pro que toi)</span> : (
                  <span style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', marginTop: 2 }}>
                    {ETAPES.map((e, j) => (
                      <span key={e.cle} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: j <= k ? 600 : 500, color: j <= k ? 'var(--accent-text)' : 'var(--text-3)' }}>
                        {j > 0 && <span aria-hidden style={{ width: 14, height: 1, background: j <= k ? 'var(--accent-text)' : 'var(--line-soft)' }} />}
                        <span aria-hidden style={{ width: 7, height: 7, borderRadius: 99, background: j <= k ? 'var(--accent-text)' : 'transparent', border: j <= k ? '1px solid var(--accent-text)' : '1px solid var(--text-3)' }} />
                        {e.label}
                      </span>
                    ))}
                  </span>
                )}
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}

function CommentCaMarche() {
  const etapes = [
    'Partage ton lien à un pro que tu connais : photographe, équipe de ménage ou artisan.',
    'Il crée sa fiche avec ton lien (ou ton code) et prend son abonnement : 63,98 € au lieu de 79,98 € sa première année Standard.',
    'Ton prochain renouvellement baisse de 20 % pour chaque filleul qui paie. À 5 filleuls, ton année est offerte.',
  ]
  return (
    <section className="jm-block" style={st.bloc}>
      <h2 style={cardTitle}>Comment ça marche</h2>
      <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {etapes.map((t, i) => (
          <li key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', minWidth: 0 }}>
            <span style={st.num}>{i + 1}</span>
            <span style={{ fontSize: 14, lineHeight: 1.55, color: 'var(--text)' }}>{t}</span>
          </li>
        ))}
      </ol>
      <a href={CONDITIONS} target="_blank" rel="noopener noreferrer" style={{ fontSize: 13, color: 'var(--text-3)', textDecoration: 'underline' }}>Conditions</a>
    </section>
  )
}

// Échelle des 5 filleuls (InlineStyle : le CSS contient des guillemets).
const CSS = `
.parr-ladder { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 8px; }
.parr-step { position: relative; display: flex; flex-direction: column; gap: 4px; padding: 14px 16px; border-radius: 14px; min-width: 0; overflow: hidden;
  background: var(--tile-bg); border: 1px solid var(--line-soft); color: var(--text-3);
  animation: parr-in .5s cubic-bezier(.2,.7,.3,1) backwards; transition: transform .2s ease, box-shadow .2s ease; }
.parr-step:hover { transform: translateY(-2px); box-shadow: 0 8px 20px rgba(16, 40, 32, .08); }
.parr-k { font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.parr-v { display: inline-flex; align-items: center; gap: 6px; font-family: var(--font-fraunces), serif; font-size: clamp(18px, 2.2vw, 28px); line-height: 1.1; white-space: nowrap; color: var(--text-2); }
.parr-on { background: linear-gradient(135deg, var(--accent-text), color-mix(in srgb, var(--accent-text) 78%, #FFD56B)); border: 1px solid var(--accent-text); color: rgba(255, 255, 255, .78); }
.parr-on .parr-v { color: #FFFFFF; }
.parr-on::after { content: ""; position: absolute; inset: 0; background: linear-gradient(110deg, transparent 30%, rgba(255, 255, 255, .22) 50%, transparent 70%); transform: translateX(-100%); animation: parr-shine 1.6s ease .4s 1 backwards; }
.parr-next { border: 1px dashed var(--accent-text); background: var(--accent-bg); color: var(--accent-text); }
.parr-next .parr-v { color: var(--accent-text); }
.parr-gift.parr-off .parr-v, .parr-gift.parr-next .parr-v { color: #B8860B; }
.parr-btn { transition: border-color .15s ease, transform .15s ease; }
.parr-btn:hover { border: 1px solid var(--accent-text) !important; transform: translateY(-1px); }
@keyframes parr-in { from { opacity: 0; transform: translateY(8px) scale(.97); } to { opacity: 1; transform: none; } }
@keyframes parr-shine { from { transform: translateX(-100%); } to { transform: translateX(100%); } }
@media (max-width: 768px) {
  .parr-ladder { gap: 6px; }
  .parr-step { padding: 12px 4px; border-radius: 12px; align-items: center; }
  .parr-k { display: none; }
  .parr-v { font-size: 17px; }
  .parr-gift .parr-txt { display: none; }
  .parr-stat { align-items: flex-start !important; }
}
@media (prefers-reduced-motion: reduce) { .parr-step, .parr-on::after { animation: none; } }
html.jm-calm .parr-step, html.jm-calm .parr-on::after { animation: none !important; }
`

const st: Record<string, React.CSSProperties> = {
  page: { padding: '20px var(--dash-page-px) 48px', width: '100%', display: 'flex', flexDirection: 'column', gap: 10, fontFamily: 'var(--font-outfit), sans-serif' },
  col: { display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0 },
  bloc: { display: 'flex', flexDirection: 'column', gap: 12 },
  hello: { display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' },
  h1: { fontFamily: 'var(--font-fraunces), serif', fontWeight: 400, fontSize: 'clamp(26px, 3vw, 32px)', lineHeight: 1.1, margin: 0, color: 'var(--text)' },
  sub: { margin: '6px 0 0', fontSize: 14, color: 'var(--text-2)', lineHeight: 1.5, maxWidth: '62ch' },
  stat: { display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 2, minWidth: 0 },
  statNum: { fontFamily: 'var(--font-fraunces), serif', fontSize: 'clamp(32px, 4vw, 44px)', lineHeight: 1, color: 'var(--accent-text)', whiteSpace: 'nowrap' },
  statLbl: { fontSize: 12.5, color: 'var(--text-3)' },
  pied: { display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '12px 24px', flexWrap: 'wrap' },
  prix: { display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 2, marginLeft: 'auto' },
  prixNum: { fontFamily: 'var(--font-fraunces), serif', fontWeight: 400, fontSize: 26, lineHeight: 1.1, color: 'var(--text)' },
  code: { display: 'inline-flex', alignItems: 'center', gap: 5, padding: '1px 8px', borderRadius: 6, border: '1px solid var(--line-soft)', background: 'var(--tile-bg)', color: 'var(--text)', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 13, fontWeight: 600, letterSpacing: '0.5px', cursor: 'pointer', verticalAlign: 'baseline' },
  aide: { margin: 0, fontSize: 13, lineHeight: 1.55, color: 'var(--text-3)' },
  ligne: { display: 'flex', flexDirection: 'column', gap: 2, paddingBottom: 12, minWidth: 0 },
  num: { flex: 'none', width: 24, height: 24, borderRadius: 99, display: 'grid', placeItems: 'center', background: 'var(--tile-bg)', border: '1px solid var(--line-soft)', color: 'var(--text)', fontWeight: 700, fontSize: 12 },
  input: { flex: 1, minWidth: 0, padding: '11px 12px', borderRadius: 'var(--inner-radius)', border: '1px solid var(--line-soft)', background: 'var(--tile-bg)', color: 'var(--text)', fontSize: 14, fontFamily: 'inherit', boxSizing: 'border-box' },
  btnPlein: { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '0 16px', borderRadius: 'var(--inner-radius)', border: '1px solid var(--accent-text)', background: 'var(--accent-text)', color: 'var(--bg)', fontWeight: 600, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap' },
  btnContour: { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 14px', borderRadius: 'var(--inner-radius)', border: '1px solid var(--line-soft)', background: 'var(--panel-bg)', color: 'var(--text)', fontWeight: 600, fontSize: 13.5, cursor: 'pointer', fontFamily: 'inherit', textDecoration: 'none' },
}
