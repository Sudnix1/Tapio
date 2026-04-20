'use client';

/**
 * AdminMenuEditor — édition inline du menu
 *
 * Chaque plat est éditable : nom, description, prix, disponibilité.
 * Un bouton "+" par catégorie pour ajouter un nouveau plat.
 * Bouton supprimer avec confirmation.
 *
 * Tous les changements passent par les Server Actions qui valident côté serveur.
 */

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { formatPrice } from '@/lib/supabase';
import { updateMenuItem, createMenuItem, deleteMenuItem } from '@/app/actions';
import type { MenuCategory, MenuItem } from '@/lib/types';

interface Props {
  tenantSlug: string;
  categories: (MenuCategory & { items: MenuItem[] })[];
}

export default function AdminMenuEditor({ tenantSlug, categories }: Props) {
  const [addingToCategory, setAddingToCategory] = useState<string | null>(null);
  const router = useRouter();

  return (
    <div className="space-y-8">
      {categories.map((cat) => (
        <div key={cat.id}>
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-cream-deep">
            <h3 className="font-serif text-lg text-brown">{cat.name}</h3>
            <button
              onClick={() => setAddingToCategory(addingToCategory === cat.id ? null : cat.id)}
              className="text-xs text-gold hover:text-brown font-semibold uppercase tracking-wider"
            >
              {addingToCategory === cat.id ? '× Annuler' : '+ Ajouter un plat'}
            </button>
          </div>

          {addingToCategory === cat.id && (
            <NewItemForm
              categoryId={cat.id}
              tenantSlug={tenantSlug}
              onDone={() => {
                setAddingToCategory(null);
                router.refresh();
              }}
            />
          )}

          <div className="space-y-2">
            {cat.items.map((item) => (
              <ItemEditor key={item.id} item={item} tenantSlug={tenantSlug} />
            ))}
          </div>

          {cat.items.length === 0 && addingToCategory !== cat.id && (
            <div className="text-sm text-brown-soft italic text-center py-6">
              Aucun plat dans cette catégorie. Cliquez sur "Ajouter un plat" ci-dessus.
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ============================================================================
// ItemEditor — une ligne éditable pour un plat existant
// ============================================================================

function ItemEditor({ item, tenantSlug }: { item: MenuItem; tenantSlug: string }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    name: item.name,
    description: item.description || '',
    price_euros: (item.price_cents / 100).toFixed(2),
    is_available: item.is_available,
    is_signature: item.is_signature,
  });
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function handleSave() {
    const price_cents = Math.round(parseFloat(form.price_euros.replace(',', '.')) * 100);
    startTransition(async () => {
      await updateMenuItem(
        item.id,
        {
          name: form.name,
          description: form.description || undefined,
          price_cents,
          is_available: form.is_available,
          is_signature: form.is_signature,
        },
        tenantSlug
      );
      setEditing(false);
      router.refresh();
    });
  }

  function handleDelete() {
    if (!confirm(`Supprimer "${item.name}" ? Cette action est définitive.`)) return;
    startTransition(async () => {
      await deleteMenuItem(item.id, tenantSlug);
      router.refresh();
    });
  }

  if (!editing) {
    return (
      <div
        className={`flex items-start justify-between gap-3 p-3 rounded-lg border transition-all ${
          item.is_available
            ? 'bg-cream-warm/40 border-cream-deep'
            : 'bg-gray-100 border-gray-200 opacity-60'
        }`}
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-brown text-sm">{item.name}</span>
            {item.is_signature && (
              <span className="text-[9px] bg-gold text-white px-1.5 py-0.5 rounded tracking-wider">
                SIGNATURE
              </span>
            )}
            {!item.is_available && (
              <span className="text-[9px] bg-gray-500 text-white px-1.5 py-0.5 rounded tracking-wider">
                MASQUÉ
              </span>
            )}
          </div>
          {item.description && (
            <div className="text-xs text-brown-soft mt-1 line-clamp-2">{item.description}</div>
          )}
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          <span className="font-serif text-gold text-sm">{formatPrice(item.price_cents)}</span>
          <button
            onClick={() => setEditing(true)}
            className="text-xs text-brown-soft hover:text-gold"
          >
            Éditer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white p-4 rounded-lg border-2 border-gold space-y-3">
      <div>
        <label className="block text-[10px] uppercase tracking-wider text-brown-soft font-semibold mb-1">
          Nom
        </label>
        <input
          type="text"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="w-full bg-cream-warm border border-cream-deep px-3 py-2 rounded text-sm outline-none focus:border-gold"
        />
      </div>

      <div>
        <label className="block text-[10px] uppercase tracking-wider text-brown-soft font-semibold mb-1">
          Description
        </label>
        <textarea
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          rows={2}
          className="w-full bg-cream-warm border border-cream-deep px-3 py-2 rounded text-sm outline-none focus:border-gold"
        />
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div>
          <label className="block text-[10px] uppercase tracking-wider text-brown-soft font-semibold mb-1">
            Prix €
          </label>
          <input
            type="text"
            inputMode="decimal"
            value={form.price_euros}
            onChange={(e) => setForm({ ...form, price_euros: e.target.value })}
            className="w-full bg-cream-warm border border-cream-deep px-3 py-2 rounded text-sm outline-none focus:border-gold"
          />
        </div>

        <label className="flex items-center gap-2 pt-5">
          <input
            type="checkbox"
            checked={form.is_available}
            onChange={(e) => setForm({ ...form, is_available: e.target.checked })}
            className="w-4 h-4 accent-gold"
          />
          <span className="text-xs text-brown-mid">Disponible</span>
        </label>

        <label className="flex items-center gap-2 pt-5">
          <input
            type="checkbox"
            checked={form.is_signature}
            onChange={(e) => setForm({ ...form, is_signature: e.target.checked })}
            className="w-4 h-4 accent-gold"
          />
          <span className="text-xs text-brown-mid">Signature</span>
        </label>
      </div>

      <div className="flex gap-2 justify-between pt-2 border-t border-cream-deep">
        <button
          onClick={handleDelete}
          disabled={isPending}
          className="text-xs text-red-700 hover:underline disabled:opacity-50"
        >
          Supprimer
        </button>
        <div className="flex gap-2">
          <button
            onClick={() => setEditing(false)}
            disabled={isPending}
            className="text-xs text-brown-soft hover:text-brown px-3 py-1.5"
          >
            Annuler
          </button>
          <button
            onClick={handleSave}
            disabled={isPending}
            className="bg-gold text-white text-xs font-semibold px-4 py-1.5 rounded hover:bg-brown disabled:opacity-50"
          >
            {isPending ? '...' : 'Enregistrer'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// NewItemForm — formulaire pour ajouter un plat
// ============================================================================

function NewItemForm({
  categoryId,
  tenantSlug,
  onDone,
}: {
  categoryId: string;
  tenantSlug: string;
  onDone: () => void;
}) {
  const [form, setForm] = useState({ name: '', description: '', price_euros: '' });
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleSubmit() {
    if (!form.name || !form.price_euros) {
      setError('Nom et prix sont obligatoires');
      return;
    }
    const price_cents = Math.round(parseFloat(form.price_euros.replace(',', '.')) * 100);
    if (isNaN(price_cents) || price_cents < 0) {
      setError('Prix invalide');
      return;
    }

    setError(null);
    startTransition(async () => {
      const res = await createMenuItem(
        categoryId,
        { name: form.name, description: form.description, price_cents },
        tenantSlug
      );
      if (res.success) {
        setForm({ name: '', description: '', price_euros: '' });
        onDone();
      } else {
        setError(res.error || 'Erreur');
      }
    });
  }

  return (
    <div className="bg-gold/10 p-4 rounded-lg border-2 border-dashed border-gold mb-3 space-y-2">
      <input
        type="text"
        value={form.name}
        onChange={(e) => setForm({ ...form, name: e.target.value })}
        placeholder="Nom du plat"
        className="w-full bg-white border border-cream-deep px-3 py-2 rounded text-sm outline-none focus:border-gold"
      />
      <input
        type="text"
        value={form.description}
        onChange={(e) => setForm({ ...form, description: e.target.value })}
        placeholder="Description (optionnel)"
        className="w-full bg-white border border-cream-deep px-3 py-2 rounded text-sm outline-none focus:border-gold"
      />
      <div className="flex gap-2">
        <input
          type="text"
          inputMode="decimal"
          value={form.price_euros}
          onChange={(e) => setForm({ ...form, price_euros: e.target.value })}
          placeholder="Prix €"
          className="flex-1 bg-white border border-cream-deep px-3 py-2 rounded text-sm outline-none focus:border-gold"
        />
        <button
          onClick={handleSubmit}
          disabled={isPending}
          className="bg-brown text-gold-light text-xs font-semibold px-4 py-2 rounded hover:bg-gold hover:text-white disabled:opacity-50"
        >
          {isPending ? '...' : 'Ajouter'}
        </button>
      </div>
      {error && <div className="text-xs text-red-700">{error}</div>}
    </div>
  );
}
