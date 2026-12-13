#!/usr/bin/env bash
# Prépare le serveur OVH (Ubuntu 26.04) pour plusieurs projets.
# Lancé par le workflow « Serveur : préparer » avec sudo, jamais à la main.
# Rejouable sans danger : chaque étape vérifie ce qui existe déjà.
#
# Organisation :
#   /srv/caddy/              Caddy commun (Caddyfile, compose.yml, sites/<projet>.caddy)
#   /srv/projets/<projet>/   un dossier, un docker compose et ses secrets par projet
#   réseau Docker « web »    partagé par Caddy et les projets
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive
CLE_PUBLIQUE="${1:?clé publique SSH attendue}"
SOURCES="${2:?dossier des fichiers du serveur attendu}"
etape() { echo "::group::$1"; }
fin() { echo "::endgroup::"; }

etape "Système à jour et outils"
apt-get update -q
apt-get -y -q -o Dpkg::Options::=--force-confold upgrade
apt-get -y -q install ca-certificates curl ufw fail2ban unattended-upgrades cron jq
fin

etape "Docker"
if ! command -v docker >/dev/null || ! docker compose version >/dev/null 2>&1; then
  if ! apt-get -y -q install docker.io docker-compose-v2 docker-buildx; then
    echo "Paquets Ubuntu indisponibles : installation par le dépôt officiel de Docker."
    curl -fsSL https://get.docker.com | sh
  fi
fi
mkdir -p /etc/docker
cat > /etc/docker/daemon.json <<'J'
{
  "log-driver": "local",
  "log-opts": { "max-size": "10m", "max-file": "3" },
  "live-restore": true
}
J
systemctl enable --now docker
systemctl restart docker
docker network inspect web >/dev/null 2>&1 || docker network create web
docker --version; docker compose version
fin

etape "Utilisateur deploiement (clé SSH, groupe docker)"
id deploiement >/dev/null 2>&1 || useradd -m -s /bin/bash deploiement
usermod -aG docker deploiement
install -d -m 700 -o deploiement -g deploiement /home/deploiement/.ssh
printf '%s\n' "$CLE_PUBLIQUE" > /home/deploiement/.ssh/authorized_keys
chown deploiement:deploiement /home/deploiement/.ssh/authorized_keys
chmod 600 /home/deploiement/.ssh/authorized_keys
fin

etape "SSH : clé seulement, pas de mot de passe, pas de root"
cat > /etc/ssh/sshd_config.d/10-durcissement.conf <<'S'
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin no
PubkeyAuthentication yes
MaxAuthTries 4
AllowUsers ubuntu deploiement
S
# Ubuntu 24.04 l'exigeait pour « sshd -t » ; sans effet si déjà présent.
mkdir -p /run/sshd
SSHD=$(command -v sshd || echo /usr/sbin/sshd)
"$SSHD" -t
systemctl reload ssh 2>/dev/null || systemctl restart ssh 2>/dev/null || systemctl restart sshd
fin

etape "Pare-feu (22, 80, 443) et fail2ban"
ufw default deny incoming >/dev/null
ufw default allow outgoing >/dev/null
ufw allow 22/tcp >/dev/null
ufw allow 80/tcp >/dev/null
ufw allow 443/tcp >/dev/null
ufw allow 443/udp >/dev/null
ufw --force enable
cat > /etc/fail2ban/jail.d/sshd.local <<'F'
[sshd]
enabled = true
backend = systemd
maxretry = 5
bantime = 1h
F
systemctl enable --now fail2ban
systemctl restart fail2ban
fin

etape "Mises à jour de sécurité automatiques (redémarrage à 4 h si besoin)"
cat > /etc/apt/apt.conf.d/20auto-upgrades <<'U'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
APT::Periodic::AutocleanInterval "7";
U
cat > /etc/apt/apt.conf.d/52guidhote-reboot <<'U'
Unattended-Upgrade::Automatic-Reboot "true";
Unattended-Upgrade::Automatic-Reboot-Time "04:00";
U
fin

etape "Mémoire d'appoint (swap 2 Go) et journaux système limités"
if ! swapon --show | grep -q /swapfile; then
  [ -f /swapfile ] || { fallocate -l 2G /swapfile || dd if=/dev/zero of=/swapfile bs=1M count=2048; }
  chmod 600 /swapfile; mkswap /swapfile >/dev/null; swapon /swapfile
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi
echo 'vm.swappiness=10' > /etc/sysctl.d/90-swap.conf; sysctl -q -p /etc/sysctl.d/90-swap.conf
mkdir -p /etc/systemd/journald.conf.d
printf '[Journal]\nSystemMaxUse=200M\n' > /etc/systemd/journald.conf.d/taille.conf
systemctl restart systemd-journald
fin

etape "Dossiers et Caddy commun"
install -d -m 755 -o deploiement -g deploiement /srv/projets /srv/caddy /srv/caddy/sites
install -m 644 -o deploiement -g deploiement "$SOURCES/caddy/Caddyfile" /srv/caddy/Caddyfile
install -m 644 -o deploiement -g deploiement "$SOURCES/caddy/compose.yml" /srv/caddy/compose.yml
# Un bloc vide pour que l'import fonctionne avant le premier projet
[ -n "$(ls /srv/caddy/sites/*.caddy 2>/dev/null)" ] || { echo "# vide" > /srv/caddy/sites/00-vide.caddy; chown deploiement: /srv/caddy/sites/00-vide.caddy; }
cd /srv/caddy && docker compose up -d --force-recreate
fin

etape "Bilan"
echo "Ubuntu : $(. /etc/os-release; echo "$VERSION_ID")"
echo "Mémoire : $(free -m | awk '/Mem:/{print $2" Mo"}') ; swap : $(free -m | awk '/Swap:/{print $2" Mo"}')"
echo "Disque : $(df -h / | awk 'NR==2{print $5" utilisé, "$4" libres"}')"
echo "Pare-feu : $(ufw status | head -1)"
fin
echo "Serveur prêt."
