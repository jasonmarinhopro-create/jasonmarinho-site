#!/usr/bin/env node
// Injecte WebPage + BreadcrumbList (+ Service pour les outils) dans les pages
// qui n'ont pas encore de JSON-LD. Rerunnable : skip si déjà présent.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');

const MARKER_START = '<!-- JSONLD-AUTO:START -->';
const MARKER_END   = '<!-- JSONLD-AUTO:END -->';

// path relatif → { name, url, crumbs: [{name,item}], serviceType? }
const PAGES = {
  'blog/index.html': {
    type: 'Blog',
    name: 'Blog LCD : Jason Marinho',
    url: 'https://guidhote.fr/blog',
    description: 'Articles, conseils et ressources gratuites sur la location courte durée.',
    crumbs: [
      { name: 'Accueil', item: 'https://guidhote.fr/' },
      { name: 'Blog',    item: 'https://guidhote.fr/blog' },
    ],
  },
  'services/formations/index.html': {
    type: 'CollectionPage',
    name: 'Formations LCD : Jason Marinho',
    url: 'https://guidhote.fr/services/formations',
    description: '22 formations pratiques pour hôtes Airbnb et conciergeries en location courte durée.',
    crumbs: [
      { name: 'Accueil',     item: 'https://guidhote.fr/' },
      { name: 'Services',    item: 'https://guidhote.fr/services' },
      { name: 'Formations',  item: 'https://guidhote.fr/services/formations' },
    ],
  },
  'services/calendrier/index.html': {
    type: 'Service',
    name: 'Calendrier & check-list par séjour',
    url: 'https://guidhote.fr/services/calendrier',
    description: 'Calendrier pour hôtes LCD avec check-list par séjour et synchronisation iCal.',
    serviceType: 'Outil LCD gratuit',
    crumbs: [
      { name: 'Accueil',    item: 'https://guidhote.fr/' },
      { name: 'Services',   item: 'https://guidhote.fr/services' },
      { name: 'Calendrier', item: 'https://guidhote.fr/services/calendrier' },
    ],
  },
  'services/revenus/index.html': {
    type: 'Service',
    name: 'Suivi des revenus & paiements',
    url: 'https://guidhote.fr/services/revenus',
    description: 'Journal centralisé des revenus LCD : virements, espèces, chèques et paiements en ligne.',
    serviceType: 'Outil LCD gratuit',
    crumbs: [
      { name: 'Accueil',  item: 'https://guidhote.fr/' },
      { name: 'Services', item: 'https://guidhote.fr/services' },
      { name: 'Revenus',  item: 'https://guidhote.fr/services/revenus' },
    ],
  },
  'services/securite/index.html': {
    type: 'Service',
    name: 'Vérification voyageurs',
    url: 'https://guidhote.fr/services/securite',
    description: 'Base communautaire pour vérifier les voyageurs avant d\'accepter une réservation LCD.',
    serviceType: 'Outil LCD gratuit',
    crumbs: [
      { name: 'Accueil',    item: 'https://guidhote.fr/' },
      { name: 'Services',   item: 'https://guidhote.fr/services' },
      { name: 'Vérification voyageurs', item: 'https://guidhote.fr/services/securite' },
    ],
  },
  'services/actualites/index.html': {
    type: 'WebPage',
    name: 'Actualités LCD : Jason Marinho',
    url: 'https://guidhote.fr/services/actualites',
    description: 'Actualités de la location courte durée : loi Le Meur, fiscalité 2026, plateformes OTA.',
    crumbs: [
      { name: 'Accueil',    item: 'https://guidhote.fr/' },
      { name: 'Services',   item: 'https://guidhote.fr/services' },
      { name: 'Actualités', item: 'https://guidhote.fr/services/actualites' },
    ],
  },
  'services/guides-lcd/index.html': {
    type: 'WebPage',
    name: 'Guides LCD : Jason Marinho',
    url: 'https://guidhote.fr/services/guides-lcd',
    description: 'Guides LCD complets par profil d\'hôte : gîtes, chambres d\'hôtes, conciergeries, réservation directe.',
    crumbs: [
      { name: 'Accueil',    item: 'https://guidhote.fr/' },
      { name: 'Services',   item: 'https://guidhote.fr/services' },
      { name: 'Guides LCD', item: 'https://guidhote.fr/services/guides-lcd' },
    ],
  },
  'services/communaute/index.html': {
    type: 'WebPage',
    name: 'Communauté LCD : Jason Marinho',
    url: 'https://guidhote.fr/services/communaute',
    description: 'Groupes Facebook d\'hôtes LCD : entraide, visibilité locale, bonnes pratiques.',
    crumbs: [
      { name: 'Accueil',    item: 'https://guidhote.fr/' },
      { name: 'Services',   item: 'https://guidhote.fr/services' },
      { name: 'Communauté', item: 'https://guidhote.fr/services/communaute' },
    ],
  },
  'services/partenaires/index.html': {
    type: 'WebPage',
    name: 'Partenaires LCD : Jason Marinho',
    url: 'https://guidhote.fr/services/partenaires',
    description: 'Partenaires LCD Jason Marinho : Driing (réservation directe), PMS, assurances et outils négociés.',
    crumbs: [
      { name: 'Accueil',     item: 'https://guidhote.fr/' },
      { name: 'Services',    item: 'https://guidhote.fr/services' },
      { name: 'Partenaires', item: 'https://guidhote.fr/services/partenaires' },
    ],
  },
  'pour-qui/membres-driing/index.html': {
    type: 'WebPage',
    name: 'Membres Driing : Jason Marinho',
    url: 'https://guidhote.fr/pour-qui/membres-driing',
    description: 'Avantages exclusifs pour les membres Driing : formations prioritaires, partenaires négociés, support direct.',
    crumbs: [
      { name: 'Accueil',       item: 'https://guidhote.fr/' },
      { name: 'Pour qui',      item: 'https://guidhote.fr/pour-qui' },
      { name: 'Membres Driing', item: 'https://guidhote.fr/pour-qui/membres-driing' },
    ],
  },
  'tarifs/index.html': {
    type: 'WebPage',
    name: 'Tarifs : Jason Marinho',
    url: 'https://guidhote.fr/tarifs',
    description: 'Tarifs des formations et accompagnements LCD proposés par Jason Marinho.',
    crumbs: [
      { name: 'Accueil', item: 'https://guidhote.fr/' },
      { name: 'Tarifs',  item: 'https://guidhote.fr/tarifs' },
    ],
  },
  'contact/index.html': {
    type: 'ContactPage',
    name: 'Contact : Jason Marinho',
    url: 'https://guidhote.fr/contact',
    description: 'Contacter Jason Marinho pour toute question sur la location courte durée, les formations ou les outils.',
    crumbs: [
      { name: 'Accueil', item: 'https://guidhote.fr/' },
      { name: 'Contact', item: 'https://guidhote.fr/contact' },
    ],
  },
};

function buildBlocks(cfg) {
  const main = {
    '@context': 'https://schema.org',
    '@type': cfg.type,
    name: cfg.name,
    url: cfg.url,
    description: cfg.description,
    inLanguage: 'fr-FR',
    isPartOf: { '@type': 'WebSite', name: 'Guidhôte', url: 'https://guidhote.fr' },
  };
  if (cfg.serviceType) {
    main.provider = { '@type': 'Person', name: 'Jason Marinho', url: 'https://guidhote.fr' };
    main.serviceType = cfg.serviceType;
    main.areaServed = 'France';
  }
  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: cfg.crumbs.map((c, i) => ({
      '@type': 'ListItem', position: i + 1, name: c.name, item: c.item,
    })),
  };
  return `${MARKER_START}\n<script type="application/ld+json">\n${JSON.stringify(main, null, 2)}\n</script>\n<script type="application/ld+json">\n${JSON.stringify(breadcrumb, null, 2)}\n</script>\n${MARKER_END}\n`;
}

function processFile(relPath, cfg) {
  const filePath = path.join(ROOT, relPath);
  if (!fs.existsSync(filePath)) { console.warn(`  ⚠  skip (missing): ${relPath}`); return; }
  let html = fs.readFileSync(filePath, 'utf8');

  // Rerunnable : supprime la section existante si elle vient de ce script
  const existingRe = new RegExp(
    MARKER_START.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&') +
    '[\\s\\S]*?' +
    MARKER_END.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&') +
    '\\n?'
  );
  html = html.replace(existingRe, '');

  const block = buildBlocks(cfg);
  // Insérer juste avant </head>
  const headEnd = html.indexOf('</head>');
  if (headEnd === -1) { console.warn(`  ⚠  no </head> in ${relPath}`); return; }
  html = html.slice(0, headEnd) + block + html.slice(headEnd);
  fs.writeFileSync(filePath, html);
  console.log(`  ✓ ${relPath}`);
}

console.log('Injection JSON-LD (WebPage + BreadcrumbList)…');
for (const [rel, cfg] of Object.entries(PAGES)) {
  processFile(rel, cfg);
}
console.log(`\n🎉 ${Object.keys(PAGES).length} pages traitées.`);
