'use client'
// Page du client : ce qu'il a déjà fait sur Airbnb, et ses demandes à Jason.
import { useState } from 'react'
import { Check } from '@phosphor-icons/react/dist/ssr'
import { DEMANDE_MAX, etapesClient, type EtapeClient } from '@/lib/refonte/suivi'
import { suivreCommande } from '../actions'

const NOMS: Record<EtapeClient, string> = { compte: 'J’ai créé mon compte Airbnb', annonce: 'J’ai créé mon annonce et bloqué mon calendrier', cohote: 'J’ai invité Jason comme co-hôte' }

export default function MonSuivi({ jeton, creation, etapes, demandes, inviter }: { jeton: string; creation: boolean; inviter: boolean; etapes: Partial<Record<EtapeClient, string>>; demandes: Array<{ id: string; texte: string; fait: boolean }> }) {
  const [envoi, setEnvoi] = useState(false), [erreur, setErreur] = useState(''), [texte, setTexte] = useState('')
  async function aller(c: Parameters<typeof suivreCommande>[1]) {
    setEnvoi(true); setErreur('')
    const r = await suivreCommande(jeton, c).catch(() => ({ error: 'Vérifie ta connexion et réessaie.' }))
    setEnvoi(false)
    if ('error' in r) { setErreur(r.error); return false }
    return true
  }
  return <>
    {inviter && <section className="rf-c np"><h3>Où tu en es sur Airbnb</h3>
      <p className="rf-t">{creation ? 'Je t’envoie les étapes par e-mail. Coche au fur et à mesure, je suis prévenu.' : 'Coche dès que c’est fait, je suis prévenu.'}</p>
      <div>{etapesClient(creation).map(k => <div className="rf-eq" key={k}><span>{NOMS[k]}</span>{etapes[k] ? <b style={{ display: 'inline-flex', gap: 6, alignItems: 'center', fontWeight: 600, color: 'var(--g)' }}><Check size={16} weight="bold" />Fait</b> : <button type="button" className="rf-cp" disabled={envoi} aria-label={`C’est fait : ${NOMS[k]}`} onClick={() => aller({ type: 'etape', cle: k })}>C’est fait</button>}</div>)}</div>
    </section>}
    <section className="rf-c np"><h3>Une question, une demande ?</h3>
      {demandes.map(d => <div className="rf-eq" key={d.id}><span className="rf-tx" style={{ flex: '1 1 240px', minWidth: 0 }}>{d.texte}</span><span className="rf-s">{d.fait ? 'Traitée' : 'Reçue'}</span></div>)}
      <label htmlFor="rf-dem">Écris-moi ici, je te réponds par e-mail.</label>
      <textarea id="rf-dem" maxLength={DEMANDE_MAX} value={texte} onChange={e => setTexte(e.target.value)} />
      {erreur && <p className="rf-e" role="alert">{erreur}</p>}
      <button type="button" className="rf-b c" disabled={envoi || texte.trim().length < 3} onClick={async () => { if (await aller({ type: 'demande', texte })) setTexte('') }}>{envoi ? 'Envoi…' : 'Envoyer'}</button>
    </section>
  </>
}
