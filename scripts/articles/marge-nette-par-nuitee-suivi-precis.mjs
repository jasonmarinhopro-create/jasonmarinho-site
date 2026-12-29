export default {
  slug: 'marge-nette-par-nuitee-suivi-precis',
  title: 'Marge nette par nuitée : le seul KPI qui compte vraiment en LCD',
  seoTitle: 'Marge nette par nuitée : le KPI qui compte en LCD',
  description: 'Le revenu brut Airbnb ne dit rien de ta vraie rentabilité. Apprends à calculer ta marge nette par nuitée et à l\'optimiser sans toucher à ton tarif affiché.',
  keywords: 'marge nette par nuitée, rentabilité par nuit Airbnb, RevPAR LCD, profit par nuitée location courte durée',
  date: '2026-04-25',
  modified: '2026-12-29',
  categorySlug: 'revenus',
  readTime: 6,

  lead: 'Beaucoup d\'hôtes LCD célèbrent leurs revenus bruts mensuels Airbnb sans réaliser qu\'ils peuvent baisser leur marge nette par nuitée en augmentant leur volume. Ce KPI : la marge nette par nuit louée : est le seul qui te dit vraiment si ton activité est saine. Voici comment le calculer et l\'utiliser pour piloter.',

  sections: [
    {
      h2: '1. La différence entre revenu brut et marge nette par nuit',
      content: [
        { type: 'p', text: 'Le revenu brut, c\'est ce que tes voyageurs paient. Airbnb te verse moins : il retire d\'abord sa commission. La marge nette par nuit, c\'est ce qui reste après TOUS les coûts (commission, coûts fixes du mois, coûts variables liés à la nuit), avant impôt.' },
        { type: 'p', text: 'Exemple concret. Tu fais 25 nuits à 90 € en mai = 2 250 € de revenu brut. Airbnb retire sa commission, <a href="/blog/airbnb-vs-booking-com-location-courte-duree" style="color:var(--g);font-weight:500">15,5 % depuis le 13 octobre 2026, soit 18,6 % avec la TVA</a> (<a href="https://www.airbnb.com/resources/hosting-homes/a/simplifying-service-fees-on-airbnb-771" target="_blank" rel="noopener" style="color:var(--g);font-weight:500">source : Airbnb</a>) : il te verse 1 831,50 €. Tes coûts fixes mensuels : 350 €. Tes coûts variables par nuit : 25 €. Marge nette du mois = 1 831,50 - 350 - (25 × 25) = 856,50 €. Marge nette par nuit = 856,50 / 25 = 34,26 €.' },
        { type: 'p', text: 'Ce chiffre, 34,26 €, est la VRAIE valeur économique d\'une nuit louée 90 € dans cet exemple, et l\'impôt n\'est pas encore payé. Si tu en restes à "j\'ai fait 2 250 € de revenu", tu pilotes mal. Pour refaire le calcul avec tes chiffres, utilise le <a href="/services/simulateurs/rentabilite-location-courte-duree" style="color:var(--g);font-weight:500">simulateur de rentabilité gratuit</a>.' },
      ],
    },
    {
      h2: '2. Comment l\'augmenter sans changer le tarif affiché',
      content: [
        { type: 'p', text: 'La marge nette par nuit dépend de 3 leviers : le tarif affiché (que beaucoup d\'hôtes hésitent à monter par peur), les coûts variables (souvent gonflés sans être surveillés), et les coûts fixes (souvent ignorés). Tu peux l\'optimiser sans toucher au tarif.' },
        { type: 'ul', items: [
          'Réduire le coût ménage de 5 à 8 € par séjour via blanchisserie externalisée ou rationalisation = +2,50 à 4 €/nuit sur un séjour de 2 nuits',
          'Renégocier ton internet et ton assurance tous les 12 mois : 10 % de moins sur les 350 € de coûts fixes de l\'exemple = +1,40 €/nuit',
          'Développer la réservation directe (Driing, dont je suis co-fondateur, puis ta fiche Google et Instagram) : sans commission Airbnb (18,6 % TVA comprise) sur 25 % des nuits, tu gagnes environ 4 €/nuit en moyenne dans l\'exemple, avant les frais de paiement',
          'Supprimer les abonnements logiciels redondants (channel manager + PMS qui font doublon) = +1-2 €/nuit',
        ]},
        { type: 'tip', text: 'Calcule ta marge nette par nuit chaque mois pendant 6 mois. Tu verras vite quels mois sont vraiment rentables et quels gestes augmentent ou baissent ce chiffre.' },
      ],
    },
    {
      h2: '3. Le piège du volume au détriment de la marge',
      content: [
        { type: 'p', text: 'Beaucoup d\'hôtes pensent que plus de nuits louées = plus de profit. C\'est faux quand ces nuits supplémentaires sont à un tarif qui détruit la marge nette unitaire.' },
        { type: 'p', text: 'Cas concret. En basse saison, tu peux faire 15 nuits à 90 € ou 22 nuits à 70 €. Après la commission de 18,6 % et 25 € de coûts variables, il reste 48,26 €/nuit dans le premier cas (724 € au total) et 31,98 €/nuit dans le second (704 €). Une fois les 350 € de coûts fixes payés, cela fait 374 € contre 354 € : tu travailles 7 nuits de plus pour gagner 20 € de moins. Le calcul de marge nette par nuit te révèle ces faux gains.' },
        { type: 'ul', items: [
          'Garde un seuil de marge minimum acceptable (ex. 25 €/nuit) : refuse tout ce qui descend en dessous',
          'Trace ta marge moyenne mensuelle sur 12 mois : détecte les saisons où tu vends mal',
          'Ne baisse jamais tes tarifs sans recalculer ta marge nette projetée',
        ]},
      ],
    },
    {
      h2: '4. Construire son tableau de bord en 30 minutes',
      content: [
        { type: 'p', text: 'Tu peux suivre ta marge nette par nuit dans un simple Google Sheet. Voici les 7 colonnes à mettre en place pour avoir un pilotage propre.' },
        { type: 'ul', items: [
          'Mois (janvier, février...)',
          'Nuits louées (compté depuis Airbnb/Booking)',
          'Revenu versé (montants reçus de chaque plateforme, commission déjà retirée)',
          'Coûts fixes (constant chaque mois)',
          'Coûts variables (nuits × coût variable + ménages)',
          'Marge nette = Revenu versé − Coûts fixes − Coûts variables',
          'Marge nette par nuit = Marge nette / Nuits louées',
        ]},
        { type: 'p', text: 'En 6 mois de suivi, tu auras une vision claire de tes 3 saisons (haute / mid / basse), de tes mois les plus rentables et de l\'impact de chaque décision tarifaire.' },
        { type: 'cta', text: 'Tu veux mettre en place un suivi pro de tes performances LCD ?', button: 'Voir les formations', href: '/#formations' },
      ],
    },
  ],

  related: [
    { slug: 'point-mort-lcd-calcul-rentabilite-hote',           label: 'Calculer son point mort LCD',           categoryLabel: 'Revenus' },
    { slug: 'budget-annuel-hote-lcd-grille-couts',              label: 'Budget annuel hôte LCD',                categoryLabel: 'Revenus' },
    { slug: 'tarification-dynamique-lcd',                       label: 'Tarification dynamique',                categoryLabel: 'Revenus' },
  ],
}
