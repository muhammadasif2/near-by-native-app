'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { api } from '@/client/api';
import { code, email, password } from '@/client/forms';
import Field from '@/components/Field';

function RequestCode({ onSent }) {
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(z.object({ email })) });
  const send = useMutation({
    mutationFn: (values) => api.post('/auth/forgot-password', values),
    onSuccess: (_data, values) => onSent(values.email),
  });
  return (
    <form className="stack" noValidate onSubmit={handleSubmit((v) => send.mutate(v))}>
      <Field label="Email" error={errors.email}>
        <input type="email" autoComplete="email" {...register('email')} />
      </Field>
      {send.error && <p className="field-error">{send.error.message}</p>}
      <button type="submit" className="button primary" disabled={send.isPending}>
        Email me a code
      </button>
    </form>
  );
}

function Reset({ address }) {
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(z.object({ code, password })),
  });
  const reset = useMutation({ mutationFn: (v) => api.post('/auth/reset-password', { email: address, ...v }) });
  if (reset.isSuccess) {
    return (
      <p>
        Your password was changed. <Link href="/login">Sign in</Link>
      </p>
    );
  }
  return (
    <form className="stack" noValidate onSubmit={handleSubmit((v) => reset.mutate(v))}>
      <p>If {address} has an account, a 6-digit code is on its way. It expires in 30 minutes.</p>
      <Field label="Code" error={errors.code}>
        <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} {...register('code')} />
      </Field>
      <Field label="New password" error={errors.password}>
        <input type="password" autoComplete="new-password" {...register('password')} />
      </Field>
      {reset.error && <p className="field-error">{reset.error.message}</p>}
      <button type="submit" className="button primary" disabled={reset.isPending}>
        Set new password
      </button>
    </form>
  );
}

export default function ForgotPasswordPage() {
  const [address, setAddress] = useState(null);
  return (
    <div className="page narrow">
      <h1>Reset your password</h1>
      {address ? <Reset address={address} /> : <RequestCode onSent={setAddress} />}
    </div>
  );
}
