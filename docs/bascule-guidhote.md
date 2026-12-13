# Bascule vers Guidhôte (étape D)

Préparé le 13/12/2026. Rien de ce qui suit n'est fait tant que Jason n'a pas donné le feu vert.

## Avant (Jason, 10 minutes, sans effet sur le site actuel)

1. **Google Cloud**, client OAuth « Guidhote » : ajouter l'URI de redirection `https://app.guidhote.fr/api/google/callback`.
2. **Supabase**, Authentication > URL Configuration : vérifier que `https://app.guidhote.fr/**` est dans les Redirect URLs (fait le 13/12). La Site URL change pendant la bascule.
3. **Meta (Facebook)**, app développeur : ajouter `app.guidhote.fr` aux domaines et `https://app.guidhote.fr/api/social/callback/meta` aux URI de redirection OAuth.

## Pendant (Claude, environ 1 heure, heure creuse)

1. Commit unique du changement de nom sur le dépôt (`node deploy/guidhote/rebrand.mjs`), puis les 1 007 images de partage (`node scripts/build-images-partage.mjs --tout`).
2. `deploy/guidhote/mode` passe à `production` : Caddy installe `caddy/production.caddy` (plus de blocage d'indexation, redirections 301 de jasonmarinho.com et app.jasonmarinho.com, `/api/` de l'ancien domaine toujours servies), les tâches planifiées du serveur démarrent.
3. DNS de jasonmarinho.com (zone chez Vercel) : `@`, `www` et `app` vers 141.94.115.202 et 2001:41d0:305:2100::1:28a4. Les enregistrements des e-mails (MX Hostinger, SPF, DKIM Hostinger, Brevo et Resend, DMARC, vérification Google) ne bougent pas.
4. Mise en ligne aussitôt : Caddy obtient les certificats de jasonmarinho.com, le workflow vérifie les redirections avec leurs paramètres.
5. Projets Vercel mis en pause : leurs tâches planifiées s'arrêtent (sinon e-mails et publications en double).
6. Supabase Site URL : `https://app.guidhote.fr` (Jason, ou Claude si l'accès le permet).

## Après (vérifications et suites)

- Connexion (e-mail et Google), inscription, mot de passe oublié, paiement Stripe en mode test, e-mails Resend, sitemap, `robots.txt`, aucun `noindex` hors pages privées (garde-fou dans le workflow).
- Redirections : `https://jasonmarinho.com/blog?ae=999&utm_source=test` doit donner `301 https://guidhote.fr/blog?ae=999&utm_source=test`.
- Jason : Search Console (propriété guidhote.fr puis outil « Changement d'adresse »), Stripe (nom public et libellé bancaire), Brevo (domaine d'envoi guidhote.fr), reconnexion de Google et Facebook dans l'admin.
- Claude : adresses des tâches Supabase (`app_jobs_ping`) et des workflows GitHub vers app.guidhote.fr, webhooks Stripe, Resend et Meta vers app.guidhote.fr (l'ancienne adresse reste servie entre-temps), IndexNow, e-mail aux membres après accord.
- Plus tard : zone DNS de jasonmarinho.com sortie de Vercel (Hostinger ou OVH), puis résiliation de Vercel. jasonmarinho.com reste en 301 sans limite de durée.

## Retour en arrière

Tant que les projets Vercel sont seulement en pause : remettre les enregistrements DNS `@`, `www`, `app` sur Vercel (ALIAS d'origine) et relancer les projets. Le site revient en quelques minutes.
