// Listes officielles des organismes autorisés à la formation hygiène alimentaire
// en restauration commerciale, région par région (14/12/2026). Depuis le décret
// n° 2025-922 du 6 septembre 2025, chaque préfet de région autorise les organismes
// et la DRAAF publie la liste au moins deux fois par an. Ce script retrouve la
// dernière liste sur le site de chaque DRAAF, la télécharge et en extrait le texte
// dans data/centres-formation/draaf/. Lancé par le workflow « Centres de formation »
// (l'environnement de Claude ne joint pas ces sites). Journal : nombres seulement.
//   node scripts/centres-draaf.mjs [slug-region,...]
//   node scripts/centres-draaf.mjs --a-blanc
import { writeFileSync, mkdirSync, readFileSync, existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT = path.join(ROOT, 'data/centres-formation/draaf')
// Textes lus : hors du dépôt (public), seulement pour le rapprochement du même passage
export const TEXTES = '/tmp/centres-textes'
const args = process.argv.slice(2)
const aBlanc = args.includes('--a-blanc')
const choix = (args.find(a => !a.startsWith('--')) || '').split(',').filter(Boolean)

// Pages de départ et recueils des actes administratifs (préfecture de région) quand
// la DRAAF ne met pas la liste en lien direct. Recueil : seules les pages de
// l'arrêté « organismes de formation autorisés … hygiène alimentaire » sont gardées.
export const EXTRA = {
  'auvergne-rhone-alpes': { pages: ['https://draaf.auvergne-rhone-alpes.agriculture.gouv.fr/hygiene-alimentaire-en-restauration-commerciale-r336.html', 'https://draaf.auvergne-rhone-alpes.agriculture.gouv.fr/Hygiene-alimentaire-en'] },
  'nouvelle-aquitaine': { recueils: ['https://www.prefectures-regions.gouv.fr/nouvelle-aquitaine/irecontenu/telechargement/139247/1015354/file/recueil-r75-2026-210-recueil-des-actes-administratifs.pdf'] },
  'provence-alpes-cote-d-azur': { recueils: ['https://www.prefectures-regions.gouv.fr/provence-alpes-cote-dazur/irecontenu/telechargement/142260/1034204/file/Recueil-r93-2026-179_4 novembre 2026.pdf', 'https://www.prefectures-regions.gouv.fr/provence-alpes-cote-dazur/irecontenu/telechargement/139850/1018998/file/recueil-r93-2026-109_29 juillet 2026.pdf'] },
  'bourgogne-franche-comte': { recueils: ['https://www.prefectures-regions.gouv.fr/bourgogne-franche-comte/irecontenu/telechargement/142156/1033508/file/recueil-bfc-2026-171-recueil-des-actes-administratifs.pdf', 'https://www.prefectures-regions.gouv.fr/bourgogne-franche-comte/irecontenu/telechargement/141665/1030186/file/recueil-bfc-2026-162-recueil-des-actes-administratifs.pdf', 'https://www.prefectures-regions.gouv.fr/bourgogne-franche-comte/irecontenu/telechargement/135308/990465/file/recueil-bfc-2026-022-recueil-des-actes-administratifs.pdf'] },
  'hauts-de-france': { recueils: ['https://www.prefectures-regions.gouv.fr/hauts-de-france/irecontenu/telechargement/141315/1027944/file/Recueil n°388 du 28 septembre 2026.pdf', 'https://www.prefectures-regions.gouv.fr/irecontenu/telechargement/137854/1006710/file/Recueil n°200 du 20 mai 2026 .pdf'] },
}

export const REGIONS = {
  'auvergne-rhone-alpes': 'draaf.auvergne-rhone-alpes.agriculture.gouv.fr',
  'provence-alpes-cote-d-azur': 'draaf.paca.agriculture.gouv.fr',
  'nouvelle-aquitaine': 'draaf.nouvelle-aquitaine.agriculture.gouv.fr',
  'grand-est': 'draaf.grand-est.agriculture.gouv.fr',
  'bretagne': 'draaf.bretagne.agriculture.gouv.fr',
  'occitanie': 'draaf.occitanie.agriculture.gouv.fr',
  'pays-de-la-loire': 'draaf.pays-de-la-loire.agriculture.gouv.fr',
  'normandie': 'draaf.normandie.agriculture.gouv.fr',
  'hauts-de-france': 'draaf.hauts-de-france.agriculture.gouv.fr',
  'ile-de-france': 'driaaf.ile-de-france.agriculture.gouv.fr',
  'corse': 'draaf.corse.agriculture.gouv.fr',
  'bourgogne-franche-comte': 'draaf.bourgogne-franche-comte.agriculture.gouv.fr',
  'centre-val-de-loire': 'draaf.centre-val-de-loire.agriculture.gouv.fr',
}

const pause = ms => new Promise(r => setTimeout(r, ms))
async function fetchRetry(url, binaire = false) {
  const r = await fetchUne(encodeURI(decodeURI(url)), binaire)
  // Recueils des préfectures : la même pièce répond parfois avec ou sans le nom de la région dans l'adresse
  if (r.status === 404 && /prefectures-regions\.gouv\.fr/.test(url)) {
    const alt = /\.gouv\.fr\/[a-z-]+\/irecontenu/.test(url) ? url.replace(/\.gouv\.fr\/[a-z-]+\/irecontenu/, '.gouv.fr/irecontenu') : null
    if (alt) { const r2 = await fetchUne(encodeURI(decodeURI(alt)), binaire); if (r2.status === 200) return r2 }
  }
  return r
}
async function fetchUne(url, binaire) {
  for (let essai = 1; essai <= 4; essai++) {
    await pause(500)
    try {
      const r = await fetch(url, { cache: 'no-store', headers: { 'user-agent': 'Mozilla/5.0 (compatible; releve-formations)' }, redirect: 'follow' })
      if (r.status >= 500 && essai < 4) { await pause(1500 * essai); continue }
      return { status: r.status, url: r.url, body: binaire ? Buffer.from(await r.arrayBuffer()) : await r.text() }
    } catch (e) {
      if (essai === 4) return { status: 0, url, body: null, erreur: String(e).slice(0, 160) }
      await pause(1500 * essai)
    }
  }
}

const decode = s => s.replace(/&amp;/g, '&').replace(/&#0?39;|&rsquo;|&#8217;/g, '’').replace(/&eacute;/g, 'é').replace(/&egrave;/g, 'è').replace(/&agrave;/g, 'à').replace(/&nbsp;/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
function liens(html, base) {
  const out = []
  for (const m of html.matchAll(/<a\b[^>]*href="([^"#]+)"[^>]*>([\s\S]*?)<\/a>/gi)) {
    try { out.push({ url: new URL(decode(m[1]), base).href, texte: decode(m[2]) }) } catch { /* lien invalide */ }
  }
  return out
}
const SUJET = /hygi[eè]ne|restauration commerciale|organismes de formation autoris/i
const DOC = /\.(pdf|xlsx?|ods|odt|docx?)(\?|$)/i
const LISTE = /liste|arr[eê]t|autoris|organismes|dispensateur|_of_|of_|habilit/i

// OCR de tableaux : chaque réglage lit des lignes différentes, on les garde tous
// (le rapprochement par SIRET élimine doublons et erreurs). Page en paysage :
// essais tournés à 90° et 270° si presque aucun « code postal + ville » n'est lu.
const cps = t => (t.match(/\b\d{5}\s+[A-ZÉÈÊ][A-Za-zÀ-ÿ'’ -]{2,}/g) || []).length
function meilleurOcr(imgs) {
  const lire = (liste, psm) => liste.map(pg => execFileSync('tesseract', [pg, '-', '-l', 'fra', '--psm', psm], { maxBuffer: 64e6 }).toString()).join('\n\f\n')
  const variantes = ['6', '4', '11'].map(psm => lire(imgs, psm))
  if (Math.max(...variantes.map(cps)) < 5) {
    for (const angle of [90, 270]) {
      const tournees = imgs.map(pg => { const o = pg.replace(/\.png$/, `-r${angle}.png`); execFileSync('python3', ['-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).rotate(int(sys.argv[3]),expand=True).save(sys.argv[2])', pg, o, String(angle)]); return o })
      variantes.push(lire(tournees, '6'))
    }
  }
  return variantes.filter(v => cps(v) > 0).join('\n\f\n') || variantes[0]
}

async function region(slug, host) {
  const base = `https://${host}/`
  const res = { region: slug, site: base, pages: [], documents: [], erreurs: [] }
  // 1. Pages du site qui parlent de la formation (moteur de recherche SPIP)
  const candidates = new Map((EXTRA[slug]?.pages ?? []).map(u => [u, 'Hygiène alimentaire en restauration commerciale']))
  for (const q of ['hygiène alimentaire restauration commerciale', 'formation hygiène alimentaire', 'restauration commerciale']) {
    const r = await fetchRetry(`${base}spip.php?page=recherche&recherche=${encodeURIComponent(q)}`)
    if (r.status !== 200 || !r.body) { res.erreurs.push(`recherche ${r.status}`); continue }
    for (const l of liens(r.body, base)) if (l.url.startsWith(base) && SUJET.test(l.texte) && !DOC.test(l.url) && !/recherche=/.test(l.url)) candidates.set(l.url, l.texte)
  }
  // 2. Documents liés depuis ces pages (et une page plus loin si elle parle du sujet)
  const vus = new Set()
  const file = [...candidates.entries()].slice(0, 8)
  while (file.length && vus.size < 14) {
    const [u, titre] = file.shift()
    if (vus.has(u)) continue
    vus.add(u)
    const r = await fetchRetry(u)
    if (r.status !== 200 || !r.body) { res.erreurs.push(`page ${r.status}`); continue }
    const date = (r.body.match(/(?:mis[e]? à jour|publi[ée]+|modifi[ée]+)[^0-9]{0,40}(\d{1,2}[\/ .-](?:\d{1,2}|[a-zéû]+)[\/ .-]\d{4})/i) || [])[1] || null
    res.pages.push({ url: u, titre, date })
    for (const l of liens(r.body, u)) {
      if ((DOC.test(l.url) || /\/IMG\/|liste des organismes/i.test(`${l.url} ${l.texte}`)) && SUJET.test(titre + ' ' + r.body.slice(0, 4000)) && !res.documents.some(d => d.url === l.url)) res.documents.push({ url: l.url, texte: l.texte, page: u })
      else if (l.url.startsWith(base) && SUJET.test(l.texte) && !DOC.test(l.url) && !vus.has(l.url) && file.length < 10) file.push([l.url, l.texte])
    }
  }
  for (const u of EXTRA[slug]?.recueils ?? []) res.documents.unshift({ url: u, texte: `Recueil des actes administratifs : ${decodeURIComponent(u.split('/').pop())}`, page: null, recueil: true })
  // 3. Téléchargement et texte des documents (les plus récents d'abord, 8 au plus)
  // Priorité : listes et arrêtés de publication récents ; formulaires, guides et textes généraux en dernier
  const annee = d => Math.max(0, ...((`${d.url} ${d.texte}`).match(/20\d\d/g) || []).map(Number))
  const score = d => { const t = `${d.url} ${d.texte}`; return annee(d) + (LISTE.test(t) ? 3 : 0) + (/publication|liste des (of|organismes)/i.test(t) ? 3 : 0) - (/demande|mod[eè]le|engagement|guide|dipl[oô]me|cahier|bilan|attestation|gaspillage|gbph/i.test(t) ? 10 : 0) }
  res.documents.sort((a, b) => (b.recueil ? 1 : 0) - (a.recueil ? 1 : 0) || score(b) - score(a))
  for (const d of res.documents.slice(0, 10)) {
    const r = await fetchRetry(d.url, true)
    if (r.status !== 200 || !r.body) { d.statut = r.status; continue }
    d.sha256 = createHash('sha256').update(r.body).digest('hex')
    d.octets = r.body.length
    d.debut_octets = r.body.subarray(0, 8).toString('latin1').replace(/[^\x20-\x7e]/g, '.')
    const nom = decodeURIComponent(new URL(d.url).pathname.split('/').pop()).replace(/[^a-zA-Z0-9._-]+/g, '_').slice(0, 90)
    const brut = path.join('/tmp', `${slug}-${nom}`)
    writeFileSync(brut, r.body)
    try {
      let texte = ''
      if (/\.pdf$/i.test(nom)) {
        texte = execFileSync('pdftotext', ['-layout', brut, '-'], { maxBuffer: 64e6 }).toString()
        // PDF scanné (image seule) : reconnaissance de caractères, 25 pages au plus
        if (d.recueil && texte.replace(/\s/g, '').length < 2000) {
          // Recueil entièrement scanné : sommaire lu par OCR (8 premières pages), puis pages de l'arrêté
          execFileSync('pdftoppm', ['-r', '200', '-l', '8', '-png', brut, `${brut}-s`])
          const som = execFileSync('bash', ['-c', `ls ${brut}-s*.png 2>/dev/null | sort`]).toString().trim().split('\n').filter(Boolean)
          const lignesSom = som.map(pg => execFileSync('tesseract', [pg, '-', '-l', 'fra', '--psm', '6'], { maxBuffer: 64e6 }).toString()).join('\n').split('\n')
          let cible = -1
          for (let i = 0; i < lignesSom.length && cible < 0; i++) {
            if (!/hygi[eè]ne alimentaire/i.test(lignesSom[i])) continue
            const m = lignesSom.slice(i, i + 5).join(' ').match(/Page\s*(\d{1,4})/i)
            if (m) cible = Number(m[1])
          }
          d.page_recueil = cible > 0 ? cible : null
          texte = ''
          if (cible > 0) {
            execFileSync('pdftoppm', ['-r', '300', '-f', String(cible), '-l', String(cible + 8), '-png', brut, `${brut}-r`])
            const imgs = execFileSync('bash', ['-c', `ls ${brut}-r*.png 2>/dev/null | sort`]).toString().trim().split('\n').filter(Boolean)
            texte = meilleurOcr(imgs)
            d.ocr = imgs.length
          }
        } else if (d.recueil) {
          // Recueil : on suit le sommaire (« … hygiène alimentaire … Page N »), sinon on cherche la page de l'arrêté
          const pages = texte.split('\f')
          let debut = -1
          const som = pages.slice(0, 20).join('\n').split('\n')
          for (let i = 0; i < som.length && debut < 0; i++) {
            if (!/hygi[eè]ne alimentaire/i.test(som[i])) continue
            const m = som.slice(i, i + 5).join(' ').match(/Page\s*(\d{1,4})/i)
            if (m && Number(m[1]) > 1 && Number(m[1]) <= pages.length) debut = Number(m[1]) - 1
          }
          if (debut < 0) debut = pages.findIndex((pg, i) => i > 3 && /hygi[eè]ne alimentaire/i.test(pg) && /organismes|\bOF\b/i.test(pg) && /Article/i.test(pg))
          d.page_recueil = debut < 0 ? null : debut + 1
          texte = debut < 0 ? '' : pages.slice(debut, debut + 9).join('\f')
          d.pages_gardees = debut < 0 ? 0 : Math.min(9, pages.length - debut)
          // Annexe scannée dans le recueil : reconnaissance de caractères sur ces pages seulement
          if (debut >= 0 && cps(texte) < 5) {
            execFileSync('pdftoppm', ['-r', '300', '-f', String(debut + 1), '-l', String(debut + 9), '-png', brut, `${brut}-r`])
            const imgs = execFileSync('bash', ['-c', `ls ${brut}-r*.png 2>/dev/null | sort`]).toString().trim().split('\n').filter(Boolean)
            texte = meilleurOcr(imgs)
            d.ocr = imgs.length
          }
        }
        if (!d.recueil && (texte.replace(/\s/g, '').length < 200 || (cps(texte) < 3 && /liste|arr[eê]t|publication/i.test(`${d.url} ${d.texte}`) && !/decret|instruction|cahier|guide|demande|mod[eè]le|engagement|12_?fev/i.test(d.url)))) {
          execFileSync('pdftoppm', ['-r', '300', '-l', '25', '-png', brut, `${brut}-p`])
          const pages = execFileSync('bash', ['-c', `ls ${brut}-p*.png | sort`]).toString().trim().split('\n').filter(Boolean)
          texte = `${texte}\n\f\n${meilleurOcr(pages)}`
          d.ocr = pages.length
        }
      }
      else if (/\.(xlsx?|ods)$/i.test(nom)) texte = execFileSync('python3', ['-c', 'import sys,pandas as p\nfor n,f in p.read_excel(sys.argv[1],sheet_name=None).items():\n print("## "+str(n));print(f.to_csv(sep="|",index=False))', brut], { maxBuffer: 64e6 }).toString()
      else if (/\.(docx?|odt)$/i.test(nom)) { execFileSync('libreoffice', ['--headless', '--convert-to', 'txt:Text', '--outdir', '/tmp', brut]); texte = readFileSync(brut.replace(/\.[^.]+$/, '.txt'), 'utf8') }
      // Pas d'e-mail ni de téléphone dans ce qui est gardé
      texte = texte.replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[e-mail]').replace(/(?:\+33\s?|\b0)[1-9](?:[\s.-]?\d{2}){4}\b/g, '[tél]')
      // En-tête de l'arrêté (numéro, date, objet) pour vérifier qu'on lit la liste la plus récente
      d.entete = texte.split('\n').map(l => l.trim()).filter(l => l.length > 6 && /arr[eê]t|publication|liste|organismes|hygi[eè]ne|fait [àa]|\b20\d\d\b/i.test(l)).slice(0, 12).map(l => l.slice(0, 160))
      d.fichier = `${slug}/${nom}.txt`
      d.lignes = texte.split('\n').length
      mkdirSync(path.join(TEXTES, slug), { recursive: true })
      writeFileSync(path.join(TEXTES, d.fichier), texte)
    } catch (e) { d.extraction = String(e).slice(0, 120) }
  }
  return res
}

const cibles = Object.entries(REGIONS).filter(([s]) => !choix.length || choix.includes(s))
if (aBlanc) { console.log(`À blanc : ${cibles.length} région(s), rien de lu`); process.exit(0) }
mkdirSync(OUT, { recursive: true })
const indexF = path.join(OUT, 'index.json')
const ancien = existsSync(indexF) ? JSON.parse(readFileSync(indexF, 'utf8')) : { regions: {} }
const index = { releve: new Date().toISOString().slice(0, 10), regions: { ...ancien.regions } }
let docs = 0, changes = 0
for (const [slug, host] of cibles) {
  const r = await region(slug, host)
  const avant = new Set((ancien.regions[slug]?.documents ?? []).map(d => d.sha256).filter(Boolean))
  r.nouveaux = r.documents.filter(d => d.sha256 && !avant.has(d.sha256)).length
  // Jamais d'état vide publié sur erreur : on garde l'ancien relevé de la région
  if (!r.documents.length && ancien.regions[slug]?.documents?.length) { ancien.regions[slug].derniere_erreur = r.erreurs; continue }
  index.regions[slug] = r
  docs += r.documents.filter(d => d.fichier).length
  changes += r.nouveaux
  console.log(`${slug} : ${r.pages.length} page(s), ${r.documents.length} document(s), ${r.nouveaux} nouveau(x), ${r.erreurs.length} erreur(s)`)
}
if (!docs && !Object.keys(ancien.regions).length) { console.error('Aucun document lu, rien d\'écrit'); process.exit(1) }
writeFileSync(indexF, JSON.stringify(index, null, 2) + '\n')
console.log(`Total : ${docs} document(s) lus, ${changes} nouveau(x) ou modifié(s)`)
