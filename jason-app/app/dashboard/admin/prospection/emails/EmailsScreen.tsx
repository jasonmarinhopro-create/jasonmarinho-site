// Écran « E-mails de la plateforme » (26/12/2026, style « accueil en cartes ») : la
// carte verte dit si tout arrive, les problèmes ne s'affichent que s'il y en a, le
// détail est replié. Aucune lecture de données ici : tout vient de page.tsx.
import { CaretDown } from '@phosphor-icons/react/dist/ssr'
import RelativeTime from '@/components/ui/RelativeTime'
import InlineStyle from '@/components/ui/InlineStyle'
import type { EmailDashboard } from '@/lib/email/stats'
import { HH_CSS } from '../../../hub-css'
import { FILE_CSS } from '../file-css'

const nf = (n: number) => n.toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0')
const s = (n: number) => (n > 1 ? 's' : '')

export default function EmailsScreen({ d, bilan, dernier, probleme, webhookConfigured, children }: {
  d: EmailDashboard | null; bilan: { label: string; total: number; envoyes: number; desabonnes: number } | null
  dernier: string | null; probleme: string | null; webhookConfigured: boolean; children: React.ReactNode
}) {
  const alertes = [...(probleme ? [probleme] : []), ...(d?.alertes ?? [])]
  const t = d?.total
  const taux = t?.tauxRemise != null ? `${String(t.tauxRemise).replace('.', ',')} %` : null
  return (
    <div className="pf" style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: '20px var(--dash-page-px) 48px', width: '100%', boxSizing: 'border-box' }}>
      <InlineStyle css={HH_CSS + FILE_CSS + CSS} />
      <div className="pf-g">
        <section className="hh-c hh-hero">
          <div className="hh-hero-top">
            <h1 className="hh-h1">{alertes.length ? <>Tes e-mails, <em>à regarder</em></> : t?.envoyes ? <>Tes e-mails <em>arrivent bien</em></> : <>Tes e-mails, <em>rien de parti</em></>}</h1>
            {alertes.length ? alertes.map(a => <p key={a} className="hh-lead">{a}</p>)
              : taux && <p className="hh-lead">{taux} bien arrivés sur 30 jours{t!.rejetes ? `, ${nf(t!.rejetes)} rejeté${s(t!.rejetes)}` : ''}.</p>}
          </div>
          {dernier && <div className="hh-hero-bottom hh-date">Dernier signe de vie <RelativeTime iso={dernier} /></div>}
        </section>
        {d && t!.envoyes > 0 && (
          <section className="hh-c w" style={{ ['--i' as string]: 1 }}>
            <span className="hh-lab">Partis en 30 jours</span>
            <div className="hh-big" style={{ marginBottom: 16 }}>{nf(t!.envoyes)}</div>
            <Bars jours={d.jours} />
          </section>
        )}
        {t && t.clics > 0 && <section className="hh-c" style={{ ['--i' as string]: 2 }}><span className="hh-lab">Clics sur les boutons</span><div className="hh-big">{nf(t.clics)}</div></section>}
        {bilan && bilan.total > 0 && (
          <section className="hh-c" style={{ ['--i' as string]: 3 }}>
            <span className="hh-lab">Bilan de {bilan.label} aux pros</span>
            <div className="hh-big">{bilan.envoyes}<small>sur {bilan.total}</small></div>
            <span className="pf-bar" style={{ marginTop: 14 }}><i style={{ width: `${Math.min(100, (bilan.envoyes / bilan.total) * 100)}%` }} /></span>
          </section>
        )}
      </div>

      {d && d.rejets.length > 0 && (
        <section className="hh-c">
          <h2 className="pf-ct">À corriger</h2>
          {d.rejets.map((r, i) => (
            <div key={i} className="em-r"><strong>{r.destinataire ?? 'Adresse non gardée'}</strong><span>{r.type === 'complained' ? 'Signalé comme spam' : r.raison ?? 'Rejeté'}</span><small>{r.categorie} · <RelativeTime iso={r.le} /></small></div>
          ))}
        </section>
      )}

      {d?.groupes.map(g => {
        const n = g.lignes.reduce((x, l) => x + l.envoyes, 0)
        return (
          <details key={g.audience} className="pf-d">
            <summary><span><span className="pf-ct">{g.label}</span><small>{nf(n)} e-mail{s(n)}</small></span><CaretDown size={14} weight="bold" /></summary>
            <div style={{ gap: 0 }}>
              {g.lignes.map(l => (
                <div key={l.categorie} className="em-l">
                  <span>{l.label}{l.topBouton && <small>Bouton le plus cliqué : {l.topBouton.bouton.replace(/-/g, ' ')}</small>}</span>
                  <b>{nf(l.envoyes)} envoyé{s(l.envoyes)}<small>{[l.rejetes ? `${nf(l.rejetes)} rejeté${s(l.rejetes)}` : '', l.tauxClic !== null && l.clics ? `${nf(l.clics)} clic${s(l.clics)}` : ''].filter(Boolean).join(' · ')}</small></b>
                </div>
              ))}
            </div>
          </details>
        )
      })}

      {children}

      <details className="pf-d">
        <summary><span className="pf-ct">Comment c&apos;est mesuré</span><CaretDown size={14} weight="bold" /></summary>
        <div>
        <ul style={{ margin: 0, paddingLeft: '18px', display: 'grid', gap: '6px', color: 'var(--text-2)', fontSize: '14px', lineHeight: 1.6 }}>
          <li><strong>Envoyés, arrivés, rejetés, spam</strong> : Resend prévient l&apos;app à chaque étape. Aucune ouverture n&apos;est suivie : la CNIL demande un consentement pour ça (recommandation du 12/03/2026), et les chiffres seraient faussés par Apple Mail.</li>
          <li><strong>Clics</strong> : comptés par bouton, sans savoir qui a cliqué. Les liens de connexion, de contrat et de devis ne passent jamais par le compteur. Les antivirus de messagerie qui testent les liens peuvent ajouter quelques clics.</li>
          <li><strong>Adresses</strong> : gardées seulement pour un rejet ou un signalement, pour que tu saches quoi corriger. Jamais celle d&apos;un voyageur ni d&apos;un client d&apos;un pro. Tout est effacé au bout de 13 mois.</li>
          {!webhookConfigured && <li><strong>À brancher</strong> : dans Resend, Webhooks, ajouter <code>https://app.guidhote.fr/api/webhooks/resend</code> (événements sent, delivered, bounced, complained, delivery_delayed, failed), puis mettre son secret de signature dans la variable Vercel <code>RESEND_WEBHOOK_SECRET</code> du dashboard.</li>}
        </ul>
        </div>
      </details>
    </div>
  )
}

function Bars({ jours }: { jours: Array<{ jour: string; envoyes: number }> }) {
  const max = Math.max(1, ...jours.map(j => j.envoyes))
  return (
    <div>
      <div role="img" aria-label={`Envois des ${jours.length} derniers jours, ${jours.reduce((t, j) => t + j.envoyes, 0)} au total`} style={{ display: 'flex', alignItems: 'flex-end', gap: '3px', height: '110px' }}>
        {jours.map(j => (
          <div key={j.jour} title={`${new Date(`${j.jour}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' })} : ${j.envoyes}`} style={{ flex: 1, minWidth: 0, height: `${Math.max(2, (j.envoyes / max) * 100)}%`, borderRadius: '4px 4px 0 0', background: j.envoyes ? 'var(--accent-text)' : 'var(--border)' }} />
        ))}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--text-3)', marginTop: '6px' }}>
        <span>{new Date(`${jours[0].jour}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' })}</span>
        <span>max {max} par jour</span>
        <span>aujourd&apos;hui</span>
      </div>
    </div>
  )
}

const CSS = `
.em-r{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,2fr) auto;gap:4px 16px;padding:12px 0;border-top:1px solid var(--line-soft);font-size:14px;overflow-wrap:anywhere}.em-r:first-of-type{border-top:0;margin-top:6px}.em-r span{color:var(--text-2)}
.pf small{color:var(--text-3);font-size:12.5px;font-weight:400}
.em-l{display:flex;justify-content:space-between;gap:16px;padding:11px 0;border-top:1px solid var(--line-soft);font-size:14px;color:var(--text)}.em-l:first-child{border-top:0}
.em-l small{display:block;margin-top:2px}.em-l b{font-weight:500;text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
@media (max-width:640px){.em-r{grid-template-columns:minmax(0,1fr)}}
`
