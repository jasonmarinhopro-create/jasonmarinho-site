'use client'

// Ventes (05/10/2026, réduite le 26/12/2026 à la demande de Jason : « une
// petite partie vente », « garder mes coûts ») : ce qui rentre, ce qu'il paie,
// ce qui reste, par mois. Les coûts se modifient ici (table admin_couts).

import { useState, useTransition } from 'react'
import { Plus } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { useToast } from '@/components/ui/Toast'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { Fenetre } from '@/components/mf/form'
import { HH_CSS } from '../../hub-css'
import { CARTES_CSS } from '../_ui/cartes-css'
import { parMois, type Cout } from '@/lib/admin/couts'
import type { VentesData } from '@/lib/admin/sales-load'
import { enregistrerCout, supprimerCout } from './actions'

const euro = (n: number, dec = 2) => n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: dec, maximumFractionDigits: dec }).replace(/\u202f/g, '\u00a0')
const pl = (n: number, un: string) => `${n} ${un}${n > 1 ? 's' : ''}`

export default function VentesView({ data, partenaires }: { data: VentesData; partenaires: React.ReactNode }) {
  const { bilan: b, couts } = data
  const [edite, setEdite] = useState<Cout | 'nouveau' | null>(null)
  const conseils = couts.filter(c => c.conseil)
  const manque = b.sansPrix.length ? ` Il manque encore le prix : ${b.sansPrix.join(', ')}.` : ''
  const perd = b.reste < 0
  const liste = couts.length > 0 || b.rentre > 0
  const lead = !data.coutsLisibles ? 'Tes coûts s’afficheront ici dans quelques minutes.'
    : !couts.length ? 'Ajoute ce que tu paies pour voir ce qu’il te reste vraiment.'
      : `${perd ? 'Tes abonnés paient une partie de tes outils.' : 'Tes abonnés paient tous tes outils.'}${manque}`

  return (
    <div className="ac ac-page">
      <InlineStyle css={HH_CSS + CARTES_CSS} />
      <div className="ac-g">
        <section className={`hh-c hh-hero ${liste ? 's2' : 'lo'}`}>
          <div className="hh-hero-top">
            <h1 className="hh-h1">{perd ? 'Guidhôte te coûte' : 'Il te reste'} <em>{euro(Math.abs(b.reste), 0)} par mois</em></h1>
            <p className="hh-lead">{lead}</p>
            {data.coutsLisibles && <button type="button" className="hh-cta y" onClick={() => setEdite('nouveau')}>Ajouter un coût <Plus size={16} weight="bold" /></button>}
          </div>
          <div className="hh-hstats">
            <div><small>Ce qui rentre</small><b>{euro(b.rentre, 0)}</b><i>{[data.hotes && pl(data.hotes, 'hôte'), data.pros && pl(data.pros, 'pro')].filter(Boolean).join(', ') || 'aucun abonné'}</i></div>
            <div><small>Tes outils</small><b>{euro(b.outils, 0)}</b><i>{b.sansPrix.length ? 'à compléter' : 'par mois'}</i></div>
            <div><small>Partenaires</small>{partenaires}</div>
          </div>
        </section>

        {liste && <section className="hh-c s2">
          <div className="ac-h"><h2 className="ac-t">Ce que tu paies</h2><small>par mois, TVA comprise</small></div>
          <div className="ac-ca">
            {couts.map(c => (
              <button key={c.id} type="button" onClick={() => setEdite(c)} aria-label={`Modifier ${c.nom}`}>
                <span>{c.nom}</span>
                {c.montant === null ? <span className="ac-tag y">Donner le prix</span> : <b>{euro(parMois(c))}</b>}
                {(c.detail || (c.periode === 'an' && c.montant !== null)) && <small>{[c.detail, c.periode === 'an' && c.montant !== null ? `${euro(c.montant)} par an` : null].filter(Boolean).join(', ')}</small>}
              </button>
            ))}
            {b.rentre > 0 && <div><span>Frais de carte Stripe</span><b>{euro(b.stripe)}</b><small>1,5 % et 0,25 € par paiement</small></div>}
            {b.rentre > 0 && <div><span>Cotisations</span><b>{euro(b.cotisations)}</b><small>estimées à 22 %, à vérifier sur ton espace Urssaf</small></div>}
          </div>
        </section>}

        {conseils.length > 0 && (
          <section className="hh-c">
            <h2 className="ac-t">Où économiser</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,300px),1fr))', gap: '14px 28px', marginTop: 12 }}>
              {conseils.map(c => <div key={c.id}><b style={{ fontWeight: 600 }}>{c.nom}</b><p className="ac-n" style={{ marginTop: 2 }}>{c.conseil}</p></div>)}
            </div>
          </section>
        )}
      </div>
      {edite && <EditerCout cout={edite === 'nouveau' ? null : edite} onClose={() => setEdite(null)} />}
    </div>
  )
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
  const champ: React.CSSProperties = { width: '100%', border: 0, borderRadius: 14, background: 'var(--tile-bg)', color: 'var(--text)', font: 'inherit', fontSize: 16, padding: '12px 14px', minHeight: 48 }
  const lab: React.CSSProperties = { display: 'grid', gap: 6, fontSize: 13, color: 'var(--text-2)' }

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
