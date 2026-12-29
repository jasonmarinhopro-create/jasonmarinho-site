'use client'

// « Mon achat » : l'espace investisseur en quatre onglets (25/12/2026).
// L'ordre suit les questions d'un acheteur : est-ce que ça vaut le coup, de
// combien je dispose, ce bien tient-il la route, combien rapporte-t-il.
import { useEffect, useState, useTransition, type ReactNode } from 'react'
import Link from 'next/link'
import { ArrowCounterClockwise, ArrowRight, CalendarCheck, Coins, Compass, ListMagnifyingGlass, LockSimple, Moon, PencilSimple, PiggyBank, Plus } from '@phosphor-icons/react/dist/ssr'
import HubTabBar from '@/components/layout/HubTabBar'
import InlineStyle from '@/components/ui/InlineStyle'
import { Erreur, Ligne } from '@/components/mf/form'
import { MF_CSS } from '@/components/mf/mf-css'
import { FORM_CSS } from '@/components/mf/form-css'
import { HH_CSS } from '../hub-css'
import { findRegulation, LEVEL_LABELS } from '@/lib/lcd/regulation'
import { budget, ecartPrix, financer, ONGLETS, revenus, verifier, type Bien, type EtatPoint, type Marche, type Onglet, type Points, type Scenario, type Situation } from '@/lib/investor/calcul'
import type { BienEtMarche } from '@/lib/investor/charger'
import { noterHypotheses, noterPoints, viserBien } from '@/lib/investor/achat-actions'
import { lireBien, reprendreBien, type BienRepris } from '@/lib/investor/bien-lien'
import { cent, eur, mille, signe, villeSeule } from '@/lib/investor/formats'
import { ACHAT_CSS } from './achat-css'
import { FenetreBien, FenetreDonnees, FenetreHote, FenetreSituation, FenetreSources } from './Fenetres'

type Ouvert = 'situation' | 'bien' | 'nouveau' | 'donnees' | 'sources' | 'hote' | null

const TEXTES: Record<Onglet, { t: string; h: string; I: typeof Coins }> = {
  projet: { t: 'Projet', h: 'Où tu en es', I: Compass }, budget: { t: 'Budget', h: 'Le prix que tu peux chercher', I: PiggyBank },
  biens: { t: 'Biens', h: 'Les logements que tu étudies', I: ListMagnifyingGlass }, revenus: { t: 'Revenus', h: 'Ce qu’un bien peut rapporter', I: Coins },
}

export const Lab = ({ t, lien }: { t: string; lien?: boolean }) => <span className="hh-lab"><span>{t}</span>{lien && <span className="hh-go"><ArrowRight size={14} weight="bold" /></span>}</span>
export const Carte = ({ t, onClick, s2, i = 0, children }: { t: string; onClick: () => void; s2?: boolean; i?: number; children: ReactNode }) =>
  <button type="button" className={`hh-c hh-link${s2 ? ' s2' : ''}`} style={{ ['--i' as string]: i }} onClick={onClick}><Lab t={t} lien />{children}</button>
export const Bloc = ({ t, s4, i = 0, children }: { t: string; s4?: boolean; i?: number; children: ReactNode }) =>
  <section className={`hh-c ${s4 ? 's4' : 's2'}`} style={{ ['--i' as string]: i }}><Lab t={t} />{children}</section>
export function Hero({ titre, texte, bouton, onClick, r2, children }: { titre: ReactNode; texte: ReactNode; bouton?: string; onClick?: () => void; r2?: boolean; children?: ReactNode }) {
  return <section className={`hh-c hh-hero s2${r2 ? ' r2' : ''}`}><div className="hh-hero-top"><h1 className="hh-h1" style={{ marginTop: 0 }}>{titre}</h1><p className="hh-lead">{texte}</p></div>{children}{bouton && <button type="button" className="hh-cta y" onClick={onClick}>{bouton} <ArrowRight size={16} weight="bold" /></button>}</section>
}

export default function MonAchat({ situation: s, biens, depart, indisponible }: { situation: Situation | null; biens: BienEtMarche[]; depart: Onglet; indisponible: boolean }) {
  const [onglet, setOnglet] = useState<Onglet>(depart), [ouvert, setOuvert] = useState<Ouvert>(null), [err, setErr] = useState<string | null>(null)
  const [version, setVersion] = useState(0), [choisi, setChoisi] = useState<string | null>(null), [, start] = useTransition()
  const x = biens.find(b => b.bien.id === choisi) ?? biens.find(b => b.bien.vise) ?? biens[0] ?? null
  // Adresse mise à jour sans prévenir le routeur (méthode d'origine du navigateur) :
  // la version de Next annule le rafraîchissement d'une action encore en cours,
  // et l'écran gardait les anciennes données une fois sur trois (25/12/2026).
  const aller = (o: Onglet) => {
    setOnglet(o)
    History.prototype.replaceState.call(window.history, window.history.state, '', o === 'projet' ? '/dashboard/investir' : `/dashboard/investir?onglet=${o}`)
    window.scrollTo({ top: 0 })
  }
  // Bien essayé sur guidhote.fr : la fenêtre s'ouvre déjà remplie (29/12/2026)
  const [repris, setRepris] = useState<BienRepris | null>(null)
  useEffect(() => {
    const lien = lireBien(new URLSearchParams(window.location.search).get('bien')), b = reprendreBien()
    if (!lien && !b) return
    if (lien) History.prototype.replaceState.call(window.history, window.history.state, '', '/dashboard/investir')
    setRepris(lien ?? b); setOuvert('nouveau')
  }, [])
  const viser = (id: string) => { setChoisi(id); setErr(null); start(async () => { const r = await viserBien(id); if (r.error) setErr(r.error) }) }
  const commun = { s, x, aller, ouvrir: setOuvert }

  return (
    <>
      <HubTabBar label="Onglets de mon achat" tabs={ONGLETS.map(o => ({ href: o === 'projet' ? '/dashboard/investir' : `/dashboard/investir?onglet=${o}`, label: TEXTES[o].t, hint: TEXTES[o].h, Icon: TEXTES[o].I, active: onglet === o, onSelect: () => aller(o) }))} />
      <InlineStyle css={MF_CSS + FORM_CSS + HH_CSS + ACHAT_CSS} />
      <div className="mf">
        {indisponible && <Erreur>Tes données ne répondent pas pour le moment. Réessaie dans un instant.</Erreur>}
        {err && <Erreur>{err}</Erreur>}
        {onglet === 'projet' && <Projet {...commun} />}
        {onglet === 'budget' && <Budget {...commun} />}
        {onglet === 'biens' && <Biens {...commun} biens={biens} viser={viser} />}
        {onglet === 'revenus' && <Revenus key={`${x?.bien.id}-${version}`} {...commun} />}
        <div className="iv-src">
          <button type="button" className="mf-lk" onClick={() => setOuvert('sources')}>D’où viennent les chiffres</button>
          <button type="button" className="mf-lk" onClick={() => setOuvert('donnees')}><LockSimple size={15} /> Tes données</button>
        </div>
      </div>
      {ouvert === 'situation' && <FenetreSituation s={s} onClose={() => setOuvert(null)} onFait={() => { setOuvert(null); aller('budget') }} />}
      {(ouvert === 'nouveau' || ouvert === 'bien') && <FenetreBien b={ouvert === 'bien' ? x?.bien ?? null : null} repris={ouvert === 'nouveau' ? repris : null} onClose={() => { setOuvert(null); setRepris(null) }} onFait={() => { setOuvert(null); setRepris(null); setVersion(v => v + 1); if (ouvert === 'nouveau') { setChoisi(null); aller('projet') } }} />}
      {ouvert === 'donnees' && <FenetreDonnees vide={!s} onClose={() => setOuvert(null)} onSituation={() => setOuvert('situation')} />}
      {ouvert === 'sources' && <FenetreSources onClose={() => setOuvert(null)} />}
      {ouvert === 'hote' && x && <FenetreHote b={x.bien} mensualite={eur(financer(x.bien, s, x.marche).mensualite)} aSituation={!!s} onClose={() => setOuvert(null)} />}
    </>
  )
}

type Vue = { s: Situation | null; x: BienEtMarche | null; aller: (o: Onglet) => void; ouvrir: (o: Ouvert) => void }

function Projet({ s, x, aller, ouvrir }: Vue) {
  const k = s ? budget(s) : null
  const carteBudget = (i: number) => k
    ? <Carte t="Ton budget" s2 i={i} onClick={() => aller('budget')}><span className="iv-b">{mille(k.prix)}</span><span className="iv-n">Prix du bien, sans compter de loyer.{x && x.bien.prix > k.prix ? ' Celui que tu étudies est au-dessus.' : ''}</span></Carte>
    : <Carte t="Ton budget" s2 i={i} onClick={() => ouvrir('situation')}><span className="iv-t">Quel prix peux-tu chercher ?</span><span className="iv-n">Trois écrans, sans envoyer un seul document.</span></Carte>
  if (!x) return (
    <div className="iv-g">
      {k ? <Hero r2 titre={<>Cherche autour de <em>{mille(k.prix)}</em></>} texte="Prix du bien, frais d’achat déjà déduits, sans compter aucun loyer. C’est une estimation : la banque décide." bouton="Étudier un bien" onClick={() => ouvrir('nouveau')} />
        : <Hero r2 titre={<>Ton premier achat, <em>pas à pas</em></>} texte="Commence par savoir quel prix chercher. Tu n’envoies aucun document." bouton="Estimer mon budget" onClick={() => ouvrir('situation')} />}
      {k ? carteBudget(1) : <Carte t="Déjà un logement en vue ?" s2 i={1} onClick={() => ouvrir('nouveau')}><span className="iv-t">Recopie l’annonce, je calcule le reste</span><span className="iv-n">Loyers possibles, prix du quartier, nuits à louer pour tout payer.</span></Carte>}
      <section className="hh-c s2" style={{ ['--i' as string]: 2 }}><Lab t="Pour chaque bien, tu sauras" />
        {[['S’il est au bon prix', 'comparé aux ventes de la commune'], ['Ce qu’il peut rapporter', 'à la nuit, et au mois si ça s’arrête'], ['Si tu as le droit', 'mairie, copropriété, DPE']].map(l => <div key={l[0]} className="iv-r"><span>{l[0]}<small>{l[1]}</small></span></div>)}
      </section>
    </div>
  )
  const { bien: b, marche: m } = x, f = financer(b, s, m), r = revenus(b, s, m), e = ecartPrix(b, m), etats = Object.values(verifier(b, s, m)), ok = etats.filter(v => v === 'ok').length
  const reg = findRegulation(villeSeule(b.ville), 'FR')
  const suite: [string, () => void] = !r ? ['Indiquer un prix par nuit', () => ouvrir('bien')] : b.charges === null ? ['Ajouter ses charges', () => ouvrir('bien')] : !s ? ['Ajouter ma situation', () => ouvrir('situation')] : ok < 4 ? ['Vérifier avant d’acheter', () => aller('biens')] : ['Voir ses revenus', () => aller('revenus')]
  return (
    <div className="iv-g">
      {b.logement_id
        ? <section className="hh-c hh-hero s2 r2"><div className="hh-hero-top"><h1 className="hh-h1" style={{ marginTop: 0 }}>{b.nom} est <em>chez toi</em></h1><p className="hh-lead">Il est dans ton espace hôte. Avant le premier voyageur : l’accord de la mairie, l’assurance et les calendriers.</p></div><Link className="hh-cta y" href={`/dashboard/logements/${b.logement_id}`}>Ouvrir sa fiche <ArrowRight size={16} weight="bold" /></Link></section>
        : r ? <Hero r2 titre={r.reste >= 0 ? <>Il te resterait <em>{eur(r.reste)}</em> par mois</> : <>Il te manquerait <em>{eur(-r.reste)}</em> par mois</>}
          texte={`${b.nom}, loué à la nuit, une année moyenne, avant impôt.${b.charges === null ? ' Ses charges ne sont pas encore comptées.' : ''}${s ? '' : b.pret ? ` Avec ${eur(b.pret.apport)} d’apport sur ${b.pret.duree} ans, comme dans ta simulation.` : ' Sans apport, faute de connaître ta situation.'}`} bouton={suite[0]} onClick={suite[1]}>
          <div className="iv-hs"><div><small>Loyers par an</small><b>{cent(r.an)}</b></div><div><small>Prêt par mois</small><b>{eur(f.mensualite)}</b></div><div><small>À louer par mois</small><b>{r.seuil === null || r.seuil > 365 ? 'Impossible' : `${Math.ceil(r.seuil / 12)} nuits`}</b></div></div>
        </Hero>
          : <Hero r2 titre={<>Combien la nuit à <em>{villeSeule(b.ville)}</em> ?</>} texte="Je n’ai pas de relevé fiable pour cette commune. Regarde cinq annonces proches de ce bien et note leur prix du milieu." bouton={suite[0]} onClick={suite[1]} />}
      <Carte t="Le prix demandé" i={1} onClick={() => ouvrir('bien')}>{e ? <><span className="iv-b">{e.pct > 0 ? '+\u00a0' : e.pct < 0 ? '-\u00a0' : ''}{Math.abs(e.pct)} %</span><span className="iv-n">{eur(e.auM2)} le m², contre {eur(e.marche)} pour les ventes de la commune.</span></> : <><span className="iv-b">{eur(b.prix)}</span><span className="iv-n">{b.surface ? `${eur(b.prix / b.surface)} le m². ` : ''}{b.type === 'maison' ? 'Pas de prix de comparaison pour les maisons.' : 'Trop peu de ventes ici pour comparer.'}</span></>}</Carte>
      <Carte t="À sortir de ta poche" i={2} onClick={() => s ? aller('budget') : ouvrir('situation')}>{s ? <><span className="iv-b">{eur(f.apport)}</span><span className="iv-n">Il te resterait {eur(f.epargneRestante ?? 0)} d’épargne.</span></> : b.pret ? <><span className="iv-b">{eur(f.apport)}</span><span className="iv-n">L’apport de ta simulation. Ajoute ta situation pour l’ajuster.</span></> : <><span className="iv-t">À calculer</span><span className="iv-n">Dis-moi ton épargne pour le savoir.</span></>}</Carte>
      <Carte t="Si la courte durée s’arrête" i={3} onClick={() => aller('revenus')}>{f.resteLld !== null ? <><span className="iv-b">{signe(f.resteLld)}</span><span className="iv-n">par mois, loué {eur(f.lld ?? 0)} à l’année.</span></> : <span className="iv-n">Indique sa surface pour estimer son loyer.</span>}</Carte>
      <Carte t="As-tu le droit ?" i={4} onClick={() => aller('biens')}><span className="iv-b">{ok} sur 4</span><span className="iv-n">{etats.includes('non') ? 'Un point bloque.' : ok === 4 ? 'Tout est vérifié.' : 'points vérifiés.'}{reg ? ` ${villeSeule(b.ville)} : ${LEVEL_LABELS[reg.niveau].toLowerCase()}.` : ''}</span></Carte>
      {carteBudget(5)}
      <Carte t="Un autre logement en vue ?" s2 i={6} onClick={() => ouvrir('nouveau')}><span className="iv-t">Ajoute-le pour les comparer</span><span className="iv-n">Prix au m², effort et revenus, côte à côte dans Biens.</span></Carte>
    </div>
  )
}

function Budget({ s, x, ouvrir }: Vue) {
  if (!s) return <div className="iv-g"><Hero titre={<>Quel prix peux-tu <em>chercher</em> ?</>} texte="Tes revenus, tes crédits et ton épargne suffisent. Rien n’est envoyé à une banque." bouton="Estimer mon budget" onClick={() => ouvrir('situation')} />
    <section className="hh-c s2"><Lab t="Ce que la banque regarde" />{[['Tes crédits ne dépassent pas 35 % de tes revenus', 'Assurance comprise. Une banque peut faire exception.'], ['Ce qu’il te reste pour vivre', 'Même sous les 35 %, trop peu peut faire dire non.'], ['Ton apport', 'Il couvre souvent au moins les frais d’achat.']].map(l => <div key={l[0]} className="iv-r"><span>{l[0]}<small>{l[1]}</small></span></div>)}</section></div>
  const lld = x ? financer(x.bien, s, x.marche).lld : null, k = budget(s, lld ?? 0)
  const parts: Array<[string, number, string]> = [['Nouveau prêt, au plafond', k.mensualite, '#2E7A66'], ['Loyer que tu paies', s.loyer, '#A98448'], ['Crédits en cours', s.credits, '#7E9A90'], ['Pour vivre', Math.max(0, k.resteAVivre), '#FFD56B']]
  return (
    <div className="iv-g">
      <Hero titre={<>Autour de <em>{mille(k.prix)}</em></>} texte={<>Le prix du bien à chercher, sans compter de loyer.{lld ? ` Si la banque retient 70 % d’un loyer de ${eur(lld)} au mois, tu pourrais viser jusqu’à ${mille(k.prixAvecLoyer)}.` : ''} C’est un repère : seule la banque décide.</>} bouton="Changer ma situation" onClick={() => ouvrir('situation')} />
      <Bloc t="D’où vient ce montant" i={1}><div style={{ marginTop: 6 }}>{[['Mensualité au plafond de 35 %', eur(k.mensualite)], [`Prêt sur ${s.duree} ans`, mille(k.pret)], ['Épargne que tu apportes', eur(k.apport)], ['Frais d’achat estimés à 8 %', `-\u00a0${mille(k.prix * 0.08)}`]].map(l => <div key={l[0]} className="iv-r"><span>{l[0]}</span><b className="m">{l[1]}</b></div>)}</div><p className="iv-p">Travaux et meubles sont à retirer de ce budget.</p></Bloc>
      <Bloc t="Ce qu’il te resterait pour vivre" s4 i={2}><div className="iv-b">{signe(k.resteAVivre)}</div><p className="iv-n">par mois, si tu continues à payer ton loyer et que le logement est vide. La banque regarde aussi ce montant, pas seulement les 35 %.</p>
        <div className="iv-pt" aria-hidden>{parts.filter(p => p[1] > 0).map(p => <i key={p[0]} style={{ flex: p[1], background: p[2] }} />)}</div><div className="iv-lg">{parts.filter(p => p[1] > 0).map(p => <div key={p[0]}><i style={{ background: p[2] }} />{p[0]}<b>{eur(p[1])}</b></div>)}</div></Bloc>
    </div>
  )
}

const ETAT: Record<EtatPoint, [string, string]> = { ok: ['Vérifié', 'v'], voir: ['À voir', ''], non: ['Bloque', 'y'] }
function Biens({ s, x, biens, viser, aller, ouvrir }: Vue & { biens: BienEtMarche[]; viser: (id: string) => void }) {
  const [pts, setPts] = useState<Record<string, Points>>({}), [err, setErr] = useState<string | null>(null), [, start] = useTransition()
  if (!x) return <div className="iv-g"><Hero titre={<>Un logement <em>te plaît</em> ?</>} texte="Recopie l’annonce : je le compare aux ventes de la commune et je calcule ce qu’il peut rapporter." bouton="Étudier un bien" onClick={() => ouvrir('nouveau')} />
    <section className="hh-c s2"><Lab t="Avant de faire une offre" />{[['La mairie autorise la courte durée', 'Certaines villes la refusent pour un achat'], ['La copropriété la permet', 'Le règlement peut l’interdire'], ['Le DPE convient', 'A à E pour changer l’usage, D au plus en 2034']].map(l => <div key={l[0]} className="iv-r"><span>{l[0]}<small>{l[1]}</small></span></div>)}</section></div>
  const b: Bien = { ...x.bien, points: pts[x.bien.id] ?? x.bien.points }, v = verifier(b, s, x.marche), f = financer(b, s, x.marche)
  const reg = findRegulation(villeSeule(b.ville), 'FR'), n = Object.values(v).filter(e => e !== 'ok').length
  const noter = (k: 'mairie' | 'copro', val: boolean) => {
    const avant = b.points, p = { ...avant }
    if (p[k] === val) delete p[k]; else p[k] = val
    setPts(a => ({ ...a, [b.id]: p })); setErr(null)
    start(async () => { const r = await noterPoints(b.id, p); if (r.error) { setErr(r.error); setPts(a => ({ ...a, [b.id]: avant })) } })
  }
  const oui = (k: 'mairie' | 'copro') => <span className="iv-oui" role="group" aria-label="Ta réponse"><button type="button" className={b.points[k] === true ? 'on' : ''} aria-pressed={b.points[k] === true} onClick={() => noter(k, true)}>Oui</button><button type="button" className={b.points[k] === false ? 'on n' : ''} aria-pressed={b.points[k] === false} onClick={() => noter(k, false)}>Non</button></span>
  const tag = (e: EtatPoint) => <span className={`iv-tag ${ETAT[e][1]}`}>{ETAT[e][0]}</span>
  return (
    <div className="iv-g">
      <Bloc t="Biens étudiés"><div style={{ margin: '10px -6px 0' }}>{biens.map(({ bien, marche }) => { const g = financer(bien, s, marche), r = revenus(bien, s, marche); return (
        <button key={bien.id} type="button" className={`iv-bi${bien.id === b.id ? ' on' : ''}`} aria-pressed={bien.id === b.id} onClick={() => viser(bien.id)}>
          <span className="l"><b>{bien.nom}</b><i>{eur(bien.prix)}</i></span>
          <span className="l"><span>{[villeSeule(bien.ville), bien.surface && `${bien.surface} m²`, bien.dpe && `DPE ${bien.dpe}`].filter(Boolean).join(', ')}</span><span>{bien.logement_id ? 'Acheté' : r ? `${signe(r.reste)} par mois` : g.effort !== null ? `${Math.round(g.effort)} % d’effort` : ''}</span></span>
          {g.effort !== null && <span className="iv-j r" aria-hidden><i className={g.effort > 35 ? 'y' : ''} style={{ width: `${Math.min(100, g.effort * 2)}%` }} /></span>}
        </button>) })}</div>
        {s && <p className="iv-p">La barre montre ton effort : la part de tes revenus prise par tous tes crédits, avec 70 % du loyer au mois compté comme revenu. Le trait marque 35 %.</p>}
        <div className="fm-b"><button type="button" className="mf-lk" onClick={() => ouvrir('nouveau')}><Plus size={15} weight="bold" /> Ajouter un bien</button><button type="button" className="mf-lk" onClick={() => ouvrir('bien')}><PencilSimple size={15} /> Modifier celui-ci</button></div>
      </Bloc>
      <Bloc t="Avant de faire une offre" i={1}><h2 className="iv-t">{n === 0 ? 'Les quatre points sont vérifiés' : `Encore ${n} point${n > 1 ? 's' : ''} pour ${b.nom}`}</h2>{err && <Erreur>{err}</Erreur>}
        <div style={{ marginTop: 8 }}>
          <div className="iv-r q"><span>La mairie autorise la courte durée<small>{reg ? <>{reg.resume} <a href={reg.source.url} target="_blank" rel="noopener" style={{ color: 'var(--accent-text)', textDecoration: 'underline' }}>{reg.source.label}</a></> : 'Demande si un changement d’usage ou un enregistrement est exigé pour un logement acheté.'}</small></span>{oui('mairie')}</div>
          <div className="iv-r q"><span>La copropriété la permet<small>{b.type === 'maison' ? 'Rien à vérifier si la maison n’est pas en copropriété.' : 'Lis le règlement et les procès-verbaux des 3 dernières assemblées.'}</small></span>{oui('copro')}</div>
          <div className="iv-r"><span>Le DPE convient<small>{b.dpe === 'E' ? 'E suffit aujourd’hui pour changer l’usage, mais il faudra D en 2034.' : v.dpe === 'non' ? `${b.dpe} : trop bas pour un changement d’usage. Compte des travaux.` : 'A à E pour un changement d’usage, D au plus en 2034.'}</small></span>{tag(v.dpe)}</div>
          <div className="iv-r"><span>Le plan B tient<small>{f.resteLld === null ? 'Indique sa surface pour estimer le loyer.' : b.charges === null ? 'Ajoute ses charges pour le savoir.' : `Loué ${eur(f.lld ?? 0)} à l’année : ${signe(f.resteLld)} par mois.`}</small></span>{v.planb === 'non' ? <span className="iv-tag y">Trop juste</span> : tag(v.planb)}</div>
        </div></Bloc>
      <Carte t="Combien peut-il t’apporter ?" s2 i={2} onClick={() => aller('revenus')}><span className="iv-t">{(() => { const r = revenus(b, s, x.marche); return r ? `Autour de ${cent(r.an)} de loyers par an à la nuit` : 'Il manque un prix par nuit' })()}</span><span className="iv-n">Achat complet : {eur(f.total)} avec les frais et les travaux, dont {eur(f.pret)} à emprunter.</span></Carte>
      {b.logement_id ? <Link className="hh-c s2" href={`/dashboard/logements/${b.logement_id}`}><Lab t="Côté hôte" lien /><span className="iv-t" style={{ display: 'block' }}>Ouvrir sa fiche logement</span></Link>
        : <Carte t="C’est signé ?" s2 i={3} onClick={() => ouvrir('hote')}><span className="iv-t">Fais-en un logement de ton espace hôte</span><span className="iv-n">Sa fiche est créée sans rien ressaisir.</span></Carte>}
    </div>
  )
}

const SCN: Array<[Scenario, string, string]> = [['prudent', 'Prudente', 'Un logement actif sur deux est moins loué que ça.'], ['moyen', 'Moyenne', 'La moyenne des logements actifs.'], ['bon', 'Bonne', 'Le niveau atteint par le quart des logements les mieux loués.']]
function Revenus({ s, x, ouvrir }: Vue) {
  const [sc, setSc] = useState<Scenario>('moyen'), [err, setErr] = useState<string | null>(null), [, start] = useTransition()
  const [nuit, setNuit] = useState<string | null>(x?.bien.prix_nuit?.toString() ?? null), [an, setAn] = useState<string | null>(x?.bien.nuits_an?.toString() ?? null)
  if (!x) return <div className="iv-g"><Hero titre={<>Combien peut-il <em>rapporter</em> ?</>} texte="Ajoute un logement : je pars des prix de sa commune et je retire les vrais frais." bouton="Étudier un bien" onClick={() => ouvrir('nouveau')} /></div>
  const m = x.marche, num = (t: string | null) => t && Number(t) > 0 ? Number(t) : null
  const b: Bien = { ...x.bien, prix_nuit: num(nuit), nuits_an: num(an) === null ? null : Math.min(365, num(an)!) }
  const r = revenus(b, s, m, sc), bas = revenus(b, s, m, 'prudent'), haut = revenus(b, s, m, 'bon'), f = financer(b, s, m)
  const garder = (n = num(nuit), a = num(an)) => { setErr(null); start(async () => { const q = await noterHypotheses(b.id, n, a); if (q.error) setErr(q.error) }) }
  const entier = (t: string) => t.replace(/\D/g, '').slice(0, 5)
  const max = r?.parMois ? Math.max(...r.parMois) : 0, tri = r?.parMois ? [...r.parMois].sort((a, z) => z - a)[3] : 0
  const lignes: Array<[string, string]> = r ? [['Loyers encaissés', eur(r.loyers)], ['Commission Airbnb, TVA comprise', `-\u00a0${eur(r.commission)}`], ['Ménage entre deux séjours', `-\u00a0${eur(r.menage)}`], ['Charges du logement', b.charges === null ? 'À remplir' : `-\u00a0${eur(r.charges)}`], ['Mensualité du prêt', `-\u00a0${eur(r.mensualite)}`]] : []
  const villes = r && m ? [{ insee: m.insee, nom: villeSeule(m.nom), prix: r.prix, nuits: r.nuits, an: r.an, achatM2: m.prixM2, releve: !!m.nuit?.releve, ici: true }, ...x.ailleurs.map(a => ({ ...a, ici: false }))].sort((a, z) => z.an - a.an) : []
  return (
    <div className="iv-g">
      {r ? <Hero titre={<>Autour de <em>{cent(r.an)}</em> par an</>} texte={b.nuits_an ? `${b.nom}, à ${eur(r.prix)} la nuit, avec tes ${r.nuits} nuits par an.` : <>De {cent(bas!.an)} à {cent(haut!.an)} selon l’emplacement, les photos et les avis.</>}>
        {r.parMois && <div><div className="iv-m" role="img" aria-label={`Loyers par mois, de ${eur(Math.min(...r.parMois))} à ${eur(max)}`}>{r.parMois.map((v, i) => <span key={i}><i className={v >= tri ? 'h' : ''} style={{ height: Math.max(4, Math.round(v / max * 92)) }} />{'JFMAMJJASOND'[i]}</span>)}</div><p style={{ margin: '12px 0 0', fontSize: 14, color: 'rgba(255,255,255,.8)', position: 'relative', zIndex: 1 }}>De {eur(Math.min(...r.parMois))} à {eur(max)} par mois, d’après les saisons de la région.</p></div>}
      </Hero> : <Hero titre={<>Combien la nuit à <em>{villeSeule(b.ville)}</em> ?</>} texte="Je n’ai pas de relevé fiable pour cette commune. Regarde cinq annonces proches de ce bien, et note leur prix du milieu juste à côté." />}
      <Bloc t={`Tes hypothèses pour ${b.nom}`} i={1}>
        <div className="fm" style={{ marginTop: 14 }}>
          <Ligne Icon={Moon} label="Prix par nuit, ménage compris" unite="€"><input inputMode="numeric" autoComplete="off" placeholder="À remplir" value={nuit ?? (m?.nuit ? String(m.nuit.prix) : '')} onChange={e => setNuit(entier(e.target.value))} onBlur={() => garder()} /></Ligne>
          <Ligne Icon={CalendarCheck} label="Nuits louées par an" unite="sur 365"><input inputMode="numeric" autoComplete="off" value={an ?? (r ? String(r.nuits) : m ? String(m.nuits[1]) : '')} onChange={e => setAn(entier(e.target.value))} onBlur={() => garder()} /></Ligne>
        </div>
        {err && <Erreur>{err}</Erreur>}
        <p className="iv-p">{!m?.nuit ? 'Aucun prix connu ici.' : m.nuit.releve ? `Prix du milieu relevé à ${villeSeule(m.nom)}${m.nuit.bas ? `, le plus souvent entre ${eur(m.nuit.bas)} et ${eur(m.nuit.haut!)}` : ''}${m.nuit.source.includes('Olympe') ? ', hors saison' : ''}.` : `Prix indicatif de ${m.nuit.date} pour ${villeSeule(m.nom)}, à vérifier sur quelques annonces.`} {m?.nuitsRelevees ? 'Nuits relevées sur place.' : 'Nuits d’après trois autres marchés français.'}</p>
        {(num(nuit) !== null || num(an) !== null) && m?.nuit && <button type="button" className="mf-lk" onClick={() => { setNuit(null); setAn(null); garder(null, null) }}><ArrowCounterClockwise size={15} /> Remettre les moyennes</button>}
        {r && <div className="iv-s"><span>Pour couvrir tous tes frais</span><b>{r.seuil === null || r.seuil > 365 ? 'Pas possible à ce prix' : `${Math.ceil(r.seuil / 12)} nuits par mois`}</b><small>{r.seuil !== null && r.seuil <= 365 && `Tu en louerais ${Math.round(r.nuits / 12)} en moyenne. ${r.nuits < r.seuil ? 'Il en manque.' : r.nuits - r.seuil < 24 ? 'La marge est mince.' : 'Tu as de la marge.'}`}</small></div>}
        {f.resteLld !== null && <div className="iv-s"><span>Ton plan B, loué à l’année</span><b>{signe(f.resteLld)} par mois</b><small>Loyer de {eur(f.lld!)}{b.loyer_lld ? '' : ' d’après les annonces de la commune'}, prêt et charges payés.</small></div>}
      </Bloc>
      {r && <Bloc t="Ce qu’il te reste chaque mois, avant impôt" i={2}>
        {!b.nuits_an && <><div className="fm-p" style={{ marginTop: 12 }}>{SCN.map(([k, t]) => <button key={k} type="button" className={sc === k ? 'on' : ''} aria-pressed={sc === k} onClick={() => setSc(k)}>{t}</button>)}</div><p className="iv-p">Année {SCN.find(q => q[0] === sc)![1].toLowerCase()} : {r.nuits} nuits louées. {SCN.find(q => q[0] === sc)![2]}</p></>}
        <div style={{ marginTop: 6 }}>{lignes.map(l => <div key={l[0]} className="iv-r"><span>{l[0]}</span>{l[1] === 'À remplir' ? <button type="button" className="mf-lk" onClick={() => ouvrir('bien')}>À remplir</button> : <b className="m">{l[1]}</b>}</div>)}<div className="iv-r t"><span><strong>{r.reste >= 0 ? 'Il te reste' : 'Il te manque'}</strong></span><b className="m">{signe(r.reste)}</b></div></div>
      </Bloc>}
      {villes.length > 1 && <Bloc t="Le même logement dans une autre ville" i={3}><div style={{ marginTop: 4 }}>{villes.map(v => <div key={v.insee} className={`iv-v${v.ici ? ' on' : ''}`}><div><b>{v.nom}</b><i className="m">{cent(v.an)}</i></div><small>{eur(v.prix)} la nuit{v.releve ? '' : ' (repère)'}{v.achatM2 ? `, achat à ${eur(v.achatM2)} le m²` : ''}</small><span className="iv-j" aria-hidden><i style={{ width: `${v.an / villes[0].an * 100}%` }} /></span></div>)}</div><p className="iv-p">Loyers par an, avant les frais.</p></Bloc>}
    </div>
  )
}
