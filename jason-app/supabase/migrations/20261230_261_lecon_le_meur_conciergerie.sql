-- Leçon « La loi Le Meur, ce qui change pour les conciergeries » : deux règles
-- corrigées (30/12/2026). Plafond d'une résidence principale : 120 jours, 90 si
-- la commune l'a voté (code du tourisme, L324-1-1). DPE : l'ancien tableau était
-- celui de la location à l'année (Service-public F2043). Rejouable.
update public.formation_lessons set content = replace(replace(replace(replace(replace(content,
$a$| Classe DPE | Interdit en LCD dès |
|---|---|
| **G** | 2025 *(certaines zones)* |
| **F** | 2028 |
| **E** | 2034 |$a$,
$b$| Quand | Classe DPE demandée |
|---|---|
| **Aujourd'hui** | A à E, pour une autorisation de changement d'usage |
| **Dès le 1er janvier 2034** | A à D, y compris pour les meublés déjà loués |

Une **résidence principale** n'est pas concernée. Le calendrier G 2025, F 2028, E 2034 est celui de la location à l'année.

> Source : service-public.gouv.fr, fiche F2043 ; loi n° 2024-1039 du 19 novembre 2024$b$),
$a$- Les logements **G et F** vont sortir du marché progressivement.$a$,
$b$- Un logement **F ou G** ne peut pas obtenir d'autorisation de changement d'usage, là où la commune en demande une.$b$),
$a$## Mesure 3, Limitation à 90 jours *(résidences principales)*$a$,
$b$## Mesure 3, un plafond de 120 jours, ou 90 *(résidences principales)*$b$),
$a$La location d'une **résidence principale** reste limitée à **90 nuits/an** *(règle renforcée)*.$a$,
$b$Une **résidence principale** se loue **120 jours par an** au plus. Depuis la loi Le Meur, la commune peut voter une limite plus basse, jusqu'à **90 jours**.

> Source : code du tourisme, article L324-1-1$b$),
$a$2. Pour chaque logement **G ou F**, contacte le propriétaire pour anticiper la trajectoire.
3. **Combien de logements** risquent d'être impactés avant 2028 ?$a$,
$b$2. Pour chaque logement classé **E, F ou G**, contacte le propriétaire pour prévoir les travaux.
3. **Combien de logements** ne seront pas en classe A à D au 1er janvier 2034 ?$b$)
where id = '22ec016e-ab26-4236-9f33-d7c2970bce76';
