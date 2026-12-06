import { LinkSimple } from '@phosphor-icons/react/dist/ssr'

// Affiché à la place de « Créer ma fiche » quand une fiche existe déjà à cet
// e-mail sans compte : pas de deuxième fiche, Jason la rattache.
export default function FicheEnAttenteRattachement() {
  return (
    <div style={{ padding: '20px var(--dash-page-px) 48px', width: '100%', fontFamily: 'var(--font-outfit), sans-serif' }}>
      <div style={{ maxWidth: 620, margin: '40px auto 0', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 14, padding: 'clamp(18px, 2.5vw, 26px)', display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center', textAlign: 'center' }}>
        <LinkSimple size={30} weight="duotone" color="var(--accent-text)" />
        <h1 style={{ fontSize: 22, fontWeight: 400, fontFamily: 'var(--font-fraunces), serif', color: 'var(--text)', margin: 0 }}>Ta fiche existe déjà</h1>
        <p style={{ fontSize: 14, color: 'var(--text-2)', lineHeight: 1.6, margin: 0 }}>
          Une fiche est enregistrée à ton adresse e-mail. Inutile d&apos;en créer une deuxième : Jason la rattache à ce compte très vite, ta fiche et ton abonnement restent intacts. Tu peux lui écrire à contact@jasonmarinho.com si tu as une question.
        </p>
      </div>
    </div>
  )
}
