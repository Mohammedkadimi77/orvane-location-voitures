import { z } from 'zod';

const trimmed = (min = 1, max = 120, label = 'Ce champ') =>
  z.string().trim().min(min, `${label} est requis`).max(max, `${label} est trop long`);

export const emailSchema = z.string().trim().toLowerCase().email('Adresse e-mail invalide').max(160);

export const passwordSchema = z
  .string()
  .min(10, 'Au moins 10 caractères')
  .max(100)
  .regex(/[A-Za-z]/, 'Au moins une lettre')
  .regex(/\d/, 'Au moins un chiffre');

export const phoneSchema = z
  .string()
  .trim()
  .regex(/^(\+|00)?[0-9 .()-]{9,18}$/, 'Numéro de téléphone invalide');

export const registerSchema = z
  .object({
    firstName: trimmed(1, 60, 'Le prénom'),
    lastName: trimmed(1, 60, 'Le nom'),
    email: emailSchema,
    password: passwordSchema,
    confirm: z.string(),
    terms: z.literal('on', { error: 'Vous devez accepter les conditions générales' }),
  })
  .refine((d) => d.password === d.confirm, { path: ['confirm'], message: 'Les mots de passe ne correspondent pas' });

export const loginSchema = z.object({ email: emailSchema, password: z.string().min(1, 'Mot de passe requis') });

export const forgotSchema = z.object({ email: emailSchema });

export const resetSchema = z
  .object({ token: z.string().min(20), password: passwordSchema, confirm: z.string() })
  .refine((d) => d.password === d.confirm, { path: ['confirm'], message: 'Les mots de passe ne correspondent pas' });

export const profileSchema = z.object({
  firstName: trimmed(1, 60, 'Le prénom'),
  lastName: trimmed(1, 60, 'Le nom'),
  phone: z.union([phoneSchema, z.literal('')]).optional(),
  birthDate: z.union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.literal('')]).optional(),
  licenseNumber: z.string().trim().max(30).optional(),
});

export const passwordChangeSchema = z
  .object({ current: z.string().min(1, 'Requis'), password: passwordSchema, confirm: z.string() })
  .refine((d) => d.password === d.confirm, { path: ['confirm'], message: 'Les mots de passe ne correspondent pas' });

export const contactSchema = z.object({
  name: trimmed(2, 80, 'Le nom'),
  email: emailSchema,
  subject: trimmed(3, 120, 'L’objet'),
  message: z.string().trim().min(20, 'Votre message doit contenir au moins 20 caractères').max(4000),
  website: z.string().max(0).optional(), // champ piège anti-spam
});

export const newsletterSchema = z.object({ email: emailSchema });

export const driverSchema = z.object({
  firstName: trimmed(1, 60, 'Le prénom'),
  lastName: trimmed(1, 60, 'Le nom'),
  email: emailSchema,
  phone: phoneSchema,
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date de naissance invalide'),
  license: z.string().trim().min(5, 'Numéro de permis invalide').max(30),
});

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

export const bookingSchema = z.object({
  vehicleId: z.string().min(1),
  pickupLocationId: z.string().min(1),
  returnLocationId: z.string().min(1),
  startDate: isoDate,
  startTime: hhmm,
  endDate: isoDate,
  endTime: hhmm,
  insuranceId: z.string().min(1),
  extras: z.array(z.object({ id: z.string(), quantity: z.number().int().min(1).max(5) })).max(10),
  promoCode: z.string().trim().max(30).optional(),
  driver: driverSchema,
  notes: z.string().trim().max(500).optional(),
});
export type BookingInput = z.infer<typeof bookingSchema>;

export const cardSchema = z.object({
  number: z.string().transform((s) => s.replace(/\s/g, '')).pipe(z.string().regex(/^\d{13,19}$/, 'Numéro de carte invalide')),
  name: trimmed(2, 80, 'Le titulaire'),
  expiry: z.string().regex(/^(0[1-9]|1[0-2])\s?\/\s?\d{2}$/, 'Format MM/AA'),
  cvc: z.string().regex(/^\d{3,4}$/, 'Cryptogramme invalide'),
});
export type CardInput = z.infer<typeof cardSchema>;

export const vehicleAdminSchema = z.object({
  brandName: trimmed(1, 40, 'La marque'),
  model: trimmed(1, 60, 'Le modèle'),
  version: z.string().trim().max(80).optional(),
  year: z.coerce.number().int().min(2000).max(2100),
  categoryId: z.string().min(1),
  dailyPrice: z.coerce.number().min(1, 'Prix invalide').max(5000),
  deposit: z.coerce.number().min(0).max(20000),
  fuel: z.enum(['PETROL', 'DIESEL', 'HYBRID', 'PLUGIN_HYBRID', 'ELECTRIC']),
  transmission: z.enum(['MANUAL', 'AUTOMATIC']),
  seats: z.coerce.number().int().min(1).max(9),
  doors: z.coerce.number().int().min(2).max(5),
  luggage: z.coerce.number().int().min(0).max(8),
  powerHp: z.coerce.number().int().min(20).max(2000),
  rangeKm: z.union([z.coerce.number().int().min(1).max(1500), z.literal('')]).optional(),
  color: trimmed(1, 40, 'La couleur'),
  plate: z.string().trim().min(4, 'Immatriculation invalide').max(12),
  mileageKm: z.coerce.number().int().min(0).max(1_000_000),
  minAge: z.coerce.number().int().min(18).max(40),
  description: z.string().trim().min(10, 'Description trop courte').max(1500),
  features: z.string().trim().max(1500).optional(),
  status: z.enum(['ACTIVE', 'INACTIVE']),
  featured: z.string().optional(),
});

export const promotionSchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,20}$/, '3 à 20 caractères (A-Z, 0-9, - _)'),
  label: trimmed(3, 80, 'Le libellé'),
  description: trimmed(3, 200, 'La description'),
  type: z.enum(['PERCENT', 'FIXED']),
  value: z.coerce.number().min(1, 'Valeur invalide').max(100000),
  minDays: z.coerce.number().int().min(1).max(60),
  startsAt: isoDate,
  endsAt: isoDate,
  maxUses: z.union([z.coerce.number().int().min(1), z.literal('')]).optional(),
  active: z.string().optional(),
  highlight: z.string().optional(),
});

export const maintenanceSchema = z.object({
  vehicleId: z.string().min(1),
  type: trimmed(2, 80, 'Le type'),
  startsAt: isoDate,
  endsAt: isoDate,
  cost: z.coerce.number().min(0).max(100000),
  notes: z.string().trim().max(500).optional(),
  status: z.enum(['PLANNED', 'IN_PROGRESS', 'DONE']),
});
