'use client'

// Reçu de séjour (30/12/2026, maquette validée par Jason). Remplace la fenêtre
// « Facture » : tout vient de la réservation, l'hôte vérifie puis envoie.
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Buildings, CheckCircle, Copy, DownloadSimple, ShareNetwork, User } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { Erreur, Fenetre, Grand, Interrupteur, Ligne, Pastilles } from '@/components/mf/form'
import { INDY_URL, TIIME_URL } from '@/lib/pros/invoicing-partners'
import { nomFichier, telecharger } from '@/lib/affiche/sortie'
import { composerRecu, erreurRecu, messageRecu, type ErreurRecu, type LangueRecu, type MoyenRecu, type RecuDonnees } from '@/lib/voyageurs/recu'
import { getRecuInfos } from '../recu-actions'

const CSS = `
.rc{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;align-items:start}.rc>div{display:grid;gap:10px;min-width:0}
.rc-h{border-radius:20px;padding:26px;color:#fff;background:linear-gradient(140deg,#0A5A4A,#004C3F 45%,#00261F)}.rc-h small{display:block;font-size:13px;color:#CFE3DA}
.rc-h h3{margin:8px 0 10px;font:300 36px/1.1 var(--font-fraunces),serif;color:#fff}.rc-h h3 em{color:#FFD56B}.rc-h p{margin:0 0 16px;font-size:15px;line-height:1.5;color:#E3EEE9}.rc-h>div{display:flex;flex-wrap:wrap;gap:8px}
.rc-p{position:sticky;top:0;border-radius:20px;overflow:hidden;background:#fff;color:#1A2B25;border:1px solid var(--panel-border)}
.rc-t{display:flex;justify-content:space-between;align-items:flex-start;gap:14px;padding:26px;background:#004C3F;color:#fff}.rc-t>div{min-width:0;overflow-wrap:anywhere}.rc-t small{display:block;font-size:13px;line-height:1.4;color:#CFE3DA}.rc-t b{display:block;margin:6px 0 4px;font:400 27px/1.15 var(--font-fraunces),serif}
.rc-t>span{flex:none;padding:6px 14px;border-radius:99px;background:#FFD56B;color:#3A2C00;font-size:13px;font-weight:600}
.rc-c{padding:24px 26px}.rc-d{display:grid;grid-template-columns:1fr auto 1fr;gap:10px;align-items:center;margin-bottom:18px}.rc-d small{display:block;font-size:13px;color:#55645E}.rc-d b{font:400 19px/1.25 var(--font-fraunces),serif}.rc-d>div:last-child{text-align:right}.rc-d>span{padding:6px 12px;border-radius:99px;background:#EAF1EC;color:#004C3F;font-size:13px;font-weight:600;white-space:nowrap}
.rc-l{display:flex;justify-content:space-between;gap:16px;padding:11px 0;border-top:1px solid #E6E8E2;font-size:14.5px}.rc-l span{color:#55645E}.rc-l b{font-weight:500;text-align:right;min-width:0;overflow-wrap:anywhere}
.rc-s{display:flex;justify-content:space-between;align-items:baseline;gap:14px;padding-top:14px;border-top:2px solid #004C3F;font-weight:600}.rc-s b{font:400 31px/1.2 var(--font-fraunces),serif;color:#004C3F;white-space:nowrap}.rc-c>p{margin:16px 0 0;font-size:13px;line-height:1.5;color:#55645E;overflow-wrap:anywhere}
.rc-n{margin:0;padding:13px 16px;border-radius:16px;background:var(--mf-soft);font-size:14px;line-height:1.5;color:var(--text-2)}
.rc-e{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:10px}.rc-e>div{padding:20px;border-radius:20px;background:var(--tile-bg)}.rc-e>div.on{background:var(--mf-ambbg)}.rc-e small{display:block;font-size:13px;color:var(--text-3)}.rc-e b{display:block;margin:6px 0;font:400 21px/1.2 var(--font-fraunces),serif;color:var(--accent-text)}.rc-e p{margin:0;font-size:14px;line-height:1.55;color:var(--text-2)}.rc-e .on small,.rc-e .on b{color:var(--mf-amb)}
@media(max-width:860px){.rc{grid-template-columns:minmax(0,1fr)}.rc-p{position:static}.rc-h,.rc-c,.rc-t{padding:20px}.rc-h h3{font-size:31px}.rc-d b{font-size:16px}}
`
const ERREURS: Record<ErreurRecu, string> = {
  montant: 'Écris le prix du séjour pour préparer le reçu.',
  menage: 'Le ménage dépasse le prix du séjour. Le prix du séjour comprend le ménage.',
  entreprise: "Écris le nom de l'entreprise.",
  voyageur: 'Écris le nom du voyageur.',
}
const nb = (n: number | null | undefined) => typeof n === 'number' && Number.isFinite(n) ? n : null

export interface RecuInfos {
  hote: string; numero: string; adresse: string; pays: string; menage: number | null
  facture: { numero: string; lien: string } | null
}
export interface RecuProps {
  sejour: { id: string; logement: string | null; date_arrivee: string; date_depart: string; montant: number | null }
  prenom: string; nom: string; langue: LangueRecu; today: string
  /** Nom de la plateforme qui a encaissé, sinon null */
  plateforme: string | null
  onClose: () => void
}

/** La fenêtre : lit d'abord les informations du logement et de l'hôte */
export default function RecuSejour(p: RecuProps) {
  const [infos, setInfos] = useState<RecuInfos | null>(null), [rate, setRate] = useState(false)
  useEffect(() => {
    let la = true
    getRecuInfos(p.sejour.id).then(r => { if (la) { if (r) setInfos(r); else setRate(true) } }, () => { if (la) setRate(true) })
    return () => { la = false }
  }, [p.sejour.id])
  return (
    <Fenetre title="Reçu de séjour" sous="Pour un voyageur qui te demande un justificatif" onClose={p.onClose} width={1080}>
      <InlineStyle css={CSS} />
      {rate ? <Erreur>Le reçu n&apos;a pas pu s&apos;ouvrir. Ferme cette fenêtre et réessaie.</Erreur>
        : infos ? <RecuCorps {...p} infos={infos} /> : <p role="status" style={{ minHeight: 320, color: 'var(--text-3)' }}>Je prépare le reçu…</p>}
    </Fenetre>
  )
}

function RecuCorps({ sejour, prenom, nom, langue: l0, today, plateforme, infos }: RecuProps & { infos: RecuInfos }) {
  const [pour, setPour] = useState<'voyageur' | 'entreprise'>('voyageur')
  const [voyageur, setVoyageur] = useState(`${prenom} ${nom}`.trim()), [entreprise, setEntreprise] = useState('')
  const [langue, setLangue] = useState<LangueRecu>(l0)
  const [montant, setMontant] = useState<number | null>(nb(sejour.montant))
  const [menage, setMenage] = useState<number | null>(() => { const m = nb(infos.menage), t = nb(sejour.montant); return m && t && m < t ? m : null })
  const [taxe, setTaxe] = useState<number | null>(null)
  const [paye, setPaye] = useState(!!plateforme || sejour.date_depart.slice(0, 10) <= today)
  const [moyen, setMoyen] = useState<MoyenRecu | 'rien'>('rien')
  const [err, setErr] = useState<string | null>(null), [fait, setFait] = useState<string | null>(null), [enCours, setEnCours] = useState(false)
  const [partage, setPartage] = useState(false)
  useEffect(() => {
    try { setPartage(matchMedia('(pointer: coarse)').matches && !!navigator.canShare?.({ files: [new File(['x'], 'x.pdf', { type: 'application/pdf' })] })) } catch { /* pas de partage */ }
  }, [])

  const d: RecuDonnees = useMemo(() => ({
    sejourId: sejour.id, langue, voyageur, entreprise: pour === 'entreprise' ? entreprise : '',
    logement: sejour.logement?.trim() || (langue === 'fr' ? 'Mon logement' : langue === 'pt' ? 'Alojamento' : 'Accommodation'), adresse: infos.adresse,
    arrivee: sejour.date_arrivee, depart: sejour.date_depart, montant: montant ?? 0, menage, taxe, paye, moyen: moyen === 'rien' ? null : moyen,
    hote: infos.hote, numero: infos.numero,
  }), [sejour, langue, voyageur, entreprise, pour, montant, menage, taxe, paye, moyen, infos])
  const r = composerRecu(d), pt = infos.pays === 'PT'
  useEffect(() => { setErr(null); setFait(null) }, [d])

  async function sortir(mode: 'pdf' | 'partage') {
    const e = erreurRecu(d, pour === 'entreprise')
    if (e) { setErr(ERREURS[e]); return }
    setErr(null); setEnCours(true)
    try {
      const { construireRecuPdf } = await import('@/lib/voyageurs/recu-pdf')
      const blob = construireRecuPdf(r).output('blob'), fichier = `${nomFichier(paye ? 'recu' : 'recapitulatif', voyageur)}-${sejour.date_arrivee.slice(0, 10)}.pdf`
      if (mode === 'partage') await navigator.share({ files: [new File([blob], fichier, { type: 'application/pdf' })] })
      else { telecharger(blob, fichier); setFait('PDF téléchargé.') }
    } catch (x) {
      if ((x as Error)?.name !== 'AbortError') setErr("Le PDF n'a pas pu être préparé. Réessaie.")
    } finally { setEnCours(false) }
  }
  async function copier() {
    try { await navigator.clipboard.writeText(messageRecu(d, prenom)); setFait('Message copié : colle-le, puis joins le PDF.') } catch { setErr("Le message n'a pas pu être copié.") }
  }

  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <div className="rc">
        <div>
          <section className="rc-h">
            <small>{sejour.logement ?? 'Séjour'}, {r.nuits.replace(/[a-z]+$/, '')}nuit{r.nuits.startsWith('1 ') ? '' : 's'}</small>
            <h3>Le {paye ? 'reçu' : 'récapitulatif'} de {prenom || 'ton voyageur'} est <em>prêt</em></h3>
            <p>Tout vient de la réservation. Vérifie les montants, puis envoie.</p>
            <div>
              {partage && <button type="button" className="mf-cta y" disabled={enCours} onClick={() => sortir('partage')}><ShareNetwork size={17} />Envoyer le PDF</button>}
              <button type="button" className={`mf-cta ${partage ? 'w' : 'y'}`} disabled={enCours} onClick={() => sortir('pdf')}><DownloadSimple size={17} />{enCours ? 'Je le prépare…' : 'Télécharger le PDF'}</button>
              <button type="button" className="mf-cta w" onClick={copier}><Copy size={17} />Copier le message</button>
            </div>
            {fait && <p role="status" style={{ display: 'flex', gap: 7, alignItems: 'center', margin: '14px 0 0' }}><CheckCircle size={18} weight="fill" color="#FFD56B" />{fait}</p>}
          </section>
          {err && <Erreur>{err}</Erreur>}
          {plateforme && <p className="rc-n">Ce séjour vient de {plateforme}. Le voyageur a pu y payer des frais en plus : pour le montant exact qu&apos;il a réglé, il trouve son propre reçu dans son compte {plateforme}.</p>}
          {infos.facture && <p className="rc-n">Une facture existe déjà pour ce séjour. <a href={infos.facture.lien} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent-text)', fontWeight: 600 }}>Ouvrir la facture {infos.facture.numero}</a></p>}
          <div className="fm">
            <Pastilles label="À quel nom ?" value={pour} onChange={setPour} choix={[{ v: 'voyageur', t: 'Le voyageur', Icon: User }, { v: 'entreprise', t: 'Son entreprise', Icon: Buildings }]} />
            <Ligne Icon={User} label="Nom du voyageur" large><input value={voyageur} maxLength={120} onChange={e => setVoyageur(e.target.value)} /></Ligne>
            {pour === 'entreprise' && <Ligne Icon={Buildings} label="Nom de l'entreprise" large><input value={entreprise} maxLength={140} autoFocus onChange={e => setEntreprise(e.target.value)} placeholder="Celui que le voyageur t'a donné" /></Ligne>}
            <Pastilles label="Langue du reçu" value={langue} onChange={setLangue} choix={[{ v: 'fr', t: 'Français' }, { v: 'en', t: 'English' }, { v: 'pt', t: 'Português' }]} />
            <Grand large label="Prix du séjour, ménage compris" value={montant} onChange={setMontant} />
            <div className="fm k w">
            <Grand label="Dont ménage" value={menage} onChange={setMenage} note="Facultatif" />
            <Grand label="Taxe de séjour en plus" value={taxe} onChange={setTaxe} note="Facultatif" />
            </div>
            <Interrupteur t={plateforme ? 'Le séjour est payé' : "J'ai bien reçu le paiement"} s={paye ? undefined : 'Tant que ce n\'est pas coché, le document s\'appelle récapitulatif.'} on={paye} onChange={setPaye} />
            {paye && !plateforme && <Pastilles<MoyenRecu & string | 'rien'> label="Payé comment ?" value={moyen ?? 'rien'} onChange={setMoyen} choix={[{ v: 'rien', t: 'Ne pas préciser' }, { v: 'virement', t: 'Virement' }, { v: 'carte', t: 'Carte' }, { v: 'especes', t: 'Espèces' }]} />}
          </div>
        </div>
        <section className="rc-p" aria-label="Aperçu du reçu">
          <div className="rc-t"><div><small>{r.titre} {r.ref}</small><b>{r.logement}</b>{r.adresse && <small>{r.adresse}</small>}</div><span>{r.etat}</span></div>
          <div className="rc-c">
            <div className="rc-d"><div><small>{r.arrivee[0]}</small><b>{r.arrivee[1]}</b></div><span>{r.nuits}</span><div><small>{r.depart[0]}</small><b>{r.depart[1]}</b></div></div>
            {r.lignes.map(([a, b]) => <div className="rc-l" key={a}><span>{a}</span><b>{b}</b></div>)}
            <div className="rc-s"><span>{r.totalNom}</span><b>{r.total}</b></div>
            <p>{r.pied}</p>
          </div>
        </section>
      </div>
      {!infos.numero && <p className="rc-n">Ton SIRET ou ton NIF n&apos;est pas renseigné. S&apos;il doit apparaître, ajoute-le dans <Link href="/dashboard/profil#facturation" style={{ color: 'var(--accent-text)', fontWeight: 600 }}>Mon compte</Link>.</p>}
      <h3 style={{ margin: '14px 0 2px', font: '400 23px/1.2 var(--font-fraunces),serif', color: 'var(--text)' }}>Et la facture électronique ?</h3>
      <div className="rc-e">
        {pt ? <div className="on"><small>Ton logement est au Portugal</small><b>Portal das Finanças</b><p>La fatura se fait là-bas ou avec un logiciel certifié. Ce reçu reste un simple récapitulatif.</p></div> : <>
          <div><small>Tu loues en meublé, sans services</small><b>Le reçu suffit</b><p>Ta location est exonérée de TVA : tu n&apos;as pas de facture électronique à émettre. Tu dois seulement pouvoir recevoir celles de tes fournisseurs.</p></div>
          <div className="on"><small>Tu factures la TVA, ou au moins 3 services sur 4</small><b>Le 1er septembre 2027</b><p>Petit-déjeuner, ménage, linge, accueil : tes factures passeront par une plateforme agréée, par exemple <a href={TIIME_URL} target="_blank" rel="sponsored noopener" style={{ color: 'inherit', textDecoration: 'underline' }}>Tiime</a> ou <a href={INDY_URL} target="_blank" rel="sponsored noopener" style={{ color: 'inherit', textDecoration: 'underline' }}>Indy</a> (liens affiliés). <Link prefetch={false} href="/dashboard/finances/fiscalite#facture-electronique" style={{ color: 'inherit', textDecoration: 'underline' }}>Voir ma situation</Link></p></div>
        </>}
      </div>
    </div>
  )
}
