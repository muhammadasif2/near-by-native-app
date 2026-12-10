import { z } from 'zod';
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@/lib/constants';

export const email = z.string().trim().pipe(z.email('Enter a valid email address'));
export const password = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters`)
  .max(PASSWORD_MAX_LENGTH);
export const code = z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit code');
export const displayName = z.string().trim().min(2, 'Enter your name').max(60);

/** Only same-site paths, so a crafted link cannot send people elsewhere after sign-in. */
export const safeNext = (value) => (value && /^\/(?![/\\])/.test(value) ? value : '/');
