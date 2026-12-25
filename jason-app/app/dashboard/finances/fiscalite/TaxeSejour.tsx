'use client'

// Taxe de séjour des séjours en direct (25/12/2026) : ce que l'hôte doit
// reverser à sa commune, avec le tarif et la date qu'il a écrits lui-même.
import { useState, useTransition } from 'react'
import { Check } from '@phosphor-icons/react/dist/ssr'
import { Tete } from '@/components/mf/mf'
import { CalendarInput } from '@/components/ui/CalendarInput'
import { dateCourte, dateLongue, eurPrecis } from '../_ui/ui'
import Montant from '../_ui/Montant'
import { reglerAdultes, reglerLogement } from '../reglages-actions'
import type { SejourTaxe } from '@/lib/finances/reste'

export interface TaxeLogement { id: string; nom: string; classe: boolean; taxe: number | null; mode: 'euro' | 'pct'; date: string | null; sejours: SejourTaxe[]; total: number }

export default function TaxeSejour({ logements, today }: { logements: TaxeLogement[]; today: string }) {
  return (
    <section className="mf-c" id="taxe">
      <Tete t="Taxe de séjour" />
      {logements.map(l => <Bloc key={l.id} l={l} today={today} plusieurs={logements.length > 1} />)}
      <small>Pour tes séjours Airbnb et Booking, vérifie sur ton relevé que la plateforme l&apos;a bien prise en charge. En direct, tu la reverses aux dates votées par ta commune.</small>
    </section>
  )
}

function Bloc({ l, today, plusieurs }: { l: TaxeLogement; today: string; plusieurs: boolean }) {
  const [detail, setDetail] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [pending, start] = useTransition()
  const run = (fn: () => Promise<{ error?: string }>) => start(async () => { const r = await fn(); setErr(r.error ?? null) })
  const n = l.sejours.length
  return (
    <div style={{ display: 'grid', gap: 10, ...(plusieurs ? { borderTop: '1px solid var(--line-soft)', paddingTop: 14 } : {}) }}>
      {plusieurs && <b style={{ fontWeight: 600 }}>{l.nom}</b>}
      {n === 0 ? <small>Rien à reverser : aucun séjour en direct terminé en attente.</small> : l.taxe === null ? (
        <>
          <span>{n > 1 ? `${n} séjours en direct` : 'Un séjour en direct'} à reverser. {l.classe ? 'Écris le tarif de ta commune, taxes additionnelles comprises.' : 'Logement non classé : écris le taux voté par ta commune, entre 1 et 5 %.'}</span>
          <Montant label={l.classe ? 'Par adulte et par nuit' : 'Taux'} placeholder={l.classe ? '1,32' : '5'} suffixe={l.classe ? '€' : '%'} largeur={84} bouton="Calculer"
            enregistrer={async v => (!l.classe && (v < 1 || v > 5) ? { error: 'Le taux est entre 1 et 5 %.' } : reglerLogement(l.id, { taxe: v, taxeMode: l.classe ? 'euro' : 'pct' }))} />
        </>
      ) : (
        <>
          <span className="mf-big">{eurPrecis(l.total)}</span>
          <small>Environ, pour {n > 1 ? `${n} séjours en direct` : 'un séjour en direct'}{l.mode === 'euro' ? `, à ${eurPrecis(l.taxe)} par adulte et par nuit` : `, à ${String(l.taxe).replace('.', ',')} % du prix, taxe du département comprise`}.{l.date ? ` Date que tu as écrite : ${dateLongue(l.date)}.` : ''}</small>
          <button type="button" className="mf-lk" style={{ justifySelf: 'start' }} aria-expanded={detail} onClick={() => setDetail(v => !v)}>{detail ? 'Fermer le détail' : 'Vérifier les adultes et le tarif'}</button>
          {detail && (
            <div style={{ display: 'grid', gap: 10 }}>
              <small>Je compte 2 adultes par séjour tant que tu n&apos;écris pas autre chose. Les moins de 18 ans ne la paient pas.</small>
              {l.sejours.map(s => (
                <div key={s.id} className="mf-wr" style={{ justifyContent: 'space-between' }}>
                  <span>{dateCourte(s.arrivee)}<small style={{ display: 'block' }}>{s.nuits} nuit{s.nuits > 1 ? 's' : ''}, {eurPrecis(s.montant)}</small></span>
                  <span className="mf-pl"><button type="button" disabled={pending || s.adultes <= 0} aria-label="Un adulte de moins" onClick={() => run(() => reglerAdultes(s.id, s.adultes - 1))}>−</button><b style={{ width: 'auto', fontSize: 15 }}>{s.adultes} ad.</b><button type="button" disabled={pending} aria-label="Un adulte de plus" onClick={() => run(() => reglerAdultes(s.id, s.adultes + 1))}>+</button></span>
                </div>
              ))}
              <Montant label={l.classe ? 'Tarif par adulte et par nuit' : 'Taux de ta commune'} valeur={l.taxe} suffixe={l.classe ? '€' : '%'} largeur={84} bouton="Changer" enregistrer={async v => (!l.classe && (v < 1 || v > 5) ? { error: 'Le taux est entre 1 et 5 %.' } : reglerLogement(l.id, { taxe: v, taxeMode: l.classe ? 'euro' : 'pct' }))} />
            </div>
          )}
          <button type="button" className="mf-lk" style={{ justifySelf: 'start' }} disabled={pending} onClick={() => run(() => reglerLogement(l.id, { taxeReversee: today, taxeDate: null }))}><Check size={15} />Je l&apos;ai reversée</button>
        </>
      )}
      {(n === 0 || l.taxe !== null) && !l.date && (
        <div style={{ display: 'grid', gap: 6 }}><small>Ta prochaine date de reversement, écrite sur le site de ta commune :</small>
          <CalendarInput value="" onChange={d => { if (d) run(() => reglerLogement(l.id, { taxeDate: d })) }} min={today} ariaLabel="Prochaine date de reversement" /></div>
      )}
      {l.date && n > 0 && l.date < today && <small className="mf-err">Cette date est passée.</small>}
      {l.date && n === 0 && <small>Prochaine date : {dateLongue(l.date)}. <button type="button" className="mf-lk" style={{ minHeight: 0 }} onClick={() => run(() => reglerLogement(l.id, { taxeDate: null }))}>Changer</button></small>}
      {err && <span className="mf-err" role="alert">{err}</span>}
    </div>
  )
}
