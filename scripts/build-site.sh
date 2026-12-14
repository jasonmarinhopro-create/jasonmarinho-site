#!/usr/bin/env bash
# Build du site statique sur Vercel (vercel.json → buildCommand).
# Vercel refuse un buildCommand de plus de 256 caractères (12/10/2026) :
# les étapes vivent ici. Ajouter une étape = une ligne.
set -e
node scripts/sync-counts.mjs
node scripts/build-photographers.mjs
node scripts/build-cleaners.mjs
node scripts/build-depannage.mjs
node scripts/build-exemples-fiches.mjs
# Inscription des pros : places Fondateur restantes écrites dans le HTML (06/12/2026)
node scripts/build-inscription-pros.mjs
node scripts/build-trouver-un-pro.mjs
node scripts/build-derniers-articles.mjs
# Bloc « À lire aussi » : relie chaque nouvel article depuis ses voisins (23/11/2026)
node scripts/inject-a-lire-aussi.mjs
# Données Course des formations, tirées du contenu de l'app (24/11/2026)
node scripts/inject-course-formations.mjs
# Liens entre formations et blog (24/11/2026)
node scripts/inject-formations-blog.mjs
# Liens vers les pages services peu reliées (24/11/2026)
node scripts/inject-liens-services.mjs
node scripts/build-accueil-annuaire.mjs
node scripts/inject-photos-villes.mjs
# Pros pas encore inscrits, en lignes sur les pages de ville (14/12/2026, docs/claude/fiches-non-revendiquees.md)
node scripts/inject-pros-non-revendiques.mjs
node scripts/inject-blog-covers.mjs
# Images de partage dans le style de l'accueil (img/partage, 24/11/2026)
node scripts/inject-images-partage.mjs
node scripts/inject-font-loading.mjs
node scripts/build-phosphor-subset.mjs
# Pied de page écrit dans chaque page (liens lisibles sans JavaScript, 09/11/2026)
node scripts/build-footer.mjs --inject
node scripts/minify-assets.mjs
