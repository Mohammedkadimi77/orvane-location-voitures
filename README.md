# ORVANE — location de voitures premium

> *Conduisez l'exception.*

Site complet de location de véhicules (vitrine, catalogue, réservation en 7 étapes, espace client, back-office) en français, prix en euros TTC.
**ORVANE est une marque fictive** : aucun paiement réel n'est encaissé (passerelle de test).

## Stack

| Couche | Choix |
|---|---|
| Framework | Next.js 16.5 (App Router, Turbopack, `proxy.ts`), React 19, TypeScript strict |
| UI | Tailwind CSS 4 (thème dans `src/app/globals.css`), Motion, Lucide, composants maison (inspirés de shadcn) |
| Formulaires | React Hook Form + Zod 4 (mêmes schémas côté client et serveur) |
| Données | PostgreSQL (19 bêta via `embedded-postgres` en local ; extension `btree_gist` requise, autres versions non testées) + Prisma 6 |
| Auth | Sessions JWT HS256 (`jose`) en cookie httpOnly, mots de passe bcrypt, rôles CLIENT / ADMIN |
| PDF | `pdf-lib` (factures) |
| Graphiques | Recharts (back-office) |
| Tests | Vitest (unitaires + intégration BDD), Playwright (E2E) |

## Démarrage

Prérequis : **Node.js ≥ 20** (testé avec Node 24). Aucun Docker ni PostgreSQL installé n'est nécessaire.

```bash
npm install                 # installe les dépendances et génère le client Prisma
cp .env.example .env        # puis remplacer AUTH_SECRET (commande fournie dans le fichier)
npm run db:start            # PostgreSQL local embarqué sur le port 5433 (laisser tourner dans un terminal)
npm run db:migrate          # applique les migrations
npm run db:seed             # données de démonstration
npm run dev                 # http://localhost:3000
```

Pour une version optimisée en local : `npm run build && npm start`.

`npm run db:start` utilise le paquet `embedded-postgres` (vrai PostgreSQL, données dans `.pgdata/`). Avec un PostgreSQL existant, il suffit de renseigner `DATABASE_URL` et de sauter cette étape.

## Comptes de démonstration

| Rôle | E-mail | Mot de passe |
|---|---|---|
| Administrateur | `admin@orvane.fr` | `Admin#Orvane2026` |
| Cliente (réservations passées, en cours, à venir, favoris) | `camille.dupont@example.com` | `Client#Orvane2026` |

24 autres clients générés partagent le mot de passe client. Ces identifiants sont uniquement ceux du seed local.

## Paiement (mode test)

La passerelle `src/lib/payments/test-gateway.ts` reproduit les numéros de test publiés par Stripe (aucune donnée de carte n'est stockée, seulement marque + 4 derniers chiffres). Expiration future quelconque (ex. `12/34`), CVC `123`.

| Carte | Résultat |
|---|---|
| `4242 4242 4242 4242` | Paiement accepté |
| `4000 0000 0000 0002` | Carte refusée |
| `4000 0000 0000 9995` | Fonds insuffisants |
| `4000 0000 0000 0069` | Carte expirée |
| `4000 0000 0000 0127` | CVC incorrect |

Pour passer à Stripe réel : implémenter la même fonction `charge()` avec le SDK Stripe (PaymentIntents + webhooks) ; le reste de l'application ne change pas.

## E-mails

Aucun fournisseur n'est configuré : chaque e-mail (confirmation, annulation, réinitialisation de mot de passe) est écrit dans `.mail-outbox/` et affiché sur **/dev/emails** (connexion requise, désactivé en production). Brancher un fournisseur = remplacer le corps de `sendMail()` dans `src/lib/mail.ts`.

## Codes promo de démo

`BIENVENUE10` (-10 %), `HIVER20` (-20 % dès 3 jours), `ESCAPADE50` (-50 € dès 2 jours), `ELECTRIQUE15` (-15 %, 200 utilisations). `ETE2026` est inactif (pour tester le refus).

## Fonctionnalités

**Public** — accueil (hero, moteur de recherche agence/dates/heures, véhicules à la une, catégories, offres, étapes, avantages, témoignages *de démonstration*, FAQ, newsletter) ; catalogue (recherche, grille/liste, filtres marque/modèle/prix/catégorie/énergie/boîte/places/portes/éco/disponibilité, tri, pagination, favoris, comparateur jusqu'à 3) ; fiche véhicule (galerie, caractéristiques, équipements, conditions, protections, calendrier de disponibilité, prix en direct, avis de démo, véhicules similaires, JSON-LD) ; offres, agences, à propos, contact (anti-spam), FAQ (JSON-LD), aide, conditions de location, CGU, confidentialité, crédits photo, plan du site, comparateur, 404 et pages d'erreur ; sitemap.xml, robots.txt, métadonnées et Open Graph.

**Réservation** — 7 étapes (véhicule, agences, dates/heures, protection + options + code promo, conducteur, récapitulatif, paiement) puis page de confirmation. Calcul serveur du prix (jours par tranches de 24 h avec 59 min de tolérance, remises longue durée 5/10/20 %, frais d'abandon 49 €, supplément jeune conducteur, TVA 20 % incluse), référence unique `ORV-XXXXXX`, facture PDF numérotée `F-AAAA-NNNNN`, e-mail de confirmation.
**Anti double-réservation** : verrou de ligne `SELECT … FOR UPDATE` + contrainte d'exclusion PostgreSQL (`btree_gist`, intervalles `[début, fin)`) — garantie au niveau base, même en concurrence. Les maintenances bloquent aussi les créneaux. Si la finalisation échoue après encaissement, le paiement est remboursé automatiquement et le créneau libéré ; les réservations « en attente » abandonnées sont libérées après 15 min.

**Espace client** — tableau de bord, réservations (à venir / historique / annulées), détail, modification des dates ou de l'agence (≥ 48 h avant, écart débité/remboursé), annulation (100 % ≥ 48 h, 50 % entre 24 et 48 h, 0 % ensuite), factures PDF, favoris, profil, mot de passe, préférences, suppression du compte (anonymisation).

**Back-office** (`/admin`) — KPI et graphiques (CA net mensuel, réservations par catégorie, véhicules les plus rentables, départs imminents) ; réservations (filtres, changement de statut, modification, annulation + remboursement) ; clients (activation, rôle) ; véhicules (CRUD, photos téléversées converties en WebP, ordre, suppression) ; tarifs (édition en masse, ajustement en %) ; planning des disponibilités sur 4 semaines ; maintenance ; codes promo ; paiements ; messages ; rapports et exports CSV (compatibles Excel).

**Sécurité** — RBAC vérifié dans chaque action serveur et route API (pas seulement dans le proxy), cookies httpOnly/SameSite, bcrypt (coût 12) avec temps constant à la connexion, réinitialisation par jeton haché à usage unique (1 h), anti-énumération, limitation de débit (connexion, inscription, mot de passe oublié, contact, newsletter, codes promo, paiement), protection open-redirect, en-têtes de sécurité, validation Zod côté serveur, prix toujours recalculés côté serveur, exports CSV protégés contre l'injection de formules, uploads ré-encodés par `sharp` (type et taille contrôlés).

## Base de données

Schéma : `prisma/schema.prisma` ; migrations : `prisma/migrations/` (la seconde ajoute la contrainte d'exclusion et des CHECK). Entités : utilisateurs/rôles, jetons de réinitialisation, véhicules, marques, catégories, images, agences, réservations (+ options), paiements, factures (+ compteur annuel), protections, options, avis, témoignages, favoris, promotions, maintenance, messages, abonnés newsletter.

Seed (`prisma/seed.ts`, déterministe) : 37 véhicules dans 7 catégories, 9 agences, 3 protections, 6 options, 5 codes promo, 26 utilisateurs, ~170 réservations historiques avec paiements et factures, maintenances, messages. `npm run db:seed` réinitialise toutes les données.

## Images

Les photos (34 véhicules sur 37) proviennent de **Wikimedia Commons** sous licences libres (CC0, CC BY, CC BY-SA, domaine public), stockées localement dans `public/vehicles/`, avec auteur et licence dans `data/image-credits.json` et sur la page **/credits-photos**. Sélection manuelle dans `data/image-picks.json` (intérieurs, véhicules de police et voitures de rallye écartés). Récupération : `npx tsx scripts/fetch-images.mts`. Toyota Corolla, Toyota RAV4 et Peugeot e-208 n'avaient pas de photo libre exploitable : une illustration ORVANE par catégorie est affichée à la place. Logo et favicon : SVG originaux (`src/components/logo.tsx`, `src/app/icon.svg`).

## Tests

```bash
npm run typecheck   # TypeScript
npm run lint        # ESLint (0 problème)
npm test            # Vitest : 27 tests (prix, promos, remboursements, fuseau, Luhn, passerelle, open-redirect, + test d'intégration BDD de la contrainte anti-chevauchement en parallèle)
npm run test:e2e    # Playwright : 43 tests (démarre `npm run dev` si aucun serveur ne tourne ; sur un build de prod, lancer le serveur avec MAIL_OUTBOX=true)
```

Les tests E2E couvrent : chargement sans erreur console ni image cassée des pages publiques, 404, filtres du catalogue, protection des espaces privés et des exports, sitemap/robots, inscription → mot de passe oublié → réinitialisation → connexion, mauvais mot de passe, parcours de réservation complet avec code promo et facture PDF, conflit de dates, paiement refusé sans réservation fantôme, annulation avec remboursement, refus d'accès admin à un client, toutes les pages admin, export CSV, CRUD véhicule avec téléversement de photo, absence de débordement horizontal à 375/390/768/1024/1440/1920 px (+ un projet mobile Pixel 7). La base de démo doit être lancée et seedée. Ils créent des données (réservations en 2028, comptes `e2e.*@example.com`) : relancer `npm run db:seed` pour revenir à l'état initial.

## Résultats mesurés (build de production, 17/12/2026)

- `next build` : OK ; `tsc` : OK ; ESLint : 0 problème ; Vitest 27/27 ; Playwright 43/43.
- Lighthouse 12 (local) :

| Page | Perf. mobile | Perf. desktop | Accessibilité | Bonnes pratiques | SEO |
|---|---|---|---|---|---|
| `/` | 65 | 99 | 100 | 100 | 100 |
| `/vehicules` | 68 | — | 98 | 100 | 100 |
| `/vehicules/alpine-a110` | 79 | 99 | 100 | 100 | 92 |
| `/contact` | 87 | — | 100 | 100 | 100 |

La performance mobile (CPU ralenti ×4) **n'atteint pas 90** : le temps de blocage vient du volume de la page d'accueil (rendu et mise en page) et de l'hydratation des animations. Le SEO à 92 sur la fiche véhicule vient du *streaming metadata* de Next 16 : la description est envoyée en différé aux navigateurs, et dans le `<head>` initial aux robots qui en ont besoin ; Lighthouse ne la voit donc pas.

## Déploiement (Vercel + Neon)

1. **Base** — sur [neon.tech](https://neon.tech), créer un projet. Noter deux URL : la *pooled* (hôte en `-pooler`) pour le site, et la *directe* pour les commandes ci-dessous.
2. **Remplir la base depuis votre PC** (les migrations, elles, sont appliquées automatiquement à chaque déploiement Vercel par le script `vercel-build`) (PowerShell, URL directe ; le seed efface la base, d'où `SEED_CONFIRM`) :
   ```powershell
   $env:DATABASE_URL = "postgresql://…url-directe-neon…"
   $env:SEED_CONFIRM = "oui"; $env:SEED_ADMIN_PASSWORD = "un-mot-de-passe-fort"; $env:SEED_CUSTOMER_PASSWORD = "un-autre-mot-de-passe"
   npm run db:seed
   ```
   Sans `SEED_ADMIN_PASSWORD`, les mots de passe de démo publics du README seraient actifs en ligne.
3. **Site** — sur [vercel.com](https://vercel.com) : *Add New → Project*, importer le dépôt GitHub (framework détecté : Next.js).
4. **Photos** — dans le projet Vercel : *Storage → Create → Blob*, le relier au projet (ajoute `BLOB_READ_WRITE_TOKEN`).
5. **Variables d'environnement** (Settings → Environment Variables) :

   | Variable | Valeur |
   |---|---|
   | `DATABASE_URL` | URL *pooled* Neon |
   | `AUTH_SECRET` | nouvelle valeur aléatoire (≥ 32 caractères), différente de celle du `.env` local |
   | `APP_URL` | `https://<votre-projet>.vercel.app` (ou votre domaine) |
   | `BLOB_READ_WRITE_TOKEN` | ajouté à l'étape 4 |
   | `RESEND_API_KEY`, `MAIL_FROM` | facultatif : envoi réel des e-mails ([resend.com](https://resend.com), domaine expéditeur vérifié requis) |
   | `SHOW_DEMO_CREDENTIALS` | `true` seulement si vous gardez volontairement les mots de passe de démo |

6. **Déployer** (ou *Redeploy* après avoir ajouté les variables). Chaque `git push` sur `main` redéploie ensuite automatiquement.

Comportement en ligne : photos téléversées sur Vercel Blob ; e-mails envoyés via Resend si configuré, sinon simplement non envoyés (journalisés) ; `/dev/emails` désactivé ; identifiants de démo masqués sur la page de connexion.

Avant une exploitation commerciale réelle : brancher Stripe, passer le limiteur de débit sur un stockage partagé (Redis/Upstash), faire valider les textes légaux.

## Limites connues

- **Paiement** : passerelle de test uniquement ; Stripe n'est pas branché (aucune clé disponible).
- **E-mails** : envoi réel via Resend si `RESEND_API_KEY` est défini (non testé avec un vrai compte Resend) ; sinon écrits localement (`/dev/emails`) ou non envoyés en ligne.
- **Limitation de débit en mémoire** : réinitialisée au redémarrage, non partagée entre instances (peu efficace sur Vercel).
- **Vercel Blob** : branché mais non testé avec un vrai magasin Blob ; en local, les photos restent sur disque.
- **PostgreSQL embarqué** : outil de développement ; utiliser un vrai serveur en production.
- **Prisma 6** : `npm audit` signale 4 vulnérabilités « high » dans des dépendances de l'outil en ligne de commande Prisma (dev uniquement) ; la correction impose Prisma 7 (changements cassants), non appliquée.
- **Turbopack (dev)** : une panique interne de Turbopack (bug de l'outil) est survenue une fois pendant une longue session `next dev` ; un redémarrage suffit. Le build de production n'est pas concerné.
- **Avis et témoignages** : données de démonstration, signalées comme telles.
- **Langue** : français uniquement ; les textes d'interface passent par `src/messages/fr.ts` pour faciliter l'ajout d'autres langues, mais une partie des contenus de pages reste en dur.
- **Fuseau horaire** : toutes les agences sont en Europe/Paris.
- Non testé : lecteurs d'écran réels, navigateurs autres que Chromium (Firefox/Safari), envoi d'e-mails réels.

## Structure

```
prisma/            schéma, migrations, seed, données de flotte
scripts/           PostgreSQL embarqué, récupération des photos, planches contact
data/              crédits et sélection des photos
public/vehicles/   photos et illustrations de repli
src/app/           routes (public, compte, admin, api, actions serveur)
src/components/    UI, layout, catalogue, réservation, compte, admin
src/lib/           prix, dates, auth, réservation, paiement, e-mails, requêtes, validation
src/messages/      dictionnaire (i18n)
tests/unit|e2e/    Vitest et Playwright
```
