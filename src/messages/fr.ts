/**
 * Dictionnaire des libellés de l'interface. Le français est la langue principale ;
 * pour ajouter une langue : créer `en.ts` avec la même forme, l'ajouter à `dictionaries`
 * et lire la locale (cookie / segment d'URL) dans `getMessages`.
 */
export const fr = {
  brand: { name: 'ORVANE', slogan: 'Conduisez l’exception.', tagline: 'Location de voitures premium' },
  nav: {
    vehicles: 'Véhicules', offers: 'Offres', agencies: 'Agences', about: 'À propos', help: 'Aide',
    book: 'Réserver', login: 'Connexion', register: 'Créer un compte', account: 'Mon espace',
    reservations: 'Mes réservations', favorites: 'Mes favoris', profile: 'Mon profil', settings: 'Paramètres',
    admin: 'Administration', logout: 'Se déconnecter', compare: 'Comparer',
  },
  footer: {
    company: 'Société', support: 'Assistance', legal: 'Informations légales',
    rights: 'Tous droits réservés.', demo: 'Site de démonstration — les paiements sont simulés en mode test.',
  },
  common: {
    search: 'Rechercher', perDay: '/ jour', from: 'à partir de', available: 'Disponible', unavailable: 'Indisponible',
    seats: 'places', doors: 'portes', bags: 'valises', save: 'Enregistrer', cancel: 'Annuler', back: 'Retour',
    next: 'Continuer', loading: 'Chargement…', seeAll: 'Tout voir', required: 'Champ requis',
  },
} as const;

export type Messages = typeof fr;
const dictionaries = { fr } as const;
export type Locale = keyof typeof dictionaries;
export const DEFAULT_LOCALE: Locale = 'fr';

export function getMessages(locale: Locale = DEFAULT_LOCALE): Messages {
  return dictionaries[locale] ?? fr;
}
