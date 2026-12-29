'use client'
// En haut de chaque commande : où elle en est, qui doit agir, ce que le client a fait
// sur Airbnb, ses demandes et les notes privées de Jason.
import { useState } from 'react'
import { Check } from '@phosphor-icons/react/dist/ssr'
import { etapes, jourLong } from '@/lib/refonte/regles'
import { DEMANDE_MAX, ETAPES_CLIENT, etapesClient, prochaineAction, type Changement } from '@/lib/refonte/suivi'
import { parisToday } from '@/lib/stripe/deposit-window'
import { suivre } from './actions'
import type { Detail } from './RefontesView'

const jour = (iso: string) => jourLong(parisToday(new Date(iso)))

export default function SuiviCommande({ d, faire, occupe }: { d: Detail; occupe: boolean; faire: (f: () => Promise<{ ok: true } | { error: string }>, bien: string) => Promise<boolean> }) {
  const [notes, setNotes] = useState(d.suivi.notes), [demande, setDemande] = useState('')
  const pas = etapes(d), ici = pas.findIndex(p => !p.fait), a = prochaineAction(d, d.suivi), ferme = d.statut === 'remboursee' || !!d.retractation_at
  const changer = (c: Changement, bien: string) => faire(() => suivre(d.id, c), bien)
  // Les demandes en attente d'abord, puis les plus récentes
  const demandes = [...d.suivi.demandes].sort((x, y) => Number(!!x.fait_at) - Number(!!y.fait_at) || y.at.localeCompare(x.at))
  return <section className="hh-c w4">
    <p className="hh-lab">Commande n° {d.numero}, annonce à {d.creation ? 'créer' : 'refaire'}</p>
    <h2 style={{ marginTop: 6 }}>Où tu en es avec {d.prenom}</h2>
    <div className={`re-ac${a.qui === 'toi' ? ' t' : ''}`}>{a.qui && <b>{a.qui === 'toi' ? 'À toi' : `Tu attends ${d.prenom}`}</b>}<span>{a.texte}</span></div>
    {!ferme && <ul className="re-et" aria-label="Étapes de la commande">{pas.map((p, i) => <li key={p.nom} className={p.fait ? 'f' : i === ici ? 'e' : ''}>{p.fait && <Check size={12} weight="bold" />}{p.nom}</li>)}</ul>}
    <div className="re-su">
      <div><h3>Sur Airbnb</h3>
        {etapesClient(d.creation).map(k => { const le = d.suivi.etapes[k]; return <div className="re-li" key={k}><button className="re-k" role="checkbox" aria-checked={!!le} aria-label={ETAPES_CLIENT[k]} disabled={occupe} onClick={() => changer({ type: 'etape', cle: k, fait: !le }, le ? 'Étape retirée' : 'Étape cochée')}>{le && <Check size={14} weight="bold" />}</button><span>{ETAPES_CLIENT[k]}<small>{le ? `Le ${jour(le)}` : 'Pas encore'}</small></span></div> })}
        <div className="re-li"><span style={{ color: 'var(--text-3)' }}>{d.invitation_at ? `Ton message est parti le ${jour(d.invitation_at)}.` : 'Ton message n’est pas encore parti.'} Le client peut cocher lui-même sur sa page.</span></div>
      </div>
      <div><h3>Ses demandes</h3>
        {!demandes.length && <div className="re-li"><span style={{ color: 'var(--text-3)' }}>Aucune pour l’instant. Il peut en écrire depuis sa page.</span></div>}
        {demandes.map(x => <div className={`re-li${x.fait_at ? ' ok' : ''}`} key={x.id}><button className="re-k" role="checkbox" aria-checked={!!x.fait_at} aria-label="Demande traitée" disabled={occupe} onClick={() => changer({ type: 'traiter', id: x.id, fait: !x.fait_at }, x.fait_at ? 'Demande rouverte' : 'Demande traitée')}>{x.fait_at && <Check size={14} weight="bold" />}</button><span>{x.texte}<small>{x.de === 'client' ? 'Écrite sur sa page' : 'Notée par toi'}, le {jour(x.at)}{x.fait_at ? ', traitée' : ''}</small></span></div>)}
        {demandes.some(x => !x.fait_at) && <a className="hh-cta l" href={`mailto:${d.email}?subject=${encodeURIComponent('Ta demande, commande n° ' + d.numero)}`}>Lui répondre par e-mail</a>}
        <textarea aria-label="Noter une demande" maxLength={DEMANDE_MAX} value={demande} onChange={e => setDemande(e.target.value)} placeholder="Il t’a demandé quelque chose par message ? Note-le ici." />
        <button className="hh-cta l" disabled={occupe || demande.trim().length < 3} onClick={async () => { if (await changer({ type: 'demande', texte: demande }, 'Demande notée')) setDemande('') }}>Ajouter</button>
      </div>
      <div><h3>Tes notes</h3><p className="re-s">Toi seul les vois.</p>
        <textarea aria-label="Tes notes" style={{ minHeight: 150 }} maxLength={5000} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Ce que tu veux retenir sur lui ou son logement." />
        <button className="hh-cta g" disabled={occupe || notes.trim() === d.suivi.notes} onClick={() => changer({ type: 'notes', notes }, 'Notes enregistrées')}>Enregistrer</button>
      </div>
    </div>
  </section>
}
