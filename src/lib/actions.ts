import { ZodError } from 'zod';

export type ActionState<T = unknown> = {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  data?: T;
};

export const ok = <T = undefined>(message?: string, data?: T): ActionState<T> => ({ ok: true, message, data });
export const fail = (message: string, fieldErrors?: ActionState['fieldErrors']): ActionState<never> => ({ ok: false, message, fieldErrors });

/** Convertit n'importe quelle erreur en état d'action FR, sans fuite de détails internes. */
export function toActionError(e: unknown): ActionState<never> {
  if (e instanceof ZodError) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of e.issues) (fieldErrors[String(issue.path[0] ?? '_')] ??= []).push(issue.message);
    return { ok: false, message: 'Veuillez corriger les champs signalés.', fieldErrors };
  }
  if (e instanceof AppError) return { ok: false, message: e.message };
  if (e && typeof e === 'object' && 'digest' in e && String((e as { digest: unknown }).digest).startsWith('NEXT_REDIRECT')) throw e;
  console.error(e);
  return { ok: false, message: 'Une erreur est survenue. Veuillez réessayer.' };
}

/** Erreur métier dont le message est destiné à l'utilisateur. */
export class AppError extends Error {
  constructor(message: string, public code = 'APP_ERROR') {
    super(message);
  }
}
