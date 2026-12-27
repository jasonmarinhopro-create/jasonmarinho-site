import type { TodayData } from '@/lib/acquisition/traffic'
import { channelOf } from '@/lib/acquisition/rules'
import { AutoRefresh } from '../provenance/LinkTools'

const pl = (n: number, un: string, plusieurs = `${un}s`) => `${n} ${n > 1 ? plusieurs : un}`

/** « En direct » : maintenant et aujourd'hui, relu toutes les 5 minutes. */
export default function Direct({ t }: { t: TodayData }) {
  const heure = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' })
  return (
    <>
      <AutoRefresh />
      <section className="tf-c tf-hero tf-k tf-4" style={{ transform: 'none' }}>
        <span>En ce moment</span>
        {t.liveNow ? <b>{t.liveNow}</b> : <b className="rien">Personne sur le site</b>}
        <small>{t.last30 ? `${pl(t.last30, 'personne')} dans la dernière demi-heure` : 'personne non plus dans la dernière demi-heure'}</small>
      </section>
      <section className="tf-c tf-k tf-4" style={{ transform: 'none' }}>
        <span>Aujourd’hui</span>
        {t.visitorsToday ? <b>{t.visitorsToday}</b> : <b className="rien">Pas encore de visite</b>}
        <small>{t.visitorsToday ? `${pl(t.viewsToday, 'page vue', 'pages vues')}. ` : ''}Hier, journée entière : {t.visitorsYesterday}</small>
      </section>
      <section className="tf-c tf-k tf-4" style={{ transform: 'none' }}>
        <span>Clics sur tes liens</span>
        {t.clicksToday ? <b>{t.clicksToday}</b> : <b className="rien">Pas encore aujourd’hui</b>}
        <small>Hier : {t.clicksYesterday}. Inscrits aujourd’hui : {t.signupsToday || 'aucun'}</small>
      </section>
      <Bloc titre="Pages ouvertes maintenant" l={t.livePages} vide="Personne sur le site à cet instant." />
      <Bloc titre={`D’où ils viennent ${t.sourcesDay === 'today' ? 'aujourd’hui' : 'hier'}`} l={t.sources} vide="Rien à montrer." />
      <section className="tf-c tf-12">
        <h2 className="tf-h">Tes liens cliqués depuis 7 jours</h2>
        {t.recentLinks.length ? t.recentLinks.map(l => <div key={l.code} className="tf-l"><b>{l.label}</b><small>{channelOf(l.channel).label}</small><span className="tf-n">{l.count}</span></div>) : <p className="tf-txt">Aucun clic sur tes liens cette semaine.</p>}
      </section>
      <p className="tf-txt tf-12" style={{ fontSize: 13, padding: '0 4px' }}>Relu à {heure}, puis toutes les 5 minutes. Les passages éclair et les robots sont comptés ici, car je ne peux les repérer qu’après coup. Les inscrits du jour peuvent arriver avec une heure de retard.</p>
    </>
  )
}

function Bloc({ titre, l, vide }: { titre: string; l: Array<{ name: string; count: number }>; vide: string }) {
  return (
    <section className="tf-c tf-6">
      <h2 className="tf-h">{titre}</h2>
      {l.length ? l.map(x => <div key={x.name} className="tf-l"><b>{x.name}</b><span className="tf-n">{x.count}</span></div>) : <p className="tf-txt">{vide}</p>}
    </section>
  )
}
