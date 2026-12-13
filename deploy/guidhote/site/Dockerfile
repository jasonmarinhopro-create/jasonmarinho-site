# Image du site statique Guidhôte (pages + fonctions api/), construite par
# GitHub Actions après scripts/build-site.sh. Contexte : dossier préparé
# par deploy/guidhote/preparer-site.sh (public/, api/, scripts/, vercel.json).
FROM node:22-alpine
ENV NODE_ENV=production PORT=8080 SITE_ROOT=/site/public API_ROOT=/site
WORKDIR /site
COPY serveur/package.json serveur/package-lock.json ./serveur/
RUN cd serveur && npm ci --omit=dev --no-audit --no-fund && npm cache clean --force
ENV NODE_PATH=/site/serveur/node_modules
COPY . .
RUN rm -rf serveur/node_modules.tmp && chown -R node:node /site
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/__sante >/dev/null || exit 1
CMD ["node", "serveur/server.cjs"]
