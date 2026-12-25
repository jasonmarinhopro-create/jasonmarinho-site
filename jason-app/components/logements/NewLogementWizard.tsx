'use client'

import { useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, Barn, Bathtub, Bed, Buildings, Couch, Door, DotsThreeCircle, House, HouseLine, MapPin, SwimmingPool, Users } from '@phosphor-icons/react/dist/ssr'
import { Compteur, EnPlus, Erreur, Fenetre, Ligne, Pastilles, Question } from '@/components/mf/form'
import { SOURCE_FG } from '@/app/dashboard/logements/[id]/IcalSyncSection'
import { createLogement, type LogementData } from '@/app/dashboard/logements/actions'
import { COUNTRIES, ACTIVE_COUNTRIES, type CountryCode } from '@/lib/countries'

const TYPE_ICONS = { gite: Barn, 'chambres-hotes': Bed, appartement: Buildings, studio: Couch, maison: House, villa: SwimmingPool, autre: DotsThreeCircle } as const

const ETAPES = [
  ['Ton logement', 'Son nom et son adresse suffisent pour commencer.'],
  ['Qui peut-il accueillir ?', 'Repris dans tes contrats et tes messages.'],
  ['Relie ton calendrier', 'Tes réservations arrivent toutes seules, et les ménages se planifient.'],
] as const

/**
 * Création d'un logement en 3 écrans (19/11/2026, maquette validée par Jason :
 * « un énorme formulaire horrible, reprendre le principe des pros »).
 * 1. Nom, type, adresse, pays  2. Capacité  3. Calendriers (on peut passer).
 * Le reste (accès, tarifs, règles, contrat…) se complète ensuite dans la fiche
 * du logement, ouverte juste après la création. Même action createLogement
 * qu'avant : mêmes champs en base, liens iCal synchronisés à la création.
 */
export default function NewLogementWizard({ base, typeLabels, onClose }: {
  base: LogementData
  typeLabels: Record<string, string>
  onClose: () => void
}) {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [f, setF] = useState<LogementData>({ ...base, capacite_max: base.capacite_max > 1 ? base.capacite_max : 2, nb_chambres: base.nb_chambres ?? 1, nb_lits: base.nb_lits ?? 1, nb_sdb: base.nb_sdb ?? 1 })
  const [error, setError] = useState('')
  const [pending, start] = useTransition()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !pending) onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose, pending])

  const set = <K extends keyof LogementData>(k: K, v: LogementData[K]) => setF(prev => ({ ...prev, [k]: v }))

  function next() {
    setError('')
    if (step === 0) {
      if (!f.nom.trim()) { setError('Donne un nom à ton logement.'); return }
      if (!f.adresse.trim()) { setError('Indique son adresse.'); return }
    }
    if (step === 1 && f.capacite_max < 1) { setError('Au moins 1 personne.'); return }
    setStep(s => s + 1)
  }

  function create(withCalendars: boolean) {
    setError('')
    const icals = ['ical_airbnb', 'ical_booking', 'ical_vrbo', 'ical_autre'] as const
    const data: LogementData = { ...f }
    for (const k of icals) {
      const v = (withCalendars ? (f[k] ?? '') : '').trim()
      if (v && !/^(https?|webcal):\/\//i.test(v)) { setError('Un lien de calendrier doit commencer par https://'); return }
      data[k] = v || null
    }
    start(async () => {
      const res = await createLogement(data)
      if (res.error || !res.id) { setError(res.error ?? 'Création impossible pour le moment.'); return }
      router.push(`/dashboard/logements/${res.id}`)
    })
  }

  const ical = (k: 'ical_airbnb' | 'ical_booking' | 'ical_vrbo' | 'ical_autre', label: string, logo: { lettre: string; couleur: string }, placeholder: string) => (
    <Ligne logo={logo} label={label} large rempli={/^(https?|webcal):\/\//i.test((f[k] ?? '').trim())}>
      <input type="url" inputMode="url" value={f[k] ?? ''} onChange={e => set(k, e.target.value)} placeholder={placeholder} />
    </Ligne>
  )

  return (
    <Fenetre title={ETAPES[step][0]} sous={ETAPES[step][1]} etape={[step + 1, 3]} onClose={() => { if (!pending) onClose() }} width={580}>
      <form noValidate onSubmit={e => { e.preventDefault(); if (pending) return; if (step < 2) next(); else create(true) }}>
        {step === 0 && (
          <div className="fm">
            <Ligne Icon={HouseLine} label="Son nom" large><input autoFocus value={f.nom} onChange={e => set('nom', e.target.value)} placeholder="Villa les Pins, Studio du Port…" /></Ligne>
            <Ligne Icon={MapPin} label="Son adresse" large><input value={f.adresse} onChange={e => set('adresse', e.target.value)} placeholder="12 rue de la Paix, 75001 Paris" autoComplete="street-address" /></Ligne>
            <Question t="Quel type de logement ?">
              <div className="fm-i">
                {Object.entries(typeLabels).map(([key, lbl]) => {
                  const Icon = TYPE_ICONS[key as keyof typeof TYPE_ICONS] ?? House, on = f.type_logement === key
                  return <button key={key} type="button" className={on ? 'on' : ''} aria-pressed={on} onClick={() => set('type_logement', key as LogementData['type_logement'])}><Icon size={24} weight={on ? 'fill' : 'regular'} />{lbl}</button>
                })}
              </div>
            </Question>
            {ACTIVE_COUNTRIES.length > 1 && <Pastilles<CountryCode> label="Dans quel pays ?" value={(f.pays ?? 'FR') as CountryCode} onChange={v => set('pays', v)} choix={ACTIVE_COUNTRIES.map(c => ({ v: c, t: COUNTRIES[c].name }))} />}
          </div>
        )}

        {step === 1 && (
          <div className="fm" style={{ gridTemplateColumns: 'minmax(0,1fr)' }}>
            <Compteur Icon={Users} label="Voyageurs" value={f.capacite_max || null} min={1} max={50} onChange={n => set('capacite_max', n ?? 0)} />
            <Compteur Icon={Door} label="Chambres" value={f.nb_chambres} max={50} onChange={n => set('nb_chambres', n)} />
            <Compteur Icon={Bed} label="Lits" value={f.nb_lits} max={50} onChange={n => set('nb_lits', n)} />
            <Compteur Icon={Bathtub} label="Salles de bain" value={f.nb_sdb} max={50} onChange={n => set('nb_sdb', n)} />
          </div>
        )}

        {step === 2 && (
          <div className="fm">
            {ical('ical_airbnb', 'Lien Airbnb', { lettre: 'A', couleur: SOURCE_FG.airbnb }, 'https://www.airbnb.fr/calendar/ical/…')}
            {ical('ical_booking', 'Lien Booking.com', { lettre: 'B', couleur: SOURCE_FG.booking }, 'https://ical.booking.com/v1/…')}
            <EnPlus t="Vrbo, Abritel ou une autre plateforme" ouvert={!!(f.ical_vrbo || f.ical_autre)}>
              {ical('ical_vrbo', 'Lien Vrbo ou Abritel', { lettre: 'V', couleur: SOURCE_FG.vrbo }, 'https://www.vrbo.com/icalendar/…')}
              {ical('ical_autre', 'Autre lien', { lettre: '+', couleur: SOURCE_FG.autre }, 'https://…')}
            </EnPlus>
            <EnPlus t="Où trouver ces liens ?">
              <p className="fm-a"><b>Airbnb</b> : Calendrier, ton annonce, Disponibilités, Synchroniser les calendriers, Exporter le calendrier.</p>
              <p className="fm-a"><b>Booking.com</b> : extranet, Tarifs et disponibilités, Synchroniser les calendriers, Exporter.</p>
              <p className="fm-a"><Link href="/dashboard/aide/logements-voyageurs/synchroniser-airbnb-ical" target="_blank">Le guide pas à pas</Link></p>
            </EnPlus>
          </div>
        )}

        <div style={{ marginTop: 14 }}>
          {error && <Erreur>{error}</Erreur>}
          <div className="fm-b">
            <button type="submit" className="mf-cta" disabled={pending}>{step < 2 ? <>Continuer<ArrowRight size={16} weight="bold" /></> : pending ? 'Création…' : 'Créer mon logement'}</button>
            {step === 2 && <button type="button" className="mf-lk" disabled={pending} onClick={() => create(false)}>Le faire plus tard</button>}
            {step > 0 && <button type="button" className="mf-lk" disabled={pending} onClick={() => { setError(''); setStep(st => st - 1) }}><ArrowLeft size={15} weight="bold" />Retour</button>}
          </div>
        </div>
      </form>
    </Fenetre>
  )
}
