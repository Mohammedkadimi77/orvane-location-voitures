import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage } from '@/components/layout/page-hero';

export const metadata: Metadata = { title: 'Conditions générales et mentions légales', alternates: { canonical: '/conditions-generales' } };

export default function Terms() {
  return (
    <LegalPage eyebrow="Légal" title={<>Conditions <em className="text-bronze-300">générales</em></>} updated="17 décembre 2026">
      <p><strong>Avertissement :</strong> ORVANE est une marque fictive créée pour un projet de démonstration. Aucune location réelle n’est effectuée et aucun paiement réel n’est encaissé sur ce site. Les informations ci-dessous illustrent la structure attendue et doivent être validées par un juriste avant toute exploitation commerciale.</p>
      <h2>1. Éditeur</h2>
      <p>ORVANE SAS (société fictive), 12 rue de la Paix, 75002 Paris. Directeur de la publication : le représentant légal. Contact : <a href="mailto:contact@orvane.fr">contact@orvane.fr</a>.</p>
      <h2>2. Objet</h2>
      <p>Les présentes conditions régissent l’utilisation du site et la réservation en ligne de véhicules de location. Toute réservation implique l’acceptation des présentes et des <Link href="/conditions-de-location">conditions de location</Link>.</p>
      <h2>3. Compte client</h2>
      <p>La réservation nécessite un compte. Vous êtes responsable de la confidentialité de vos identifiants. Vous pouvez supprimer votre compte à tout moment depuis votre espace ; les données de facturation sont conservées pendant la durée légale.</p>
      <h2>4. Réservation et paiement</h2>
      <p>Le contrat est formé à la confirmation du paiement, matérialisée par un e-mail de confirmation et une facture. Le prix payé est celui affiché au récapitulatif, toutes taxes comprises.</p>
      <h2>5. Droit de rétractation</h2>
      <p>Conformément à l’article L221-28 du Code de la consommation, les prestations de location de véhicules à une date déterminée ne bénéficient pas du droit de rétractation. Les conditions d’annulation propres à ORVANE s’appliquent.</p>
      <h2>6. Responsabilité</h2>
      <p>ORVANE met tout en œuvre pour assurer la disponibilité du site sans pouvoir la garantir. Les photographies des véhicules sont non contractuelles ; la version et la couleur peuvent varier.</p>
      <h2>7. Médiation et droit applicable</h2>
      <p>En cas de litige, le client peut recourir gratuitement à un médiateur de la consommation. Les présentes sont soumises au droit français.</p>
      <h2>8. Propriété intellectuelle</h2>
      <p>Les photographies de véhicules sont issues de Wikimedia Commons sous licences libres ; voir les <Link href="/credits-photos">crédits photographiques</Link>.</p>
    </LegalPage>
  );
}
