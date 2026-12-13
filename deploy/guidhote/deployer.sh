#!/usr/bin/env bash
# Mise en ligne de Guidhôte sur le serveur (lancé par le workflow GitHub
# « Guidhôte : mise en ligne », jamais à la main).
#
#   deployer.sh <image_site|garder> <image_app|garder> <mode: essai|production>
#
# 1. Assemble .env : secrets/generes.env < secrets/importes.env < secrets/github.env
#    (le dernier gagne). Crée les secrets propres au serveur s'ils manquent.
# 2. Démarre les nouvelles images.
# 3. Attend qu'elles soient en bonne santé ; sinon remet les précédentes.
# 4. Installe le bloc Caddy du mode demandé et recharge Caddy.
# 5. Supprime les anciennes images (garde l'actuelle et la précédente).
set -euo pipefail
cd "$(dirname "$0")"
umask 077

SITE_NEW="${1:?image du site ou « garder »}"
APP_NEW="${2:?image de app ou « garder »}"
MODE="${3:?mode essai ou production}"
[ "$MODE" = essai ] || [ "$MODE" = production ] || { echo "Mode inconnu : $MODE"; exit 2; }

mkdir -p secrets
touch secrets/generes.env secrets/importes.env secrets/github.env versions.env

# ── 1. Secrets créés sur le serveur (jamais vus par personne) ─────────────
gen() { head -c 32 /dev/urandom | base64 | tr -d '/+=\n' | head -c 40; }
ajoute_si_absent() { grep -q "^$1=" secrets/generes.env || echo "$1='$2'" >> secrets/generes.env; }
ajoute_si_absent CRON_SECRET "$(gen)"
ajoute_si_absent META_WEBHOOK_VERIFY_TOKEN "$(gen)"
# Clé de chiffrement : exactement 32 octets en base64 (44 caractères). La
# première version (40 caractères, 30 octets) était refusée par l'app : remplacée.
cle_ok() { [ "$(printf '%s' "$1" | base64 -d 2>/dev/null | wc -c)" = 32 ]; }
cle_actuelle=$(sed -n "s/^SOCIAL_TOKENS_ENCRYPTION_KEY_SECOURS='\(.*\)'$/\1/p" secrets/generes.env)
if ! cle_ok "$cle_actuelle"; then
  sed -i '/^SOCIAL_TOKENS_ENCRYPTION_KEY_SECOURS=/d' secrets/generes.env
  echo "SOCIAL_TOKENS_ENCRYPTION_KEY_SECOURS='$(head -c 32 /dev/urandom | base64 | tr -d '\n')'" >> secrets/generes.env
fi

# Dernière valeur de chaque clé gagne ; lignes vides et commentaires ignorés
assemble_env() {
  cat secrets/generes.env secrets/importes.env secrets/github.env \
    | grep -E '^[A-Z0-9_]+=' \
    | awk -F= '{ k=$1; v[k]=$0; if (!(k in seen)) { seen[k]=1; order[++n]=k } } END { for (i=1;i<=n;i++) print v[order[i]] }'
}
assemble_env > .env.nouveau
# Clé de chiffrement des jetons Facebook : celle de Vercel si fournie, sinon la clé de secours
if ! grep -q '^SOCIAL_TOKENS_ENCRYPTION_KEY=' .env.nouveau; then
  sed -n "s/^SOCIAL_TOKENS_ENCRYPTION_KEY_SECOURS=/SOCIAL_TOKENS_ENCRYPTION_KEY=/p" secrets/generes.env >> .env.nouveau
fi
mv .env.nouveau .env
chmod 600 .env secrets/*.env

# ── 2. Images ──────────────────────────────────────────────────────────────
# shellcheck disable=SC1091
. ./versions.env 2>/dev/null || true
SITE_OLD="${GUIDHOTE_SITE_IMAGE:-}"
APP_OLD="${GUIDHOTE_APP_IMAGE:-}"
[ "$SITE_NEW" = garder ] && SITE_NEW="$SITE_OLD"
[ "$APP_NEW" = garder ] && APP_NEW="$APP_OLD"
[ -n "$SITE_NEW" ] && [ -n "$APP_NEW" ] || { echo "Première mise en ligne : il faut les deux images."; exit 2; }

# Clés VAPID (notifications) : créées une fois avec la librairie de l'app
if ! grep -q '^VAPID_PRIVATE_KEY=' secrets/generes.env; then
  docker pull -q "$APP_NEW" >/dev/null
  keys=$(docker run --rm --entrypoint node "$APP_NEW" -e "const k=require('web-push').generateVAPIDKeys();console.log(k.publicKey+' '+k.privateKey)")
  echo "VAPID_PUBLIC_KEY='${keys% *}'" >> secrets/generes.env
  echo "VAPID_PRIVATE_KEY='${keys#* }'" >> secrets/generes.env
  assemble_env > .env; chmod 600 .env
fi

export GUIDHOTE_SITE_IMAGE="$SITE_NEW" GUIDHOTE_APP_IMAGE="$APP_NEW"
docker compose pull -q
docker compose up -d --remove-orphans

# ── 3. Santé ───────────────────────────────────────────────────────────────
sante() { docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$1" 2>/dev/null || echo absent; }
ok=0
for i in $(seq 1 40); do
  s=$(sante guidhote-site); a=$(sante guidhote-app)
  if [ "$s" = healthy ] && [ "$a" = healthy ]; then ok=1; break; fi
  sleep 3
done
if [ "$ok" != 1 ]; then
  # Dépôt public : pas de journaux dans la sortie (ils peuvent contenir des e-mails).
  echo "ÉCHEC : site=$(sante guidhote-site) app=$(sante guidhote-app). Erreurs dans les journaux de l'app : $(docker logs --tail 200 guidhote-app 2>&1 | grep -ci error || true)"
  docker logs --tail 200 guidhote-app > journaux-echec-app.txt 2>&1 || true
  if [ -n "$SITE_OLD" ] && [ -n "$APP_OLD" ]; then
    echo "Retour à la version précédente."
    export GUIDHOTE_SITE_IMAGE="$SITE_OLD" GUIDHOTE_APP_IMAGE="$APP_OLD"
    docker compose up -d --remove-orphans
  fi
  exit 1
fi

{ echo "GUIDHOTE_SITE_IMAGE=$SITE_NEW"; echo "GUIDHOTE_APP_IMAGE=$APP_NEW"; } > versions.env
{ echo "GUIDHOTE_SITE_IMAGE=$SITE_OLD"; echo "GUIDHOTE_APP_IMAGE=$APP_OLD"; } > versions-precedentes.env
echo "En ligne : site=${SITE_NEW##*:} app=${APP_NEW##*:}"

# ── 4. Caddy ───────────────────────────────────────────────────────────────
if [ -d /srv/caddy/sites ]; then
  if ! cmp -s "caddy/$MODE.caddy" /srv/caddy/sites/guidhote.caddy; then
    cp /srv/caddy/sites/guidhote.caddy /srv/caddy/sites/guidhote.caddy.precedent 2>/dev/null || true
    cp "caddy/$MODE.caddy" /srv/caddy/sites/guidhote.caddy
    if ! docker exec caddy caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile; then
      echo "Configuration Caddy refusée : retour à la précédente."
      cp /srv/caddy/sites/guidhote.caddy.precedent /srv/caddy/sites/guidhote.caddy 2>/dev/null || true
      docker exec caddy caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile || true
      exit 1
    fi
    echo "Caddy : mode $MODE installé."
  fi
fi

# ── 4 bis. Tâches planifiées (seulement en production : le serveur d'essai
# partage la vraie base, il ne doit rien envoyer) ──────────────────────────
if [ "$MODE" = production ]; then
  crontab crontab.txt && echo "Tâches planifiées installées."
else
  crontab -r 2>/dev/null || true
fi

# ── 5. Ménage du disque ────────────────────────────────────────────────────
garder="$SITE_NEW $APP_NEW $SITE_OLD $APP_OLD"
docker image ls --format '{{.Repository}}:{{.Tag}}' | grep -E '/guidhote-(site|app):' | while read -r img; do
  case " $garder " in *" $img "*) ;; *) docker image rm "$img" >/dev/null 2>&1 || true ;; esac
done
docker image prune -f >/dev/null
echo "Disque : $(df -h / | awk 'NR==2{print $5" utilisé, "$4" libres"}')"
