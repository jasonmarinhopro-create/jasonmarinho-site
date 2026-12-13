# Étape B : ce que tu fais toi-même (environ 30 minutes)

Tout le reste est automatique. Aucun secret ne passe par la conversation : tu les colles uniquement dans GitHub.

---

## 1. Créer la clé SSH (Windows, 2 minutes)

1. Clique sur Démarrer, tape **PowerShell**, ouvre-le.
2. Colle cette ligne, puis Entrée :

   ```
   ssh-keygen -t ed25519 -C "deploiement-vps" -f "$env:USERPROFILE\.ssh\vps_ovh"
   ```

   Il te demande deux fois une « passphrase » : **appuie simplement sur Entrée les deux fois** (pas de mot de passe, sinon GitHub ne pourra pas l'utiliser).
3. Colle cette ligne pour copier la **clé publique** dans le presse-papiers :

   ```
   Get-Content "$env:USERPROFILE\.ssh\vps_ovh.pub" | Set-Clipboard
   ```

   Garde PowerShell ouvert, on s'en resert à l'étape 3.

## 2. Réinstaller le VPS avec la clé (5 minutes, puis 5 à 10 minutes d'attente)

1. Espace client OVH > **Bare Metal Cloud** > **Serveurs privés virtuels** > `vps-c31decd3.vps.ovh.net`.
2. Dans le cadre « Votre VPS », ligne **Système d'exploitation**, clique sur les « … » > **Réinstaller mon VPS**.
3. Choisis **Ubuntu 26.04**. Dans le champ **Clé SSH**, colle (Ctrl+V) la clé copiée à l'étape 1 (elle commence par `ssh-ed25519`).
4. Valide. OVH t'envoie un e-mail quand c'est fini. Rien d'autre à faire sur le serveur.

## 3. GitHub : la clé SSH, puis l'environnement « serveur » (5 minutes)

**a) La clé SSH, en secret du dépôt** (elle sert à tous les projets du serveur) : dépôt `jasonmarinho-site` > **Settings** > **Secrets and variables** > **Actions** > onglet **Secrets** > **New repository secret** :

- Name : `SSH_PRIVATE_KEY`
- Secret : dans PowerShell, colle `Get-Content "$env:USERPROFILE\.ssh\vps_ovh" -Raw | Set-Clipboard`, puis Ctrl+V dans GitHub (le texte commence par `-----BEGIN OPENSSH PRIVATE KEY-----`).

**b) L'environnement « serveur »** : **Settings** > **Environments** > **New environment** > nom : `serveur` > **Configure environment**. Il existe peut-être déjà (je l'ai préparé) : clique simplement dessus. Puis, dans **Environment secrets**, **Add environment secret** pour chacun :

| Nom du secret | Où le trouver |
|---|---|
| `OVH_APPLICATION_KEY` | voir ci-dessous |
| `OVH_APPLICATION_SECRET` | voir ci-dessous |
| `OVH_CONSUMER_KEY` | voir ci-dessous |

**Clé API OVH** (pour que je gère les DNS sans toi) : ouvre ce lien, connecte-toi avec ton compte OVH :

https://www.ovh.com/auth/api/createToken?GET=/domain/*&POST=/domain/*&PUT=/domain/*&DELETE=/domain/*

- Application name : `guidhote-deploiement`
- Application description : `DNS automatiques`
- Validity : **Unlimited**
- Les droits sont déjà remplis (uniquement les domaines : rien sur ta facturation ni sur le serveur).
- Clique **Create keys** : tu obtiens 3 valeurs (Application Key, Application Secret, Consumer Key), à coller dans les 3 secrets ci-dessus.

## 4. GitHub : environnement « guidhote » (15 minutes)

Même chemin : **New environment** > nom : `guidhote` (ou clique dessus s'il existe déjà). Puis ces secrets. Si l'un est introuvable, passe-le et dis-le-moi : j'ai une solution de repli pour chacun.

| Nom du secret | Où le trouver |
|---|---|
| `VERCEL_TOKEN` | vercel.com > ton avatar > **Account Settings** > **Tokens** > nom `migration`, Scope : ton équipe, Expiration : **7 days** > Create. Il me sert à recopier automatiquement les variables encore lisibles chez Vercel (clé Stripe, clé Resend, clés Supabase) sans que tu aies à les chercher. Il expire tout seul. |
| `STRIPE_CONNECT_WEBHOOK_SECRET` | dashboard.stripe.com > **Développeurs** > **Webhooks** > l'endpoint « Pour les hôtes connectés » > **Clé secrète de signature** > Révéler (commence par `whsec_`) |
| `RESEND_WEBHOOK_SECRET` | resend.com > **Webhooks** > le webhook > **Signing secret** (commence par `whsec_`) |
| `INSEE_API_KEY` | portail-api.insee.fr > **Mes applications** > ton application > la clé de l'API Sirene |
| `INSEE_API_KEY_V4` | même endroit, la seconde clé (celle que tu as ajoutée pour la version 4) |
| `BREVO_API_KEY` | app.brevo.com > ton nom en haut à droite > **SMTP et API** > **Clés API** > **Générer une nouvelle clé**, nom `guidhote-vps` |
| `GOOGLE_PLACES_API_KEY` | console.cloud.google.com > **API et services** > **Identifiants** > la clé API > **Afficher la clé** |
| `GOOGLE_SEARCH_CONSOLE_CLIENT_ID` | même page, section « ID clients OAuth 2.0 » > le client > **ID client** |
| `GOOGLE_SEARCH_CONSOLE_CLIENT_SECRET` | même client > **Codes secrets du client** (s'il est masqué : **Ajouter un code secret**, et garde l'ancien actif) |
| `META_APP_ID` | developers.facebook.com > **Mes apps** > ton app > **Paramètres de l'app** > **Général** > « ID de l'app » |
| `META_APP_SECRET` | même page > « Clé secrète » > Afficher |
| `META_LOGIN_CONFIG_ID` | même app > **Facebook Login for Business** > **Configurations** > l'identifiant de la configuration |
| `SOCIAL_TOKENS_ENCRYPTION_KEY` | seulement si tu l'as notée quelque part (gestionnaire de mots de passe). Sinon passe : j'en crée une nouvelle et tu reconnecteras Facebook une fois dans l'admin. |
| `OUTREACH_SMTP_PASS` | le mot de passe de ta boîte de prospection chez Hostinger (hPanel > **E-mails** > la boîte > modifier le mot de passe si tu ne l'as plus) |
| `OUTREACH_SMTP_USER` | l'adresse de cette boîte |
| `GITHUB_DISPATCH_TOKEN` | permet à l'app de reconstruire le site quand une fiche pro est publiée. github.com > ta photo > **Settings** > **Developer settings** > **Personal access tokens** > **Fine-grained tokens** > **Generate new token**. Nom `guidhote-reconstruction`, Expiration : **No expiration** (sinon la plus longue proposée), Repository access : **Only select repositories** > `jasonmarinho-site`, Permissions > Repository permissions > **Actions : Read and write**. Generate, puis copie le jeton (commence par `github_pat_`). |

Rien d'autre : les clés Supabase, les secrets des tâches automatiques et des réseaux sociaux sont déjà dans GitHub, les identifiants de prix Stripe je les ai lus moi-même, et les autres secrets sont créés directement sur le serveur.

## 5. Me prévenir

Écris-moi « c'est fait » (avec la liste de ce que tu n'as pas trouvé, s'il y en a). Je lance la préparation du serveur et je te dis quand l'essai est visible.

## À ne pas faire pour l'instant

- Ne touche pas à Vercel, à Hostinger ni aux DNS de jasonmarinho.com : le site actuel continue de tourner normalement.
- Le transfert de jasonmarinho.com de Hostinger vers OVH se fera après la bascule, je te guiderai.
