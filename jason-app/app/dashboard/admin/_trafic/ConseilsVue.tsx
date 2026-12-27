'use client'

import type { Conseil } from '@/lib/visibility/trafic'
import { Conseils } from './parts'

export default function ConseilsVue({ l }: { l: Conseil[] }) {
  return (
    <section className="tf-c tf-12">
      <h1 className="tf-t">Mes conseils</h1>
      <p className="tf-txt">{l.length ? 'Du plus utile au moins urgent. Chacun vient d’un chiffre de la période.' : 'Rien d’urgent sur la période. Regarde sur 4 semaines pour un avis plus large.'}</p>
      {l.length > 0 && <div style={{ marginTop: 16 }}><Conseils l={l} tous /></div>}
    </section>
  )
}
