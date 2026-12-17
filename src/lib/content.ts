import type { FaqItem } from '@/components/home/faq';

export const FAQ: FaqItem[] = [
  { q: 'Quels documents dois-je présenter au retrait ?', a: 'Votre permis de conduire en cours de validité (depuis au moins 1 an), une pièce d’identité et la carte bancaire au nom du conducteur principal, utilisée pour l’empreinte de caution. Pour les ressortissants hors Union européenne, le passeport est requis.' },
  { q: 'Quel âge faut-il avoir pour louer ?', a: 'L’âge minimum est de 21 ans pour la plupart de nos véhicules, 25 à 30 ans pour les berlines de luxe et les sportives (indiqué sur chaque fiche). Un supplément jeune conducteur de 15 € par jour s’applique aux conducteurs de moins de 25 ans.' },
  { q: 'Comment fonctionne la caution ?', a: 'Une empreinte bancaire du montant de la caution (indiqué sur la fiche véhicule) est réalisée au retrait, sans débit. Elle est libérée dans les 7 jours suivant la restitution du véhicule dans l’état initial.' },
  { q: 'Puis-je annuler ou modifier ma réservation ?', a: 'Oui. L’annulation est gratuite jusqu’à 48 h avant le départ (remboursement intégral), remboursée à 50 % entre 24 h et 48 h, puis non remboursable. Les dates et l’agence de retour se modifient depuis votre espace client jusqu’à 48 h avant le départ.' },
  { q: 'Le kilométrage est-il limité ?', a: 'Non. Le kilométrage est illimité sur l’ensemble de notre flotte, en France métropolitaine et dans les pays limitrophes de l’Union européenne.' },
  { q: 'Que se passe-t-il en cas de panne ou d’accident ?', a: 'Notre assistance est joignable 24h/24 et 7j/7 au 01 84 60 12 00. Selon la formule d’assurance choisie, la franchise est limitée voire supprimée, et un véhicule de remplacement peut vous être proposé.' },
  { q: 'Puis-je rendre le véhicule dans une autre agence ?', a: 'Oui, entre toutes nos agences, moyennant des frais de retour de 49 € TTC. Sélectionnez simplement l’agence de retour au moment de la recherche.' },
  { q: 'Comment recharger un véhicule électrique ?', a: 'Un câble de recharge est fourni. Nos modèles sont compatibles avec les bornes publiques en France et en Europe. Le véhicule vous est remis avec au moins 80 % de batterie ; nous vous remercions de le restituer avec un niveau comparable.' },
];

export const HOW_IT_WORKS = [
  { n: '01', title: 'Choisissez', text: 'Comparez plus de 35 véhicules, filtrez par budget, énergie ou nombre de places, et vérifiez la disponibilité en temps réel.' },
  { n: '02', title: 'Réservez', text: 'Sélectionnez votre assurance et vos options, puis payez en ligne en moins de trois minutes. Confirmation et facture immédiates.' },
  { n: '03', title: 'Roulez', text: 'Récupérez les clés en agence, à la gare ou à l’aéroport, sans attente. Retour flexible, assistance 24h/24 tout au long du trajet.' },
];

export const WHY = [
  { icon: 'shield', title: 'Prix tout compris, sans surprise', text: 'Kilométrage illimité, assistance 24h/24 et protection de base inclus. Le total TTC s’affiche avant le paiement.' },
  { icon: 'sparkles', title: 'Une flotte récente et soignée', text: 'Véhicules de moins de 24 mois, révisés et nettoyés avant chaque départ. Ce que vous voyez est ce que vous conduisez.' },
  { icon: 'clock', title: 'Retrait en 10 minutes', text: 'Documents vérifiés en ligne, contrat prêt à signer : vous repartez sans file d’attente, de 6h à 23h30.' },
  { icon: 'refresh', title: 'Annulation flexible', text: 'Annulation gratuite jusqu’à 48 h avant le départ et modification de dates en quelques clics depuis votre espace.' },
];
