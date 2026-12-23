'use client'

// Encart « Fais revenir tes voyageurs en direct » de Mes voyageurs
// (partenariat Brevo du 06/10/2026) : combien de voyageurs directs peuvent
// recevoir une newsletter, export CSV pour Brevo (fait dans le navigateur,
// rien n'est envoyé), lien affilié vers l'e-mail marketing de Brevo.
// Règles : lib/voyageurs/newsletter.ts (plateformes exclues).

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { DownloadSimple, X } from '@phosphor-icons/react/dist/ssr'
import { newsletterAudience, toBrevoCsv, type NewsletterVoyageur } from '@/lib/voyageurs/newsletter'

const BREVO_EMAIL = 'https://get.brevo.com/ui6inugm9ub6'
const HIDE_KEY = 'jm-voyageurs-brevo-hidden'

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n > 1 ? many : one}`

export default function NewsletterCard({ voyageurs, today }: { voyageurs: NewsletterVoyageur[]; today: string }) {
  const [hidden, setHidden] = useState(false)
  useEffect(() => {
    try { if (localStorage.getItem(HIDE_KEY) === '1') setHidden(true) } catch { /* stockage indisponible */ }
  }, [])
  const a = useMemo(() => newsletterAudience(voyageurs), [voyageurs])
  if (hidden) return null

  function hide() {
    setHidden(true)
    try { localStorage.setItem(HIDE_KEY, '1') } catch { /* stockage indisponible */ }
  }

  function exportCsv() {
    const blob = new Blob(['﻿' + toBrevoCsv(a.eligible)], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `voyageurs-directs-${today}.csv`
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const n = a.eligible.length
  return (
    <section className="jr-c jv-nl" aria-labelledby="newsletter-title">
      <span className="big">{n}</span>
      <div className="tx">
        <h2 id="newsletter-title">{n > 1 ? 'voyageurs' : 'voyageur'} à faire revenir en direct</h2>
        <p>{n > 0 ? "Venus chez toi en direct, avec un e-mail. Une lettre par saison (dates libres, tarif fidélité), c'est la réservation la moins chère à obtenir." : "Seuls les voyageurs venus en direct, avec un e-mail, peuvent recevoir ta lettre. Indique « Direct » ou « Driing » dans leur fiche s'ils ont réservé chez toi."}</p>
      </div>
      <div className="ac">
        <button type="button" className="jc-cta g" onClick={exportCsv} disabled={n === 0}><DownloadSimple size={15} weight="bold" />Exporter pour Brevo</button>
        <a href={BREVO_EMAIL} target="_blank" rel="sponsored noopener" className="jc-cta l">Créer mon compte Brevo gratuit</a>
        <small>Lien affilié · 300 e-mails par jour</small>
      </div>
      <details>
        <summary>Qui n&apos;est pas compté, et les règles à respecter</summary>
        <ul>
          {a.platform > 0 && <li>{plural(a.platform, 'voyageur')} d&apos;Airbnb, Booking.com ou Vrbo : les plateformes l&apos;interdisent</li>}
          {a.unknownSource > 0 && <li>{plural(a.unknownSource, 'voyageur')} sans origine : indique « Direct » ou « Driing » dans sa fiche s&apos;il a réservé chez toi</li>}
          {a.noEmail > 0 && <li>{plural(a.noEmail, 'voyageur direct', 'voyageurs directs')} sans e-mail</li>}
          {a.platform + a.unknownSource + a.noEmail === 0 && <li>Tous tes voyageurs directs ont un e-mail.</li>}
        </ul>
        Le fichier est créé dans ton navigateur, rien n&apos;est envoyé. Écris seulement à des voyageurs qui ont pu refuser au moment de la réservation, propose-leur un séjour, laisse un lien de désinscription (Brevo l&apos;ajoute) et ne partage jamais la liste. <Link href="/dashboard/aide/logements-voyageurs/newsletter-voyageurs" style={{ color: 'var(--accent-text)', fontWeight: 600 }}>Le mode d&apos;emploi</Link>.
      </details>
      <button type="button" className="jc-rb x" onClick={hide} aria-label="Masquer cet encart" title="Masquer"><X size={15} weight="bold" /></button>
    </section>
  )
}
