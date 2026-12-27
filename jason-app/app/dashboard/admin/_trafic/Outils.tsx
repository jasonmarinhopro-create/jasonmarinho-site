import Link from 'next/link'
import { channelOf, isBioChannel, isPrivateChannel, BUILTIN_LINKS, LINK_DESTINATIONS } from '@/lib/acquisition/rules'
import { SPACE_LABEL, type LinkStat, type ProvenanceReport } from '@/lib/acquisition/report'
import { CreateLinkForm, CopyButton, ArchiveButton } from '../provenance/LinkTools'

const dateFr = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' })
const vers = (url: string) => LINK_DESTINATIONS.find(d => d.url === url)?.label ?? url.replace(/^https:\/\//, '').replace(/\/$/, '')

/** Créer, copier, archiver : les adresses /l/ ne changent jamais. */
export function OutilsLiens({ links }: { links: LinkStat[] }) {
  const vivants = links.filter(l => !l.archived)
  const groupes: Array<[string, LinkStat[], boolean]> = [
    ['Tes liens', vivants.filter(l => l.channel !== 'prospection' && l.channel !== 'groupe_sortie' && !isPrivateChannel(l.channel) && !isBioChannel(l.channel)), true],
    ['Boutons de la page bio', vivants.filter(l => isBioChannel(l.channel)), false],
    ['Liens des e-mails de prospection', vivants.filter(l => l.channel === 'prospection'), false],
    ['Liens des messages privés', vivants.filter(l => isPrivateChannel(l.channel)), false],
    ['Groupes Facebook ouverts depuis l’app', vivants.filter(l => l.channel === 'groupe_sortie'), false],
    ['Liens archivés', links.filter(l => l.archived), false],
  ]
  return (
    <>
      <section className="tf-c tf-12" id="creer">
        <h2 className="tf-h" style={{ marginBottom: 12 }}>Créer un lien à partager</h2>
        <CreateLinkForm />
      </section>
      {groupes.filter(([, l]) => l.length > 0).map(([titre, l, ouvert]) => (
        <details key={titre} className="tf-c tf-12 tf-pli" open={ouvert}>
          <summary>{titre}, {l.length}</summary>
          <div style={{ gap: 0 }}>{l.map(x => (
            <div key={x.id} className="tf-li">
              <div>
                <b>{x.label}</b>
                <small>{BUILTIN_LINKS.find(b => b.code === x.code)?.where ?? `${channelOf(x.channel).label}, vers ${vers(x.destination)}`}. {x.clicksTotal ? `${x.clicksTotal} clic${x.clicksTotal > 1 ? 's' : ''} depuis le début.` : 'Pas encore de clic.'}</small>
                <small style={{ color: 'var(--accent-text)', fontWeight: 600 }}>{x.url}</small>
              </div>
              <div className="act"><CopyButton text={x.url} /><ArchiveButton id={x.id} archived={x.archived} /></div>
            </div>
          ))}</div>
        </details>
      ))}
    </>
  )
}

export function DerniersInscrits({ report }: { report: ProvenanceReport }) {
  return (
    <details className="tf-c tf-12 tf-pli" open>
      <summary>Les derniers inscrits, un par un</summary>
      <div style={{ gap: 0 }}>{report.recent.slice(0, 15).map(m => (
        <Link key={m.id} href={`/dashboard/admin/membres/${m.id}`} prefetch={false} className="tf-l">
          <b>{m.name}</b>
          <small>{dateFr(m.created_at)}, {m.spaces.map(s => SPACE_LABEL[s]).join(', ').toLowerCase()}. {m.view.kind === 'inconnu' ? 'Source inconnue' : `Venu par ${m.view.label}${m.view.detail ? `, ${m.view.detail}` : ''}`}{m.view.landing ? `, arrivé sur ${m.view.landing}` : ''}</small>
        </Link>
      ))}</div>
    </details>
  )
}
