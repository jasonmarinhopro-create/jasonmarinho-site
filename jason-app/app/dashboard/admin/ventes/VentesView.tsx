'use client'

// Ventes (refaite le 27/12/2026, maquette validée par Jason) : rentable ou
// pas sur un an, abonnements et partenaires réunis, quoi faire, les factures
// à déposer, l'argent reçu sur Stripe, les abonnés, ce qu'il faut déclarer.

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { ArrowRight, ArrowClockwise, ArrowCircleUp, Bank, CalendarCheck, CheckCircle, DownloadSimple, Handshake, List, Plus, UserPlus, Warning } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { useToast } from '@/components/ui/Toast'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { Fenetre } from '@/components/mf/form'
import { HH_CSS } from '../../hub-css'
import { CARTES_CSS } from '../_ui/cartes-css'
import { parMois, type Cout } from '@/lib/admin/couts'
import { INDY_VENTE, aCompleter, SEUIL_MICRO, SEUIL_TVA, avisStatut, net, netPartenaire, nomMois } from '@/lib/admin/compta'
import { PRICES } from '@/lib/admin/revenue'
import type { VentesData } from '@/lib/admin/sales-load'
import { enregistrerCout, relireStripe, supprimerCout, telechargerCompta } from './actions'
import Factures, { EditerPiece } from './Factures'
import { VENTES_CSS } from './ventes-css'
import { champ, euro, lab, pl } from './ui'

const METIER = { photographe: 'Photographe', menage: 'Équipe de ménage', depannage: 'Dépannage', hote: 'Hôte' } as const
const PLURIEL = { photographe: 'photographe', menage: 'équipe', depannage: 'dépanneur', hote: 'hôte' } as const
const fr = (j: string) => `${Number(j.slice(8, 10))} ${nomMois(j)} ${j.slice(0, 4)}`

function Ligne({ t, q, v, z }: { t: string; q?: string | null; v: string; z?: boolean }) {
  return <div className={z ? 'z' : undefined}><span>{t}</span><b>{v}</b>{q && <small>{q}</small>}</div>
}

function Relire() {
  const [pending, start] = useTransition()
  const toast = useToast()
  return <button type="button" className="ac-b" disabled={pending} onClick={() => start(async () => {
    const r = await relireStripe().catch(() => null)
    if (!r || 'error' in r) toast.error(r && 'error' in r ? r.error : 'Stripe n’a pas été relu. Réessaie dans un instant.')
  })}><ArrowClockwise size={15} />{pending ? 'Lecture…' : 'Relire maintenant'}</button>
}

export default function VentesView({ data }: { data: VentesData }) {
  const { bilan: b, couts, stripe } = data
  const [edite, setEdite] = useState<Cout | 'nouveau' | null>(null)
  const [voirAbos, setVoirAbos] = useState(false)
  const [versement, setVersement] = useState(false)
  const perd = b.reste < 0
  const rentre = b.hotes + b.pros + b.partenaires, sort = b.outils + b.cotisations + b.stripe
  const statut = avisStatut(rentre)
  // En janvier, avril, juillet et octobre, c'est le trimestre d'avant qu'il faut déclarer
  const tri0 = (Number(data.aujourdhui.slice(5, 7)) - 1) % 3 === 0 ? 0 : 1
  const [tri, setTri] = useState(tri0)
  const q = data.trimestres[tri]

  const actions = [
    data.aPayer > 0 && { k: 'payer', ic: UserPlus, t: `Relancer ${data.aPayer > 1 ? `les ${data.aPayer} pros qui n’ont` : 'le pro qui n’a'} pas fini de payer`, d: 'L’inscription est commencée, il manque le paiement', g: data.aPayer * net(PRICES.proFondateur), href: '/dashboard/admin/pros', b: 'Voir les pros' },
    data.gratuits > 0 && { k: 'gratuit', ic: ArrowCircleUp, t: `Proposer la fiche payante ${data.gratuits > 1 ? `aux ${data.gratuits} pros` : 'au pro'} en gratuit`, d: 'Déjà en ligne, sans abonnement', g: data.gratuits * net(PRICES.proFondateur), href: '/dashboard/admin/pros', b: 'Voir les pros' },
    { k: 'indy', ic: Handshake, t: 'Amener un hôte de plus chez Indy', d: '10 € par inscription, 120 € de plus avec l’offre EI ou immobilier', g: netPartenaire(INDY_VENTE), href: '/dashboard/admin/visibilite?onglet=partenaires', b: 'Voir les clics' },
  ].filter(x => !!x)
  // Le mois qui suit un trimestre, la déclaration passe en premier
  const aDeclarer = tri0 === 0 && stripe ? data.trimestres[0] : null
  const incompletes = data.pieces.filter(p => p.sens === 'depense' && aCompleter(p)).length
  const conseils = couts.filter(c => c.conseil && c.gain_an)
  const cta = data.aPayer ? { t: `Relancer ${pl(data.aPayer, 'pro')}`, href: '/dashboard/admin/pros' } : { t: 'Voir mes pros', href: '/dashboard/admin/pros' }

  const max = Math.max(1, ...(stripe?.mois ?? []).map(m => m.recu))
  const groupes = stripe ? [...stripe.abos.reduce((m, a) => {
    const k = `${a.metier}|${a.prix}|${a.mensuel}`, g = m.get(k)
    return m.set(k, { ...a, n: (g?.n ?? 0) + 1 })
  }, new Map<string, (typeof stripe.abos)[number] & { n: number }>()).values()].sort((x, y) => y.n * y.prix * (y.mensuel ? 12 : 1) - x.n * x.prix * (x.mensuel ? 12 : 1)) : []
  const annuels = (stripe?.abos ?? []).filter(a => !a.mensuel && !a.sArrete)
  const suite = [...annuels.reduce((m, a) => m.set(a.fin.slice(0, 7), (m.get(a.fin.slice(0, 7)) ?? 0) + a.prix), new Map<string, number>())].sort().slice(0, 4)
  const parMoisAbo = (stripe?.abos ?? []).filter(a => a.mensuel && !a.sArrete).reduce((s, a) => s + a.prix, 0)
  const retard = (stripe?.abos ?? []).filter(a => a.retard).length

  const lead = !data.coutsLisibles || !couts.length ? 'Ajoute ce que tu paies pour voir ce qu’il te reste vraiment.'
    : perd ? `Tes abonnés et tes partenaires paient ${b.pct} % de ce que Guidhôte te coûte.` : 'Tes abonnés et tes partenaires paient tout ce que Guidhôte te coûte.'

  return (
    <div className="ac ac-page">
      <InlineStyle css={HH_CSS + CARTES_CSS + VENTES_CSS} />
      <div className="ac-g">
        <section className="hh-c hh-hero s2">
          <div className="hh-hero-top">
            <h1 className="hh-h1">{perd ? 'Il te manque' : 'Tu gagnes'} <em>{euro(Math.abs(b.reste), 0)} sur un an</em></h1>
            <p className="hh-lead">{lead}{b.sansPrix.length ? ` Il manque encore le prix : ${b.sansPrix.join(', ')}.` : ''}</p>
            <div className="ve-ba" role="img" aria-label={`${b.pct} % des coûts couverts`}><i style={{ width: `${Math.min(100, b.pct)}%` }} /></div>
            <Link prefetch={false} href={cta.href} className="hh-cta y">{cta.t} <ArrowRight size={16} weight="bold" /></Link>
          </div>
          <div>
            {b.manque && <p className="ve-un">Pour être rentable, un seul des trois suffit :</p>}
            <div className="hh-hstats">
              {b.manque ? <>
                <div><small>Fiches pros</small><b>{b.manque.pros}</b><i>de plus</i></div>
                <div><small>Ventes Indy</small><b>{b.manque.indy}</b><i>avec offre</i></div>
                <div><small>Hôtes abonnés</small><b>{b.manque.hotes}</b><i>de plus</i></div>
              </> : <>
                <div><small>Ça rentre</small><b>{euro(rentre, 0)}</b><i>sur un an</i></div>
                <div><small>Ça sort</small><b>{euro(sort, 0)}</b><i>sur un an</i></div>
                <div><small>Par mois</small><b>{euro(b.reste / 12, 0)}</b><i>en moyenne</i></div>
              </>}
            </div>
          </div>
        </section>

        <section className="hh-c s2">
          <div className="ac-h"><h2 className="ac-t">Le calcul</h2><small>sur un an</small></div>
          <div className="ac-ca ve-ca">
            {b.pros > 0 && <Ligne t={pl(data.nbPros, 'fiche pro', 'fiches pros')} v={euro(b.pros, 0)} />}
            {b.hotes > 0 && <Ligne t={pl(data.nbHotes, 'hôte abonné', 'hôtes abonnés')} v={euro(b.hotes, 0)} />}
            <Ligne t="Partenaires" q={!data.partenairesOk ? 'illisibles pour l’instant, comptés à zéro' : `gagnés sur 12 mois, payés une seule fois${data.enAttente ? `, ${euro(data.enAttente, 0)} en attente` : ''}`} v={data.partenairesOk ? euro(b.partenaires, 0) : '?'} />
            <Ligne t="Tes outils" v={`− ${euro(b.outils, 0)}`} />
            <Ligne t="Cotisations" q="estimées à 22 %" v={`− ${euro(b.cotisations, 0)}`} />
            <Ligne t="Frais Stripe" q={stripe ? 'les vrais, sur 12 mois' : 'estimés, Stripe ne répond pas'} v={`− ${euro(b.stripe, 0)}`} />
            <Ligne z t={perd ? 'Il te manque' : 'Il te reste'} v={euro(Math.abs(b.reste), 0)} />
          </div>
        </section>

        <section className="hh-c s2">
          <div className="ac-h"><h2 className="ac-t">L’argent reçu sur Stripe</h2>{stripe && <small>lu le {fr(stripe.lu)}</small>}</div>
          {!stripe ? <p className="ac-n" style={{ marginTop: 10 }}>Stripe ne répond pas pour le moment. Recharge la page dans quelques minutes.</p> : <>
            {stripe.mois.length > 0 && <div className="ve-mo">{stripe.mois.map(m => <div key={m.mois}><b>{euro(m.recu, 0)}</b><i style={{ height: Math.max(3, Math.round(Math.max(0, m.recu) / max * 104)) }} />{nomMois(m.mois, true)}</div>)}</div>}
            <div className="ac-ca">
              <Ligne t={stripe.depuis ? `Reçu depuis ${nomMois(stripe.depuis)} ${stripe.depuis.slice(0, 4)}` : 'Reçu'} v={euro(stripe.recu)} />
              <Ligne t="Frais Stripe" v={`− ${euro(stripe.frais)}`} />
              <Ligne t="Versé sur ton compte bancaire" v={euro(stripe.vire)} />
              <Ligne t="Encore chez Stripe" v={euro(stripe.solde)} />
            </div>
            <p className="ac-n" style={{ margin: '10px 0 0' }}>Relu une fois par semaine, et dès qu’un abonné paie.</p>
            <p className="push"><Relire /></p>
          </>}
        </section>

        <section className="hh-c s2">
          <div className="ac-h"><h2 className="ac-t">{stripe ? `Tes ${pl(stripe.abos.length, 'abonnement')}`.replace('Tes 1 ', 'Ton ') : 'Tes abonnements'}</h2>{stripe && stripe.abos.length > 0 && <small>{retard ? `${retard} en retard de paiement` : 'tous à jour'}</small>}</div>
          {!stripe ? <p className="ac-n" style={{ marginTop: 10 }}>Ils reviendront avec Stripe.</p> : !stripe.abos.length ? <p className="ac-n" style={{ marginTop: 10 }}>Aucun abonnement actif.</p> : <>
            <div className="ac-ca">{groupes.map(g => <Ligne key={`${g.metier}${g.prix}${g.mensuel}`} t={pl(g.n, PLURIEL[g.metier]) + (g.metier === 'menage' ? ' de ménage' : '')} q={`${euro(g.prix)} par ${g.mensuel ? 'mois' : 'an'}`} v={euro(g.n * g.prix * (g.mensuel ? 12 : 1), 0)} />)}</div>
            {suite.length > 0 && <p className="ac-post" style={{ marginTop: 12 }}><b style={{ fontWeight: 600 }}>Prochains renouvellements</b><br />{suite.map(([m, v]) => `${nomMois(m)} ${m.slice(0, 4)} : ${euro(v, 0)}`).join(', ')}.{parMoisAbo > 0 && ` D’ici là, ${euro(parMoisAbo)} par mois.`}</p>}
            <p className="push"><button type="button" className="ac-b" onClick={() => setVoirAbos(true)}><List size={16} />Voir chaque abonné</button></p>
          </>}
        </section>

        <section className="hh-c">
          <div className="ac-h"><h2 className="ac-t">Ce que tu peux faire</h2><small>ce que ça te laisse sur un an, après frais et cotisations</small></div>
          <div className="ve-ac">
            {aDeclarer && <div><span className="ac-ic y"><Bank size={18} /></span><span className="x"><b>Déclarer {aDeclarer.nom} à l’Urssaf</b><small>Avant le {aDeclarer.limite}, même si le total est à zéro</small></span><b className="g">{euro(aDeclarer.total)}</b><a href="#declarer" className="ac-b" onClick={() => setTri(0)}>Voir le détail</a></div>}
            {incompletes > 0 && <div><span className="ac-ic y"><Warning size={18} /></span><span className="x"><b>Compléter {pl(incompletes, 'facture')}</b><small>Il manque une information que je n’ai pas pu lire</small></span><a href="#factures" className="ac-b">Compléter</a></div>}
            {actions.map(({ ic: Ic, ...a }) => <div key={a.k}><span className="ac-ic y"><Ic size={18} /></span><span className="x"><b>{a.t}</b><small>{a.d}</small></span><b className="g">+ {euro(a.g, 0)}</b><Link prefetch={false} href={a.href} className="ac-b">{a.b}</Link></div>)}
            {conseils.map(c => <div key={c.id}><span className="ac-ic y"><CalendarCheck size={18} /></span><span className="x"><b>Payer moins cher : {c.nom}</b><small>{c.conseil}</small></span><b className="g">+ {euro(c.gain_an!, 0)}</b><button type="button" className="ac-b" onClick={() => setEdite(c)}>Changer le prix</button></div>)}
          </div>
        </section>

        <section className="hh-c s2" id="declarer">
          <div className="ac-h"><h2 className="ac-t">À déclarer à l’Urssaf</h2><small>avant frais, avant le {q.limite}</small></div>
          <div className="ac-w" role="group" aria-label="Trimestre" style={{ marginTop: 12 }}>{data.trimestres.map((x, i) => <button key={x.nom} type="button" aria-pressed={tri === i} className={`ac-b${tri === i ? ' p' : ''}`} onClick={() => setTri(i)}>{i ? 'En cours' : 'Trimestre d’avant'}</button>)}</div>
          {stripe ? <div className="ac-ca ve-ca">
            {q.mois.map(m => <Ligne key={m.mois} t={nomMois(m.mois)} v={euro(m.montant)} />)}
            <Ligne z t={q.nom} q={q.ajoutes ? `dont ${euro(q.ajoutes)} de versements ajoutés` : 'sans les versements des partenaires'} v={euro(q.total)} />
          </div> : <p className="ac-n" style={{ marginTop: 10 }}>Le total reviendra avec Stripe.</p>}
          <p className="ac-n" style={{ margin: '10px 0 0' }}>Tout ce que tu encaisses compte, même si tu l’investis dans tes outils. Ajoute ce que tes partenaires t’ont versé.</p>
          <div className="push ac-w">{data.piecesLisibles && <button type="button" className="ac-b" onClick={() => setVersement(true)}><Plus size={15} weight="bold" />Ajouter un versement</button>}<Telecharger quoi="recettes" an={Number(q.mois[0].mois.slice(0, 4))} texte="Livre des recettes" /></div>
        </section>

        <section className="hh-c s2">
          <h2 className="ac-t">Micro-entreprise, EURL ou holding ?</h2>
          <p className={`ve-av${statut === 'rester' ? '' : ' w'}`}>{statut === 'rester' ? <CheckCircle size={26} /> : <Warning size={26} />}{{ rester: 'Reste en micro-entreprise', revoir: 'Refais le calcul', tva: 'La TVA approche', limite: 'La limite approche' }[statut]}</p>
          <div className="ve-st">
            <p><b>EURL : {statut === 'rester' ? 'non' : 'à étudier'}.</b> {statut === 'rester' ? `Tu gagnerais au plus ${euro(b.cotisations, 0)} de cotisations par an. La créer coûte environ 200 €, et il faut ensuite une vraie comptabilité.` : 'Tes recettes sont assez hautes pour comparer avec un comptable, surtout si tes outils coûtent plus de la moitié.'}</p>
            <p><b>Holding : pas maintenant.</b> Elle sert à garder les bénéfices d’une société pour les réinvestir. Utile le jour où une société te verse des dividendes dont tu n’as pas besoin pour vivre, ou avant de vendre tes parts.</p>
          </div>
          {([['TVA à facturer à partir de', SEUIL_TVA], ['Limite de la micro-entreprise', SEUIL_MICRO]] as const).map(([t, s]) => <div key={t} className="ac-ja"><p><span>{t}</span><b>{euro(s, 0)} par an</b></p><span><i className={rentre >= s * 0.9 ? 'w' : undefined} style={{ width: `${Math.max(1, Math.min(100, rentre / s * 100))}%` }} /></span></div>)}
        </section>

        <Factures data={data} />

        <section className="hh-c s2">
          <div className="ac-h"><h2 className="ac-t">Tes outils</h2><small>{euro(b.outils / 12)} par mois, touche une ligne pour changer le prix</small></div>
            <div className="ac-ca">
              {couts.map(c => (
                <button key={c.id} type="button" onClick={() => setEdite(c)} aria-label={`Modifier ${c.nom}`}>
                  <span>{c.nom}</span>
                  {c.montant === null ? <span className="ac-tag y">Donner le prix</span> : <b>{euro(parMois(c))}</b>}
                  {(c.detail || (c.periode === 'an' && c.montant !== null)) && <small>{[c.detail, c.periode === 'an' && c.montant !== null ? `${euro(c.montant)} par an` : null].filter(Boolean).join(', ')}</small>}
                </button>
              ))}
            </div>
            {data.coutsLisibles && <p className="push"><button type="button" className="ac-b" onClick={() => setEdite('nouveau')}><Plus size={15} weight="bold" />Ajouter un coût</button></p>}
        </section>
      </div>
      {edite && <EditerCout cout={edite === 'nouveau' ? null : edite} onClose={() => setEdite(null)} />}
      {versement && <EditerPiece piece={null} couts={couts} onClose={() => setVersement(false)} />}
      {voirAbos && stripe && <Fenetre title="Tes abonnés" sous="Du prochain renouvellement au plus lointain" onClose={() => setVoirAbos(false)} width={560}>
        <div className="ac ac-ca">{stripe.abos.map((a, i) => <Ligne key={i} t={a.nom} v={`${euro(a.prix)} par ${a.mensuel ? 'mois' : 'an'}`} q={`${METIER[a.metier]}, ${a.retard ? 'paiement en retard' : a.sArrete ? `s’arrête le ${fr(a.fin)}` : `renouvelé le ${fr(a.fin)}`}`} />)}</div>
      </Fenetre>}
    </div>
  )
}

export function Telecharger({ quoi, an, texte }: { quoi: 'recettes' | 'achats'; an: number; texte: string }) {
  const toast = useToast()
  const [pending, start] = useTransition()
  return <button type="button" className="ac-b" disabled={pending} onClick={() => start(async () => {
    const r = await telechargerCompta(quoi, an).catch(() => ({ error: 'Le fichier n’est pas prêt. Réessaie dans un instant.' }))
    if ('error' in r) { toast.error(r.error); return }
    const u = URL.createObjectURL(new Blob([r.contenu], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a'); a.href = u; a.download = r.nom; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000)
  })}><DownloadSimple size={16} />{pending ? 'Préparation…' : `${texte} ${an}`}</button>
}

function EditerCout({ cout, onClose }: { cout: Cout | null; onClose: () => void }) {
  const toast = useToast()
  const { confirm, dialog } = useConfirm()
  const [pending, start] = useTransition()
  const [erreur, setErreur] = useState<string | null>(null)
  const [nom, setNom] = useState(cout?.nom ?? '')
  const [montant, setMontant] = useState(cout?.montant != null ? String(cout.montant).replace('.', ',') : '')
  const [periode, setPeriode] = useState<'mois' | 'an'>(cout?.periode ?? 'mois')
  const [detail, setDetail] = useState(cout?.detail ?? '')

  function lancer(action: () => Promise<{ ok: true } | { error: string }>, ok: string) {
    setErreur(null)
    start(async () => {
      const r = await action().catch(() => ({ error: 'L’enregistrement n’est pas passé. Essaie encore dans un instant.' }))
      if ('error' in r) setErreur(r.error)
      else { toast.success(ok); onClose() }
    })
  }

  return (
    <Fenetre title={cout ? cout.nom : 'Ajouter un coût'} onClose={onClose} width={440}>
      <form className="ac" style={{ display: 'grid', gap: 14 }} onSubmit={e => { e.preventDefault(); lancer(() => enregistrerCout(cout?.id ?? null, { nom, montant, periode, detail }), 'Coût enregistré') }}>
        <label style={lab}>Nom<input style={champ} value={nom} onChange={e => setNom(e.target.value)} maxLength={80} autoFocus={!cout} /></label>
        <label style={lab}>Prix en euros, TVA comprise<input style={champ} inputMode="decimal" value={montant} onChange={e => setMontant(e.target.value)} placeholder="21,60" autoFocus={!!cout} /></label>
        <div className="ac-w" role="group" aria-label="Fréquence">
          {(['mois', 'an'] as const).map(p => <button key={p} type="button" aria-pressed={periode === p} className={`ac-b${periode === p ? ' p' : ''}`} onClick={() => setPeriode(p)}>Par {p}</button>)}
        </div>
        <label style={lab}>Précision (facultatif)<input style={champ} value={detail} onChange={e => setDetail(e.target.value)} maxLength={120} placeholder="le 18 du mois" /></label>
        {erreur && <p className="ac-err" role="alert">{erreur}</p>}
        <div className="ac-w" style={{ justifyContent: 'space-between' }}>
          <button type="submit" className="ac-b p" disabled={pending}>{pending ? 'Enregistrement…' : 'Enregistrer'}</button>
          {cout && <button type="button" className="ac-b" disabled={pending} onClick={async () => { if (await confirm({ message: `Retirer « ${cout.nom} » de tes coûts ?`, confirmLabel: 'Retirer', danger: true })) lancer(() => supprimerCout(cout.id), 'Coût retiré') }}>Retirer</button>}
        </div>
      </form>
      {dialog}
    </Fenetre>
  )
}
