'use client';

import { useState, useTransition } from 'react';
import { deleteEvent } from '@/app/actions';

export default function DeleteEventButton({ adminCode }: { adminCode: string }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState('');

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="text-sm text-fg-muted hover:text-danger-fg"
      >
        Delete this event
      </button>
    );
  }

  return (
    <div className="rounded-md border border-danger/40 bg-danger-bg p-3 space-y-2">
      <div className="text-sm text-danger-fg font-medium">Delete this event?</div>
      <p className="text-xs text-danger-fg/80">
        Removes the event and all responses. This can&apos;t be undone.
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => {
            setError('');
            startTransition(async () => {
              const fd = new FormData();
              fd.set('adminCode', adminCode);
              const res = await deleteEvent(fd);
              if (res?.error) setError(res.error);
            });
          }}
          disabled={pending}
          className="px-3 py-1.5 rounded-md bg-danger text-white text-sm font-medium disabled:opacity-50"
        >
          {pending ? 'Deleting…' : 'Yes, delete'}
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          disabled={pending}
          className="px-3 py-1.5 rounded-md border border-border text-sm"
        >
          Cancel
        </button>
      </div>
      {error && <p className="text-xs text-danger-fg">{error}</p>}
    </div>
  );
}
