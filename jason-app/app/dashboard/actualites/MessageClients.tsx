'use client'

// Le message prêt à envoyer aux clients du pro (25/12/2026, maquette validée par
// Jason) : un seul bouton, partage du téléphone ou copie sur ordinateur.
import { useEffect, useState } from 'react'
import { Copy, ShareNetwork } from '@phosphor-icons/react/dist/ssr'

export default function MessageClients({ texte, dire }: { texte: string; dire: (texte: string) => void }) {
  const [tel, setTel] = useState(false)
  useEffect(() => { setTel(typeof navigator.share === 'function' && window.matchMedia('(pointer: coarse)').matches) }, [])

  const envoyer = async () => {
    if (tel) {
      try { await navigator.share({ text: texte }); return } catch (e) { if ((e as Error)?.name === 'AbortError') return }
    }
    try { await navigator.clipboard.writeText(texte); dire('Message copié. Colle-le dans WhatsApp ou un e-mail.') } catch { dire('Le message n’a pas pu être copié') }
  }

  return (
    <section className="jo-ms">
      <h3>À envoyer à tes clients</h3>
      <p>Tu peux le changer avant de l&apos;envoyer.</p>
      <div>{texte}</div>
      <button type="button" className="jc-cta g" style={{ color: '#fff' }} onClick={envoyer}>{tel ? <><ShareNetwork size={16} weight="bold" />Envoyer</> : <><Copy size={16} weight="bold" />Copier le message</>}</button>
    </section>
  )
}
