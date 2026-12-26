// Section « Comparer avant de choisir » de /partenaires (26/12/2026) : un duel par
// page comparatif. Chaque « si … » résume le verdict écrit dans la page citée :
// le modifier ici quand le verdict de la page change.
// top: 'nom' = outil recommandé à la plupart des hôtes par la page elle-même.
export const COMPARATIFS = [
  { page: 'lodgify-smoobu', sujet: 'Annonces et site', question: 'Quel logiciel pour tes annonces ?', duel: [
    ['Lodgify', 'les réservations en direct sont ta priorité.'], ['Smoobu', 'tu débutes et tu veux aller vite, avec 1 à 3 logements.']] },
  { page: 'smoobu-hospitable', sujet: 'Messages', question: 'Tout centraliser ou tout automatiser ?', duel: [
    ['Smoobu', 'tu es sur plusieurs plateformes et tu veux tout au même endroit.'], ['Hospitable', 'tu veux automatiser au maximum, surtout sur Airbnb.']] },
  { page: 'indy-tiime-henrri', sujet: 'Comptabilité', question: 'Quel outil pour ta compta ?', duel: [
    ['Indy', 'tu es au réel et tu fais ta déclaration toi-même.'], ['Tiime', 'tu envoies souvent des factures.'], ['Henrri', 'tu veux seulement facturer gratuitement.']] },
  { page: 'pricelabs-beyond-wheelhouse', sujet: 'Prix des nuits', question: 'Qui pour ajuster tes prix ?', top: 'PriceLabs', duel: [
    ['PriceLabs', 'tu as de 1 à 5 logements et tu veux garder la main.'], ['Beyond', 'tu gères 10 logements ou plus et tu veux automatiser.'], ['Wheelhouse', 'c\'est ton premier logement et tu ne veux rien régler.']] },
  { page: 'driing-airbnb-booking', sujet: 'Où louer', question: 'Sur quel canal louer ?', note: 'Les trois se complètent. Je suis co-fondateur de Driing.', duel: [
    ['Driing', 'tu veux des réservations en direct, sans commission.'], ['Airbnb', 'tu démarres et tu dois te faire connaître.'], ['Booking', 'tu vises des voyageurs étrangers ou d\'affaires.']] },
  { page: 'hostfully-guidebook-driing-touchstay', sujet: 'Livret d\'accueil', question: 'Quel livret pour tes voyageurs ?', note: 'Je suis co-fondateur de Driing.', duel: [
    ['Guidebook', 'tu as 20 logements ou plus et des voyageurs anglophones.'], ['Driing', 'tu veux un livret à tes couleurs et un support en français.'], ['Touch Stay', 'tes voyageurs n\'ont pas toujours de réseau.']] },
  { page: 'airdna-mashvisor', sujet: 'Étude de marché', question: 'Qui pour étudier une ville ?', top: 'AirDNA', duel: [
    ['AirDNA', 'ton logement ou ton projet est en France.'], ['Mashvisor', 'tu investis aux États-Unis.']] },
  { page: 'igloohome-ttlock', sujet: 'Serrures', question: 'Quelle serrure connectée ?', top: 'igloohome', duel: [
    ['igloohome', 'tu veux des codes qui marchent même sans internet.'], ['TTLock', 'ton budget est serré ou tu as déjà Smoobu.']] },
  { page: 'ring-eufy-reolink', sujet: 'Caméras', question: 'Quelle caméra extérieure ?', top: 'Reolink', duel: [
    ['Ring', 'tu utilises déjà Alexa et l\'abonnement ne te gêne pas.'], ['Eufy', 'tu veux garder les images chez toi, sans abonnement.'], ['Reolink', 'tu cherches le meilleur rapport qualité-prix.']] },
  { page: 'turnoverbnb-properly', sujet: 'Ménage', question: 'Qui pour organiser le ménage ?', top: 'Turno', duel: [
    ['Turno', 'tu veux automatiser le planning et le paiement.'], ['Properly', 'tu veux contrôler chaque ménage en photos.']] },
  { page: 'matterport-cubicasa', sujet: 'Visite virtuelle', question: 'Visite 3D ou simple plan ?', top: 'CubiCasa', duel: [
    ['Matterport', 'ton logement est haut de gamme : villa, loft, beau gîte.'], ['CubiCasa', 'tu veux un plan rapide, fait avec ton téléphone.']] },
  { page: 'superhote-welkeys', sujet: 'Gérer ou déléguer', question: 'Tu gères ou tu délègues ?', duel: [
    ['Superhote', 'tu peux y passer 2 heures par semaine.'], ['Welkeys', 'tu habites loin ou tu n\'as pas le temps.']] },
  { page: 'welkeys-guestready', sujet: 'Conciergeries', question: 'Quelle conciergerie ?', duel: [
    ['Welkeys', 'ton logement est dans une ville moyenne ou touristique.'], ['GuestReady', 'tu es dans une grande ville, ou tu loues aussi au mois.']] },
  { page: 'hostfully-guesty', sujet: 'Grand parc', question: 'Quel outil pour un grand parc ?', duel: [
    ['Hostfully', 'tu gères entre 4 et 50 logements.'], ['Guesty', 'tu gères plus de 50 logements et tu as le budget.']] },
]
