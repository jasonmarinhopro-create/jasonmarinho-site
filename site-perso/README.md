# Site personnel jasonmarinho.com (brouillon, branche `claude/site-perso-jasonmarinho`)

Ouvert le 08/12/2026 à la demande de Jason : jasonmarinho.com doit devenir un site d'entrepreneur qui le présente, lui et tous ses projets, plus seulement la location courte durée : Driing, Pilhôte, Bonchoeur (futur annuaire des églises et monuments religieux chrétiens catholiques, sans lien avec la LCD), puis peut-être un podcast, le stream Twitch (déjà fait), un jeu de société, une chanson. Bloc « Et après » pour ces envies : ne les présenter que comme des idées tant qu'elles ne sont pas lancées. La plateforme actuelle (site LCD + app) part sous la nouvelle marque, nom à confirmer (Pilhôte).

Page unique, statique, sans dépendance : `index.html`, `img/`, `fonts/` (Fraunces et Outfit copiées du site). Rien n'est en ligne tant que la bascule n'est pas faite.

## À compléter par Jason avant mise en ligne
- Parcours exact depuis 2020 (sortie d'école, « je crois » d'après Jason) : à reprendre de son LinkedIn, illisible depuis l'environnement de Claude.
- Chiffres : la page « Qui suis-je » actuelle dit à la fois 250+ et 500+ hôtes accompagnés ; aucun des deux n'est repris ici tant que le bon n'est pas confirmé.
- Adresse e-mail de contact définitive (aujourd'hui contact@jasonmarinho.com).
- Mentions légales propres au site perso.

## Ordre de bascule conseillé (voir la réponse du 08/12/2026)
1. Nom sûr d'abord : avis d'un conseil en propriété industrielle, dépôt INPI, fin du délai d'opposition (2 mois après publication au BOPI).
2. Acheter le domaine sans accent (`pilhote.fr`) et, en protection, la version accentuée et le `.com`.
3. Migrer le site LCD vers le nouveau domaine avec une redirection 301 page par page (681 URL dans les sitemaps), en période creuse, jamais en même temps que le passage 2027 des pages datées.
4. L'app : servir les deux domaines en parallèle (alias Vercel, gratuit puisque jasonmarinho.com reste à Jason). Les flux iCal (`/api/calendar/feed`, `/api/calendar/menage-feed`) sont collés dans Airbnb et Booking par les hôtes : prévenir les hôtes, mais garder l'ancienne adresse active au moins un an. Jason n'est pas pressé (08/12/2026) : prendre tout le temps nécessaire.
5. Mettre le site perso sur jasonmarinho.com une fois la migration digérée par Google (quelques semaines), en gardant les 301 de toutes les anciennes URL.
