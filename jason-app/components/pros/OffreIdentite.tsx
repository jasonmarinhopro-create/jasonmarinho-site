'use client'

// Offre des pros (06/12/2026) : bloc commun aux 3 formulaires « Créer ma fiche »
// de l'app. Choix de la formule (Fondateur ou Gratuit) et identité vérifiée par
// le serveur (prénom, nom, téléphone, SIRET contrôlé auprès de l'INSEE).
// Mêmes règles que l'inscription du site (scripts/lib/pro-offre.cjs).
import { Star, Gift, CheckCircle } from '@phosphor-icons/react/dist/ssr'

export type FormuleChoisie = 'fondateur' | 'gratuit'
export interface IdentiteForm { formule: FormuleChoisie; prenom: string; nom: string; telephone: string; siret: string; /** Code de parrainage saisi (facultatif, 07/12/2026) */ parrain?: string }

/** Prénom et nom de départ à partir du nom du profil (« Marie Dupont »). */
export function identiteDepuisProfil(fullName: string, placesRestantes: number | null): IdentiteForm {
  const mots = String(fullName || '').trim().split(/\s+/).filter(Boolean)
  return {
    formule: placesRestantes && placesRestantes > 0 ? 'fondateur' : 'gratuit',
    prenom: mots[0] ?? '',
    nom: mots.slice(1).join(' '),
    telephone: '',
    siret: '',
  }
}

interface Props {
  value: IdentiteForm
  onChange: (v: IdentiteForm) => void
  /** Places Fondateur restantes dans ce métier (null : inconnu, Fondateur fermé) */
  placesRestantes: number | null
  /** Champ refusé par le serveur, mis en évidence */
  champ?: string | null
}

export default function OffreIdentite({ value, onChange, placesRestantes, champ }: Props) {
  const set = <K extends keyof IdentiteForm>(k: K, v: IdentiteForm[K]) => onChange({ ...value, [k]: v })
  const fondateurOuvert = !!placesRestantes && placesRestantes > 0
  const enErreur = (k: string): React.CSSProperties => (champ === k ? { border: '1px solid #dc2626' } : {})

  return (
    <div style={s.wrap}>
      <div>
        <div style={s.lbl}>Ta formule</div>
        <div style={s.cards}>
          <button type="button" disabled={!fondateurOuvert} onClick={() => set('formule', 'fondateur')}
            style={{ ...s.card, ...(value.formule === 'fondateur' ? s.cardOn : {}), ...(fondateurOuvert ? {} : s.cardOff), ...enErreur('formule') }}
            aria-pressed={value.formule === 'fondateur'}>
            <span style={s.cardHead}><Star weight="fill" size={16} style={{ color: '#FFD56B' }} /> Fondateur</span>
            <span style={s.prix}>39,98 € TTC / an, à vie</span>
            <span style={s.cardTxt}>Toutes les demandes des hôtes avec leurs coordonnées, fiche complète (téléphone, site, bouton Contacter), mise en avant dans l&apos;annuaire.</span>
            <span style={s.places}>
              {fondateurOuvert
                ? `${placesRestantes} place${placesRestantes! > 1 ? 's' : ''} restante${placesRestantes! > 1 ? 's' : ''}`
                : 'Places fondateur épuisées'}
            </span>
          </button>
          <button type="button" onClick={() => set('formule', 'gratuit')}
            style={{ ...s.card, ...(value.formule === 'gratuit' ? s.cardOn : {}) }}
            aria-pressed={value.formule === 'gratuit'}>
            <span style={s.cardHead}><Gift weight="duotone" size={16} style={{ color: 'var(--accent-text)' }} /> Gratuit</span>
            <span style={s.prix}>0 €, sans carte bancaire</span>
            <span style={s.cardTxt}>Fiche de base dans l&apos;annuaire et ta première demande d&apos;hôte offerte avec ses coordonnées. Ensuite, un aperçu de chaque demande, à débloquer quand tu veux.</span>
          </button>
        </div>
      </div>

      <div style={s.row}>
        <label style={s.field}>
          <span style={s.lbl}>Prénom <span style={{ color: 'var(--danger)' }}>*</span></span>
          <input value={value.prenom} onChange={e => set('prenom', e.target.value)} required maxLength={60} autoComplete="given-name" placeholder="Marie" style={{ ...s.input, ...enErreur('prenom') }} />
        </label>
        <label style={s.field}>
          <span style={s.lbl}>Nom <span style={{ color: 'var(--danger)' }}>*</span></span>
          <input value={value.nom} onChange={e => set('nom', e.target.value)} required maxLength={80} autoComplete="family-name" placeholder="Dupont" style={{ ...s.input, ...enErreur('nom') }} />
        </label>
      </div>
      <div style={s.row}>
        <label style={s.field}>
          <span style={s.lbl}>Téléphone <span style={{ color: 'var(--danger)' }}>*</span></span>
          <input type="tel" value={value.telephone} onChange={e => set('telephone', e.target.value)} required maxLength={30} autoComplete="tel" placeholder="06 12 34 56 78" style={{ ...s.input, ...enErreur('telephone') }} />
          <span style={s.hint}>Un numéro ne sert qu&apos;à un seul compte.</span>
        </label>
        <label style={s.field}>
          <span style={s.lbl}>SIRET <span style={{ color: 'var(--danger)' }}>*</span></span>
          <input value={value.siret} onChange={e => set('siret', e.target.value)} required maxLength={20} inputMode="numeric" placeholder="14 chiffres" style={{ ...s.input, ...enErreur('siret') }} />
          <span style={s.hint}>Vérifié auprès de l&apos;INSEE. Pour une entreprise individuelle, le prénom et le nom doivent être ceux du registre.</span>
        </label>
      </div>
      {/* Code de parrainage (07/12/2026, Jason) : roue de secours du lien (autre appareil, plus de 30 jours) */}
      <label style={s.field}>
        <span style={s.lbl}>Code de parrainage <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}>(facultatif)</span></span>
        <input value={value.parrain ?? ''} onChange={e => set('parrain', e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12))} maxLength={12} autoCapitalize="off" autoComplete="off" spellCheck={false} placeholder="k7m4xq2p" style={{ ...s.input, maxWidth: 260 }} />
        <span style={s.hint}>Un pro de l&apos;annuaire t&apos;a invité ? Son code est à la fin de son lien. Arrivé par son lien, tu n&apos;as rien à saisir. En Standard, tu as 20 % sur ta première année.</span>
      </label>
      <p style={s.note}><CheckCircle size={14} weight="fill" style={{ color: 'var(--accent-text)', flexShrink: 0, marginTop: 2 }} />
        <span>Ta fiche devient visible dans l&apos;annuaire dès qu&apos;elle a une photo et une présentation d&apos;au moins 20 caractères.</span>
      </p>
    </div>
  )
}

const s: Record<string, React.CSSProperties> = {
  wrap: { display: 'flex', flexDirection: 'column', gap: 14 },
  cards: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: 10, marginTop: 6 },
  card: { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 6, textAlign: 'left', padding: '14px 16px', border: '1px solid var(--border)', borderRadius: 12, background: 'var(--bg)', color: 'var(--text-2)', cursor: 'pointer', fontFamily: 'inherit', minWidth: 0 },
  cardOn: { border: '2px solid var(--accent-text)', background: 'var(--surface)' },
  cardOff: { opacity: 0.55, cursor: 'not-allowed' },
  cardHead: { display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 14.5, color: 'var(--text)' },
  prix: { fontSize: 13.5, fontWeight: 600, color: 'var(--accent-text)' },
  cardTxt: { fontSize: 12.5, lineHeight: 1.55 },
  places: { fontSize: 12, fontWeight: 600, color: 'var(--text)', marginTop: 2 },
  row: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: 14 },
  field: { display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 },
  lbl: { fontSize: 13, fontWeight: 600, color: 'var(--text)' },
  input: { padding: '11px 13px', border: '1px solid var(--border)', borderRadius: 8, background: 'var(--bg)', color: 'var(--text)', fontFamily: 'inherit', fontSize: 14, width: '100%' },
  hint: { fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.5 },
  note: { display: 'flex', gap: 6, fontSize: 12.5, color: 'var(--text-2)', lineHeight: 1.55, margin: 0 },
}
