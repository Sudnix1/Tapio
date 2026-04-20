'use client';

/**
 * LoyaltyForm — formulaire fidélité connecté à Supabase
 *
 * Le client tape son téléphone, on appelle joinOrGetLoyalty (Server Action).
 * La fonction trouve ou crée le client en base et renvoie ses points.
 *
 * Si le client existe déjà → affiche ses points et progression vers la récompense.
 * Sinon → crée le client avec 0 points.
 */

import { useState, useTransition } from 'react';
import { joinOrGetLoyalty } from '@/app/actions';

interface Props {
  tenantSlug: string;
  rewardThreshold: number;
  rewardLabel: string;
}

export default function LoyaltyForm({ tenantSlug, rewardThreshold, rewardLabel }: Props) {
  const [phone, setPhone] = useState('');
  const [result, setResult] = useState<{ points: number; threshold: number; rewardLabel: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);

    startTransition(async () => {
      const res = await joinOrGetLoyalty(phone, tenantSlug);
      if (res.success && res.points !== undefined) {
        setResult({
          points: res.points,
          threshold: res.threshold!,
          rewardLabel: res.rewardLabel!,
        });
      } else {
        setError(res.error || 'Erreur inconnue');
      }
    });
  }

  const progressPercent = result
    ? Math.min(100, Math.round((result.points / result.threshold) * 100))
    : 0;

  const remaining = result ? Math.max(0, result.threshold - result.points) : 0;

  return (
    <section className="mx-5 mb-8 bg-brown rounded-[20px] p-7 text-cream relative overflow-hidden">
      <div
        className="absolute -top-8 -right-8 w-32 h-32 rounded-full opacity-30 pointer-events-none"
        style={{ background: 'radial-gradient(circle, #E8C686 0%, transparent 70%)' }}
      />

      <div className="relative z-10">
        <div className="text-[10px] tracking-[3px] uppercase text-gold-light font-bold mb-2">
          Programme fidélité
        </div>
        <h3 className="font-serif text-[22px] font-medium mb-3 text-cream">
          Chaque visite vous rapproche<br />d'{rewardLabel}.
        </h3>
        <p className="text-[13px] opacity-85 mb-5 leading-relaxed">
          Entrez votre numéro de téléphone pour cumuler des points à chaque passage.
          {' '}{rewardThreshold} points = {rewardLabel}.
        </p>

        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            type="tel"
            inputMode="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="06 12 34 56 78"
            disabled={isPending}
            className="flex-1 bg-cream/10 border border-gold-light/30 text-cream px-3.5 py-3 rounded-lg text-sm outline-none transition-all focus:border-gold-light focus:bg-cream/15 placeholder:text-cream/50 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={isPending}
            className="bg-gold-light text-brown border-0 py-3 px-5 rounded-lg text-sm font-semibold whitespace-nowrap hover:bg-cream disabled:opacity-50"
          >
            {isPending ? '...' : 'Voir →'}
          </button>
        </form>

        {error && (
          <div className="mt-3 text-[13px] text-red-300 bg-red-900/30 rounded px-3 py-2">
            {error}
          </div>
        )}

        {result && (
          <div className="mt-5 p-4 bg-cream/10 rounded-lg text-center animate-fade-in">
            <div className="font-serif text-[32px] font-medium text-gold-light leading-none mb-1">
              {result.points} pts
            </div>
            <div className="text-[11px] opacity-85 mb-2.5">
              {remaining === 0
                ? 'Votre récompense est disponible !'
                : `Plus que ${remaining} points pour ${result.rewardLabel}`}
            </div>
            <div className="w-full h-1.5 bg-cream/15 rounded-full overflow-hidden">
              <div
                className="h-full bg-gold-light rounded-full transition-all duration-700"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
