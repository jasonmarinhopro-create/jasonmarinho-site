# Formations obligatoires pour hôtes (chantier ouvert le 14/12/2026)

Partie de la documentation interne (index : CLAUDE.md à la racine).

## Décisions de Jason (14/12/2026)

- **Pas dans « Annuaires »** : les annuaires sont réservés aux pros qui travaillent pour l'hôte (photo, ménage, dépannage, un jour conciergeries). Les formations vont dans le groupe **« Apprendre »** du menu (`nav.js`, ordinateur et mobile), sous « Formations LCD », et dans la colonne « Ressources » du pied de page (`scripts/lib/footer-html.mjs`, puis `node scripts/build-footer.mjs`).
- **Adresse** : `/formations-obligatoires-hote` (page principale) et une fiche par formation dessous. Distincte de `/services/formations` (les formations de Jason dans l'app).
- **Centres de formation** : référencement **gratuit**, sans affiliation, pour la visibilité et la crédibilité du projet. Pas de Gîtes de France. Oui aux CCI, à l'UMIH, aux chambres d'agriculture, à la Croix-Rouge et à la Protection civile, aux organismes privés agréés. Chercher un maximum de centres fiables, bien notés sur Google. **Règle : rien sans source officielle** (liste de préfecture, DRAAF, Carif-Oref, site de l'organisme). Les contacter plus tard (vouvoiement, accord de Jason avant tout envoi).
- **Pages par région, puis par département** : d'accord, à condition d'avoir des informations réelles (pas de page vide).

## Pages en ligne

- `formations-obligatoires-hote/index.html` : tableau récapitulatif, « Suis-je concerné ? », permis, hygiène, premiers secours, incendie, où se former, financement, FAQ (FAQPage + BreadcrumbList).
- `formations-obligatoires-hote/permis-exploitation-chambres-hotes/index.html` : la fiche du permis.
- Générées une fois par un script de session (pas de générateur dans le dépôt) : on les modifie à la main.
- Images de partage : rubrique « Formations obligatoires » ajoutée dans `scripts/lib/images-partage.mjs`.

## Faits vérifiés (recherche du 14/12/2026)

L'environnement de Claude ne joint pas economie.gouv.fr, service-public.fr ni legifrance.gouv.fr (ENOTFOUND) : faits relevés dans les extraits de recherche web. À relire page par page si un workflow ou un navigateur peut les ouvrir.

- **Permis d'exploitation « loueur de chambres d'hôtes »** : obligatoire pour servir de l'alcool (hébergement ou table d'hôtes) ; 7 heures en une journée ; valable 10 ans ; mise à jour des connaissances pour le prolonger (durée de 6 h citée pour les permis en général, non confirmée pour les chambres d'hôtes : ne pas l'écrire) ; Cerfa 14407 ; il faut aussi la petite licence restaurant ou la licence restaurant ; boissons sans alcool libres. Organismes agréés par arrêté du ministre de l'Intérieur pour 5 ans, listes publiées par chaque préfecture (pas de liste nationale). Aucun prix officiel. Sources : economie.gouv.fr « chambre-hotes-regles », Code de la santé publique R3332-4 et suivants, entreprises.gouv.fr, préfecture de Meurthe-et-Moselle (agrément), liste de Haute-Corse.
- **Hygiène alimentaire (14 h minimum, décret 2011-731)** : table d'hôtes dispensée si elle remplit toutes les conditions (complément de l'hébergement, menu unique et produits du terroir, table familiale, couverts limités à la capacité d'hébergement). **Depuis le décret n° 2025-922 du 6 septembre 2025** (après la décision du Conseil d'État n° 493547 du 01/07/2025), les organismes sont **autorisés par le préfet de la région de leur siège** (effectif au 01/02/2026, Qualiopi exigé) ; la DRAAF publie la liste par arrêté **au moins deux fois par an**. L'ancien répertoire « ROFHYA » (organismes enregistrés) est remplacé. Aucune durée de validité trouvée. Instruction DGAL 2026-185 du 03/04/2026 pas encore lue.
- **Premiers secours (PSC, ex-PSC1)** : conseillé, aucune obligation trouvée ; environ une journée ; associations agréées de sécurité civile et organismes publics habilités par le préfet. Prix : sources contradictoires, ne rien afficher.
- **Incendie** : jusqu'à 15 personnes, règles des habitations ; au-delà, ERP de 5e catégorie ; chambre d'hôtes = 5 chambres et 15 personnes au plus ; aucune formation obligatoire trouvée.
- **Financement** : CPF si la formation est sur Mon Compte Formation ; FAF pour les indépendants (le fonds dépend de l'activité, aucun texte trouvé qui rattache le loueur de chambres d'hôtes à un fonds précis). Les OPCO financent les salariés, pas les hôtes.

## Suite (ordre validé par Jason)

1. Fait le 14/12/2026 : page principale, fiche permis, menu, pied de page, sitemap, llms.txt, images de partage.
2. Fiches hygiène, premiers secours, incendie ; liens depuis `/pour-qui/chambres-dhotes`, `/pour-qui/gites` et les articles du blog cités.
3. **Relevé des centres, en cours (branche `claude/centres-formation`, workflow « Centres de formation »)** :
   - `scripts/centres-formation.mjs` : catalogue Mon Compte Formation (Caisse des Dépôts). Constat du 14/12/2026 : l'offre CPF actuelle ne contient **ni le permis d'exploitation, ni la formation hygiène de 14 h, ni le PSC** ; seuls les dossiers passés (« formations engagées ») en ont, utiles pour un prix moyen réellement payé.
   - `scripts/centres-draaf.mjs` : retrouve sur le site de chaque DRAAF (moteur de recherche SPIP, pages de départ) ou dans les recueils des actes administratifs des préfectures de région (`EXTRA`) le dernier arrêté de publication de la liste, le lit (pdftotext, OCR Tesseract fra pour les scans), efface e-mails et téléphones. **Les textes lus ne sont jamais commités** (dépôt public, formateurs indépendants) : `/tmp/centres-textes`, seul `data/centres-formation/draaf/index.json` (adresses, empreintes) l'est.
   - `scripts/centres-rapprocher.mjs` : chaque ligne lue est rapprochée de la Liste publique des organismes de formation (ministère du Travail, data.gouv.fr) par code postal et nom ; seuls les rapprochements sûrs (un seul SIRET) sont gardés, le reste va dans `a_verifier`. Les organismes au nom d'une personne (« Monsieur … ») sont marqués `personne_physique` : pas de publication sans accord de Jason.
   - État au 14/12/2026 : 125 organismes confirmés (11 régions lues) ; Hauts-de-France sans liste trouvée.
   - Ancienne piste : listes de préfecture (permis), DRAAF (hygiène), Carif-Oref, CCI, UMIH Formation, chambres d'agriculture, Croix-Rouge, Protection civile. Les sites officiels ne répondent pas depuis l'environnement de Claude : passer par un workflow GitHub (comme la taxe de séjour) ou ouvrir le réseau. Notes Google : Google Places, sous le plafond de 900 appels par mois (`takePlacesCall`).
4. Pages région (13 en métropole) puis département (seulement avec 2 ou 3 centres vérifiés au moins) ; e-mail de référencement aux centres, avec l'accord de Jason.

## Pages région (14/12/2026, validées par Jason)

- **9 pages** `/formations-obligatoires-hote/<région>` (slug du registre géographique, comme les annuaires) : Auvergne-Rhône-Alpes, Centre-Val de Loire, Corse, Grand Est, Île-de-France, Normandie, Occitanie, Pays de la Loire, PACA. **Seuil : 3 centres au moins** (hygiène + permis), sinon pas de page (Bretagne 2, Hauts-de-France et Nouvelle-Aquitaine 1 organisme du permis, Bourgogne-Franche-Comté 0).
- **Contenu** : en-tête deux colonnes (chiffres de la région), « Les mieux notés » (12 au plus), liste complète des organismes autorisés (hygiène) avec filtre par département, organismes du permis (section sombre), deux vérifications avant de s'inscrire, guides de ville de la région (registre), autres régions, FAQ, toutes les sources (arrêtés datés, DRAAF, décret 2025-922, Carif-Oref, liste publique des OF), appel final.
- **Mise en avant (Jason, 14/12/2026, après retrait des notes Google)** : organismes publics ou consulaires (CCI, chambres de métiers et d'agriculture, GRETA, AFPA, lycées publics, universités, collectivités : `TYPES` de `scripts/centres-publication.mjs`, reconnus au nom officiel) et organismes qui proposent plusieurs formations du guide. Section « À connaître en premier ».
- **Formateurs indépendants** (« Monsieur / Madame », ou nom de personne sans civilité) : jamais publiés sans l'accord de Jason. Ceux sans civilité sont exclus par SIRET (`PERSONNES` dans `scripts/centres-publication.mjs`), aucun nom écrit dans le code.
- **Chaîne de mise à jour** : workflow « Centres de formation » sur la branche `claude/centres-formation` (relevé, rapprochement, notes Google) → `node scripts/centres-publication.mjs <dossier du relevé>` écrit `data/centres-formation/publication.json` (seul fichier de données sur main : centres confirmés, sans lignes « à vérifier ») → `node scripts/build-formations-regions.mjs` régénère les pages région, la grille des régions de la page principale et de la fiche permis (marqueurs `REGIONS-FORMATIONS`) et le sitemap → images de partage des nouvelles pages.
- **Dates d'arrêté** : lues dans le libellé du lien, l'en-tête de l'arrêté ou à la main (`DATES_LUES`, Grand Est 2026/277 du 28 juillet 2026). Date retenue : signature de l'arrêté.
- **Notes Google retirées (Jason, 14/12/2026)** : les conditions de Google Maps Platform (EEA) n'autorisent à garder que le `place_id` ; aucune note, aucun avis, aucun lien Google publié ni gardé dans le dépôt. 285 appels faits en décembre 2026 avant ce constat (voir `fiches-non-revendiquees.md`, « Google Places : interdit »). Ne plus utiliser Google pour les centres.

## Fiches centre et pages région refaites (14/12/2026, demande de Jason : « une page pour chaque centre », « ça manque de pep's »)

- **272 fiches** `/formations-obligatoires-hote/<région>/<nom>` (un organisme = une fiche, dans la région de sa liste ; organismes du permis rattachés à leur fiche hygiène quand c'est le même SIRET ou le même nom). Fiches disparues d'un arrêté : dossier supprimé au passage suivant.
- **Fiche** : bandeau photo de ville (crédit `creditPhoto`) avec chiffres en bas, formations proposées (cartes à haut pastel, arrêté ou fiche Carif-Oref en source), coordonnées officielles (adresse de la liste publique des OF, carte de la région avec la commune, statut), encadré « C'est ton organisme ? » (ajouter son site, corriger, retirer : `/contact`), autres centres du département, guides de ville proches, FAQ, sources. JSON-LD `EducationalOrganization` (sans note ni avis). SIRET jamais affiché.
- **Page région** : bandeau photo et chiffres, « À connaître en premier » (cartes), carte de la région (`carteSvg` de l'annuaire, nombre d'organismes par commune, 14 communes au plus) et pastilles par département (`.zs-deps`), listes par département (lignes `.rg-list` de l'annuaire) vers les fiches, permis en section sombre, guides de ville, autres régions, FAQ.
- **Sitemap** : bloc `FORMATIONS-CENTRES` réécrit à chaque passage. Images de partage : une par page (281).
- **Site des centres** : pas encore de source (le site venait de Google, retiré). Piste : fiche organisme QuiForme des Carif-Oref, ou ajout par l'organisme lui-même via « C'est ton organisme ? ».

## Reste à faire

- Nouvelle-Aquitaine (arrêté du 30 juin 2026, tableau scanné illisible), Bourgogne-Franche-Comté et Hauts-de-France (recueils entièrement scannés) ; lignes « à vérifier » (beaucoup de CCI).
- Premiers secours : export Carif-Oref de la certification « Premiers secours citoyen » (Certif Info 118243) trop gros pour la page de recherche (délai dépassé, puis erreur 503 le 14/12/2026) : relancer région par région quand le site répond.
- Passer le relevé sur main avec un passage mensuel programmé (aujourd'hui sur la branche, lancé à la main).
- Demander un jeton de l'API Offre Info des Carif-Oref (plus propre que l'export par navigateur).
