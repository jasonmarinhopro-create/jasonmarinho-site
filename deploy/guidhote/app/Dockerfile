# syntax=docker/dockerfile:1.7
# Image de l'app Guidhôte (Next.js 14, sortie « standalone »), construite par
# GitHub Actions. Contexte : racine du dépôt.
# Les NEXT_PUBLIC_* sont figées au build (arguments) ; les autres secrets ne
# sont lus qu'au démarrage, depuis le fichier .env du serveur.

FROM node:22-alpine AS deps
WORKDIR /repo/jason-app
COPY jason-app/package.json jason-app/package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM node:22-alpine AS build
WORKDIR /repo
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY
ARG NEXT_PUBLIC_APP_URL
ARG NEXT_PUBLIC_VAPID_PUBLIC_KEY
ENV NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL \
    NEXT_PUBLIC_SUPABASE_ANON_KEY=$NEXT_PUBLIC_SUPABASE_ANON_KEY \
    NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL \
    NEXT_PUBLIC_VAPID_PUBLIC_KEY=$NEXT_PUBLIC_VAPID_PUBLIC_KEY \
    NEXT_OUTPUT=standalone \
    NEXT_TELEMETRY_DISABLED=1
COPY scripts/sync-counts.mjs ./scripts/sync-counts.mjs
COPY deploy/guidhote/app/charger-env.mjs /charger-env.mjs
COPY jason-app ./jason-app
COPY --from=deps /repo/jason-app/node_modules ./jason-app/node_modules
WORKDIR /repo/jason-app
# next/font télécharge les polices chez Google pendant la construction ; Google
# renvoie parfois une réponse inattendue aux machines de GitHub : jusqu'à 4 essais.
# Secrets serveur éventuellement lus pendant la construction : montés le temps
# de la commande, jamais gardés dans l'image.
RUN --mount=type=secret,id=buildenv,required=false \
    sh -c 'eval "$(node /charger-env.mjs /run/secrets/buildenv)"; \
           node ../scripts/sync-counts.mjs && node scripts/fetch-jwks.mjs && \
           for essai in 1 2 3 4; do npx next build && exit 0; echo "Construction ratée (essai $essai), souvent Google Fonts : nouvel essai dans 20 s"; sleep 20; done; exit 1'

FROM node:22-alpine AS run
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY --from=build --chown=node:node /repo/jason-app/.next/standalone ./
COPY --from=build --chown=node:node /repo/jason-app/.next/static ./.next/static
COPY --from=build --chown=node:node /repo/jason-app/public ./public
# Aide (lue sur le disque à chaque demande : lib/help/loader.ts)
COPY --from=build --chown=node:node /repo/jason-app/content ./content
# Optimisation des images (next/image) : fait par Vercel avant, par sharp ici
RUN npm install --no-save --no-audit --no-fund --omit=dev sharp@0.33.5 && npm cache clean --force
# Cache des pages (ISR) : sur un volume pour survivre aux redémarrages
RUN mkdir -p .next/cache && chown -R node:node .next/cache
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/public/sante >/dev/null 2>&1 || wget -qO- http://127.0.0.1:3000/auth/login >/dev/null || exit 1
CMD ["node", "server.js"]
