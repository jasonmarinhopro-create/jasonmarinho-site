#!/usr/bin/env bash
# Appelle une tâche planifiée de l'app depuis le serveur (remplace les crons Vercel).
#   tache.sh /api/cron/warm
set -euo pipefail
docker exec guidhote-app sh -c 'wget -q -O /dev/null -T 280 --header="Authorization: Bearer $CRON_SECRET" "http://127.0.0.1:3000$0"' "$1"
