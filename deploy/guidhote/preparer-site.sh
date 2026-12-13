#!/usr/bin/env bash
# Prépare le dossier de construction de l'image du site (appelé par le
# workflow « Mise en ligne », après scripts/build-site.sh).
#   $1 : dossier de sortie (vide)
# Ne copie que ce qui est public : jamais jason-app/, docs/, data/, .github/,
# ni les fichiers de configuration du dépôt.
set -euo pipefail
OUT="${1:?dossier de sortie}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
mkdir -p "$OUT/public" "$OUT/serveur"

tar -C "$ROOT" -cf - \
  --exclude='./.git' --exclude='./.claude' --exclude='./.vercel' --exclude='./.github' --exclude='./jason-app' --exclude='./docs' \
  --exclude='./data' --exclude='./deploy' --exclude='./scripts' --exclude='./api' \
  --exclude='node_modules' --exclude='./_drafts' --exclude='./tmp-social' \
  --exclude='./CLAUDE.md' --exclude='./package.json' --exclude='./package-lock.json' \
  --exclude='./vercel.json' --exclude='./.gitignore' --exclude='./.vercelignore' \
  --exclude='*.md' --exclude='./mk3-*.png' . | tar -C "$OUT/public" -xf -

# Code des fonctions api/ (exécuté par le serveur, jamais servi tel quel)
cp -a "$ROOT/api" "$OUT/api"
mkdir -p "$OUT/scripts"
cp -a "$ROOT/scripts/api-pro" "$ROOT/scripts/lib" "$OUT/scripts/"
[ -d "$ROOT/scripts/api-analyse" ] && cp -a "$ROOT/scripts/api-analyse" "$OUT/scripts/"
cp "$ROOT/analyse-annonce-regles.js" "$OUT/"
cp "$ROOT/vercel.json" "$OUT/"
cp "$ROOT/deploy/guidhote/site/server.cjs" "$ROOT/deploy/guidhote/site/package.json" "$ROOT/deploy/guidhote/site/package-lock.json" "$OUT/serveur/"
cp "$ROOT/deploy/guidhote/site/Dockerfile" "$OUT/Dockerfile"
# Pages compressées à l'avance (Brotli)
node "$ROOT/deploy/guidhote/site/precompresser.mjs" "$OUT/public"
[ -f "$ROOT/deploy/guidhote/site/pays.mmdb" ] && cp "$ROOT/deploy/guidhote/site/pays.mmdb" "$OUT/serveur/"

# Statistiques Vercel : sans objet hors de Vercel (le script appellerait
# /_vercel/insights, absent ici)
find "$OUT/public" -name '*.html' -print0 | xargs -0 sed -i -E \
  -e 's#<script defer src="https://va\.vercel-scripts\.com/v1/script\.js"></script>##g' \
  -e 's#<script defer src="https://va\.vercel-scripts\.com/v1/speed-insights/script\.js"></script>##g'

echo "[preparer-site] $(find "$OUT/public" -name '*.html' | wc -l) pages, $(du -sh "$OUT" | cut -f1)"
