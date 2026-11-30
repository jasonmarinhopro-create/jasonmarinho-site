import Link from 'next/link'
import { getProfile } from '@/lib/queries/profile'
import ImportUrlForm from './ImportUrlForm'
import { ArrowLeft, MapPin, Lightning, Info, ArrowSquareOut } from '@phosphor-icons/react/dist/ssr'

export const dynamic  = 'force-dynamic'
export const metadata = { title: 'Audit Express, Import URL, Jason Marinho' }

export default async function ImportUrlPage() {
  const profile = await getProfile()

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: `
        .audit-grid { display: grid; grid-template-columns: 1fr; gap: 16px; align-items: start; }
        .audit-left { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
        .audit-right { min-width: 0; }
        @media (min-width: 960px) {
          .audit-grid { grid-template-columns: minmax(0, 1fr) minmax(380px, 460px); gap: clamp(20px, 2.5vw, 32px); }
          .audit-right { position: sticky; top: clamp(16px, 2vw, 28px); }
        }
      `}} />
      <div style={s.page}>

        <Link href="/dashboard/audit-gbp" style={s.back}>
          <ArrowLeft size={14} weight="bold" /> Retour à l'audit
        </Link>

        <div className="audit-grid">
          <div className="audit-left">
            <div style={s.hero}>
              <div style={s.heroBadge}>
                <Lightning size={13} color="var(--accent-text)" weight="fill" />
                Audit Express · Import URL
              </div>
              <h1 style={s.heroTitle}>
                Pré-remplis 9 questions<br />
                <em style={{ color: 'var(--accent-text)', fontStyle: 'italic' }}>en collant ton URL.</em>
              </h1>
              <p style={s.heroDesc}>
                Donne-nous le lien Google Maps de ta fiche : on récupère officiellement
                via l'API Google les infos clés (nom, catégorie, note, avis, horaires…)
                et on pré-remplit les questions correspondantes.
              </p>
            </div>

            <div style={s.steps}>
              <h2 style={s.stepsTitle}>Comment trouver ton URL ?</h2>

              <div style={s.step}>
                <div style={s.stepNum}>1</div>
                <div style={s.stepBody}>
                  <div style={s.stepTitle}>Va sur Google Maps</div>
                  <div style={s.stepDesc}>
                    Ouvre <a href="https://www.google.com/maps" target="_blank" rel="noopener noreferrer" style={s.link}>google.com/maps<ArrowSquareOut size={11} weight="bold" style={{ marginLeft: 3 }} /></a> et
                    tape le nom de ton logement pour ouvrir ta fiche.
                  </div>
                </div>
              </div>

              <div style={s.step}>
                <div style={s.stepNum}>2</div>
                <div style={s.stepBody}>
                  <div style={s.stepTitle}>Copie l'URL depuis la barre d'adresse</div>
                  <div style={s.stepDesc}>
                    Une fois ta fiche ouverte, regarde la <strong>barre d'adresse du navigateur</strong> en
                    haut. Sélectionne-la entièrement (Ctrl/Cmd+A) et copie (Ctrl/Cmd+C). L'URL doit
                    commencer par <code style={s.code}>https://www.google.com/maps/place/...</code>
                  </div>
                </div>
              </div>

              <div style={s.step}>
                <div style={s.stepNum}>3</div>
                <div style={s.stepBody}>
                  <div style={s.stepTitle}>Colle-la dans le champ ci-dessous</div>
                  <div style={s.stepDesc}>
                    <strong>⚠️ Important</strong> : n'utilise pas le bouton "Partager" de Google Maps,
                    il génère un lien raccourci (<code style={s.code}>share.google/...</code>) qui
                    n'est pas accepté par l'API officielle. Toujours copier l'URL longue depuis
                    la barre d'adresse.
                  </div>
                </div>
              </div>
            </div>

            <div style={s.privacyNote}>
              <Info size={14} color="var(--accent-text)" weight="fill" />
              <div>
                <strong style={{ color: 'var(--text)' }}>API officielle Google Places</strong> : on
                utilise uniquement les données publiques fournies par Google. Aucun scraping,
                aucun risque légal, aucun coût pour toi.
              </div>
            </div>
          </div>

          <div className="audit-right">
            <ImportUrlForm userId={profile?.userId ?? null} />
          </div>
        </div>

      </div>
    </>
  )
}

const s: Record<string, React.CSSProperties> = {
  page: { padding: '20px var(--dash-page-px) 48px', width: '100%', maxWidth: '1280px', margin: '0 auto' },

  back: {
    display: 'inline-flex', alignItems: 'center', gap: '6px',
    fontSize: '13px', color: 'var(--text-2)',
    textDecoration: 'none', marginBottom: '16px',
    padding: '6px 0',
  },

  hero: {
    background: 'var(--surface)', border: '1px solid var(--border)',
    borderRadius: '20px', padding: 'clamp(24px,3vw,36px)',
    marginBottom: '20px',
  },
  heroBadge: {
    display: 'inline-flex', alignItems: 'center', gap: '7px',
    fontSize: '11px', fontWeight: 700, letterSpacing: '0.7px', textTransform: 'uppercase' as const,
    color: 'var(--accent-text)', background: 'var(--accent-bg)',
    border: '1px solid var(--accent-border)',
    borderRadius: '999px', padding: '4px 12px', marginBottom: '14px',
  },
  heroTitle: {
    fontFamily: 'var(--font-fraunces), serif',
    fontSize: 'clamp(22px,3vw,32px)', fontWeight: 400,
    color: 'var(--text)', marginBottom: '12px', marginTop: 0, lineHeight: 1.25,
  },
  heroDesc: {
    fontSize: '14px', lineHeight: 1.7,
    color: 'var(--text-2)', maxWidth: '600px', margin: 0,
  },

  steps: {
    background: 'var(--surface)', border: '1px solid var(--border)',
    borderRadius: '16px', padding: '24px',
    marginBottom: '16px',
  },
  stepsTitle: {
    fontFamily: 'var(--font-fraunces), serif',
    fontSize: '17px', fontWeight: 500,
    color: 'var(--text)', margin: '0 0 18px',
  },
  step: {
    display: 'flex', gap: '14px',
    paddingBottom: '16px',
    borderBottom: '1px solid var(--border)',
    marginBottom: '16px',
  },
  stepNum: {
    width: '32px', height: '32px', borderRadius: '50%',
    background: 'var(--accent-bg)',
    color: 'var(--accent-text)',
    fontWeight: 700, fontSize: '14px',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
  },
  // minWidth 0 + adresse qui peut se couper : l'URL d'exemple, d'un seul
  // tenant, faisait sortir le texte de l'écran à 320 px (20/11/2026)
  stepBody: { flex: 1, minWidth: 0, paddingTop: '4px' },
  stepTitle: {
    fontSize: '14px', fontWeight: 600,
    color: 'var(--text)', marginBottom: '4px',
  },
  stepDesc: {
    fontSize: '13px', color: 'var(--text-2)', lineHeight: 1.7,
  },
  link: {
    color: 'var(--accent-text)', textDecoration: 'none',
    fontWeight: 500,
  },
  code: {
    fontFamily: 'monospace',
    background: 'var(--bg-2, rgba(255,255,255,0.04))',
    padding: '2px 6px', borderRadius: '4px',
    fontSize: '11.5px', overflowWrap: 'anywhere',
  },

  privacyNote: {
    display: 'flex', alignItems: 'flex-start', gap: '10px',
    padding: '12px 14px',
    background: 'var(--accent-bg)',
    border: '1px solid var(--accent-border)',
    borderRadius: '10px',
    fontSize: '12.5px', color: 'var(--text-2)',
    lineHeight: 1.6, marginBottom: '20px',
  },
}
