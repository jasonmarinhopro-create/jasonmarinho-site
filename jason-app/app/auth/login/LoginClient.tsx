'use client'

import { metierParSlug } from '@/lib/pros/metiers'
import { Suspense, useState, useEffect, useRef } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { captureAcquisition } from '@/lib/acquisition/client'
import { garderBien } from '@/lib/investor/bien-lien'
import Link from 'next/link'
import InstallAppLink from '@/components/pwa/InstallAppLink'
import {
  ArrowRight, Eye, EyeSlash, UserPlus,
  GraduationCap, Calculator, ChatText, UsersThree, Megaphone, ShieldCheck,
  Camera, Sparkle, ChartBar, CreditCard, PencilSimple, Image as ImageIcon, Broom, Tag,
} from '@phosphor-icons/react/dist/ssr'
import JmLogo from '@/components/JmLogo'
import GoogleButton from '@/components/auth/GoogleButton'
import { goToApp } from '@/lib/launch'

type Profile = 'host' | 'photographe' | 'menage' | 'depannage'

const PROFILES: Record<Profile, {
  brandTitle: string
  brandDesc: string
  perks: Array<{ icon: any; label: string }>
  formTitle: string
  formSub: string
  noAccountText: string
  registerLabel: string
  registerHref: string
  quote: string
}> = {
  host: {
    brandTitle: 'Content de te revoir.',
    brandDesc: 'Retrouve tes formations, outils et la communauté LCD. Tout est là.',
    perks: [
      { icon: GraduationCap, label: 'Formations et guides LCD' },
      { icon: Calculator,    label: 'Simulateurs et outils exclusifs' },
      { icon: ChatText,      label: "Gabarits de messages prêts à l'emploi" },
      { icon: UsersThree,    label: "Communauté d'hôtes Entre Hôtes" },
      { icon: Megaphone,     label: 'Veille et actualités LCD' },
    ],
    formTitle: 'Bon retour',
    formSub: 'Connecte-toi à ton espace hôte LCD',
    noAccountText: 'Pas encore de compte ?',
    registerLabel: 'Créer un compte gratuit',
    registerHref: '/auth/register',
    quote: '"Mon objectif : te donner les meilleurs outils pour développer ton activité, honnêtement."',
  },
  photographe: {
    brandTitle: 'Bon retour dans ton espace photographe.',
    brandDesc: 'Édite ta fiche, suis tes stats et gère ton abonnement annuel en quelques clics.',
    perks: [
      { icon: PencilSimple, label: 'Édite ta fiche à tout moment (bio, tarifs, zone, portfolio)' },
      { icon: ChartBar,     label: 'Stats : vues de fiche, contacts reçus, ancienneté' },
      { icon: ImageIcon,    label: 'Aperçu en direct de ta fiche publique' },
      { icon: CreditCard,   label: "Gère ton abonnement (factures, carte, résiliation) via le portail Stripe" },
      { icon: ShieldCheck,  label: 'Membre vérifié de l\'annuaire Guidhôte' },
    ],
    formTitle: 'Mon espace photographe',
    formSub: 'Connecte-toi avec l\'email et le mot de passe choisis à l\'inscription',
    noAccountText: 'Pas encore de fiche photographe ?',
    registerLabel: 'Créer ma fiche en 2 minutes',
    registerHref: 'https://guidhote.fr/annuaires/photographes/inscription',
    quote: '"Un mini-site pro hébergé sur guidhote.fr, vérifié, accessible à vie tant que ton abonnement reste actif."',
  },
  menage: {
    brandTitle: 'Bon retour dans ton espace équipe ménage.',
    brandDesc: 'Édite ta fiche équipe, suis tes stats et gère ton abonnement annuel en quelques clics.',
    perks: [
      { icon: PencilSimple, label: 'Édite ta fiche à tout moment (prestations, tarifs, équipe, garanties)' },
      { icon: ChartBar,     label: 'Stats : vues de fiche, contacts reçus, ancienneté' },
      { icon: Broom,        label: 'Affiche tes prestations (linge, EDL photo, réappro…)' },
      { icon: Tag,          label: 'Mets en avant ton tarif horaire OU ton forfait turnover' },
      { icon: CreditCard,   label: 'Gère ton abonnement (factures, carte, résiliation) via le portail Stripe' },
    ],
    formTitle: 'Mon espace équipe ménage',
    formSub: 'Connecte-toi avec l\'email et le mot de passe choisis à l\'inscription',
    noAccountText: 'Pas encore de fiche équipe ?',
    registerLabel: 'Créer ma fiche en 2 minutes',
    registerHref: 'https://guidhote.fr/annuaires/menage/inscription',
    quote: '"Un mini-site pro hébergé sur guidhote.fr, vérifié, accessible à vie tant que ton abonnement reste actif."',
  },
  depannage: {
    brandTitle: 'Bon retour dans ton espace dépannage.',
    brandDesc: 'Édite ta fiche, réponds aux demandes des hôtes et fais tes devis en quelques clics.',
    perks: [
      { icon: PencilSimple, label: 'Édite ta fiche à tout moment (spécialités, tarifs, zone, photos)' },
      { icon: ChartBar,     label: 'Stats : vues de fiche, contacts reçus, ancienneté' },
      { icon: Tag,          label: 'Affiche ton tarif horaire et le prix du déplacement' },
      { icon: CreditCard,   label: 'Gère ton abonnement (factures, carte, résiliation) via le portail Stripe' },
    ],
    formTitle: 'Mon espace dépannage',
    formSub: 'Connecte-toi avec l\'email et le mot de passe choisis à l\'inscription',
    noAccountText: 'Pas encore de fiche dépannage ?',
    registerLabel: 'Créer ma fiche en 2 minutes',
    registerHref: 'https://guidhote.fr/annuaires/depannage/inscription',
    quote: '"Un mini-site pro hébergé sur guidhote.fr, vérifié, accessible à vie tant que ton abonnement reste actif."',
  },
}

const MAX_ATTEMPTS = 5
const BLOCK_DURATION_MS = 10 * 60 * 1000

export default function LoginPage({ google = false }: { google?: boolean }) {
  // useSearchParams() requires a Suspense boundary pour passer le
  // prerender statique Next.js (sinon le build échoue avec
  // "missing-suspense-with-csr-bailout").
  return (
    // 14/11/2026 (Jason : « vert, puis blanc, puis vert » à la connexion) : le
    // fallback était un bloc blanc, seul envoyé par le serveur (la page est
    // statique et useSearchParams se lit dans le navigateur). Il affiche
    // maintenant l'écran de connexion lui-même (espace hôte par défaut) ; le
    // JavaScript ajuste seulement le texte pour ?as=photographe|menage|depannage.
    <Suspense fallback={<LoginInner google={google} asParam="" googleFail={false} sansCompte={false} />}>
      <LoginWithParams google={google} />
    </Suspense>
  )
}

function LoginWithParams({ google }: { google: boolean }) {
  const searchParams = useSearchParams()
  // Provenance (22/12/2026) : un lien du site vers l'app (accueil, simulateurs)
  // passe par la connexion avant « Créer un compte » ; acq_* gardés ici.
  useEffect(() => { captureAcquisition(searchParams); garderBien(searchParams) }, [searchParams])
  return <LoginInner google={google} asParam={searchParams?.get('as') ?? ''} googleFail={searchParams?.get('google') === 'echec'} sansCompte={searchParams?.get('google') === 'sans-compte'} />
}

function LoginInner({ google, asParam, googleFail, sansCompte }: { google: boolean; asParam: string; googleFail: boolean; sansCompte: boolean }) {
  // Client Supabase créé au premier usage (effets, clics), jamais pendant le
  // rendu : le formulaire est aussi rendu par le serveur (fallback), où
  // document.cookie n'existe pas.
  const sbRef = useRef<ReturnType<typeof createClient> | null>(null)
  const sb = () => (sbRef.current ??= createClient())
  const router = useRouter()
  const profileKey: Profile = asParam === 'photographe' || asParam === 'menage' || asParam === 'depannage' ? asParam : 'host'
  const ctx = PROFILES[profileKey]

  // NB : PAS de router.prefetch(/dashboard) ici. Prefetcher une route
  // protegee AVANT l'authentification met en cache la reponse anonyme
  // (= redirect middleware vers /auth/login). Au submit, router.replace
  // reutilisait cette entree polluee → rebond sur la page de connexion
  // ("je n'arrive pas a me connecter", surtout mobile). Le refresh()
  // post-login purge le Router Cache avant de naviguer.

  // Si l'utilisateur visite /auth/login?as=photographe ou ?as=menage en
  // étant déjà connecté, on redirige directement vers l'espace ciblé
  // (le sélecteur d'espace du header lui permet ensuite de switcher).
  useEffect(() => {
    const espace = metierParSlug(asParam)?.espace
    if (!espace) return
    sb().auth.getUser().then(({ data: { user } }) => {
      if (!user) return
      const target = espace
      // router.replace utilise le prefetch (client-side nav), pas de reload
      router.replace(target)
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps -- client Supabase et routeur stables, effet lié au seul paramètre ?as
  }, [asParam])


  useEffect(() => {
    const hash = window.location.hash
    const isRecovery = hash.includes('type=recovery')
    const isSignup = hash.includes('type=signup')
    if (!isRecovery && !isSignup) return

    if (isRecovery) {
      window.location.replace('/auth/reset-password' + hash)
      return
    }

    let redirected = false
    const redirect = () => {
      if (redirected) return
      redirected = true
      // Navigation document : bypasse le Router Cache (pas de pollution
      // possible) et l'aiguillage pro/investisseur est fait côté serveur
      // par la page /dashboard.
      goToApp()
    }

    const { data: { subscription } } = sb().auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN') {
        subscription.unsubscribe()
        redirect()
      }
    })
    sb().auth.getSession().then(({ data: { session } }) => {
      if (session) redirect()
    })

    return () => subscription.unsubscribe()
  // eslint-disable-next-line react-hooks/exhaustive-deps -- abonnement unique au montage
  }, [])

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(googleFail ? 'La connexion avec Google n’a pas abouti. Réessaie, ou utilise ton e-mail.' : '')
  const [attempts, setAttempts] = useState(0)
  const [blockedUntil, setBlockedUntil] = useState<number | null>(null)
  const [emailNotConfirmed, setEmailNotConfirmed] = useState(false)
  const [resendLoading, setResendLoading] = useState(false)
  const [resendSent, setResendSent] = useState(false)
  // Refs pour lire la VRAIE valeur des champs au submit — l'autofill Chrome
  // remplit le DOM sans toujours déclencher onChange, donc l'état React peut
  // rester vide (→ 1er clic qui envoie du vide, "il faut cliquer 2 fois").
  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()

    if (blockedUntil && Date.now() < blockedUntil) {
      const minutesLeft = Math.ceil((blockedUntil - Date.now()) / 60000)
      setError(`Trop de tentatives. Réessaie dans ${minutesLeft} minute${minutesLeft > 1 ? 's' : ''}.`)
      return
    }

    setLoading(true)
    setError('')
    setEmailNotConfirmed(false)

    // Lit la valeur réelle du DOM (autofill inclus) et resynchronise l'état :
    // évite le "clic dans le vide" quand Chrome a rempli sans onChange.
    const emailVal = (emailRef.current?.value ?? email).trim()
    const passwordVal = passwordRef.current?.value ?? password
    if (emailVal !== email) setEmail(emailVal)
    if (passwordVal !== password) setPassword(passwordVal)

    if (!emailVal || !passwordVal) {
      setError('Saisis ton email et ton mot de passe.')
      setLoading(false)
      return
    }

    let signInError: Error | null = null
    let isUnconfirmed = false
    try {
      const { error } = await sb().auth.signInWithPassword({ email: emailVal, password: passwordVal })
      if (error) {
        if (error.message.includes('Email not confirmed') || error.message.includes('email_not_confirmed')) {
          isUnconfirmed = true
        } else {
          // ERREUR RÉSEAU ≠ mauvais mot de passe. Sur mobile (4G instable,
          // wifi faible), un fetch qui échoue affichait « Email ou mot de
          // passe incorrect » et brûlait une tentative → blocage 10 min à
          // tort. On détecte le cas réseau et on n'incrémente RIEN.
          const msg = error.message.toLowerCase()
          const isNetwork =
            error.name === 'AuthRetryableFetchError' ||
            (error as { status?: number }).status === 0 ||
            msg.includes('fetch') || msg.includes('network') || msg.includes('load failed')
          if (isNetwork) {
            setError('Impossible de joindre le serveur. Vérifie ta connexion internet et réessaie.')
            setLoading(false)
            return
          }
          signInError = error
        }
      }
    } catch {
      setError('Une erreur inattendue est survenue. Réessaie dans quelques instants.')
      setLoading(false)
      return
    }

    if (isUnconfirmed) {
      setEmailNotConfirmed(true)
      setError('Tu dois confirmer ton email avant de te connecter. Vérifie ta boîte mail (et tes spams).')
      setLoading(false)
      return
    }

    if (signInError) {
      const newAttempts = attempts + 1
      setAttempts(newAttempts)
      if (newAttempts >= MAX_ATTEMPTS) {
        setBlockedUntil(Date.now() + BLOCK_DURATION_MS)
        setAttempts(0)
        setError('Trop de tentatives. Compte temporairement bloqué pendant 10 minutes.')
      } else {
        const remaining = MAX_ATTEMPTS - newAttempts
        setError(`Email ou mot de passe incorrect. ${remaining} tentative${remaining > 1 ? 's' : ''} restante${remaining > 1 ? 's' : ''}.`)
      }
      setLoading(false)
      return
    }

    // NB : on garde loading=true pendant la redirection — le bouton reste
    // sur "Connexion..." jusqu'au changement de page.
    //
    // PERF : window.location.assign = UNE navigation document, au lieu de
    // l'ancien trio refresh() (re-fetch RSC de la page de LOGIN, gaspillé)
    // + replace() (2e fetch RSC) + getPostLoginPathAction (server action
    // parasite en parallèle). La navigation document bypasse totalement le
    // Router Cache (la pollution que refresh() devait purger n'existe plus
    // par construction). L'aiguillage pro/investisseur est désormais fait
    // CÔTÉ SERVEUR par la page /dashboard (redirect immédiat, zéro flash).
    // Un seul chargement, directement vers la page d'arrivée (lib/launch.ts,
    // 07/11/2026 : l'étape /ouverture faisait disparaître puis réapparaître
    // l'écran au logo). Le bouton reste sur « Connexion... » jusque-là.
    goToApp()
  }

  async function handleResendConfirmation() {
    if (!email) {
      setError('Saisis ton email pour renvoyer la confirmation.')
      return
    }
    setResendLoading(true)
    // Notre e-mail en français (l'ancien auth.resend envoyait le modèle anglais de Supabase)
    const res = await fetch('/api/resend-confirmation', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store', body: JSON.stringify({ email }),
    }).catch(() => null)
    setResendLoading(false)
    if (!res?.ok) {
      const j = await res?.json().catch(() => null) as { error?: string } | null
      setError(j?.error ?? "Impossible de renvoyer l'email. Réessaie dans quelques minutes.")
    } else {
      setResendSent(true)
    }
  }

  const isBlocked = blockedUntil !== null && Date.now() < blockedUntil

  const brandPanel = (
    <div className="auth-brand" style={s.brand}>
      <div style={s.brandInner}>
        <a href="https://guidhote.fr" style={s.brandLogo}>
          <div style={s.brandLogoIcon}><JmLogo size={20} /></div>
          <span style={s.brandLogoText}>
            <img src="/marque/guidhote-texte-blanc.svg" alt="Guidhôte" style={{ height: 19, width: 'auto', display: 'block' }} />
          </span>
        </a>

        <div>
          <h1 style={s.brandTitle}>{ctx.brandTitle}</h1>
          <p style={s.brandDesc}>{ctx.brandDesc}</p>
        </div>

        <ul style={s.perksList}>
          {ctx.perks.map(({ icon: Icon, label }) => (
            <li key={label} style={s.perkItem}>
              <div style={s.perkIcon}><Icon size={15} weight="bold" color="#FFD56B" /></div>
              <span>{label}</span>
            </li>
          ))}
        </ul>

        <div style={s.quote}>
          <p style={s.quoteText}>{ctx.quote}</p>
          <p style={s.quoteAuthor}>Jason Marinho</p>
        </div>
      </div>
    </div>
  )

  return (
    <div data-theme="light" className="auth-wrap" style={s.wrap}>
      <style>{MEDIA_CSS}</style>
      {brandPanel}

      <div className="auth-form-side" style={s.formSide}>
        {/* Mobile top bar */}
        <div className="auth-mobile-bar" style={s.mobileBar}>
          <a href="https://guidhote.fr" style={{ display: 'flex', alignItems: 'center', gap: '9px', textDecoration: 'none' }}>
            <div style={s.brandLogoIcon}><JmLogo size={18} /></div>
            <span style={{ fontFamily: 'var(--font-fraunces), serif', fontSize: '16px', fontWeight: 600, color: '#fff' }}>
              <img src="/marque/guidhote-texte-blanc.svg" alt="Guidhôte" style={{ height: 19, width: 'auto', display: 'block' }} />
            </span>
          </a>
        </div>

        <div style={s.formCard} className="fade-up">
          <h2 style={s.formTitle}>{ctx.formTitle}</h2>
          <p style={s.formSub}>{ctx.formSub}</p>

          {/* Connexion avec Google sans compte (16/11/2026) : le compte n'est
              pas créé (voir /auth/callback), on explique où s'inscrire */}
          {sansCompte && (
            <div role="alert" style={s.noAccount}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <span style={s.noAccountIcon}><UserPlus size={18} weight="bold" /></span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <strong style={{ fontSize: 15, color: '#0B1D0F', lineHeight: 1.35 }}>Aucun compte n’existe avec cette adresse Google</strong>
                  <span style={{ fontSize: 13.5, color: 'rgba(11,29,15,0.72)', lineHeight: 1.55 }}>
                    Crée d’abord ton compte : tu choisis ton espace, puis tu pourras te connecter avec Google en un clic.
                  </span>
                </div>
              </div>
              <Link href="/auth/register" style={s.noAccountBtn}>
                Créer mon compte hôte ou investisseur <ArrowRight size={15} weight="bold" />
              </Link>
              <div style={{ fontSize: 12.5, color: 'rgba(11,29,15,0.6)', lineHeight: 1.6 }}>
                Tu es pro ? Crée ta fiche :{' '}
                <a href="https://guidhote.fr/annuaires/photographes/inscription" style={s.noAccountLink}>photographe</a>,{' '}
                <a href="https://guidhote.fr/annuaires/menage/inscription" style={s.noAccountLink}>équipe de ménage</a>{' '}ou{' '}
                <a href="https://guidhote.fr/annuaires/depannage/inscription" style={s.noAccountLink}>dépannage</a>.
              </div>
            </div>
          )}

          {google && profileKey === 'host' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 18 }}>
              <GoogleButton mode="login" />
              <div aria-hidden="true" style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 12.5, color: 'rgba(11,29,15,0.5)' }}>
                <span style={{ flex: 1, height: 1, background: 'rgba(0,76,63,0.12)' }} />ou avec ton e-mail<span style={{ flex: 1, height: 1, background: 'rgba(0,76,63,0.12)' }} />
              </div>
            </div>
          )}

          <form onSubmit={handleLogin} style={s.form}>
            <div style={s.field}>
              <label htmlFor="login-email" style={s.label}>Adresse email</label>
              <input
                ref={emailRef}
                id="login-email" name="email" type="email"
                className="input-field" placeholder="toi@email.com"
                value={email} onChange={e => setEmail(e.target.value)}
                required autoComplete="username" inputMode="email"
                spellCheck={false} autoCapitalize="none"
                disabled={isBlocked}
              />
            </div>

            <div style={s.field}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label htmlFor="login-password" style={s.label}>Mot de passe</label>
                <Link href="/auth/forgot-password" style={s.forgotLink}>
                  Mot de passe oublié ?
                </Link>
              </div>
              <div style={{ position: 'relative' }}>
                <input
                  ref={passwordRef}
                  id="login-password" name="password"
                  type={showPassword ? 'text' : 'password'} className="input-field"
                  placeholder="••••••••"
                  value={password} onChange={e => setPassword(e.target.value)}
                  required autoComplete="current-password"
                  style={{ paddingRight: '44px' }} disabled={isBlocked}
                />
                <button type="button" onClick={() => setShowPassword(v => !v)} style={s.eyeBtn}>
                  {showPassword ? <EyeSlash size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <div>
                <p style={s.errorBox}>{error}</p>
                {emailNotConfirmed && !resendSent && (
                  <button
                    type="button" onClick={handleResendConfirmation}
                    disabled={resendLoading} style={s.resendBtn}
                  >
                    {resendLoading ? 'Envoi...' : "Renvoyer l'email de confirmation"}
                  </button>
                )}
                {resendSent && (
                  <p style={s.resendSuccess}>Email de confirmation renvoyé ! Vérifie ta boîte mail.</p>
                )}
              </div>
            )}

            <button
              type="submit" className="btn-primary" disabled={loading || isBlocked}
              style={{ width: '100%', justifyContent: 'center', marginTop: '4px' }}
            >
              {loading ? 'Connexion...' : 'Se connecter'}
              {!loading && <ArrowRight size={16} weight="bold" />}
            </button>
          </form>

          <p style={s.footerText}>
            {ctx.noAccountText}{' '}
            {ctx.registerHref.startsWith('http') ? (
              <a href={ctx.registerHref} style={s.footerLink}>{ctx.registerLabel}</a>
            ) : (
              <Link href={ctx.registerHref} style={s.footerLink}>{ctx.registerLabel}</Link>
            )}
          </p>

          <div style={{ display: 'flex', justifyContent: 'center', marginTop: 14 }}>
            <InstallAppLink style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--accent-text, #004C3F)', textDecoration: 'none', padding: '8px 14px', borderRadius: 99, border: '1px solid rgba(0,76,63,0.18)' }} />
          </div>

          <div style={s.trustRow}>
            <ShieldCheck size={13} color="rgba(0,76,63,0.35)" weight="bold" />
            <span style={s.trustText}>Données sécurisées · RGPD · Aucun partage avec des tiers</span>
          </div>
        </div>
      </div>
    </div>
  )
}

const MEDIA_CSS = `
  .auth-brand { display: flex; }
  .auth-mobile-bar { display: none !important; }
  .auth-form-side { min-height: 100svh; }
  @media (max-width: 1023px) {
    .auth-brand {
      width: 38% !important;
      min-width: 280px !important;
      padding: clamp(32px,4vh,48px) clamp(24px,3vw,40px) !important;
    }
  }
  @media (max-width: 767px) {
    .auth-wrap { flex-direction: column !important; }
    .auth-brand { display: none !important; }
    .auth-mobile-bar { display: flex !important; }
    .auth-form-side {
      min-height: auto !important;
      padding: 0 20px 48px !important;
      justify-content: flex-start !important;
    }
  }
`

const s: Record<string, React.CSSProperties> = {
  wrap: {
    minHeight: '100svh',
    display: 'flex',
    background: '#fff',
  },
  brand: {
    width: '42%',
    minWidth: '360px',
    background: '#004C3F',
    padding: 'clamp(40px,6vh,72px) clamp(36px,4vw,64px)',
    alignItems: 'flex-start',
    flexShrink: 0,
    position: 'relative',
    overflow: 'hidden',
  },
  brandInner: {
    display: 'flex',
    flexDirection: 'column',
    gap: '40px',
    maxWidth: '380px',
    position: 'sticky',
    top: '48px',
  },
  brandLogo: {
    display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none',
  },
  brandLogoIcon: {
    width: '34px', height: '34px',
    background: 'rgba(255,255,255,0.1)',
    border: '1px solid rgba(255,213,107,0.25)',
    borderRadius: '10px',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
  },
  brandLogoText: {
    fontFamily: 'var(--font-fraunces), serif', fontSize: '18px', fontWeight: 600, color: '#fff',
  },
  brandTitle: {
    fontFamily: 'var(--font-fraunces), serif',
    fontSize: 'clamp(22px,2.4vw,30px)', fontWeight: 400,
    color: '#fff', lineHeight: 1.25, letterSpacing: '-0.5px', marginBottom: '14px',
  },
  brandDesc: {
    fontSize: '15px', color: 'rgba(255,255,255,0.5)', lineHeight: 1.65,
  },
  perksList: {
    listStyle: 'none', padding: 0, margin: 0,
    display: 'flex', flexDirection: 'column', gap: '13px',
  },
  perkItem: {
    display: 'flex', alignItems: 'center', gap: '12px',
    fontSize: '14px', color: 'rgba(255,255,255,0.72)',
  },
  perkIcon: {
    width: '28px', height: '28px', borderRadius: '8px',
    background: 'rgba(255,213,107,0.1)', border: '1px solid rgba(255,213,107,0.18)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  quote: {
    borderLeft: '2px solid rgba(255,213,107,0.3)',
    paddingLeft: '18px',
  },
  quoteText: {
    fontSize: '13px', color: 'rgba(255,255,255,0.45)', lineHeight: 1.7,
    marginBottom: '8px', fontStyle: 'italic',
  },
  quoteAuthor: {
    fontSize: '12px', color: 'rgba(255,213,107,0.6)', fontWeight: 500,
  },
  // Form side
  formSide: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 'clamp(40px,6vh,80px) clamp(24px,5vw,80px)',
    background: '#fff',
    overflowY: 'auto',
  },
  mobileBar: {
    display: 'flex',
    background: '#004C3F',
    padding: '16px 20px',
    marginLeft: '-20px',
    marginRight: '-20px',
    width: 'calc(100% + 40px)',
    marginBottom: '36px',
    alignItems: 'center',
  } as React.CSSProperties,
  // Pas d'entrée animée (14/11/2026, Jason : « opacité, rebond » à l'ouverture) :
  // le formulaire est là tout de suite (idem mot de passe oublié et nouveau mot de passe)
  formCard: {
    width: '100%',
    maxWidth: '440px',
  },
  formTitle: {
    fontFamily: 'var(--font-fraunces), serif',
    fontSize: '28px', fontWeight: 400,
    color: '#0B1D0F', letterSpacing: '-0.5px', marginBottom: '8px',
  },
  formSub: {
    fontSize: '14px', color: 'rgba(11,29,15,0.55)',
    marginBottom: '32px', fontWeight: 400, lineHeight: 1.55,
  },
  form: { display: 'flex', flexDirection: 'column' as const, gap: '20px' },
  field: { display: 'flex', flexDirection: 'column' as const, gap: '8px' },
  label: { fontSize: '13px', fontWeight: 600, color: 'rgba(11,29,15,0.65)' },
  forgotLink: {
    fontSize: '12px', color: 'rgba(0,76,63,0.75)',
    textDecoration: 'none', fontWeight: 600,
    transition: 'color 0.2s',
  },
  eyeBtn: {
    position: 'absolute' as const, right: '12px', top: '50%', transform: 'translateY(-50%)',
    background: 'none', border: 'none', cursor: 'pointer',
    color: 'rgba(11,29,15,0.4)', padding: '6px',
    display: 'flex', alignItems: 'center',
    borderRadius: '6px',
    transition: 'color 0.2s, background 0.2s',
  },
  noAccount: {
    display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 22, padding: '18px 18px 16px',
    borderRadius: 14, background: '#FFF8E6', border: '1px solid rgba(214,166,40,0.45)',
  },
  noAccountIcon: {
    flexShrink: 0, width: 36, height: 36, borderRadius: 10, background: '#FFD56B', color: '#003329',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  noAccountBtn: {
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, height: 46, borderRadius: 12,
    background: '#004C3F', color: '#fff', fontSize: 14.5, fontWeight: 600, textDecoration: 'none',
  },
  noAccountLink: { color: '#004C3F', fontWeight: 600, textDecoration: 'underline', textUnderlineOffset: 3 },
  errorBox: {
    fontSize: '13px', color: '#DC2626',
    background: 'rgba(220,38,38,0.06)',
    border: '1px solid rgba(220,38,38,0.20)',
    borderRadius: '10px', padding: '11px 14px',
  },
  resendBtn: {
    marginTop: '8px', background: 'none',
    border: '1px solid rgba(220,38,38,0.3)',
    borderRadius: '8px', color: '#DC2626',
    fontSize: '12px', padding: '7px 12px',
    cursor: 'pointer', width: '100%',
  },
  resendSuccess: {
    marginTop: '8px', fontSize: '13px', color: '#059669',
    background: 'rgba(5,150,105,0.06)',
    border: '1px solid rgba(5,150,105,0.15)',
    borderRadius: '8px', padding: '10px 14px',
  },
  footerText: {
    marginTop: '22px', textAlign: 'center', fontSize: '13px', color: 'rgba(11,29,15,0.38)',
  },
  footerLink: { color: '#004C3F', textDecoration: 'none', fontWeight: 500 },
  trustRow: {
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
    marginTop: '14px',
  },
  trustText: { fontSize: '11px', color: 'rgba(11,29,15,0.28)', letterSpacing: '0.1px' },
}
