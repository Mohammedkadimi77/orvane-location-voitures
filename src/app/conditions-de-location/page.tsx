import type { Metadata } from 'next';
import { LegalPage } from '@/components/layout/page-hero';

export const metadata: Metadata = { title: 'Conditions de location', description: 'Âge, permis, caution, kilométrage, carburant, annulation et assurances : les conditions de location ORVANE.', alternates: { canonical: '/conditions-de-location' } };

export default function RentalConditions() {
  return (
    <LegalPage eyebrow="Conditions" title={<>Conditions <em className="text-bronze-300">de location</em></>} updated="17 décembre 2026">
      <h2>1. Conducteur</h2>
      <p>Le conducteur principal doit être âgé d’au moins 21 ans (25 ans pour certains véhicules sportifs et de prestige, indiqué sur chaque fiche) et titulaire d’un permis B valide depuis au moins 2 ans. Un supplément « jeune conducteur » de 15 € par jour s’applique aux conducteurs de moins de 25 ans.</p>
      <p>Au retrait, présentez : permis de conduire original, pièce d’identité en cours de validité et carte bancaire au nom du conducteur principal.</p>
      <h2>2. Durée et tarification</h2>
      <ul>
        <li>La location est facturée par tranche de 24 heures, avec une tolérance de 59 minutes au retour.</li>
        <li>Remises automatiques : -5 % dès 3 jours, -10 % dès 7 jours, -20 % dès 28 jours (sur le prix de location).</li>
        <li>Retour dans une autre agence : frais d’abandon de 49 €.</li>
        <li>Tous les prix sont exprimés en euros TTC (TVA 20 % incluse).</li>
      </ul>
      <h2>3. Caution</h2>
      <p>Une empreinte bancaire est réalisée au retrait : 800 € pour les véhicules jusqu’à 99 €/jour, 1 500 € jusqu’à 299 €/jour, 5 000 € au-delà. Elle est libérée sous 7 jours après restitution conforme.</p>
      <h2>4. Kilométrage et carburant</h2>
      <p>Le kilométrage est illimité. Le véhicule est remis avec le plein (ou une charge d’au moins 80 % pour les électriques) et doit être restitué au même niveau ; à défaut, le carburant manquant est facturé au tarif en vigueur majoré de frais de service.</p>
      <h2>5. Protections</h2>
      <ul>
        <li><strong>Essentielle</strong> (incluse) : responsabilité civile, garantie dommages et vol avec franchise de 1 500 €.</li>
        <li><strong>Confort</strong> (14 €/jour) : franchise réduite à 500 €, bris de glace et pneumatiques couverts.</li>
        <li><strong>Sérénité</strong> (24 €/jour) : franchise zéro, assistance premium 24h/24.</li>
      </ul>
      <h2>6. Modification et annulation</h2>
      <ul>
        <li>Modification des dates ou de l’agence de retour possible jusqu’à 48 h avant le départ, sous réserve de disponibilité ; l’écart de prix est débité ou remboursé.</li>
        <li>Annulation plus de 48 h avant le départ : remboursement intégral.</li>
        <li>Entre 48 h et 24 h : remboursement de 50 %.</li>
        <li>Moins de 24 h avant le départ ou non-présentation : aucun remboursement.</li>
      </ul>
      <h2>7. Utilisation du véhicule</h2>
      <p>Le véhicule ne peut être conduit que par les conducteurs déclarés. Sont interdits : la sous-location, le transport rémunéré de personnes, la participation à des compétitions et la circulation hors des pays de l’Union européenne, de la Suisse et du Royaume-Uni sans accord préalable. Le véhicule est non-fumeur ; les animaux sont acceptés en cage de transport.</p>
      <h2>8. Infractions</h2>
      <p>Les contraventions et péages restent à la charge du locataire. Des frais de gestion de 30 € s’appliquent par avis de contravention traité.</p>
    </LegalPage>
  );
}
