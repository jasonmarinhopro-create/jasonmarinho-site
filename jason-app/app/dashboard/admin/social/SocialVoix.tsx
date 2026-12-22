'use client'

// « Ma voix » (YouTube, 22/12/2026, Jason : « je peux le faire directement avec
// mon ordinateur, sur la partie admin ») : lire un texte par ton, s'enregistrer
// dans le navigateur ou déposer un fichier, écouter, garder ou recommencer.
// Les prises vont dans un stockage privé (voix-privee), jamais dans le dépôt.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Microphone, Stop, UploadSimple, Trash, CheckCircle, ArrowCounterClockwise } from '@phosphor-icons/react/dist/ssr'
import { createClient } from '@/lib/supabase/client'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { TONS, VOIX_BUCKET, VOIX_MAX_OCTETS, VOIX_TEXTES, type PriseVoix, type Ton } from '@/lib/social/voix'
import { listerPrises, preparerPrise, supprimerPrise } from './voix-actions'

const date = (iso: string) => iso ? new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' }) : ''

export default function SocialVoix({ prises, erreur, onChange }: { prises: PriseVoix[] | null; erreur: string | null; onChange: () => Promise<void> }) {
  const [ton, setTon] = useState<Ton>('enjoue')
  const t = VOIX_TEXTES[ton]
  const duTon = (prises ?? []).filter(p => p.ton === ton)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <section className="jm-block" style={st.col}>
        <h2 style={st.title}>Choisis un ton</h2>
        <p style={st.note}>Une seule bonne prise par ton suffit : elle sert ensuite à toutes les vidéos. Refais-la seulement si tu en trouves une meilleure.</p>
        <div className="vx-tons" role="radiogroup" aria-label="Ton de voix">
          {TONS.map(k => {
            const ok = (prises ?? []).some(p => p.ton === k)
            return (
              <button key={k} type="button" role="radio" aria-checked={ton === k} onClick={() => setTon(k)} className={`vx-ton${ton === k ? ' on' : ''}`}>
                <b>{VOIX_TEXTES[k].nom}</b><span>{VOIX_TEXTES[k].usage}</span>
                <em className={ok ? 'ok' : ''}>{prises === null ? 'Vérification' : ok ? 'Prise enregistrée' : 'À enregistrer'}</em>
              </button>
            )
          })}
        </div>
        {erreur && <p role="alert" style={{ ...st.note, color: 'var(--danger-text)' }}>{erreur}</p>}
      </section>

      <div className="jm-cols2">
        <Studio key={ton} ton={ton} onSaved={onChange} />
        <section className="jm-block" style={st.col}>
          <h2 style={st.title}>Pour une bonne prise</h2>
          <ul className="sh-ul">
            <li><b>Le ton :</b> {t.conseil}</li>
            <li><b>La pièce :</b> calme, avec des rideaux ou un canapé, loin des murs nus.</li>
            <li><b>Le micro :</b> à une vingtaine de centimètres de la bouche. Un casque ou des écouteurs font mieux que le micro de l’ordinateur.</li>
            <li><b>Le texte :</b> lis-le tel quel. Le logiciel compare ta voix à ces mots exacts.</li>
          </ul>
          <h2 style={{ ...st.title, marginTop: 6 }}>Tes prises, ton {t.nom.toLowerCase()}</h2>
          {prises === null ? <p style={st.note}>Chargement.</p> : duTon.length === 0 ? <p style={st.note}>Aucune prise pour ce ton.</p> : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>{duTon.map((p, i) => <Prise key={p.path} p={p} active={i === 0} onDeleted={onChange} />)}</div>
          )}
          <p style={st.note}>Tes prises restent dans un espace privé, accessible seulement depuis ton compte admin et par la fabrication des vidéos.</p>
        </section>
      </div>
      <style>{CSS}</style>
    </div>
  )
}

function Studio({ ton, onSaved }: { ton: Ton; onSaved: () => Promise<void> }) {
  const [etat, setEtat] = useState<'pret' | 'micro' | 'enregistre' | 'ecoute' | 'envoi' | 'fait'>('pret')
  const [msg, setMsg] = useState<string | null>(null)
  const [sec, setSec] = useState(0)
  const [prise, setPrise] = useState<{ blob: Blob; url: string } | null>(null)
  const rec = useRef<MediaRecorder | null>(null)
  const flux = useRef<MediaStream | null>(null)
  const ctx = useRef<AudioContext | null>(null)
  const jauge = useRef<HTMLSpanElement>(null)
  const boucle = useRef(0)
  const parti = useRef(false)

  const couper = useCallback(() => {
    cancelAnimationFrame(boucle.current)
    flux.current?.getTracks().forEach(x => x.stop()); flux.current = null
    ctx.current?.close().catch(() => {}); ctx.current = null
  }, [])
  useEffect(() => { parti.current = false; return () => { parti.current = true; if (rec.current?.state === 'recording') rec.current.stop(); couper() } }, [couper])
  useEffect(() => () => { if (prise) URL.revokeObjectURL(prise.url) }, [prise])
  useEffect(() => {
    if (etat !== 'enregistre') return
    const d = Date.now(), i = setInterval(() => { const s = Math.floor((Date.now() - d) / 1000); setSec(s); if (s >= 90) rec.current?.stop() }, 250)
    return () => clearInterval(i)
  }, [etat])

  const demarrer = async () => {
    setMsg(null); setSec(0); setEtat('micro')
    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') throw new Error('absent')
      // Son brut : les corrections des visioconférences abîment le timbre
      const s = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: false } })
      if (parti.current) { s.getTracks().forEach(x => x.stop()); return }
      flux.current = s
      const mime = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find(m => MediaRecorder.isTypeSupported(m))
      const r = new MediaRecorder(s, { ...(mime ? { mimeType: mime } : {}), audioBitsPerSecond: 160_000 })
      const morceaux: Blob[] = []
      r.ondataavailable = e => { if (e.data.size) morceaux.push(e.data) }
      r.onstop = () => {
        couper(); if (parti.current) return
        const blob = new Blob(morceaux, { type: r.mimeType || 'audio/webm' })
        setPrise({ blob, url: URL.createObjectURL(blob) }); setEtat('ecoute')
      }
      const a = new AudioContext(), an = a.createAnalyser(); ctx.current = a; an.fftSize = 1024; a.createMediaStreamSource(s).connect(an)
      const buf = new Float32Array(an.fftSize)
      const voir = () => {
        an.getFloatTimeDomainData(buf); let m = 0; for (const v of buf) m = Math.max(m, Math.abs(v))
        if (jauge.current) { jauge.current.style.transform = `scaleX(${Math.min(1, m).toFixed(3)})`; jauge.current.style.background = m > 0.97 ? 'var(--danger-text)' : 'var(--accent-text)' }
        boucle.current = requestAnimationFrame(voir)
      }
      voir(); rec.current = r; r.start(1000); setEtat('enregistre')
    } catch (e) {
      couper(); setEtat('pret')
      const n = e instanceof Error ? e.name : ''
      setMsg(n === 'NotAllowedError' ? 'Le micro est bloqué. Clique sur l’icône à gauche de l’adresse du site, autorise le micro, recharge la page puis réessaie.'
        : n === 'NotFoundError' ? 'Aucun micro trouvé. Branche un micro ou un casque, ou dépose un fichier enregistré avec ton téléphone.'
          : 'Ce navigateur ne permet pas d’enregistrer. Dépose un fichier enregistré avec ton téléphone.')
    }
  }

  const envoyer = async (blob: Blob) => {
    setMsg(null)
    if (blob.size > VOIX_MAX_OCTETS) { setMsg('Fichier trop lourd : 20 Mo au plus.'); return }
    setEtat('envoi')
    try {
      const p = await preparerPrise(ton, blob.type)
      if (!p.path || !p.token || !p.type) { setMsg(p.error ?? 'Envoi impossible.'); setEtat(prise ? 'ecoute' : 'pret'); return }
      const { error } = await createClient().storage.from(VOIX_BUCKET).uploadToSignedUrl(p.path, p.token, new Blob([blob], { type: p.type }), { contentType: p.type })
      if (error) throw error
      setPrise(null); setEtat('fait'); await onSaved()
    } catch { setMsg('L’envoi a échoué. Vérifie ta connexion et réessaie : ta prise est toujours là.'); setEtat(prise ? 'ecoute' : 'pret') }
  }

  return (
    <section className="jm-block" style={st.col}>
      <h2 style={st.title}>Lis ce texte</h2>
      <p className={`vx-texte${etat === 'enregistre' ? ' live' : ''}`}>{VOIX_TEXTES[ton].texte}</p>
      {etat === 'enregistre' && <div className="vx-jauge" aria-hidden="true"><span ref={jauge} /></div>}
      {etat === 'ecoute' && prise && <>
        {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
        <audio controls src={prise.url} style={{ width: '100%' }} />
        {sec < 10 && <p style={st.note}>Cette prise est courte : relis bien le texte en entier.</p>}
      </>}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        {(etat === 'pret' || etat === 'micro' || etat === 'fait') && <button type="button" className="vx-btn main" onClick={demarrer} disabled={etat === 'micro'}><Microphone size={18} weight="fill" /> {etat === 'micro' ? 'Autorise le micro' : etat === 'fait' ? 'Refaire une prise' : 'Enregistrer'}</button>}
        {etat === 'enregistre' && <button type="button" className="vx-btn stop" onClick={() => rec.current?.stop()}><Stop size={18} weight="fill" /> Arrêter ({sec} s)</button>}
        {(etat === 'ecoute' || etat === 'envoi') && prise && <>
          <button type="button" className="vx-btn main" onClick={() => envoyer(prise.blob)} disabled={etat === 'envoi'}><CheckCircle size={18} weight="fill" /> {etat === 'envoi' ? 'Envoi en cours' : 'Garder cette prise'}</button>
          <button type="button" className="vx-btn" onClick={demarrer} disabled={etat === 'envoi'}><ArrowCounterClockwise size={18} /> Recommencer</button>
        </>}
        {(etat === 'pret' || etat === 'fait') && (
          <label className="vx-btn"><UploadSimple size={18} /> Déposer un fichier
            <input type="file" accept="audio/*,video/mp4" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void envoyer(f) }} />
          </label>
        )}
      </div>
      <p role="status" style={{ ...st.note, color: msg ? 'var(--danger-text)' : 'var(--text-2)', minHeight: 19 }}>
        {msg ?? (etat === 'fait' ? 'Prise gardée. Elle servira aux prochaines vidéos.' : etat === 'envoi' ? 'Ta prise part dans ton espace privé.' : '')}
      </p>
    </section>
  )
}

function Prise({ p, active, onDeleted }: { p: PriseVoix; active: boolean; onDeleted: () => Promise<void> }) {
  const { confirm, dialog } = useConfirm()
  const [busy, setBusy] = useState(false), [err, setErr] = useState<string | null>(null)
  return (
    <div className="vx-prise">
      {dialog}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>Prise du {date(p.at)}{active ? ' (utilisée)' : ''}</span>
        <button type="button" className="vx-del" aria-label="Supprimer cette prise" disabled={busy} onClick={async () => {
          if (!await confirm({ title: 'Supprimer cette prise ?', message: active ? 'Elle est utilisée pour les vidéos. La prise précédente la remplacera, s’il y en a une.' : 'Elle sera effacée pour de bon.', confirmLabel: 'Supprimer', danger: true })) return
          setBusy(true); const r = await supprimerPrise(p.path); if (r.error) { setErr(r.error); setBusy(false) } else await onDeleted()
        }}><Trash size={16} /></button>
      </div>
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      {p.url && <audio controls preload="none" src={p.url} style={{ width: '100%' }} />}
      {err && <span role="alert" style={{ fontSize: 12.5, color: 'var(--danger-text)' }}>{err}</span>}
    </div>
  )
}

/** Prises de voix, chargées quand l'espace YouTube s'ouvre. */
export function usePrises(actif: boolean) {
  const [prises, setPrises] = useState<PriseVoix[] | null>(null), [erreur, setErreur] = useState<string | null>(null)
  const recharger = useCallback(async () => {
    try { const r = await listerPrises(); setPrises(r.prises); setErreur(r.error ?? null) } catch { setPrises([]); setErreur('Impossible de lire tes prises pour l’instant. Recharge la page.') }
  }, [])
  useEffect(() => { if (actif && prises === null) void recharger() }, [actif, prises, recharger])
  return { prises, erreur, recharger }
}

const CSS = `
.vx-tons{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
@media (max-width:760px){.vx-tons{grid-template-columns:minmax(0,1fr)}}
.vx-ton{all:unset;box-sizing:border-box;cursor:pointer;display:flex;flex-direction:column;gap:4px;padding:16px;border-radius:14px;background:var(--tile-bg);border:2px solid transparent;min-width:0}
.vx-ton:hover{border-color:var(--line-soft)}
.vx-ton.on{border-color:var(--accent-text);background:var(--accent-bg)}
.vx-ton:focus-visible,.vx-btn:focus-visible,.vx-btn:focus-within,.vx-del:focus-visible{outline:2px solid var(--accent-text);outline-offset:2px}
.vx-ton b{font-size:15px;color:var(--text)}
.vx-ton span{font-size:13px;color:var(--text-2);line-height:1.4}
.vx-ton em{font-style:normal;font-size:12.5px;font-weight:600;color:var(--text-3);margin-top:auto;padding-top:6px}
.vx-ton em.ok{color:var(--accent-text)}
.vx-texte{margin:0;font-size:21px;line-height:1.6;color:var(--text);padding:22px 24px;border-radius:14px;background:var(--tile-bg);border:2px solid transparent;text-wrap:pretty}
.vx-texte.live{border-color:var(--accent-text)}
@media (max-width:760px){.vx-texte{font-size:18px;padding:18px}}
.vx-jauge{height:8px;border-radius:8px;background:var(--tile-bg);overflow:hidden}
.vx-jauge span{display:block;height:100%;width:100%;background:var(--accent-text);transform:scaleX(0);transform-origin:0 50%}
.vx-btn{appearance:none;font:inherit;position:relative;cursor:pointer;display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 18px;border-radius:12px;border:0;background:var(--tile-bg);color:var(--text);font-size:14px;font-weight:600}
.vx-btn.main{background:var(--accent-text);color:var(--panel-bg)}
.vx-btn.stop{background:var(--danger-bg);color:var(--danger-text)}
.vx-btn:disabled{opacity:.6;cursor:default}
.vx-btn input{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%}
.vx-prise{display:flex;flex-direction:column;gap:8px;padding:12px 14px;border-radius:12px;background:var(--tile-bg)}
.vx-del{all:unset;cursor:pointer;width:36px;height:36px;display:grid;place-items:center;border-radius:10px;color:var(--text-3)}
.vx-del:hover{color:var(--danger-text)}
`
const st: Record<string, React.CSSProperties> = {
  col: { display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 },
  title: { margin: 0, fontFamily: 'inherit', fontSize: 15, fontWeight: 700, color: 'var(--text)' },
  note: { margin: 0, fontSize: 13, color: 'var(--text-3)', lineHeight: 1.5 },
}
