/** @type {import('next').NextConfig} */
const withBundleAnalyzer = require('@next/bundle-analyzer')({
  enabled: process.env.ANALYZE === 'true',
})

const nextConfig = {
  reactStrictMode: true,
  // Serveur OVH : la compression est faite par Caddy (plusieurs cœurs), pas
  // par Node (un seul fil, déjà occupé à fabriquer les pages).
  compress: !process.env.NEXT_OUTPUT,
  poweredByHeader: false,
  // Serveur OVH (13/12/2026) : image Docker autonome. Vercel n'en a pas besoin.
  ...(process.env.NEXT_OUTPUT === 'standalone' ? { output: 'standalone' } : {}),

  experimental: {
    optimizePackageImports: ['@phosphor-icons/react'],
    // instrumentation.ts : connexions gardées ouvertes sur le serveur OVH
    instrumentationHook: true,
    // Serveur OVH (NEXT_OUTPUT) : toutes les pages chargées au démarrage, pour
    // que la première ouverture d'une page après une mise en ligne soit aussi
    // rapide que les suivantes (sur Vercel, sans objet).
    preloadEntriesOnStart: !!process.env.NEXT_OUTPUT,
    // Serveur OVH : noms de fonctions gardés dans le code du serveur, pour que
    // les erreurs et le profil du processeur restent lisibles.
    serverMinification: !process.env.NEXT_OUTPUT,
    // Chaque page dashboard est dynamique (données par utilisateur) donc,
    // sans ce réglage, le Router Cache client la considère périmée dès sa
    // sortie de viewport : cliquer entre Calendrier/Finances/etc. relance
    // TOUTE la requête serveur (souvent 10-16 requêtes DB en parallèle par
    // page) à chaque navigation, même en revenant sur une page vue il y a
    // 2 secondes — d'où la lenteur perçue à chaque clic, pas seulement au
    // login. 30s de fraîcheur suffit largement pour un dashboard perso, et
    // toute mutation (créer un contrat, cocher un ménage...) appelle déjà
    // router.refresh() explicitement donc l'utilisateur voit son propre
    // changement immédiatement malgré ce cache.
    staleTimes: { dynamic: 30 },
    // Prospection (lib/outreach) : SMTP / IMAP de la boîte de Jason, modules
    // Node chargés tels quels côté serveur plutôt qu'empaquetés.
    serverComponentsExternalPackages: ['nodemailer', 'imapflow', 'web-push', 'undici', 'unpdf'],
  },

  async redirects() {
    return [
      { source: '/cgv', destination: 'https://guidhote.fr/cgvu', permanent: true },
      { source: '/mentions-legales', destination: 'https://guidhote.fr/mentions-legales', permanent: true },
      { source: '/politique-de-confidentialite', destination: 'https://guidhote.fr/politique-de-confidentialite', permanent: true },
      // Étape 4/7 refactor : fusion Revenus + Encaissements + Performances
      // sous /dashboard/finances. Les anciennes URLs redirigent vers les
      // nouveaux onglets (307 temporaire pour permettre un rollback rapide
      // si besoin — à passer en 308 permanent une fois validé en prod).
      { source: '/dashboard/revenus', destination: '/dashboard/finances/revenus', permanent: false },
      { source: '/dashboard/encaissements', destination: '/dashboard/finances/encaissements', permanent: false },
      { source: '/dashboard/performances', destination: '/dashboard/finances/performances', permanent: false },
      // Étape 6/7 : fusion Apprendre (Formations + Guide LCD) + Entre Hôtes
      // (Forum + Groupes FB + Écosystème). Exact match uniquement — les
      // sous-routes dynamiques (formations/[slug], chez-nous/[postId], etc.)
      // restent à leur URL d'origine.
      { source: '/dashboard/formations', destination: '/dashboard/apprendre/formations', permanent: false },
      { source: '/dashboard/guide', destination: '/dashboard/apprendre/guide', permanent: false },
      { source: '/dashboard/chez-nous', destination: '/dashboard/entre-hotes/forum', permanent: false },
      { source: '/dashboard/communaute', destination: '/dashboard/entre-hotes/groupes-facebook', permanent: false },
      { source: '/dashboard/ecosysteme', destination: '/dashboard/entre-hotes/ecosysteme', permanent: false },
      // Reservations : la vue Liste est detachee en page dediee
      // /dashboard/reservations (Etape 7bis). L'ancienne URL avec
      // ?view=list continuait a fonctionner mais on redirige pour
      // que les bookmarks/liens pointent vers la nouvelle destination.
      // NB : Next.js redirects() ne matche pas la querystring dans le
      // path — utilise has+value.
      // Contributions retirées le 13/10/2026 (décision de Jason) : la page
      // /soutenir et l'espace Contributeurs deviennent « Idées », ouvert à tous.
      // Idées supprimée le 18/11/2026 (décision de Jason : personne ne s'en
      // servait) : les anciennes adresses ramènent à l'accueil de l'espace.
      { source: '/soutenir', destination: '/dashboard', permanent: false },
      { source: '/dashboard/contributeurs', destination: '/dashboard', permanent: false },
      { source: '/dashboard/idees', destination: '/dashboard', permanent: false },
      { source: '/dashboard/ma-fiche-photographe/idees', destination: '/dashboard/ma-fiche-photographe', permanent: false },
      { source: '/dashboard/ma-fiche-menage/idees', destination: '/dashboard/ma-fiche-menage', permanent: false },
      { source: '/dashboard/ma-fiche-depannage/idees', destination: '/dashboard/ma-fiche-depannage', permanent: false },
      { source: '/dashboard/investir/idees', destination: '/dashboard/investir', permanent: false },
      { source: '/dashboard/calendrier', has: [{ type: 'query', key: 'view', value: 'list' }], destination: '/dashboard/reservations', permanent: false },
    ]
  },

  async headers() {
    // Content-Security-Policy, pragmatic for Next.js 14 + Stripe + Supabase + Vercel
    // 'unsafe-inline' is required for Next.js inline bootstrap scripts & inline styles.
    // For stricter CSP later, migrate to nonce-based script-src via middleware.
    const csp = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://js.stripe.com https://va.vercel-scripts.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data: https://fonts.gstatic.com",
      "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.stripe.com https://vitals.vercel-insights.com https://va.vercel-scripts.com",
      // Lecture des prises de voix (enregistrement local et stockage privé) et des Reels en aperçu
      "media-src 'self' blob: https://*.supabase.co",
      "frame-src 'self' https://js.stripe.com https://hooks.stripe.com",
      "frame-ancestors 'none'",
      "form-action 'self'",
      "base-uri 'self'",
      "object-src 'none'",
      "upgrade-insecure-requests",
    ].join('; ')

    return [
      {
        // Dashboard et pages authentifiées : sécurité maximale
        source: '/dashboard/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(self), geolocation=(), interest-cohort=()' },
          { key: 'X-XSS-Protection', value: '1; mode=block' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
        ],
      },
      {
        // Page de signature contrat (accessible sans auth), no-store obligatoire
        source: '/sign/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-XSS-Protection', value: '1; mode=block' },
          { key: 'Cache-Control', value: 'no-store, no-cache, must-revalidate' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
        ],
      },
      {
        // Service worker des notifications : toujours la dernière version
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          { key: 'Content-Type', value: 'application/javascript; charset=utf-8' },
        ],
      },
      {
        // API routes : no-sniff + cache control
        source: '/api/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Cache-Control', value: 'no-store' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
        ],
      },
      {
        // Global fallback
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
        ],
      },
    ]
  },

  images: {
    // Serveur OVH : WebP seulement. L'AVIF coûte 5 à 10 fois plus de calcul à
    // fabriquer, trop pour le processeur du serveur ; le gain de poids est faible.
    formats: process.env.NEXT_OUTPUT ? ['image/webp'] : ['image/avif', 'image/webp'],
    minimumCacheTTL: 31536000,
    remotePatterns: [
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'fitgkkbnsveneofcungz.supabase.co' },
    ],
  },
}

module.exports = withBundleAnalyzer(nextConfig)
