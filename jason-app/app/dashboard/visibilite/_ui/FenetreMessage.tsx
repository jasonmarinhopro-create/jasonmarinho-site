'use client'

// Le message prêt : on le lit, on le retouche, on le copie, puis l'app demande
// si c'est fait. Rien n'est envoyé d'ici.
import { useMemo, useState } from 'react'
import { ChatCircleText, Copy, EnvelopeSimple } from '@phosphor-icons/react/dist/ssr'
import { Erreur, Fenetre, Jour } from '@/components/mf/form'
import { groupOpenUrl } from '@/lib/pros/groupes-clients'
import { libelleStyles, message, messageAncien, type Statut, type Style } from '@/lib/voyageurs-direct/message'
import type { Nuits } from '@/lib/voyageurs-direct/nuits'
import { saveFacebookPost } from '../../communaute/actions'
import { garderStatut, nePlusProposer } from '../actions'
import type { DonneesTv, LogementTv } from './donnees'
import type { Attente, Cible } from './useVoyageurs'

export const DRIING = 'https://www.driing.co/?utm_source=guidhote.fr&utm_medium=app&utm_campaign=trouver-voyageurs'
const CNIL = 'https://www.cnil.fr/fr/la-prospection-commerciale-par-courrier-electronique-sms-mms-et-automate-dappel'

export default function FenetreMessage({ d, l, sel: choisies, cible, reprise, rejoint, onClose, onAttente, onFait }: {
  d: DonneesTv; l: LogementTv; sel: Nuits | null; cible: Cible; reprise: Attente | null; rejoint: boolean
  onClose: () => void; onAttente: (a: Omit<Attente, 't'>) => void; onFait: (sel: Nuits | null) => void
}) {
  // Ouverte sans nuits choisies (onglet Groupes, calendrier inconnu) : on les demande ici
  const [du, setDu] = useState(''), [au, setAu] = useState('')
  const sel = useMemo(() => choisies ?? (du && au > du ? { du, au } : null), [choisies, du, au])
  const ancien = cible.type === 'voyageur' ? d.anciens.find(a => a.id === cible.id) : undefined
  const groupe = cible.type === 'groupe' ? d.groupes[cible.id] : undefined
  const [post, setPost] = useState(() => d.posts.find(p => p.logementId === (l.id || null)) ?? d.posts.find(p => !p.logementId) ?? null)
  // Un texte différent d'une publication à l'autre
  const [style, setStyle] = useState<Style | 3>(() => (d.actions.filter(a => a.type === 'groupe').length % 3) as Style)
  const [statut, setStatut] = useState<Statut | null>(d.statut)
  const [ecrit, setEcrit] = useState<string | null>(reprise?.texte ?? null)
  const [etape, setEtape] = useState<0 | 1>(reprise ? 1 : 0)
  const [err, setErr] = useState('')
  const [garde, setGarde] = useState<'' | 'non' | 'ok'>('')
  const auto = useMemo(() => (ancien ? messageAncien(ancien.prenom, ancien, l, sel, d.today) : style === 3 ? post?.texte ?? '' : message(l, sel, style, statut)), [ancien, l, sel, d.today, style, post, statut])
  const texte = ecrit ?? auto
  const styles = libelleStyles(sel)

  async function copier() {
    if (!ancien && !sel && style !== 3 && texte.includes('(tes dates)')) { setErr('Choisis d’abord l’arrivée et le départ.'); return }
    // Le groupe s'ouvre dans le même geste : après une attente, le navigateur bloquerait l'onglet
    const copie = navigator.clipboard?.writeText(texte) ?? Promise.reject(new Error('presse-papiers'))
    onAttente({ cible, logementId: l.id, sel, texte })
    if (groupe) window.open(groupOpenUrl(groupe.id, 'hote'), '_blank', 'noopener')
    try { await copie; setErr('') } catch { setErr('La copie n’a pas marché : reviens au message et copie-le à la main.') }
    setEcrit(texte); setEtape(1)
  }
  async function choisirStatut(s: Statut) {
    setStatut(s); setEcrit(null)
    const r = await garderStatut(s).catch(() => ({ error: 'x' }))
    if (r.error) setErr('Ton choix n’a pas été gardé pour la prochaine fois.')
  }
  async function garder() {
    setGarde('ok')
    const r = await saveFacebookPost({ postId: post?.id, logementId: post ? post.logementId : l.id || null, title: 'Mon message', content: texte }).catch(() => ({ error: 'x' }))
    if ('error' in r && r.error) { setGarde('non'); return }
    const id = 'postId' in r && r.postId ? r.postId : post?.id
    if (id) setPost({ id, logementId: post ? post.logementId : l.id || null, texte })
  }
  async function jamais() {
    if (!ancien) return
    const r = await nePlusProposer(ancien.id).catch(() => ({ error: 'Pas enregistré. Réessaie.' }))
    if (r.error) setErr(r.error); else onClose()
  }

  if (!ancien && !groupe) return null
  if (etape === 1) return (
    <Fenetre title={ancien ? `As-tu envoyé ton message à ${ancien.prenom} ?` : 'As-tu publié ton message ?'} onClose={onClose}>
      <div className="tv-w">
        {err ? <Erreur>{err}</Erreur> : <p className="mf-p">{ancien ? 'Ton message est copié. Envoie-le depuis ta messagerie : rien ne part d’ici.' : `Ton message est copié. Colle-le dans le groupe, ajoute deux ou trois photos, puis reviens ici.${rejoint ? '' : ' Pas encore accepté dans le groupe ? Touche « Pas encore » : ton message t’attend ici.'}`}</p>}
        {ancien && (ancien.telephone || ancien.email) && (
          <div className="tv-act">
            {ancien.telephone && <a className="mf-lk" href={`sms:${ancien.telephone.replace(/[^\d+]/g, '')}`}><ChatCircleText size={18} />{ancien.telephone}</a>}
            {ancien.email && <a className="mf-lk" href={`mailto:${ancien.email}?subject=${encodeURIComponent('Des nuits libres au logement')}&body=${encodeURIComponent(texte)}`}><EnvelopeSimple size={18} />{ancien.email}</a>}
          </div>
        )}
        <div className="tv-act">
          <button type="button" className="mf-cta" onClick={() => onFait(sel)}>Oui, c’est fait</button>
          <button type="button" className="tv-t" onClick={() => setEtape(0)}>Pas encore</button>
        </div>
      </div>
    </Fenetre>
  )
  return (
    <Fenetre title={ancien ? `Écrire à ${ancien.prenom}` : `Pour « ${groupe!.nom} »`} onClose={onClose}>
      <div className="tv-w">
        {!ancien && (
          <div className="fm-p" role="group" aria-label="Style du message">
            {styles.map((t, i) => <button key={t} type="button" className={style === i ? 'on' : ''} aria-pressed={style === i} onClick={() => { setStyle(i as Style); setEcrit(null) }}>{t}</button>)}
            {post && <button type="button" className={style === 3 ? 'on' : ''} aria-pressed={style === 3} onClick={() => { setStyle(3); setEcrit(null) }}>Mon message</button>}
          </div>
        )}
        {!ancien && !choisies && <div className="fm k"><Jour label="Arrivée" value={du} min={d.today} onChange={x => { setDu(x); setEcrit(null) }} /><Jour label="Départ" value={au} min={du || d.today} onChange={x => { setAu(x); setEcrit(null) }} /></div>}
        <textarea className="tv-txt no-ring" aria-label="Ton message" value={texte} onChange={e => { setEcrit(e.target.value); setGarde('') }} />
        {!ancien && ecrit !== null && ecrit !== post?.texte && garde !== 'ok' && <button type="button" className="tv-t" onClick={garder}>{garde === 'non' ? 'Pas gardé, réessayer' : 'Garder mon texte pour la prochaine fois'}</button>}
        {garde === 'ok' && <small role="status">Gardé dans « Mon message ».</small>}
        {!ancien && !statut && (
          <div className="tv-q"><b style={{ fontWeight: 600 }}>Tu loues comme particulier ou professionnel ?</b><small>La loi demande de l’écrire dans l’annonce.</small>
            <div className="fm-p"><button type="button" onClick={() => choisirStatut('particulier')}>Particulier</button><button type="button" onClick={() => choisirStatut('professionnel')}>Professionnel</button></div></div>
        )}
        {err && <Erreur>{err}</Erreur>}
        <div className="tv-act"><button type="button" className="mf-cta" onClick={copier} disabled={!texte.trim()}><Copy size={18} />{ancien ? 'Copier le message' : 'Copier et ouvrir le groupe'}</button></div>
        {ancien ? (
          <><small className="tv-src">Écris seulement à quelqu’un qui savait, à son séjour, que tu pourrais lui réécrire. <a href={CNIL} target="_blank" rel="noopener noreferrer">La règle, par la CNIL</a></small>
            <button type="button" className="tv-t" onClick={jamais}>Ne plus me proposer {ancien.prenom}</button></>
        ) : !l.lien && !l.mp && <small className="tv-src">Pas de page de réservation ? <a href={DRIING} target="_blank" rel="noopener noreferrer">Crée la tienne sur Driing</a>, sans commission. Je suis co-fondateur.</small>}
      </div>
    </Fenetre>
  )
}
