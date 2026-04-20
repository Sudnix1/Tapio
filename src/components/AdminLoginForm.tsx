'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { authenticateAdmin } from '@/app/actions';

export default function AdminLoginForm({ tenantSlug }: { tenantSlug: string }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const res = await authenticateAdmin(password, tenantSlug);
      if (res.success) {
        router.refresh(); // Recharge la page, elle affichera le dashboard
      } else {
        setError(res.error || 'Erreur');
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-xs uppercase tracking-wider text-brown-soft font-semibold mb-2">
          Mot de passe admin
        </label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          disabled={isPending}
          autoFocus
          className="w-full bg-cream-warm border border-cream-deep px-4 py-3 rounded-lg text-sm outline-none focus:border-gold focus:bg-white disabled:opacity-50"
        />
      </div>

      {error && (
        <div className="text-sm text-red-700 bg-red-50 rounded px-3 py-2 border border-red-200">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={isPending || !password}
        className="w-full bg-brown text-gold-light py-3 rounded-lg font-semibold text-sm hover:bg-gold hover:text-white transition-all disabled:opacity-50"
      >
        {isPending ? 'Connexion...' : 'Se connecter'}
      </button>
    </form>
  );
}
