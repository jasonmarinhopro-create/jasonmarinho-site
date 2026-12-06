'use client'
// Avis vérifiés reçus (06/12/2026) : le pro répond une fois, publiquement, ou
// signale un avis à Jason. Il ne peut ni modifier ni supprimer un avis.
import { useState, useTransition } from 'react'
import { Star, ChatCircleText, Flag, SealCheck } from '@phosphor-icons/react/dist/ssr'
import type { AvisLigne } from '@/lib/avis/serveur'
import { repondreAvisAction, signalerAvisAction } from '@/lib/avis/actions'
import { resumeAvis, noteFr, MENTION_AVIS } from '@/lib/avis/affichage'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { useToast } from '@/components/ui/Toast'

const carte: React.CSSProperties = { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0, fontFamily: 'var(--font-outfit), sans-serif' }
const dateFr = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' })

function Etoiles({ note }: { note: number }) {
  return <span aria-label={`${note} sur 5`} style={{ display: 'inline-flex', gap: 2 }}>{[1, 2, 3, 4, 5].map(n => <Star key={n} size={15} weight={n <= note ? 'fill' : 'regular'} color={n <= note ? '#C99A1E' : 'var(--text-muted)'} />)}</span>
}

function UnAvis({ a, lectureSeule }: { a: AvisLigne; lectureSeule: boolean }) {
  const [reponse, setReponse] = useState(a.reponse)
  const [texte, setTexte] = useState('')
  const [ouvert, setOuvert] = useState(false)
  const [signale, setSignale] = useState(a.statut === 'signale')
  const [pending, start] = useTransition()
  const { confirm, prompt, dialog } = useConfirm()
  const toast = useToast()
  const publier = () => start(async () => {
    if (!(await confirm({ message: 'Ta réponse sera publique sur ta fiche et ne pourra plus être modifiée. La publier ?', confirmLabel: 'Publier' }))) return
    const avant = reponse
    setReponse(texte.trim())
    const r = await repondreAvisAction(a.id, texte)
    if ('error' in r) { setReponse(avant); toast.error(r.error) } else { setOuvert(false); toast.success('Réponse publiée : elle paraît sur ta fiche dans l’heure.') }
  })
  const signaler = () => start(async () => {
    const motif = await prompt({ title: 'Signaler cet avis', message: 'Explique en quelques mots ce qui pose problème. Je relis l’avis moi-même.', placeholder: 'Faux avis, propos injurieux…' })
    if (!motif) return
    setSignale(true)
    const r = await signalerAvisAction(a.id, motif)
    if ('error' in r) { setSignale(false); toast.error(r.error) } else toast.success('Signalement envoyé.')
  })
  return (
    <article style={{ border: '1px solid var(--border)', borderRadius: 12, padding: 14, display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
      {dialog}
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <span style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}><Etoiles note={a.note} /><strong style={{ fontSize: 14, color: 'var(--text)' }}>{a.auteur}</strong></span>
        <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>{dateFr(a.created_at)}{a.ville ? ` · ${a.ville}` : ''}</span>
      </div>
      {a.commentaire && <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: 'var(--text-2)', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{a.commentaire}</p>}
      {signale && <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-muted)' }}>Signalé : en cours de relecture.</p>}
      {reponse ? (
        <div style={{ borderLeft: '3px solid var(--accent-text)', paddingLeft: 10, fontSize: 13.5, lineHeight: 1.6, color: 'var(--text-2)', overflowWrap: 'anywhere' }}><strong style={{ color: 'var(--text)' }}>Ta réponse :</strong> {reponse}</div>
      ) : !lectureSeule && (ouvert ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <textarea value={texte} onChange={e => setTexte(e.target.value)} maxLength={1000} rows={3} aria-label="Ta réponse"
            style={{ width: '100%', boxSizing: 'border-box', padding: 10, borderRadius: 10, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)', fontFamily: 'inherit', fontSize: 14, resize: 'vertical' }} />
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" disabled={pending || texte.trim().length < 2} onClick={publier} style={{ padding: '8px 14px', borderRadius: 10, border: '1px solid var(--accent-text)', background: 'var(--accent-text)', color: 'var(--bg)', fontWeight: 600, fontSize: 13.5, cursor: 'pointer', fontFamily: 'inherit', opacity: pending || texte.trim().length < 2 ? 0.6 : 1 }}>Publier ma réponse</button>
            <button type="button" onClick={() => setOuvert(false)} style={{ padding: '8px 14px', borderRadius: 10, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text-2)', fontSize: 13.5, cursor: 'pointer', fontFamily: 'inherit' }}>Annuler</button>
          </div>
        </div>
      ) : null)}
      {!lectureSeule && (
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
          {!reponse && !ouvert && <button type="button" onClick={() => setOuvert(true)} style={lien}><ChatCircleText size={15} />Répondre (une fois)</button>}
          {!signale && <button type="button" onClick={signaler} disabled={pending} style={{ ...lien, color: 'var(--text-muted)' }}><Flag size={15} />Signaler</button>}
        </div>
      )}
    </article>
  )
}
const lien: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 5, background: 'none', border: '1px solid transparent', padding: 0, color: 'var(--accent-text)', fontWeight: 600, fontSize: 13.5, cursor: 'pointer', fontFamily: 'inherit' }

export default function AvisRecus({ avis, lectureSeule, titre = 'Avis vérifiés' }: { avis: AvisLigne[]; lectureSeule: boolean; titre?: string }) {
  const r = resumeAvis(avis.map(a => a.note))
  return (
    <section id="avis" style={carte}>
      <h2 style={{ margin: 0, fontFamily: 'var(--font-fraunces), serif', fontWeight: 400, fontSize: 20, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: 8 }}>
        <SealCheck size={22} weight="duotone" color="var(--accent-text)" />{titre}
        {r && <span style={{ fontFamily: 'var(--font-outfit), sans-serif', fontSize: 14, color: 'var(--text-2)', marginLeft: 'auto' }}>{noteFr(r.moyenne)} / 5 · {r.nombre} avis</span>}
      </h2>
      {!avis.length ? (
        <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: 'var(--text-2)' }}>Après une mission obtenue via une demande d’hôte, je demande son avis à l’hôte. Les avis paraissent sur ta fiche et dans la page de ta ville, avec la mention « {MENTION_AVIS} ».</p>
      ) : avis.map(a => <UnAvis key={a.id} a={a} lectureSeule={lectureSeule} />)}
    </section>
  )
}
