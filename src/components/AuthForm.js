'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { api } from '@/client/api';
import { displayName, email, password, safeNext } from '@/client/forms';
import { useAuthActions } from '@/client/hooks';
import Field from './Field';

const schemas = {
  login: z.object({ email, password: z.string().min(1, 'Enter your password') }),
  register: z.object({ displayName, email, password }),
};

export default function AuthForm({ mode }) {
  const router = useRouter();
  const next = safeNext(useSearchParams().get('next'));
  const { signedIn } = useAuthActions();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schemas[mode]) });
  const submit = useMutation({
    mutationFn: (values) => api.post(`/auth/${mode}`, values),
    onSuccess: (user) => {
      signedIn(user);
      router.replace(next);
    },
  });
  const creating = mode === 'register';
  const query = next === '/' ? '' : `?next=${encodeURIComponent(next)}`;

  return (
    <div className="page narrow">
      <h1>{creating ? 'Create your account' : 'Welcome back'}</h1>
      <p className="muted">You only need an account to save places and write reviews.</p>
      <form className="stack" noValidate onSubmit={handleSubmit((values) => submit.mutate(values))}>
        {creating && (
          <Field label="Name" error={errors.displayName}>
            <input autoComplete="name" {...register('displayName')} />
          </Field>
        )}
        <Field label="Email" error={errors.email}>
          <input type="email" autoComplete="email" {...register('email')} />
        </Field>
        <Field label="Password" error={errors.password}>
          <input type="password" autoComplete={creating ? 'new-password' : 'current-password'} {...register('password')} />
        </Field>
        {submit.error && <p className="field-error" role="alert">{submit.error.message}</p>}
        <button type="submit" className="button primary block" disabled={submit.isPending}>
          {creating ? 'Create account' : 'Sign in'}
        </button>
      </form>
      {creating ? (
        <p>
          By creating an account you accept the <Link href="/terms">Terms</Link> and{' '}
          <Link href="/privacy">Privacy Policy</Link>. Already registered?{' '}
          <Link href={`/login${query}`}>Sign in</Link>
        </p>
      ) : (
        <p>
          <Link href="/forgot-password">Forgot password?</Link> · <Link href={`/register${query}`}>Create an account</Link>
        </p>
      )}
    </div>
  );
}
