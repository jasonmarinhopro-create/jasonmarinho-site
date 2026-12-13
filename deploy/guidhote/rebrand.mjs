// Changement de nom : Jason Marinho (jasonmarinho.com) devient Guidhôte (guidhote.fr).
// Appliqué sur une copie du dépôt (construction du serveur), jamais sur Vercel.
// Le jour de la bascule, il sera lancé une fois sur le dépôt lui-même.
//
//   node deploy/guidhote/rebrand.mjs [--rapport]
//
// Règles :
// - adresses : app.jasonmarinho.com -> app.guidhote.fr, jasonmarinho.com -> guidhote.fr,
//   mêmes chemins ; e-mails @jasonmarinho.com -> @guidhote.fr, sauf la boîte de
//   prospection (jason@), gardée quelques semaines (décision de Jason, 13/12/2026) ;
// - marque : « Jason Marinho » devient « Guidhôte » quand il désigne le site, l'app,
//   l'annuaire ou l'organisation ; il reste « Jason Marinho » quand il désigne la
//   personne (auteur, éditeur, signature, « qui suis-je ») ;
// - images de marque : fichiers de deploy/guidhote/marque/fichiers recopiés par-dessus.
// Rejouable : relancé sur des fichiers déjà renommés, il ne change rien.
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..')
const RAPPORT = process.argv.includes('--rapport')
const NOM = 'Guidhôte'

// ── Fichiers concernés ────────────────────────────────────────────────────
const EXT = /\.(html?|js|mjs|cjs|ts|tsx|jsx|css|json|xml|txt|svg|webmanifest|md|mdx|sh|yml)$/i
const EXCLUS = [
  /^docs\//, /^data\//, /^\.github\//, /^deploy\//, /^node_modules\//, /\/node_modules\//,
  /^jason-app\/supabase\/migrations\//, /(^|\/)CLAUDE\.md$/,
  /^scripts\/articles\/CONSIGNES\.md$/, /^README\.md$/, /package(-lock)?\.json$/,
  /^scripts\/marque\//, /^marque\/(logo|signature)-jm-/, /^jason-app\/public\/marque\/(logo|signature)-jm-/,
]
function fichiers() {
  let liste
  try {
    liste = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: ROOT, maxBuffer: 1 << 28 }).toString().split('\n')
  } catch { liste = [] }
  return liste.filter((f) => f && EXT.test(f) && !EXCLUS.some((r) => r.test(f)) && fs.existsSync(path.join(ROOT, f)))
}

// ── Règles d'adresses ─────────────────────────────────────────────────────
const ADRESSES = [
  // Boîte de prospection : inchangée
  [/jason@jasonmarinho\.com/g, 'jason@JASONMARINHO_GARDE'],
  // contact@ gardé tant que contact@guidhote.fr ne reçoit rien (redirection OVH à vérifier)
  [/contact@jasonmarinho\.com/g, 'contact@JASONMARINHO_GARDE'],
  [/([A-Za-z0-9._%+-]+)@jasonmarinho\.com/g, '$1@guidhote.fr'],
  // Expressions régulières écrites dans le code (domaine échappé)
  [/app\\\.jasonmarinho\\\.com/g, 'app\\.guidhote\\.fr'],
  [/(?:www\\\.)?jasonmarinho\\\.com/g, 'guidhote\\.fr'],
  [/https?:\/\/app\.jasonmarinho\.com/g, 'https://app.guidhote.fr'],
  [/https?:\/\/(?:www\.)?jasonmarinho\.com/g, 'https://guidhote.fr'],
  [/app\.jasonmarinho\.com/g, 'app.guidhote.fr'],
  [/www\.jasonmarinho\.com/g, 'guidhote.fr'],
  [/jasonmarinho\.com/g, 'guidhote.fr'],
  [/jason@JASONMARINHO_GARDE/g, 'jason@jasonmarinho.com'],
  [/contact@JASONMARINHO_GARDE/g, 'contact@jasonmarinho.com'],
]

// ── Règles de marque (texte) ──────────────────────────────────────────────
const J = 'Jason Marinho'
const MARQUE = [
  // Statistiques de Vercel (va.vercel-scripts.com) : sans objet sur le serveur,
  // deux scripts tiers de moins sur 268 pages
  [/\n?[ \t]*<script defer src="https:\/\/va\.vercel-scripts\.com\/v1\/(?:speed-insights\/)?script\.js"><\/script>/g, ''],
  // Métadonnées
  [/(og:site_name"\s+content=")Jason Marinho/g, `$1${NOM}`],
  [/(application-name"\s+content=")Jason Marinho/g, `$1${NOM}`],
  [/(apple-mobile-web-app-title"\s+content=")Jason Marinho/g, `$1${NOM}`],
  [/([|·–-] )Jason Marinho(?=\s*["<'`])/g, `$1${NOM}`], // fin de titre « … | Jason Marinho »
  [/(title=")Blog Jason Marinho/g, `$1Blog ${NOM}`],
  [/Blog Jason Marinho/g, `Blog ${NOM}`],
  // JSON-LD ou objets de code : organisation, site, blog (pas les personnes)
  [/((['"]?)@type\2\s*:\s*(['"])(?:Organization|WebSite|Blog|Brand|SoftwareApplication|WebApplication)\3\s*,\s*(['"]?)name\4\s*:\s*(['"]))Jason Marinho/g, `$1${NOM}`],
  [/(#organization(['"])\s*,\s*(['"]?)name\3\s*:\s*(['"]))Jason Marinho/g, `$1${NOM}`],
  [/(#website(['"])\s*,\s*(['"]?)name\3\s*:\s*(['"]))Jason Marinho/g, `$1${NOM}`],
  // Le produit, l'app, l'annuaire, la plateforme
  [/\b([Ll][’']app|[Ll][’']application|la plateforme|plateforme|l[’']annuaire|Annuaire|annuaire|le site|site|compte|espace|équipe|l[’']équipe|newsletter|la newsletter|lettre|communauté|la communauté|membres|abonnement|offre|formations?|outils?|services?|dashboard|tableau de bord|partenaires?|programme|réseau|le réseau|guide|guides|blog|marque|la marque|Membre|membre|support|Le support|accès|icône|Calendrier|calendrier|intermédiation|Créé avec|créé avec|Fait avec|fait avec) Jason Marinho\b/g, `$1 ${NOM}`],
  [/\bJason Marinho (prend-il|est-il|propose-t-il|est-elle|fonctionne|existe|vérifie-t-il|garantit-il|facture-t-il)\b/g, `${NOM} $1`],
  [/(\b(?:annuaire|Annuaire|répertoire|liste|sélection)[^<>\n]{0,90}?) de Jason Marinho\b/g, `$1 de ${NOM}`],
  [/(©\s*(?:&nbsp;)?\d{4}(?:[–-]\d{4})?\s*)Jason Marinho/g, `$1${NOM}`],
  [/(['"`])Jason Marinho <((?:notifications|noreply|contrats|contact)@guidhote\.fr)>/g, `$1${NOM} <$2>`],
  [/(\b(?:outils?|services?|offres?|plateforme)\b[^<>\n'"`]{0,50}?) de Jason Marinho\b/g, `$1 de ${NOM}`],
  // Titres de page : « …, Jason Marinho » et « Jason Marinho : … »
  [/(\btitle\s*:\s*['"`](?:\\'|[^'"`\n])*?)(,|·| \|) Jason Marinho(?=['"`])/g, `$1$2 ${NOM}`],
  [/(<title>[^<]*?)(,|·) Jason Marinho(?=<)/g, `$1$2 ${NOM}`],
  [/((?:og|twitter):title"\s+content="[^"]*?)(,|·) Jason Marinho(?=")/g, `$1$2 ${NOM}`],
  [/(<title>|:title"\s+content=")Jason Marinho : /g, `$1${NOM} : `],
  // Champs de nom dans le code (pas les personnes)
  [/(?<!Person['"]\s*,\s*)\b(name|short_name|applicationName|title|organizationName|siteName)(\s*:\s*['"`])Jason Marinho(['"`])/g, `$1$2${NOM}$3`],
  [/\/\/Jason Marinho\/\//g, `//${NOM}//`],
  [/aria-label="Jason Marinho"/g, `aria-label="${NOM}"`],
  // Logos
  [/\/marque\/logo-jm-(blanc|clair|sombre)\.svg/g, '/marque/guidhote-icone-$1.svg'],
  [/\/marque\/signature-jm-[hv]-(blanc|clair|sombre)\.svg/g, '/marque/guidhote-logo-$1.svg'],
  // Nom en deux parties à côté du logo (« Jason <em>Marinho</em> ») : nom Guidhôte dessiné
  [/Jason <em style=\{\{[^}]*(?:FFD56B|C\.jaune)[^}]*\}\}>Marinho<\/em>/g, `<img src="/marque/guidhote-texte-blanc.svg" alt="${NOM}" style={{ height: 19, width: 'auto', display: 'block' }} />`],
  [/Jason <em style=\{\{[^}]*\}\}>Marinho<\/em>/g, NOM],
  [/<title>Jason Marinho<\/title><defs>/g, `<title>${NOM}</title><defs>`],
  [/(<img[^>]*guidhote-(?:icone|logo)-[a-z]+\.svg[^>]*alt=")Jason Marinho"/g, `$1${NOM}"`],
  [/(<img[^>]*alt=")Jason Marinho("[^>]*guidhote-(?:icone|logo)-[a-z]+\.svg)/g, `$1${NOM}$2`],
]

// Fichiers où « Jason Marinho » désigne toujours le service (jamais la personne)
const TOUT_MARQUE = [
  'jason-app/lib/email/contract-i18n.ts', 'jason-app/lib/email/contract-emails.ts', 'jason-app/lib/email/pro-documents.ts',
  'jason-app/lib/email/send.ts', 'jason-app/lib/email/auth-emails.ts', 'jason-app/lib/email/deposit-guest-content.ts',
  'jason-app/app/installer/page.tsx', 'jason-app/components/pwa/InstallGuide.tsx', 'jason-app/components/layout/Sidebar.tsx',
  'jason-app/lib/lcd/previsionnel-pdf.ts', 'jason-app/lib/visibility/pro-monthly.ts', 'jason-app/components/pro/ShareFicheBlock.tsx',
  'jason-app/app/affiche/[id]/AffichePublicView.tsx', 'jason-app/app/desinscription/membre/[token]/page.tsx',
  'jason-app/app/desinscription/e/[token]/page.tsx', 'jason-app/app/dashboard/aide/page.tsx',
  'jason-app/app/dashboard/aide/[category]/page.tsx', 'jason-app/app/dashboard/aide/[category]/[slug]/page.tsx',
  'jason-app/lib/formations/seo.ts', 'jason-app/app/manifest.ts', 'jason-app/app/layout.tsx',
]

// Retouches propres à un fichier (texte exact ; absent = déjà fait ou changé : signalé)
const SPECIAUX = {
  // Barre latérale de l'app : icône suivie du nom (Jason, 13/12/2026)
  'jason-app/components/layout/Sidebar.tsx': [
    ['{/* Logo seul, sans le nom (07/12/2026, comme le menu du site) */}\n              <JmLogo size={34} adaptive />',
     '{/* Icône et nom Guidhôte (13/12/2026) */}\n              <JmLogo size={34} adaptive />\n              {/* eslint-disable-next-line @next/next/no-img-element */}\n              <img className="jm-logo-dark" src="/marque/guidhote-texte-sombre.svg" alt="Guidhôte" height={22} style={{ height: 22, width: \'auto\' }} />\n              {/* eslint-disable-next-line @next/next/no-img-element */}\n              <img className="jm-logo-light" src="/marque/guidhote-texte-clair.svg" alt="" height={22} style={{ height: 22, width: \'auto\' }} />'],
  ],
  'jason-app/lib/email/template.ts': [
    ['`Jason Marinho &middot; Location courte durée', '`Guidhôte &middot; Location courte durée'],
  ],
  // Pages légales (13/12/2026) : nom commercial Guidhôte, éditeur Jason Marinho EI, hébergeur OVH.
  // Source hébergeur : https://www.ovhcloud.com/fr/terms-and-conditions/
  'mentions-legales.html': [
    ['<p class="updated">Dernière mise à jour : 19 avril 2026</p>', '<p class="updated">Dernière mise à jour : 13 décembre 2026</p>'],
    ['<li><strong>Nom :</strong> Jason Marinho</li>', '<li><strong>Nom commercial :</strong> Guidhôte</li>\n      <li><strong>Éditeur :</strong> Jason Marinho EI</li>'],
    ['<li><strong>Hébergeur :</strong> Vercel Inc.</li>\n      <li><strong>Adresse :</strong> 440 N Barranca Ave #4133, Covina, CA 91723, USA</li>\n      <li><strong>Site :</strong> vercel.com</li>',
     '<li><strong>Hébergeur :</strong> OVH SAS, RCS Lille Métropole 424 761 419</li>\n      <li><strong>Adresse :</strong> 2 rue Kellermann, 59100 Roubaix, France</li>\n      <li><strong>Serveurs :</strong> Gravelines, France</li>\n      <li><strong>Site :</strong> ovhcloud.com</li>'],
  ],
  'politique-de-confidentialite.html': [
    ["<li><strong>Vercel</strong> (hébergement), États-Unis, couvert par les clauses contractuelles types de l'UE</li>",
     '<li><strong>OVH SAS</strong> (hébergement), France, serveurs à Gravelines</li>'],
  ],
  'nav.js': [
    ["'.n-sig{display:block;width:36px;height:36px}'", "'.n-sig{display:block;width:auto;height:32px}'"],
    ['.n-sig{width:40px;height:40px}', '.n-sig{width:auto;height:36px}'],
    ['/marque/guidhote-icone-blanc.svg" alt="Guidhôte" width="36" height="36"', '/marque/guidhote-logo-blanc.svg" alt="Guidhôte" width="123" height="32"'],
    ['/marque/guidhote-icone-clair.svg" alt="" width="36" height="36"', '/marque/guidhote-logo-clair.svg" alt="" width="123" height="32"'],
  ],
}

// JSON-LD dans le HTML : l'objet décide (Person : la personne reste, le reste : la marque)
function jsonLd(texte) {
  return texte.replace(/(<script[^>]*application\/ld\+json[^>]*>)([\s\S]*?)(<\/script>)/g, (tout, a, corps, z) => {
    let data
    try { data = JSON.parse(corps) } catch { return tout }
    const decisions = []
    const parcours = (v, type) => {
      if (Array.isArray(v)) { v.forEach((x) => parcours(x, type)); return }
      if (v && typeof v === 'object') {
        const t = [].concat(v['@type'] || type || []).join(',')
        for (const [k, x] of Object.entries(v)) {
          if (k === 'name' && x === J) decisions.push(!/Person/.test(t))
          else parcours(x, k === 'author' || k === 'founder' || k === 'creator' ? 'Person?' : undefined)
        }
      }
    }
    parcours(data)
    if (!decisions.some(Boolean)) return tout
    let i = 0
    const nouveau = corps.replace(/("name"\s*:\s*")Jason Marinho(")/g, (m, p, s) => (decisions[i++] ? `${p}${NOM}${s}` : m))
    return a + nouveau + z
  })
}

// ── Application ───────────────────────────────────────────────────────────
let changes = 0
const restants = new Map()
for (const f of fichiers()) {
  const p = path.join(ROOT, f)
  const avant = fs.readFileSync(p, 'utf8')
  // Lignes marquées « ancien-domaine » : elles citent jasonmarinho.com exprès
  // (liens des anciens e-mails, visites venues de l'ancienne adresse) : intouchables.
  const gardees = []
  let t = avant.replace(/^.*ancien-domaine.*$/gm, (l) => `\u0000${gardees.push(l) - 1}\u0000`)
  for (const [re, rep] of ADRESSES) t = t.replace(re, rep)
  if (/\.html?$/.test(f)) t = jsonLd(t)
  for (const [re, rep] of MARQUE) t = t.replace(re, rep)
  if (TOUT_MARQUE.includes(f)) t = t.replace(/Jason Marinho/g, NOM)
  for (const [a, b] of SPECIAUX[f] || []) {
    if (t.includes(a)) t = t.split(a).join(b)
    else if (!t.includes(b)) console.log(`::warning::Retouche introuvable dans ${f} : ${a.slice(0, 60)}`)
  }
  t = t.replace(/\u0000(\d+)\u0000/g, (_, i) => gardees[+i])
  if (t !== avant) { fs.writeFileSync(p, t); changes++ }
  if (RAPPORT) {
    for (const m of t.matchAll(/.{0,50}Jason Marinho.{0,40}/g)) {
      const k = m[0].replace(/\d+/g, 'N').trim()
      restants.set(k, (restants.get(k) || 0) + 1)
    }
  }
}

// Images de marque
const SRC = path.join(ROOT, 'deploy/guidhote/marque/fichiers')
let images = 0
const copie = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const s = path.join(dir, e.name)
    if (e.isDirectory()) { copie(s); continue }
    const d = path.join(ROOT, path.relative(SRC, s))
    fs.mkdirSync(path.dirname(d), { recursive: true })
    fs.copyFileSync(s, d); images++
  }
}
if (fs.existsSync(SRC)) copie(SRC)

console.log(`Changement de nom : ${changes} fichiers modifiés, ${images} images de marque.`)
if (RAPPORT) {
  const tri = [...restants].sort((a, b) => b[1] - a[1])
  console.log(`« Jason Marinho » restant : ${tri.reduce((s, [, n]) => s + n, 0)} fois, ${tri.length} formes.`)
  for (const [k, n] of tri.slice(0, 80)) console.log(String(n).padStart(5), k)
}
