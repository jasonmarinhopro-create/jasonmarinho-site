import { URGENCES } from '@/lib/sos/scenarios'

/** Numéros d'urgence : visibles par tous, même en formule gratuite */
export default function Urgences() {
  return (
    <section className="so-c so-w">
      <h2 className="so-lab">Quelqu’un est en danger ?</h2>
      <div className="so-u">
        {URGENCES.map(u => <a key={u.num} href={u.lien} aria-label={`${u.num}, ${u.nom}`}><b>{u.num}</b>{u.nom}</a>)}
      </div>
      <p className="so-n">Numéros gratuits en France. Au Portugal et dans l’Union européenne : 112. Au Québec : 911.</p>
    </section>
  )
}
