import { PrismaClient, type Fuel } from '@prisma/client';
import bcrypt from 'bcryptjs';
import fs from 'node:fs';
import path from 'node:path';
import { fleet, vehicleSlug, slugify, type FleetEntry } from './data/fleet';
import { computeQuote, rentalDays } from '../src/lib/pricing';

const db = new PrismaClient();

/** Mots de passe de démo, remplaçables par variables d'environnement (indispensable pour une base en ligne). */
function seedPassword(name: string, fallback: string) {
  const v = process.env[name];
  if (v === undefined || v === '') return { value: fallback, custom: false };
  if (v.length < 10) throw new Error(`${name} doit contenir au moins 10 caractères.`);
  return { value: v, custom: true };
}
const adminPw = seedPassword('SEED_ADMIN_PASSWORD', 'Admin#Orvane2026');
const customerPw = seedPassword('SEED_CUSTOMER_PASSWORD', 'Client#Orvane2026');

export const DEMO_ACCOUNTS = {
  admin: { email: 'admin@orvane.fr', password: adminPw.value },
  customer: { email: 'camille.dupont@example.com', password: customerPw.value },
};

/** Le seed efface toute la base : refus sur une base distante sans confirmation explicite. */
function assertSafeTarget() {
  const url = process.env.DATABASE_URL ?? '';
  const local = /@(localhost|127\.0\.0\.1|\[::1\])[:/]/.test(url);
  if (!local && process.env.SEED_CONFIRM !== 'oui') {
    throw new Error('Base distante détectée : le seed EFFACE toutes les données. Relancez avec SEED_CONFIRM=oui pour confirmer.');
  }
}

// PRNG déterministe pour un jeu de données reproductible
function mulberry32(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(20261217);
const refs = new Set<string>();
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function uniqueRef() {
  let r = '';
  do { r = 'ORV-' + Array.from({ length: 6 }, () => ALPHA[Math.floor(rnd() * ALPHA.length)]).join(''); } while (refs.has(r));
  refs.add(r);
  return r;
}
const pick = <T,>(a: T[]): T => a[Math.floor(rnd() * a.length)];
const int = (min: number, max: number) => Math.floor(rnd() * (max - min + 1)) + min;

const CATEGORIES = [
  { slug: 'economy', name: 'Citadines', tagline: 'Malines et économiques', description: 'Compactes et sobres, idéales pour la ville et les petits budgets.' },
  { slug: 'compact', name: 'Compactes', tagline: 'Le bon équilibre', description: 'Confort, espace et polyvalence pour tous vos trajets.' },
  { slug: 'suv', name: 'SUV', tagline: 'Hauts et confortables', description: 'Position de conduite dominante, coffre généreux, transmission sûre.' },
  { slug: 'luxury', name: 'Berlines de luxe', tagline: 'L’art du voyage', description: 'Les grandes berlines premium pour les déplacements d’exception.' },
  { slug: 'sport', name: 'Sportives', tagline: 'Sensations pures', description: 'Des coupés et supercars pour vivre une expérience de conduite rare.' },
  { slug: 'electric', name: 'Électriques', tagline: 'Zéro émission', description: 'Silence, couple instantané et autonomie pensée pour les longs trajets.' },
  { slug: 'family', name: 'Familiales', tagline: 'Jusqu’à 8 places', description: 'Monospaces et SUV 7 places pour voyager à plusieurs, sans compromis.' },
];

const LOCATIONS = [
  { slug: 'paris-gare-de-lyon', name: 'Paris — Gare de Lyon', city: 'Paris', address: '20 boulevard Diderot, 75012 Paris', type: 'GARE', hours: '7h00 – 22h00', phone: '01 84 60 12 01' },
  { slug: 'paris-cdg', name: 'Paris — Aéroport Charles-de-Gaulle', city: 'Roissy-en-France', address: 'Terminal 2E, niveau arrivées, 95700 Roissy-en-France', type: 'AEROPORT', hours: '6h00 – 23h30', phone: '01 84 60 12 02' },
  { slug: 'paris-orly', name: 'Paris — Aéroport d’Orly', city: 'Orly', address: 'Orly Sud, hall 1, 94390 Orly', type: 'AEROPORT', hours: '6h00 – 23h00', phone: '01 84 60 12 03' },
  { slug: 'lyon-part-dieu', name: 'Lyon — Part-Dieu', city: 'Lyon', address: '5 place Charles Béraudier, 69003 Lyon', type: 'GARE', hours: '7h00 – 21h30', phone: '04 28 29 30 10' },
  { slug: 'marseille-saint-charles', name: 'Marseille — Gare Saint-Charles', city: 'Marseille', address: '1 square Narvik, 13001 Marseille', type: 'GARE', hours: '7h00 – 21h30', phone: '04 84 25 14 20' },
  { slug: 'nice-aeroport', name: 'Nice — Aéroport Côte d’Azur', city: 'Nice', address: 'Terminal 2, 06206 Nice', type: 'AEROPORT', hours: '6h30 – 23h30', phone: '04 93 21 40 30' },
  { slug: 'bordeaux-saint-jean', name: 'Bordeaux — Gare Saint-Jean', city: 'Bordeaux', address: 'Rue Charles Domercq, 33800 Bordeaux', type: 'GARE', hours: '7h00 – 21h00', phone: '05 57 14 22 40' },
  { slug: 'toulouse-blagnac', name: 'Toulouse — Aéroport Blagnac', city: 'Blagnac', address: 'Hall 1, 31700 Blagnac', type: 'AEROPORT', hours: '6h30 – 23h00', phone: '05 34 60 18 50' },
  { slug: 'lille-europe', name: 'Lille — Gare Lille-Europe', city: 'Lille', address: '1 place des Buisses, 59777 Lille', type: 'GARE', hours: '7h00 – 21h00', phone: '03 20 14 60 60' },
];

const INSURANCES = [
  { code: 'ESSENTIELLE', name: 'Essentielle', description: 'Protection de base incluse dans chaque location.', dailyPrice: 0, deductible: 150000, coverage: ['Responsabilité civile', 'Assistance dépannage 24h/24', 'Protection collision (franchise élevée)'], recommended: false, position: 1 },
  { code: 'CONFORT', name: 'Confort', description: 'Franchise réduite et protection des vitrages et pneumatiques.', dailyPrice: 1400, deductible: 50000, coverage: ['Tout de l’Essentielle', 'Franchise réduite à 500 €', 'Bris de glace et pneumatiques', 'Vol et incendie'], recommended: true, position: 2 },
  { code: 'SERENITE', name: 'Sérénité', description: 'Zéro franchise : roulez l’esprit léger, quoi qu’il arrive.', dailyPrice: 2400, deductible: 0, coverage: ['Tout du Confort', 'Franchise 0 €', 'Perte des clés', 'Assistance voyage étendue', 'Véhicule de remplacement'], recommended: false, position: 3 },
];

const EXTRAS = [
  { code: 'GPS', name: 'GPS embarqué', description: 'Navigation hors ligne avec alertes trafic.', price: 700, pricingType: 'PER_DAY' as const, icon: 'navigation', maxQuantity: 1 },
  { code: 'SIEGE_ENFANT', name: 'Siège enfant', description: 'Groupe 1-2-3, homologué et désinfecté.', price: 600, pricingType: 'PER_DAY' as const, icon: 'baby', maxQuantity: 3 },
  { code: 'CONDUCTEUR', name: 'Conducteur additionnel', description: 'Un second conducteur autorisé, sans surcoût journalier.', price: 3500, pricingType: 'PER_RENTAL' as const, icon: 'users', maxQuantity: 2 },
  { code: 'WIFI', name: 'Wi-Fi 4G illimité', description: 'Borne portable pour 5 appareils, en France et en Europe.', price: 800, pricingType: 'PER_DAY' as const, icon: 'wifi', maxQuantity: 1 },
  { code: 'CHAINES', name: 'Chaînes à neige', description: 'Équipement hivernal prêt à poser.', price: 2500, pricingType: 'PER_RENTAL' as const, icon: 'snowflake', maxQuantity: 1 },
  { code: 'COFFRE_TOIT', name: 'Coffre de toit', description: 'Jusqu’à 400 litres de rangement supplémentaires.', price: 3000, pricingType: 'PER_RENTAL' as const, icon: 'package', maxQuantity: 1 },
];

const FEATURES_BASE = ['Climatisation automatique', 'Bluetooth & USB', 'Régulateur de vitesse', 'Aide au stationnement', 'Kilométrage illimité'];
const FEATURES_BY_CAT: Record<FleetEntry['category'], string[]> = {
  economy: ['Apple CarPlay / Android Auto', 'Caméra de recul', 'Freinage d’urgence automatique'],
  compact: ['Apple CarPlay / Android Auto', 'Caméra de recul', 'Alerte de franchissement de ligne', 'Écran tactile 10"'],
  suv: ['Apple CarPlay / Android Auto', 'Caméra 360°', 'Régulateur adaptatif', 'Hayon électrique', 'Barres de toit'],
  luxury: ['Sièges cuir chauffants', 'Toit ouvrant panoramique', 'Système audio premium', 'Régulateur adaptatif', 'Éclairage d’ambiance', 'Accès sans clé'],
  sport: ['Sièges sport', 'Échappement sport', 'Mode de conduite Sport+', 'Système audio premium', 'Palettes au volant'],
  electric: ['Recharge rapide DC', 'Pré-climatisation à distance', 'Pompe à chaleur', 'Navigation avec bornes de recharge', 'Câble de recharge fourni'],
  family: ['Portes latérales coulissantes', 'Sièges individuels modulables', 'Isofix aux places arrière', 'Climatisation 3 zones', 'Barres de toit'],
};

const REVIEW_SNIPPETS = [
  ['Véhicule impeccable', 'Voiture propre, récupérée en 10 minutes. Rien à redire sur la prise en charge.'],
  ['Très agréable à conduire', 'Confortable sur autoroute comme en ville. Je referai appel à ORVANE.'],
  ['Parfait pour le week-end', 'Exactement ce dont nous avions besoin. Équipe sympathique et réactive.'],
  ['Service au top', 'Retrait et retour fluides, aucune mauvaise surprise sur la facture.'],
  ['Une belle expérience', 'Le véhicule est en excellent état, la prise en main a été rapide.'],
  ['Je recommande', 'Rapport qualité-prix très correct pour la catégorie. Très bon contact.'],
];
const FIRST_NAMES = ['Camille', 'Julien', 'Sophie', 'Thomas', 'Léa', 'Nicolas', 'Marine', 'Antoine', 'Claire', 'Hugo', 'Inès', 'Maxime', 'Élodie', 'Romain', 'Sarah'];
const LAST_NAMES = ['Martin', 'Bernard', 'Dubois', 'Laurent', 'Moreau', 'Lefebvre', 'Garcia', 'Roux', 'Fournier', 'Girard', 'Bonnet', 'Mercier', 'Blanc', 'Petit', 'Simon'];

function descriptionFor(v: FleetEntry) {
  const energy: Record<Fuel, string> = {
    PETROL: 'Son moteur essence offre un bon compromis entre agrément et consommation.',
    DIESEL: 'Son moteur diesel, sobre et plein de couple, est un allié idéal des longs trajets.',
    HYBRID: 'Sa motorisation hybride réduit la consommation et les émissions sans aucune contrainte de recharge.',
    PLUGIN_HYBRID: 'Sa motorisation hybride rechargeable permet de rouler en électrique en ville et de partir loin sans stress.',
    ELECTRIC: `Cent pour cent électrique, elle annonce jusqu’à ${v.range} km d’autonomie et se recharge sur toutes les bornes publiques.`,
  };
  return `${v.blurb} ${energy[v.fuel]} Chaque véhicule ORVANE est révisé, nettoyé et contrôlé avant chaque départ, et livré avec assistance 24h/24.`;
}

async function main() {
  assertSafeTarget();
  console.log('Réinitialisation des données…');
  await db.$executeRawUnsafe(
    'TRUNCATE "ReservationExtra","Payment","Invoice","InvoiceCounter","Reservation","Review","Favorite","MaintenanceRecord","VehicleImage","Vehicle","VehicleBrand","VehicleCategory","Location","Insurance","Extra","Promotion","Testimonial","ContactMessage","NewsletterSubscriber","PasswordResetToken","User" RESTART IDENTITY CASCADE',
  );

  // Référentiels
  const categories = Object.fromEntries(
    await Promise.all(CATEGORIES.map(async (c, i) => [c.slug, await db.vehicleCategory.create({ data: { ...c, position: i } })])),
  );
  const brandNames = [...new Set(fleet.map((v) => v.brand))];
  const brands = Object.fromEntries(
    await Promise.all(brandNames.map(async (name) => [name, await db.vehicleBrand.create({ data: { name, slug: slugify(name) } })])),
  );
  const locations = await Promise.all(LOCATIONS.map((l) => db.location.create({ data: l })));
  const insurances = await Promise.all(INSURANCES.map((i) => db.insurance.create({ data: i })));
  const extras = await Promise.all(EXTRAS.map((e) => db.extra.create({ data: e })));

  const now = new Date();
  const day = 86_400_000;
  const promos = await Promise.all([
    db.promotion.create({ data: { code: 'BIENVENUE10', label: '-10 % pour votre première location', description: 'Offre de bienvenue valable sur toute la flotte.', type: 'PERCENT', value: 10, minDays: 1, startsAt: new Date(now.getTime() - 200 * day), endsAt: new Date(now.getTime() + 365 * day), highlight: true } }),
    db.promotion.create({ data: { code: 'HIVER20', label: '-20 % dès 3 jours de location', description: 'Partez à la montagne ou en week-end prolongé.', type: 'PERCENT', value: 20, minDays: 3, startsAt: new Date(now.getTime() - 20 * day), endsAt: new Date(now.getTime() + 110 * day), highlight: true } }),
    db.promotion.create({ data: { code: 'ESCAPADE50', label: '50 € offerts dès 2 jours', description: 'Un coup de pouce pour votre prochaine escapade.', type: 'FIXED', value: 5000, minDays: 2, startsAt: new Date(now.getTime() - 30 * day), endsAt: new Date(now.getTime() + 150 * day), highlight: true } }),
    db.promotion.create({ data: { code: 'ELECTRIQUE15', label: '-15 % sur la mobilité électrique', description: 'Testez l’électrique sur un long week-end.', type: 'PERCENT', value: 15, minDays: 2, startsAt: new Date(now.getTime() - 10 * day), endsAt: new Date(now.getTime() + 60 * day), maxUses: 200 } }),
    db.promotion.create({ data: { code: 'ETE2026', label: 'Offre été 2026', description: 'Offre estivale terminée.', type: 'PERCENT', value: 12, minDays: 1, startsAt: new Date('2026-06-01'), endsAt: new Date('2026-09-15'), active: false } }),
  ]);

  // Comptes
  const hash = (p: string) => bcrypt.hashSync(p, 10);
  const admin = await db.user.create({ data: { email: DEMO_ACCOUNTS.admin.email, passwordHash: hash(DEMO_ACCOUNTS.admin.password), firstName: 'Adèle', lastName: 'Marchand', role: 'ADMIN', phone: '+33 1 84 60 12 00' } });
  const camille = await db.user.create({ data: { email: DEMO_ACCOUNTS.customer.email, passwordHash: hash(DEMO_ACCOUNTS.customer.password), firstName: 'Camille', lastName: 'Dupont', phone: '+33 6 12 34 56 78', birthDate: new Date('1989-04-12'), licenseNumber: '890412345678' } });
  const customers = [camille];
  const pw = hash(customerPw.value);
  for (let i = 0; i < 24; i++) {
    const fn = FIRST_NAMES[i % FIRST_NAMES.length];
    const ln = LAST_NAMES[(i * 7 + 3) % LAST_NAMES.length];
    customers.push(await db.user.create({
      data: {
        email: `${slugify(fn)}.${slugify(ln)}${i}@example.com`, passwordHash: pw, firstName: fn, lastName: ln,
        phone: `+33 6 ${int(10, 99)} ${int(10, 99)} ${int(10, 99)} ${int(10, 99)}`,
        birthDate: new Date(Date.UTC(int(1960, 2002), int(0, 11), int(1, 28))), licenseNumber: String(int(100000000000, 999999999999)),
        createdAt: new Date(now.getTime() - int(5, 400) * day),
      },
    }));
  }

  // Flotte + images
  const credits: Record<string, { file: string; author: string; license: string; source: string }[]> = fs.existsSync('data/image-credits.json')
    ? JSON.parse(fs.readFileSync('data/image-credits.json', 'utf8'))
    : {};
  // Sélection éditoriale : indices (1-based) des photos retenues par véhicule, dans l'ordre d'affichage.
  const picks: Record<string, number[]> = fs.existsSync('data/image-picks.json') ? JSON.parse(fs.readFileSync('data/image-picks.json', 'utf8')) : {};
  const vehicles: Awaited<ReturnType<typeof db.vehicle.create>>[] = [];
  let plateN = 0;
  for (const v of fleet) {
    const slug = vehicleSlug(v);
    const files = (picks[slug] ?? []).map((i) => credits[slug]?.[i - 1]).filter((c): c is NonNullable<typeof c> => Boolean(c) && fs.existsSync(path.join('public', c!.file)));
    const images = files.length
      ? files.map((c, i) => ({ url: c.file, alt: `${v.brand} ${v.model} — vue ${i + 1}`, position: i, credit: `${c.author} · ${c.license} · Wikimedia Commons` }))
      : [{ url: `/vehicles/fallback/${v.category}.svg`, alt: `${v.brand} ${v.model} — illustration`, position: 0, credit: null }];
    plateN++;
    const created = await db.vehicle.create({
      data: {
        slug, brandId: brands[v.brand].id, categoryId: categories[v.category].id, model: v.model, version: v.version, year: v.year,
        dailyPrice: v.price * 100, deposit: (v.price >= 250 ? 5000 : v.price >= 100 ? 1500 : 800) * 100,
        fuel: v.fuel, transmission: v.transmission, seats: v.seats, doors: v.doors, luggage: v.luggage, powerHp: v.hp,
        rangeKm: v.range, consumption: v.consumption, co2: v.co2, color: v.color,
        plate: `${String.fromCharCode(65 + (plateN % 26))}${String.fromCharCode(65 + ((plateN * 7) % 26))}-${String(100 + plateN * 13).slice(-3)}-${String.fromCharCode(66 + ((plateN * 3) % 20))}${String.fromCharCode(66 + ((plateN * 5) % 20))}`,
        mileageKm: int(2000, 38000), minAge: v.minAge ?? 21, description: descriptionFor(v),
        features: [...FEATURES_BY_CAT[v.category], ...FEATURES_BASE], featured: Boolean(v.featured),
        images: { create: images },
      },
    });
    vehicles.push(created);
  }

  // Avis démo
  for (const v of vehicles) {
    const n = int(2, 5);
    for (let i = 0; i < n; i++) {
      const [title, body] = pick(REVIEW_SNIPPETS);
      await db.review.create({
        data: { vehicleId: v.id, authorName: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)[0]}.`, rating: rnd() > 0.2 ? 5 : 4, comment: `${title}. ${body}`, isDemo: true, createdAt: new Date(now.getTime() - int(5, 300) * day) },
      });
    }
  }

  await db.testimonial.createMany({
    data: [
      { name: 'Claire V.', city: 'Lyon', rating: 5, vehicle: 'Tesla Model 3', text: 'Retrait en cinq minutes à la gare, véhicule impeccable et facture claire. C’est la première fois qu’une location se passe aussi simplement.', position: 1 },
      { name: 'Mathieu R.', city: 'Paris', rating: 5, vehicle: 'Porsche 911 Carrera', text: 'Un week-end inoubliable. L’équipe m’a rappelé la veille pour tout préparer, et la voiture était exactement telle que sur le site.', position: 2 },
      { name: 'Famille Benali', city: 'Marseille', rating: 5, vehicle: 'Renault Espace', text: 'Sept places, un coffre immense et des sièges enfants installés à notre arrivée. Parfait pour nos vacances dans le Verdon.', position: 3 },
      { name: 'Élise M.', city: 'Bordeaux', rating: 4, vehicle: 'Peugeot 208', text: 'Réservation en moins de trois minutes et annulation sans friction quand mon train a changé. Je recommande.', position: 4 },
      { name: 'Jérôme T.', city: 'Nice', rating: 5, vehicle: 'Mercedes Classe E', text: 'Livrée à l’aéroport, la berline était d’une propreté irréprochable. Un vrai service premium, du début à la fin.', position: 5 },
    ],
  });

  // Maintenance
  const mnt = [
    ['Révision 30 000 km', -2, 1, 31000, 'DONE'], ['Remplacement plaquettes', 5, 6, 28000, 'PLANNED'], ['Contrôle technique', 12, 12, 7800, 'PLANNED'],
    ['Changement pneumatiques', 0, 1, 76000, 'IN_PROGRESS'], ['Révision annuelle', 20, 21, 42000, 'PLANNED'], ['Réparation carrosserie', -15, -12, 135000, 'DONE'],
    ['Vidange et filtres', 30, 30, 18000, 'PLANNED'], ['Mise à jour logicielle', 8, 8, 0, 'PLANNED'],
  ] as const;
  for (const [i, [type, s, e, cost, status]] of mnt.entries()) {
    const v = vehicles[(i * 5 + 2) % vehicles.length];
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + s));
    const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + e + 1));
    await db.maintenanceRecord.create({ data: { vehicleId: v.id, type, startsAt: start, endsAt: end, cost, status } });
  }

  // Historique de réservations (graphiques & démonstration)
  const busy = new Map<string, [number, number][]>();
  const invoiceCounters = new Map<number, number>();
  let created = 0;
  const weights = vehicles.flatMap((v, i) => Array(1 + (fleet[i].price < 100 ? 2 : fleet[i].featured ? 2 : 0)).fill(v));
  const maintenanceRanges = await db.maintenanceRecord.findMany();

  const makeReservation = async (user: (typeof customers)[number], startMs: number, hours: number, forced?: { vehicleId?: string; status?: 'CONFIRMED' | 'CANCELLED' }) => {
    const vehicle = forced?.vehicleId ? vehicles.find((x) => x.id === forced.vehicleId)! : pick(weights);
    const start = new Date(startMs);
    const end = new Date(startMs + hours * 3_600_000);
    const ranges = busy.get(vehicle.id) ?? [];
    if (ranges.some(([a, b]) => start.getTime() < b && end.getTime() > a)) return false;
    if (maintenanceRanges.some((m) => m.vehicleId === vehicle.id && start < m.endsAt && end > m.startsAt)) return false;
    ranges.push([start.getTime(), end.getTime()]);
    busy.set(vehicle.id, ranges);

    const insurance = pick(insurances);
    const chosen = extras.filter(() => rnd() < 0.25).map((e) => ({ e, q: 1 }));
    const pickup = pick(locations);
    const ret = rnd() < 0.85 ? pickup : pick(locations);
    const promo = rnd() < 0.18 ? promos[0] : null;
    const q = computeQuote({
      dailyPrice: vehicle.dailyPrice, deposit: vehicle.deposit, start, end, insuranceDailyPrice: insurance.dailyPrice,
      extras: chosen.map((c) => ({ price: c.e.price, pricingType: c.e.pricingType, quantity: c.q })), oneWay: pickup.id !== ret.id,
      promo: promo && rentalDays(start, end) >= promo.minDays ? promo : null,
    });
    const isPast = end < now;
    const isOngoing = start <= now && end >= now;
    let status: 'COMPLETED' | 'CANCELLED' | 'ACTIVE' | 'CONFIRMED' = isPast ? 'COMPLETED' : isOngoing ? 'ACTIVE' : 'CONFIRMED';
    if (forced?.status === 'CANCELLED' || (isPast && rnd() < 0.08)) status = 'CANCELLED';
    const createdAt = new Date(Math.min(now.getTime() - 3_600_000, startMs - int(2, 25) * day));
    const year = createdAt.getFullYear();

    const r = await db.reservation.create({
      data: {
        reference: uniqueRef(),
        userId: user.id, vehicleId: vehicle.id, pickupLocationId: pickup.id, returnLocationId: ret.id, startAt: start, endAt: end, status,
        insuranceId: insurance.id, promotionId: promo && q.promoDiscount ? promo.id : null,
        days: q.days, baseTotal: q.baseTotal, insuranceTotal: q.insuranceTotal, extrasTotal: q.extrasTotal, feesTotal: q.feesTotal,
        discountTotal: q.discountTotal, total: q.total, taxIncluded: q.taxIncluded, depositAmount: q.deposit,
        driverFirstName: user.firstName, driverLastName: user.lastName, driverEmail: user.email, driverPhone: user.phone ?? '+33 6 00 00 00 00',
        driverBirthDate: user.birthDate ?? new Date('1985-01-01'), driverLicense: user.licenseNumber ?? '123456789012',
        cancelledAt: status === 'CANCELLED' ? new Date(createdAt.getTime() + day) : null, createdAt,
        extras: { create: chosen.map((c) => ({ extraId: c.e.id, quantity: c.q, unitPrice: c.e.price, total: c.e.price * c.q * (c.e.pricingType === 'PER_DAY' ? q.days : 1) })) },
      },
    });
    const last4 = String(int(1000, 9999));
    await db.payment.create({ data: { reservationId: r.id, amount: q.total, status: 'SUCCEEDED', cardBrand: rnd() > 0.4 ? 'Visa' : 'Mastercard', last4, providerRef: `test_pi_seed${created}`, createdAt } });
    if (status === 'CANCELLED') {
      await db.payment.create({ data: { reservationId: r.id, amount: q.total, status: 'REFUNDED', method: 'refund', last4, createdAt: new Date(createdAt.getTime() + day) } });
    } else {
      const n = (invoiceCounters.get(year) ?? 0) + 1;
      invoiceCounters.set(year, n);
      await db.invoice.create({ data: { number: `F-${year}-${String(n).padStart(5, '0')}`, reservationId: r.id, total: q.total, issuedAt: createdAt } });
    }
    created++;
    return true;
  };

  // Historique pondéré (plus d'activité en été et récemment)
  let attempts = 0;
  while (created < 170 && attempts < 3000) {
    attempts++;
    const offsetDays = Math.floor(-380 + rnd() * rnd() * 450 + rnd() * 60);
    const startMs = now.getTime() + offsetDays * day + int(7, 19) * 3_600_000;
    const hours = pick([24, 48, 72, 72, 96, 120, 168, 240]) + (rnd() < 0.3 ? int(1, 5) : 0);
    await makeReservation(pick(customers), startMs, hours);
  }
  // Réservations de démonstration pour Camille (passée, en cours, à venir)
  const demoVehicles = ['peugeot-208', 'tesla-model-3', 'volkswagen-golf-8', 'renault-espace'].map((s) => vehicles.find((v) => v.slug === s)!);
  const demoPlans: [number, number, number][] = [[-60, 72, 0], [-9, 48, 1], [12, 96, 2], [34, 120, 3]];
  for (const [off, hours, idx] of demoPlans) {
    await makeReservation(camille, now.getTime() + off * day + 9 * 3_600_000, hours, { vehicleId: demoVehicles[idx].id });
  }
  // Le compteur de factures reprend après les factures de démonstration.
  await db.invoiceCounter.createMany({ data: [...invoiceCounters].map(([year, last]) => ({ year, last })) });
  await db.favorite.createMany({ data: ['porsche-911-carrera', 'tesla-model-y', 'alpine-a110'].map((s) => ({ userId: camille.id, vehicleId: vehicles.find((v) => v.slug === s)!.id })) });

  await db.contactMessage.createMany({
    data: [
      { name: 'Paul Lemaire', email: 'paul.lemaire@example.com', subject: 'Location longue durée', message: 'Bonjour, je recherche un véhicule pour trois mois dans le cadre d’une mission. Proposez-vous des tarifs adaptés ?', status: 'NEW' },
      { name: 'Nadia Karim', email: 'nadia.karim@example.com', subject: 'Retour tardif', message: 'Mon vol arrive à 23h45 : est-il possible de restituer le véhicule après la fermeture de l’agence ?', status: 'NEW' },
      { name: 'Olivier Brun', email: 'olivier.brun@example.com', subject: 'Facture entreprise', message: 'Pouvez-vous établir la facture au nom de ma société avec le numéro de TVA intracommunautaire ?', status: 'READ' },
      { name: 'Sandrine Poirier', email: 'sandrine.poirier@example.com', subject: 'Question sur la caution', message: 'La caution est-elle prélevée ou simplement bloquée sur ma carte ? Et sous quel délai est-elle libérée ?', status: 'ARCHIVED' },
    ],
  });
  await db.newsletterSubscriber.createMany({ data: ['lea.martin@example.com', 'hugo.petit@example.com', 'ines.roux@example.com'].map((email) => ({ email })) });

  const totals = await Promise.all([db.vehicle.count(), db.reservation.count(), db.user.count()]);
  const withPhotos = vehicles.filter((v) => (picks[v.slug] ?? []).length > 0).length;
  console.log(`Seed terminé : ${totals[0]} véhicules (${withPhotos} avec photos), ${totals[1]} réservations, ${totals[2]} utilisateurs.`);
  console.log(`Admin : ${DEMO_ACCOUNTS.admin.email} / ${adminPw.custom ? '(SEED_ADMIN_PASSWORD)' : adminPw.value}`);
  console.log(`Client : ${DEMO_ACCOUNTS.customer.email} / ${customerPw.custom ? '(SEED_CUSTOMER_PASSWORD)' : customerPw.value}`);
  void admin;
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => db.$disconnect());

