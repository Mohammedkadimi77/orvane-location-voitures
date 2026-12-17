import type { Metadata } from 'next';
import { LegalPage } from '@/components/layout/page-hero';

export const metadata: Metadata = { title: 'Politique de confidentialité', alternates: { canonical: '/confidentialite' } };

export default function Privacy() {
  return (
    <LegalPage eyebrow="Données personnelles" title={<>Politique de <em className="text-bronze-300">confidentialité</em></>} updated="17 décembre 2026">
      <p>Cette politique décrit les données traitées par ORVANE (marque fictive, site de démonstration) et vos droits au titre du RGPD.</p>
      <h2>Données collectées</h2>
      <ul>
        <li><strong>Compte :</strong> nom, prénom, e-mail, téléphone, mot de passe (stocké uniquement sous forme hachée bcrypt).</li>
        <li><strong>Réservation :</strong> coordonnées du conducteur, date de naissance, numéro de permis, agences et dates.</li>
        <li><strong>Paiement :</strong> seuls la marque de carte et les 4 derniers chiffres sont conservés. Le numéro complet et le cryptogramme ne sont jamais enregistrés.</li>
        <li><strong>Contact et newsletter :</strong> e-mail et contenu de vos messages.</li>
      </ul>
      <h2>Finalités et bases légales</h2>
      <ul>
        <li>Exécution du contrat de location (réservation, facturation, assistance).</li>
        <li>Obligations légales (conservation des factures 10 ans).</li>
        <li>Consentement (newsletter, communications marketing) — révocable à tout moment.</li>
        <li>Intérêt légitime (sécurité du site, prévention de la fraude, limitation du nombre de tentatives).</li>
      </ul>
      <h2>Cookies</h2>
      <p>Le site n’utilise qu’un cookie strictement nécessaire : <code>orvane_session</code> (httpOnly, SameSite=Lax), qui maintient votre connexion. Aucun cookie publicitaire ni de mesure d’audience tierce n’est déposé ; aucun bandeau de consentement n’est donc requis. Le comparateur de véhicules utilise le stockage local de votre navigateur, sans transmission au serveur.</p>
      <h2>Durées de conservation</h2>
      <p>Compte : jusqu’à sa suppression ou 3 ans d’inactivité. Réservations et factures : 10 ans. Messages de contact : 3 ans.</p>
      <h2>Vos droits</h2>
      <p>Vous disposez d’un droit d’accès, de rectification, d’effacement, de limitation, d’opposition et de portabilité. Vous pouvez modifier vos données et supprimer votre compte depuis votre espace client, ou écrire à <a href="mailto:dpo@orvane.fr">dpo@orvane.fr</a>. Vous pouvez introduire une réclamation auprès de la CNIL.</p>
    </LegalPage>
  );
}
