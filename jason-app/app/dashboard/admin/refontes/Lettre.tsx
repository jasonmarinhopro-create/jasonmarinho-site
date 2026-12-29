'use client'
// Le message au client, comme la lettre qu'il va recevoir : on relit, on retouche, on envoie.
import { useState } from 'react'
import { Copy, Handshake, PaperPlaneTilt } from '@phosphor-icons/react/dist/ssr'
import { Fenetre, Interrupteur } from '@/components/mf/form'
import { useToast } from '@/components/ui/Toast'
import { messageInvitation, TEL_JASON } from '@/lib/refonte/regles'
import { avecParrainage } from '@/lib/refonte/suivi'
import { envoyerInvitation } from './actions'
import type { Detail, Faire } from './types'

export default function Lettre({ d, parrainage, faire, occupe, fermer }: { d: Detail; parrainage: string | null; faire: Faire; occupe: boolean; fermer: () => void }) {
  const toast = useToast()
  const [t, setT] = useState(() => { const m = messageInvitation({ prenom: d.prenom, creation: d.creation, url: d.page }); return parrainage ? avecParrainage(m, parrainage, true) : m })
  return <Fenetre title={`Ta lettre à ${d.prenom}`} sous="Clique dans le texte pour le changer." onClose={fermer} width={680}>
    <div className="lt-f"><div className="lt-p">
      <div className="lt-e"><span>À <b>{d.prenom}</b>, {d.email}<br />{d.creation ? 'Ton compte Airbnb et mon invitation' : 'Pour mettre ton annonce en ligne'}</span>
        <svg viewBox="0 0 48 48" aria-hidden><rect width="48" height="48" rx="8" fill="#004C3F" /><circle cx="24" cy="28" r="9" fill="none" stroke="#fff" strokeWidth="4" /><path d="m15 15 9-7 9 7" fill="none" stroke="#F2BE3D" strokeWidth="4" /></svg></div>
      <textarea aria-label="Message au client" maxLength={4000} value={t} onChange={e => setT(e.target.value)} />
      <p className="lt-s">Jason<small>Guidhôte, {TEL_JASON}</small></p>
    </div></div>
    <div className="lt-b">
      {d.creation && parrainage && <Interrupteur Icon={Handshake} t="Avec mon lien de parrainage" s="Le message dit qu’Airbnb peut te verser une prime." on={t.includes(parrainage)} onChange={v => setT(m => avecParrainage(m, parrainage, v))} />}
      <div className="lt-a"><button className="hh-cta y" disabled={occupe || t.trim().length < 30} onClick={async () => { if (await faire(() => envoyerInvitation(d.id, t), `Lettre envoyée à ${d.prenom}`)) fermer() }}><PaperPlaneTilt size={18} weight="bold" />{d.invitation_at ? 'Renvoyer' : 'Envoyer'} à {d.prenom}</button>
        <button className="hh-cta l" onClick={async () => { try { await navigator.clipboard.writeText(t); toast.success('Message copié') } catch { toast.error('La copie n’a pas marché. Réessaie.') } }}><Copy size={17} />Copier</button></div>
    </div>
  </Fenetre>
}
