import { z } from 'zod';

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  AUTH_SECRET: z.string().min(32, 'AUTH_SECRET doit contenir au moins 32 caractères'),
  APP_URL: z.string().url().default('http://localhost:3000'),
});

let cached: z.infer<typeof schema> | undefined;

/** Variables d'environnement validées (échoue tôt avec un message clair). */
export function env() {
  cached ??= schema.parse(process.env);
  return cached;
}
