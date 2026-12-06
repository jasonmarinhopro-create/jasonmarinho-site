'use client'
// Contenu de la page « Parrainage » (06/12/2026) : lien et invitations, réductions,
// filleuls, fonctionnement. Pro gratuit : invitation à passer en Standard.
import { useState, useTransition } from 'react'
import { Copy, Check, EnvelopeSimple, WhatsappLogo, ChatText, LockSimple, ArrowRight, ShareNetwork, Percent, UsersThree, Question } from '@phosphor-icons/react/dist/ssr'
import type { EtatParrainage } from '@/lib/parrainage/serveur'
import type { ProKind } from '@/lib/pros/metiers'
import { FILLEULS_MAX, ETAPES, euros, pctParrain } from '@/lib/parrainage/affichage'
import { debloquerDemandes } from '@/lib/pros/debloquer-action'
import { useToast } from '@/components/ui/Toast'

const CONDITIONS = 'https://jasonmarinho.com/cgvu#parrainage'
const dateFr = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' })

export const messageInvitation = (lien: string) =>
  `Salut ! J’ai ma fiche sur l’annuaire des pros de la location courte durée de Jason Marinho : les hôtes y trouvent leur photographe, leur équipe de ménage ou leur artisan, sans commission. Inscris-toi avec mon lien, tu as 20 % de réduction sur ta première année Standard : ${lien}`

export default function ParrainageVue({ etat, kind, apercu }: { etat: EtatParrainage; kind: ProKind; apercu: boolean }) {
  return (
    <div style={st.grille}>
      {etat.payant && etat.lien ? <Lien lien={etat.lien} /> : <PasserStandard kind={kind} apercu={apercu} />}
      <Reductions etat={etat} />
      <Filleuls etat={etat} />
      <CommentCaMarche />
    </div>
  )
}

function Lien({ lien }: { lien: string }) {
  const [copie, setCopie] = useState<'lien' | 'message' | null>(null)
  const copier = async (texte: string, quoi: 'lien' | 'message') => {
    try { await navigator.clipboard.writeText(texte); setCopie(quoi); setTimeout(() => setCopie(null), 2000) } catch { /* presse-papiers refusé : le lien reste sélectionnable */ }
  }
  const msg = messageInvitation(lien)
  const mail = `mailto:?subject=${encodeURIComponent('Rejoins l’annuaire des pros de Jason Marinho : -20 % la première année')}&body=${encodeURIComponent(msg)}`
  const wa = `https://wa.me/?text=${encodeURIComponent(msg)}`
  return (
    <section style={{ ...st.carte, gridColumn: '1 / -1' }}>
      <h2 style={st.titre}><ShareNetwork size={20} weight="duotone" color="var(--accent-text)" />Ton lien</h2>
      <div style={{ display: 'flex', gap: 8, alignItems: 'stretch', minWidth: 0 }}>
        <input readOnly value={lien} aria-label="Ton lien de parrainage" onFocus={e => e.currentTarget.select()} style={st.input} />
        <button type="button" onClick={() => copier(lien, 'lien')} style={st.btnPlein}>
          {copie === 'lien' ? <><Check size={16} />Copié</> : <><Copy size={16} />Copier</>}
        </button>
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <a href={mail} style={st.btnContour}><EnvelopeSimple size={16} />E-mail</a>
        <a href={wa} target="_blank" rel="noopener noreferrer" style={st.btnContour}><WhatsappLogo size={16} />WhatsApp</a>
        <button type="button" onClick={() => copier(msg, 'message')} style={st.btnContour}>
          {copie === 'message' ? <><Check size={16} />Message copié</> : <><ChatText size={16} />Copier le message</>}
        </button>
      </div>
      <p style={{ ...st.texte, fontSize: 13, background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 12, padding: '10px 12px', overflowWrap: 'anywhere' }}>{msg}</p>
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
    <section style={{ ...st.carte, gridColumn: '1 / -1', border: '1px solid var(--accent-border)', background: 'var(--accent-bg)' }}>
      <h2 style={st.titre}><LockSimple size={20} weight="duotone" color="var(--accent-text)" />Passe en Standard pour obtenir ton lien de parrainage</h2>
      <p style={st.texte}>Le parrainage est réservé aux fiches Standard et Fondateur. En Standard (79,98 € par an), tu reçois aussi toutes tes demandes en entier, avec les coordonnées des hôtes.</p>
      <div><button type="button" onClick={go} disabled={pending || apercu} style={{ ...st.btnPlein, padding: '12px 18px', opacity: pending || apercu ? 0.6 : 1 }}>Passer en Standard <ArrowRight size={16} weight="bold" /></button></div>
    </section>
  )
}

function Reductions({ etat }: { etat: EtatParrainage }) {
  const n = Math.min(etat.nPeriode, FILLEULS_MAX)
  const reste = FILLEULS_MAX - n
  const p = etat.prochain
  return (
    <section style={st.carte}>
      <h2 style={st.titre}><Percent size={20} weight="duotone" color="var(--accent-text)" />Tes réductions</h2>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${FILLEULS_MAX}, minmax(0, 1fr))`, gap: 6 }} aria-hidden>
        {Array.from({ length: FILLEULS_MAX }, (_, i) => (
          <span key={i} style={{ height: 14, borderRadius: 7, border: i < n ? '1px solid var(--accent-text)' : '1px solid var(--border)', background: i < n ? 'var(--accent-text)' : 'transparent' }} />
        ))}
      </div>
      <p style={{ ...st.texte, fontWeight: 600, color: 'var(--text)', fontSize: 15 }}>{n} sur {FILLEULS_MAX} filleuls, {pctParrain(n)}{'\u00a0'}% de réduction</p>
      <p style={st.texte}>{reste > 0 ? `Encore ${reste} filleul${reste > 1 ? 's' : ''} et ton renouvellement est offert.` : 'Ton prochain renouvellement est offert.'}</p>
      {p ? (
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap', padding: '12px 14px', border: '1px solid var(--border)', borderRadius: 12 }}>
          <span style={{ fontSize: 13, color: 'var(--text-2)' }}>Prochain renouvellement, le {dateFr(p.date)} :</span>
          {p.montant !== p.normal && <span style={{ textDecoration: 'line-through', color: 'var(--text-3)', fontSize: 15 }}>{euros(p.normal)} €</span>}
          <strong style={{ fontFamily: 'var(--font-fraunces), serif', fontWeight: 400, fontSize: 24, color: 'var(--accent-text)' }}>{euros(p.montant)} €</strong>
        </div>
      ) : etat.payant ? null : <p style={{ ...st.texte, fontSize: 13 }}>Tes réductions s’affichent ici dès que tu as un abonnement Standard ou Fondateur.</p>}
      <p style={{ ...st.texte, fontSize: 12.5, color: 'var(--text-3)' }}>Le compteur repart à zéro après chaque renouvellement. Seuls les filleuls qui paient comptent.</p>
    </section>
  )
}

function Filleuls({ etat }: { etat: EtatParrainage }) {
  return (
    <section style={st.carte}>
      <h2 style={st.titre}><UsersThree size={20} weight="duotone" color="var(--accent-text)" />Tes filleuls{etat.filleuls.length ? ` (${etat.filleuls.length})` : ''}</h2>
      {etat.filleuls.length === 0 ? <p style={st.texte}>Personne pour l’instant.{etat.payant ? ' Ton lien est prêt à être partagé.' : ''}</p> : etat.filleuls.map((f, i) => (
        <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 12, minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 14, color: 'var(--text)', overflowWrap: 'anywhere' }}><strong>{f.nom}</strong> <span style={{ color: 'var(--text-3)' }}>· {f.metier}</span></span>
            <span style={{ fontSize: 12.5, color: 'var(--text-3)' }}>{dateFr(f.depuis)}</span>
          </div>
          {f.etape === 'refuse' ? <span style={{ fontSize: 12.5, color: 'var(--text-3)' }}>Ne compte pas (même pro que toi)</span> : (
            <span style={{ display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
              {ETAPES.map((e, k) => {
                const atteinte = ETAPES.findIndex(x => x.cle === f.etape) >= k
                return <span key={e.cle} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  {k > 0 && <ArrowRight size={11} color="var(--text-3)" />}
                  <span style={{ fontSize: 11.5, padding: '3px 8px', borderRadius: 99, border: atteinte ? '1px solid var(--accent-text)' : '1px solid var(--border)', color: atteinte ? 'var(--accent-text)' : 'var(--text-3)', fontWeight: atteinte ? 600 : 500 }}>{e.label}</span>
                </span>
              })}
            </span>
          )}
        </div>
      ))}
    </section>
  )
}

function CommentCaMarche() {
  const etapes = [
    'Partage ton lien à un pro que tu connais : photographe, équipe de ménage ou artisan.',
    'Il crée sa fiche avec ton lien et prend son abonnement. En Standard, il paie 63,98 € au lieu de 79,98 € la première année.',
    'Ton prochain renouvellement baisse de 20\u00a0% par filleul qui paie, jusqu’à 5 : ton année est alors offerte.',
  ]
  return (
    <section style={{ ...st.carte, gridColumn: '1 / -1' }}>
      <h2 style={st.titre}><Question size={20} weight="duotone" color="var(--accent-text)" />Comment ça marche</h2>
      <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: 12 }}>
        {etapes.map((t, i) => (
          <li key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', minWidth: 0 }}>
            <span style={{ flex: 'none', width: 28, height: 28, borderRadius: 99, display: 'grid', placeItems: 'center', background: 'var(--accent-bg)', border: '1px solid var(--accent-border)', color: 'var(--accent-text)', fontWeight: 700, fontSize: 13 }}>{i + 1}</span>
            <span style={{ ...st.texte, color: 'var(--text)' }}>{t}</span>
          </li>
        ))}
      </ol>
      <a href={CONDITIONS} target="_blank" rel="noopener noreferrer" style={{ fontSize: 13.5, color: 'var(--accent-text)', fontWeight: 600 }}>Lire les conditions du parrainage</a>
    </section>
  )
}

const st: Record<string, React.CSSProperties> = {
  grille: { padding: '24px var(--dash-page-px) 0', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 420px), 1fr))', gap: 16, alignItems: 'start', fontFamily: 'var(--font-outfit), sans-serif' },
  carte: { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 },
  titre: { margin: 0, fontFamily: 'var(--font-fraunces), serif', fontWeight: 400, fontSize: 20, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: 8 },
  texte: { margin: 0, fontSize: 14, lineHeight: 1.6, color: 'var(--text-2)' },
  input: { flex: 1, minWidth: 0, padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)', fontSize: 13.5, fontFamily: 'inherit' },
  btnPlein: { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '0 14px', borderRadius: 10, border: '1px solid var(--accent-text)', background: 'var(--accent-text)', color: 'var(--bg)', fontWeight: 600, fontSize: 13.5, cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap' },
  btnContour: { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 14px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text)', fontWeight: 600, fontSize: 13.5, cursor: 'pointer', fontFamily: 'inherit', textDecoration: 'none' },
}
