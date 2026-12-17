export type FleetEntry = {
  brand: string;
  model: string;
  version: string;
  year: number;
  category: 'economy' | 'compact' | 'suv' | 'luxury' | 'sport' | 'electric' | 'family';
  price: number; // € TTC / jour
  fuel: 'PETROL' | 'DIESEL' | 'HYBRID' | 'PLUGIN_HYBRID' | 'ELECTRIC';
  transmission: 'MANUAL' | 'AUTOMATIC';
  seats: number;
  doors: number;
  luggage: number;
  hp: number;
  range?: number;
  consumption?: string;
  co2?: number;
  color: string;
  query: string; // requête de recherche pour les photos
  must: string[]; // mots devant figurer dans le titre du fichier
  blurb: string;
  featured?: boolean;
  minAge?: number;
};

export const fleet: FleetEntry[] = [
  // ——— Citadines & économiques
  { brand: 'Fiat', model: '500', version: 'Hybrid Dolcevita', year: 2024, category: 'economy', price: 39, fuel: 'HYBRID', transmission: 'MANUAL', seats: 4, doors: 3, luggage: 1, hp: 70, consumption: '4,9 L/100 km', co2: 111, color: 'Blanc Gelato', query: 'Fiat 500 Hybrid', must: ['fiat', '500'], blurb: 'L’icône italienne, idéale pour se faufiler en centre-ville et se garer partout.' },
  { brand: 'Citroën', model: 'C3', version: 'PureTech 83 Shine', year: 2024, category: 'economy', price: 36, fuel: 'PETROL', transmission: 'MANUAL', seats: 5, doors: 5, luggage: 2, hp: 83, consumption: '5,6 L/100 km', co2: 127, color: 'Gris Platinium', query: 'Citroën C3 2024', must: ['c3'], blurb: 'Confortable et sobre, une citadine généreuse en espace pour vos déplacements du quotidien.' },
  { brand: 'Peugeot', model: '208', version: 'PureTech 100 Allure', year: 2024, category: 'economy', price: 42, fuel: 'PETROL', transmission: 'MANUAL', seats: 5, doors: 5, luggage: 2, hp: 100, consumption: '5,3 L/100 km', co2: 120, color: 'Jaune Faro', query: 'Peugeot 208 II', must: ['208'], blurb: 'Design félin et i-Cockpit 3D : la polyvalente la plus appréciée de nos clients.', featured: true },
  { brand: 'Renault', model: 'Clio V', version: 'E-Tech Full Hybrid 145', year: 2024, category: 'economy', price: 44, fuel: 'HYBRID', transmission: 'AUTOMATIC', seats: 5, doors: 5, luggage: 2, hp: 145, consumption: '4,6 L/100 km', co2: 104, color: 'Bleu Iron', query: 'Renault Clio V', must: ['clio'], blurb: 'Hybride automatique et ultra-économe, parfaite pour la ville comme pour la route.' },
  { brand: 'Dacia', model: 'Sandero', version: 'Stepway TCe 110', year: 2024, category: 'economy', price: 34, fuel: 'PETROL', transmission: 'MANUAL', seats: 5, doors: 5, luggage: 2, hp: 110, consumption: '5,8 L/100 km', co2: 131, color: 'Vert Cèdre', query: 'Dacia Sandero Stepway', must: ['sandero'], blurb: 'Le meilleur rapport équipement-prix du marché, avec une garde au sol relevée.' },

  // ——— Compactes
  { brand: 'Volkswagen', model: 'Golf 8', version: '1.5 eTSI 150 Style', year: 2024, category: 'compact', price: 58, fuel: 'HYBRID', transmission: 'AUTOMATIC', seats: 5, doors: 5, luggage: 3, hp: 150, consumption: '5,2 L/100 km', co2: 118, color: 'Gris Dauphin', query: 'Volkswagen Golf VIII', must: ['golf'], blurb: 'La référence des compactes : finition irréprochable et boîte DSG fluide.', featured: true },
  { brand: 'Peugeot', model: '308', version: 'Hybrid 180 GT', year: 2024, category: 'compact', price: 62, fuel: 'PLUGIN_HYBRID', transmission: 'AUTOMATIC', seats: 5, doors: 5, luggage: 3, hp: 180, range: 60, consumption: '1,4 L/100 km', co2: 31, color: 'Gris Artense', query: 'Peugeot 308 III', must: ['308'], blurb: 'Hybride rechargeable : 60 km en tout électrique pour vos trajets urbains.' },
  { brand: 'Renault', model: 'Mégane', version: 'TCe 140 Techno', year: 2023, category: 'compact', price: 52, fuel: 'PETROL', transmission: 'AUTOMATIC', seats: 5, doors: 5, luggage: 3, hp: 140, consumption: '5,9 L/100 km', co2: 133, color: 'Blanc Nacré', query: 'Renault Mégane IV', must: ['gane'], blurb: 'Une compacte accueillante, silencieuse et dotée d’un écran vertical moderne.' },
  { brand: 'Toyota', model: 'Corolla', version: 'Hybride 140 Design', year: 2024, category: 'compact', price: 56, fuel: 'HYBRID', transmission: 'AUTOMATIC', seats: 5, doors: 5, luggage: 3, hp: 140, consumption: '4,5 L/100 km', co2: 102, color: 'Rouge Passion', query: 'Toyota Corolla E210', must: ['corolla'], blurb: 'La fiabilité Toyota en hybride : sobriété record et zéro contrainte de recharge.' },

  // ——— SUV
  { brand: 'Peugeot', model: '3008', version: 'Hybrid 136 GT', year: 2024, category: 'suv', price: 79, fuel: 'HYBRID', transmission: 'AUTOMATIC', seats: 5, doors: 5, luggage: 4, hp: 136, consumption: '5,0 L/100 km', co2: 113, color: 'Vert Olivine', query: 'Peugeot 3008 III', must: ['3008'], blurb: 'Un SUV audacieux au cockpit panoramique, taillé pour les longs trajets.' },
  { brand: 'Renault', model: 'Captur', version: 'E-Tech 145 Techno', year: 2024, category: 'suv', price: 59, fuel: 'HYBRID', transmission: 'AUTOMATIC', seats: 5, doors: 5, luggage: 3, hp: 145, consumption: '4,8 L/100 km', co2: 108, color: 'Orange Valencia', query: 'Renault Captur II', must: ['captur'], blurb: 'Le crossover urbain coloré, avec banquette coulissante et coffre modulable.' },
  { brand: 'Toyota', model: 'RAV4', version: 'Hybride 222 Dynamic', year: 2024, category: 'suv', price: 89, fuel: 'HYBRID', transmission: 'AUTOMATIC', seats: 5, doors: 5, luggage: 4, hp: 222, consumption: '5,6 L/100 km', co2: 127, color: 'Gris Titane', query: 'Toyota RAV4 XA50', must: ['rav4'], blurb: 'Robuste et polyvalent, avec transmission intégrale électrique pour toutes les routes.' },
  { brand: 'Volkswagen', model: 'Tiguan', version: '2.0 TDI 150 R-Line', year: 2024, category: 'suv', price: 84, fuel: 'DIESEL', transmission: 'AUTOMATIC', seats: 5, doors: 5, luggage: 4, hp: 150, consumption: '5,7 L/100 km', co2: 150, color: 'Noir Profond', query: 'Volkswagen Tiguan II', must: ['tiguan'], blurb: 'Un SUV raffiné et spacieux, redoutable sur autoroute grâce à son diesel sobre.' },
  { brand: 'Land Rover', model: 'Range Rover Evoque', version: 'P200 MHEV Dynamic SE', year: 2024, category: 'suv', price: 139, fuel: 'HYBRID', transmission: 'AUTOMATIC', seats: 5, doors: 5, luggage: 3, hp: 204, consumption: '7,2 L/100 km', co2: 163, color: 'Blanc Fuji', query: 'Range Rover Evoque', must: ['evoque'], blurb: 'L’élégance British en format compact : silhouette sculpturale et intérieur cuir.', featured: true },
  { brand: 'Audi', model: 'Q5', version: '40 TDI quattro S line', year: 2024, category: 'suv', price: 119, fuel: 'DIESEL', transmission: 'AUTOMATIC', seats: 5, doors: 5, luggage: 4, hp: 204, consumption: '6,3 L/100 km', co2: 165, color: 'Gris Daytona', query: 'Audi Q5 FY', must: ['q5'], blurb: 'Transmission quattro, habitacle premium et virtual cockpit : le SUV de référence.' },
  { brand: 'BMW', model: 'X3', version: 'xDrive20d M Sport', year: 2024, category: 'suv', price: 129, fuel: 'DIESEL', transmission: 'AUTOMATIC', seats: 5, doors: 5, luggage: 4, hp: 190, consumption: '6,0 L/100 km', co2: 158, color: 'Bleu Phytonic', query: 'BMW X3 G01', must: ['x3'], blurb: 'Dynamisme typiquement BMW et confort de voyage pour toute la famille.' },

  // ——— Berlines de luxe
  { brand: 'Mercedes-Benz', model: 'Classe E', version: 'E 220 d AMG Line', year: 2024, category: 'luxury', price: 149, fuel: 'DIESEL', transmission: 'AUTOMATIC', seats: 5, doors: 4, luggage: 3, hp: 197, consumption: '5,3 L/100 km', co2: 139, color: 'Noir Obsidienne', query: 'Mercedes-Benz E-Class W214', must: ['e-class', 'w214'], blurb: 'La berline d’affaires par excellence : silence de roulement et technologie MBUX.', minAge: 25 },
  { brand: 'BMW', model: 'Série 5', version: '520d xDrive M Sport', year: 2024, category: 'luxury', price: 155, fuel: 'DIESEL', transmission: 'AUTOMATIC', seats: 5, doors: 4, luggage: 3, hp: 197, consumption: '5,4 L/100 km', co2: 142, color: 'Gris Brooklyn', query: 'BMW 5 Series G60', must: ['g60', '5 series'], blurb: 'Allure athlétique et habitacle digital : le plaisir de conduire version grand tourisme.', minAge: 25 },
  { brand: 'Audi', model: 'A6', version: '40 TDI S tronic Avus', year: 2024, category: 'luxury', price: 145, fuel: 'DIESEL', transmission: 'AUTOMATIC', seats: 5, doors: 4, luggage: 3, hp: 204, consumption: '5,6 L/100 km', co2: 147, color: 'Argent Florett', query: 'Audi A6 C8', must: ['a6'], blurb: 'Raffinement technologique et finitions d’orfèvre pour des trajets sans fatigue.', minAge: 25 },
  { brand: 'Mercedes-Benz', model: 'Classe S', version: 'S 350 d 4MATIC Limousine', year: 2024, category: 'luxury', price: 289, fuel: 'DIESEL', transmission: 'AUTOMATIC', seats: 5, doors: 4, luggage: 3, hp: 286, consumption: '6,9 L/100 km', co2: 181, color: 'Noir Obsidienne', query: 'Mercedes-Benz S-Class W223', must: ['s-class', 'w223'], blurb: 'Le sommet du luxe automobile : sièges massants, suspension pneumatique et sérénité absolue.', featured: true, minAge: 28 },
  { brand: 'Porsche', model: 'Panamera', version: '4 E-Hybrid', year: 2024, category: 'luxury', price: 329, fuel: 'PLUGIN_HYBRID', transmission: 'AUTOMATIC', seats: 4, doors: 5, luggage: 3, hp: 470, range: 55, consumption: '2,0 L/100 km', co2: 45, color: 'Gris Craie', query: 'Porsche Panamera 971', must: ['panamera'], blurb: 'Le grand tourisme selon Porsche : performances de sportive et confort de limousine.', minAge: 28 },

  // ——— Sportives
  { brand: 'Porsche', model: '911 Carrera', version: 'Carrera S PDK', year: 2024, category: 'sport', price: 499, fuel: 'PETROL', transmission: 'AUTOMATIC', seats: 4, doors: 2, luggage: 1, hp: 450, consumption: '10,2 L/100 km', co2: 232, color: 'Bleu Gentiane', query: 'Porsche 911 992 Carrera', must: ['911', '992'], blurb: 'Le mythe, sans compromis. Six cylindres à plat, traction arrière et sensations pures.', featured: true, minAge: 30 },
  { brand: 'Alpine', model: 'A110', version: 'GT 300', year: 2023, category: 'sport', price: 289, fuel: 'PETROL', transmission: 'AUTOMATIC', seats: 2, doors: 2, luggage: 1, hp: 300, consumption: '7,0 L/100 km', co2: 159, color: 'Bleu Alpine', query: 'Alpine A110', must: ['alpine', 'a110'], blurb: 'Légère, agile, 100 % française. Le bonheur de conduire sur routes sinueuses.', minAge: 25 },
  { brand: 'BMW', model: 'M4', version: 'Competition xDrive', year: 2024, category: 'sport', price: 389, fuel: 'PETROL', transmission: 'AUTOMATIC', seats: 4, doors: 2, luggage: 2, hp: 510, consumption: '10,0 L/100 km', co2: 226, color: 'Vert Isle of Man', query: 'BMW M4 G82', must: ['m4', 'g82'], blurb: 'Coupé survitaminé : 510 ch, calandre iconique et châssis redoutable.', minAge: 28 },
  { brand: 'Mercedes-Benz', model: 'AMG GT', version: '63 S E Performance 4MATIC+', year: 2024, category: 'sport', price: 679, fuel: 'PLUGIN_HYBRID', transmission: 'AUTOMATIC', seats: 4, doors: 2, luggage: 2, hp: 816, range: 12, consumption: '7,6 L/100 km', co2: 171, color: 'Gris Magno', query: 'Mercedes-AMG GT 63 X290', must: ['amg gt'], blurb: 'V8 biturbo et assistance électrique : la grande sportive allemande au sommet.', minAge: 30 },
  { brand: 'Audi', model: 'R8', version: 'V10 performance quattro', year: 2023, category: 'sport', price: 749, fuel: 'PETROL', transmission: 'AUTOMATIC', seats: 2, doors: 2, luggage: 1, hp: 620, consumption: '13,4 L/100 km', co2: 305, color: 'Rouge Tango', query: 'Audi R8 V10 Typ 4S', must: ['r8'], blurb: 'Un V10 atmosphérique à 8 700 tr/min : l’une des dernières supercars de ce type.', minAge: 30 },

  // ——— Électriques
  { brand: 'Tesla', model: 'Model 3', version: 'Propulsion', year: 2024, category: 'electric', price: 89, fuel: 'ELECTRIC', transmission: 'AUTOMATIC', seats: 5, doors: 4, luggage: 3, hp: 283, range: 513, color: 'Blanc Nacré', query: 'Tesla Model 3 Highland', must: ['model 3'], blurb: 'Autonomie record et conduite fluide. Accès au réseau Superchargeur inclus.', featured: true },
  { brand: 'Tesla', model: 'Model Y', version: 'Grande Autonomie', year: 2024, category: 'electric', price: 109, fuel: 'ELECTRIC', transmission: 'AUTOMATIC', seats: 5, doors: 5, luggage: 4, hp: 514, range: 568, color: 'Gris Stealth', query: 'Tesla Model Y', must: ['model y'], blurb: 'Le SUV électrique le plus vendu d’Europe, avec un immense coffre et un toit vitré.' },
  { brand: 'Renault', model: '5 E-Tech', version: 'Iconic Five 52 kWh', year: 2024, category: 'electric', price: 64, fuel: 'ELECTRIC', transmission: 'AUTOMATIC', seats: 4, doors: 5, luggage: 2, hp: 150, range: 410, color: 'Jaune Pop', query: 'Renault 5 E-Tech', must: ['5', 'e-tech'], blurb: 'La légende revisitée en électrique : look rétro et plaisir de conduite immédiat.' },
  { brand: 'Peugeot', model: 'e-208', version: 'GT 51 kWh', year: 2024, category: 'electric', price: 59, fuel: 'ELECTRIC', transmission: 'AUTOMATIC', seats: 5, doors: 5, luggage: 2, hp: 156, range: 400, color: 'Gris Selenium', query: 'Peugeot e-208', must: ['208'], blurb: 'Électrique, agile et silencieuse : l’entrée idéale dans la mobilité zéro émission.' },
  { brand: 'Volkswagen', model: 'ID.3', version: 'Pro S 77 kWh', year: 2024, category: 'electric', price: 69, fuel: 'ELECTRIC', transmission: 'AUTOMATIC', seats: 5, doors: 5, luggage: 3, hp: 204, range: 545, color: 'Bleu Lunar', query: 'Volkswagen ID.3', must: ['id.3', 'id3'], blurb: 'Habitabilité de compacte, autonomie de routière : parfaite pour les week-ends.' },
  { brand: 'Porsche', model: 'Taycan', version: '4S Performance Battery Plus', year: 2024, category: 'electric', price: 349, fuel: 'ELECTRIC', transmission: 'AUTOMATIC', seats: 4, doors: 4, luggage: 2, hp: 571, range: 504, color: 'Noir Jet', query: 'Porsche Taycan', must: ['taycan'], blurb: 'Une sportive 100 % électrique : accélérations fulgurantes et recharge ultra-rapide 800 V.', minAge: 28 },

  // ——— Familiales & monospaces
  { brand: 'Renault', model: 'Espace', version: 'E-Tech Full Hybrid 200 Techno', year: 2024, category: 'family', price: 99, fuel: 'HYBRID', transmission: 'AUTOMATIC', seats: 7, doors: 5, luggage: 4, hp: 200, consumption: '5,2 L/100 km', co2: 118, color: 'Gris Schiste', query: 'Renault Espace VI', must: ['espace'], blurb: 'Sept places modulables et toit panoramique : le voyage en famille sans compromis.' },
  { brand: 'Volkswagen', model: 'Multivan', version: 'T7 eHybrid', year: 2024, category: 'family', price: 169, fuel: 'PLUGIN_HYBRID', transmission: 'AUTOMATIC', seats: 7, doors: 5, luggage: 5, hp: 218, range: 50, consumption: '1,6 L/100 km', co2: 36, color: 'Bleu Nuit', query: 'Volkswagen Multivan T7', must: ['multivan', 't7'], blurb: 'Le monospace premium : sièges pivotants, table modulable et grand confort.' },
  { brand: 'Peugeot', model: '5008', version: 'Hybrid 136 GT', year: 2024, category: 'family', price: 94, fuel: 'HYBRID', transmission: 'AUTOMATIC', seats: 7, doors: 5, luggage: 4, hp: 136, consumption: '5,2 L/100 km', co2: 118, color: 'Gris Obsession', query: 'Peugeot 5008 III', must: ['5008'], blurb: 'Un SUV 7 places au design affirmé, avec trois sièges individuels à l’arrière.' },
  { brand: 'Dacia', model: 'Jogger', version: 'Hybrid 140 Extreme', year: 2024, category: 'family', price: 64, fuel: 'HYBRID', transmission: 'AUTOMATIC', seats: 7, doors: 5, luggage: 3, hp: 140, consumption: '4,8 L/100 km', co2: 109, color: 'Beige Dune', query: 'Dacia Jogger', must: ['jogger'], blurb: 'Sept places à prix malin : la famille nombreuse voyage sans se ruiner.' },
  { brand: 'Mercedes-Benz', model: 'Classe V', version: 'V 250 d Avantgarde Long', year: 2024, category: 'family', price: 199, fuel: 'DIESEL', transmission: 'AUTOMATIC', seats: 8, doors: 5, luggage: 5, hp: 190, consumption: '7,2 L/100 km', co2: 189, color: 'Noir Cavansite', query: 'Mercedes-Benz V-Class W447', must: ['v-class', 'v class', 'w447'], blurb: 'Huit places en cuir, portes coulissantes électriques : idéal pour les groupes et les événements.', minAge: 25 },
];

export const slugify = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

export const vehicleSlug = (v: FleetEntry) => slugify(`${v.brand} ${v.model}`);
