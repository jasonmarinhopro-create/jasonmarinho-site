import Link from 'next/link'
import { ArrowRight, ArrowSquareOut, CaretDown, Check, CheckCircle, Clock, Minus, Question, Warning, WarningCircle, X } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { HH_CSS } from '../../hub-css'
import { CARTES_CSS } from '../_ui/cartes-css'
import { aFaireSante, quatreQuestions, type HealthCheck, type HealthLevel } from '@/lib/admin/health'

// État de santé (05/10/2026, refaite le 26/12/2026, maquette validée par
// Jason) : une réponse claire (tout fonctionne, ou voilà quoi faire), quatre
// questions simples, les sauvegardes, la place sur le serveur. Tous les
// contrôles restent lisibles dans « Détail technique », replié.

const ICONE: Record<HealthLevel, typeof Check> = { ok: CheckCircle, warn: Warning, alert: WarningCircle, unknown: Question }

function Bouton({ a, className }: { a: { href: string; label: string; external?: boolean }; className: string }) {
  return a.external
    ? <a className={className} href={a.href} target="_blank" rel="noopener noreferrer">{a.label} <ArrowSquareOut size={16} weight="bold" /></a>
    : <Link prefetch={false} className={className} href={a.href}>{a.label} <ArrowRight size={16} weight="bold" /></Link>
}

export default function SanteView({ checks, checkedAt }: { checks: HealthCheck[]; checkedAt: string }) {
  const faire = aFaireSante(checks)
  const alertes = faire.filter(f => f.level === 'alert').length
  const n = alertes || faire.length
  const [premier, ...autres] = faire
  const muets = checks.filter(c => c.level === 'unknown').length
  const ok = checks.filter(c => c.level === 'ok').length
  const nuits = checks.find(c => c.nuits)?.nuits
  const place = checks.find(c => c.place)?.place
  const derniere = nuits ? [...nuits].reverse().findIndex(x => x.etat === 'ok') : -1
  const mots = alertes ? 'à régler' : 'à surveiller'

  return (
    <div className="ac ac-page">
      <InlineStyle css={HH_CSS + CARTES_CSS} />
      <div className="ac-g">
        <section className="hh-c hh-hero lo">
          <div className="hh-hero-top">
            <h1 className="hh-h1">{!premier ? <>Tout <em>fonctionne</em></> : n === 1 ? <>Une chose <em>{mots}</em></> : <>{n} choses <em>{mots}</em></>}</h1>
            <p className="hh-lead">{premier ? premier.texte : muets ? `Rien à faire de ton côté. Je n’ai pas pu lire ${muets > 1 ? `${muets} contrôles` : 'un contrôle'} cette fois, recharge la page plus tard.` : 'Tes hôtes peuvent payer, signer et recevoir leurs messages. Rien à faire de ton côté.'}</p>
            {premier?.action && <Bouton a={premier.action} className="hh-cta y" />}
          </div>
          <div className="hh-hstats" style={derniere < 0 ? { gridTemplateColumns: 'repeat(2,minmax(0,1fr))' } : undefined}>
            {derniere >= 0 && <div><small>Dernière copie</small><b>{derniere === 0 ? 'aujourd’hui' : derniere === 1 ? 'hier' : `${derniere} jours`}</b><i>{derniere > 1 ? 'sans copie' : 'réussie'}</i></div>}
            <div><small>{premier ? 'Le reste' : 'Contrôles'}</small><b>{premier ? 'va bien' : ok}</b><i>{ok} sur {checks.length} sans souci</i></div>
            <div><small>Vérifié</small><b>{checkedAt}</b><i>aujourd’hui</i></div>
          </div>
        </section>

        {autres.length > 0 && (
          <section className="hh-c">
            <h2 className="ac-t" style={{ marginBottom: 10 }}>Et aussi</h2>
            {autres.map(f => (
              <div key={f.titre} className="ac-r" style={{ flexWrap: 'wrap' }}>
                <span className={`ac-ic ${f.level === 'alert' ? 'r' : 'y'}`}><Warning size={17} weight="duotone" /></span>
                <div style={{ flexBasis: 220 }}><b>{f.titre}</b><small>{f.texte.replace(`${f.titre} : `, '')}</small></div>
                {f.action && <Bouton a={f.action} className="ac-b" />}
              </div>
            ))}
          </section>
        )}

        <section className="hh-c s2 ac-q">
          <h2 className="ac-t" style={{ marginBottom: 6 }}>Les quatre questions</h2>
          {quatreQuestions(checks).map(q => {
            const I = ICONE[q.level]
            return (
              <details key={q.question}>
                <summary><I size={22} weight="fill" className={`ac-ok ${q.level}`} /><span className="x"><b>{q.question}</b><small>{q.reponse}</small></span><CaretDown className="car" size={16} /></summary>
                <div className="de">{q.details.map(d => <p key={d.label}><span>{d.label}</span><span>{d.detail}</span></p>)}</div>
              </details>
            )
          })}
        </section>

        <div className="s2" style={{ display: 'grid', gap: 10, alignContent: 'start' }}>
          {nuits && (
            <section className="hh-c">
              <h2 className="ac-t">Sauvegardes, 7 derniers jours</h2>
              <div className="ac-nu">
                {nuits.map((x, i) => (
                  <span key={i} className={x.etat === 'echec' ? 'k' : x.etat === 'ok' ? undefined : 'v'} title={{ ok: 'Copie réussie', echec: 'Copie en échec', attente: 'Pas encore passée aujourd’hui', rien: 'Aucune copie ce jour-là' }[x.etat]}>
                    <i>{x.etat === 'ok' ? <Check size={16} weight="bold" aria-label="réussie" /> : x.etat === 'echec' ? <X size={16} weight="bold" aria-label="en échec" /> : x.etat === 'attente' ? <Clock size={16} aria-label="pas encore passée" /> : <Minus size={16} aria-label="aucune" />}</i>{x.jour}
                  </span>
                ))}
              </div>
              <p className="ac-n" style={{ marginTop: 14 }}>Une copie de toute ta base, chaque jour.</p>
            </section>
          )}
          {place && (
            <section className="hh-c">
              <h2 className="ac-t">Place sur le serveur</h2>
              {([['Mémoire', place.memoire], ['Disque', place.disque]] as const).map(([l, v]) => (
                <div key={l} className="ac-ja"><p><span>{l}</span><b>{v} % utilisés</b></p><span><i className={v > 90 ? 'a' : v > 80 ? 'w' : undefined} style={{ width: `${v}%` }} /></span></div>
              ))}
              <p className="ac-n" style={{ marginTop: 14 }}>Signalé en haut de la page à partir de 80 %.</p>
            </section>
          )}
        </div>

        <details className="ac-f">
          <summary><span>Détail technique</span><small>les {checks.length} contrôles, utiles seulement en cas de souci</small><CaretDown className="car" size={16} /></summary>
          <div className="ac-te">
            {checks.map(c => (
              <div key={c.key} id={c.key}>
                <b><span className={`ac-do ${c.level}`} />{c.title}</b>
                <p>{c.summary}</p>
                {c.items.map((it, i) => <p key={i} className="i"><span>{it.href ? (it.href.startsWith('http') ? <a href={it.href} target="_blank" rel="noopener noreferrer">{it.label}</a> : <Link prefetch={false} href={it.href}>{it.label}</Link>) : it.label}</span><span>{it.detail}</span></p>)}
                {c.advice && <p>{c.advice}</p>}
                {c.action && <p>{c.action.external ? <a href={c.action.href} target="_blank" rel="noopener noreferrer">{c.action.label}</a> : <Link prefetch={false} href={c.action.href}>{c.action.label}</Link>}</p>}
              </div>
            ))}
          </div>
        </details>
      </div>
    </div>
  )
}
