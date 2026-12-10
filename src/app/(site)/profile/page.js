'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { api } from '@/client/api';
import { code, displayName } from '@/client/forms';
import { useAuthActions, useSession } from '@/client/hooks';
import Field from '@/components/Field';
import { Skeletons } from '@/components/States';
import { STAFF_ROLES } from '@/lib/constants';

const profileSchema = z.object({
  displayName,
  phone: z.string().trim().regex(/^$|^\+?[0-9 ()-]{6,20}$/, 'Enter a valid phone number'),
});

function VerifyEmail() {
  const client = useQueryClient();
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(z.object({ code })) });
  const verify = useMutation({
    mutationFn: (v) => api.post('/auth/verify-email', v),
    onSuccess: (user) => client.setQueryData(['session'], user),
  });
  const resend = useMutation({ mutationFn: () => api.post('/auth/resend-verification') });
  return (
    <form className="card stack" noValidate onSubmit={handleSubmit((v) => verify.mutate(v))}>
      <strong>Verify your email</strong>
      <Field label="6-digit code from your email" error={errors.code}>
        <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} {...register('code')} />
      </Field>
      {(verify.error || resend.error) && <p className="field-error">{(verify.error ?? resend.error).message}</p>}
      <button type="submit" className="button primary" disabled={verify.isPending}>
        Verify
      </button>
      <button type="button" className="link" onClick={() => resend.mutate()} disabled={resend.isPending}>
        {resend.isSuccess ? 'Code sent' : 'Send a new code'}
      </button>
    </form>
  );
}

function ProfileForm({ user }) {
  const client = useQueryClient();
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { displayName: user.displayName, phone: user.phone ?? '' },
  });
  const save = useMutation({
    mutationFn: (v) => api.patch('/users/me', v),
    onSuccess: (updated) => client.setQueryData(['session'], updated),
  });
  return (
    <form className="stack" noValidate onSubmit={handleSubmit((v) => save.mutate(v))}>
      <Field label="Name" error={errors.displayName}>
        <input autoComplete="name" {...register('displayName')} />
      </Field>
      <Field label="Phone (optional)" error={errors.phone}>
        <input type="tel" autoComplete="tel" {...register('phone')} />
      </Field>
      {save.error && <p className="field-error">{save.error.message}</p>}
      {save.isSuccess && <p role="status">Saved.</p>}
      <button type="submit" className="button primary" disabled={save.isPending}>
        Save changes
      </button>
    </form>
  );
}

export default function ProfilePage() {
  const { user, loading } = useSession();
  const { signedOut } = useAuthActions();
  const router = useRouter();
  const logout = useMutation({
    mutationFn: () => api.post('/auth/logout'),
    onSuccess: () => {
      signedOut();
      router.push('/');
    },
  });

  if (loading) return <div className="page"><Skeletons count={3} /></div>;
  if (!user) {
    return (
      <div className="page">
        <p>
          <Link href="/login?next=/profile">Sign in</Link> to see your profile.
        </p>
      </div>
    );
  }
  return (
    <div className="page narrow">
      <h1>Your profile</h1>
      <p className="muted">{user.email}</p>
      {!user.emailVerified && <VerifyEmail />}
      <ProfileForm user={user} />
      {STAFF_ROLES.includes(user.role) && (
        <p>
          <Link href="/admin">Open the admin dashboard</Link>
        </p>
      )}
      <button type="button" className="button" onClick={() => logout.mutate()} disabled={logout.isPending}>
        Sign out
      </button>
    </div>
  );
}
