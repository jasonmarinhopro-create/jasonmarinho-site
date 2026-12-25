'use client'
// Partenaires & outils (25/12/2026, maquette validée par Jason) : un besoin, une
// situation, un seul conseil. Textes et liens : scripts/data/partenaires-besoins.mjs.
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
  ArrowRight, ArrowUpRight, Broom, Buildings, Calculator, CalendarBlank, CalendarCheck, CaretDown, CaretRight, ChartBar, ChartLineUp,
  Check, Copy, CreditCard, Cube, FileText, GlobeHemisphereWest, HandHeart, HouseLine, Lightbulb, LockKey, Sparkle, UsersThree, VideoCamera,
} from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { MfPage } from '@/components/mf/mf'
import type { Besoin, Conseil } from '@/lib/ecosysteme/besoins'
import { MENTION_AFFILIE } from '@/lib/ecosysteme/mention'
import { markStepIfNotYet } from '@/lib/onboarding/client'
import PartenaireSuggestForm from './PartenaireSuggestForm'
import { PT_CSS } from './pt-css'

const ICONES: Record<string, React.ElementType> = {
  calculator: Calculator, 'globe-hemisphere-west': GlobeHemisphereWest, 'credit-card': CreditCard, buildings: Buildings,
  'calendar-check': CalendarCheck, 'chart-line-up': ChartLineUp, 'hand-heart': HandHeart, 'users-three': UsersThree,
}
const CODES: Array<[string, string]> = [
  ['lodgify', "-15 %, jusqu'au 1er octobre 2027"],
  ['legalplace', 'Une réduction sur ta création de société'],
  ['tricolores', '-11 % sur ton adresse de société'],
]
const DEJA: Array<[React.ElementType, string, string, string]> = [
  [FileText, 'Contrat, acompte et caution', 'Signés et payés en ligne', '/dashboard/contrats'],
  [CalendarBlank, 'Tous tes calendriers réunis', 'Airbnb, Booking.com et les autres', '/dashboard/calendrier'],
  [Sparkle, 'Un pro pour le ménage ou les photos', 'Ta demande part aux pros de ta ville', 'https://guidhote.fr/trouver-un-pro?utm_source=app&utm_medium=partenaires'],
]
const COMPARATIFS: Array<[React.ElementType, string, string, string]> = [
  [LockKey, 'Serrures connectées', 'Igloohome, TTLock', 'igloohome-ttlock'],
  [ChartBar, 'Prix automatiques', 'PriceLabs, Beyond, Wheelhouse', 'pricelabs-beyond-wheelhouse'],
  [HouseLine, 'Logiciels de gestion', 'Lodgify, Smoobu', 'lodgify-smoobu'],
  [Broom, 'Suivi des ménages', 'Turno, Properly', 'turnoverbnb-properly'],
  [Cube, 'Plans et visites 3D', 'Matterport, CubiCasa', 'matterport-cubicasa'],
  [VideoCamera, 'Caméras extérieures', 'Ring, Eufy, Reolink', 'ring-eufy-reolink'],
]

export default function PartenairesView({ besoins, conseils }: { besoins: Besoin[]; conseils: Record<string, Conseil> }) {
  const [ib, setIb] = useState(0)
  const [ic, setIc] = useState(0)
  const [plus, setPlus] = useState(false)
  const [suggere, setSuggere] = useState(false)
  const questionRef = useRef<HTMLElement>(null)
  const conseilRef = useRef<HTMLElement>(null)
  useEffect(() => { void markStepIfNotYet('ecosysteme_explored') }, [])

  const b = besoins[ib], c = conseils[b.choix[ic].conseil]
  // Sur téléphone les blocs s'empilent : on amène la suite sous les yeux
  const montrer = (el: HTMLElement | null, block: ScrollLogicalPosition) => {
    if (!el || !window.matchMedia('(max-width:860px)').matches) return
    requestAnimationFrame(() => el.scrollIntoView({ block, behavior: window.matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }))
  }

  return (
    <MfPage>
      <InlineStyle css={PT_CSS} />
      <section className="mf-c mf-hero">
        <div><h1>De quoi as-tu <em>besoin</em>&nbsp;?</h1><p>Choisis, et je te dis quoi prendre. Ou si tu n&apos;as rien à acheter.</p></div>
        <div className="pt-nd" role="group" aria-label="Ton besoin">
          {besoins.map((x, i) => {
            const Icone = ICONES[x.icone] ?? Lightbulb
            return <button key={x.titre} type="button" aria-pressed={i === ib} onClick={() => { setIb(i); setIc(0); montrer(questionRef.current, 'start') }}><Icone size={22} />{x.titre}</button>
          })}
        </div>
      </section>

      <div className="pt-57">
        <section className="mf-c" ref={questionRef}>
          <h2>{b.question}</h2>
          <div className="pt-ch" role="group" aria-label={b.question}>
            {b.choix.map((x, i) => <button key={x.texte} type="button" aria-pressed={i === ic} onClick={() => { setIc(i); montrer(conseilRef.current, 'nearest') }}><span>{x.texte}</span>{i === ic ? <Check size={16} weight="bold" /> : <CaretRight size={16} />}</button>)}
          </div>
          {b.astuce && <p className="pt-as"><Lightbulb size={18} /><span>{b.astuce}{b.source && <>{' '}<a href={b.source.href} target="_blank" rel="noopener">{b.source.nom}</a></>}</span></p>}
        </section>
        <section className="mf-c pt-co" ref={conseilRef} aria-live="polite">
          <small>Mon conseil pour toi</small>
          <div key={c.nom} className="pt-in">
            <div className="pt-nm"><Mono c={c} /><div><h3>{c.nom}</h3><span className="pt-of">{c.offre}</span></div></div>
            <p className="pt-po">{c.pour}</p>
            <p className="mf-p">{c.limite}</p>
            <div className="pt-ac">
              <a className="mf-cta g" href={c.href} target="_blank" rel={c.affilie ? 'sponsored noopener' : 'noopener'}>{c.bouton}<ArrowUpRight size={15} weight="bold" /></a>
              {c.code && <Code code={c.code} />}
              {c.avis && <a className="mf-lk" href={c.avis} target="_blank" rel="noopener">En savoir plus</a>}
            </div>
            <small>{c.affilie ? MENTION_AFFILIE : 'Co-fondé par Jason, sans commission.'}</small>
          </div>
        </section>
      </div>

      <div className="mf-g2">
        <section className="mf-c">
          <h2>Mes codes pour toi</h2>
          <div>{CODES.map(([k, t]) => <div key={k} className="mf-li"><Mono c={conseils[k]} petit /><span className="mf-x">{conseils[k].nom}<small>{t}</small></span><Code code={conseils[k].code!} /></div>)}</div>
          <small>Trois partenaires affiliés. Je peux toucher une commission, tu ne paies pas plus cher.</small>
        </section>
        <section className="mf-c">
          <h2>Déjà dans ton espace</h2>
          <div>
            {DEJA.map(([I, t, d, href]) => {
              const corps = <><span className="mf-ic"><I size={19} /></span><span className="mf-x">{t}<small>{d}</small></span></>
              return href.startsWith('/')
                ? <Link key={t} href={href} prefetch={false} className="mf-li">{corps}<ArrowRight size={16} /></Link>
                : <a key={t} href={href} target="_blank" rel="noopener" className="mf-li">{corps}<ArrowUpRight size={16} /></a>
            })}
          </div>
        </section>
      </div>

      <section className="mf-c">
        <button type="button" className="mf-li" style={{ padding: 0 }} aria-expanded={plus} onClick={() => setPlus(v => !v)}>
          <span className="mf-x"><h2>Serrures, prix, caméras : mes comparatifs</h2><small>Des outils que j&apos;ai comparés pour toi, presque tous sans lien affilié.</small></span>
          <CaretDown size={18} style={{ transition: 'transform .25s', transform: plus ? 'rotate(180deg)' : undefined }} />
        </button>
        {plus && <>
          <div className="pt-cp">{COMPARATIFS.map(([I, t, d, p]) => <a key={p} className="mf-li" href={`https://guidhote.fr/comparatif-${p}`} target="_blank" rel="noopener"><span className="mf-ic"><I size={19} /></span><span className="mf-x">{t}<small>{d}</small></span></a>)}</div>
          {suggere ? <PartenaireSuggestForm /> : <button type="button" className="mf-lk" onClick={() => setSuggere(true)}>Il manque un outil ? Dis-le-moi</button>}
        </>}
      </section>
    </MfPage>
  )
}

function Mono({ c, petit }: { c: Conseil; petit?: boolean }) {
  return <span className={`pt-mo${petit ? ' p' : ''}`} style={{ background: c.couleur }} aria-hidden="true">{c.nom.replace(/^Les /, '')[0]}</span>
}

function Code({ code }: { code: string }) {
  const [copie, setCopie] = useState(false)
  useEffect(() => { if (!copie) return; const t = setTimeout(() => setCopie(false), 1800); return () => clearTimeout(t) }, [copie])
  const copier = async () => { try { await navigator.clipboard.writeText(code); setCopie(true) } catch { /* presse-papiers refusé : le code reste lisible */ } }
  return <button type="button" className="pt-cd" onClick={copier} aria-label={copie ? `Code ${code} copié` : `Copier le code ${code}`}>{copie ? 'Copié' : code}{copie ? <Check size={15} weight="bold" /> : <Copy size={15} />}</button>
}
