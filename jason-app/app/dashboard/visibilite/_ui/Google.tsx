'use client'

// « Google » : y as-tu droit ? Puis un seul point à corriger, ou quoi faire à la place.
import { useState } from 'react'
import Link from 'next/link'
import { CaretRight, ClockCounterClockwise, MagnifyingGlass, MapPin, MegaphoneSimple, TextAa } from '@phosphor-icons/react/dist/ssr'
import { REGLE_GOOGLE, restants, TYPES_GOOGLE, type FicheGoogle, type TypeGoogle } from '@/lib/voyageurs-direct/google'
import { choisirTypeGoogle, pointCorrige, verifierFiche } from '../actions'
import { Rang, Titre } from './bouts'

export interface AncienResultat { id: string; date: string; note: number }
const TEXTE: Record<TypeGoogle, [string, string]> = {
  entier: ['Pas de fiche Google *pour ton logement*.', 'Google réserve les fiches aux lieux qui reçoivent leurs clients sur place, et exclut les maisons de vacances. Une fiche créée quand même peut être retirée.'],
  chambre: ['Tu peux *probablement* avoir une fiche.', 'Tu accueilles toi-même tes clients sur place : c’est ce que Google regarde. C’est lui qui décide au moment de la validation.'],
  agence: ['Une fiche *pour ton bureau*.', 'Google accepte le bureau qui gère les locations, pas chaque logement.'],
}

export default function Google({ depart, fiche: initiale, lien, exemple, anciens }: { depart: TypeGoogle; fiche: FicheGoogle | null; lien: string; exemple: string; anciens: AncienResultat[] }) {
  const [type, setType] = useState(depart)
  const [fiche, setFiche] = useState(initiale)
  const [url, setUrl] = useState(initiale ? '' : lien)
  const [err, setErr] = useState('')
  const [attend, setAttend] = useState(false)

  async function choisir(t: TypeGoogle) {
    const avant = type
    setType(t); setErr('')
    const r = await choisirTypeGoogle(t).catch(() => ({ error: 'x' }))
    if (r.error) { setType(avant); setErr('Ton choix n’a pas été gardé. Réessaie.') }
  }
  async function verifier(lien: string) {
    if (attend) return
    setAttend(true); setErr('')
    const r: Awaited<ReturnType<typeof verifierFiche>> = await verifierFiche(lien, type).catch(() => ({ error: 'La vérification n’a pas abouti. Réessaie.' }))
    setAttend(false)
    if (r.fiche) { setFiche(r.fiche); setUrl('') } else setErr(r.error ?? 'Réessaie.')
  }
  async function corrige(titre: string) {
    const avant = fiche
    if (!avant) return
    setFiche({ ...avant, faits: [...avant.faits, titre] }); setErr('')
    const r = await pointCorrige(titre).catch(() => ({ error: 'x' }))
    if (r.error) { setFiche(avant); setErr('Pas enregistré. Réessaie dans un instant.') }
  }

  const reste = fiche ? restants(fiche) : []
  const p = reste[0]
  const formulaire = (
    <form onSubmit={e => { e.preventDefault(); void verifier(url) }} style={{ display: 'grid', gap: 12 }}>
      <div className="tv-champ"><MapPin size={20} /><input className="no-ring" inputMode="url" value={url} onChange={e => setUrl(e.target.value)} placeholder="Colle le lien Google Maps" aria-label="Lien Google Maps de la fiche" /></div>
      {err && <p className="mf-err" role="alert">{err}</p>}
      {(!fiche || url) && <div className="tv-act"><button type="submit" className={`mf-cta${fiche ? ' l' : ''}`} disabled={attend || !url.trim()}>{attend ? 'Je lis la fiche…' : 'Vérifier ma fiche'}</button></div>}
    </form>
  )
  return (
    <div className="mf-g2 tv-g">
      <section className="mf-c mf-hero tv-hero">
        <div><p className="tv-lab">Google</p><Titre>{TEXTE[type][0]}</Titre><p>{TEXTE[type][1]}</p></div>
        <div><p className="tv-lab">Ce que tu loues</p><div className="fm-p" role="group" aria-label="Ce que tu loues">{TYPES_GOOGLE.map(t => <button key={t.v} type="button" className={type === t.v ? 'on' : ''} aria-pressed={type === t.v} onClick={() => choisir(t.v)}>{t.t}</button>)}</div>
          {type === 'entier' && err && <p className="mf-err" role="alert">{err}</p>}</div>
      </section>
      {type === 'entier' ? (
        <section className="mf-c"><p className="tv-lab">À la place</p><h2>Sois trouvé sans fiche</h2>
          <div className="tv-l">
            <Rang long Icon={TextAa} t="Mets la ville dans le nom de ta page" s={`« ${exemple} » sur ta page de réservation, écrit pareil partout.`} />
            <Rang long Icon={MagnifyingGlass} t="Cherche ton logement sur Google" s="S’il est sur un site de réservation relié à Google, il peut déjà apparaître." />
            <Rang long Icon={MegaphoneSimple} t="Mise sur les groupes et les anciens voyageurs" s="Ce sont les deux gestes que tu maîtrises toi-même." />
          </div>
          <Link href="/dashboard/visibilite" className="mf-lk">Voir mes nuits à remplir</Link></section>
      ) : !fiche ? (
        <section className="mf-c"><p className="tv-lab">Tu as déjà une fiche ?</p><h2>Je te dis quoi corriger en premier</h2><p className="mf-p">Ouvre-la sur Google Maps, touche « Partager », puis colle le lien ici.</p>{formulaire}
          <small>Pas encore de fiche ? <a href="https://business.google.com/create" target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline', textUnderlineOffset: 2 }}>Demande-la à Google</a>, c’est gratuit.</small></section>
      ) : (
        <section className="mf-c">
          <p className="tv-lab">{fiche.nom || 'Ta fiche'}{p && ', un point à la fois'}{fiche.faits.length > 0 && `, ${fiche.faits.length} déjà corrigé${fiche.faits.length > 1 ? 's' : ''}`}</p>
          {p ? <><h2>{p.titre}</h2><p className="mf-p">{p.texte}{p.lien && <> <a href={p.lien.href} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline', textUnderlineOffset: 2 }}>{p.lien.label}</a></>}</p>
            <div className="tv-act"><button type="button" className="mf-cta" onClick={() => corrige(p.titre)}>C’est corrigé</button></div></>
            : <><h2>Plus rien à corriger pour l’instant</h2><p className="mf-p">Google met parfois quelques jours à afficher tes changements. Tu peux ensuite revérifier ta fiche.</p>
              <button type="button" className="mf-lk" disabled={attend} onClick={() => verifier(fiche.url)}>{attend ? 'Je lis la fiche…' : 'Revérifier ma fiche'}</button></>}
          <p className="tv-lab" style={{ marginTop: 12 }}>Vérifier une autre fiche</p>{formulaire}
        </section>
      )}
      {anciens.length > 0 && (
        <section className="mf-c tv-large"><p className="tv-lab">Tes anciens résultats</p>
          <div className="tv-l">{anciens.map(a => <Link key={a.id} prefetch={false} href={`/dashboard/audit-gbp/resultats/${a.id}`} className="mf-li tv-r"><span className="mf-ic"><ClockCounterClockwise size={19} /></span><span className="mf-x"><b>Vérification du {a.date}</b><small>{a.note} sur 100</small></span><CaretRight size={16} /></Link>)}</div></section>
      )}
      <small className="tv-large tv-src" style={{ margin: '0 4px' }}>Source : <a href={REGLE_GOOGLE} target="_blank" rel="noopener noreferrer">règles de Google sur les fiches d’établissement</a></small>
    </div>
  )
}
