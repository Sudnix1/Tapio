'use client';

/**
 * AdminPointsForm — le formulaire que le staff utilise après chaque achat
 *
 * Tape le numéro du client + le montant dépensé, valide, points ajoutés.
 * Message de confirmation avec le nouveau total.
 */

import { useState, useTransition } from 'react';
import { addLoyaltyPoints } from '@/app/actions';

export default function AdminPointsForm({ tenantSlug }: { tenantSlug: string }) {
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);

    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      setMessage({ type: 'error', text: 'Montant invalide' });
      return;
    }

    startTransition(async () => {
      const res = await addLoyaltyPoints(phone, amountNum, tenantSlug);
      if (res.success) {
        setMessage({
          type: 'success',
          text: `✓ Points ajoutés. Nouveau total : ${res.newPoints} pts`,
        });
        setPhone('');
        setAmount('');
      } else {
        setMessage({ type: 'error', text: res.error || 'Erreur' });
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <label className="block text-xs uppercase tracking-wider text-brown-soft font-semibold mb-1.5">
          Numéro de téléphone du client
        </label>
        <input
          type="tel"
          inputMode="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="06 12 34 56 78"
          disabled={isPending}
          className="w-full bg-cream-warm border border-cream-deep px-4 py-3 rounded-lg text-sm outline-none focus:border-gold focus:bg-white disabled:opacity-50"
        />
      </div>

      <div>
        <label className="block text-xs uppercase tracking-wider text-brown-soft font-semibold mb-1.5">
          Montant dépensé (€)
        </label>
        <input
          type="number"
          inputMode="decimal"
          step="0.01"
          min="0"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="24.00"
          disabled={isPending}
          className="w-full bg-cream-warm border border-cream-deep px-4 py-3 rounded-lg text-sm outline-none focus:border-gold focus:bg-white disabled:opacity-50"
        />
      </div>

      {message && (
        <div
          className={`text-sm rounded-lg px-3 py-2.5 border ${
            message.type === 'success'
              ? 'bg-green-50 text-green-800 border-green-200'
              : 'bg-red-50 text-red-700 border-red-200'
          }`}
        >
          {message.text}
        </div>
      )}

      <button
        type="submit"
        disabled={isPending || !phone || !amount}
        className="w-full bg-gold text-white py-3 rounded-lg font-semibold text-sm hover:bg-brown transition-colors disabled:opacity-50"
      >
        {isPending ? 'Ajout en cours...' : 'Ajouter les points'}
      </button>
    </form>
  );
}
