'use client'

// La page d'une nouvelle (24/12/2026, maquette validée par Jason). Sans `detail`
// (nouvelles plus anciennes), le texte simple prend la place des points.
import Link from 'next/link'
import { ArrowRight, ArrowUpRight, BookmarkSimple, BookOpen, Broom, CalendarBlank, CaretLeft, Check, CheckCircle, Clock, Coins, FileText, HourglassMedium, House, MapPin, Prohibit, Question, Scales, ShareNetwork, TrendDown, TrendUp, Users, Warning, X } from '@phosphor-icons/react/dist/ssr'
import { cleEtape, joursEntre, premierePhrase, siteDe, type Nouvelle } from '@/lib/actualites/journal'
import { sansMotSeul, type Icone } from '@/lib/actualites/detail'
import type { Annonce } from '@/lib/actualites/annonces'
import { GUIDE_PATH } from '@/lib/guide/fiches'
import LienAnnonce from './LienAnnonce'
import MessageClients from './MessageClients'

const ICONE: Record<Icone, typeof Clock> = {
  horloge: Clock, argent: Coins, maison: House, menage: Broom, document: FileText, loi: Scales, attente: HourglassMedium, hausse: TrendUp, baisse: TrendDown,
  question: Question, alerte: Warning, calendrier: CalendarBlank, voyageurs: Users, interdit: Prohibit, lieu: MapPin, ok: CheckCircle,
}
const TZ = { timeZone: 'Europe/Paris' } as const
const jourDe = (iso: string, long = false) => new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso).toLocaleDateString('fr-FR', { ...TZ, ...(long ? { weekday: 'long' as const } : {}), day: 'numeric', month: 'long' }).replace(/\b1 /, '1er ')

export default function ArticleView({ pro = false, dire, n, autres, annonces, jour, gardee, faites, onGarder, onPartager, onEtape, mur }: {
  pro?: boolean; dire: (texte: string) => void
  n: Nouvelle; autres: Nouvelle[]; annonces: Annonce[]; jour: string; gardee: boolean; faites: Set<string>
  onGarder: () => void; onPartager: () => void; onEtape: (k: number, total: number) => void; mur: React.ReactNode
}) {
  const d = n.detail
  const debut = premierePhrase(n.texte)
  const suite = n.texte.slice(debut.length).replace(/^[.\s]+/, '')
  const accroche = d?.accroche ?? (n.ferme || suite ? `${debut}${n.ferme ? '…' : '.'}` : null)
  const texte = d?.points.length ? null : d?.accroche || !suite ? n.texte : suite
  const etapes = d?.etapes.length ? d.etapes : n.action ? [n.action] : []
  const nbFaites = etapes.filter((_, k) => faites.has(cleEtape(n.id, k))).length
  const reste = n.echeance ? joursEntre(jour, n.echeance) : -1

  const concerne = d?.oui ? (
    <section className="jr-c"><h2>Ça te concerne{'\u00a0'}?</h2><div className="ja-on">
      <div className="o"><b><Check size={16} weight="bold" />Oui, si</b>{d.oui}</div>
      {d.non && <div><b><X size={16} weight="bold" />Non, si</b>{d.non}</div>}
    </div></section>
  ) : null

  return (
    <>
      <div className="ja-b">
        <a href="#journal" className="jo-l"><CaretLeft size={14} weight="bold" />Le journal</a>
        {/* Pas sur un article fermé : une nouvelle gardée reste lisible en gratuit */}
        {!n.ferme && <button type="button" className={gardee ? 'ja-pil on' : 'ja-pil'} aria-pressed={gardee} onClick={onGarder}><BookmarkSimple size={16} weight={gardee ? 'fill' : 'bold'} />{gardee ? 'Gardée' : 'Garder'}</button>}
        {!n.ferme && <button type="button" className="ja-pil" aria-label="Partager" onClick={onPartager}><ShareNetwork size={16} weight="bold" /><span>Partager</span></button>}
      </div>
      <header className={d?.chiffres.length ? 'jr-hero ja-h c' : 'jr-hero ja-h'}>
        <div>
          <div className="jo-q">{n.rubrique}<span suppressHydrationWarning>{jourDe(n.date, true)}</span>{n.taVille && <b>Ta ville</b>}</div>
          <h1>{n.titre}</h1>
          {accroche && <p>{sansMotSeul(accroche)}</p>}
        </div>
        {!!d?.chiffres.length && (
          <div className="ja-c">
            {d.chiffres.map((c, k) => (
              <div key={k} className={c.valeur.length > 6 ? 'l' : undefined}>{k > 0 && d.evolution && <ArrowRight size={18} weight="bold" aria-label="puis" />}<b>{c.valeur}</b>{c.texte}</div>
            ))}
          </div>
        )}
      </header>

      {n.ferme ? mur : (
        <div className="ja-2">
          <div>
            {pro ? d?.message && <MessageClients texte={d.message} dire={dire} /> : concerne}
            <section className="jr-c">
              <h2>{texte ? 'L’essentiel' : 'Ce qui change'}</h2>
              {texte ? <p className="jo-x">{sansMotSeul(texte)}</p> : d!.points.map(p => {
                const I = ICONE[p.icone]
                return <div key={p.titre} className="ja-p"><span><I size={21} weight="bold" /></span><div><b>{p.titre}</b>{p.texte}</div></div>
              })}
              {n.pourHotes && <p className="ja-hn">Cette nouvelle a été écrite pour les hôtes, tes{'\u00a0'}clients.</p>}
              {siteDe(n.source) && <div className="ja-s"><span>Source : {siteDe(n.source)}</span><a className="jo-l" href={n.source!} target="_blank" rel="noopener noreferrer">Lire l&apos;article d&apos;origine <ArrowUpRight size={13} weight="bold" /></a></div>}
            </section>
          </div>
          <div>
            {etapes.length > 0 && (
              <section className="jr-c ja-f"><h2>Ce que tu fais</h2>
                {etapes.map((e, k) => {
                  const ok = faites.has(cleEtape(n.id, k))
                  return <button key={k} type="button" className={ok ? 'ja-e ok' : 'ja-e'} aria-pressed={ok} onClick={() => onEtape(k, etapes.length)}><i><Check size={15} weight="bold" /></i><span>{e}</span></button>
                })}
                {nbFaites === etapes.length ? <p className="ja-ok"><Check size={17} weight="bold" />C&apos;est fait, tu es à jour.</p>
                  : reste >= 0 && <p className="ja-d"><b>{jourDe(n.echeance!)}</b><span>{reste === 0 ? 'C’est aujourd’hui.' : reste === 1 ? 'C’est demain.' : `${reste < 15 ? 'Il te reste' : 'Tu as le temps, encore'} ${reste}\u00a0jours.`}</span></p>}
              </section>
            )}
            {pro && concerne}
            {n.histoire.length > 0 && (
              <section className="jr-c jo-h"><h2>Le fil de l&apos;histoire</h2><ul>{n.histoire.map(e => <li key={e.id}><span suppressHydrationWarning>{new Date(e.date).toLocaleDateString('fr-FR', { ...TZ, day: 'numeric', month: 'short' })}</span><i /><span>{sansMotSeul(e.titre)}</span></li>)}</ul></section>
            )}
            {n.fiche ? <Link prefetch={false} href={`${GUIDE_PATH}#${n.fiche}`} className="jr-c ja-g"><i><BookOpen size={21} weight="bold" /></i><b>Comprendre tout le sujet</b><span>La fiche du Guide t&apos;explique les règles, pas à{'\u00a0'}pas.</span><em>Ouvrir la fiche <ArrowRight size={14} weight="bold" /></em></Link>
              : <LienAnnonce a={annonces[1]} className="jr-c ja-g" />}
          </div>
        </div>
      )}

      <h2 className="ja-t">Continue ta lecture</h2>
      <div className="ja-3">
        {autres.map(a => <a key={a.id} href={`#actu-${a.id}`} className="jr-c ja-g"><div className="jo-q">{a.rubrique}<span suppressHydrationWarning>{jourDe(a.date)}</span></div><b>{a.titre}</b><em>Lire <ArrowRight size={14} weight="bold" /></em></a>)}
        <LienAnnonce a={annonces[0]} className="jr-c ja-g" />
      </div>
    </>
  )
}
