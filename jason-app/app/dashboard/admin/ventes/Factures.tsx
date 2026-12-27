'use client'

// Les factures de Jason (27/12/2026, « un peu comme Pennylane ») : il les
// dépose, l'app lit le fournisseur, la date et le montant, les range avec le
// bon outil et dit celles qui manquent. Celles reçues dans son Gmail arrivent
// toutes seules (lib/admin/pieces.ts).

import { useMemo, useRef, useState, useTransition } from 'react'
import { ArrowsClockwise, ArrowSquareOut, FileArrowUp, FileText, Tray, Warning } from '@phosphor-icons/react/dist/ssr'
import { useToast } from '@/components/ui/Toast'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { Fenetre } from '@/components/mf/form'
import { CalendarInput } from '@/components/ui/CalendarInput'
import { createClient } from '@/lib/supabase/client'
import { compressImage } from '@/lib/images/compress'
import { aCompleter, nomMois, type Piece } from '@/lib/admin/compta'
import type { Cout } from '@/lib/admin/couts'
import type { VentesData } from '@/lib/admin/sales-load'
import { enregistrerPiece, lienPiece, preparerPiece, rangerPiece, releverMaintenant, supprimerPiece } from './actions'
import { Telecharger } from './VentesView'
import RelativeTime from '@/components/ui/RelativeTime'
import { champ, euro, lab, pl } from './ui'

const MAX = 6 * 1024 * 1024
const RESEAU_MAIL = 'Ta boîte mail ne répond pas pour le moment. Réessaie dans quelques minutes.'
const RESEAU = 'La facture n’est pas partie. Vérifie ta connexion et réessaie.'

async function envoyer(file: File): Promise<Awaited<ReturnType<typeof rangerPiece>>> {
  try {
    const blob: Blob = file.type === 'application/pdf' ? file : await compressImage(file, 1600, 0.75)
    if (blob.size > MAX) return { error: `${file.name} est trop lourd : 6 Mo au plus.` }
    const p = await preparerPiece(blob.type)
    if ('error' in p) return p
    const { error } = await createClient().storage.from('admin-factures').uploadToSignedUrl(p.chemin, p.token, blob, { contentType: blob.type })
    return error ? { error: RESEAU } : await rangerPiece(p.chemin)
  } catch { return { error: RESEAU } }
}

export default function Factures({ data }: { data: VentesData }) {
  const toast = useToast()
  const [envoi, setEnvoi] = useState<{ fait: number; total: number } | null>(null)
  const [bilan, setBilan] = useState<{ ok: string; erreurs: string[] } | null>(null)
  const [survol, setSurvol] = useState(false)
  const [ouverte, setOuverte] = useState<Piece | null>(null)
  const [tout, setTout] = useState(false)
  const an = data.aujourdhui.slice(0, 4)
  const [releve, relever] = useTransition()
  const { le, erreur } = data.releve
  const { rangees, reste, total } = useMemo(() => {
    const dep = data.pieces.filter(p => p.sens === 'depense')
    return { reste: dep.filter(aCompleter), rangees: data.pieces.filter(p => !aCompleter(p)), total: dep.reduce((s, p) => s + (p.jour?.startsWith(an) ? p.montant ?? 0 : 0), 0) }
  }, [data.pieces, an])

  async function deposer(liste: File[]) {
    if (!liste.length || envoi) return
    const n = { rangee: 0, a_completer: 0, double: 0 }, erreurs: string[] = []
    setBilan(null)
    for (let i = 0; i < liste.length; i++) {
      setEnvoi({ fait: i, total: liste.length })
      const r = await envoyer(liste[i])
      if ('error' in r) erreurs.push(r.error); else n[r.etat]++
    }
    setEnvoi(null)
    const ok = [n.rangee && pl(n.rangee, 'facture rangée', 'factures rangées'), n.a_completer && `${n.a_completer} à compléter`, n.double && pl(n.double, 'déjà là', 'déjà là')].filter(Boolean).join(', ')
    if (ok) toast.success(ok)
    setBilan({ ok, erreurs: [...new Set(erreurs)] })
  }

  if (!data.piecesLisibles) return <section className="hh-c"><h2 className="ac-t">Tes factures</h2><p className="ac-n" style={{ marginTop: 10 }}>Elles arrivent dans quelques minutes. Recharge la page un peu plus tard.</p></section>

  const visibles = tout ? rangees : rangees.slice(0, 5)
  return (
    <section className="hh-c s2" id="factures">
      <div className="ac-h"><h2 className="ac-t">Tes factures</h2><small>{total > 0 ? `${euro(total)} dépensés en ${an}` : 'je les lis et je les range'}</small></div>
      <div className="ve-rl">
        <p>{erreur ? <><b>{erreur}.</b> Tu peux déposer tes factures ici en attendant.</> : <><b>Elles arrivent toutes seules de ton Gmail.</b> {le ? <>Vérifié <RelativeTime iso={le} />.</> : 'Première vérification dans l’heure.'}</>}</p>
        <button type="button" className="ac-b" disabled={releve} onClick={() => relever(async () => {
          const r = await releverMaintenant().catch(() => ({ error: RESEAU_MAIL }))
          if ('error' in r) toast.error(r.error); else toast.success(r.ajoutees ? pl(r.ajoutees, 'nouvelle facture', 'nouvelles factures') : 'Rien de nouveau')
        })}><ArrowsClockwise size={15} />{releve ? 'Je regarde…' : 'Vérifier'}</button>
      </div>
      <div className="ve-tr">
        {reste.map(p => <button key={p.id} type="button" onClick={() => setOuverte(p)}><span className="ac-ic y"><Warning size={18} /></span><span className="x"><b>{p.libelle || 'Facture à compléter'}</b><small>{!p.libelle ? 'De qui vient-elle ?' : p.montant === null ? 'Il manque le montant en euros' : 'Il manque la date'}</small></span><span className="ac-tag y">Compléter</span></button>)}
        {data.manquantes.slice(0, 4).map(m => <div key={`${m.cout}${m.mois}`}><span className="ac-ic y"><Tray size={18} /></span><span className="x"><b>{m.nom}</b><small>{m.mois ? `facture de ${nomMois(m.mois)} pas encore là` : 'facture de l’année pas encore là'}</small></span><span className="ac-tag y">Il manque</span></div>)}
        {visibles.map(p => <button key={p.id} type="button" onClick={() => setOuverte(p)}><span className="ac-ic"><FileText size={18} /></span><span className="x"><b>{p.libelle}</b><small>{[p.jour!.split('-').reverse().join('/'), p.sens === 'recette' && 'versement reçu', autreMonnaie(p)].filter(Boolean).join(', ')}</small></span><span className="m">{p.sens === 'recette' || p.montant! < 0 ? '+ ' : ''}{euro(Math.abs(p.montant!))}</span></button>)}
      </div>
      {data.manquantes.length > 4 && <p className="ac-n" style={{ marginTop: 8 }}>Et {pl(data.manquantes.length - 4, 'autre facture', 'autres factures')} à déposer.</p>}
      {!reste.length && !rangees.length && !data.manquantes.length && <p className="ac-n">Rien à ranger. Tes factures s’afficheront ici.</p>}
      <div className="push" style={{ display: 'grid', gap: 10 }}>
        <label className={`ve-dz${survol ? ' on' : ''}`} onDragOver={e => { e.preventDefault(); setSurvol(true) }} onDragLeave={() => setSurvol(false)} onDrop={e => { e.preventDefault(); setSurvol(false); void deposer([...e.dataTransfer.files]) }}>
          <FileArrowUp size={24} />
          <span><b>{envoi ? `Facture ${envoi.fait + 1} sur ${envoi.total}…` : 'Ajouter une facture'}</b><small>PDF ou photo, par exemple celles d’OVH</small></span>
          <input type="file" multiple accept="application/pdf,image/*" disabled={!!envoi} aria-label="Déposer des factures" onChange={e => { const l = [...(e.target.files ?? [])]; e.target.value = ''; void deposer(l) }} />
        </label>
        <div aria-live="polite">{bilan?.erreurs.map(x => <p key={x} className="ac-err" role="alert">{x}</p>)}</div>
        <div className="ac-w">
          {rangees.length > 5 && <button type="button" className="ac-b" onClick={() => setTout(!tout)}>{tout ? 'Réduire' : `Voir les ${rangees.length}`}</button>}
          {rangees.some(p => p.sens === 'depense') && <Telecharger quoi="achats" an={Number(an)} texte="Liste des achats" />}
        </div>
      </div>
      {ouverte && <EditerPiece piece={ouverte} couts={data.couts} onClose={() => setOuverte(null)} />}
    </section>
  )
}

/** « 30,00 $ » pour une facture convertie, rien pour une facture en euros */
const autreMonnaie = (p: Piece) => p.devise && p.devise !== 'EUR' && p.montant_devise != null ? Math.abs(p.montant_devise).toLocaleString('fr-FR', { style: 'currency', currency: p.devise, currencyDisplay: 'narrowSymbol' }) : null

/** Compléter ou corriger une facture ; sans pièce, ajouter un versement reçu hors Stripe */
export function EditerPiece({ piece, couts, onClose }: { piece: Piece | null; couts: Cout[]; onClose: () => void }) {
  const toast = useToast()
  const { confirm, dialog } = useConfirm()
  const [pending, start] = useTransition()
  const [erreur, setErreur] = useState<string | null>(null)
  const connu = couts.find(c => c.id === piece?.cout_id)
  const [libelle, setLibelle] = useState(piece?.libelle ?? '')
  const [jour, setJour] = useState(piece?.jour ?? '')
  // Facture dans une autre monnaie : le prix de l'outil est proposé, à vérifier
  const propose = piece && piece.montant === null && connu?.montant != null ? connu.montant : null
  const [montant, setMontant] = useState(piece?.montant != null ? String(piece.montant).replace('.', ',') : propose !== null ? String(propose).replace('.', ',') : '')
  const [cout, setCout] = useState(piece?.cout_id ?? '')
  const lancee = useRef(false)
  const recette = !piece || piece.sens === 'recette'

  function lancer(action: () => Promise<{ ok: true } | { error: string }>, ok: string) {
    if (lancee.current) return
    lancee.current = true; setErreur(null)
    start(async () => {
      const r = await action().catch(() => ({ error: 'L’enregistrement n’est pas passé. Essaie encore dans un instant.' }))
      lancee.current = false
      if ('error' in r) setErreur(r.error)
      else { toast.success(ok); onClose() }
    })
  }
  // Fenêtre ouverte tout de suite : ouverte après l'attente, elle serait bloquée
  async function ouvrir() {
    const w = window.open('', '_blank')
    const r = await lienPiece(piece!.id).catch(() => ({ error: 'La facture ne s’ouvre pas pour le moment.' }))
    if ('error' in r) { w?.close(); setErreur(r.error) } else if (w) { w.opener = null; w.location.href = r.url } else window.location.href = r.url
  }

  return (
    <Fenetre title={piece ? piece.libelle || 'Facture à compléter' : 'Ajouter un versement'} sous={piece ? undefined : 'L’argent reçu sans passer par Stripe, comme tes partenaires'} onClose={onClose} width={440}>
      <form className="ac" style={{ display: 'grid', gap: 14 }} onSubmit={e => { e.preventDefault(); lancer(() => enregistrerPiece(piece?.id ?? null, { libelle, jour, montant, cout_id: cout || null }), recette ? 'Versement enregistré' : 'Facture rangée') }}>
        {piece?.fichier && <button type="button" className="ac-b" style={{ justifySelf: 'start' }} onClick={() => void ouvrir()}>Ouvrir la facture<ArrowSquareOut size={15} /></button>}
        <label style={lab}>De qui<input style={champ} value={libelle} onChange={e => setLibelle(e.target.value)} maxLength={80} placeholder={recette ? 'Indy' : 'OVH'} /></label>
        <div style={lab}>Date {recette ? 'du versement' : 'de la facture'}<CalendarInput value={jour} onChange={setJour} ariaLabel="Date" style={{ ...champ, minHeight: 48 }} /></div>
        <label style={lab}>Montant en euros{recette ? '' : ', TVA comprise'}<input style={champ} inputMode="decimal" value={montant} onChange={e => setMontant(e.target.value)} placeholder="21,60" />{propose !== null && <small>Facture dans une autre monnaie. J’ai mis le prix de ton outil : vérifie sur ton relevé bancaire.</small>}{piece && piece.montant !== null && autreMonnaie(piece) && <small>{autreMonnaie(piece)} sur la facture, convertis au taux officiel de ce jour-là. Ta banque a pu compter un peu différemment : corrige si besoin.</small>}</label>
        {!recette && <label style={lab}>Pour quel outil<select style={champ} value={cout} onChange={e => setCout(e.target.value)}><option value="">Autre dépense</option>{couts.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}</select></label>}
        {erreur && <p className="ac-err" role="alert">{erreur}</p>}
        <div className="ac-w" style={{ justifyContent: 'space-between' }}>
          <button type="submit" className="ac-b p" disabled={pending}>{pending ? 'Enregistrement…' : 'Enregistrer'}</button>
          {piece && <button type="button" className="ac-b" disabled={pending} onClick={async () => { if (await confirm({ message: recette ? 'Supprimer ce versement ?' : 'Supprimer cette facture et son fichier ? Une facture se garde 10 ans.', confirmLabel: 'Supprimer', danger: true })) lancer(() => supprimerPiece(piece.id), 'Supprimé') }}>Supprimer</button>}
        </div>
      </form>
      {dialog}
    </Fenetre>
  )
}
