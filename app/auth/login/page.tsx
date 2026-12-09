'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [error, setError] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setStatus('sending');
    setError('');

    const supabase = createClient();
    const { error: err } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (err) {
      setStatus('error');
      setError(err.message);
    } else {
      setStatus('sent');
    }
  }

  return (
    <div className="max-w-sm mx-auto py-8 space-y-4">
      <h1 className="text-xl font-medium">Sign in</h1>
      <p className="text-sm text-fg-muted">
        Enter your email. We&apos;ll send you a link to sign in. No password.
      </p>

      {status === 'sent' ? (
        <div className="rounded-md bg-success-bg text-success-fg p-4 text-sm">
          Check your email for a sign-in link.
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          <input
            type="email"
            required
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full"
            disabled={status === 'sending'}
          />
          <button
            type="submit"
            disabled={status === 'sending'}
            className="w-full px-4 py-2 rounded-md bg-fg text-bg text-sm font-medium disabled:opacity-50"
          >
            {status === 'sending' ? 'Sending…' : 'Send link'}
          </button>
          {error && <div className="text-sm text-danger-fg">{error}</div>}
        </form>
      )}
    </div>
  );
}
