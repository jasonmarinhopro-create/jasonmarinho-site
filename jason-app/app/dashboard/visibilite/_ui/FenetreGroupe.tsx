'use client'

import { useState } from 'react'
import { ArrowSquareOut } from '@phosphor-icons/react/dist/ssr'
import { Fenetre } from '@/components/mf/form'
import { groupOpenUrl } from '@/lib/pros/groupes-clients'
import { membres } from '@/lib/voyageurs-direct/groupes'
import { setGroupMembership } from '../../communaute/actions'
import type { GroupeTv } from './donnees'

/** Un groupe à rejoindre : l'ouvrir, ou dire qu'on en fait déjà partie */
export default function FenetreGroupe({ g, onClose, rejoindre, onErreur }: { g: GroupeTv; onClose: () => void; rejoindre: (id: string, on: boolean) => void; onErreur: (e: string) => void }) {
  const [ouvert, setOuvert] = useState(false)
  async function membre() {
    rejoindre(g.id, true); onErreur(''); onClose()
    const r = await setGroupMembership(g.id, 'joined').catch(() => ({ error: 'x' }))
    if ('error' in r && r.error) { rejoindre(g.id, false); onErreur('Pas enregistré. Réessaie dans un instant.') }
  }
  return (
    <Fenetre title={g.nom} onClose={onClose}>
      <div className="tv-w">
        <p className="mf-p">{ouvert ? 'As-tu demandé à rejoindre ce groupe ?' : `${membres(g.membres) ? `${membres(g.membres)}. ` : ''}${g.prive ? 'Groupe privé : l’administrateur doit accepter ta demande.' : 'L’administrateur doit parfois accepter ta demande.'}`}</p>
        <div className="tv-act">
          {ouvert ? <button type="button" className="mf-cta" onClick={membre}>Oui, c’est fait</button>
            : <a className="mf-cta g" href={groupOpenUrl(g.id, 'hote')} target="_blank" rel="noopener" onClick={() => setOuvert(true)}><ArrowSquareOut size={18} />Ouvrir le groupe</a>}
          <button type="button" className="tv-t" onClick={ouvert ? onClose : membre}>{ouvert ? 'Pas encore' : 'J’en fais déjà partie'}</button>
        </div>
      </div>
    </Fenetre>
  )
}
