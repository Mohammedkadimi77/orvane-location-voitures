import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

export const slugify = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

export function pluralize(n: number, one: string, many: string) {
  return `${n} ${n > 1 ? many : one}`;
}
