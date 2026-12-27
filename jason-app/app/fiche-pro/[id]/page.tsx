// Fiche non revendiquée (14/12/2026) : page « C'est vous ? » ouverte depuis la
// ligne d'une page de ville (identifiant court) ou depuis l'e-mail (jeton).
// Deux choix : compléter la fiche gratuitement (inscription du métier, avec le
// jeton quand il vient de l'e-mail : preuve que le pro reçoit les messages de
// l'adresse publiée sur son site) ou la retirer, tout de suite et sans
// justification (confirmation par bouton : un antivirus qui ouvre les liens ne
// doit rien retirer). Cadre : docs/claude/fiches-non-revendiquees.md.

import { citySlugOf } from '@/lib/visibility/city-page'
import { slugFiche } from '@/lib/revendication/ville'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getServiceClient } from '@/lib/supabase/service'
import { chercherFiche, retirerFiche } from '@/lib/revendication/service'
import { LIBELLES_BLOC } from '@/lib/revendication/rules'
import { METIERS } from '@/lib/pros/metiers'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Votre fiche · Guidhôte', robots: { index: false, follow: false } }

async function retirer(formData: FormData) {
  'use server'
  const raw = String(formData.get('id') ?? '').slice(0, 40)
  const db = getServiceClient()
  const trouve = await chercherFiche(db, raw)
  if (!trouve) redirect('/fiche-pro/introuvable')
  await retirerFiche(db, trouve.fiche.id, trouve.parJeton ? 'email' : 'page')
  redirect(`/fiche-pro/${encodeURIComponent(raw)}?ok=retire`)
}

const dateFr = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' })

export default async function FicheProPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ retirer?: string; ok?: string }> }) {
  const { id } = await params
  const { retirer: veutRetirer, ok } = await searchParams
  const trouve = await chercherFiche(getServiceClient(), id).catch(() => null)

  if (!trouve) {
    return (
      <Shell>
        <h1 style={s.title}>Lien introuvable</h1>
        <p style={s.text}>Ce lien n&apos;est plus valable. Pour toute demande au sujet d&apos;une fiche, écrivez-moi à contact@guidhote.fr : je la traite moi-même.</p>
      </Shell>
    )
  }

  const { fiche, parJeton } = trouve
  const m = METIERS[fiche.metier]
  const lib = LIBELLES_BLOC[fiche.metier]
  const inscription = `${m.inscription}?ville=${encodeURIComponent(fiche.ville)}&nom=${encodeURIComponent(fiche.nom)}${parJeton ? `&revendication=${fiche.claim_token}` : ''}`
  // Ville sans page sur le site : la fiche n'est que dans l'annuaire du métier
  const avecPage = Boolean(citySlugOf(fiche.ville))
  const pageVille = `https://guidhote.fr${avecPage ? m.pageVille(slugFiche(fiche.ville)) : m.annuaire}`

  if (fiche.statut === 'retire' || ok === 'retire') {
    return (
      <Shell>
        <span style={s.pill}>Fiche retirée</span>
        <h1 style={s.title}>C&apos;est fait, la fiche n&apos;apparaît plus</h1>
        <p style={s.text}><strong>{fiche.nom}</strong> a été retirée de Guidhôte, et ne sera pas ajoutée à nouveau. Désolé pour le dérangement.</p>
        <p style={s.text}>Si un jour vous changez d&apos;avis, l&apos;inscription reste ouverte et gratuite : <a href={`${m.inscription}?ville=${encodeURIComponent(fiche.ville)}`} style={s.link}>créer ma fiche</a>.</p>
      </Shell>
    )
  }

  if (fiche.statut === 'revendique') {
    return (
      <Shell>
        <span style={s.pillOk}>Fiche revendiquée</span>
        <h1 style={s.title}>Cette fiche a déjà été revendiquée</h1>
        <p style={s.text}>Le compte de <strong>{fiche.nom}</strong> existe déjà. Pour la modifier, connectez-vous à votre espace.</p>
        <a href="/auth/login" style={s.btn}>Me connecter</a>
      </Shell>
    )
  }

  return (
    <Shell>
      <div style={s.cols}>
      <div style={s.col}>
      <span style={s.kicker}>{veutRetirer === '1' ? 'Retirer ma fiche' : 'C’est vous ?'}</span>
      <h1 style={s.title}>{fiche.nom} sur Guidhôte</h1>
      <p style={s.text}>Voici exactement ce qui apparaît {avecPage ? 'sur la' : 'dans l’'}{avecPage ? ' ' : ''}<a href={pageVille} style={s.link}>{avecPage ? `page ${fiche.ville}` : 'annuaire'}</a> de Guidhôte, dans la liste des {m.pros}. Rien d&apos;autre : pas de photo, pas d&apos;avis, pas de prix, pas de coordonnées.</p>

      <div style={s.preview} aria-label="Aperçu de la ligne">
        <span style={s.previewIcon} aria-hidden>{fiche.nom.slice(0, 1).toUpperCase()}</span>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={s.previewName}>{fiche.nom}</div>
          <div style={s.previewSub}>{lib.ligne} · {fiche.ville}</div>
        </div>
        <span style={s.previewChip}>Fiche non revendiquée</span>
      </div>

      </div>
      <div style={s.choices}>
        {veutRetirer !== '1' && (
          <div style={s.choiceMain}>
            <div style={s.choiceTitle}>Compléter ma fiche, gratuitement</div>
            <p style={s.choiceText}>Ajoutez vos photos, une présentation et votre zone pour recevoir les demandes des hôtes en direct, sans commission. Vous choisissez ensuite votre formule : gratuite (la première demande vous est offerte), ou Fondateur, réservée aux 20 premiers de chaque métier, à 39,98 € par an avec un prix bloqué à vie au lieu de 79,98 €.{parJeton ? '' : ' Votre SIRET sera vérifié auprès de l’INSEE pendant l’inscription.'}</p>
            <a href={inscription} style={s.btn}>Compléter ma fiche</a>
          </div>
        )}
        <div style={veutRetirer === '1' ? s.choiceMain : s.choice}>
          <div style={s.choiceTitle}>Ne pas figurer sur Guidhôte</div>
          <p style={s.choiceText}>Un clic et la fiche disparaît tout de suite, sans justification. Elle ne sera jamais ajoutée à nouveau{parJeton ? ', et vous ne recevrez plus aucun e-mail de ma part' : ''}.</p>
          <form action={retirer}>
            <input type="hidden" name="id" value={id} />
            <button type="submit" style={veutRetirer === '1' ? s.btnDanger : s.btnGhost}>Retirer ma fiche</button>
          </form>
        </div>
        {veutRetirer === '1' && (
          <p style={{ ...s.text, fontSize: 14 }}>Vous préférez finalement la garder ? <a href={`/fiche-pro/${encodeURIComponent(id)}`} style={s.link}>Voir comment la compléter</a>.</p>
        )}
      </div>
      </div>

      <p style={s.small}>
        D&apos;où viennent ces informations : le site de votre entreprise et le répertoire SIRENE de l&apos;INSEE (entreprise active, diffusion publique), relevés le {dateFr(fiche.collecte_at)}. Votre numéro SIRET sert seulement à vérifier une revendication et n&apos;est jamais affiché. Je suis seul derrière Guidhôte : pour toute question, écrivez-moi à contact@guidhote.fr. <a href="https://guidhote.fr/politique-de-confidentialite#annuaire-public" style={s.linkSmall}>Vos droits</a>
      </p>
    </Shell>
  )
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main style={s.page}>
      <div style={s.frame}>
        <div style={s.bar}>
          <a href="https://guidhote.fr" style={{ display: 'inline-flex' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/marque/guidhote-logo-blanc.svg" alt="Guidhôte" width={123} height={32} style={{ display: 'block' }} />
          </a>
        </div>
        <div style={s.body}>{children}</div>
      </div>
    </main>
  )
}

const s: Record<string, React.CSSProperties> = {
  page: { minHeight: '100vh', background: '#F7F5F0', color: '#0F1A0D' },
  // Même cadre que le site (--pg-max et --pg-px de /mise-en-page.css) : logo et contenu au même bord
  frame: { width: '100%', maxWidth: '1240px', margin: '0 auto', padding: '8px clamp(20px, 5vw, 40px) 48px', boxSizing: 'border-box' },
  bar: { height: '56px', display: 'flex', alignItems: 'center', margin: '0 -11px', padding: '0 11px', background: '#003329', borderRadius: '18px', boxShadow: '0 10px 30px rgba(0,0,0,.18)' },
  body: { display: 'flex', flexDirection: 'column', gap: '16px', paddingTop: 'clamp(28px, 5vw, 56px)' },
  cols: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 420px), 1fr))', gap: '20px 40px', alignItems: 'start' },
  col: { display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0 },
  kicker: { fontSize: '12px', fontWeight: 700, letterSpacing: '.12em', textTransform: 'uppercase', color: '#556B2F' },
  title: { fontFamily: 'var(--font-fraunces), serif', fontSize: 'clamp(26px, 4vw, 34px)', fontWeight: 300, color: '#0F1A0D', margin: 0, lineHeight: 1.15, overflowWrap: 'anywhere' },
  text: { fontSize: '15.5px', color: '#4A5A47', lineHeight: 1.65, margin: 0, maxWidth: '760px' },
  link: { color: '#004C3F', fontWeight: 600 },
  linkSmall: { color: '#556B2F' },
  pill: { alignSelf: 'flex-start', padding: '5px 12px', borderRadius: '999px', background: '#F1F4EF', color: '#4A5A47', fontSize: '12.5px', fontWeight: 600 },
  pillOk: { alignSelf: 'flex-start', padding: '5px 12px', borderRadius: '999px', background: '#E8F1EC', color: '#004C3F', fontSize: '12.5px', fontWeight: 600 },
  preview: { display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap', padding: '16px 18px', borderRadius: '16px', border: '1px solid #E3E8E0', background: '#fff' },
  previewIcon: { flex: 'none', width: '42px', height: '42px', borderRadius: '12px', background: '#E8F1EC', color: '#004C3F', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-fraunces), serif', fontSize: '20px' },
  previewName: { fontWeight: 700, fontSize: '15.5px', overflowWrap: 'anywhere' },
  previewSub: { fontSize: '13.5px', color: '#6B7A68', marginTop: '2px' },
  previewChip: { padding: '4px 10px', borderRadius: '999px', background: '#fff', border: '1px solid #E3E8E0', fontSize: '12px', color: '#6B7A68', whiteSpace: 'nowrap' },
  choices: { display: 'flex', flexDirection: 'column', gap: '12px', minWidth: 0 },
  choiceMain: { padding: '20px', borderRadius: '18px', background: '#003329', color: '#fff', display: 'flex', flexDirection: 'column', gap: '10px', alignItems: 'flex-start' },
  choice: { padding: '18px 20px', borderRadius: '18px', border: '1px solid #E3E8E0', background: '#fff', display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'flex-start' },
  choiceTitle: { fontFamily: 'var(--font-fraunces), serif', fontSize: '20px', fontWeight: 400, lineHeight: 1.25 },
  choiceText: { fontSize: '14.5px', lineHeight: 1.6, margin: 0, opacity: 0.85 },
  btn: { alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', height: '50px', padding: '0 22px', borderRadius: '12px', background: '#FFD56B', color: '#003329', fontWeight: 700, fontSize: '15.5px', textDecoration: 'none', border: 'none' },
  btnGhost: { height: '44px', padding: '0 18px', borderRadius: '12px', background: '#fff', color: '#4A5A47', border: '1px solid #D6DBD3', fontWeight: 600, fontSize: '14.5px', cursor: 'pointer', fontFamily: 'inherit' },
  btnDanger: { height: '50px', padding: '0 22px', borderRadius: '12px', background: '#FFD56B', color: '#003329', border: 'none', fontWeight: 700, fontSize: '15.5px', cursor: 'pointer', fontFamily: 'inherit' },
  small: { fontSize: '12.5px', color: '#6B7A68', lineHeight: 1.6, margin: '6px 0 0', borderTop: '1px solid #E3E8E0', paddingTop: '14px', maxWidth: '760px' },
}
